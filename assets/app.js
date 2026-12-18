const app = document.getElementById("app");
const SOUNDFONT = "https://storage.googleapis.com/magentadata/js/soundfonts/salamander";
pdfjsLib.GlobalWorkerOptions.workerSrc =
  "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

let sesiones = [];
let diario = [];
let reproductorActivo = null;

const esc = (s) => String(s ?? "").replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const nombre = (ruta) => decodeURIComponent(ruta.split("/").pop()).replace(/\.[^.]+$/, "").replace(/[-_]/g, " ");
const mmss = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const ICON_PLAY = '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>';
const ICON_PAUSA = '<svg viewBox="0 0 24 24"><path d="M6 5h4v14H6zm8 0h4v14h-4z"/></svg>';

async function iniciar() {
  try {
    sesiones = await (await fetch("sessions.json", { cache: "no-store" })).json();
  } catch {
    sesiones = [];
  }
  diario = await cargarDiario();
  window.addEventListener("hashchange", ruta);
  ruta();
}

function ruta() {
  pararReproductor();
  cerrarVisor();
  const [, seccion, id] = location.hash.split("/");
  const activa = seccion === "diario" ? "diario" : seccion === "sesion" || seccion === "sesiones" ? "sesiones" : "inicio";
  document.querySelectorAll("[data-nav]").forEach((a) => a.classList.toggle("activo", a.dataset.nav === activa));
  window.scrollTo(0, 0);
  if (activa === "diario") return vistaDiario();
  if (activa === "inicio") return vistaInicio();
  vistaSesion(seccion === "sesion" ? decodeURIComponent(id || "") : null);
}

/* ---------- Inicio ---------- */

async function vistaInicio() {
  const hechas = new Set(diario.map((e) => e.fecha));
  const ultima = sesiones[0];
  const completadas = sesiones.filter((s) => s.fecha && hechas.has(s.fecha)).length;
  const minutos = diario.reduce((a, e) => a + e.min, 0);
  app.innerHTML = `
    <div class="inicio">
      ${ultima ? `
        <a class="hoy" href="#/sesion/${encodeURIComponent(ultima.id)}">
          <span class="etiqueta-sup">${hechas.has(ultima.fecha) ? "Última lección · completada" : "Lección de hoy"}</span>
          <strong>${esc(ultima.titulo)}</strong>
          <span><span class="tipo ${esc(ultima.tipo)}">${esc(ultima.tipo)}</span> Ir a la lección →</span>
        </a>` : ""}
      <div class="stats">
        <div class="stat"><span>Lecciones</span><strong>${sesiones.length}</strong></div>
        <div class="stat"><span>Completadas</span><strong>${completadas}</strong></div>
        <div class="stat"><span>Minutos</span><strong>${minutos}</strong></div>
      </div>
      <article class="metodologia teoria" id="metodologia"><p class="vacio">Cargando…</p></article>
    </div>`;
  try {
    const md = await (await fetch("metodologia.md", { cache: "no-store" })).text();
    document.getElementById("metodologia").innerHTML = marked.parse(md);
  } catch {
    document.getElementById("metodologia").innerHTML = "";
  }
}

/* ---------- Sesiones ---------- */

