// Pelea 1 contra 1 por turnos. Las reglas están en reglas.js; aquí se enlazan con el HTML.
import { estado, personajeActual } from "./estado.js";
import { ENEMIGOS } from "./data/enemigos.js";
import { TIPOS, ACCIONES } from "./data/tipos.js";
import { HABILIDADES } from "./data/habilidades.js";
import { ESTADOS } from "./data/estados.js";
import { MOVIMIENTOS } from "./data/movimientos.js";
import { IMPULSO } from "./data/combate.js";
import { crearBatalla, ejecutarAccion, turnoEnemigo as turnoEnemigoReglas, infoClase, probNegar, probAcierto, resumenHabilidad, estimarMovimiento } from "./reglas.js";
import { equipadasDe } from "./equipar.js";
import { sonidoClick } from "./audio.js";
import { mostrarPantalla } from "./pantallas.js";
import { registrarVisto, registrarDerrota, registrarMuerte, completarCapitulo, registrarRecordInfinito, datos } from "./guardado.js";
import { reproducirEscena, reproducirEscenas, triggersPendientes } from "./escenas.js";

const $ = (id) => document.getElementById(id);
const PAUSA_ENEMIGO = 1000;
const PAUSA_OLEADA = 900;
let capitulo = null, espera = null, rachaInfinita = null;

const contexto = () => ({ enemigo: capitulo?.enemigo });

// ---------- Capítulos normales y modo infinito ----------
export function iniciarCapitulo(cap) {
  clearTimeout(espera);
  if (cap.modo === "infinito") return iniciarModoInfinito(cap);
  rachaInfinita = null;
  capitulo = cap;
  if (cap.escenaInicio) reproducirEscena(cap.escenaInicio, contexto(), () => iniciarCombate(cap));
  else iniciarCombate(cap);
}

export function iniciarCombate(cap) {
  clearTimeout(espera);
  rachaInfinita = null;
  capitulo = cap;
  const p = personajeActual(), e = ENEMIGOS[cap.enemigo];
  estado.batalla = crearBatalla(p, e, equipadasDe(p.id));
  $("resultado").hidden = true;
  $("resultado-detalle").textContent = "";
  $("racha-hud").hidden = true;
  $("btn-reintentar").textContent = "Reintentar";
  $("btn-salir").textContent = "Volver al menú";
  registrarVisto("personajes", p.id); registrarVisto("enemigos", e.id);
  estado.batalla.t0 = performance.now();
  mostrarPantalla("combate");
  prepararRetrato(p);
  mensaje(e.intro ?? `¡${e.nombre} aparece!`);
  refrescar();
  reproducirEscenas(triggersPendientes(estado.batalla, cap, "inicio"), contexto(), volverAlCombate);
}

function prepararRetrato(p) {
  const retrato = $("j-retrato");
  retrato.textContent = p.retrato ? "" : p.nombre[0];
  retrato.style.background = p.retrato ? `url("${p.retrato}") center / cover` : p.color;
}

function mezclarEnemigos(ids) {
  const bolsa = [...ids];
  for (let i = bolsa.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [bolsa[i], bolsa[j]] = [bolsa[j], bolsa[i]];
  }
  return bolsa;
}

function siguienteEnemigoInfinito() {
  if (!rachaInfinita.bolsa.length) rachaInfinita.bolsa = mezclarEnemigos(Object.keys(ENEMIGOS));
  // Evita repetir el mismo enemigo dos veces seguidas cuando hay alternativas disponibles.
  if (rachaInfinita.bolsa.length > 1 && rachaInfinita.bolsa[rachaInfinita.bolsa.length - 1] === rachaInfinita.ultimoEnemigo) {
    const ultimo = rachaInfinita.bolsa.length - 1;
    [rachaInfinita.bolsa[ultimo], rachaInfinita.bolsa[ultimo - 1]] = [rachaInfinita.bolsa[ultimo - 1], rachaInfinita.bolsa[ultimo]];
  }
  const id = rachaInfinita.bolsa.pop();
  rachaInfinita.ultimoEnemigo = id;
  return id;
}

function iniciarModoInfinito(cap) {
  clearTimeout(espera);
  rachaInfinita = { capituloBase: cap, derrotados: 0, ultimoEnemigo: null, bolsa: [] };
  iniciarOleada(null);
}

