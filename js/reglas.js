// REGLAS del combate (sin HTML ni canvas): impulso, habilidades, estados, break, movimientos de enemigos y turnos.
// combate.js las usa y muestra el resultado. Todo el contenido (números, habilidades, movimientos) vive en js/data/.
import { TIPOS, MULTIPLICADORES } from "./data/tipos.js";
import { IMPULSO, EVASION, PRECISION, BREAK, REFLEJO } from "./data/combate.js";
import { ESTADOS } from "./data/estados.js";
import { HABILIDADES } from "./data/habilidades.js";
import { MOVIMIENTOS } from "./data/movimientos.js";

const rnd = (b) => (b.rng ?? Math.random)();
const clamp = (x, a, z) => Math.min(z, Math.max(a, x));
const otro = (q) => (q === "jugador" ? "enemigo" : "jugador");

export function multiplicadorTipo(atacante, defensor) {
  if (TIPOS[atacante].vence === defensor) return MULTIPLICADORES.ventaja;
  if (TIPOS[defensor].vence === atacante) return MULTIPLICADORES.desventaja;
  return 1;
}

// ---------- Estadísticas: pasivas equipadas + estados activos ----------
export function mod(u, clave) {
  let t = u.pasivas[clave] ?? 0;
  for (const s of u.estados) {
    const d = ESTADOS[s.id], m = d.mods?.[clave];
    if (m) t += m * (d.escala ? s.stacks : 1);
  }
  return t;
}
const velocidad = (u) => u.velocidad + mod(u, "velocidad");
export function evasion(atacante, objetivo) {
  const porVel = clamp(EVASION.base + (velocidad(objetivo) - velocidad(atacante)) * EVASION.porPunto, 0, EVASION.maxPorVelocidad);
  return clamp(porVel + mod(objetivo, "evasion"), 0, EVASION.maxTotal);
}
export function probAcierto(atacante, objetivo, precision, sinEvasion = false) {
  return clamp(precision + mod(atacante, "precision") - (sinEvasion ? 0 : evasion(atacante, objetivo)), PRECISION.min, PRECISION.max);
}

// ---------- Creación de la batalla ----------
function pasivasDe(tipo, ids) {
  const mods = {}, eventos = {};
  for (const id of ids) {
    const h = HABILIDADES[id], p = h?.pasiva?.[h.afinidad === tipo ? "afin" : "otro"];
    if (!p) continue;
    for (const [k, v] of Object.entries(p.mods ?? {})) mods[k] = (mods[k] ?? 0) + v;
    for (const [ev, efs] of Object.entries(p.eventos ?? {})) (eventos[ev] ??= []).push(...efs);
  }
  return { mods, eventos };
}

const luchador = (d, vidaMax, danio, vel) => ({
  nombre: d.nombre, tipo: d.tipo, color: d.color, vida: vidaMax, vidaMax, danio, velocidad: vel,
  tamano: d.tamano ?? 1, sprite: d.sprite ?? null, anclaX: d.anclaX ?? 0.5, retrato: d.retrato ?? null,
  estados: [], escudo: null, guardia: false, bonoGolpe: 1, negar: null, pasivas: {}, eventos: {},
  impulso: 0, slots: [], combo: null, rushEsteTurno: false,
});

