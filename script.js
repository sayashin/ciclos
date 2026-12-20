// script.js
// Nota: analytics.js se carga antes que este archivo (ver index.html),
// por lo que t() y T[] están disponibles desde el inicio.

// Genera timestamp ISO usando fecha/hora local del usuario
// Evita que registros nocturnos aparezcan en el día siguiente por UTC
function localISOString(fecha) {
  const d = fecha || new Date();
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}.000`;
}

// ─── Fecha ─────────────────────────────────────────────────────────────────
document.getElementById("fecha").textContent = new Date().toLocaleDateString(
  typeof idioma !== "undefined" && idioma === "en" ? "en-US" : "es-AR",
  { weekday: "long", day: "numeric", month: "long", year: "numeric" },
);

// ─── Toggle idioma ─────────────────────────────────────────────────────────
function toggleIdioma() {
  const nuevoIdioma = typeof idioma !== "undefined" && idioma === "es" ? "en" : "es";
  if (typeof setIdioma === "function") setIdioma(nuevoIdioma);
  const btn = document.getElementById("btnIdioma");
  if (btn && typeof textoBotonIdioma === "function") btn.textContent = textoBotonIdioma(nuevoIdioma);
}

// ─── Estado global ─────────────────────────────────────────────────────────
// ─── Pares de sentimientos ─────────────────────────────────────────────────
// PAIRS permanece en español para el campo "nombre" que se guarda en localStorage
// El orden tiene que coincidir con PAIRS_NAMES de analytics.js: es la misma
// escalera, y acá es además el nombre que se graba en cada registro.
const PAIRS = [
  ["Gozo", "Paz"],
  ["Entusiasmo", "Desgano"],
  ["Alegría", "Tristeza"],
  ["Curiosidad", "Vergüenza"],
  ["Orgullo", "Celos"],
  ["Excitación", "Molestia"],
  ["Ansiedad", "Preocupación"],
  ["Deseo", "Miedo"],
  ["Arrebato", "Ira"],
  ["Obsesión", "Dolor"],
  ["Vicio", "Desesperación"],
];

// Dónde vive cada sentimiento en la escalera actual, buscado por su nombre.
// Es la pieza que permite reordenar los pares sin reinterpretar el pasado:
// un registro viejo guarda "Dolor", y acá se averigua en qué par y de qué
// lado cae hoy, sin importar en qué posición estaba cuando se grabó.
const PAR_POR_NOMBRE = (() => {
  const m = {};
  PAIRS.forEach(([a, b], i) => { m[a] = [i, "a"]; m[b] = [i, "b"]; });
  // Grafías alternativas que aparecen en registros y exports viejos
  m["Desgano/Frustración"] = m["Desgano"];
  return m;
})();

const state = {
  cSujeto: 0,
  cMundo: 0,
  cPos: 0,
  cNeg: 0,
  cErrores: 0,
  cAciertos: 0,
  cContemplativo: 0,
  cPreocupado: 0,
  cIdeasInferioridad: 0,
  cCriticaMundo: 0,
  cIdeasMejoraSelf: 0,
  cIdeasMejoraMundo: 0,
  cRencor: 0,
  cDestacaBelleza: 0,
  cDestacaBueno: 0,
  fExp: 0,
  fCon: 0,
  fFuerza: 0,
  fImpotencia: 0,
  fAtr: 0,
  fArm: 0,
  fAvr: 0,
  pairs: Array(PAIRS.length)
    .fill(null)
    .map(() => ({ a: 0, b: 0, slot: null, slotA: null, slotB: null })),
  // Null hasta que la persona toque el control: el formulario muestra
  // HORAS_SUGERIDAS atenuado, pero no se registra una hora que no dijo.
  sueno: null,
  actividad: 0.0,
  descanso: 0.0,
  mEsforzado: 0,
  mInercia: 0,
  mRelajado: 0,
  mGanancia: 0,
  mPerdida: 0,
  mSaludPlus: 0,
  mSaludMinus: 0,
  mCreacion: 0,
  mCierre: 0,
  mSanacion: 0,
  mDano: 0,
  mSurgir: 0,
  mTerminar: 0,
  // legacy (kept for backward compat with old CSVs)
  mNuevo: 0,
  mTerminado: 0,
  esp: {
    cPos: 0,
    cNeg: 0,
    fAtr: 0,
    fArm: 0,
    fAvr: 0,
    mGanancia: 0,
    mPerdida: 0,
    mSaludPlus: 0,
    mSaludMinus: 0,
    mCreacion: 0,
    mCierre: 0,
    mSanacion: 0,
    mDano: 0,
    mSurgir: 0,
    mTerminar: 0,
  },
};

// ─── Slot de posición temporal (pares F2) ─────────────────────────────────
let activeSlot = null;

function setActiveSlot(slot) {
  activeSlot = activeSlot === slot ? null : slot;
  document.querySelectorAll(".slot-btn").forEach((b) => {
    b.classList.toggle("active", parseInt(b.dataset.slot) === activeSlot);
  });
}

// ─── Normalizaciones ───────────────────────────────────────────────────────
function updateNorm(idA, idB, normId) {
  const a = parseFloat(document.getElementById(idA).value) || 0;
  const b = parseFloat(document.getElementById(idB).value) || 0;
  const el = document.getElementById(normId);
  if (a === 0 && b === 0) {
    el.textContent = "";
    return;
  }
  const s = a + b;
  const na = Math.round((a / s) * 100),
    nb = Math.round((b / s) * 100);
  const msgs = {
    normC: T[idioma].normCMsg(na, nb),
    normF: T[idioma].normFMsg(na, nb),
  };
  el.textContent = msgs[normId] || `→ ${na}% / ${nb}%`;
}

function updateTriple() {
  const a = parseFloat(document.getElementById("fAtr").value) || 0;
  const b = parseFloat(document.getElementById("fAvr").value) || 0;
  const c = parseFloat(document.getElementById("fArm").value) || 0;
  const s = a + b + c;
  const el = document.getElementById("normFAA");
  if (s === 0) {
    el.textContent = "";
    return;
  }
  el.textContent = T[idioma].normFAAMsg(
    Math.round((a / s) * 100),
    Math.round((b / s) * 100),
    Math.round((c / s) * 100),
  );
}

// horasValidas() vive en analytics.js, que carga antes que este archivo: es
// la única validación de horas del programa y la usan los dos lados.

// Lo que se MUESTRA cuando todavía no hay nada contestado. No es lo que se
// guarda: si la persona no toca el control, no se registra ninguna hora.
const HORAS_SUGERIDAS = { sueno: 7.0, actividad: 0, descanso: 0 };

const IDS_HORAS = {
  sueno: "hoursValSueno",
  actividad: "hoursValActividad",
  descanso: "hoursValDescanso",
};

function pintarHoras(field) {
  const el = document.getElementById(IDS_HORAS[field]);
  if (!el) return;
  const v = state[field];
  const sinDato = v === null || v === undefined;
  const mostrar = sinDato ? HORAS_SUGERIDAS[field] : v;
  const txt = mostrar % 1 === 0 ? mostrar + ".0" : mostrar.toFixed(1);
  // Atenuado y dicho con palabras mientras sea una sugerencia y no una
  // respuesta: el número solo, aunque esté atenuado, se lee como un dato.
  el.innerHTML = sinDato
    ? `${txt}<span class="hours-sin">${T[idioma].sinRegistrar}</span>`
    : txt;
  el.style.opacity = sinDato ? "0.45" : "";
  el.title = sinDato ? "" : T[idioma].tocarParaBorrar;
  el.style.cursor = sinDato || field !== "sueno" ? "" : "pointer";
}

// Volver al estado "sin contestar". Una vez que la persona tocaba los
// botones no había forma de deshacerlo: quedaba un número registrado para
// siempre. Toca el número y vuelve a no haber dato.
function limpiarHoras(field) {
  if (field !== "sueno") return; // en actividad y descanso el 0 es la neutra
  state[field] = null;
  pintarHoras(field);
}

function changeHours(field, delta) {
  // Primer toque sobre un campo sin contestar: arranca desde lo sugerido y
  // recién ahí pasa a ser un dato de la persona.
  const base = state[field] === null || state[field] === undefined
    ? HORAS_SUGERIDAS[field]
    : state[field];
  state[field] = Math.max(0, Math.min(24, base + delta));
  pintarHoras(field);
}

// Al abrir la aplicación, los tres números vienen escritos en el HTML y sin
// pasar por pintarHoras: el formulario mostraba "7.0" en negro con el dato
// interno en null, o sea una respuesta que nadie dio. Se pinta al arrancar.
function pintarTodasLasHoras() {
  for (const f of ["sueno", "actividad", "descanso"]) pintarHoras(f);
  const el = document.getElementById(IDS_HORAS.sueno);
  if (el && !el.dataset.limpiable) {
    el.dataset.limpiable = "1";
    el.addEventListener("click", () => limpiarHoras("sueno"));
  }
}

// ─── Escalas 0-3 (solo botones 1,2,3 — sin el 0) ──────────────────────────
function renderScaleSet(containerId, items, color) {
  const container = document.getElementById(containerId);
  container.innerHTML = "";
  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "scale-row";
    row.innerHTML = `
      <div class="scale-label">${item.label}</div>
      <div class="scale-buttons" id="sb-${item.id}">
        ${[1, 2, 3]
          .map((n) => `<button class="scale-btn" data-val="${n}">${n}</button>`)
          .join("")}
      </div>`;
    container.appendChild(row);
    const btns = row.querySelectorAll(".scale-btn");
    btns.forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = parseInt(btn.dataset.val);
        state[item.id] = state[item.id] === val ? 0 : val;
        btns.forEach((b) => {
          const v = parseInt(b.dataset.val);
          const active = state[item.id] === v;
          b.style.borderColor = active ? color : "";
          b.style.color = active ? color : "";
          b.style.background = active
            ? color === "var(--c1)"
              ? "#1a1530"
              : color === "var(--f1)"
                ? "#2a1515"
                : "#0d2a20"
            : "";
        });
      });
    });
  });
}



function refreshPairVisual(div, i) {
  div.querySelectorAll('.pair-btn[data-side="a"]').forEach((b) => {
    const v = parseInt(b.dataset.val),
      active = state.pairs[i].a === v;
    b.style.borderColor = active ? "var(--c1)" : "";
    b.style.color = active ? "var(--c1)" : "";
    b.style.background = active ? "#1a1530" : "";
  });
  div.querySelectorAll('.pair-btn[data-side="b"]').forEach((b) => {
    const v = parseInt(b.dataset.val),
      active = state.pairs[i].b === v;
    b.style.borderColor = active ? "var(--f1)" : "";
    b.style.color = active ? "var(--f1)" : "";
    b.style.background = active ? "#2a1515" : "";
  });
  const names = div.querySelectorAll(".pair-header .pair-name");
  if (names[0]) names[0].style.color = state.pairs[i].a > 0 ? "var(--c1)" : "var(--text)";
  if (names[1]) names[1].style.color = state.pairs[i].b > 0 ? "var(--f1)" : "var(--text)";
  // Badge lado a
  const badgeA = div.querySelector(".slot-badge-a");
  if (badgeA) {
    const sA = state.pairs[i].slotA;
    badgeA.textContent = sA ? sA + "°" : "";
    badgeA.classList.toggle("active", !!sA);
  }
  // Badge lado b
  const badgeB = div.querySelector(".slot-badge-b");
  if (badgeB) {
    const sB = state.pairs[i].slotB;
    badgeB.textContent = sB ? sB + "°" : "";
    badgeB.classList.toggle("active", !!sB);
  }
}

function renderPairs() {
  const c = document.getElementById("pairs-container");
  c.innerHTML = "";

  // Slot selector header
  const header = document.createElement("div");
  header.className = "slot-selector";
  header.innerHTML =
    `<span class="slot-label">${t("slotElige") || "¿en qué orden los sentiste?"}</span>` +
    [1, 2, 3]
      .map(
        (s) =>
          `<button class="slot-btn${activeSlot === s ? " active" : ""}" data-slot="${s}" onclick="setActiveSlot(${s})">${s}°</button>`,
      )
      .join("") + `<span class="slot-warn" id="slot-warn"></span>`;
  c.appendChild(header);

  const display = T[idioma].pairsDisplay;
  display.forEach(([a, b], i) => {
    const div = document.createElement("div");
    div.className = "pair-row";
    div.innerHTML = `
      <div class="pair-header">
        <span class="pair-name pair-name-a">${a}</span>
        <span class="pair-vs">↔</span>
        <span class="pair-name pair-name-b">${b}</span>
      </div>
      <div class="pair-inputs">
        <div class="pair-scale-wrap">
          <span class="slot-badge slot-badge-a"></span>
          <div class="pair-scale">${[1, 2, 3].map((n) => `<button class="pair-btn" data-side="a" data-val="${n}">${n}</button>`).join("")}</div>
        </div>
        <div class="pair-divider">|</div>
        <div class="pair-scale-wrap">
          <div class="pair-scale">${[1, 2, 3].map((n) => `<button class="pair-btn" data-side="b" data-val="${n}">${n}</button>`).join("")}</div>
          <span class="slot-badge slot-badge-b"></span>
        </div>
      </div>`;
    c.appendChild(div);
    refreshPairVisual(div, i);

    div.querySelectorAll(".pair-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const side = btn.dataset.side;
        const val = parseInt(btn.dataset.val);

        const slotKey = side === "a" ? "slotA" : "slotB";
        if (activeSlot !== null) {
          // Check if another side already holds this slot
          const conflict = state.pairs.findIndex((p, idx) => {
            if (idx === i) return false;
            return p.slotA === activeSlot || p.slotB === activeSlot;
          });
          // Also check same pair opposite side
          const oppKey = side === "a" ? "slotB" : "slotA";
          const sameParConflict = state.pairs[i][oppKey] === activeSlot;
          if (conflict >= 0 || sameParConflict) {
            const warn = document.getElementById("slot-warn");
            if (warn) {
              warn.textContent = t("warnSlotOcupado");
              setTimeout(() => { warn.textContent = ""; }, 2500);
            }
            return;
          }
          // Toggle off if same slot + same side + same value
          if (state.pairs[i][slotKey] === activeSlot && state.pairs[i][side] === val) {
            state.pairs[i][side] = 0;
            state.pairs[i][slotKey] = null;
          } else {
            state.pairs[i][slotKey] = activeSlot;
            state.pairs[i][side] = state.pairs[i][side] === val ? 0 : val;
          }
          // Deactivate slot button after assignment
          activeSlot = null;
          document.querySelectorAll(".slot-btn").forEach((b) => b.classList.remove("active"));
        } else {
          // Normal toggle (no slot)
          state.pairs[i][side] = state.pairs[i][side] === val ? 0 : val;
          if (state.pairs[i][side] === 0) state.pairs[i][slotKey] = null;
          // Keep legacy slot in sync
          if (state.pairs[i].a === 0 && state.pairs[i].b === 0) state.pairs[i].slot = null;
        }

        refreshPairVisual(div, i);
      });
    });
  });
}

// ─── Render inicial ────────────────────────────────────────────────────────
function renderTodo() {
  renderScaleSet("scales-conciencia-extra", T[idioma].scalesCExtra, "var(--c1)");
  renderScaleSet("scales-conciencia-opcionales", T[idioma].scalesCOpc, "var(--c1)");
  renderScaleSet("scales-fuerza", T[idioma].scalesFuerza, "var(--f1)");
  renderScaleSet("scales-materia1", T[idioma].scalesMateria1, "var(--m1)");
  renderScaleSet("scales-materia2", T[idioma].scalesMateria2, "var(--m1)");
  renderPairs();
  if (typeof renderRecordatorioExport === "function") renderRecordatorioExport();
}
// La primera llamada a renderTodo() NO va acá: está al final del archivo.
// Motivo: renderTodo pide el recordatorio de exportación, que lee los
// registros guardados, y leerlos pasa por normalizarRegistro(), que usa
// DEFAULTS_DIA — declarado con const más abajo. Llamada desde acá, esa const
// todavía no existe y tira "Cannot access 'DEFAULTS_DIA' before
// initialization", que corta el resto del archivo. Solo se nota con datos
// guardados: con la base vacía no se normaliza nada y el error no aparece.

// ─── Re-render para cambio de idioma (llamado desde analytics.js) ──────────
window.reRenderDinamico = function (lang) {
  // Actualizar fecha con nuevo locale
  document.getElementById("fecha").textContent = new Date().toLocaleDateString(
    lang === "en" ? "en-US" : "es-AR",
    { weekday: "long", day: "numeric", month: "long", year: "numeric" },
  );
  renderTodo();
  // "sin registrar" también es un texto, y se quedaba en español al pasar a
  // inglés: esta función volvía a generar las escalas pero no las horas.
  pintarTodasLasHoras();
  // Re-escribir la bienvenida si está abierta en este momento
  const bienv = document.getElementById("modal-bienvenida");
  if (bienv && bienv.style.display === "block") aplicarTextosBienvenida();
  // Re-renderizar modal espontáneo si está abierto
  const modal = document.getElementById("modal-overlay");
  if (modal && modal.style.display === "block") {
    renderModalPairs();
    renderModalOrigen();
    renderModalSecundarios();
  }
};

// ─── Modo edición ──────────────────────────────────────────────────────────
let editandoTs = null;

// Aplica estilos activos a los botones de una escala (1/2/3)
function setScaleVisual(id, val, color) {
  document.querySelectorAll(`#sb-${id} .scale-btn`).forEach((b) => {
    const v = parseInt(b.dataset.val),
      active = val > 0 && v === val;
    b.style.borderColor = active ? color : "";
    b.style.color = active ? color : "";
    b.style.background = active
      ? color === "var(--c1)"
        ? "#1a1530"
        : color === "var(--f1)"
          ? "#2a1515"
          : "#0d2a20"
      : "";
  });
}

