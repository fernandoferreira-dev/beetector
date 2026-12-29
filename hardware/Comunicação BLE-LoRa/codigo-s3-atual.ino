#include <RadioLib.h>
#include <SPI.h>
#include <Preferences.h>
#include <NimBLEDevice.h>
#include "bateria.h"

// PINOS
#define LORA_SCK    7
#define LORA_MISO   8
#define LORA_MOSI   9
#define LORA_CS     41   // NSS
#define LORA_RST    42
#define LORA_DIO1   39
#define LORA_BUSY   40
#define LORA_RXEN   38   // RF-SW

#define BTN_SCAN    4    // INPUT_PULLUP, outro terminal ao GND (procurar / cancelar)
#define BTN_OK      5    // INPUT_PULLUP, outro terminal ao GND (aceitar)

#define BAT_PIN     1    // GPIO1 (D0): ponto medio do divisor da bateria (ver bateria.h)
#define TEM_BATERIA 0    // mete 1 quando ligares o divisor + bateria ao S3 (com 0 envia "sem leitura")

#ifndef LED_BUILTIN
#define LED_BUILTIN 21
#endif
#define LED_PAIR        LED_BUILTIN
#define LED_ACTIVE_LOW  1          // LED do XIAO ESP32-S3 acende com nivel baixo

// LORAWAN 
SPIClass loraSPI(FSPI);
SX1262 radio = new Module(LORA_CS, LORA_DIO1, LORA_RST, LORA_BUSY, loraSPI);

const LoRaWANBand_t region = EU868;
LoRaWANNode node(&radio, &region);

Preferences store;        // sessao LoRaWAN (namespace "radiolib")
Preferences hivesStore;   // lista de colmeias (namespace "hives"), separada para nao ser apagada com store.clear()

uint64_t joinEUI = 0x0000000000000000;
uint64_t devEUI  = 0x70B3D57ED0079CA6;

uint8_t appKey[] = { 0x3D, 0xD6, 0x96, 0x4A, 0x3B, 0x9D, 0x5F, 0x96,
                     0x7F, 0xE9, 0x27, 0x54, 0x87, 0x16, 0xA1, 0x09 };
uint8_t nwkKey[] = { 0x3D, 0xD6, 0x96, 0x4A, 0x3B, 0x9D, 0x5F, 0x96,
                     0x7F, 0xE9, 0x27, 0x54, 0x87, 0x16, 0xA1, 0x09 };

const uint32_t UPLINK_INTERVAL_MS = 60000;   // intervalo entre uplinks normais
const uint32_t ALARM_MIN_GAP_MS   = 300000;  // minimo 5 min entre uplinks de alarme
const uint32_t QUEDA_MIN_GAP_MS   = 10000;   // uma queda nova antecipa o uplink
const uint32_t JOIN_RETRY_MS      = 30000;   // 30 s entre tentativas de join
const uint32_t PAIR_UPLINK_MS     = 30000;   // 30 s entre uplinks durante o scan

// FPorts LoRaWAN
#define FPORT_NORMAL     1
#define FPORT_PAIR_SCAN  2
#define FPORT_CMD_DOWN   10

// Comandos de Downlink (vindos da app/website)
#define CMD_ACCEPT       0x01
#define CMD_REJECT       0x02
#define CMD_CANCEL_SCAN  0x03

// BLE / COLMEIAS
#define SERVICE_UUID "7a1c0001-5b1e-4f3a-9d2e-3c6b8f0a1d10"
#define CHAR_UUID    "7a1c0002-5b1e-4f3a-9d2e-3c6b8f0a1d10"

#define MAX_HIVES        8
#define MAX_CONT         3           // ate este numero de colmeias: ligacao continua; acima: rotacao
#define REC_SIZE         13          // bytes por colmeia no uplink (11 + bateria do C6)
const uint32_t POLL_STEP_MS   = 15000;  // (modo rotacao) intervalo entre leituras
const uint32_t PAIR_SCAN_MS   = 90000;  // duracao da procura (90 s)
const uint32_t PAIR_ACCEPT_MS = 90000;  // tempo para aceitar via app/website ou botao (90 s)
const int      PAIR_RSSI_MIN  = -100;   // sobe para -60/-70 quando o sinal estiver bom

