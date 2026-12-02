#include <Wire.h>
#include <Adafruit_MPU6050.h>

Adafruit_MPU6050 mpu;

void setup() {
  Serial.begin(115200);
  Wire.begin(D4, D5); //SDA. SCL

  if (!mpu.begin()) {
    Serial.println("Sensor nao encontrado!");
    while (1) delay(10);
  }
  Serial.println("Sensor encontrado e a funcionar!");
}

void loop() {
  sensors_event_t a, g, temp;
  mpu.getEvent(&a, &g, &temp);

  Serial.printf("Acel: %.2f %.2f %.2f m/s2 | Giro: %.2f %.2f %.2f rad/s\n",
                a.acceleration.x, a.acceleration.y, a.acceleration.z,
                g.gyro.x, g.gyro.y, g.gyro.z);
  delay(500);
}