function iniciarOleada(vidaJugador) {
  if (!rachaInfinita) return;
  clearTimeout(espera);
  const idEnemigo = siguienteEnemigoInfinito();
  capitulo = { ...rachaInfinita.capituloBase, enemigo: idEnemigo };
  const p = personajeActual(), e = ENEMIGOS[idEnemigo];
  estado.batalla = crearBatalla(p, e, equipadasDe(p.id));
  if (vidaJugador !== null) estado.batalla.jugador.vida = Math.max(1, Math.min(vidaJugador, estado.batalla.jugador.vidaMax));
  estado.batalla.t0 = performance.now();
  $("resultado").hidden = true;
  $("racha-hud").hidden = false;
  registrarVisto("personajes", p.id); registrarVisto("enemigos", e.id);
  prepararRetrato(p);
  mensaje(rachaInfinita.derrotados
    ? `¡${e.nombre} se interpone! Enemigos vencidos: ${rachaInfinita.derrotados}`
    : (e.intro ?? `¡${e.nombre} aparece!`));
  actualizarRachaHud();
  refrescar();
  mostrarPantalla("combate");
}

function actualizarRachaHud() {
  const hud = $("racha-hud");
  if (!rachaInfinita) { hud.hidden = true; return; }
  hud.hidden = false;
  $("racha-actual").textContent = rachaInfinita.derrotados;
  $("racha-record").textContent = datos.modoInfinito?.record ?? 0;
}

function volverAlCombate() {
  if (!estado.batalla) return;
  mostrarPantalla("combate"); refrescar();
}

function mensaje(t) { if (t) $("mensaje-combate").textContent = t; }

function pintarVida(prefijo, u) {
  const r = u.vida / u.vidaMax;
  $(prefijo + "-vida").textContent = `${u.vida}/${u.vidaMax}`;
  const barra = $(prefijo + "-barra");
  barra.style.width = r * 100 + "%";
  barra.style.background = r > .5 ? "#5cb85c" : r > .25 ? "#d9b45a" : "#d8512b";
}

// Etiquetas de estados, escudo y bonos activos de un luchador
function etiquetas(u) {
  const t = [];
  if (u.guardia) t.push(`<span class="estado buff" title="Reduce a la mitad el siguiente daño">Guardia</span>`);
  if (u.bonoGolpe > 1) t.push(`<span class="estado buff" title="Tu próxima habilidad hace más daño">Golpe ×${u.bonoGolpe}</span>`);
  if (u.negar) t.push(`<span class="estado buff" title="Intento de anular el siguiente turno enemigo">Negar ${Math.round(u.negar.prob * 100)}%</span>`);
  if (u.escudo) t.push(`<span class="estado escudo" title="Escudo">Escudo ${u.escudo.valor}</span>`);
  for (const s of u.estados) {
    const d = ESTADOS[s.id];
    t.push(`<span class="estado ${d.tipo}" title="${d.nombre}: ${s.turnos} turno(s)">${d.nombre}${s.stacks > 1 ? ` ×${s.stacks}` : ""} · ${s.turnos}</span>`);
  }
  return t.join("");
}

function pintarEnemigoExtra(b) {
  const e = b.enemigo;
  const barra = $("e-break"), caja = $("e-break-caja");
  caja.hidden = !e.break;
  if (e.break) {
    barra.style.width = (e.roto ? 0 : e.break.actual / e.break.max * 100) + "%";
    $("e-break-texto").textContent = e.roto ? "¡ROTO!" : `BREAK ${Math.round(e.break.actual)}/${e.break.max}${e.resistBreak ? " · resistente" : ""}`;
    caja.classList.toggle("roto", !!e.roto);
  }
  const int = e.intencion, m = int && MOVIMIENTOS[int.mov], el = $("e-intencion");
  if (e.roto) { el.textContent = "Aturdido"; el.className = "aturdido"; }
  else if (!m) { el.textContent = "…"; el.className = ""; }
  else {
    const dmg = estimarMovimiento(b, int.mov);
    el.textContent = `${m.nombre} ▸ ${int.cuenta}${dmg ? ` · ~${dmg}` : ""}`;
    el.className = (m.danioPorcentajeVidaMax || int.cuenta > 1) ? "peligro" : "";
    el.title = (m.aviso ? `El enemigo ${m.aviso}. ` : "") + (dmg ? `Daño estimado antes de Guardia y escudo: ${dmg}. ` : "")
      + (m.evadible === false ? "No se puede evadir. " : "") + (m.guardable === false ? "La Guardia no lo reduce. " : "");
  }
  $("e-estados").innerHTML = etiquetas(e);
}