export function crearBatalla(personaje, enemigo, equipadas = []) {
  const T = TIPOS[personaje.tipo];
  const ids = equipadas.filter((id) => HABILIDADES[id]).slice(0, 4);
  const { mods, eventos } = pasivasDe(personaje.tipo, ids);
  const vidaMax = Math.round(personaje.vida * T.vidaMult * (1 + (mods.vidaMaxPct ?? 0) / 100));
  const j = luchador(personaje, vidaMax, personaje.danio * T.danioMult, personaje.velocidad ?? 10);
  j.pasivas = mods; j.eventos = eventos;
  j.impulso = Math.min(IMPULSO.segmentos, T.impulsoInicial + (mods.impulsoInicial ?? 0));
  j.slots = ids.map((id) => ({ id, usos: HABILIDADES[id].usos ?? null }));       // usos null = ilimitados
  if (mods.escudoInicialPct) j.escudo = { valor: Math.round(vidaMax * mods.escudoInicialPct / 100), turnos: 99 };

  const e = luchador(enemigo, enemigo.vidaMax, enemigo.danio, enemigo.velocidad ?? 10);
  e.break = enemigo.break ? { max: enemigo.break, actual: enemigo.break } : null;
  e.roto = null; e.resistBreak = null;
  e.patron = enemigo.patron ?? ["zarpazo"]; e.idx = 0; e.bloqueoBreak = enemigo.breakBloqueadoSalvo ?? null;
  elegirIntencion(e);
  return { jugador: j, enemigo: e, ronda: 1, turno: "jugador", restantes: 1, ganador: null };
}

// El enemigo decide (y muestra) su próximo movimiento
function elegirIntencion(e, msgs) {
  const id = e.patron[e.idx++ % e.patron.length], m = MOVIMIENTOS[id];
  e.intencion = { mov: id, cuenta: m.carga ?? 1 };
  if (msgs && e.intencion.cuenta > 1) msgs.push(`${e.nombre} ${m.aviso ?? "se prepara"}: ${m.nombre} ▸ ${e.intencion.cuenta}.`);
  return e.intencion;
}

// ---------- Estados, escudos y efectos ----------
function aplicarEstado(u, id, turnos, stacks = 1) {
  const max = ESTADOS[id].maxStacks ?? 1, s = u.estados.find((x) => x.id === id);
  if (s) { s.stacks = Math.min(max, s.stacks + stacks); s.turnos = Math.max(s.turnos, turnos); }
  else u.estados.push({ id, turnos, stacks: Math.min(max, stacks) });
}

function cumple(si, u, o) {
  if (!si) return true;
  if (si.rush !== undefined && u.rushEsteTurno !== si.rush) return false;
  if (si.guardiaActiva && u.bonoGolpe <= 1) return false;
  if (si.rivalEstado && !o.estados.some((s) => s.id === si.rivalEstado)) return false;
  return true;
}

function emitir(b, quien, evento, msgs) {
  for (const ef of b[quien].eventos[evento] ?? []) aplicarEfecto(b, quien, ef, { afin: true }, msgs);
}

function aplicarEfecto(b, quien, ef, ctx, msgs) {
  const u = b[quien], r = b[otro(quien)], objetivo = ef.objetivo === "rival" ? r : u;
  const propio = objetivo === u ? 1 : 0;           // un efecto sobre uno mismo gasta 1 turno al terminar el actual: se compensa
  switch (ef.tipo) {
    case "estado": aplicarEstado(objetivo, ef.estado, ((ctx.afin && ef.turnosAfin) || ef.turnos) + propio, ef.stacks ?? 1); break;
    case "escudo": {
      const valor = Math.round(u.vidaMax * ((ctx.afin && ef.afinPorcentaje) || ef.porcentaje) / 100);
      u.escudo = { valor: (u.escudo?.valor ?? 0) + valor, turnos: ef.turnos + 1 };
      msgs.push(`${u.nombre} gana un escudo de ${valor}.`); break;
    }
    case "curar": {
      const c = Math.min(u.vidaMax - u.vida, Math.round(u.vidaMax * ef.porcentaje / 100));
      u.vida += c; msgs.push(`${u.nombre} recupera ${c} de vida.`); break;
    }
    case "impulso": u.impulso = Math.min(IMPULSO.segmentos, u.impulso + ef.valor); break;
    case "limpiar": u.estados = u.estados.filter((s) => ESTADOS[s.id].tipo === "buff"); break;
    case "bonoGolpe": u.bonoGolpe *= ef.multiplicador; break;      // se multiplica con el de la Guardia
    case "retroceso": u.vida = Math.max(1, u.vida - Math.round(u.vidaMax * ef.porcentaje / 100)); break;
    case "consumirEstado": {
      const s = r.estados.find((x) => x.id === ef.estado);
      if (!s) { msgs.push("No había Hilos que tirar."); break; }
      if (ef.vidaActualPorStack) {
        const d = Math.max(1, Math.round(r.vida * ef.vidaActualPorStack / 100 * s.stacks));
        r.vida = Math.max(0, r.vida - d); msgs.push(`${s.stacks} Hilo(s) tirados: ${d} de daño.`);
      }
      if (ef.breakPorStack) quitarBreak(b, ef.breakPorStack * s.stacks, msgs);
      r.estados = r.estados.filter((x) => x !== s); break;
    }
  }
}

