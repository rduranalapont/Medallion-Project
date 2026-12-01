// ESTADOS (buffs, debuffs, daño por turno y marcas). Los usan habilidades (habilidades.js) y movimientos de enemigos (movimientos.js).
// tipo: "buff" | "debuff" | "dot" | "marca"       maxStacks: acumulaciones máximas       escala: true = el efecto se multiplica por las acumulaciones
// mods (se suman):
//   danioHecho / danioRecibido (0.25 = +25 %)   precision / evasion (puntos de %)   velocidad   probNegar (0.2 = +20 %)
//   regeneracion (% de vida máx. por turno)     reflejo (fracción del daño recibido que se devuelve)   breakRecibido (+0.5 = el break baja 50 % más)
// dot: { porcentajeVidaMax } daño al empezar el turno de quien lo sufre (por acumulación)
export const ESTADOS = {
  // --- Rushdown ---
  hilo:          { nombre: "Hilo",          tipo: "marca",  maxStacks: 5 },
  paso_fantasma: { nombre: "Paso fantasma", tipo: "buff",   mods: { evasion: 25 } },
  // --- Grappler ---
  raiz_firme:    { nombre: "Raíz firme",    tipo: "buff",   mods: { danioRecibido: -0.30 } },
  espinas:       { nombre: "Espinas",       tipo: "buff",   mods: { reflejo: 0.25 } },
  espinas_plus:  { nombre: "Espinas+",      tipo: "buff",   mods: { reflejo: 0.10 } },
  espinas_leves: { nombre: "Espinas leves", tipo: "buff",   mods: { reflejo: 0.15 } },
  savia:         { nombre: "Savia viva",    tipo: "buff",   mods: { regeneracion: 6, danioHecho: -0.20 } },
  savia_firme:   { nombre: "Savia firme",   tipo: "buff",   mods: { danioHecho: 0.20 } },
  carne_viva:    { nombre: "Carne viva",    tipo: "debuff", mods: { danioRecibido: 0.30 } },
  // --- Zoner ---
  corriente:     { nombre: "Corriente",     tipo: "dot",    maxStacks: 2, dot: { porcentajeVidaMax: 4 } },
  bruma:         { nombre: "Bruma salina",  tipo: "debuff", mods: { precision: -25 } },
  bruma_plus:    { nombre: "Bruma densa",   tipo: "debuff", mods: { danioHecho: -0.10 } },
  calma:         { nombre: "Calma",         tipo: "buff",   mods: { probNegar: 1 } },
  calma_plus:    { nombre: "Calma+",        tipo: "buff",   mods: { probNegar: 0.20 } },
  // --- Neutros ---
  furia:         { nombre: "Furia",         tipo: "buff",   mods: { danioHecho: 0.25 } },
  debilitado:    { nombre: "Guardia rota",  tipo: "debuff", mods: { danioRecibido: 0.20 } },
  expuesto:      { nombre: "Expuesto",      tipo: "debuff", mods: { breakRecibido: 0.50 } },
  // --- Enemigos ---
  quemadura:     { nombre: "Quemadura",     tipo: "dot",    maxStacks: 3, dot: { porcentajeVidaMax: 3 } },
  brasas:        { nombre: "Brasas",        tipo: "buff",   maxStacks: 3, escala: true, mods: { danioHecho: 0.15 } },
  rondar:        { nombre: "Rondar",        tipo: "buff",   mods: { evasion: 30 } },
};
