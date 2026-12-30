// ESP32 + SparkFun M6E Nano (or M7E Hecto). Reader TX -> GPIO16, reader RX -> GPIO17.
// Install "SparkFun Simultaneous RFID Tag Reader Library" from the Arduino Library Manager.
#include "SparkFun_UHF_RFID_Reader.h"
RFID reader;
String lastTag; unsigned long lastSeen = 0;

void setup() {
  Serial.begin(115200);
  Serial2.begin(115200, SERIAL_8N1, 16, 17);
  reader.begin(Serial2);
  reader.setTagProtocol();
  reader.setAntennaPort();
  reader.setRegion(REGION_INDIA);
  reader.setReadPower(500);   // 5 dBm, short range for bench testing
  reader.startReading();
}

void loop() {
  if (!reader.check() || reader.parseResponse() != RESPONSE_IS_TAGFOUND) return;
  String epc;
  for (byte i = 0; i < reader.getTagEPCBytes(); i++) {
    char hex[3]; sprintf(hex, "%02X", reader.msg[31 + i]); epc += hex;
  }
  if (epc != lastTag || millis() - lastSeen > 10000) Serial.println(epc);
  lastTag = epc; lastSeen = millis();
}