// Parte persistente (guardada em flash)
struct HiveId {
  char    addr[18];   // "aa:bb:cc:dd:ee:ff"
  uint8_t type;       // tipo de endereco BLE
};
HiveId hiveIds[MAX_HIVES];
int nHives = 0;

// Parte em RAM (estado desde o ultimo uplink)
struct HiveRt {
  int16_t  temp10;
  uint8_t  hum;
  uint16_t beamCount;
  int8_t   soundMax;
  uint8_t  worst;
  uint8_t  last;
  uint16_t freq;
  uint16_t battMv;
  bool     have;
  bool     alarm;
  uint8_t  fails;
  uint8_t  quedaAtual;   // flags de queda do ultimo pacote
  bool     quedaVista;   // houve queda desde o ultimo uplink
  bool     quedaNova;    // queda nova ainda nao enviada
};
HiveRt rt[MAX_HIVES];
portMUX_TYPE dataMux = portMUX_INITIALIZER_UNLOCKED;   // as notificacoes chegam noutra task

void resetRt(int i) {
  rt[i] = {0x7FFF, 0xFF, 0, -128, 0, 0, 0, 0xFFFF, false, false, 0, 0, false, false};
}

// Ligacoes continuas (modo ate MAX_CONT colmeias)
NimBLEClient* cli[MAX_HIVES] = {nullptr};
uint32_t nextConnAt[MAX_HIVES] = {0};
uint8_t  connFails[MAX_HIVES] = {0};

bool isContinuo() { return nHives <= MAX_CONT; }

// Modos de emparelhamento
enum Modo { NORMAL, PROCURA, CANDIDATO };
Modo modo = NORMAL;
uint32_t modoAte = 0;
uint32_t nextPairUplinkAt = 0;

volatile bool candFound = false;
char    candAddr[18] = "";
uint8_t candType = 0;
int     candRssi = 0;
volatile int seenRssi = 0;   // ultimo C6 visto (diagnostico)

uint32_t nextPollAt = 0;
int pollIdx = 0;

// Botoes
bool scanLast = false, okLast = false;
uint32_t scanT = 0, okT = 0;
uint32_t bothSince = 0;

bool edge(uint8_t pin, bool &last, uint32_t &t) {   // true uma vez por pressao (com debounce)
  bool now = (digitalRead(pin) == LOW);
  if (now != last && millis() - t > 30) {
    last = now;
    t = millis();
    return now;
  }
  return false;
}

bool due(uint32_t t) { return (int32_t)(millis() - t) >= 0; }

// LED 
void ledSet(bool on) {
  digitalWrite(LED_PAIR, LED_ACTIVE_LOW ? !on : on);
}

void piscar(int n) {
  for (int i = 0; i < n; i++) { ledSet(true); delay(120); ledSet(false); delay(120); }
}

void atualizarLed() {
  switch (modo) {
    case NORMAL:    ledSet(false); break;
    case PROCURA:   ledSet((millis() % 300) < 150); break;   // pisca rapido
    case CANDIDATO: ledSet(true); break;                     // fixo: aguarda aceitar/recusar
  }
}

// Dados recebidos de uma colmeia 
void processarPacote(int i, const uint8_t* d, size_t len) {
  if (modo != NORMAL) return;   // ignora dados das colmeias durante scan/candidato
  if (i < 0 || i >= MAX_HIVES || len < 7) return;

  int16_t  t10   = (int16_t)(d[0] | (d[1] << 8));
  int8_t   sound = (int8_t)d[3];
  uint16_t beams = (uint16_t)(d[4] | (d[5] << 8));
  bool novoFw = (len >= 11);
  uint8_t est;
  uint16_t freq;
  uint16_t batt = (len >= 13) ? (uint16_t)(d[11] | (d[12] << 8)) : 0xFFFF;
  uint8_t queda = (len >= 14) ? d[13] : 0;   // bit0 = tombada, bit1 = conhecido

  portENTER_CRITICAL(&dataMux);
  HiveRt &h = rt[i];
  est  = novoFw ? d[7] : h.last;
  freq = novoFw ? (uint16_t)(d[9] | (d[10] << 8)) : h.freq;

  h.temp10 = t10;
  h.hum = d[2];
  h.beamCount = beams;
  if (sound > h.soundMax) h.soundMax = sound;
  if (est > h.worst) h.worst = est;
  if (est == 4 && h.last != 4) h.alarm = true;
  h.last = est;
  h.freq = freq;
  h.battMv = batt;
  if ((queda & 0x03) == 0x03) {
    if (!(h.quedaAtual & 0x01)) h.quedaNova = true;
    h.quedaVista = true;
  }
  h.quedaAtual = queda;
  h.have = true;
  h.fails = 0;
  portEXIT_CRITICAL(&dataMux);

  Serial.printf("[BLE %d] T=%.1f C  H=%u %%  som=%d dBFS  beam=%u  estado=%u  %u Hz  queda=%s\n",
                i, t10 / 10.0f, d[2], sound, beams, est, freq,
                !(queda & 0x02) ? "?" : (queda & 0x01) ? "SIM" : "nao");
}

