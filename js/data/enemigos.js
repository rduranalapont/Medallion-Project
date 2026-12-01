// Enemigos. vidaMax = vida total | danio = daño base (cada movimiento lo multiplica, ver movimientos.js)
// break = barra de break (más alta = más difícil de romper; un enemigo débil ~100, un tanque 500+)  | velocidad = evasión (ver data/combate.js)
// patron = movimientos que va repitiendo en ese orden (ids de data/movimientos.js); se ven de antemano
// Opcional: breakBloqueadoSalvo = ["id"] el break solo funciona mientras prepara ese movimiento
// tipo: "rushdown" | "zoner" | "grappler" (ver data/tipos.js)
// Opcionales: intro = frase al empezar la pelea | tamano = escala al dibujarlo (1 = normal)
export const ENEMIGOS = {
  generico_01: { id: "generico_01", nombre: "Sombra errante", tipo: "zoner", color: "#7a2e4d", vidaMax: 60, danio: 7, break: 100, velocidad: 8,
                 patron: ["zarpazo", "zarpazo", "salto"],
                 descripcion: "Una presencia difusa que aparece sin previo aviso. Sus ataques mantienen al rival a distancia." },
  lobo_ceniza: { id: "lobo_ceniza", nombre: "Lobo de ceniza", tipo: "grappler", color: "#8a6d3b", vidaMax: 90, danio: 8, break: 200, velocidad: 12,
                 patron: ["mordisco", "aullido", "mordisco", "embestida", "rondar"],
                 intro: "Un lobo de ceniza te corta el paso",
                 descripcion: "Depredador de las tierras calcinadas. Se abalanza sobre sus objetivos y no les da tregua." },
  coloso_vacio: { id: "coloso_vacio", nombre: "Coloso del vacío", tipo: "grappler", color: "#241a3a", vidaMax: 200, danio: 14, break: 160, velocidad: 4, tamano: 1.25,
                  patron: ["pisoton", "pisoton", "absorber", "nova"], breakBloqueadoSalvo: ["nova"],
                  intro: "El Coloso del vacío te mira... no hay forma de ganar esto",
                  descripcion: "Una criatura gigantesca surgida del vacío. Su fuerza descomunal convierte cada golpe en una amenaza." },
};
