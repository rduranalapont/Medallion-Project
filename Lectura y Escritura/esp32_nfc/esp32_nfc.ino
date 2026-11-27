#include <SPI.h>
#include <MFRC522.h>
#include <WiFi.h>
#include <WebServer.h>

const char* AP_SSID = "Medallion";
const char* AP_PASS = "medallion123";   // mínimo 8 caracteres

// RC522
#define SS_PIN  5
#define RST_PIN 27

// TFT (solo se mantiene inactivo para que no interfiera en el bus SPI)
#define TFT_CS  15
#define TFT_DC  2
#define TFT_RST 4

MFRC522 rfid(SS_PIN, RST_PIN);
MFRC522::MIFARE_Key key;
WebServer server(80);

String ultimoId = "";
String ultimoUid = "";
unsigned long seq = 0;

void enviarJson() {
  server.sendHeader("Access-Control-Allow-Origin", "*");
  String json = "{\"id\":\"" + ultimoId + "\",\"uid\":\"" + ultimoUid + "\",\"n\":" + String(seq) + "}";
  server.send(200, "application/json", json);
}

String uidToString(MFRC522::Uid &uid) {
  String s = "";
  for (byte i = 0; i < uid.size; i++) {
    if (uid.uidByte[i] < 0x10) s += "0";
    s += String(uid.uidByte[i], HEX);
  }
  s.toUpperCase();
  return s;
}

// Intenta leer {"id":"..."} de los bloques 4-6. Devuelve "" si no hay.
String leerIdDeBloques() {
  byte buf[18];
  char txt[49] = {0};

  if (rfid.PCD_Authenticate(MFRC522::PICC_CMD_MF_AUTH_KEY_A, 7, &key, &(rfid.uid)) != MFRC522::STATUS_OK)
    return "";

  for (byte b = 0; b < 3; b++) {
    byte n = sizeof(buf);
    if (rfid.MIFARE_Read(4 + b, buf, &n) != MFRC522::STATUS_OK) return "";
    memcpy(txt + b * 16, buf, 16);
  }

  String t = String(txt);
  int a = t.indexOf("\"id\":\"");
  if (a < 0) return "";
  a += 6;
  int e = t.indexOf("\"", a);
  if (e <= a) return "";
  return t.substring(a, e);
}

void setup() {
  Serial.begin(115200);
  delay(500);

  // TFT: dejarlo inactivo para que no interfiera con el RC522
  pinMode(TFT_CS,  OUTPUT); digitalWrite(TFT_CS,  HIGH);  // CS desactivado
  pinMode(TFT_DC,  OUTPUT); digitalWrite(TFT_DC,  LOW);
  pinMode(TFT_RST, OUTPUT); digitalWrite(TFT_RST, HIGH);  // sin resetear

  SPI.begin(18, 19, 23, SS_PIN);   // SCK, MISO, MOSI, SS
  rfid.PCD_Init();
  for (byte i = 0; i < 6; i++) key.keyByte[i] = 0xFF;

  // Comprobación del lector: debe mostrar una versión (0x91 o 0x92), no 0x00 ni 0xFF
  Serial.print("Version RC522: 0x");
  Serial.println(rfid.PCD_ReadRegister(MFRC522::VersionReg), HEX);

  WiFi.mode(WIFI_AP);
  WiFi.softAP(AP_SSID, AP_PASS);
  Serial.print("WiFi: "); Serial.println(AP_SSID);
  Serial.print("IP: ");   Serial.println(WiFi.softAPIP());   // 192.168.4.1

  server.on("/", []() { server.send(200, "text/plain", "ESP32 NFC OK. Usa /nfc"); });
  server.on("/nfc", enviarJson);
  server.begin();
}

void loop() {
  server.handleClient();

  if (!rfid.PICC_IsNewCardPresent()) return;
  if (!rfid.PICC_ReadCardSerial()) return;

  ultimoUid = uidToString(rfid.uid);
  String idBloques = leerIdDeBloques();
  ultimoId = (idBloques != "") ? idBloques : ultimoUid;
  seq++;

  Serial.println("Leido: " + ultimoId + " (UID " + ultimoUid + ")");

  rfid.PICC_HaltA();
  rfid.PCD_StopCrypto1();
  delay(300);
}
