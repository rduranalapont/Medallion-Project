// SISTEMA DE TIPOS (arquetipos): todo lo editable de cada arquetipo está aquí.
// Triángulo: Rushdown > Zoner > Grappler > Rushdown ("vence" = tipo al que le gana)

// Multiplicador del daño: ventaja = el atacante gana al defensor | desventaja = el atacante pierde contra él
export const MULTIPLICADORES = { ventaja: 1.25, desventaja: 0.75 };

// Textos de los botones de clase (info = texto al pasar el ratón por encima)
export const ACCIONES = {
  rush:    { nombre: "Rush",    info: "Gasta 3 de Impulso: ganas un turno extra (no gasta turno)" },
  guardia: { nombre: "Guardia", info: "Gasta 2 de Impulso y un turno: reduce a la mitad el siguiente daño y tu próxima habilidad hace x1.5" },
  negar:   { nombre: "Negar",   info: "Gasta turno e Impulso: probabilidad de anular el siguiente turno del enemigo" },
  huir:    { nombre: "Huir",    info: "Abandonar la pelea y volver al menú" },
};

// vidaMult / danioMult: multiplican la vida y el daño base que figuran en personajes.js
// impulsoInicial: segmentos de Impulso con los que empieza la pelea
// claseAccion: botón propio del arquetipo. rush / guardia / negar guardan sus números aquí.
export const TIPOS = {
  rushdown: { nombre: "Rushdown", vence: "zoner",    vidaMult: 1.00, danioMult: 0.85, impulsoInicial: 1, claseAccion: "rush",
              rush: { coste: 3, turnosExtra: 1 } },
  zoner:    { nombre: "Zoner",    vence: "grappler", vidaMult: 0.80, danioMult: 1.00, impulsoInicial: 1, claseAccion: "negar",
              negar: { probabilidades: { 1: 0.25, 2: 0.45, 3: 0.75 } } },          // segmentos gastados -> probabilidad de negar
  grappler: { nombre: "Grappler", vence: "rushdown", vidaMult: 1.35, danioMult: 1.00, impulsoInicial: 1, claseAccion: "guardia",
              guardia: { coste: 2, reduccion: 0.5, multiplicadorSiguienteGolpe: 1.5 } },
};
