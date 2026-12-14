# Hardware

Two kinds of devices:

| Device | Board | Role |
| :--- | :--- | :--- |
| Hive node | XIAO ESP32-C6 | Reads sensors, classifies hive state, exposes data over BLE |
| Gateway | XIAO ESP32-S3 + Wio-SX1262 | Reads the nodes over BLE, sends one LoRaWAN uplink (EU868, OTAA) |

## Sensors (hive node)

| Sensor | Wiring |
| :--- | :--- |
| DHT11 (KS0034) | [dht11.md](Ligações/dht11.md) |
| IR break-beam | [breakbeam.md](Ligações/breakbeam.md) |
| I2S microphone (SEN0327) | [microfone-i2s.md](Ligações/microfone-i2s.md) |
| Battery divider (2x 100k) | [bateria.md](Ligações/bateria.md) |

## Folders

- `Códigos Básicos/`: one sketch per component, for testing it alone
- `Comunicação BLE-LoRa/`: final firmware (`codigo-c6-atual.ino`, `codigo-s3-atual.ino`) and `ttn_decoder.js`
- `Ligações/`: wiring tables

## Build

Arduino IDE (or arduino-cli) with the ESP32 board package. Libraries: `DHT sensor library`, `NimBLE-Arduino`, `RadioLib` (7.0+), `Adafruit MPU6050` (only for the basic sketches).

## Hive state codes

`0` SEM_SINAL, `1` CALMA, `2` ATIVA, `3` SEM_RAINHA, `4` ALARME

## Gateway pairing

- Button **SCAN**: search for a new hive (60 s) / cancel
- Button **OK**: accept the hive found (30 s)
- Both buttons for 5 s: erase the hive list
- Up to 8 hives. Up to 3 use continuous BLE connections, above that the gateway polls them in rotation.

## Credentials

LoRaWAN keys (`appKey`, `nwkKey`, `devEUI`) must not be committed. Keep them in a local `secrets.h` that is in `.gitignore`.