// Aplica el estado de state.pairs a los botones ya renderizados
function applyPairsState() {
  document.querySelectorAll("#pairs-container .pair-row").forEach((div, i) => {
    refreshPairVisual(div, i);
  });
}

function cargarUltimoRegistro() {
  const registros = JSON.parse(localStorage.getItem("ciclos") || "[]");
  const dias = registros.filter((r) => r.tipo === "dia");
  if (!dias.length) return;

  const r = normalizarRegistro(dias[dias.length - 1]);
  editandoTs = r.ts;

  // ── Inputs numéricos ──
  ["cSujeto", "cMundo", "cPos", "cNeg", "fExp", "fCon", "fAtr", "fArm", "fAvr"].forEach(
    (id) => {
      const el = document.getElementById(id);
      if (el) el.value = r[id] || "";
    },
  );
  updateNorm("cSujeto", "cMundo", "normC");
  updateNorm("fExp", "fCon", "normF");
  updateTriple();

  // ── Horas ──
  ["sueno", "actividad", "descanso"].forEach((field) => {
    // Un registro sin sueño anotado queda sin sueño anotado. Antes se le
    // ponía 7.0 en el estado del formulario, y guardar sin tocar nada —entrar
    // a corregir una palabra del diario, por ejemplo— dejaba registradas 7
    // horas que la persona nunca declaró. En pantalla se ve la sugerencia
    // atenuada; en los datos no hay nada hasta que la toque.
    state[field] = horasValidas(r[field]);
    if (state[field] === null && field !== "sueno") state[field] = 0;
    pintarHoras(field);
  });

  // ── Escalas Conciencia ──
  [
    "cErrores",
    "cAciertos",
    "cContemplativo",
    "cDestacaBueno",
    "cPreocupado",
    "cIdeasMejoraSelf",
    "cIdeasInferioridad",
    "cIdeasMejoraMundo",
    "cRencor",
    "cDestacaBelleza",
    "cCriticaMundo",
  ].forEach((id) => {
    state[id] = r[id] || 0;
    setScaleVisual(id, state[id], "var(--c1)");
  });

  // ── Escalas Fuerza ──
  ["fFuerza", "fImpotencia"].forEach((id) => {
    state[id] = r[id] || 0;
    setScaleVisual(id, state[id], "var(--f1)");
  });

  // ── Escalas Materia ──
  [
    "mEsforzado",
    "mInercia",
    "mRelajado",
    "mGanancia",
    "mPerdida",
    "mSaludPlus",
    "mSaludMinus",
    "mCreacion",
    "mCierre",
    "mSanacion",
    "mDano",
    "mSurgir",
    "mTerminar",
  ].forEach((id) => {
    state[id] = r[id] || 0;
    setScaleVisual(id, state[id], "var(--m1)");
  });

  // ── Pares ──
  state.pairs = r.pairs.map((p) => ({
    a: p.a || 0,
    b: p.b || 0,
    slot: [1, 2, 3].includes(p.slot) ? p.slot : null, slotA: [1,2,3].includes(p.slotA) ? p.slotA : null, slotB: [1,2,3].includes(p.slotB) ? p.slotB : null,
  }));
  applyPairsState();

  // ── Nota del diario ──
  const notaEl = document.getElementById("nota");
  if (notaEl) notaEl.value = r.nota || "";

  // ── UI modo edición ──
  const fechaLegible = new Date(r.ts).toLocaleDateString(
    idioma === "en" ? "en-US" : "es-AR",
    { weekday: "short", day: "numeric", month: "short" },
  );
  const banner = document.getElementById("edit-banner");
  if (banner) {
    banner.textContent = T[idioma].modoEdicion(fechaLegible);
    banner.style.display = "block";
  }
  const btnGuardar = document.querySelector('button[onclick="guardarDia()"]');
  if (btnGuardar) btnGuardar.textContent = T[idioma].btnActualizarRegistro;

  // Scroll al inicio del formulario
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function salirModoEdicion() {
  editandoTs = null;
  const banner = document.getElementById("edit-banner");
  if (banner) {
    banner.textContent = "";
    banner.style.display = "none";
  }
  const btnGuardar = document.querySelector('button[onclick="guardarDia()"]');
  if (btnGuardar) btnGuardar.textContent = T[idioma].btnRegistrarDia;
}

// localStorage puede fallar: cuota llena, ventana privada, permisos del
// navegador. Hasta ahora la excepción subía sin que nadie la viera y la app
// igual decía "registrado". Para un programa cuyo patrimonio son los
// registros, el silencio es lo peor posible: si no se guardó, hay que
// enterarse en el momento, con el dato todavía en pantalla.
function guardarRegistros(registros, dondeAvisar) {
  try {
    localStorage.setItem("ciclos", JSON.stringify(registros));
    return true;
  } catch (e) {
    const txt = T[idioma].msgNoSeGuardo;
    const msg = document.getElementById(dondeAvisar || "savedMsg");
    if (msg) {
      msg.textContent = "✗ " + txt;
      msg.style.color = "var(--f1)";
    } else {
      alert(txt);
    }
    console.error("ciclos: no se pudo guardar", e);
    return false;
  }
}

// ─── Guardar día ───────────────────────────────────────────────────────────
function guardarDia() {
  const entry = {
    ts: localISOString(),
    tipo: "dia",
    cSujeto: parseFloat(document.getElementById("cSujeto").value) || 0,
    cMundo: parseFloat(document.getElementById("cMundo").value) || 0,
    cPos: parseFloat(document.getElementById("cPos").value) || 0,
    cNeg: parseFloat(document.getElementById("cNeg").value) || 0,
    cErrores: state.cErrores,
    cAciertos: state.cAciertos,
    cContemplativo: state.cContemplativo,
    cPreocupado: state.cPreocupado,
    cIdeasInferioridad: state.cIdeasInferioridad,
    cCriticaMundo: state.cCriticaMundo,
    cIdeasMejoraSelf: state.cIdeasMejoraSelf,
    cIdeasMejoraMundo: state.cIdeasMejoraMundo,
    cRencor: state.cRencor,
    cDestacaBelleza: state.cDestacaBelleza,
    cDestacaBueno: state.cDestacaBueno,
    fExp: parseFloat(document.getElementById("fExp").value) || 0,
    fCon: parseFloat(document.getElementById("fCon").value) || 0,
    fFuerza: state.fFuerza,
    fImpotencia: state.fImpotencia,
    fAtr: parseFloat(document.getElementById("fAtr").value) || 0,
    fArm: parseFloat(document.getElementById("fArm").value) || 0,
    fAvr: parseFloat(document.getElementById("fAvr").value) || 0,
    pairs: state.pairs.map((p, i) => ({
      nombre: PAIRS[i],
      a: p.a,
      b: p.b,
      slot: p.slot || null, slotA: p.slotA || null, slotB: p.slotB || null,
    })),
    sueno: state.sueno,
    actividad: state.actividad,
    descanso: state.descanso,
    mEsforzado: state.mEsforzado,
    mInercia: state.mInercia,
    mRelajado: state.mRelajado,
    mGanancia: state.mGanancia,
    mPerdida: state.mPerdida,
    mSaludPlus: state.mSaludPlus,
    mSaludMinus: state.mSaludMinus,
    mCreacion: state.mCreacion,
    mCierre: state.mCierre,
    mSanacion: state.mSanacion,
    mDano: state.mDano,
    mSurgir: state.mSurgir,
    mTerminar: state.mTerminar,
    nota: (document.getElementById("nota")?.value || "").trim(),
  };
  let registros = JSON.parse(localStorage.getItem("ciclos") || "[]");
  const hora = new Date().toLocaleTimeString(idioma === "en" ? "en-US" : "es-AR", {
    hour: "2-digit",
    minute: "2-digit",
  });

  // ── Validaciones al guardar (solo registros nuevos, no ediciones) ──
  if (!editandoTs) {
    // Madrugada: ¿este registro es de hoy o de anoche?
    const ahora = new Date();
    if (ahora.getHours() < 5) {
      const esDeAyer = confirm(T[idioma].confirmMadrugada);
      if (esDeAyer) {
        const ayer = new Date(ahora);
        ayer.setDate(ayer.getDate() - 1);
        ayer.setHours(23, 59, 0, 0);
        entry.ts = localISOString(ayer);
      }
    }
    // Duplicado: ¿ya existe un registro "día" para esta fecha?
    const fechaEntry = String(entry.ts).slice(0, 10);
    // El MÁS RECIENTE de ese día, no el primero. Con dos registros guardados
    // —08:00 y 22:00— se reemplazaba el de las 08:00 y se le dejaba su hora,
    // así que la respuesta nueva quedaba guardada pero el motor seguía usando
    // la de las 22:00. Mismo criterio que el análisis: manda el último.
    let idxDup = -1;
    registros.forEach((r, i) => {
      if (r.tipo !== "dia" || String(r.ts).slice(0, 10) !== fechaEntry) return;
      if (idxDup < 0 || String(r.ts) >= String(registros[idxDup].ts)) idxDup = i;
    });
    if (idxDup >= 0) {
      const horaDup = String(registros[idxDup].ts).slice(11, 16);
      const reemplazar = confirm(T[idioma].confirmDuplicado(horaDup));
      if (!reemplazar) return; // conservar el registro existente
      entry.ts = registros[idxDup].ts; // conservar timestamp original
      registros.splice(idxDup, 1);
    }
  }

  // ── Estado del día: valor inmediato desde el registro 1 ──
  let estadoHoyTxt = "";
  try {
    const s1 = calcularScores([entry]);
    const est = detectarEstadoDia(
      s1[0][0], s1[2][0], s1[1][0],
      s1._f2alto[0], s1._f2bajo[0], s1[5][0],
    );
    if (est) {
      const def = ESTADOS_DEF.find((d) => d.nombre === est.nombre);
      const loc = typeof locEstado === "function" ? locEstado(def) : null;
      estadoHoyTxt = T[idioma].estadoHoyMsg(loc?.nombre || est.nombre, loc?.desc || est.desc);
      // Modificador de tensión: la fuerza fue contra el deseo
      if (est.tension?.fuerza && typeof tpro === "function") {
        const tf = est.tension.fuerza;
        const nom = tpro().cuadrantes[tf.cuadrante].nombre;
        estadoHoyTxt += " · " + (tf.nivel === "marcada"
          ? tpro().enTensionMarcada(nom)
          : tpro().enTension(nom));
      }
    } else {
      estadoHoyTxt = T[idioma].estadoHoyNeutro;
    }

    // Aviso de sueño: es el precursor que más veces se confirmó como
    // diferenciador entre días buenos y malos. Se dice acá, al guardar, que es
    // donde la persona está mirando. Solo con historial suficiente (≥14 días
    // con sueño registrado) y solo si el déficit es claro (≥1h bajo la norma).
    try {
      // Un 0 de verdad es el déficit más grande que hay, así que cuenta; lo
      // que no cuenta es el día sin contestar. Antes `Number(null) || 0`
      // volvía las dos cosas un cero y el filtro `> 0` las tiraba juntas.
      const suenoHoy = horasValidas(entry.sueno);
      const previos = registros
        .filter((r) => r.tipo === "dia" && r.ts !== entry.ts)
        .map((r) => horasValidas(r.sueno))
        .filter((h) => h !== null);
      if (suenoHoy !== null && previos.length >= 14) {
        const normaSueno = previos.reduce((a, b) => a + b, 0) / previos.length;
        const deficit = normaSueno - suenoHoy;
        if (deficit >= 1) {
          estadoHoyTxt += " · " + T[idioma].avisoSueno(deficit.toFixed(1), normaSueno.toFixed(1));
        }
      }
    } catch (e) {
      /* sin aviso */
    }
  } catch (e) {
    estadoHoyTxt = "";
  }

  if (editandoTs) {
    // Conservar el timestamp original
    entry.ts = editandoTs;
    const idx = registros.findIndex((r) => r.ts === editandoTs);
    if (idx >= 0) {
      // Lo que el registro no traía sigue sin dato si al editar quedó en 0:
      // abrir y guardar sin tocar no convierte una ausencia en una respuesta.
      const faltaban = respuestasSinDato(registros[idx]).filter((k) => !(Number(entry[k]) > 0));
      if (faltaban.length) entry.sinDato = faltaban;
      registros[idx] = entry;
    }
    else registros.push(entry);
    if (!guardarRegistros(registros)) return;
    const msg = document.getElementById("savedMsg");
    msg.textContent = T[idioma].msgActualizado(hora);
    salirModoEdicion();
    setTimeout(() => (msg.textContent = ""), 3000);
  } else {
    registros.push(entry);
    if (!guardarRegistros(registros)) return;
    const msg = document.getElementById("savedMsg");
    msg.textContent = T[idioma].msgRegistrado(hora) + estadoHoyTxt;
    setTimeout(() => (msg.textContent = ""), 8000);
  }
  const notaElFin = document.getElementById("nota");
  if (notaElFin) notaElFin.value = "";
}

// ─── Diario de notas ───────────────────────────────────────────────────────
function abrirDiario() {
  document.getElementById("modal-diario").style.display = "block";
  const b = document.getElementById("diarioBusqueda");
  if (b) b.value = "";
  renderDiario();
}

function cerrarDiario() {
  document.getElementById("modal-diario").style.display = "none";
}

function estadoDeRegistro(r) {
  // Estado del día de un registro individual (para mostrar junto a la nota)
  try {
    const s1 = calcularScores([r]);
    const est = detectarEstadoDia(
      s1[0][0], s1[2][0], s1[1][0],
      s1._f2alto[0], s1._f2bajo[0], s1[5][0],
    );
    return est ? est.nombre : null;
  } catch (e) {
    return null;
  }
}

function renderDiario() {
  const out = document.getElementById("diario-output");
  const q = (document.getElementById("diarioBusqueda")?.value || "").toLowerCase().trim();
  const registros = JSON.parse(localStorage.getItem("ciclos") || "[]");
  const conNota = registros
    .filter((r) => r.nota && String(r.nota).trim().length > 0)
    .sort((a, b) => String(b.ts).localeCompare(String(a.ts)));

  if (conNota.length === 0) {
    out.innerHTML = `<div class="diario-vacio">${T[idioma].diarioVacio}</div>`;
    return;
  }

  // `esc` estaba declarada más abajo, después de usar `q` en innerHTML: lo que
  // la persona escribe en el buscador entraba crudo al HTML.
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

  const filtradas = q
    ? conNota.filter((r) => String(r.nota).toLowerCase().includes(q))
    : conNota;

  if (filtradas.length === 0) {
    out.innerHTML = `<div class="diario-vacio">${T[idioma].diarioSinResultados(esc(q))}</div>`;
    return;
  }

  let html = `<div class="diario-conteo">${T[idioma].diarioConteo(filtradas.length, conNota.length)}</div>`;
  for (const r of filtradas) {
    const f = new Date(String(r.ts).slice(0, 10) + "T12:00:00");
    const fechaTxt = f.toLocaleDateString(idioma === "en" ? "en-US" : "es-AR", {
      weekday: "short", day: "numeric", month: "short", year: "numeric",
    });
    const estado = r.tipo === "dia" ? estadoDeRegistro(r) : null;
    const tipoTag = r.tipo === "espontaneo" ? ` · ${T[idioma].diarioMomento}` : "";
    html += `<div class="diario-entrada">`;
    html += `<div class="diario-fecha">${fechaTxt}${estado ? ` · ${estado}` : ""}${tipoTag}</div>`;
    html += `<div class="diario-texto">${esc(r.nota)}</div>`;
    html += `</div>`;
  }
  out.innerHTML = html;
}

// Resurfacing: al abrir la app, mostrar una nota de hace ~30 días
function mostrarResurfacing() {
  const el = document.getElementById("resurfacing");
  if (!el) return;
  const registros = JSON.parse(localStorage.getItem("ciclos") || "[]");
  const hoy = new Date();
  // Buscar nota más cercana a 30 días atrás (ventana 25-35 días)
  let mejor = null;
  for (const r of registros) {
    if (!r.nota || !String(r.nota).trim()) continue;
    const f = new Date(String(r.ts).slice(0, 10) + "T12:00:00");
    const dias = Math.round((hoy - f) / 86400000);
    if (dias >= 25 && dias <= 35) {
      const distancia = Math.abs(dias - 30);
      if (!mejor || distancia < mejor.distancia) mejor = { r, dias, distancia };
    }
  }
  if (!mejor) return;
  const palabras = String(mejor.r.nota).split(/\s+/).slice(0, 15).join(" ");
  const sufijo = String(mejor.r.nota).split(/\s+/).length > 15 ? "…" : "";
  const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  el.innerHTML = T[idioma].resurfacingMsg(mejor.dias, esc(palabras) + sufijo);
  el.style.display = "block";
}
document.addEventListener("DOMContentLoaded", mostrarResurfacing);

// ─── Modal espontáneo ──────────────────────────────────────────────────────
// Las diez escalas materiales que el modal ofrece, en un solo lugar: el estado
// inicial, el reset al abrir y el guardado salen todos de acá.
const ESP_M = [
  "mGanancia", "mPerdida", "mSaludPlus", "mSaludMinus", "mCreacion",
  "mCierre", "mSanacion", "mDano", "mSurgir", "mTerminar",
];
function nuevoEspState() {
  const s = {
    pairs: Array(PAIRS.length)
      .fill(null)
      .map(() => ({ a: 0, b: 0 })),
    origen: null,
    cPos: 0,
    cNeg: 0,
    fAtr: 0,
    fArm: 0,
    fAvr: 0,
  };
  for (const k of ESP_M) s[k] = 0;
  return s;
}
let espState = nuevoEspState();

function abrirEspontaneo() {
  document.getElementById("modal-overlay").style.display = "block";
  document.getElementById("modal-hora").textContent = new Date().toLocaleTimeString(
    idioma === "en" ? "en-US" : "es-AR",
    { hour: "2-digit", minute: "2-digit" },
  );
  // Este reset usaba los nombres viejos (mNuevo/mTerminado) y se comía cuatro
  // campos nuevos que el modal sí ofrece. Se arma desde DEFAULTS_ESP_STATE,
  // una sola fuente, para que no vuelvan a separarse.
  espState = nuevoEspState();
  const nota = document.getElementById("espontaneo-nota");
  if (nota) nota.value = "";
  const espExp = document.getElementById("esp-exp");
  const espCon = document.getElementById("esp-con");
  if (espExp) espExp.value = "";
  if (espCon) espCon.value = "";
  renderModalPairs();
  renderModalOrigen();
  renderModalSecundarios();
}

function cerrarEspontaneo() {
  document.getElementById("modal-overlay").style.display = "none";
}

function renderModalPairs() {
  const c = document.getElementById("modal-pairs");
  if (!c) return;
  c.innerHTML = "";
  T[idioma].pairsDisplay.forEach(([a, b], i) => {
    const div = document.createElement("div");
    div.className = "modal-pair-row";
    div.innerHTML = `
      <div class="modal-pair-buttons">${[1, 2, 3].map((n) => `<button class="modal-pair-btn" data-side="a" data-val="${n}">${n}</button>`).join("")}</div>
      <div class="modal-pair-name">${a} ↔ ${b}</div>
      <div class="modal-pair-buttons">${[1, 2, 3].map((n) => `<button class="modal-pair-btn" data-side="b" data-val="${n}">${n}</button>`).join("")}</div>`;
    c.appendChild(div);
    div.querySelectorAll(".modal-pair-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const side = btn.dataset.side,
          val = parseInt(btn.dataset.val);
        espState.pairs[i][side] = espState.pairs[i][side] === val ? 0 : val;
        div.querySelectorAll('.modal-pair-btn[data-side="a"]').forEach((b) => {
          const v = parseInt(b.dataset.val),
            active = espState.pairs[i].a === v;
          b.style.borderColor = active ? "var(--c1)" : "";
          b.style.color = active ? "var(--c1)" : "";
        });
        div.querySelectorAll('.modal-pair-btn[data-side="b"]').forEach((b) => {
          const v = parseInt(b.dataset.val),
            active = espState.pairs[i].b === v;
          b.style.borderColor = active ? "var(--f1)" : "";
          b.style.color = active ? "var(--f1)" : "";
        });
      });
    });
  });
}