// ---------- Ligacao continua ----------
void fecharLigacao(int i) {
  if (!cli[i]) return;
  if (cli[i]->isConnected()) {
    cli[i]->disconnect();
    delay(100);
  }
  NimBLEDevice::deleteClient(cli[i]);
  cli[i] = nullptr;
}

bool ligarContinuo(int i) {
  fecharLigacao(i);

  NimBLEAddress addr(std::string(hiveIds[i].addr), hiveIds[i].type);
  NimBLEClient* c = NimBLEDevice::createClient();
  c->setConnectionParams(12, 12, 0, 400);   // timeout de supervisao 4 s (tolera sinal fraco)
  c->setConnectTimeout(5000);

  if (!c->connect(addr)) {
    Serial.printf("[BLE %d] falha ao ligar a %s (erro %d)\n", i, hiveIds[i].addr, c->getLastError());
    NimBLEDevice::deleteClient(c);
    return false;
  }

  NimBLERemoteService* svc = c->getService(SERVICE_UUID);
  NimBLERemoteCharacteristic* chr = svc ? svc->getCharacteristic(CHAR_UUID) : nullptr;
  bool ok = chr && chr->canNotify() &&
            chr->subscribe(true, [i](NimBLERemoteCharacteristic*, uint8_t* d, size_t len, bool) {
              processarPacote(i, d, len);
            });

  if (!ok) {
    Serial.printf("[BLE %d] servico/caracteristica invalidos\n", i);
    c->disconnect();
    delay(100);
    NimBLEDevice::deleteClient(c);
    return false;
  }

  cli[i] = c;
  Serial.printf("[BLE %d] ligado e subscrito (%s)\n", i, hiveIds[i].addr);
  return true;
}

void manterLigacoes() {
  if (!isContinuo() || modo != NORMAL) return;

  // Deteta ligacoes perdidas
  for (int i = 0; i < nHives; i++) {
    if (cli[i] && !cli[i]->isConnected()) {
      Serial.printf("[BLE %d] ligacao perdida, a religar\n", i);
      fecharLigacao(i);
      nextConnAt[i] = millis() + 1000;
    }
  }

  // Uma tentativa de ligacao por iteracao (para os botoes continuarem a responder)
  for (int i = 0; i < nHives; i++) {
    if (cli[i] || !due(nextConnAt[i])) continue;
    if (ligarContinuo(i)) {
      connFails[i] = 0;
    } else {
      if (connFails[i] < 5) connFails[i]++;
      nextConnAt[i] = millis() + (2000UL << connFails[i]);   // 4 s, 8 s ... ate 64 s
    }
    return;
  }
}

void aplicarModoLigacao() {            // chamar sempre que a lista muda
  if (!isContinuo()) {
    for (int i = 0; i < MAX_HIVES; i++) fecharLigacao(i);
  }
  for (int i = 0; i < MAX_HIVES; i++) { nextConnAt[i] = 0; connFails[i] = 0; }
  Serial.printf("[BLE] modo: %s\n", isContinuo() ? "ligacao continua" : "rotacao");
}

