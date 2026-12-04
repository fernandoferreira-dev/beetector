#include <Wire.h>
#include <Adafruit_MPU6050.h>

Adafruit_MPU6050 mpu;

const int BUZZER_PIN = D2;

// Limites (m/s2)
const float FREEFALL_TH = 3.0;              // abaixo disto = queda livre (~0.3 g)
const float IMPACT_TH = 25.0;               // acima disto = impacto (~2.5 g)
const unsigned long FREEFALL_MIN_MS = 60;   // duracao minima da queda livre
const unsigned long IMPACT_WINDOW_MS = 800; // tempo maximo ate ao impacto

bool inFreefall = false;
bool waitingImpact = false;
unsigned long freefallStart = 0;
unsigned long freefallEnd = 0;

void alarme() {
  Serial.println("QUEDA DETETADA!");
  for (int i = 0; i < 10; i++) {
    digitalWrite(BUZZER_PIN, HIGH);
    delay(200);
    digitalWrite(BUZZER_PIN, LOW);
    delay(200);
  }
}

void setup() {
  Serial.begin(115200);
  pinMode(BUZZER_PIN, OUTPUT);
  digitalWrite(BUZZER_PIN, LOW);

  Wire.begin(D4, D5);  // SDA, SCL

  if (!mpu.begin()) {
    Serial.println("Sensor nao encontrado!");
    while (1) delay(10);
  }
  mpu.setAccelerometerRange(MPU6050_RANGE_16_G);
  mpu.setFilterBandwidth(MPU6050_BAND_44_HZ);
  Serial.println("MPU6050 OK");
}

void loop() {
  sensors_event_t a, g, temp;
  mpu.getEvent(&a, &g, &temp);

  float mag = sqrt(a.acceleration.x * a.acceleration.x +
                   a.acceleration.y * a.acceleration.y +
                   a.acceleration.z * a.acceleration.z);
  unsigned long now = millis();

  if (mag < FREEFALL_TH) {
    if (!inFreefall) {
      inFreefall = true;
      freefallStart = now;
    }
  } else {
    if (inFreefall) {
      if (now - freefallStart >= FREEFALL_MIN_MS) {
        waitingImpact = true;
        freefallEnd = now;
      }
      inFreefall = false;
    }
    if (waitingImpact) {
      if (mag > IMPACT_TH) {
        alarme();
        waitingImpact = false;
      } else if (now - freefallEnd > IMPACT_WINDOW_MS) {
        waitingImpact = false;
      }
    }
  }

  delay(10);
}