// ---------- Daño y break ----------
function danioBase(a, o, potencia) {
  let d = a.danio * potencia * multiplicadorTipo(a.tipo, o.tipo) * (1 + mod(a, "danioHecho")) * (1 + mod(o, "danioRecibido"));
  if (o.roto) d *= BREAK.multiplicadorDanio;
  return d;
}

// Aplica un golpe: guardia, escudo, vida, interrupción de combos y reflejo. Devuelve el daño que llegó a la vida.
function recibirDanio(b, quien, cantidad, msgs, guardable = true) {
  const o = b[quien], a = b[otro(quien)];
  let d = Math.max(1, Math.round(cantidad));
  const bruto = d;                                    // el reflejo se calcula sobre el golpe completo, antes de guardia y escudo
  if (guardable && o.guardia) { d = Math.ceil(d * (1 - (TIPOS[o.tipo].guardia?.reduccion ?? 0.5))); o.guardia = false; msgs.push("La Guardia amortigua el golpe."); }
  if (o.escudo) {
    const abs = Math.min(o.escudo.valor, d); o.escudo.valor -= abs; d -= abs;
    if (o.escudo.valor <= 0) o.escudo = null;
    if (abs) msgs.push(`El escudo absorbe ${abs}.`);
  }
  o.vida = Math.max(0, o.vida - d);
  if (d > 0 && o.combo) { o.combo = null; msgs.push("¡Combo interrumpido!"); }
  const ref = mod(o, "reflejo");
  if (ref > 0 && a.vida > 0) {
    const r = Math.max(1, Math.round(bruto * ref)); a.vida = Math.max(0, a.vida - r); msgs.push(`${r} de daño devuelto.`);
    if (a.break) quitarBreak(b, r * REFLEJO.breakPorDanio, msgs, true);
  }
  return d;
}

function quitarBreak(b, cantidad, msgs, silencio = false) {
  const e = b.enemigo;
  if (!e.break || e.roto || cantidad <= 0) return;
  const abierto = !e.bloqueoBreak || e.bloqueoBreak.includes(e.intencion?.mov);
  if (!abierto) { if (!silencio) msgs.push(`La armadura de ${e.nombre} bloquea el break.`); return; }
  const f = (1 + mod(e, "breakRecibido")) / (e.resistBreak ? BREAK.resistenciaTrasBreak : 1);
  e.break.actual = Math.max(0, e.break.actual - cantidad * f);
  if (e.break.actual <= 0) {
    e.roto = { fase: 1 };
    const m = MOVIMIENTOS[e.intencion?.mov];
    if (e.intencion && e.intencion.cuenta > 1 && m?.interrumpible !== false) { msgs.push(`¡${e.nombre} pierde la concentración!`); e.intencion = null; }
    msgs.push(`¡BREAK! ${e.nombre} pierde su próximo turno y recibe más daño.`);
    emitir(b, "jugador", "romperBreak", msgs);
  }
}

// ---------- Habilidades del jugador ----------
export function puedeHabilidad(u, id) {
  const s = u.slots.find((x) => x.id === id);
  return !!s && (s.usos === null || s.usos > 0);
}

// Números finales de una habilidad para un tipo concreto (los usa el menú de equipar y las ayudas)
export function resumenHabilidad(tipo, id) {
  const h = HABILIDADES[id], afin = h.afinidad === tipo;
  const paso = h.pasos?.[h.pasos.length - 1];
  return {
    afin, potencia: (paso?.potencia ?? h.potencia ?? 0) + (afin ? h.afin?.potencia ?? 0 : 0),
    break: (paso?.break ?? h.break ?? 0) + (afin ? h.afin?.break ?? 0 : 0),
    precision: h.precision, usos: h.usos ?? null, pasos: h.pasos?.length ?? 1,
  };
}