// Botones de habilidades: nombre, probabilidad de acertar y usos que quedan
function pintarAcciones(b) {
  const j = b.jugador, e = b.enemigo, miTurno = b.turno === "jugador";
  document.querySelectorAll("#rejilla-skills .skill").forEach((btn, i) => {
    const slot = j.slots[i];
    if (!slot) { btn.innerHTML = `<span class="sk-nombre">— vacío —</span>`; btn.disabled = true; btn.dataset.info = "Ranura libre: equipa habilidades desde el menú principal."; return; }
    const h = HABILIDADES[slot.id], r = resumenHabilidad(j.tipo, slot.id);
    const alRival = (r.potencia > 0 || r.break > 0 || (h.efectos ?? []).some((x) => x.objetivo === "rival"));
    const prob = alRival ? `${Math.round(probAcierto(j, e, h.precision))}%` : "—";
    const paso = j.combo?.id === slot.id ? ` (${j.combo.paso + 1}/${r.pasos})` : "";
    btn.innerHTML = `<span class="sk-nombre">${h.nombre}${paso}</span><span class="sk-datos">${prob} · ${slot.usos ?? "∞"}</span>`;
    btn.disabled = !miTurno || (slot.usos !== null && slot.usos <= 0);
    btn.dataset.info = `${h.descripcion}${r.afin && h.afin?.texto ? " ★ " + h.afin.texto : ""}`
      + (r.potencia ? ` Potencia ×${r.potencia}.` : "") + (r.break ? ` Break ${r.break}.` : "");
  });
  // botón de clase
  const ci = infoClase(j), btnC = $("btn-clase"), A = ACCIONES[ci.id];
  btnC.textContent = ci.id === "negar" ? `Negar ▸` : `${A.nombre} · ${ci.coste}`;
  btnC.disabled = !miTurno || !ci.usable;
  btnC.dataset.info = A.info + (ci.usable ? "" : " (Impulso insuficiente)");
  // submenú de Negar
  for (const n of [1, 2, 3]) {
    const bn = $("negar-" + n);
    bn.textContent = `Negar ×${n} · ${Math.round(probNegar(j, n) * 100)}%`;
    bn.disabled = !miTurno || j.impulso < n;
  }
  const huir = $("btn-huir");
  huir.textContent = rachaInfinita ? "Terminar racha" : ACCIONES.huir.nombre;
  huir.disabled = !miTurno; huir.dataset.info = rachaInfinita ? "Finaliza la racha actual sin registrar una muerte" : ACCIONES.huir.info;
  if (!miTurno || ci.id !== "negar") { $("acciones-negar").hidden = true; $("acciones-principal").hidden = false; }
}

function refrescar() {
  const b = estado.batalla;
  if (!b) return;
  $("j-nombre").textContent = `${b.jugador.nombre} · ${TIPOS[b.jugador.tipo].nombre}`;
  $("e-nombre").textContent = `${b.enemigo.nombre} · ${TIPOS[b.enemigo.tipo].nombre}`;
  pintarVida("j", b.jugador); pintarVida("e", b.enemigo);
  $("orden-turnos").innerHTML = ["jugador", "enemigo"].map((k) => {
    const activo = b.turno === k;
    return `<span class="turno${activo ? " activo" : ""}">${b[k].nombre}${activo && b.restantes > 1 ? ` ×${b.restantes}` : ""}</span>`;
  }).join("");
  // Impulso: 3 segmentos que se vacían al gastarlos
  $("j-impulso").innerHTML = Array.from({ length: IMPULSO.segmentos }, (_, i) => `<i class="${i < b.jugador.impulso ? "lleno" : ""}"></i>`).join("");
  $("j-estados").innerHTML = etiquetas(b.jugador);
  pintarEnemigoExtra(b);
  pintarAcciones(b);
  actualizarRachaHud();
}

function actuar(accion) {
  const b = estado.batalla;
  if (!b || b.turno !== "jugador") return;
  sonidoClick();
  if (accion === "huir") return rachaInfinita ? finalizarRacha(false) : salir();
  const msg = ejecutarAccion(b, accion);
  if (msg === "") return refrescar();
  mensaje(msg);
  siguiente();
}

function turnoEnemigo() {
  const b = estado.batalla;
  if (!b || b.turno !== "enemigo") return;
  mensaje(turnoEnemigoReglas(b));
  siguiente();
}

function siguiente() {
  const b = estado.batalla;
  refrescar();
  const continuar = () => {
    if (!estado.batalla) return;
    volverAlCombate();
    if (b.turno === "fin") return terminar(b.ganador === "jugador");
    if (b.turno === "enemigo") espera = setTimeout(turnoEnemigo, PAUSA_ENEMIGO);
  };
  const escenas = b.turno === "fin" ? [] : triggersPendientes(b, capitulo, "accion");
  reproducirEscenas(escenas, contexto(), continuar);
}