// Modo rotacao (mais de MAX_CONT colmeias): liga, le, desliga
bool lerUmaVez(int i) {
  NimBLEAddress addr(std::string(hiveIds[i].addr), hiveIds[i].type);

  NimBLEClient* c = NimBLEDevice::createClient();
  c->setConnectionParams(12, 12, 0, 400);
  c->setConnectTimeout(3000);

  bool ok = false;
  if (c->connect(addr)) {
    NimBLERemoteService* svc = c->getService(SERVICE_UUID);
    NimBLERemoteCharacteristic* chr = svc ? svc->getCharacteristic(CHAR_UUID) : nullptr;
    if (chr && chr->canRead()) {
      NimBLEAttValue v = chr->readValue();
      if (v.size() >= 7) {
        processarPacote(i, v.data(), v.size());
        ok = true;
      } else {
        Serial.printf("[BLE %d] ainda sem dados\n", i);
      }
    } else {
      Serial.printf("[BLE %d] servico/caracteristica invalidos\n", i);
    }
    c->disconnect();
    delay(100);
  } else {
    Serial.printf("[BLE %d] falha ao ligar a %s (erro %d)\n", i, hiveIds[i].addr, c->getLastError());
  }
  NimBLEDevice::deleteClient(c);

  if (!ok && rt[i].fails < 255) rt[i].fails++;
  return ok;
}

bool lerColmeia(int i) {              // ate 3 tentativas
  for (int tentativa = 1; tentativa <= 3; tentativa++) {
    if (lerUmaVez(i)) return true;
    if (tentativa < 3) delay(500);
  }
  return false;
}

void pollColmeias() {
  if (isContinuo() || nHives == 0 || !due(nextPollAt)) return;
  if (pollIdx >= nHives) pollIdx = 0;
  lerColmeia(pollIdx);
  pollIdx = (pollIdx + 1) % nHives;
  nextPollAt = millis() + POLL_STEP_MS;
}

// Lista de colmeias
bool inAllow(const char* a) {
  for (int i = 0; i < nHives; i++) if (strcmp(hiveIds[i].addr, a) == 0) return true;
  return false;
}

void saveHives() {
  hivesStore.putUChar("n", (uint8_t)nHives);
  hivesStore.putBytes("list", hiveIds, sizeof(HiveId) * nHives);
}

void loadHives() {
  int n = hivesStore.getUChar("n", 0);
  if (n > MAX_HIVES) n = 0;
  if (n > 0 && hivesStore.getBytesLength("list") == sizeof(HiveId) * n) {
    hivesStore.getBytes("list", hiveIds, sizeof(HiveId) * n);
    nHives = n;
  } else {
    nHives = 0;
  }
  for (int i = 0; i < MAX_HIVES; i++) resetRt(i);
  Serial.printf("[HIVES] %d colmeia(s) na lista\n", nHives);
  for (int i = 0; i < nHives; i++) Serial.printf("   %d: %s\n", i, hiveIds[i].addr);
}

void limparHives() {
  for (int i = 0; i < MAX_HIVES; i++) fecharLigacao(i);
  nHives = 0;
  hivesStore.clear();
  for (int i = 0; i < MAX_HIVES; i++) resetRt(i);
  Serial.println("[HIVES] Lista apagada");
}

//  Scan
class ScanCB : public NimBLEScanCallbacks {
  void onResult(const NimBLEAdvertisedDevice* dev) override {
    if (modo != PROCURA || candFound) return;
    if (!dev->isAdvertisingService(NimBLEUUID(SERVICE_UUID))) return;
    seenRssi = dev->getRSSI();
    if (dev->getRSSI() < PAIR_RSSI_MIN) return;

    std::string a = dev->getAddress().toString();
    if (inAllow(a.c_str())) return;

    strncpy(candAddr, a.c_str(), sizeof(candAddr) - 1);
    candAddr[sizeof(candAddr) - 1] = 0;
    candType = dev->getAddress().getType();
    candRssi = dev->getRSSI();
    candFound = true;                 // o loop() trata do resto
  }
} scanCB;