function vistaSesion(id) {
  if (!sesiones.length) {
    app.innerHTML = '<p class="vacio">Todavía no hay sesiones.</p>';
    return;
  }
  const s = sesiones.find((x) => x.id === id) || sesiones[0];
  const esUltima = s === sesiones[0];
  const hechas = new Set(diario.map((e) => e.fecha));
  const hecha = (x) => x.fecha && hechas.has(x.fecha);

  app.innerHTML = `
    <div class="layout${listaOculta() ? " sin-lista" : ""}">
      <article>
        <button class="boton boton-lista" data-lista>${listaOculta() ? "☰ Mostrar sesiones" : "Ocultar sesiones →"}</button>
        <p class="etiqueta-sup">${esUltima ? "Última sesión" : `Sesión ${esc(s.num)}`}${s.fecha ? ` · ${esc(s.fecha)}` : ""}</p>
        <h1>${esc(s.titulo)} <span class="tipo ${esc(s.tipo)}">${esc(s.tipo)}</span></h1>
        <p class="estado ${hecha(s) ? "hecha" : ""}">${hecha(s)
          ? `✓ Completada · <a href="#/diario">ver en el diario</a>`
          : "Pendiente: al acabar, cuéntale a Claude qué tal te fue y la marcará en el diario."}</p>
        ${s.descripcion ? `<p class="desc">${esc(s.descripcion)}</p>` : ""}
        ${s.teoria ? seccion("teoria", "Teoría", "", `<div id="teoria" class="teoria"><p class="vacio">Cargando…</p></div>`) : ""}
        ${s.midi.length ? seccion("escuchar", "Escuchar", "", `<div id="midis"></div>`) : ""}
        ${s.teclado?.length ? seccion("teclado", "Posición en el teclado",
            `<span class="leyenda"><i class="mi"></i>Izquierda <i class="md"></i>Derecha</span>`,
            s.teclado.map((a, i) => htmlAcorde(a, rango(s.teclado), s.tipo, i)).join("")) : ""}
        ${s.audio.map((a, i) => seccion(`audio-${i}`, nombre(a), "",
            `<audio controls preload="none" src="${encodeURI(a)}" style="width:100%"></audio>`)).join("")}
        ${s.pdf.map((p, i) => seccion(i ? `partitura-${i}` : "partitura", nombre(p),
            `<button class="boton" data-pantalla="${esc(p)}">⛶ Pantalla completa</button>`,
            `<div class="partitura" id="pdf-${i}"><p class="vacio">Cargando partitura…</p></div>`)).join("")}
        <div class="descargas">
          ${[...s.pdf, ...s.midi].map((f) => `<a class="boton" href="${encodeURI(f)}" download>↓ ${esc(decodeURIComponent(f.split("/").pop()))}</a>`).join("")}
        </div>
      </article>
      <aside class="lateral">
        <h2>Todas las sesiones</h2>
        <ul class="lista">
          ${sesiones.map((x) => `
            <li><a href="#/sesion/${encodeURIComponent(x.id)}" class="${x === s ? "activo" : ""}">
              <span><span class="num">${esc(x.num)}</span>${esc(x.titulo)}</span>
              <span class="lista-der">${hecha(x) ? '<span class="check" title="Completada">✓</span>' : ""}<span class="tipo ${esc(x.tipo)}">${esc(x.tipo)}</span></span>
            </a></li>`).join("")}
        </ul>
      </aside>
    </div>`;

  app.querySelectorAll("details[data-clave]").forEach((d) =>
    d.addEventListener("toggle", () => {
      const cerradas = new Set(leerCerradas());
      d.open ? cerradas.delete(d.dataset.clave) : cerradas.add(d.dataset.clave);
      try { localStorage.setItem("secciones-cerradas", JSON.stringify([...cerradas])); } catch {}
    })
  );
  app.querySelector("[data-lista]").addEventListener("click", () => {
    try { localStorage.setItem("lista-oculta", listaOculta() ? "0" : "1"); } catch {}
    const ocultar = !app.querySelector(".layout").classList.contains("sin-lista");
    app.querySelector(".layout").classList.toggle("sin-lista", ocultar);
    app.querySelector("[data-lista]").textContent = ocultar ? "☰ Mostrar sesiones" : "Ocultar sesiones →";
  });
  app.querySelectorAll("[data-pantalla]").forEach((b) =>
    b.addEventListener("click", (e) => {
      e.preventDefault();
      e.stopPropagation();
      abrirVisor(b.dataset.pantalla);
    })
  );
  app.querySelectorAll(".partitura").forEach((c, i) =>
    c.addEventListener("click", () => abrirVisor(s.pdf[i]))
  );
  if (s.teclado?.length) activarPasos(app, s);
  const midis = document.getElementById("midis");
  s.midi.forEach((m) => midis.appendChild(crearReproductor(m)));
  s.pdf.forEach((p, i) => pintarPdf(p, document.getElementById(`pdf-${i}`)));
  if (s.teoria) {
    fetch(encodeURI(s.teoria), { cache: "no-store" })
      .then((r) => r.text())
      .then((md) => { document.getElementById("teoria").innerHTML = marked.parse(md); })
      .catch(() => { document.getElementById("teoria").innerHTML = ""; });
  }
}