function renderModalOrigen() {
  const c = document.getElementById("modal-origen");
  if (!c) return;
  c.innerHTML = "";
  T[idioma].origenBtns.forEach((o) => {
    const btn = document.createElement("button");
    btn.className = "origin-btn";
    btn.textContent = o.label;
    btn.onclick = () => {
      espState.origen = espState.origen === o.v ? null : o.v;
      c.querySelectorAll(".origin-btn").forEach((b) => {
        b.style.borderColor = "";
        b.style.color = "";
        b.style.background = "";
      });
      if (espState.origen !== null) {
        btn.style.borderColor = "var(--accent)";
        btn.style.color = "var(--accent)";
        btn.style.background = "#1a1500";
      }
    };
    c.appendChild(btn);
  });
}

function renderModalSecundarios() {
  const c = document.getElementById("modal-secundarios");
  if (!c) return;
  const tl = T[idioma];
  c.innerHTML = `
    <div style="font-size:0.62rem;color:var(--dim);letter-spacing:0.12em;text-transform:uppercase;margin-bottom:0.8rem;border-bottom:1px solid var(--border);padding-bottom:0.4rem;">${tl.estadoAhora}</div>

    <div style="margin-bottom:0.8rem;">
      <div style="font-size:0.65rem;color:var(--dim);margin-bottom:0.4rem;">${tl.pensamientosC2}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:0.5rem;">
        <div><label style="font-size:0.6rem;color:var(--dim);">${tl.posPct}</label>
          <input type="number" id="esp-cPos" min="0" max="100" placeholder="%" style="width:100%;background:var(--bg);border:1px solid var(--border);border-radius:2px;color:var(--text);font-size:0.85rem;padding:0.35rem 0.5rem;"></div>
        <div><label style="font-size:0.6rem;color:var(--dim);">${tl.negPct}</label>
          <input type="number" id="esp-cNeg" min="0" max="100" placeholder="%" style="width:100%;background:var(--bg);border:1px solid var(--border);border-radius:2px;color:var(--text);font-size:0.85rem;padding:0.35rem 0.5rem;"></div>
      </div>
    </div>

    <div style="margin-bottom:0.8rem;">
      <div style="font-size:0.65rem;color:var(--dim);margin-bottom:0.4rem;">${tl.dirAfectivaF2}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr 1fr;gap:0.5rem;">
        <div><label style="font-size:0.6rem;color:var(--dim);">${tl.atrPct}</label>
          <input type="number" id="esp-fAtr" min="0" max="100" placeholder="%" style="width:100%;background:var(--bg);border:1px solid var(--border);border-radius:2px;color:var(--text);font-size:0.85rem;padding:0.35rem 0.5rem;"></div>
        <div><label style="font-size:0.6rem;color:var(--dim);">${tl.armPct}</label>
          <input type="number" id="esp-fArm" min="0" max="100" placeholder="%" style="width:100%;background:var(--bg);border:1px solid var(--border);border-radius:2px;color:var(--text);font-size:0.85rem;padding:0.35rem 0.5rem;"></div>
        <div><label style="font-size:0.6rem;color:var(--dim);">${tl.avrPct}</label>
          <input type="number" id="esp-fAvr" min="0" max="100" placeholder="%" style="width:100%;background:var(--bg);border:1px solid var(--border);border-radius:2px;color:var(--text);font-size:0.85rem;padding:0.35rem 0.5rem;"></div>
      </div>
    </div>

    <div style="margin-bottom:0.8rem;">
      <div style="font-size:0.65rem;color:var(--dim);margin-bottom:0.4rem;">${tl.materialM2}</div>
      <div id="esp-scales-m2"></div>
    </div>`;

  renderScaleSetEsp("esp-scales-m2", tl.espScalesM2, "var(--m1)");
}