void iniciarProcura() {
  if (nHives >= MAX_HIVES) {
    Serial.println("[PAIR] Lista cheia");
    piscar(5);
    return;
  }
  // Pausa as ligacoes continuas enquanto procura
  for (int i = 0; i < MAX_HIVES; i++) fecharLigacao(i);

  candFound = false;
  seenRssi = 0;
  modo = PROCURA;
  modoAte = millis() + PAIR_SCAN_MS;
  nextPairUplinkAt = millis() + 2000;   // primeiro uplink de scan logo aos 2 s, depois a cada 30 s

  NimBLEScan* scan = NimBLEDevice::getScan();
  scan->stop();
  scan->clearResults();
  scan->start(PAIR_SCAN_MS, false, true);
  Serial.println("[PAIR] A procurar colmeia nova (a pausar dados das colmeias)...");
}

void terminarModo() {
  NimBLEDevice::getScan()->stop();
  modo = NORMAL;
  candFound = false;
  nextPollAt = 0;
}

void aceitarCandidato() {
  if (modo != CANDIDATO) return;
  if (nHives < MAX_HIVES && !inAllow(candAddr)) {
    strncpy(hiveIds[nHives].addr, candAddr, sizeof(hiveIds[nHives].addr) - 1);
    hiveIds[nHives].addr[sizeof(hiveIds[nHives].addr) - 1] = 0;
    hiveIds[nHives].type = candType;
    resetRt(nHives);
    nHives++;
    saveHives();
    aplicarModoLigacao();
    Serial.printf("[PAIR] Colmeia %s adicionada (%d no total)\n", candAddr, nHives);
    piscar(3);
  }
  terminarModo();
}

void recusarCandidato() {
  if (modo == NORMAL) return;
  Serial.printf("[PAIR] Colmeia %s recusada/cancelada\n", candAddr);
  piscar(2);
  terminarModo();
}

void tratarDownlink(const uint8_t* dl, size_t dlLen, uint8_t dlPort) {
  if (dlLen < 1) return;
  Serial.printf("[DL] Recebido port=%u len=%u cmd=0x%02X\n", dlPort, (unsigned)dlLen, dl[0]);

  if (dlPort != FPORT_CMD_DOWN && dlPort != FPORT_PAIR_SCAN) return;

  uint8_t cmd = dl[0];
  if (cmd == CMD_ACCEPT) {
    // Se o downlink trouxer os 3 bytes do c6_id (len >= 4), valida se e a mesma colmeia
    if (dlLen >= 4 && modo == CANDIDATO) {
      unsigned b3 = 0, b4 = 0, b5 = 0;
      sscanf(candAddr + 9, "%x:%x:%x", &b3, &b4, &b5);
      if (dl[1] != (uint8_t)b3 || dl[2] != (uint8_t)b4 || dl[3] != (uint8_t)b5) {
        Serial.println("[DL] c6_id nao coincide com o candidato atual");
        return;
      }
    }
    aceitarCandidato();
  } else if (cmd == CMD_REJECT || cmd == CMD_CANCEL_SCAN) {
    recusarCandidato();
  }
}

void tratarBotoes() {
  // Os dois premidos 5 s: apaga a lista
  if (digitalRead(BTN_SCAN) == LOW && digitalRead(BTN_OK) == LOW) {
    if (!bothSince) bothSince = millis();
    else if (millis() - bothSince > 5000) {
      terminarModo();
      limparHives();
      aplicarModoLigacao();
      piscar(6);
      while (digitalRead(BTN_SCAN) == LOW || digitalRead(BTN_OK) == LOW) delay(10);
      scanLast = okLast = false;
      bothSince = 0;
      return;
    }
  } else {
    bothSince = 0;
  }

  if (edge(BTN_SCAN, scanLast, scanT)) {
    if (modo == NORMAL) {
      iniciarProcura();
    } else {
      Serial.println("[PAIR] Procura cancelada");
      terminarModo();
      piscar(2);
    }
  }

  if (edge(BTN_OK, okLast, okT) && modo == CANDIDATO) {
    aceitarCandidato();
  }

  // Diagnostico: mostra o RSSI do C6 visto durante a procura
  static uint32_t lastSeenPrint = 0;
  if (modo == PROCURA && seenRssi != 0 && millis() - lastSeenPrint > 2000) {
    lastSeenPrint = millis();
    Serial.printf("[PAIR] C6 visto, RSSI %d (minimo %d)\n", (int)seenRssi, PAIR_RSSI_MIN);
  }

  // Encontrou candidato
  if (modo == PROCURA && candFound) {
    NimBLEDevice::getScan()->stop();
    modo = CANDIDATO;
    modoAte = millis() + PAIR_ACCEPT_MS;
    nextPairUplinkAt = millis();  // envia imediatamente no proximo ciclo de loop
    Serial.printf("[PAIR] Encontrado %s (RSSI %d). A aguardar Aceitar/Recusar...\n", candAddr, candRssi);
  }

  // Tempo esgotado
  if (modo != NORMAL && (int32_t)(millis() - modoAte) >= 0) {
    Serial.println("[PAIR] Tempo esgotado");
    terminarModo();
  }
}