function leerCerradas() {
  try { return JSON.parse(localStorage.getItem("secciones-cerradas")) || []; } catch { return []; }
}

// Sección desplegable; recuerda en este navegador cuáles has cerrado.
function seccion(clave, titulo, extra, cuerpo) {
  const abierta = !leerCerradas().includes(clave);
  return `
    <details class="bloque" data-clave="${esc(clave)}"${abierta ? " open" : ""}>
      <summary class="bloque-cab">
        <h2>${esc(titulo)}</h2>
        <span class="cab-extra">${extra}<svg class="flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></span>
      </summary>
      <div class="bloque-cuerpo">${cuerpo}</div>
    </details>`;
}

/* ---------- Audio en iOS ---------- */

// iOS silencia Web Audio con el interruptor de silencio. Pasar la sesión a
// «playback» y mantener un <audio> mudo sonando lo evita.
let silencio = null;

function wavMudo() {
  const n = 800, buf = new ArrayBuffer(44 + n), v = new DataView(buf);
  const txt = (o, s) => [...s].forEach((c, i) => v.setUint8(o + i, c.charCodeAt(0)));
  txt(0, "RIFF"); v.setUint32(4, 36 + n, true); txt(8, "WAVEfmt ");
  v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, 8000, true); v.setUint32(28, 8000, true); v.setUint16(32, 1, true); v.setUint16(34, 8, true);
  txt(36, "data"); v.setUint32(40, n, true);
  for (let i = 0; i < n; i++) v.setUint8(44 + i, 128);
  return URL.createObjectURL(new Blob([buf], { type: "audio/wav" }));
}

function desbloquearAudio() {
  try { if (navigator.audioSession) navigator.audioSession.type = "playback"; } catch {}
  if (!silencio) {
    silencio = new Audio(wavMudo());
    silencio.loop = true;
    silencio.setAttribute("playsinline", "");
  }
  silencio.play().catch(() => {});
}

function silenciarDesbloqueo() {
  if (silencio) silencio.pause();
}

/* ---------- Teclado ---------- */

const CLASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const SOLFEO = { C: "Do", D: "Re", E: "Mi", F: "Fa", G: "Sol", A: "La", B: "Si" };
const NEGRAS = [1, 3, 6, 8, 10];