function renderScaleSetEsp(containerId, items, color) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.innerHTML = "";
  items.forEach((item) => {
    const row = document.createElement("div");
    row.className = "scale-row";
    row.innerHTML = `
      <div class="scale-label">${item.label}</div>
      <div class="scale-buttons" id="esp-sb-${item.id}">
        ${[1, 2, 3].map((n) => `<button class="scale-btn" data-val="${n}">${n}</button>`).join("")}
      </div>`;
    container.appendChild(row);
    row.querySelectorAll(".scale-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        const val = parseInt(btn.dataset.val);
        espState[item.id] = espState[item.id] === val ? 0 : val;
        row.querySelectorAll(".scale-btn").forEach((b) => {
          const v = parseInt(b.dataset.val),
            active = espState[item.id] === v;
          b.style.borderColor = active ? color : "";
          b.style.color = active ? color : "";
          b.style.background = active ? "#0d2a20" : "";
        });
      });
    });
  });
}

function guardarEspontaneo() {
  const entry = {
    ts: localISOString(),
    tipo: "espontaneo",
    nota: document.getElementById("espontaneo-nota")?.value || "",
    fExp: parseFloat(document.getElementById("esp-exp")?.value) || 0,
    fCon: parseFloat(document.getElementById("esp-con")?.value) || 0,
    cPos: parseFloat(document.getElementById("esp-cPos")?.value) || 0,
    cNeg: parseFloat(document.getElementById("esp-cNeg")?.value) || 0,
    fAtr: parseFloat(document.getElementById("esp-fAtr")?.value) || 0,
    fArm: parseFloat(document.getElementById("esp-fArm")?.value) || 0,
    fAvr: parseFloat(document.getElementById("esp-fAvr")?.value) || 0,
    pairs: espState.pairs.map((p, i) => ({ nombre: PAIRS[i], a: p.a, b: p.b })),
    origen: espState.origen,
  };
  // Las diez, desde la misma lista que arma el modal: antes se escribían a
  // mano y faltaban cuatro.
  for (const k of ESP_M) entry[k] = espState[k] || 0;
  let registros = JSON.parse(localStorage.getItem("ciclos") || "[]");
  registros.push(entry);
  if (!guardarRegistros(registros, "modal-saved")) return;
  const msg = document.getElementById("modal-saved");
  if (msg) {
    msg.textContent = T[idioma].msgMomentoRegistrado;
    setTimeout(() => {
      msg.textContent = "";
      cerrarEspontaneo();
    }, 1500);
  }
}

