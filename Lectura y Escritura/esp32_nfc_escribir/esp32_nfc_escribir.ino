#include <SPI.h>
#include <MFRC522.h>
MFRC522 rfid(5, 27);              // SS=5, RST=27 (SCK18 MISO19 MOSI23)
MFRC522::MIFARE_Key key;

void setup() {
  Serial.begin(115200); pinMode(15, OUTPUT); digitalWrite(15, HIGH);   // TFT (CS=15) desactivado: comparte bus SPI
  SPI.begin(); rfid.PCD_Init();
  for (byte i = 0; i < 6; i++) key.keyByte[i] = 0xFF;
  Serial.println("Escribe el id del personaje (ej: agua_01) y pulsa Enter");
}

void loop() {
  if (!Serial.available()) return;
  String id = Serial.readStringUntil('\n'); id.trim();
  if (!id.length()) return;
  String json = "{\"id\":\"" + id + "\"}";
  if (json.length() > 47) { Serial.println("Id demasiado largo"); return; }

  Serial.println("Acerca la medalla...");
  while (!rfid.PICC_IsNewCardPresent() || !rfid.PICC_ReadCardSerial()) delay(50);

  byte datos[48] = {0};
  memcpy(datos, json.c_str(), json.length());
  bool ok = rfid.PCD_Authenticate(MFRC522::PICC_CMD_MF_AUTH_KEY_A, 7, &key, &rfid.uid) == MFRC522::STATUS_OK;
  for (byte b = 0; ok && b < 3; b++)
    ok = rfid.MIFARE_Write(4 + b, datos + b * 16, 16) == MFRC522::STATUS_OK;

  if (ok) Serial.println("OK: " + json); else Serial.println("Error al escribir");
  rfid.PICC_HaltA(); rfid.PCD_StopCrypto1();
  Serial.println("Escribe otro id...");
}
