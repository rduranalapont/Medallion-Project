// CATÁLOGO DE HABILIDADES. Para crear una nueva basta con añadir un bloque aquí (no hay que tocar el motor).
// Cualquier personaje puede equipar cualquier habilidad; las de su arquetipo ("afín") dan más.
//
// afinidad     "rushdown" | "zoner" | "grappler" | null (neutra)
// precision    % base de acertar (se le resta la evasión del objetivo)      usos   veces por combate (null = ilimitadas)
// potencia     multiplica el daño del personaje (0 = no hace daño)           break  daño a la barra de break del enemigo
// pasos        [{potencia, break, efectos}] habilidad en varios turnos seguidos (un golpe recibido la interrumpe; el Rush permite encadenar)
// efectos      [{ tipo, objetivo: "yo" | "rival", ... }] se aplican al acertar (los de "yo" se aplican siempre)
//      tipo "estado"  { estado, turnos, stacks, turnosAfin }     (ver estados.js)
//      tipo "escudo"  { porcentaje, afinPorcentaje, turnos }     escudo = % de tu vida máxima
//      tipo "curar"   { porcentaje }      tipo "impulso" { valor }      tipo "limpiar" (quita tus debuffs y daño por turno)
//      tipo "bonoGolpe" { multiplicador } tu próxima habilidad hace más daño      tipo "retroceso" { porcentaje } pierdes vida
//      tipo "consumirEstado" { estado, vidaActualPorStack, breakPorStack }
// bonos        [{ si: {rush | guardiaActiva | rivalEstado}, potencia, break }] extras condicionales
// afin         lo que añade SOLO si la usa su arquetipo: { potencia, break, bonos, efectos, texto }
// pasiva       lo que da por llevarla equipada aunque no la uses: { afin: {mods, eventos, texto}, otro: {mods, texto} }
//      mods: danioHecho, danioRecibido, precision, evasion, velocidad, probNegar, regeneracion, reflejo, vidaMaxPct, impulsoInicial, escudoInicialPct
//      eventos: { negacionExitosa: [efectos], romperBreak: [efectos] }
export const HABILIDADES = {
  // ================= RUSHDOWN =================
  corte_rapido: {
    nombre: "Corte rápido", afinidad: "rushdown", precision: 100, usos: 10, potencia: 1.3, break: 20,
    descripcion: "Un tajo veloz y fiable. El golpe de todos los días.",
    afin: { bonos: [{ si: { rush: true }, break: 15 }], texto: "Si lo usas durante un Rush, +15 de break." },
    pasiva: { afin: { mods: { impulsoInicial: 1 }, texto: "Empiezas con 1 segmento de Impulso más." },
              otro: { mods: { evasion: 2 }, texto: "+2% de evasión." } },
  },
  hilo_carmesi: {
    nombre: "Hilo carmesí", afinidad: "rushdown", precision: 90, usos: 8, potencia: 0.7, break: 15,
    efectos: [{ tipo: "estado", estado: "hilo", objetivo: "rival", turnos: 4, stacks: 1 }],
    descripcion: "Daña poco, pero deja 1 Hilo en el rival (máx. 5, duran 4 turnos).",
    afin: { efectos: [{ tipo: "estado", estado: "hilo", objetivo: "rival", turnos: 4, stacks: 1 }], texto: "Deja 2 Hilos en vez de 1." },
    pasiva: { afin: { mods: { velocidad: 2 }, texto: "+2 de velocidad." }, otro: { mods: { velocidad: 1 }, texto: "+1 de velocidad." } },
  },
  tiron_del_hilo: {
    nombre: "Tirón del hilo", afinidad: "rushdown", precision: 95, usos: 3, potencia: 0.4, break: 0,
    efectos: [{ tipo: "consumirEstado", estado: "hilo", objetivo: "rival", vidaActualPorStack: 3, breakPorStack: 35 }],
    descripcion: "Consume los Hilos: por cada uno, 3% de la vida actual del rival y 35 de break. Sin Hilos casi no hace nada.",
    afin: { efectos: [{ tipo: "impulso", objetivo: "yo", valor: 1 }], texto: "Devuelve 1 segmento de Impulso." },
    pasiva: { afin: null, otro: null },
  },
  corte_cruzado: {
    nombre: "Corte cruzado", afinidad: "rushdown", precision: 90, usos: 4,
    pasos: [{ potencia: 0.7, break: 10 }, { potencia: 3.0, break: 60 }],
    descripcion: "Dos pasos seguidos: el segundo pega muy fuerte. Si te golpean entre medias, se pierde. Con Rush los encadenas.",
    afin: { texto: "El segundo paso no falla nunca.", sinFalloUltimoPaso: true },
    pasiva: { afin: null, otro: null },
  },
  paso_fantasma: {
    nombre: "Paso fantasma", afinidad: "rushdown", precision: 100, usos: 3, potencia: 0,
    efectos: [{ tipo: "estado", estado: "paso_fantasma", objetivo: "yo", turnos: 3, turnosAfin: 4 }],
    descripcion: "+25% de evasión durante 3 turnos.",
    afin: { texto: "Dura 1 turno más." },
    pasiva: { afin: { mods: { evasion: 5 }, texto: "+5% de evasión." }, otro: { mods: { evasion: 2 }, texto: "+2% de evasión." } },
  },

  // ================= GRAPPLER =================
  embate_tronco: {
    nombre: "Embate de tronco", afinidad: "grappler", precision: 85, usos: 9, potencia: 2.1, break: 28,
    descripcion: "Un golpe pesado. Algo impreciso.",
    afin: { bonos: [{ si: { guardiaActiva: true }, break: 25 }], texto: "Tras una Guardia, +25 de break." },
    pasiva: { afin: { mods: { vidaMaxPct: 5 }, texto: "+5% de vida máxima." }, otro: { mods: { vidaMaxPct: 2 }, texto: "+2% de vida máxima." } },
  },
  raiz_firme: {
    nombre: "Raíz firme", afinidad: "grappler", precision: 100, usos: 4, potencia: 0,
    efectos: [{ tipo: "estado", estado: "raiz_firme", objetivo: "yo", turnos: 3 }],
    descripcion: "Recibes 30% menos de daño durante 3 turnos.",
    afin: { efectos: [{ tipo: "estado", estado: "espinas_leves", objetivo: "yo", turnos: 3 }], texto: "Además devuelves 15% del daño recibido." },
    pasiva: { afin: { mods: { reflejo: 0.03 }, texto: "Devuelves 3% del daño recibido." }, otro: { mods: { reflejo: 0.01 }, texto: "Devuelves 1% del daño." } },
  },
  espinas_zarza: {
    nombre: "Espinas de zarza", afinidad: "grappler", precision: 100, usos: 3, potencia: 0,
    efectos: [{ tipo: "estado", estado: "espinas", objetivo: "yo", turnos: 3 }],
    descripcion: "Devuelves 25% del daño recibido durante 3 turnos; lo devuelto también baja el break.",
    afin: { efectos: [{ tipo: "estado", estado: "espinas_plus", objetivo: "yo", turnos: 3 }], texto: "Devuelves 35% en vez de 25%." },
    pasiva: { afin: null, otro: null },
  },
  savia_viva: {
    nombre: "Savia viva", afinidad: "grappler", precision: 100, usos: 2, potencia: 0,
    efectos: [{ tipo: "estado", estado: "savia", objetivo: "yo", turnos: 4 }],
    descripcion: "Recuperas 6% de vida por turno durante 4 turnos, pero haces 20% menos de daño.",
    afin: { efectos: [{ tipo: "estado", estado: "savia_firme", objetivo: "yo", turnos: 4 }], texto: "Sin la penalización de daño." },
    pasiva: { afin: null, otro: null },
  },
  carne_viva: {
    nombre: "Carne viva", afinidad: "grappler", precision: 100, usos: 2, potencia: 0,
    efectos: [{ tipo: "estado", estado: "carne_viva", objetivo: "yo", turnos: 2 }, { tipo: "bonoGolpe", objetivo: "yo", multiplicador: 2 }],
    descripcion: "Te expones (+30% de daño recibido, 2 turnos) y tu próxima habilidad hace x2 (se multiplica con la Guardia).",
    afin: { efectos: [{ tipo: "impulso", objetivo: "yo", valor: 1 }], texto: "Devuelve 1 segmento de Impulso." },
    pasiva: { afin: null, otro: null },
  },

  // ================= ZONER =================
  corriente_lenta: {
    nombre: "Corriente lenta", afinidad: "zoner", precision: 90, usos: 7, potencia: 0.5, break: 10,
    efectos: [{ tipo: "estado", estado: "corriente", objetivo: "rival", turnos: 4, turnosAfin: 5 }],
    descripcion: "Daño por turno: 4% de la vida máxima del rival, 4 turnos (se acumula hasta x2).",
    afin: { texto: "El daño por turno dura 1 turno más." },
    pasiva: { afin: { mods: { probNegar: 0.05 }, texto: "+5% de probabilidad de negar." }, otro: null },
  },
  bruma_salina: {
    nombre: "Bruma salina", afinidad: "zoner", precision: 95, usos: 3, potencia: 0,
    efectos: [{ tipo: "estado", estado: "bruma", objetivo: "rival", turnos: 3 }],
    descripcion: "El rival tiene 25% menos de precisión durante 3 turnos.",
    afin: { efectos: [{ tipo: "estado", estado: "bruma_plus", objetivo: "rival", turnos: 3 }], texto: "Además hace 10% menos de daño." },
    pasiva: { afin: { mods: { evasion: 4 }, texto: "+4% de evasión." }, otro: { mods: { evasion: 2 }, texto: "+2% de evasión." } },
  },
  concha_marea: {
    nombre: "Concha de marea", afinidad: "zoner", precision: 100, usos: 3, potencia: 0,
    efectos: [{ tipo: "escudo", objetivo: "yo", porcentaje: 30, afinPorcentaje: 40, turnos: 3 }],
    descripcion: "Escudo del 30% de tu vida máxima durante 3 turnos.",
    afin: { texto: "El escudo es del 40%." },
    pasiva: { afin: { mods: { escudoInicialPct: 10 }, texto: "Empiezas el combate con un escudo del 10%." }, otro: { mods: { escudoInicialPct: 5 }, texto: "Empiezas con un escudo del 5%." } },
  },
  calma_tormenta: {
    nombre: "Calma antes de la tormenta", afinidad: "zoner", precision: 100, usos: 2, potencia: 0,
    efectos: [{ tipo: "estado", estado: "calma", objetivo: "yo", turnos: 3 }],
    descripcion: "Tus negaciones no fallan durante 3 turnos.",
    afin: { efectos: [{ tipo: "estado", estado: "calma_plus", objetivo: "yo", turnos: 5 }], texto: "Además +20% de probabilidad de negar durante 5 turnos." },
    pasiva: { afin: { mods: { probNegar: 0.08 },
                      eventos: { negacionExitosa: [{ tipo: "estado", estado: "expuesto", objetivo: "rival", turnos: 2 }] },
                      texto: "+8% de probabilidad de negar. Si niegas un turno, la barra de break del enemigo baja 50% más rápido durante 2 turnos." },
              otro: null },
  },
  marejada: {
    nombre: "Marejada", afinidad: "zoner", precision: 70, usos: 3, potencia: 2.4, break: 35,
    descripcion: "Una ola enorme. Muy potente, pero falla a menudo.",
    afin: { bonos: [{ si: { rivalEstado: "corriente" }, potencia: 0.6, break: 20 }], texto: "Si el rival tiene Corriente, +0.6 de potencia y +20 de break." },
    pasiva: { afin: null, otro: null },
  },

  // ================= NEUTRAS =================
  golpe_desesperado: {
    nombre: "Golpe desesperado", afinidad: null, precision: 100, usos: null, potencia: 0.8, break: 8,
    efectos: [{ tipo: "retroceso", objetivo: "yo", porcentaje: 5 }],
    descripcion: "Siempre disponible, pero débil y te cuesta el 5% de tu vida.",
    pasiva: { otro: null },
  },
  tonico_campo: {
    nombre: "Tónico de campo", afinidad: null, precision: 100, usos: 2, potencia: 0,
    efectos: [{ tipo: "curar", objetivo: "yo", porcentaje: 25 }],
    descripcion: "Recuperas 25% de tu vida máxima.",
    pasiva: { otro: null },
  },
  furia_breve: {
    nombre: "Furia breve", afinidad: null, precision: 100, usos: 3, potencia: 0,
    efectos: [{ tipo: "estado", estado: "furia", objetivo: "yo", turnos: 3 }],
    descripcion: "+25% de daño durante 3 turnos.",
    pasiva: { otro: null },
  },
  rompeguardia: {
    nombre: "Rompeguardia", afinidad: null, precision: 90, usos: 3, potencia: 0.3, break: 15,
    efectos: [{ tipo: "estado", estado: "debilitado", objetivo: "rival", turnos: 3 }],
    descripcion: "El rival recibe 20% más de daño durante 3 turnos.",
    pasiva: { otro: null },
  },
};