// ─── Accordion ─────────────────────────────────────────────────────────────
function toggleSection(id) {
  document.getElementById(id).classList.toggle("open");
}
["sectionC", "sectionF", "sectionM"].forEach((id) =>
  document.getElementById(id).classList.add("open"),
);

// ─── Normalizar registro (compatibilidad hacia atrás) ──────────────────────
const DEFAULTS_DIA = {
  cSujeto: 0,
  cMundo: 0,
  cPos: 0,
  cNeg: 0,
  cErrores: 0,
  cAciertos: 0,
  cContemplativo: 0,
  cPreocupado: 0,
  cIdeasInferioridad: 0,
  cCriticaMundo: 0,
  cIdeasMejoraSelf: 0,
  cIdeasMejoraMundo: 0,
  cRencor: 0,
  cDestacaBelleza: 0,
  cDestacaBueno: 0,
  fExp: 0,
  fCon: 0,
  fFuerza: 0,
  fImpotencia: 0,
  fAtr: 0,
  fArm: 0,
  fAvr: 0,
  pairs: Array(PAIRS.length)
    .fill(null)
    .map((_, i) => ({ nombre: PAIRS[i], a: 0, b: 0, slot: null })),
  // Ausente no es cero. La base de M1 es (8 - horas de sueño), así que un
  // 0 por omisión valía "no dormí nada" y el día salía con M1 = 73 en vez de
  // 9. Queda null hasta que la persona conteste; un 0 escrito a mano sigue
  // valiendo 0.
  sueno: null,
  actividad: 0,
  descanso: 0,
  mEsforzado: 0,
  mInercia: 0,
  mRelajado: 0,
  mGanancia: 0,
  mPerdida: 0,
  mSaludPlus: 0,
  mSaludMinus: 0,
  mNuevo: 0,
  mSurgir: 0,
  mTerminado: 0,
  mTerminar: 0,
};

