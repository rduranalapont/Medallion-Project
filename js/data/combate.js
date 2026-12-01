// REGLAS GLOBALES DEL COMBATE (todos los números editables están aquí)

// Impulso: barra de 3 segmentos que tienen todos los personajes. Se recupera al empezar cada uno de tus turnos.
export const IMPULSO = { segmentos: 3, recuperaPorTurno: 1 };

// Evasión (a partir de la velocidad): base + (velocidad del objetivo − velocidad del atacante) × porPunto, con tope; más lo que den habilidades y estados.
export const EVASION = { base: 5, porPunto: 1, maxPorVelocidad: 35, maxTotal: 75 };
export const PRECISION = { min: 5, max: 100 };   // probabilidad de acertar (%) tras restar la evasión

// Break: cuando la barra de un enemigo llega a 0
//  1) pierde su siguiente turno (turnosAturdido) y recibe multiplicadorDanio de daño hasta que vuelva a actuar de verdad
//  2) en ese turno perdido su barra se rellena al 100 % y es resistenciaTrasBreak veces más resistente durante turnosResistencia turnos suyos
export const BREAK = { multiplicadorDanio: 1.5, resistenciaTrasBreak: 1.5, turnosResistencia: 2 };

// El daño devuelto por reflejo también baja la barra de break en esta proporción
export const REFLEJO = { breakPorDanio: 0.5 };
