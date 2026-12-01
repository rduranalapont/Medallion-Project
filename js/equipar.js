// MENÚ DE HABILIDADES: equipa hasta 4 habilidades al personaje cargado. Solo muestra la información que importa a SU arquetipo.
// Lo equipado se guarda en la partida (datos.equipadas[idPersonaje]); más adelante irá dentro del .json de cada medalla NFC.
import { PERSONAJES } from "./data/personajes.js";
import { HABILIDADES } from "./data/habilidades.js";
import { TIPOS } from "./data/tipos.js";
import { datos, guardar } from "./guardado.js";
import { estado, personajeActual } from "./estado.js";
import { mostrarPantalla } from "./pantallas.js";
import { sonidoClick } from "./audio.js";
import { resumenHabilidad } from "./reglas.js";

const RANURAS = 4;
const $ = (id) => document.getElementById(id);
let pestana = "recomendadas", seleccion = null, temporizador;

// Lo que lleva equipado un personaje: lo guardado o, si no hay nada, su selección por defecto (personajes.js)
export function equipadasDe(idPersonaje) {
  const guardado = datos.equipadas?.[idPersonaje];
  const lista = Array.isArray(guardado) ? guardado : PERSONAJES[idPersonaje]?.habilidades ?? [];
  return lista.filter((id) => HABILIDADES[id]).slice(0, RANURAS);
}

function fijarEquipadas(id, lista) {
  datos.equipadas ??= {}; datos.equipadas[id] = lista; guardar();
  document.dispatchEvent(new Event("equipo-cambiado"));
}

function avisar(texto) {
  const el = $("aviso"); el.textContent = texto; el.classList.add("visible");
  clearTimeout(temporizador); temporizador = setTimeout(() => el.classList.remove("visible"), 2500);
}

const escapar = (v) => String(v ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// Recomendadas = afines a tu arquetipo + neutras. "Otras" = afines a otros arquetipos (sirven para builds mixtas).
const esRecomendada = (id, tipo) => HABILIDADES[id].afinidad === tipo || HABILIDADES[id].afinidad === null;

function etiqueta(id, tipo) {
  const a = HABILIDADES[id].afinidad;
  return a === tipo ? "★ Recomendada" : a === null ? "Neutra" : `De ${TIPOS[a].nombre}`;
}

function detalle(p, id) {
  const h = HABILIDADES[id], r = resumenHabilidad(p.tipo, id), equipada = equipadasDe(p.id).includes(id);
  const datosTxt = [
    r.potencia ? `Potencia ×${r.potencia}` : null, `Precisión ${r.precision}%`, `Usos ${r.usos ?? "∞"}`,
    r.break ? `Break ${r.break}` : null, r.pasos > 1 ? `${r.pasos} pasos` : null,
  ].filter(Boolean).join(" · ");
  const pas = h.pasiva?.[r.afin ? "afin" : "otro"];
  const bono = r.afin && h.afin?.texto ? `<p class="det-afin"><b>Bono de ${TIPOS[p.tipo].nombre}:</b> ${escapar(h.afin.texto)}</p>` : "";
  return `<h3>${escapar(h.nombre)} <span class="etq ${r.afin ? "afin" : ""}">${etiqueta(id, p.tipo)}</span></h3>
    <p class="det-datos">${datosTxt}</p><p>${escapar(h.descripcion)}</p>${bono}
    <p class="det-pasiva"><b>Pasiva${r.afin ? "" : " recortada"} al equiparla:</b> ${pas?.texto ? escapar(pas.texto) : "ninguna."}</p>
    <button class="boton det-boton" data-accion="${equipada ? "quitar" : "equipar"}" data-id="${id}">${equipada ? "Quitar" : "Equipar"}</button>`;
}

function renderizar() {
  const p = personajeActual();
  const panel = $("equipar-panel");
  if (!p) {
    panel.innerHTML = `<p class="equipar-vacio">Necesitas una medalla para equipar habilidades.<br>Colócala en el lector o repite la Introducción en Capítulos.</p>`;
    return;
  }
  const lista = equipadasDe(p.id), T = TIPOS[p.tipo];
  const ids = Object.keys(HABILIDADES).filter((id) => esRecomendada(id, p.tipo) === (pestana === "recomendadas"))
    .sort((a, z) => (HABILIDADES[z].afinidad === p.tipo) - (HABILIDADES[a].afinidad === p.tipo));
  if (!seleccion || !HABILIDADES[seleccion]) seleccion = ids[0];
  panel.innerHTML = `
    <div class="eq-cabecera"><strong>${escapar(p.nombre)}</strong><span>${T.nombre} · ${lista.length}/${RANURAS} equipadas</span></div>
    <div class="eq-ranuras">${Array.from({ length: RANURAS }, (_, i) => lista[i]
      ? `<button class="ranura llena ${lista[i] === seleccion ? "sel" : ""}" data-id="${lista[i]}">${escapar(HABILIDADES[lista[i]].nombre)}</button>`
      : `<span class="ranura">Vacía</span>`).join("")}</div>
    <div class="eq-pestanas">
      <button class="pestana-eq ${pestana === "recomendadas" ? "activa" : ""}" data-pestana="recomendadas">Recomendadas</button>
      <button class="pestana-eq ${pestana === "otras" ? "activa" : ""}" data-pestana="otras">Otros arquetipos</button>
    </div>
    <div class="eq-lista">${ids.map((id) => `<button class="fila-hab ${id === seleccion ? "sel" : ""} ${lista.includes(id) ? "equipada" : ""}" data-id="${id}">
      <span>${escapar(HABILIDADES[id].nombre)}</span><small>${lista.includes(id) ? "Equipada" : etiqueta(id, p.tipo)}</small></button>`).join("")}</div>
    <div class="eq-detalle">${detalle(p, seleccion)}</div>`;
}

function alClicPanel(e) {
  const p = personajeActual(); if (!p) return;
  const bt = e.target.closest("button"); if (!bt) return;
  sonidoClick();
  if (bt.dataset.pestana) { pestana = bt.dataset.pestana; seleccion = null; return renderizar(); }
  if (bt.dataset.accion) {
    const lista = equipadasDe(p.id), id = bt.dataset.id;
    if (bt.dataset.accion === "quitar") fijarEquipadas(p.id, lista.filter((x) => x !== id));
    else if (lista.length >= RANURAS) return avisar("Tienes las 4 ranuras ocupadas: quita una antes.");
    else fijarEquipadas(p.id, [...lista, id]);
    return renderizar();
  }
  if (bt.dataset.id) { seleccion = bt.dataset.id; renderizar(); }
}

export function iniciarEquipar() {
  $("equipar-panel").addEventListener("click", alClicPanel);
  $("btn-equipar-volver").addEventListener("click", () => { sonidoClick(); mostrarPantalla("principal"); });
  document.addEventListener("pantalla", (e) => { if (e.detail === "equipar") { seleccion = null; renderizar(); } });
  for (const ev of ["personaje-cambiado", "partida-cargada"]) document.addEventListener(ev, () => { if (estado.vista === "equipar") renderizar(); });
}