function usarHabilidad(b, id, msgs) {
  const u = b.jugador, o = b.enemigo, h = HABILIDADES[id], slot = u.slots.find((s) => s.id === id);
  const afin = h.afinidad === u.tipo, ctx = { afin };
  // varios pasos: continúa el combo si es la misma habilidad; si no, se pierde
  let paso = 0;
  if (h.pasos) { paso = u.combo?.id === id ? u.combo.paso : 0; if (u.combo && u.combo.id !== id) msgs.push("El combo anterior se pierde."); }
  else if (u.combo) { u.combo = null; msgs.push("El combo anterior se pierde."); }
  if (paso === 0 && slot.usos !== null) slot.usos--;
  const st = h.pasos?.[paso], ultimo = !h.pasos || paso === h.pasos.length - 1;

  let potencia = st ? st.potencia : (h.potencia ?? 0), brk = (st ? st.break : h.break) ?? 0;
  const efectos = [...(st ? st.efectos ?? [] : h.efectos ?? [])];
  if (afin && h.afin && ultimo) {
    potencia += h.afin.potencia ?? 0; brk += h.afin.break ?? 0; efectos.push(...(h.afin.efectos ?? []));
  }
  for (const bn of [...(h.bonos ?? []), ...(afin ? h.afin?.bonos ?? [] : [])]) {
    if (cumple(bn.si, u, o)) { potencia += bn.potencia ?? 0; brk += bn.break ?? 0; }
  }

  const alRival = potencia > 0 || brk > 0 || efectos.some((e) => e.objetivo === "rival");
  const nombre = h.pasos ? `${h.nombre} (${paso + 1}/${h.pasos.length})` : h.nombre;
  let acierta = true;
  if (alRival) {
    const sinFallo = afin && h.afin?.sinFalloUltimoPaso && ultimo;
    acierta = sinFallo || rnd(b) * 100 < probAcierto(u, o, h.precision);
  }
  const mult = multiplicadorTipo(u.tipo, o.tipo), bono = u.bonoGolpe;
  u.bonoGolpe = 1;

  if (!acierta) {
    msgs.push(`${u.nombre} usa ${nombre}, pero falla.`);
    u.combo = null;
    for (const ef of efectos) if (ef.objetivo !== "rival") aplicarEfecto(b, "jugador", ef, ctx, msgs);
    return;
  }
  if (potencia > 0) {
    const d = recibirDanio(b, "enemigo", danioBase(u, o, potencia) * bono, msgs);
    msgs.unshift(`${u.nombre} usa ${nombre}: ${d} de daño${bono > 1 ? " ¡potenciado!" : ""}${mult > 1 ? " ¡Ventaja de tipo!" : mult < 1 ? " Desventaja de tipo." : "."}`);
  } else msgs.unshift(`${u.nombre} usa ${nombre}.`);
  if (brk) quitarBreak(b, brk, msgs);
  for (const ef of efectos) aplicarEfecto(b, "jugador", ef, ctx, msgs);
  u.combo = h.pasos && !ultimo ? { id, paso: paso + 1 } : null;
}

// ---------- Acciones de clase (Rush / Guardia / Negar) ----------
export function infoClase(u) {
  const T = TIPOS[u.tipo], k = T.claseAccion;
  if (k === "rush") return { id: k, coste: T.rush.coste, usable: u.impulso >= T.rush.coste };
  if (k === "guardia") return { id: k, coste: T.guardia.coste, usable: u.impulso >= T.guardia.coste };
  return { id: k, coste: 1, usable: u.impulso >= 1 };
}
export function probNegar(u, n) {
  return clamp((TIPOS[u.tipo].negar?.probabilidades[n] ?? 0) + mod(u, "probNegar"), 0, 1);   // 0 si el arquetipo no tiene Negar
}

