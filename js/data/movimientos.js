// MOVIMIENTOS DE ENEMIGO (telegrafiados). Cada enemigo (enemigos.js) elige uno de su "patron" por turnos y se ve de antemano: "NOVA ▸ 3".
// potencia                  multiplica el daño del enemigo   |   danioPorcentajeVidaMax: daño = % de la vida máxima del objetivo
// carga                     turnos que tarda en ejecutarse (1 = en su próximo turno; 3 = lo anuncia y pega al tercero)
// precision / evadible      precision % (por defecto 100); evadible:false = la velocidad no ayuda
// guardable                 false = la Guardia no lo reduce
// interrumpible             false = ni el break cancela la carga
// negableFactor             multiplica la probabilidad de que el Zoner anule este turno (0.6 = 40% más difícil)
// efectos                   mismos bloques que las habilidades: "yo" = el enemigo, "rival" = el jugador
// cura                      % de vida máxima que recupera
export const MOVIMIENTOS = {
  // --- Sombra errante ---
  zarpazo:  { nombre: "Zarpazo", potencia: 1.0, precision: 95, aviso: "prepara un zarpazo" },
  salto:    { nombre: "Salto",   potencia: 2.0, precision: 90, carga: 2, aviso: "se agazapa para saltar" },

  // --- Lobo de ceniza ---
  mordisco: { nombre: "Mordisco ardiente", potencia: 1.0, precision: 95, aviso: "enseña los colmillos",
              efectos: [{ tipo: "estado", estado: "quemadura", objetivo: "rival", turnos: 3 }] },
  aullido:  { nombre: "Aullido de brasas", potencia: 0, aviso: "aúlla, las brasas lo envuelven",
              efectos: [{ tipo: "estado", estado: "brasas", objetivo: "yo", turnos: 4 }] },
  rondar:   { nombre: "Rondar", potencia: 0, aviso: "empieza a rondar",
              efectos: [{ tipo: "estado", estado: "rondar", objetivo: "yo", turnos: 1 }] },
  embestida:{ nombre: "Embestida", potencia: 1.8, precision: 90, carga: 2, aviso: "retrocede para embestir" },

  // --- Coloso del vacío ---
  pisoton:  { nombre: "Pisotón", potencia: 1.0, precision: 95, aviso: "alza el pie" },
  absorber: { nombre: "Absorber vacío", potencia: 0, cura: 5, aviso: "absorbe el vacío a su alrededor" },
  nova:     { nombre: "NOVA", danioPorcentajeVidaMax: 65, carga: 3, evadible: false, negableFactor: 0.6, aviso: "concentra una energía desmedida" },
};