function terminar(victoria) {
  if (rachaInfinita) {
    if (victoria) {
      registrarDerrota(capitulo.enemigo);
      rachaInfinita.derrotados++;
      registrarRecordInfinito(rachaInfinita.derrotados);
      actualizarRachaHud();
      mensaje(`¡Enemigo derrotado! Llevas ${rachaInfinita.derrotados}. El siguiente se acerca...`);
      const vidaRestante = estado.batalla.jugador.vida;
      espera = setTimeout(() => iniciarOleada(vidaRestante), PAUSA_OLEADA);
    } else {
      registrarMuerte();
      finalizarRacha(true);
    }
    return;
  }
  if (victoria) { registrarDerrota(capitulo.enemigo); completarCapitulo(capitulo.id); } else registrarMuerte();
  if (victoria && capitulo?.escenaFinal) return reproducirEscena(capitulo.escenaFinal, contexto(), () => { volverAlCombate(); mostrarResultado(true); });
  mostrarResultado(victoria);
}

function finalizarRacha(derrotado) {
  if (!rachaInfinita) return;
  clearTimeout(espera);
  if (estado.batalla) estado.batalla.turno = "fin";
  $("racha-hud").hidden = true;
  $("resultado-titulo").textContent = derrotado ? "Racha terminada" : "Racha finalizada";
  $("resultado-titulo").className = derrotado ? "derrota" : "victoria";
  const record = datos.modoInfinito?.record ?? 0;
  $("resultado-detalle").textContent = `Has vencido ${rachaInfinita.derrotados} enemigos. Récord máximo: ${record}.`;
  $("btn-reintentar").hidden = false;
  $("btn-reintentar").textContent = "Nueva racha";
  $("btn-salir").textContent = "Volver a capítulos";
  $("resultado").hidden = false;
  document.querySelectorAll("#acciones button").forEach((b) => { b.disabled = true; });
}

function mostrarResultado(victoria) {
  $("resultado-titulo").textContent = victoria ? "Victoria" : "Derrota";
  $("resultado-titulo").className = victoria ? "victoria" : "derrota";
  $("resultado-detalle").textContent = "";
  $("btn-reintentar").hidden = victoria;
  $("btn-reintentar").textContent = "Reintentar";
  $("btn-salir").textContent = "Volver al menú";
  $("resultado").hidden = false;
}

function salir() {
  clearTimeout(espera);
  estado.batalla = null;
  rachaInfinita = null;
  $("racha-hud").hidden = true;
  mostrarPantalla("capitulos");
}

export function prepararCombate() {
  document.querySelectorAll("#rejilla-skills .skill").forEach((btn, i) =>
    btn.addEventListener("click", () => { const sl = estado.batalla?.jugador.slots[i]; if (sl) actuar({ tipo: "habilidad", id: sl.id }); }));
  $("btn-clase").addEventListener("click", () => {
    const b = estado.batalla; if (!b || b.turno !== "jugador") return;
    if (infoClase(b.jugador).id === "negar") { sonidoClick(); $("acciones-principal").hidden = true; $("acciones-negar").hidden = false; }
    else actuar({ tipo: "clase" });
  });
  for (const n of [1, 2, 3]) $("negar-" + n).addEventListener("click", () => { $("acciones-negar").hidden = true; $("acciones-principal").hidden = false; actuar({ tipo: "clase", n }); });
  $("negar-cancelar").addEventListener("click", () => { sonidoClick(); $("acciones-negar").hidden = true; $("acciones-principal").hidden = false; });
  $("btn-huir").addEventListener("click", () => actuar("huir"));
  // línea de ayuda al pasar el ratón (o enfocar) por un botón
  const ayuda = (e) => { const bt = e.target.closest("button[data-info]"); $("info-accion").textContent = bt ? bt.dataset.info : ""; };
  $("acciones").addEventListener("mouseover", ayuda); $("acciones").addEventListener("focusin", ayuda);
  $("acciones").addEventListener("mouseleave", () => { $("info-accion").textContent = ""; });
  $("btn-reintentar").addEventListener("click", () => {
    sonidoClick(); clearTimeout(espera);
    if (rachaInfinita) iniciarModoInfinito(rachaInfinita.capituloBase);
    else iniciarCombate(capitulo);
  });
  $("btn-salir").addEventListener("click", () => { sonidoClick(); salir(); });
}