// ---------- Turno del jugador ----------
// accion: { tipo: "habilidad", id } | { tipo: "clase", n }   (n = segmentos que gasta el Negar)
export function ejecutarAccion(b, accion) {
  if (b.turno !== "jugador") return "";
  const u = b.jugador, T = TIPOS[u.tipo], msgs = [];
  let gastaTurno = true;
  if (accion.tipo === "habilidad") {
    if (!puedeHabilidad(u, accion.id)) return "";
    usarHabilidad(b, accion.id, msgs);
  } else {
    const k = T.claseAccion;
    if (k === "rush") {
      if (u.impulso < T.rush.coste) return "";
      u.impulso -= T.rush.coste; b.restantes += T.rush.turnosExtra; u.rushEsteTurno = true; gastaTurno = false;
      msgs.push(`¡${u.nombre} se lanza al ataque! Gana un turno extra.`);
    } else if (k === "guardia") {
      if (u.impulso < T.guardia.coste) return "";
      u.impulso -= T.guardia.coste; if (!u.guardia) u.bonoGolpe *= T.guardia.multiplicadorSiguienteGolpe; u.guardia = true;
      msgs.push(`${u.nombre} se pone en Guardia: su próxima habilidad hará más daño.`);
    } else {
      const n = clamp(accion.n ?? 1, 1, u.impulso);
      if (u.impulso < 1) return "";
      u.impulso -= n; u.negar = { prob: probNegar(u, n), n };
      msgs.push(`${u.nombre} intenta negar el siguiente turno enemigo (${Math.round(u.negar.prob * 100)}%).`);
    }
  }
  if (b.enemigo.vida <= 0) return terminar(b, "jugador", msgs);
  if (gastaTurno) b.restantes--;
  if (b.restantes <= 0) finTurno(b, "jugador", msgs);
  return msgs.join(" ");
}

// ---------- Turno del enemigo ----------
export function turnoEnemigo(b) {
  if (b.turno !== "enemigo") return "";
  const e = b.enemigo, j = b.jugador, msgs = [];
  inicioTurno(b, "enemigo", msgs);
  if (e.vida <= 0) return terminar(b, "jugador", msgs);

  if (e.roto) {
    if (e.roto.fase === 1) {                                   // pierde este turno y recupera la barra, más resistente
      e.break.actual = e.break.max; e.resistBreak = { turnos: BREAK.turnosResistencia, nuevo: true }; e.roto.fase = 2;
      msgs.push(`${e.nombre} está aturdido y recupera su barra de break (más resistente durante un tiempo).`);
      if (!e.intencion) elegirIntencion(e, msgs);
      return finTurno(b, "enemigo", msgs);
    }
    e.roto = null;                                              // termina el daño extra: vuelve a actuar
  }
  if (j.negar) {
    const m = MOVIMIENTOS[e.intencion?.mov], p = clamp(j.negar.prob * (m?.negableFactor ?? 1), 0, 1);
    j.negar = null;
    if (rnd(b) < p) {
      msgs.push(`¡${j.nombre} niega el turno de ${e.nombre}!`);
      emitir(b, "jugador", "negacionExitosa", msgs);
      return finTurno(b, "enemigo", msgs);
    }
    msgs.push(`${e.nombre} resiste la negación.`);
  }
  const int = e.intencion ?? elegirIntencion(e);
  const m = MOVIMIENTOS[int.mov];
  if (--int.cuenta > 0) msgs.push(`${e.nombre} sigue cargando: ${m.nombre} ▸ ${int.cuenta}.`);
  else { ejecutarMovimiento(b, m, msgs); elegirIntencion(e, msgs); }
  return finTurno(b, "enemigo", msgs);
}