// LORAWAN: PERSISTENCIA
void storePersistenceCb(uint8_t* buf, size_t len) {
  size_t n = store.putBytes("lw_persist", buf, len);
  Serial.printf("[LW] guardar persistencia: %u/%u bytes\n", (unsigned)n, (unsigned)len);
}

void restorePersistenceCb(uint8_t* buf, size_t len) {
  bool ok = store.isKey("lw_persist") && store.getBytesLength("lw_persist") == len;
  if (ok) store.getBytes("lw_persist", buf, len);
  Serial.printf("[LW] restaurar persistencia (%u bytes): %s\n", (unsigned)len, ok ? "encontrada" : "nao existe");
}

void storeSessionCb(uint8_t* buf, size_t len) {
  size_t n = store.putBytes("lw_session", buf, len);
  Serial.printf("[LW] guardar sessao: %u/%u bytes\n", (unsigned)n, (unsigned)len);
}

void restoreSessionCb(uint8_t* buf, size_t len) {
  bool ok = store.isKey("lw_session") && store.getBytesLength("lw_session") == len;
  if (ok) store.getBytes("lw_session", buf, len);
  Serial.printf("[LW] restaurar sessao (%u bytes): %s\n", (unsigned)len, ok ? "encontrada" : "nao existe");
}

uint32_t nextJoinAt = 0;
uint32_t nextUplinkAt = 0;
uint32_t ultimoUplinkAt = 0;

// SETUP
void setup() {
  Serial.begin(115200);
  delay(2000);

  pinMode(BTN_SCAN, INPUT_PULLUP);
  pinMode(BTN_OK, INPUT_PULLUP);
  pinMode(LED_PAIR, OUTPUT);
  ledSet(false);

  loraSPI.begin(LORA_SCK, LORA_MISO, LORA_MOSI, LORA_CS);

  radio.tcxoVoltage = RadioLibTCXOVoltage_t::Voltage1V8;

  ConfigLoRa_t cfg;
  cfg.frequency       = RADIOLIB_UNIT_MEGA(868);
  cfg.bandwidth       = RADIOLIB_UNIT_KILO(125);
  cfg.spreadingFactor = 9;
  cfg.codingRate      = 7;
  cfg.syncWord        = RADIOLIB_LORAWAN_LORA_SYNC_WORD;
  cfg.power           = 14;
  cfg.preambleLength  = 8;
  int16_t state = radio.begin(cfg);
  Serial.printf("radio.begin: %d\n", state);
  if (state != RADIOLIB_ERR_NONE) {
    Serial.println("Falha ao iniciar o radio. Verifica o encaixe do modulo.");
    while (true) delay(1000);
  }

  state = radio.setDio2AsRfSwitch(true);
  Serial.printf("setDio2AsRfSwitch: %d\n", state);
  radio.setRfSwitchPins(LORA_RXEN, RADIOLIB_NC);

  state = radio.setCurrentLimit(140);
  Serial.printf("setCurrentLimit: %d\n", state);

  store.begin("radiolib");
  hivesStore.begin("hives");
  loadHives();
  Serial.printf("[BLE] modo: %s\n", isContinuo() ? "ligacao continua" : "rotacao");

  node.setCallbackStorePersistence(storePersistenceCb);
  node.setCallbackRestorePersistence(restorePersistenceCb);
  node.setCallbackStoreSession(storeSessionCb);
  node.setCallbackRestoreSession(restoreSessionCb);

  state = node.beginOTAA(joinEUI, devEUI, nwkKey, appKey);
  Serial.printf("beginOTAA: %d\n", state);

  state = node.loadBuffers();
  Serial.printf("loadBuffers: %d\n", state);
  if (state != RADIOLIB_ERR_NONE) {
    Serial.println("[LW] Sessao invalida na flash, a limpar...");
    store.clear();   // so apaga a sessao LoRaWAN, a lista de colmeias esta noutro namespace
  }

  // BLE (cliente)
  NimBLEDevice::init("XIAO-S3-Gateway");
  NimBLEDevice::setPower(9);
  NimBLEScan* scan = NimBLEDevice::getScan();
  scan->setScanCallbacks(&scanCB, false);
  scan->setActiveScan(true);
  scan->setDuplicateFilter(0);     // reporta todos os anuncios (RSSI atualizado)
  scan->setInterval(160);
  scan->setWindow(80);
}

