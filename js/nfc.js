// Consulta al ESP32 por WiFi cada 0,5 s. El ESP32 responde: {"id":"agua_01","n":3}
import { cargarPersonaje } from "./estado.js";

const ESP_URL = "http://192.168.4.1/nfc";   // IP fija del ESP32 en su propia red WiFi
let ultimo = null;                            // última lectura vista (n)

async function consultar() {
  try {
    const r = await fetch(ESP_URL, { cache: "no-store", signal: AbortSignal.timeout(1500) });
    const { id, n } = await r.json();
    if (ultimo === null) { ultimo = n; console.log("[NFC] conectado al ESP32"); return; }   // ignora lecturas anteriores a abrir el juego
    if (n !== ultimo) {
      ultimo = n;
      console.log("[NFC] medalla:", id);
      if (id) cargarPersonaje(id);
    }
  } catch (e) { ultimo = null; }   // sin conexión: reintenta en el siguiente ciclo
}

export function iniciarNFC() { setInterval(consultar, 500); }