function ejecutarMovimiento(b, m, msgs) {
  const e = b.enemigo, j = b.jugador;
  for (const ef of m.efectos ?? []) if ((ef.objetivo ?? "yo") === "yo") aplicarEfecto(b, "enemigo", ef, {}, msgs);
  if (m.cura) aplicarEfecto(b, "enemigo", { tipo: "curar", porcentaje: m.cura }, {}, msgs);
  const daña = m.potencia > 0 || m.danioPorcentajeVidaMax, alRival = daña || (m.efectos ?? []).some((x) => x.objetivo === "rival");
  if (!alRival) { msgs.push(`${e.nombre} usa ${m.nombre}.`); return; }
  if (rnd(b) * 100 >= probAcierto(e, j, m.precision ?? 100, m.evadible === false)) {
    msgs.push(`${e.nombre} usa ${m.nombre}, pero ${j.nombre} lo esquiva.`); return;
  }
  if (daña) {
    const d = m.danioPorcentajeVidaMax
      ? j.vidaMax * m.danioPorcentajeVidaMax / 100 * (1 + mod(j, "danioRecibido"))
      : danioBase(e, j, m.potencia);
    const real = recibirDanio(b, "jugador", d, msgs, m.guardable !== false);
    msgs.unshift(`${e.nombre} usa ${m.nombre}: ${real} de daño.`);
  } else msgs.unshift(`${e.nombre} usa ${m.nombre}.`);
  for (const ef of m.efectos ?? []) if (ef.objetivo === "rival") aplicarEfecto(b, "enemigo", ef, {}, msgs);
}

// ---------- Cambio de turno ----------
function inicioTurno(b, quien, msgs) {
  const u = b[quien];
  for (const s of u.estados) {
    const dot = ESTADOS[s.id].dot;
    if (!dot) continue;
    const d = Math.max(1, Math.round(u.vidaMax * dot.porcentajeVidaMax / 100 * s.stacks));
    u.vida = Math.max(0, u.vida - d); msgs.push(`${ESTADOS[s.id].nombre}: ${d} de daño a ${u.nombre}.`);
  }
  const reg = mod(u, "regeneracion");
  if (reg > 0 && u.vida < u.vidaMax && u.vida > 0) {
    const c = Math.min(u.vidaMax - u.vida, Math.round(u.vidaMax * reg / 100)); u.vida += c; msgs.push(`${u.nombre} regenera ${c}.`);
  }
  if (quien === "jugador") u.impulso = Math.min(IMPULSO.segmentos, u.impulso + IMPULSO.recuperaPorTurno);
}

function terminar(b, ganador, msgs) { b.turno = "fin"; b.ganador = ganador; return msgs.join(" "); }

function finTurno(b, quien, msgs) {
  const u = b[quien];
  for (const s of u.estados) s.turnos--;
  u.estados = u.estados.filter((s) => s.turnos > 0);
  if (u.escudo && --u.escudo.turnos <= 0) u.escudo = null;
  if (quien === "enemigo" && u.resistBreak) {
    if (u.resistBreak.nuevo) delete u.resistBreak.nuevo; else if (--u.resistBreak.turnos <= 0) u.resistBreak = null;
  }
  u.rushEsteTurno = false;
  if (b.jugador.vida <= 0) return terminar(b, "enemigo", msgs);
  if (b.enemigo.vida <= 0) return terminar(b, "jugador", msgs);
  b.turno = otro(quien); b.restantes = 1;
  if (b.turno === "jugador") {
    b.ronda++;
    inicioTurno(b, "jugador", msgs);
    if (b.jugador.vida <= 0) return terminar(b, "enemigo", msgs);
  }
  return msgs.join(" ");
}

// Daño aproximado (antes de Guardia y escudo) que haría un movimiento enemigo: se muestra en el aviso "Nova ▸ 3 · ~42"
export function estimarMovimiento(b, id) {
  const m = MOVIMIENTOS[id], e = b.enemigo, j = b.jugador;
  if (!m) return 0;
  if (m.danioPorcentajeVidaMax) return Math.round(j.vidaMax * m.danioPorcentajeVidaMax / 100 * (1 + mod(j, "danioRecibido")));
  return m.potencia > 0 ? Math.round(danioBase(e, j, m.potencia)) : 0;
}