const DEFAULTS_ESP = {
  nota: "",
  fExp: 0,
  fCon: 0,
  cPos: 0,
  cNeg: 0,
  fAtr: 0,
  fArm: 0,
  fAvr: 0,
  mGanancia: 0,
  mPerdida: 0,
  mSaludPlus: 0,
  mSaludMinus: 0,
  mCreacion: 0,
  mCierre: 0,
  mSanacion: 0,
  mDano: 0,
  mSurgir: 0,
  mTerminar: 0,
  mNuevo: 0,      // nombres viejos: se conservan solo para leer registros
  mTerminado: 0,  // guardados antes del cambio de modelo
  pairs: Array(PAIRS.length)
    .fill(null)
    .map((_, i) => ({ nombre: PAIRS[i], a: 0, b: 0 })),
  origen: null,
};

// ── Respuestas sin dato ──
// Al cargar un registro, lo que falta se completa con 0: para las curvas es
// la neutra. Pero un 0 de relleno no es una respuesta: leído como dato, una
// semana sin la actividad anotada era "8,0 h → 0,0 h", y un pensamiento que
// no estaba en el registro, "7 días → 0 días". Las respuestas que el registro
// no traía se anotan en el propio registro, en "sinDato", y así sobreviven a
// guardar, exportar e importar (antes se anotaban aparte, en memoria, y se
// perdían al guardar lo importado de una planilla). Las curvas no lo miran:
// siguen leyendo el 0. Un registro guardado desde el formulario trae todas
// sus respuestas, así que no lleva "sinDato".
const CLAVES_RESPUESTA = [
  ...Object.keys(DEFAULTS_DIA).filter((k) => !["pairs", "sueno", "mNuevo", "mTerminado"].includes(k)),
  "mCreacion", "mCierre", "mSanacion", "mDano",
];
// Respuestas que pueden estar con un nombre viejo: si el viejo está, la
// respuesta está. "Creación" y "cierre" eran "nuevo" y "terminado"; "tu salud
// mejoró / empeoró" era una sola respuesta, mSalud (+1, 0, −1). Sin esto, un
// mSalud viejo de +1 se traducía a "tu salud mejoró" y a la vez se anotaba
// como sin dato: la planilla salía con la celda vacía y, al importarla, el
// dato se perdía.
const CLAVES_VIEJAS = { mCreacion: "mNuevo", mCierre: "mTerminado", mSaludPlus: "mSalud", mSaludMinus: "mSalud" };
function respuestasSinDato(r) {
  if (!r || r.tipo === "espontaneo") return [];
  const vacio = (k) => {
    const v = r[k];
    return v === undefined || v === null || v === "" || ((k === "actividad" || k === "descanso") && horasValidas(v) === null);
  };
  // Lo ya anotado se mantiene mientras el valor siga siendo el 0 de relleno.
  const anotado = Array.isArray(r.sinDato) ? r.sinDato : [];
  return CLAVES_RESPUESTA.filter((k) =>
    (anotado.includes(k) && !(Number(r[k]) > 0)) || (vacio(k) && !(CLAVES_VIEJAS[k] && !vacio(CLAVES_VIEJAS[k]))));
}

function normalizarRegistro(r) {
  const defaults = r.tipo === "espontaneo" ? DEFAULTS_ESP : DEFAULTS_DIA;
  const out = { ...defaults, ...r };

  // Compatibilidad: mSalud viejo (-1/0/1) → mSaludPlus/mSaludMinus
  if (out.mSalud !== undefined && out.mSalud !== null) {
    const s = parseInt(out.mSalud);
    if (!out.mSaludPlus && s === 1) out.mSaludPlus = 1;
    if (!out.mSaludMinus && s === -1) out.mSaludMinus = 1;
    delete out.mSalud;
  }

  // Compatibilidad: boolean viejo → 0/1
  ["mNuevo", "mSurgir", "mTerminado", "mTerminar"].forEach((k) => {
    if (typeof out[k] === "boolean") out[k] = out[k] ? 1 : 0;
    else if (typeof out[k] === "string") {
      out[k] = out[k] === "true" ? 1 : parseFloat(out[k]) || 0;
    }
  });

  // ── Nombres viejos de los acontecimientos materiales → nombres actuales ──
  //
  // El motor ya sabía leer los dos nombres, pero el formulario de edición
  // carga solo los actuales. Entonces abrir un registro viejo y guardarlo sin
  // tocar nada borraba el acontecimiento: un mNuevo:3 salía como mCreacion:0
  // y el M2 de ese día pasaba de +9.375 a 0.
  //
  // Se mira el registro CRUDO, no `out`, porque los defaults ya pusieron un 0
  // en el campo nuevo y ese 0 no es una respuesta de la persona. Y si el
  // campo nuevo viene con un valor propio —el 0 incluido— se respeta: puede
  // ser una corrección que hizo a propósito.
  [
    ["mCreacion", "mNuevo"],
    ["mCierre", "mTerminado"],
  ].forEach(([nuevo, viejo]) => {
    const puestoANueva = r[nuevo] !== undefined && r[nuevo] !== null && r[nuevo] !== "";
    if (puestoANueva) return;
    const v = out[viejo];
    if (v === undefined || v === null || v === "") return;
    const n = typeof v === "boolean" ? (v ? 1 : 0) : Number(v);
    if (Number.isFinite(n) && n > 0) out[nuevo] = Math.min(3, Math.max(0, Math.round(n)));
  });

  // ── Normalizar pairs ──────────────────────────────────────────────────
  //
  // Antes esto eran tres ramas que movían los valores POR POSICIÓN, con
  // tablas de índices escritas a mano contra el orden vigente en su momento.
  // El problema es que cada vez que la escalera se reordena hay que
  // reescribir las tres, y si una queda vieja el historial se relabela en
  // silencio: lo que la persona sintió como Dolor pasa a leerse como
  // Desesperación, sin aviso y sin vuelta atrás.
  //
  // Ahora se resuelve por NOMBRE, que es justamente lo que cada registro
  // guarda. Reordenar la escalera deja de tocar el pasado. La posición queda
  // solo para registros que no traen nombre, con una tabla por cada largo
  // histórico que dice qué sentimiento vivía en cada lugar.
  const ORDENES_HISTORICOS = {
    9: [
      ["Gozo", "Paz"], ["Curiosidad", "Vergüenza"], ["Alegría", "Tristeza"],
      ["Orgullo", "Celos"], ["Ansiedad", "Preocupación"], ["Excitación", "Molestia"],
      ["Deseo", "Miedo"], ["Obsesión", "Desesperación"], ["Vicio", "Dolor"],
    ],
    10: [
      ["Gozo", "Paz"], ["Entusiasmo", "Desgano"], ["Alegría", "Tristeza"],
      ["Curiosidad", "Vergüenza"], ["Orgullo", "Celos"],
      ["Ansiedad", "Molestia"],    // en esa época Molestia iba con Ansiedad
      ["Excitación", "Ira"],       // y la Ira con Excitación
      ["Deseo", "Miedo"], ["Obsesión", "Desesperación"], ["Vicio", "Dolor"],
    ],
    11: [
      ["Gozo", "Paz"], ["Entusiasmo", "Desgano"], ["Alegría", "Tristeza"],
      ["Curiosidad", "Vergüenza"], ["Orgullo", "Celos"], ["Ansiedad", "Preocupación"],
      ["Excitación", "Molestia"], ["Arrebato", "Ira"], ["Deseo", "Miedo"],
      ["Obsesión", "Desesperación"], ["Vicio", "Dolor"],
    ],
  };

  if (!Array.isArray(out.pairs)) {
    out.pairs = defaults.pairs;
  } else {
    const num = (x) => parseInt(x) || 0;
    const sl = (x) => ([1, 2, 3].includes(x) ? x : null);
    const destino = Array(PAIRS.length).fill(null)
      .map((_, i) => ({ nombre: PAIRS[i], a: 0, b: 0, slot: null, slotA: null, slotB: null }));
    const respaldo = ORDENES_HISTORICOS[out.pairs.length] || null;
    let colocados = 0;

    out.pairs.forEach((par, i) => {
      if (!par) return;
      const nombres = (Array.isArray(par.nombre) && par.nombre.length >= 2)
        ? par.nombre
        : (respaldo && respaldo[i]);
      if (!nombres) return;
      // Cada lado viaja por su cuenta: un sentimiento puede haber cambiado de
      // pareja sin que el otro se moviera.
      [["a", 0, "slotA"], ["b", 1, "slotB"]].forEach(([lado, idx, campoSlot]) => {
        const valor = num(par[lado]);
        if (valor <= 0) return;
        const ref = PAR_POR_NOMBRE[nombres[idx]];
        if (!ref) return; // sentimiento que ya no existe: se descarta
        const [parDestino, ladoDestino] = ref;
        destino[parDestino][ladoDestino] = valor;
        destino[parDestino][ladoDestino === "a" ? "slotA" : "slotB"] =
          sl(par[campoSlot]) ?? sl(par.slot);
        colocados++;
      });
    });

    // Si no se pudo ubicar nada y había algo que ubicar, el registro no se
    // entiende: mejor dejarlo vacío que inventar posiciones.
    out.pairs = (colocados === 0 && out.pairs.some((p) => num(p?.a) > 0 || num(p?.b) > 0))
      ? defaults.pairs
      : destino;
  }

  // Normalizar numéricos
  [
    "cSujeto",
    "cMundo",
    "cPos",
    "cNeg",
    "cErrores",
    "cAciertos",
    "cContemplativo",
    "cPreocupado",
    "cIdeasInferioridad",
    "cCriticaMundo",
    "cIdeasMejoraSelf",
    "cIdeasMejoraMundo",
    "cRencor",
    "cDestacaBelleza",
    "cDestacaBueno",
    "fExp",
    "fCon",
    "fFuerza",
    "fImpotencia",
    "fAtr",
    "fArm",
    "fAvr",
    "mEsforzado",
    "mInercia",
    "mRelajado",
    "mGanancia",
    "mPerdida",
    "mSaludPlus",
    "mSaludMinus",
  ].forEach((k) => {
    if (typeof out[k] === "string") out[k] = parseFloat(out[k]) || 0;
    if (out[k] === null || out[k] === undefined) out[k] = 0;
  });

  // El sueño aparte de la normalización numérica general, que convertía la
  // ausencia en 0 antes de que el motor pudiera distinguirla. Pasa por
  // horasValidas(), que es la única validación de horas del programa: acá
  // había una copia propia, más laxa, y por eso "7abc" entraba como 7, "7,5"
  // como 7 y false como 0 —una noche de cero horas inventada, que llevaba M1
  // de +8.33 a +75. El test no lo veía porque probaba horasValidas() directo
  // en vez de este camino.
  out.sueno = horasValidas(out.sueno);
  // Actividad y descanso también, y por el mismo motivo. Estaban en la
  // normalización numérica general, que hace parseFloat: "7,5" entraba como
  // 7 —media hora de actividad perdida antes de llegar al motor—, y false,
  // [] o 25 pasaban tal cual. Acá un campo sin contestar vale 0, que es la
  // neutra de estos dos, pero un valor inválido no se cuela como número.
  out.actividad = horasValidas(out.actividad) ?? 0;
  out.descanso = horasValidas(out.descanso) ?? 0;

  // Qué respuestas no traía el registro (ver respuestasSinDato). Se mira el
  // registro crudo: en `out` ya están los ceros de relleno.
  const faltan = respuestasSinDato(r);
  if (faltan.length) out.sinDato = faltan;
  else delete out.sinDato;

  return out;
}