function midiDe(nota) {
  const [, letra, alt, oct] = nota.match(/^([A-G])(b|#)?(-?\d)$/);
  return 12 * (Number(oct) + 1) + CLASE[letra] + (alt === "#" ? 1 : alt === "b" ? -1 : 0);
}

function nombreNota(nota) {
  const [, letra, alt] = nota.match(/^([A-G])(b|#)?/);
  return SOLFEO[letra] + (alt === "b" ? "♭" : alt === "#" ? "♯" : "");
}

function rango(acordes) {
  const notas = acordes.flatMap((a) => [...(a.mi || []), ...(a.md || [])]).map(midiDe);
  return [12 * Math.floor(Math.min(...notas) / 12), 12 * Math.floor(Math.max(...notas) / 12) + 11];
}

function svgTeclado(mi, md, [desde, hasta], dedosMi = [], dedosMd = []) {
  const W = 20, H = 92, NW = 12, NH = 58;
  const marcadas = new Map();
  mi.forEach((n, i) => marcadas.set(midiDe(n), { mano: "mi", n, dedo: dedosMi[i] }));
  md.forEach((n, i) => marcadas.set(midiDe(n), { mano: "md", n, dedo: dedosMd[i] }));
  let blancas = "", negras = "", etiquetas = "", x = 0;
  for (let m = desde; m <= hasta; m++) {
    const marca = marcadas.get(m);
    const relleno = marca ? `var(--${marca.mano})` : null;
    if (NEGRAS.includes(m % 12)) {
      const cx = x;
      negras += `<rect x="${cx - NW / 2}" y="0" width="${NW}" height="${NH}" rx="2" fill="${relleno || "var(--tecla-negra)"}"/>`;
      if (marca?.dedo) negras += `<text x="${cx}" y="${NH - 8}" class="dedo">${marca.dedo}</text>`;
      if (marca) etiquetas += `<text x="${cx}" y="${H + 16}" class="et ${marca.mano}">${nombreNota(marca.n)}</text>`;
    } else {
      const cx = x + W / 2;
      blancas += `<rect x="${x}" y="0" width="${W}" height="${H}" rx="3" fill="${relleno || "var(--tecla-blanca)"}" stroke="var(--tecla-borde)"/>`;
      if (marca?.dedo) blancas += `<text x="${cx}" y="${H - 10}" class="dedo">${marca.dedo}</text>`;
      if (marca) etiquetas += `<text x="${cx}" y="${H + 16}" class="et ${marca.mano}">${nombreNota(marca.n)}</text>`;
      else if (m === 60) etiquetas += `<text x="${cx}" y="${H - 8}" class="do-central">Do4</text>`;
      x += W;
    }
  }
  return `<svg class="teclado" viewBox="-1 -1 ${x + 2} ${H + 24}" role="img"
    aria-label="Izquierda: ${mi.map(nombreNota).join(", ")}. Derecha: ${md.map(nombreNota).join(", ")}">
    ${blancas}${negras}${etiquetas}</svg>`;
}

function pasosDe(a, tipo) {
  if (a.pasos?.length) return a.pasos;
  const mi = a.mi || [], md = a.md || [], dmi = a.dedos_mi || [], dmd = a.dedos_md || [];
  const jazz = tipo === "jazz";
  const bloque = (notas, dedos, mano) => notas.length && jazz && notas.length <= 3
    ? [{ [mano]: notas, [`dedos_${mano}`]: dedos }]
    : notas.map((n, i) => ({ [mano]: [n], [`dedos_${mano}`]: [dedos[i]] }));
  const bmi = bloque(mi, dmi, "mi"), bmd = bloque(md, dmd, "md");
  if (bmi.length === 1 && bmd.length === 1) return [{ ...bmi[0], ...bmd[0] }];
  return [...bmi, ...bmd];
}

const LETRAS = "CDEFGAB";
function grado(nota) {
  const [, letra, , oct] = nota.match(/^([A-G])(b|#)?(-?\d)$/);
  return Number(oct) * 7 + LETRAS.indexOf(letra);
}
// Pentagrama doble como en la partitura: la derecha en clave de sol, la izquierda en clave de fa.
const yDe = (g, mano = "md") => mano === "md" ? 62 - (g - 30) * 4 : 100 - (g - 26) * 4;
function adicionales(g, mano) {
  const out = [], arriba = mano === "md" ? 40 : 28, abajo = mano === "md" ? 28 : 16;
  for (let x = arriba; x <= g; x += 2) out.push(x);
  for (let x = abajo; x >= g; x -= 2) out.push(x);
  return out;
}

function svgPentagrama(pasos) {
  const X0 = 44, COL = 30;
  let notas = "", lineas = "", dedos = "", etiq = "", zonas = "";
  let minY = 14, maxY = 140;
  const filasArriba = [], filasAbajo = [];
  pasos.forEach((p, c) => {
    const x = X0 + c * COL + COL / 2;
    const todas = [...(p.mi || []).map((n, i) => ({ n, mano: "mi", dedo: (p.dedos_mi || [])[i] })),
                   ...(p.md || []).map((n, i) => ({ n, mano: "md", dedo: (p.dedos_md || [])[i] }))]
      .map((o) => ({ ...o, g: grado(o.n) })).sort((a, b) => a.g - b.g);
    let prev = null, desplazada = false;
    todas.forEach((o) => {
      desplazada = prev !== null && prev.mano === o.mano && o.g - prev.g === 1 && !desplazada;
      prev = o;
      const nx = x + (desplazada ? 9 : 0), y = yDe(o.g, o.mano);
      adicionales(o.g, o.mano).forEach((g) =>
        lineas += `<line x1="${nx - 9}" x2="${nx + 9}" y1="${yDe(g, o.mano)}" y2="${yDe(g, o.mano)}" class="pl"/>`);
      const alt = o.n.match(/^[A-G](b|#)?/)[1];
      if (alt) notas += `<text x="${x - 12}" y="${y + 4}" class="alt">${alt === "#" ? "♯" : "♭"}</text>`;
      notas += `<ellipse cx="${nx}" cy="${y}" rx="5.4" ry="4" transform="rotate(-20 ${nx} ${y})" fill="var(--${o.mano})"/>`;
      minY = Math.min(minY, y - 8); maxY = Math.max(maxY, y + 8);
    });
    const md = todas.filter((o) => o.mano === "md" && o.dedo).reverse();
    const mi = todas.filter((o) => o.mano === "mi" && o.dedo).reverse();
    filasArriba.push({ x, lista: md, tope: Math.min(22, ...md.map((o) => yDe(o.g, 'md') - 10)) });
    filasAbajo.push({ x, lista: mi, base: Math.max(148, ...mi.map((o) => yDe(o.g, 'mi') + 16)) });
    zonas += `<rect x="${x - COL / 2}" width="${COL}" class="zona" data-paso="${c}"/>`;
  });
  filasArriba.forEach(({ x, lista, tope }) => lista.forEach((o, i) => {
    const y = tope - (lista.length - 1 - i) * 10;
    dedos += `<text x="${x}" y="${y}" class="dd md">${o.dedo}</text>`; minY = Math.min(minY, y - 10);
  }));
  filasAbajo.forEach(({ x, lista, base }) => lista.forEach((o, i) => {
    const y = base + i * 10;
    dedos += `<text x="${x}" y="${y}" class="dd mi">${o.dedo}</text>`; maxY = Math.max(maxY, y + 4);
  }));
  const conEt = pasos.some((p) => p.et);
  const yEt = minY - 4;
  if (conEt) { pasos.forEach((p, c) => { if (p.et) etiq += `<text x="${X0 + c * COL + COL / 2}" y="${yEt}" class="pet">${esc(p.et)}</text>`; }); minY = yEt - 12; }
  const W = X0 + pasos.length * COL + 8;
  let pent = "";
  for (const g of [30, 32, 34, 36, 38]) pent += `<line x1="0" x2="${W}" y1="${yDe(g)}" y2="${yDe(g)}" class="pl"/>`;
  for (const g of [18, 20, 22, 24, 26]) pent += `<line x1="0" x2="${W}" y1="${yDe(g, "mi")}" y2="${yDe(g, "mi")}" class="pl"/>`;
  for (const x of [0.5, W - 0.5]) pent += `<line x1="${x}" x2="${x}" y1="${yDe(38)}" y2="${yDe(18, "mi")}" class="pl"/>`;
  pent += `<text x="5" y="${yDe(30) + 6}" class="clave sol">𝄞</text><text x="5" y="${yDe(24, "mi") + 9}" class="clave fa">𝄢</text>`;
  zonas = zonas.replace(/<rect /g, `<rect y="${minY}" height="${maxY - minY}" `);
  return `<svg class="pentagrama" viewBox="0 ${minY} ${W} ${maxY - minY}" width="${W * 1.15}" role="img" aria-label="Las mismas notas en el pentagrama">
    ${zonas}${pent}${lineas}${notas}${dedos}${etiq}</svg>`;
}

function htmlAcorde(a, r, tipo, idx) {
  const pasos = pasosDe(a, tipo);
  const ayuda = pasos.length > 1 ? `<p class="acorde-ayuda">Toca una columna del pentagrama para ver solo esas teclas.</p>` : "";
  return `
    <div class="acorde" data-acorde="${idx}">
      <p class="acorde-cab"><strong>${esc(a.acorde)}</strong>${a.compases ? ` <span>${/^\d/.test(a.compases) ? "compases " : ""}${esc(a.compases)}</span>` : ""}</p>
      <div class="acorde-figuras">
        ${svgPentagrama(pasos)}
        <div class="acorde-teclado">${svgTeclado(a.mi || [], a.md || [], r, a.dedos_mi, a.dedos_md)}</div>
      </div>
      ${ayuda}
      ${a.nota ? `<p class="acorde-nota">${esc(a.nota)}</p>` : ""}
    </div>`;
}

function activarPasos(app, s) {
  app.querySelectorAll("[data-acorde]").forEach((div) => {
    const a = s.teclado[Number(div.dataset.acorde)];
    const pasos = pasosDe(a, s.tipo), r = rango(s.teclado);
    const caja = div.querySelector(".acorde-teclado");
    let activo = -1;
    div.querySelectorAll(".zona").forEach((z) => z.addEventListener("click", () => {
      const c = Number(z.dataset.paso);
      activo = activo === c || pasos.length < 2 ? -1 : c;
      div.querySelectorAll(".zona").forEach((o) => o.classList.toggle("activa", Number(o.dataset.paso) === activo));
      const p = activo < 0 ? a : pasos[activo];
      caja.innerHTML = svgTeclado(p.mi || [], p.md || [], r, p.dedos_mi, p.dedos_md);
    }));
  });
}

function listaOculta() {
  try { return localStorage.getItem("lista-oculta") === "1"; } catch { return false; }
}

/* ---------- Visor de partitura a pantalla completa ---------- */

let visor = null;

function abrirVisor(url) {
  cerrarVisor();
  visor = document.createElement("div");
  let pagina = false;
  try { pagina = localStorage.getItem("visor-ajuste") === "pagina"; } catch {}
  visor.className = "visor" + (pagina ? " ajuste-pagina" : "");
  visor.innerHTML = `
    <div class="visor-barra">
      <span>${esc(nombre(url))}</span>
      <button class="boton" data-ajuste>${pagina ? "↔ Ajustar al ancho" : "↕ Página entera"}</button>
      <a class="boton" href="${encodeURI(url)}" target="_blank" rel="noopener">PDF</a>
      <button class="boton" data-cerrar aria-label="Cerrar">✕ Cerrar</button>
    </div>
    <div class="visor-paginas"><p class="vacio">Cargando partitura…</p></div>`;
  document.body.appendChild(visor);
  document.body.classList.add("con-visor");
  visor.querySelector("[data-cerrar]").addEventListener("click", cerrarVisor);
  visor.querySelector("[data-ajuste]").addEventListener("click", (e) => {
    const ahora = visor.classList.toggle("ajuste-pagina");
    e.currentTarget.textContent = ahora ? "↔ Ajustar al ancho" : "↕ Página entera";
    try { localStorage.setItem("visor-ajuste", ahora ? "pagina" : "ancho"); } catch {}
  });
  const pantalla = visor.requestFullscreen || visor.webkitRequestFullscreen;
  if (pantalla) Promise.resolve(pantalla.call(visor)).catch(() => {});
  pintarPdf(url, visor.querySelector(".visor-paginas"));
}

function cerrarVisor() {
  if (!visor) return;
  const fuera = document.fullscreenElement || document.webkitFullscreenElement;
  if (fuera) (document.exitFullscreen || document.webkitExitFullscreen).call(document);
  visor.remove();
  visor = null;
  document.body.classList.remove("con-visor");
}

document.addEventListener("keydown", (e) => { if (e.key === "Escape") cerrarVisor(); });
["fullscreenchange", "webkitfullscreenchange"].forEach((ev) =>
  document.addEventListener(ev, () => {
    if (visor && !(document.fullscreenElement || document.webkitFullscreenElement)) cerrarVisor();
  })
);

async function pintarPdf(url, contenedor) {
  try {
    const pdf = await pdfjsLib.getDocument(encodeURI(url)).promise;
    contenedor.innerHTML = "";
    const ancho = contenedor.clientWidth || 600;
    for (let n = 1; n <= pdf.numPages; n++) {
      const pagina = await pdf.getPage(n);
      const base = pagina.getViewport({ scale: 1 });
      const escala = (ancho / base.width) * Math.min(window.devicePixelRatio || 1, 3);
      const vp = pagina.getViewport({ scale: escala });
      const canvas = document.createElement("canvas");
      canvas.width = vp.width;
      canvas.height = vp.height;
      contenedor.appendChild(canvas);
      await pagina.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
    }
  } catch (e) {
    contenedor.innerHTML = `<p class="vacio">No se pudo mostrar la partitura. Usa «Abrir PDF».</p>`;
  }
}

/* ---------- Reproductor MIDI ---------- */

function crearReproductor(url) {
  const el = document.createElement("div");
  el.className = "midi";
  el.innerHTML = `
    <p class="midi-nombre">${esc(nombre(url))}</p>
    <div class="midi-fila">
      <button class="play" aria-label="Reproducir" disabled>${ICON_PLAY}</button>
      <div class="progreso">
        <div class="barra"><div></div></div>
        <div class="tiempos"><span class="actual">0:00</span><span class="total">–:––</span></div>
      </div>
    </div>
    <label class="tempo">Tempo
      <input type="range" min="30" max="160" step="5">
      <output>♩ = –</output>
    </label>`;

  const boton = el.querySelector(".play");
  const barra = el.querySelector(".barra > div");
  const actual = el.querySelector(".actual");
  const total = el.querySelector(".total");
  const slider = el.querySelector("input");
  const salida = el.querySelector("output");

  let original = null;
  let qpmOriginal = 120;
  let secuencia = null;
  let estado = "parado";
  let t0 = 0;
  let transcurrido = 0;
  let raf = 0;

  const player = new core.SoundFontPlayer(SOUNDFONT, undefined, undefined, undefined, {
    run: () => {},
    stop: () => { if (estado === "sonando") fin(); },
  });

  const control = {
    parar() {
      if (estado !== "parado") player.stop();
      fin();
    },
  };

  function escalar() {
    const factor = qpmOriginal / Number(slider.value);
    const s = core.sequences.clone(original);
    s.notes.forEach((n) => {
      n.startTime *= factor;
      n.endTime *= factor;
      n.program = 0;
      n.isDrum = false;
    });
    s.totalTime = original.totalTime * factor;
    s.tempos = [{ time: 0, qpm: Number(slider.value) }];
    secuencia = s;
    total.textContent = mmss(s.totalTime);
    salida.textContent = `♩ = ${slider.value}`;
  }

  function pintar() {
    const t = estado === "sonando" ? (performance.now() - t0) / 1000 : transcurrido;
    const pct = Math.min(100, (t / secuencia.totalTime) * 100);
    barra.style.width = `${pct}%`;
    actual.textContent = mmss(Math.min(t, secuencia.totalTime));
    if (estado === "sonando") raf = requestAnimationFrame(pintar);
  }

  function fin() {
    silenciarDesbloqueo();
    estado = "parado";
    transcurrido = 0;
    cancelAnimationFrame(raf);
    boton.innerHTML = ICON_PLAY;
    boton.setAttribute("aria-label", "Reproducir");
    barra.style.width = "0%";
    actual.textContent = "0:00";
    if (reproductorActivo === control) reproductorActivo = null;
  }

  boton.addEventListener("click", async () => {
    desbloquearAudio();
    if (window.Tone && Tone.context.state !== "running") await Tone.start();
    if (estado === "sonando") {
      player.pause();
      silenciarDesbloqueo();
      transcurrido = (performance.now() - t0) / 1000;
      estado = "pausa";
      cancelAnimationFrame(raf);
      boton.innerHTML = ICON_PLAY;
      boton.setAttribute("aria-label", "Reproducir");
      return;
    }
    if (reproductorActivo && reproductorActivo !== control) reproductorActivo.parar();
    reproductorActivo = control;
    boton.innerHTML = ICON_PAUSA;
    boton.setAttribute("aria-label", "Pausar");
    if (estado === "pausa") {
      player.resume();
      t0 = performance.now() - transcurrido * 1000;
    } else {
      boton.disabled = true;
      await player.loadSamples(secuencia);
      boton.disabled = false;
      t0 = performance.now();
      player.start(secuencia);
    }
    estado = "sonando";
    pintar();
  });

  slider.addEventListener("input", () => {
    if (!original) return;
    if (estado !== "parado") control.parar();
    escalar();
  });

  core.urlToNoteSequence(encodeURI(url))
    .then((ns) => {
      original = ns;
      qpmOriginal = Math.round(ns.tempos?.[0]?.qpm || 120);
      slider.value = qpmOriginal;
      escalar();
      boton.disabled = false;
    })
    .catch(() => {
      el.querySelector(".midi-nombre").textContent += " (no se pudo cargar)";
    });

  el._control = control;
  return el;
}

function pararReproductor() {
  if (reproductorActivo) reproductorActivo.parar();
}

/* ---------- Diario ---------- */

async function cargarDiario() {
  let texto = "";
  try {
    texto = await (await fetch("diario.md", { cache: "no-store" })).text();
  } catch {}
  const bloques = texto.replace(/<!--[\s\S]*?-->/g, "").split(/^## /m).slice(1).map((b) => "## " + b.trim());
  return bloques.map((b) => {
    const cab = b.split("\n")[0];
    const fecha = (cab.match(/\d{4}-\d{2}-\d{2}/) || [])[0];
    const min = Number((cab.match(/(\d+)\s*min/) || [])[1] || 0);
    const md = b.replace(/^(\s*[-*]\s+)([^:\n]{1,30}):/gm, "$1**$2:**");
    return { fecha, min, html: marked.parse(md) };
  });
}

async function vistaDiario() {
  const entradas = (diario = await cargarDiario());
  const minutos = entradas.reduce((a, e) => a + e.min, 0);
  const ultima = entradas.map((e) => e.fecha).filter(Boolean).sort().pop();

  app.innerHTML = `
    <h1>Diario</h1>
    <div class="stats">
      <div class="stat"><span>Sesiones</span><strong>${entradas.length}</strong></div>
      <div class="stat"><span>Minutos</span><strong>${minutos}</strong></div>
      <div class="stat"><span>Última</span><strong>${ultima ? ultima.slice(5).split("-").reverse().join("/") : "–"}</strong></div>
    </div>
    ${entradas.length
      ? [...entradas].reverse().map((e) => `<div class="entrada">${e.html}</div>`).join("")
      : '<p class="vacio">Todavía no hay entradas. Aparecerán aquí al acabar la primera sesión.</p>'}`;
}

iniciar();