// LOOP
void loop() {
  tratarBotoes();
  atualizarLed();

  if (modo == NORMAL) {
    manterLigacoes();   // modo continuo
    pollColmeias();     // modo rotacao
  }

  // Join nao bloqueante
  if (!node.isActivated()) {
    if (!due(nextJoinAt)) { delay(20); return; }

    Serial.println("A tentar join...");
    int16_t state = node.activateOTAA();
    Serial.printf("activateOTAA: %d\n", state);

    if (!node.isActivated()) {
      Serial.printf("Join falhou, nova tentativa em %lu s\n", JOIN_RETRY_MS / 1000);
      nextJoinAt = millis() + JOIN_RETRY_MS;
      return;
    }
    Serial.println("Join bem-sucedido!");
  }

  // MODO SCAN / CANDIDATO
  if (modo != NORMAL) {
    if (due(nextPairUplinkAt)) {
      uint8_t p[5];
      if (modo == CANDIDATO) {
        unsigned b3 = 0, b4 = 0, b5 = 0;
        sscanf(candAddr + 9, "%x:%x:%x", &b3, &b4, &b5);
        p[0] = 1;                       // status: 1 = colmeia encontrada (candidato)
        p[1] = (uint8_t)b3;             // ultimos 3 bytes do MAC (c6_id)
        p[2] = (uint8_t)b4;
        p[3] = (uint8_t)b5;
        p[4] = (uint8_t)candRssi;       // int8 RSSI
      } else {
        p[0] = 0;                       // status: 0 = ainda a procurar
        p[1] = p[2] = p[3] = 0;
        p[4] = (uint8_t)seenRssi;       // ultimo RSSI visto (0 se nada)
      }

      uint8_t dlBuf[16];
      size_t dlLen = 0;
      uint8_t dlPort = 0;
      LoRaWANEvent_t dlEvent;

      int16_t state = node.sendReceive(p, sizeof(p), FPORT_PAIR_SCAN, dlBuf, &dlLen, &dlPort, &dlEvent);
      Serial.printf("[PAIR] Uplink scan (FPort 2): state=%d status=%u rssi=%d\n",
                    state, p[0], (int8_t)p[4]);
      if (state >= RADIOLIB_ERR_NONE && dlLen > 0) {   // >0 = chegou downlink
        tratarDownlink(dlBuf, dlLen, dlPort);
      }

      nextPairUplinkAt = millis() + PAIR_UPLINK_MS;
    }
    delay(20);
    return;   // nao envia dados das colmeias enquanto esta em scan
  }

  // MODO NORMAL
  bool alarmeAny = false;
  bool haQuedaNova = false;
  for (int i = 0; i < nHives; i++) {
    if (rt[i].alarm) alarmeAny = true;
    if (rt[i].quedaNova) haQuedaNova = true;
  }
  bool alarme = alarmeAny && (ultimoUplinkAt == 0 || millis() - ultimoUplinkAt > ALARM_MIN_GAP_MS);
  bool urgente = haQuedaNova && (ultimoUplinkAt == 0 || millis() - ultimoUplinkAt > QUEDA_MIN_GAP_MS);

  if (!due(nextUplinkAt) && !alarme && !urgente) { delay(20); return; }

  // Modo rotacao: antes de enviar, le as colmeias que ainda nao tem dados novos
  if (!isContinuo()) {
    for (int i = 0; i < nHives; i++)
      if (!rt[i].have) lerColmeia(i);
  }

  // Copia consistente do estado (as notificacoes chegam noutra task).
  // As marcas de queda sao limpas aqui, para nao perder pacotes que cheguem durante o envio
  HiveRt snap[MAX_HIVES];
  portENTER_CRITICAL(&dataMux);
  memcpy(snap, rt, sizeof(rt));
  for (int i = 0; i < MAX_HIVES; i++) rt[i].quedaVista = rt[i].quedaNova = false;
  portEXIT_CRITICAL(&dataMux);

  // Cabecalho: 2 bytes bateria S3
  uint8_t payload[2 + MAX_HIVES * REC_SIZE];
  uint16_t sBat = TEM_BATERIA ? lerBateriaMv(BAT_PIN) : BAT_MV_SEM_BATERIA;
  payload[0] = sBat & 0xFF;
  payload[1] = (sBat >> 8) & 0xFF;
  int len = 2;
  int enviadas = 0;

  for (int i = 0; i < nHives; i++) {
    HiveRt &h = snap[i];
    if (!h.have) continue;

    unsigned b3 = 0, b4 = 0, b5 = 0;
    sscanf(hiveIds[i].addr + 9, "%x:%x:%x", &b3, &b4, &b5);

    bool caida = h.quedaVista || (h.quedaAtual & 0x01);
    bool conhecida = caida || (h.quedaAtual & 0x02);

    uint8_t *p = payload + len;
    p[0]  = h.temp10 & 0xFF;
    p[1]  = (h.temp10 >> 8) & 0xFF;
    p[2]  = h.hum;
    p[3]  = (uint8_t)h.soundMax;
    p[4]  = h.beamCount & 0xFF;
    p[5]  = (h.beamCount >> 8) & 0xFF;
    // bits 0-2 pior estado, bit3 tombada, bits 4-6 ultimo estado, bit7 queda conhecida
    p[6]  = (h.worst & 0x07) | (caida ? 0x08 : 0)
          | ((h.last & 0x07) << 4) | (conhecida ? 0x80 : 0);
    p[7]  = (uint8_t)min(255, (int)(h.freq / 4));
    p[8]  = (uint8_t)b3;     // ID da colmeia = ultimos 3 bytes do MAC BLE
    p[9]  = (uint8_t)b4;
    p[10] = (uint8_t)b5;
    p[11] = h.battMv & 0xFF;      // bateria do C6
    p[12] = (h.battMv >> 8) & 0xFF;
    len += REC_SIZE;
    enviadas++;
  }

  if (enviadas == 0) {
    Serial.println("[LW] Sem dados BLE novos, a enviar apenas bateria");
  }

  if (sBat == BAT_MV_SEM_BATERIA) Serial.println("[BAT] S3: sem leitura");
  else Serial.printf("[BAT] S3: %u mV (%d %%)\n", sBat, pctBateria(sBat));

  uint8_t dlBuf[16];
  size_t dlLen = 0;
  uint8_t dlPort = 0;
  LoRaWANEvent_t dlEvent;

  int16_t state = node.sendReceive(payload, len, FPORT_NORMAL, dlBuf, &dlLen, &dlPort, &dlEvent);
  Serial.printf("sendReceive: %d (%d colmeia(s), %d bytes)%s%s\n",
                state, enviadas, len, alarme ? " [ALARME]" : "", urgente ? " [QUEDA]" : "");
  if (state >= RADIOLIB_ERR_NONE && dlLen > 0) {
    tratarDownlink(dlBuf, dlLen, dlPort);
  }

  portENTER_CRITICAL(&dataMux);
  for (int i = 0; i < nHives; i++) {
    rt[i].soundMax = -128;
    rt[i].worst = rt[i].last;
    rt[i].alarm = false;
    rt[i].have = false;
  }
  portEXIT_CRITICAL(&dataMux);

  ultimoUplinkAt = millis();
  if (ultimoUplinkAt == 0) ultimoUplinkAt = 1;
  nextUplinkAt = millis() + UPLINK_INTERVAL_MS;
}