// ─── Importar datos ────────────────────────────────────────────────────────
// Firma de un registro para saber si dos son el mismo: todas sus propiedades,
// ordenadas, en todos los niveles. JSON.stringify(r, claves) no sirve: esa
// lista de claves también filtra los objetos de adentro, y dos registros que
// solo diferían en un sentimiento o en un campo anidado daban la misma firma.
function canonizarRegistro(v) {
  if (Array.isArray(v)) return v.map(canonizarRegistro);
  if (v !== null && typeof v === "object") {
    return Object.fromEntries(Object.keys(v).sort().map((k) => [k, canonizarRegistro(v[k])]));
  }
  return v;
}
function firmaRegistro(r) {
  // "sinDato" no es parte de la identidad del registro: una planilla
  // exportada antes de que existiera trae un 0 donde ahora hay una marca, y
  // es el mismo registro. Sin esto, volver a importarla lo duplicaba.
  const { sinDato, ...resto } = r && typeof r === "object" && !Array.isArray(r) ? r : {};
  return JSON.stringify(canonizarRegistro(r && typeof r === "object" && !Array.isArray(r) ? resto : r));
}

function importarDatos(event) {
  const file = event.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = function (e) {
    try {
      let nuevos = [];

      // La copia completa se restaura tal cual se guardó; la planilla y los
      // archivos viejos se normalizan. Leer para analizar normaliza siempre
      // (obtenerRegistros), así que guardar el original no rompe nada y la
      // copia vuelve idéntica.
      const esCopia = file.name.toLowerCase().endsWith(".json");
      if (esCopia) {
        const crudo = JSON.parse(e.target.result);
        if (!Array.isArray(crudo)) throw new Error("Sin registros válidos");
        nuevos = crudo.filter((r) =>
          r !== null && typeof r === "object" && !Array.isArray(r) &&
          typeof r.ts === "string" && !isNaN(new Date(r.ts).getTime()));
      } else {
        const lines = e.target.result.split("\n").filter((l) => l.trim());
        const headers = lines[0].split(",").map((h) => h.replace(/"/g, "").trim());
        for (let i = 1; i < lines.length; i++) {
          const vals = [];
          let cur = "",
            inQuote = false;
          const linea = lines[i];
          for (let ci = 0; ci < linea.length; ci++) {
            const ch = linea[ci];
            if (inQuote) {
              if (ch === '"') {
                if (linea[ci + 1] === '"') { cur += '"'; ci++; } // comilla escapada
                else inQuote = false;
              } else cur += ch;
            } else {
              if (ch === '"') inQuote = true;
              else if (ch === ",") { vals.push(cur); cur = ""; }
              else cur += ch;
            }
          }
          vals.push(cur);
          const obj = {};
          headers.forEach((h, idx) => {
            let val = (vals[idx] || "").trim();
            if (h === "nota") {
              // Siempre string; restaurar saltos de línea saneados en el export
              obj[h] = val.replace(/ ⏎ /g, "\n");
              return;
            }
            try {
              val = JSON.parse(val);
            } catch {
              // Old CSV format: pairs stored as JS object notation (unquoted keys/strings)
              // e.g. [{nombre:[Gozo,Paz],a:0,b:1,...}]
              // Fix: quote unquoted keys and string values, then parse
              if (h === 'pairs' && val.startsWith('[')) {
                try {
                  // Old CSV: JS object notation — quote keys and string array values
                  let fixed = val
                    .replace(/([{,])\s*([a-zA-ZÁÉÍÓÚÜÑáéíóúüñ_][a-zA-ZÁÉÍÓÚÜÑáéíóúüñ0-9_]*)\s*:/g, '$1"$2":')
                    .replace(/\[([^\[\]\d"null][^\[\]"]*?)\]/g, (m, inner) =>
                      '[' + inner.split(',').map(s => '"' + s.trim() + '"').join(',') + ']'
                    );
                  val = JSON.parse(fixed);
                } catch {
                  // leave as string, normalizarRegistro will use defaults
                }
              }
            }
            obj[h] = val;
          });
          if (obj.ts) nuevos.push(obj);
        }
      }

      if (!nuevos.length) throw new Error("Sin registros válidos");

      // Normalizar — completa campos faltantes y convierte tipos antiguos
      if (!esCopia) nuevos = nuevos.map((r) => normalizarRegistro(r));

      // El archivo puede traer duplicados adentro suyo. Pero un timestamp no
      // es un identificador: dos registros distintos pueden compartirlo —uno
      // diario y uno espontáneo de la misma hora, por ejemplo— y acá se
      // descartaba uno de los dos. Exportar, borrar el navegador y restaurar
      // devolvía 1 registro de los 2 guardados, con su nota adentro. Se
      // descarta solo lo que es realmente idéntico, comparando el registro
      // entero y no la hora.
      const vistos = new Set();
      let dupTs = 0;
      nuevos = nuevos.filter((r) => {
        const firma = firmaRegistro(r);
        if (vistos.has(firma)) { dupTs++; return false; }
        vistos.add(firma);
        return true;
      });
      // Dos registros diarios de la misma fecha con horas distintas no son un
      // duplicado exacto y pueden ser legítimos, así que no se borra ninguno:
      // se avisa, porque el motor cuenta un día por observación.
      const porFecha = {};
      for (const r of nuevos.map((x) => normalizarRegistro(x))) {
        if (r.tipo !== "dia") continue;
        const f = String(r.ts).slice(0, 10);
        porFecha[f] = (porFecha[f] || 0) + 1;
      }
      const fechasRepetidas = Object.values(porFecha).filter((k) => k > 1).length;
      const avisoDup =
        (dupTs ? T[idioma].msgImportDupTs(dupTs) : "") +
        (fechasRepetidas ? T[idioma].msgImportMismoDia(fechasRepetidas) : "");

      const existentes = JSON.parse(localStorage.getItem("ciclos") || "[]");
      let total;
      if (existentes.length === 0) {
        // No hay datos previos — importar directo
        total = nuevos.sort((a, b) => new Date(a.ts) - new Date(b.ts));
        if (!guardarRegistros(total)) return;
        const msg = document.getElementById("savedMsg");
        msg.textContent = T[idioma].msgImportados(nuevos.length, total.length) + avisoDup;
        msg.style.color = "var(--m1)";
        setTimeout(() => { msg.textContent = ""; }, 4000);
      } else {
        // Hay datos previos — preguntar si reemplazar o fusionar
        const reemplazar = confirm(
          `Ya hay ${existentes.length} registros guardados.\n\n` +
          `• OK = REEMPLAZAR todo con los ${nuevos.length} registros del archivo\n` +
          `• Cancelar = FUSIONAR (agregar solo los nuevos)`
        );
        if (reemplazar) {
          total = nuevos.sort((a, b) => new Date(a.ts) - new Date(b.ts));
          if (!guardarRegistros(total)) return;
          const msg = document.getElementById("savedMsg");
          msg.textContent = `✓ reemplazado — ${total.length} registros` + avisoDup;
          msg.style.color = "var(--m1)";
          setTimeout(() => { msg.textContent = ""; }, 4000);
        } else {
          // Igual que arriba: el timestamp no identifica un registro. Acá se
          // descartaba todo lo que compartiera hora con algo ya guardado, así
          // que fusionar un respaldo podía dejar afuera registros legítimos.
          // Se compara el registro entero, normalizando los que ya están para
          // que las dos firmas se armen igual.
          const firmaDe = (r) => firmaRegistro(normalizarRegistro(r));
          const yaEstan = new Set(existentes.map(firmaDe));
          const sinDuplicar = nuevos.filter((r) => r.ts && !yaEstan.has(firmaDe(r)));
          total = [...existentes, ...sinDuplicar].sort((a, b) => new Date(a.ts) - new Date(b.ts));
          if (!guardarRegistros(total)) return;
          const msg = document.getElementById("savedMsg");
          msg.textContent = T[idioma].msgImportados(sinDuplicar.length, total.length) + avisoDup;
          msg.style.color = "var(--m1)";
          setTimeout(() => { msg.textContent = ""; }, 4000);
        }
      }
    } catch (err) {
      const msg = document.getElementById("savedMsg");
      msg.textContent = `✗ ${T[idioma].msgErrorImportar}: ${err.message}`;
      msg.style.color = "var(--f1)";
      setTimeout(() => {
        msg.textContent = "";
      }, 4000);
    }
    event.target.value = "";
  };
  reader.readAsText(file);
}

// ─── Bienvenida (primer uso) ───────────────────────────────────────────────
const BIENV_KEY = "ciclos_bienvenida_vista";

// Los textos de la bienvenida se escriben desde acá y no con data-i18n, así
// que hay que reponerlos al cambiar de idioma: si no, con la bienvenida
// abierta cambiaba la tapa y el texto se quedaba en el idioma anterior.
// Va dentro de un try porque si analytics.js no cargó, TBIENV no existe y
// la excepción dejaba el modal sin abrir — el botón "?" quedaba mudo.
function aplicarTextosBienvenida() {
  try {
    const B = TBIENV[idioma] || TBIENV.es;
    document.getElementById("bienv-autor").textContent = B.autor;
    document.getElementById("bienv-presenta").textContent = B.presenta;
    document.getElementById("bienv-titulo").textContent = B.titulo;
    const sub = document.getElementById("bienv-subtitulo");
    if (sub) {
      sub.textContent = B.subtitulo || "";
      sub.style.display = B.subtitulo ? "" : "none";
    }
    document.getElementById("bienv-cuerpo").innerHTML = B.cuerpo;
    document.getElementById("bienv-nomostrar").textContent = B.noMostrar;
    document.getElementById("bienv-btn").textContent = B.btn;
  } catch (e) {
    if (window.__ciclosDiag) window.__ciclosDiag("textos de la bienvenida: " + ((e && e.message) || e));
  }
}

function mostrarBienvenida(forzar) {
  const modal = document.getElementById("modal-bienvenida");
  if (!modal) return;
  // Algunos navegadores niegan localStorage al abrir un archivo local
  // (file://) o cuando el almacenamiento está lleno. Sin el try, la
  // excepción corta la función y la bienvenida no aparece nunca.
  if (!forzar) {
    let visto = null;
    try { visto = localStorage.getItem(BIENV_KEY); } catch (e) { visto = null; }
    if (visto === "1") return;
  }
  aplicarTextosBienvenida();
  const chk = document.getElementById("bienvNoMostrar");
  if (chk) chk.checked = !forzar; // si lo abre a propósito, no marcar por defecto
  modal.style.display = "block";
}

function cerrarBienvenida() {
  // Cerrar PRIMERO. Antes, guardar la preferencia iba antes de esta línea: si
  // localStorage tiraba una excepción —pasa al abrir el archivo local en
  // algunos navegadores, o con el almacenamiento lleno— la función se cortaba
  // ahí y el modal nunca se cerraba. El botón parecía muerto.
  const modal = document.getElementById("modal-bienvenida");
  if (modal) modal.style.display = "none";

  const chk = document.getElementById("bienvNoMostrar");
  try {
    if (chk && chk.checked) localStorage.setItem(BIENV_KEY, "1");
    else localStorage.removeItem(BIENV_KEY);
  } catch (e) {
    /* sin memoria del navegador: la bienvenida volverá a aparecer, nada más */
  }

  // Autocontrol: si después de todo esto el modal sigue a la vista, el
  // problema es otro y conviene decirlo en pantalla, no dejar un botón mudo.
  if (modal && getComputedStyle(modal).display !== "none") {
    const d = document.getElementById("ciclos-diag");
    if (d) {
      d.textContent = "⚠ cerrarBienvenida() corrió pero el modal sigue visible — avisale a Federico";
      d.style.display = "block";
    }
  }
}

// Respaldo: además del onclick del HTML, los botones se enganchan desde acá.
// Si por lo que sea el atributo del HTML no corriera, el modal igual cierra.
document.addEventListener("DOMContentLoaded", () => {
  const modal = document.getElementById("modal-bienvenida");
  if (!modal) return;
  modal.querySelectorAll("#bienv-btn, .modal-close").forEach((el) => {
    el.addEventListener("click", (e) => { e.preventDefault(); cerrarBienvenida(); });
  });
});

document.addEventListener("DOMContentLoaded", () => mostrarBienvenida(false));

// Cerrar tocando el fondo oscuro o con Esc: es lo primero que intenta
// cualquiera que no encuentre el botón.
document.addEventListener("click", (e) => {
  const modal = document.getElementById("modal-bienvenida");
  if (modal && modal.style.display === "block" && e.target === modal) cerrarBienvenida();
});

document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  const modal = document.getElementById("modal-bienvenida");
  if (modal && modal.style.display === "block") cerrarBienvenida();
});


// ── Informe de período ──
function abrirInforme() {
  const m = document.getElementById("modal-informe");
  if (m) m.style.display = "block";
}
function cerrarInforme() {
  const m = document.getElementById("modal-informe");
  if (m) m.style.display = "none";
}
function generarInformeDesdeModal() {
  const modo = document.querySelector('input[name="infModo"]:checked')?.value || "usuario";
  const dias = Number(document.querySelector('input[name="infDias"]:checked')?.value || 90);
  descargarInforme(modo, dias);
  cerrarInforme();
}

// ─── Dibujo inicial ────────────────────────────────────────────────────────
// Va último a propósito: renderTodo() termina leyendo los registros
// guardados, y eso necesita DEFAULTS_DIA y DEFAULTS_ESP, que se declaran más
// arriba con const. Llamarla antes de ese punto rompe con TDZ.
try {
  pintarTodasLasHoras();
} catch (e) {
  if (window.__ciclosDiag) window.__ciclosDiag("pintarTodasLasHoras(): " + ((e && e.message) || e));
}
try {
  renderTodo();
} catch (e) {
  if (window.__ciclosDiag) window.__ciclosDiag("renderTodo(): " + ((e && e.message) || e));
}
