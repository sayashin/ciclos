// analytics.js — pipeline ACF → Fourier → Sinusoidal
// Cambios: línea 0, labels sync, sombreado coherente, confianza discreta,
//          línea vertical hoy, período prominente, predicción sobre agrupados,
//          variabilidad del día, ponderación con espontáneos

let charts = {};
let modoCombinado = false;
let prediccionActiva = false;

// ─── i18n ──────────────────────────────────────────────────────────────────

// Idioma de arranque. Antes era "es" fijo: alguien de habla inglesa abría
// Ciclos y veía todo en castellano hasta encontrar el botón EN, y si lo
// tocaba, la elección se perdía en la siguiente recarga porque no se
// guardaba en ningún lado. Ahora manda lo que la persona eligió; si nunca
// eligió, se mira el idioma del navegador; y si tampoco, castellano.
const LANG_KEY = "ciclos_idioma";

function idiomaInicial() {
  try {
    const guardado = localStorage.getItem(LANG_KEY);
    if (guardado === "es" || guardado === "en") return guardado;
  } catch (e) { /* el navegador puede negar el almacenamiento */ }
  try {
    const nav = (navigator.languages && navigator.languages[0]) || navigator.language || "";
    if (String(nav).toLowerCase().startsWith("en")) return "en";
  } catch (e) { /* sin navigator: queda el idioma por defecto */ }
  return "es";
}

let idioma = idiomaInicial();

// Texto del botón de idioma. Muestra el nombre del idioma AL QUE SE CAMBIA,
// escrito en ese mismo idioma. Antes decía "EN" o "ES" a secas, y un código
// de dos letras no aclara si nombra el idioma actual o el otro: las dos
// lecturas son posibles y opuestas. Un nombre en su propio idioma se
// entiende aunque no se entienda nada del resto de la página.
// Está acá y no repartido porque tres lugares distintos lo escribían.
const OTRO_IDIOMA = { es: "English", en: "Español" };
function textoBotonIdioma(lang) {
  return OTRO_IDIOMA[lang] || OTRO_IDIOMA.es;
}

const T = {
  es: {
    nombres: [
      "Conciencia: Sujeto ↔ Objeto",
      "C2: Pensamientos",
      "Fuerza: Expansión ↔ Concentración",
      "F2: Curva emocional (atracción ↔ rechazo)",
      "Materia: Actividad ↔ Descanso",
      "M2: Ganancias ↔ Pérdidas",
    ],
    checkboxLabels: [
      "Conciencia: Sujeto ↔ Objeto",
      "C2: Pensamientos",
      "Fuerza: Expansión ↔ Concentración",
      "F2: Curva emocional",
      "Materia: Actividad ↔ Descanso",
      "M2: Ganancias ↔ Pérdidas",
    ],
    combinados: "GRÁFICOS COMBINADOS",
    hoy: "hoy",
  tuNorma: "tu norma",
  periodoSemana: "semana",
  periodoMes: "mes",
  periodoAnio: "año",
  horizonteCorto: (h, u) => `⚠ Estás pidiendo ${h} días de predicción con el eje agrupado por ${u}. No hay ningún ${u} futuro completo que mostrar, así que el gráfico no dibuja predicción. Pedí un horizonte más largo, o cambiá "Períodos de" a algo más corto.`,
  prediccionPlana: (u) => `A esta escala la predicción se aplana: tu ciclo semanal —que es lo que el modelo sabe— queda promediado dentro de cada ${u}, y la variación de ${u} a ${u} no es predecible en tus datos. La recta cerca de tu norma no es una falla: es lo único que se puede afirmar mirando así. Para ver el patrón, poné "Períodos de: Días".`,
    prediccion: "predicción",
    patron: {
      debil: "patrón débil",
      moderado: "patrón moderado",
      fuerte: "patrón fuerte",
    },
    sinPatron: "sin patrón",
    periodoEst: "ciclo estimado",
    dias: "días",
    registros: "registros",
    semanas: "semanas",
    meses: "meses",
    anios: "años",
    prom: "prom",
    espDia: "esp/día",
    statConEstado: "días con estado",
    statReciente: "últimos 14 días",
    recienteEnNorma: "en tu norma",
    recienteArriba: "por encima de lo normal",
    recienteAbajo: "por debajo de lo normal",
    sueno: "sueño",
    actividad: "actividad",
    fuerza: "fuerza",
    impotencia: "impotencia",
    analisisCiclos: "Análisis de ciclos",
    sinDatos: "No hay registros en el rango seleccionado.",
    activarPred: "Activar predicción",
    desactivarPred: "Desactivar predicción",
    horizonteInvalido: "Seleccioná un horizonte futuro válido",
    objeto: "Objeto",
    sujeto: "Sujeto",
    actividadLabel: "Actividad",
    descansoLabel: "Descanso",
    // ── Página principal ──────────────────────────────────────────────────
    autorLibro: "Sabiduría Globalizada del s.XXI",
    subtitulo: "Bienvenido a tu diario personal",
    aviso: "✱ Marcá solo lo más destacado. En escalas 1–3: 1 es leve, 3 es intenso.",
    tituloC: "Conciencia",
    sectionSubC: "C · pensamiento",
    grafC1: "gráfico 1 — sujeto ↔ objeto",
    preguntaC1: "¿en qué se ocupó tu pensamiento hoy?",
    pista100: "ingresá un valor sobre el 100%",
    nombreArchivo: "Nombre del archivo:",
    sinDatosExportar: "No hay datos para exportar.",
    // Los botones dicen para qué sirven, no en qué formato sale el archivo:
    // "CSV" y "JSON" no significan nada para quien no programa.
    btnRespaldo: "⬆ exportar base de datos",
    btnExportarCSV2: "⬆ exportar para planilla",
    // Empezar de nuevo: para que otra persona use la app en la misma
    // computadora con su propia historia.
    btnEmpezarDeNuevo: "↺ empezar de nuevo",
    reinicioNada: "No hay nada guardado: ya podés empezar.",
    reinicioExportar: (n) => `Antes de empezar de nuevo, ¿querés exportar una copia de tus ${n} registros?\n\nAceptar = exportar · Cancelar = seguir sin copia`,
    reinicioConfirmar: (n, conCopia) => `${conCopia ? "Antes de seguir, fijate que la copia se haya guardado.\n\n" : ""}Esto borra de este navegador tus ${n} registros, y no se puede deshacer.\n\nPara confirmar, escribí: borrar`,
    reinicioPalabra: "borrar",
    reinicioNoBorrado: "No se borró nada.",
    reinicioFallo: "No se pudo borrar todo. Borrá los datos de este sitio desde la configuración del navegador.",
    sinRegistrar: " sin registrar",
    tocarParaBorrar: "tocá el número para dejarlo sin registrar",
    labelVosMismo: "en ti mismo",
    labelMundoOtro: "en el mundo / otro / proyecto",
    grafC2: "gráfico 2 — tono mental",
    preguntaC2: "¿qué porcentaje de tus pensamientos fueron…?",
    labelCPosInput: "positivos (cuidar · belleza · asociación)",
    labelCNegInput: "negativos (descuidar · imperfección · disociación)",
    grafCExtra: "variables adicionales (0–3)",
    masDetalles: "más detalles",
    sinValidar: "datos insuficientes para validar",
    predNoMedida: "no se pudo medir todavía",
    predProvisional: "predicción provisional, sin validar",
    bandaSinCalibrar:
      "Banda orientativa: todavía no hay suficientes días para estimar cuánto cubre de verdad.",
    bandaEventos:
      "En F2 y M2 la banda es el rango de lo que suele pasar, no un margen de error.",
    tituloF: "Fuerza",
    sectionSubF: "F · fuerza · sentimiento",
    grafF1: "gráfico 1 — expansión ↔ concentración",
    preguntaF1: "¿qué porcentaje sentiste hoy de…?",
    labelFExpInput: "expansión · impulso · ganas de hacer",
    labelFConInput: "concentración · recogimiento · contracción",
    grafFuerza: "",
    grafF2: "gráfico 2 — dirección afectiva",
    labelAtr: "atracción",
    labelArm: "armonía",
    labelAvr: "rechazo",
    grafPairs: "sentimientos destacados del día —",
    slotElige: "¿en qué orden los sentiste?",
    tituloM: "Materia",
    sectionSubM: "M · cuerpo · mundo",
    grafM1: "actividad ↔ descanso (día ↔ noche)",
    labelHorasSueno: "horas de sueño",
    labelHorasActividad: "horas de actividad",
    labelHorasDescanso: "horas de descanso",
    hintActividad: "todo tiempo activo intencionado: trabajo, deporte, proyectos",
    hintDescanso: "tiempo despierto sin actividad: recreación, relax",
    grafCalidad: "calidad del día (0–3)",
    grafM2: "gráfico 2 — ganancias ↔ pérdidas",
    grafCiclo: "eventos de ciclo y salud (0–3)",
    btnRegistrarDia: "registrar el día",
    btnMomentoAhora: "+ registrar un momento ahora",
    btnMostrarGraficos: "📊 mostrar gráficos",
    btnImportarCSV: "⬇ importar base de datos",
    // ── Modal espontáneo ──────────────────────────────────────────────────
    headerEspontaneo: "momento espontáneo",
    labelNota: "nota libre",
    placeholderNota: "describí brevemente el momento...",
    labelSentimientoAhora: "sentimiento más destacado ahora (marcá solo si hubo)",
    labelExpConAhora: "expansión ↔ concentración ahora",
    labelExpPct: "expansión %",
    labelConPct: "concentración %",
    labelOrigenPregunta: "¿llegó solo o lo generaste vos?",
    btnGuardarMomento: "registrar momento",
    // ── Modal análisis ────────────────────────────────────────────────────
    headerAnalisis: "análisis de datos — ondas",
    labelDesde: "desde:",
    labelHasta: "hasta:",
    btnActualizar: "actualizar",
    btnExportarCSV: "⬆ exportar base de datos",
    labelResolucion: "Períodos de:",
    optDias: "Días",
    optSemanas: "Semanas",
    optMeses: "Meses",
    optAnios: "Años",
    labelMostrar: "Curva emocional:",
    optTodosLosPuntos: "Todos los sentimientos",
    optPromedioPeriodo: "Promedio del día",
    labelPrediccionControl: "Predicción (hacia adelante):",
    opt1Semana: "1 semana",
    opt1Mes: "1 mes",
    opt1Anio: "1 año",
    optFechaEspecifica: "Fecha específica",
    labelCombinar: "Combinar gráficos:",
    btnMostrarCombinados: "Mostrar combinados",
    btnMostrarIndividuales: "Mostrar individuales",
    // ── Escalas dinámicas ─────────────────────────────────────────────────
    scalesCExtra: [
      { id: "cErrores", label: "nuevos errores cometidos" },
      { id: "cAciertos", label: "nuevos aciertos obtenidos" },
      { id: "cContemplativo", label: "día contemplativo sin altibajos" },
    ],
    scalesCOpc: [
      { id: "cDestacaBueno", label: "pensamientos sobre lo bueno que eres o haces" },
      { id: "cPreocupado", label: "pensamientos de preocupación" },
      {
        id: "cIdeasMejoraSelf",
        label: "ideas constructivas para mejorarte",
      },
      {
        id: "cIdeasInferioridad",
        label: "ideas de inferioridad, torpeza, críticas a ti mismo",
      },
      {
        id: "cIdeasMejoraMundo",
        label: "ideas constructivas para mejorar algo o a alguien",
      },
      { id: "cRencor", label: "pensamientos de rencor y venganza" },
      {
        id: "cDestacaBelleza",
        label: "asombro, belleza, apreciación de otros o el mundo",
      },
      {
        id: "cCriticaMundo",
        label: "desentendimiento, frustración, críticas a otros o al mundo",
      },
    ],
    scalesFuerza: [
      { id: "fFuerza", label: "te has sentido con fuerza" },
      { id: "fImpotencia", label: "te has sentido débil o impotente" },
    ],
    scalesMateria1: [
      { id: "mEsforzado", label: "velocidad / intensidad de la acción" },
      { id: "mInercia", label: "has actuado más por inercia y costumbre" },
      { id: "mRelajado", label: "día relajado" },
    ],
    scalesMateria2: [
      { id: "mSaludPlus", label: "tu salud mejoró" },
      { id: "mSaludMinus", label: "tu salud empeoró" },
      { id: "mCreacion", label: "empezaste o hiciste algo nuevo" },
      { id: "mCierre", label: "terminaste o completaste algo" },
      { id: "mSanacion", label: "sanaste, ayudaste o mejoraste algo o a alguien" },
      { id: "mDano", label: "lastimaste o dañaste algo o a alguien" },
      { id: "mSurgir", label: "viste nacer o surgir algo nuevo" },
      { id: "mTerminar", label: "viste terminar, sucumbir o morir algo" },
      { id: "mGanancia", label: "ganaste algo (material, relación, oportunidad)" },
      { id: "mPerdida", label: "perdiste algo (material, relación, oportunidad)" },
    ],
    pairsDisplay: [
      ["Gozo", "Paz"],
      ["Entusiasmo", "Desgano/Frustración"],
      ["Alegría", "Tristeza"],
      ["Curiosidad", "Vergüenza"],
      ["Orgullo", "Celos"],
      ["Excitación", "Molestia"],
      ["Ansiedad", "Preocupación"],
      ["Deseo", "Miedo"],
      ["Arrebato", "Ira"],
      ["Obsesión", "Dolor"],
      ["Vicio", "Desesperación"],
    ],
    origenBtns: [
      { v: 0, label: "llegó solo" },
      { v: 1, label: "en parte" },
      { v: 2, label: "mayormente yo" },
      { v: 3, label: "lo generé yo" },
    ],
    // ── Modal secundarios ─────────────────────────────────────────────────
    estadoAhora: "estado ahora",
    pensamientosC2: "pensamientos (C2)",
    posPct: "positivos %",
    negPct: "negativos %",
    dirAfectivaF2: "dirección afectiva (F2)",
    atrPct: "atracción %",
    armPct: "armonía %",
    avrPct: "rechazo %",
    materialM2: "material (M2)",
    espScalesM2: [
      { id: "mSaludPlus", label: "tu salud mejoró" },
      { id: "mSaludMinus", label: "tu salud empeoró" },
      { id: "mCreacion", label: "empezaste o hiciste algo nuevo" },
      { id: "mCierre", label: "terminaste o completaste algo" },
      { id: "mSanacion", label: "sanaste, mejoraste o ayudaste algo o alguien" },
      { id: "mDano", label: "lastimaste o dañaste algo o alguien" },
      { id: "mSurgir", label: "viste nacer o surgir algo nuevo" },
      { id: "mTerminar", label: "viste terminar, sucumbir o morir algo" },
      { id: "mGanancia", label: "ganaste algo (material, relación, oportunidad)" },
      { id: "mPerdida", label: "perdiste algo (material, relación, oportunidad)" },
    ],
    // ── Mensajes y normalizaciones ────────────────────────────────────────
    normCMsg: (na, nb) => `normalizado → vos: ${na}% · mundo: ${nb}%`,
    normFMsg: (na, nb) => `normalizado → expansión: ${na}% · concentración: ${nb}%`,
    normFAAMsg: (a, b, c) => `→ atracción: ${a}% · rechazo: ${b}% · armonía: ${c}%`,
    msgRegistrado: (time) => `✓ registrado — ${time}`,
    confirmMadrugada: "Es de madrugada. ¿Este registro corresponde al día de AYER?\n\nAceptar = ayer · Cancelar = hoy",
    confirmDuplicado: (h) => `Ya registraste este día (a las ${h}). ¿Querés REEMPLAZAR ese registro con este?\n\nAceptar = reemplazar · Cancelar = conservar el anterior`,
    estadoHoyMsg: (nombre, desc) => ` · tu día: ${nombre} — ${desc}`,
    estadoHoyNeutro: " · día de transición (sin polo dominante)",
    avisoSueno: (def, norma) => `🛌 dormiste ${def}h menos que tu norma (${norma}h) — es lo que más seguido precede a tus días bajos`,
    notaLabel: "diario — unas líneas sobre el día, si querés",
    notaPlaceholder: "opcional — lo que quieras recordar de este día",
    btnDiario: "📖 diario",
    btnInforme: "📄 informe",
    btnQueEs: "?",
    informeTitulo: "informe de período",
    informePara: "para",
    informeUsuario: "vos — con tus estados y tensiones",
    informeClinico: "un profesional — en lenguaje clínico, sin trigramas",
    informePeriodo: "período",
    informe30: "últimos 30 días",
    informe90: "últimos 90 días",
    informeTodo: "todo el historial",
    informeNota: "Se descarga como archivo HTML: abrilo en cualquier navegador e imprimilo a PDF desde ahí. No sale de tu dispositivo hasta que vos lo compartas.",
    informeGenerar: "generar",
    diarioTitulo: "📖 diario",
    diarioBuscar: "buscar en tus notas...",
    diarioVacio: "Todavía no hay notas. La próxima vez que registres un día, podés dejar unas líneas — sin obligación.",
    diarioSinResultados: (q) => `Sin resultados para «${q}».`,
    diarioConteo: (n, total) => n === total ? `${total} nota${total !== 1 ? "s" : ""}` : `${n} de ${total} notas`,
    diarioMomento: "momento",
    resurfacingMsg: (dias, texto) => `hace ${dias} días escribiste: «${texto}»`,
    msgImportados: (n, total) => `✓ importados ${n} registros nuevos (${total} total)`,
    msgImportDupTs: (k) =>
      ` · ${k} repetido${k !== 1 ? "s" : ""} dentro del archivo, omitido${k !== 1 ? "s" : ""}`,
    msgImportMismoDia: (k) =>
      ` · atención: ${k} fecha${k !== 1 ? "s" : ""} con más de un registro diario`,
    msgErrorImportar: "error al importar",
    msgMomentoRegistrado: "✓ momento registrado",
    btnEditarUltimo: "editar último registro",
    btnActualizarRegistro: "actualizar registro",
    msgActualizado: (time) => `✓ actualizado — ${time}`,
    msgNoSeGuardo:
      "NO se pudo guardar. El navegador rechazó el almacenamiento: puede estar lleno, o estás en una ventana privada. Exportá tus datos antes de cerrar.",
    modoEdicion: (fecha) => `editando: ${fecha}`,
    warnSlotOcupado:
      "ya seleccionaste uno para esta posición, cambiá el slot o deseleccioná el anterior",
  },
  en: {
    nombres: [
      "Consciousness: Subject ↔ Object",
      "C2: Thoughts",
      "Force: Expansion ↔ Concentration",
      "F2: Emotional curve (attraction ↔ rejection)",
      "Matter: Activity ↔ Rest",
      "M2: Gains ↔ Losses",
    ],
    checkboxLabels: [
      "Consciousness: Subject ↔ Object",
      "C2: Thoughts",
      "Force: Expansion ↔ Concentration",
      "F2: Emotional curve",
      "Matter: Activity ↔ Rest",
      "M2: Gains ↔ Losses",
    ],
    combinados: "COMBINED CHARTS",
    hoy: "today",
  tuNorma: "your norm",
  periodoSemana: "week",
  periodoMes: "month",
  periodoAnio: "year",
  horizonteCorto: (h, u) => `⚠ You're asking for ${h} days of forecast with the axis grouped by ${u}. There's no complete future ${u} to show, so the chart draws no forecast. Ask for a longer horizon, or set "Periods of" to something shorter.`,
  prediccionPlana: (u) => `At this scale the forecast flattens: your weekly cycle —what the model knows— gets averaged away inside each ${u}, and ${u}-to-${u} variation isn't predictable in your data. The near-flat line at your norm isn't a failure: it's all that can be claimed at this zoom. To see the pattern, set "Periods of: Days".`,
    prediccion: "prediction",
    patron: {
      debil: "weak pattern",
      moderado: "moderate pattern",
      fuerte: "strong pattern",
    },
    sinPatron: "no pattern",
    periodoEst: "estimated cycle",
    dias: "days",
    registros: "records",
    semanas: "weeks",
    meses: "months",
    anios: "years",
    prom: "avg",
    espDia: "occ/day",
    statConEstado: "days with a state",
    statReciente: "last 14 days",
    recienteEnNorma: "at your norm",
    recienteArriba: "above normal",
    recienteAbajo: "below normal",
    sueno: "sleep",
    actividad: "activity",
    fuerza: "strength",
    impotencia: "powerlessness",
    analisisCiclos: "Cycle analysis",
    sinDatos: "No records in selected range.",
    activarPred: "Activate prediction",
    desactivarPred: "Deactivate prediction",
    horizonteInvalido: "Select a valid future horizon",
    objeto: "Object",
    sujeto: "Subject",
    actividadLabel: "Activity",
    descansoLabel: "Rest",
    // ── Main page ─────────────────────────────────────────────────────────
    autorLibro: "Globalized Wisdom of the XXI Century",
    subtitulo: "Welcome to your personal journal",
    aviso: "✱ Mark only the most notable. Scales 1–3: 1 is mild, 3 is intense.",
    tituloC: "Consciousness",
    sectionSubC: "C · thought",
    grafC1: "chart 1 — subject ↔ object",
    preguntaC1: "What did your thoughts focus on today?",
    pista100: "enter a value out of 100%",
    nombreArchivo: "File name:",
    sinDatosExportar: "There is no data to export.",
    btnRespaldo: "⬆ export database",
    btnExportarCSV2: "⬆ export for spreadsheet",
    btnEmpezarDeNuevo: "↺ start over",
    reinicioNada: "Nothing is saved: you can start right away.",
    reinicioExportar: (n) => `Before starting over, do you want to export a copy of your ${n} records?\n\nOK = export · Cancel = continue without a copy`,
    reinicioConfirmar: (n, conCopia) => `${conCopia ? "Before going on, check that the copy was saved.\n\n" : ""}This deletes your ${n} records from this browser, and it can't be undone.\n\nTo confirm, type: delete`,
    reinicioPalabra: "delete",
    reinicioNoBorrado: "Nothing was deleted.",
    reinicioFallo: "Not everything could be deleted. Clear this site's data from your browser settings.",
    sinRegistrar: " not logged",
    tocarParaBorrar: "tap the number to leave it unlogged",
    labelVosMismo: "in yourself",
    labelMundoOtro: "in the world / other / project",
    grafC2: "chart 2 — mental tone",
    preguntaC2: "What percentage of your thoughts were...?",
    labelCPosInput: "positive (care / beauty / association)",
    labelCNegInput: "negative (neglect / wear / dissociation)",
    grafCExtra: "additional variables (0–3)",
    masDetalles: "more details",
    sinValidar: "not enough data to validate",
    predNoMedida: "could not be measured yet",
    predProvisional: "provisional prediction, not validated",
    bandaSinCalibrar:
      "Rough band: there are not enough days yet to estimate how much it actually covers.",
    bandaEventos:
      "In F2 and M2 the band is the range of what usually happens, not a margin of error.",
    tituloF: "Force",
    sectionSubF: "F · strength · feeling",
    grafF1: "chart 1 — expansion ↔ concentration",
    preguntaF1: "What percentage did you feel today of...?",
    labelFExpInput: "expansion · impulse · drive to act",
    labelFConInput: "concentration · withdrawal · contraction",
    grafFuerza: "",
    grafF2: "chart 2 — affective direction",
    labelAtr: "attraction",
    labelArm: "harmony",
    labelAvr: "rejection",
    grafPairs: "notable feelings of the day —",
    slotElige: "in what order did you feel them?",
    tituloM: "Matter",
    sectionSubM: "M · body · world",
    grafM1: "activity ↔ rest (day ↔ night)",
    labelHorasSueno: "hours of sleep",
    labelHorasActividad: "hours of activity",
    labelHorasDescanso: "hours of rest",
    hintActividad: "all intentional active time: work, exercise, projects",
    hintDescanso: "awake time without activity: recreation, relaxation",
    grafCalidad: "quality of day (0–3)",
    grafM2: "chart 2 — gains ↔ losses",
    grafCiclo: "cycle events and health (0–3)",
    btnRegistrarDia: "log the day",
    btnMomentoAhora: "+ log a moment now",
    btnMostrarGraficos: "📊 show charts",
    btnImportarCSV: "⬇ import database",
    // ── Spontaneous modal ─────────────────────────────────────────────────
    headerEspontaneo: "spontaneous moment",
    labelNota: "free note",
    placeholderNota: "briefly describe the moment...",
    labelSentimientoAhora: "most notable feeling now (mark only if present)",
    labelExpConAhora: "expansion ↔ concentration now",
    labelExpPct: "expansion %",
    labelConPct: "concentration %",
    labelOrigenPregunta: "Did it arrive on its own or did you generate it?",
    btnGuardarMomento: "log moment",
    // ── Analysis modal ────────────────────────────────────────────────────
    headerAnalisis: "data analysis — waves",
    labelDesde: "from:",
    labelHasta: "to:",
    btnActualizar: "update",
    btnExportarCSV: "⬆ export database",
    labelResolucion: "Periods of:",
    optDias: "Days",
    optSemanas: "Weeks",
    optMeses: "Months",
    optAnios: "Years",
    labelMostrar: "Emotional curve:",
    optTodosLosPuntos: "All feelings",
    optPromedioPeriodo: "Daily average",
    labelPrediccionControl: "Prediction (forward):",
    opt1Semana: "1 week",
    opt1Mes: "1 month",
    opt1Anio: "1 year",
    optFechaEspecifica: "Specific date",
    labelCombinar: "Combine charts:",
    btnMostrarCombinados: "Show combined",
    btnMostrarIndividuales: "Show individual",
    // ── Dynamic scales ────────────────────────────────────────────────────
    scalesCExtra: [
      { id: "cErrores", label: "new mistakes made" },
      { id: "cAciertos", label: "new hits achieved" },
      { id: "cContemplativo", label: "contemplative day without ups and downs" },
    ],
    scalesCOpc: [
      { id: "cDestacaBueno", label: "you highlight the good you do" },
      { id: "cPreocupado", label: "worry thoughts" },
      { id: "cIdeasMejoraSelf", label: "constructive ideas about improving yourself" },
      { id: "cIdeasInferioridad", label: "inferiority or self-critical thoughts" },
      {
        id: "cIdeasMejoraMundo",
        label: "constructive ideas about improving something or someone",
      },
      { id: "cRencor", label: "grudge and revenge thoughts" },
      { id: "cDestacaBelleza", label: "you highlight the beauty you find in the world" },
      { id: "cCriticaMundo", label: "frustration or criticism of others or the world" },
    ],
    scalesFuerza: [
      { id: "fFuerza", label: "you felt strong" },
      { id: "fImpotencia", label: "you felt weak or powerless" },
    ],
    scalesMateria1: [
      { id: "mEsforzado", label: "speed / intensity of action" },
      { id: "mInercia", label: "you acted more out of inertia and habit" },
      { id: "mRelajado", label: "relaxed day" },
    ],
    scalesMateria2: [
      { id: "mSaludPlus", label: "your health improved" },
      { id: "mSaludMinus", label: "your health worsened" },
      { id: "mCreacion", label: "you started or did something new" },
      { id: "mCierre", label: "you finished or completed something" },
      { id: "mSanacion", label: "you healed, improved or helped something or someone" },
      { id: "mDano", label: "you hurt or damaged something or someone" },
      { id: "mSurgir", label: "you saw something new be born or arise" },
      { id: "mTerminar", label: "you saw something end, succumb or die" },
      {
        id: "mGanancia",
        label: "you gained something (material, relationship, opportunity)",
      },
      {
        id: "mPerdida",
        label: "you lost something (material, relationship, opportunity)",
      },
    ],
    pairsDisplay: [
      // Gozo es el escalón más suave de la atracción y Alegría está más
      // arriba. "Joy" en inglés es intenso, así que ponerlo abajo daba vuelta
      // la escalera: ahora Gozo es Gladness —sereno, a tono con su Peace— y
      // Joy sube a Alegría, donde su fuerza corresponde.
      ["Gladness", "Peace"],
      ["Enthusiasm", "Listlessness/Frustration"],
      ["Joy", "Sadness"],
      ["Curiosity", "Shame"],
      ["Pride", "Jealousy"],
      ["Excitement", "Annoyance"],
      ["Anxiety", "Worry"],
      ["Desire", "Fear"],
      ["Rapture", "Anger"],
      ["Obsession", "Pain"],
      ["Vice", "Desperation"],
    ],
    origenBtns: [
      { v: 0, label: "arrived on its own" },
      { v: 1, label: "partly" },
      { v: 2, label: "mostly me" },
      { v: 3, label: "I generated it" },
    ],
    // ── Secondary modal ───────────────────────────────────────────────────
    estadoAhora: "current state",
    pensamientosC2: "thoughts (C2)",
    posPct: "positive %",
    negPct: "negative %",
    dirAfectivaF2: "affective direction (F2)",
    atrPct: "attraction %",
    armPct: "harmony %",
    avrPct: "rejection %",
    materialM2: "matter (M2)",
    espScalesM2: [
      { id: "mSaludPlus", label: "your health improved" },
      { id: "mSaludMinus", label: "your health worsened" },
      { id: "mCreacion", label: "you started or did something new" },
      { id: "mCierre", label: "you finished or completed something" },
      { id: "mSanacion", label: "you healed, improved or helped something or someone" },
      { id: "mDano", label: "you hurt or damaged something or someone" },
      { id: "mSurgir", label: "you saw something new be born or arise" },
      { id: "mTerminar", label: "you saw something end, succumb or die" },
      {
        id: "mGanancia",
        label: "you gained something (material, relationship, opportunity)",
      },
      {
        id: "mPerdida",
        label: "you lost something (material, relationship, opportunity)",
      },
    ],
    // ── Messages and normalizations ───────────────────────────────────────
    normCMsg: (na, nb) => `normalized → self: ${na}% · world: ${nb}%`,
    normFMsg: (na, nb) => `normalized → expansion: ${na}% · concentration: ${nb}%`,
    normFAAMsg: (a, b, c) => `→ attraction: ${a}% · rejection: ${b}% · harmony: ${c}%`,
    msgRegistrado: (time) => `✓ logged — ${time}`,
    confirmMadrugada: "It's late night. Does this entry belong to YESTERDAY?\n\nOK = yesterday · Cancel = today",
    confirmDuplicado: (h) => `You already logged this day (at ${h}). REPLACE that entry with this one?\n\nOK = replace · Cancel = keep the previous one`,
    estadoHoyMsg: (nombre, desc) => ` · your day: ${nombre} — ${desc}`,
    estadoHoyNeutro: " · transition day (no dominant pole)",
    avisoSueno: (def, norma) => `🛌 you slept ${def}h less than your norm (${norma}h) — it's what most often precedes your low days`,
    notaLabel: "journal — a few lines about the day, if you like",
    notaPlaceholder: "optional — whatever you want to remember about this day",
    btnDiario: "📖 journal",
    btnInforme: "📄 report",
    btnQueEs: "?",
    informeTitulo: "period report",
    informePara: "for",
    informeUsuario: "you — with your states and tensions",
    informeClinico: "a professional — in clinical language, no trigrams",
    informePeriodo: "period",
    informe30: "last 30 days",
    informe90: "last 90 days",
    informeTodo: "full history",
    informeNota: "Downloads as an HTML file: open it in any browser and print to PDF from there. It never leaves your device until you share it.",
    informeGenerar: "generate",
    diarioTitulo: "📖 journal",
    diarioBuscar: "search your notes...",
    diarioVacio: "No notes yet. Next time you log a day, you can leave a few lines — no obligation.",
    diarioSinResultados: (q) => `No results for «${q}».`,
    diarioConteo: (n, total) => n === total ? `${total} note${total !== 1 ? "s" : ""}` : `${n} of ${total} notes`,
    diarioMomento: "moment",
    resurfacingMsg: (dias, texto) => `${dias} days ago you wrote: «${texto}»`,
    msgImportados: (n, total) => `✓ imported ${n} new records (${total} total)`,
    msgImportDupTs: (k) => ` · ${k} duplicate${k !== 1 ? "s" : ""} inside the file, skipped`,
    msgImportMismoDia: (k) =>
      ` · heads up: ${k} date${k !== 1 ? "s" : ""} with more than one daily record`,
    msgErrorImportar: "error importing",
    msgMomentoRegistrado: "✓ moment logged",
    btnEditarUltimo: "edit last record",
    btnActualizarRegistro: "update record",
    msgActualizado: (time) => `✓ updated — ${time}`,
    msgNoSeGuardo:
      "NOT saved. The browser refused storage: it may be full, or you are in a private window. Export your data before closing.",
    modoEdicion: (fecha) => `editing: ${fecha}`,
    warnSlotOcupado:
      "you already selected one for this position — change the slot or deselect the previous one",
  },
};

function t(key) {
  return T[idioma][key] ?? T.es[key];
}
function tNombre(i) {
  return T[idioma].nombres[i];
}
function tCheckbox(i) {
  return T[idioma].checkboxLabels[i];
}

function aplicarTraduccionesHTML() {
  // Actualiza todos los elementos con data-i18n
  document.querySelectorAll("[data-i18n]").forEach((el) => {
    const key = el.getAttribute("data-i18n");
    const val = T[idioma][key] ?? T.es[key];
    if (val !== undefined && typeof val === "string") {
      if (key === "grafPairs") {
        el.innerHTML = val + "<br><span style=\"font-weight:normal;opacity:0.7;font-size:0.52rem\">" +
          (idioma === "es" ? "marcá si tuviste algún sentimiento predominante, con un máximo de 3, y su intensidad de 1 a 3" : "mark if you had any predominant feeling, up to 3, and its intensity from 1 to 3") +
          "</span>";
      } else {
        el.textContent = val;
      }
    }
  });
  // Actualiza placeholders con data-i18n-ph
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => {
    const key = el.getAttribute("data-i18n-ph");
    const val = T[idioma][key] ?? T.es[key];
    if (val !== undefined && typeof val === "string") el.placeholder = val;
  });
  // La tapa del libro sigue al idioma. Los nombres de archivo viven en el
  // HTML (data-src-es / data-src-en) para no repartirlos por el código.
  const portada = document.querySelector(".bienv-portada");
  if (portada) {
    const src = idioma === "en" ? portada.dataset.srcEn : portada.dataset.srcEs;
    const alt = idioma === "en" ? portada.dataset.altEn : portada.dataset.altEs;
    if (src && portada.getAttribute("src") !== src) portada.setAttribute("src", src);
    if (alt) portada.setAttribute("alt", alt);
  }
  // El botón de idioma muestra al que se cambia, no el actual
  const btnLangIni = document.getElementById("btnIdioma");
  if (btnLangIni) btnLangIni.textContent = textoBotonIdioma(idioma);
  // Actualiza el atributo lang del html
  document.documentElement.lang = idioma;
}

function setIdioma(lang) {
  idioma = lang;
  // Recordar la elección: sin esto volvía a castellano en cada recarga
  try { localStorage.setItem(LANG_KEY, lang); } catch (e) { /* sin memoria */ }
  // Actualizar checkboxes
  const ids = ["combC1", "combC2", "combF1", "combF2", "combM1", "combM2"];
  ids.forEach((id, i) => {
    const el = document.getElementById(id);
    if (el && el.parentNode) el.parentNode.lastChild.textContent = " " + tCheckbox(i);
  });
  // Actualizar botón predicción
  const btnPred = document.getElementById("btnAplicarPrediccion");
  if (btnPred)
    btnPred.textContent = prediccionActiva ? t("desactivarPred") : t("activarPred");
  // Actualizar botón idioma
  const btnLang = document.getElementById("btnIdioma");
  if (btnLang) btnLang.textContent = textoBotonIdioma(lang);
  // Aplicar traducciones a elementos estáticos del HTML
  aplicarTraduccionesHTML();
  // Re-renderizar componentes dinámicos de script.js
  if (typeof window.reRenderDinamico === "function") window.reRenderDinamico(lang);
  // Re-renderizar gráficos
  actualizarAnalisis();
}

// Expuesto globalmente para que script.js pueda llamarlo
window.toggleIdioma = function () {
  setIdioma(idioma === "es" ? "en" : "es");
};

// Aplicar traducciones al cargar la página (fix: labels hardcodeados en HTML)
document.addEventListener("DOMContentLoaded", () => {
  aplicarTraduccionesHTML();
});

// ─── Constantes ────────────────────────────────────────────────────────────

const COLORES = [
  "#a78bfa", // C1 — violeta
  "#38bdf8", // C2 — celeste
  "#f87171", // F1 — rojo
  "#fbbf24", // F2 — amarillo
  "#34d399", // M1 — verde
  "#fb923c", // M2 — naranja
];

// El orden es la escalera: cada par está más lejos del equilibrio que el
// anterior. Mide el grado de atracción o de aversión, no si el sentimiento
// es agradable. Cambiarlo es cambiar el marco, no un detalle de dibujo: los
// valores del eje salen de la posición. Los registros guardan el NOMBRE, así
// que reordenar acá no reinterpreta el historial — siempre que las
// migraciones resuelvan por nombre, que es lo que hacen.
const PAIRS_NAMES = [
  ["Gozo", "Paz"],
  ["Entusiasmo", "Desgano/Frustración"],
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

// ── Compatibilidad con registros anteriores ──
// Los registros guardan los pares POR POSICIÓN. Al insertar Arrebato/Ira, todo
// lo que estaba del par 7 en adelante se corrió un lugar, y Molestia e Ira
// cambiaron de par. Leer por posición reinterpretaría el historial: lo que fue
// Ira pasaría a leerse como Miedo. Por suerte cada registro guarda también el
// nombre, así que se resuelve por nombre y la posición queda como respaldo.
const SENT_POR_NOMBRE = (() => {
  const m = {};
  PAIRS_NAMES.forEach(([a, b], i) => {
    m[a] = { par: i, lado: 0 };
    m[b] = { par: i, lado: 1 };
  });
  // Nombres que aparecen en registros viejos con otra grafía
  m["Desgano"] = m["Desgano/Frustración"];
  return m;
})();

// Nombre visible de un sentimiento en el idioma activo.
//
// Los registros guardan el nombre en castellano y así tiene que ser: ese
// nombre es la identidad del sentimiento y es lo que permite leer el
// historial aunque los pares cambien de posición. Traducirlo al guardar
// rompería las bases viejas. Así que la traducción pasa acá, al mostrarlo —
// y faltaba: en inglés la app decía "Paz", "Desgano", "Molestia" tanto en el
// eje del gráfico F2 como en la sección de vocabulario.
function sentLoc(nombre) {
  const ref = SENT_POR_NOMBRE[nombre];
  if (!ref) return nombre;
  const disp = (T[idioma] && T[idioma].pairsDisplay) || T.es.pairsDisplay;
  return (disp[ref.par] && disp[ref.par][ref.lado]) || nombre;
}

// Devuelve [{par, lado, intensidad}] de un registro, resolviendo por nombre
// cuando está disponible.
function sentimientosDeRegistro(pairs) {
  const out = [];
  if (!pairs) return out;
  for (let i = 0; i < pairs.length; i++) {
    const p = pairs[i];
    if (!p) continue;
    const nom = Array.isArray(p.nombre) ? p.nombre : null;
    for (const lado of [0, 1]) {
      const intensidad = (lado === 0 ? p.a : p.b) || 0;
      if (intensidad <= 0) continue;
      const ref = nom && SENT_POR_NOMBRE[nom[lado]];
      out.push(ref
        ? { par: ref.par, lado: ref.lado, intensidad }
        : { par: i, lado, intensidad });
    }
  }
  return out;
}

const MIN_DIAS_PREDICCION = 14;
const MIN_DIAS_FOURIER = 30;

// ─── Labels sentimientos eje Y F2 ─────────────────────────────────────────



// Valores del eje Y por par [positivo, negativo] — coinciden con sentYLabels()
// Once niveles, paso de 9 puntos entre 5 y 95. Al insertar Arrebato/Ira la
// escala pasó de 10 a 11 pares y hubo que repartir el mismo rango.
const SENT_VALS = [
  [5, -5],   // par 0: Gozo / Paz
  [14, -14], // par 1: Entusiasmo / Desgano
  [23, -23], // par 2: Alegría / Tristeza
  [32, -32], // par 3: Curiosidad / Vergüenza
  [41, -41], // par 4: Orgullo / Celos
  [50, -50], // par 5: Excitación / Molestia
  [59, -59], // par 6: Ansiedad / Preocupación
  [68, -68], // par 7: Deseo / Miedo
  [77, -77], // par 8: Arrebato / Ira
  [86, -86], // par 9: Obsesión / Dolor
  [95, -95], // par 10: Vicio / Desesperación
];

// int=1 → justo sobre la línea (base), int=2 → 33.3%, int=3 → 66.7% hacia el siguiente
// Etiquetas del eje Y del gráfico F2. Se derivan de PAIRS_NAMES y SENT_VALS en
// vez de repetirse a mano: antes eran una lista aparte y al cambiar la escala
// quedaba desincronizada, dibujando nombres en valores que ya no existían.
// Es función y no constante porque las etiquetas dependen del idioma activo,
// que puede cambiar sin recargar. Se guarda el último resultado porque el eje
// la consulta una vez por marca mientras dibuja.
let _sentYCache = null, _sentYLang = null;
function sentYLabels() {
  if (_sentYCache && _sentYLang === idioma) return _sentYCache;
  _sentYLang = idioma;
  _sentYCache = PAIRS_NAMES.flatMap(([a, b], i) => [
    { valor: SENT_VALS[i][0], label: sentLoc(a) },
    { valor: SENT_VALS[i][1], label: sentLoc(b) },
  ]);
  return _sentYCache;
}

function scoreSentimiento(parIdx, lado, intensidad) {
  const base = SENT_VALS[parIdx][lado];
  const siguiente = parIdx < SENT_VALS.length - 1 ? SENT_VALS[parIdx + 1][lado] : base;
  const fraccion = [0, 0, 1/3, 2/3][intensidad] ?? 0;
  return base + fraccion * (siguiente - base);
}

// ─── Utilidades ────────────────────────────────────────────────────────────

function localDateFromTs(ts) {
  if (!ts) return new Date(NaN);
  const m = ts.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return new Date(NaN);
  return new Date(+m[1], +m[2] - 1, +m[3]);
}

function formatDate(d) {
  if (!d || isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const mo = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${mo}-${day}`;
}
function mean(arr) {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}
function clamp(v, lo, hi) {
  return Math.min(hi, Math.max(lo, v));
}
// Las escalas de intensidad van de 0 a 3. Un registro importado a mano, o
// editado en el CSV, puede traer un 4, texto o nada: sin acotar, pctNormal[4]
// es undefined y un solo valor malo convierte en NaN la media, las
// correlaciones, los gráficos y las predicciones de toda la serie.
function nivel(v) {
  const n = Number(v);
  return Number.isFinite(n) ? clamp(Math.round(n), 0, 3) : 0;
}
// Horas del día: 0 a 24.
// ── Las preguntas vigentes de M2 ──
//
// Esta lista es la definición de la escala. Lo que está acá cuenta, para TODO
// el historial; lo que no está acá no cuenta en ningún día, ni en los viejos
// que lo tengan guardado. El divisor es la suma de estos pesos y es el mismo
// para todos los días, así que la escala no cambia de significado a mitad del
// historial.
//
// Para sacar una pregunta: borrás su línea y listo, el historial entero se
// reacomoda solo en el próximo análisis. Para agregar una: la línea nueva
// entra con su peso y los días que no la tuvieron cuentan 0 en ese término,
// porque no hay forma de preguntarles ahora. Esos días quedan algo
// comprimidos contra el centro — es el precio de tener una sola escala, y es
// la decisión tomada a propósito.
//
// `campos` lista los nombres que tuvo el campo a lo largo de las versiones,
// del más nuevo al más viejo: alcanza con que el registro tenga uno.
const M2_PREGUNTAS = [
  { id: "ganancia", peso: 1.0, signo: +1, campos: ["mGanancia"] },
  { id: "perdida", peso: 1.0, signo: -1, campos: ["mPerdida"] },
  { id: "saludMas", peso: 0.8, signo: +1, campos: ["mSaludPlus"], viejo: (r) => (r.mSalud === 1 ? 1 : 0) },
  { id: "saludMenos", peso: 0.8, signo: -1, campos: ["mSaludMinus"], viejo: (r) => (r.mSalud === -1 ? 1 : 0) },
  // sanar/ayudar: positivo intenso (siembra futura)
  { id: "sanacion", peso: 0.8, signo: +1, campos: ["mSanacion"] },
  // dañar: negativo intenso aunque traiga ganancia hoy. La ganancia
  // instrumental ya la toma mGanancia; acá se registra su costo propio.
  { id: "dano", peso: 0.8, signo: -1, campos: ["mDano"] },
  { id: "crear", peso: 0.3, signo: +1, campos: ["mCreacion", "mNuevo"] },
  { id: "cerrar", peso: 0.3, signo: -1, campos: ["mCierre", "mTerminado"] },
  { id: "nacer", peso: 0.3, signo: +1, campos: ["mSurgir"] },
  { id: "morir", peso: 0.3, signo: -1, campos: ["mTerminar"] },
];
// Un solo divisor para todos los días: la suma de los pesos vigentes.
const M2_DIVISOR = M2_PREGUNTAS.reduce((s, q) => s + q.peso, 0) / 2;

// Valor 0-3 de una pregunta en un registro, mirando los nombres que el campo
// tuvo en versiones anteriores. Un booleano cuenta como 1.
function valorPregunta(r, q) {
  for (const c of q.campos) {
    const v = r[c];
    if (v === undefined || v === null || v === "") continue;
    if (typeof v === "boolean") return v ? 1 : 0;
    const n = Number(v);
    if (Number.isFinite(n)) return n;
  }
  return q.viejo ? q.viejo(r) || 0 : 0;
}

// Actividad y descanso: a diferencia del sueño, acá un campo sin contestar
// vale 0 porque "no hice nada" es una respuesta posible y es la neutra del
// término. Lo que no puede pasar es que un valor inválido se cuele como
// número, así que el reconocimiento de horas es el mismo de horasValidas().
function horas(v) {
  const h = horasValidas(v);
  return h === null ? 0 : h;
}
// ── Sin dato no es cero ──
// Al cargar un registro, lo que falta queda en 0: para las curvas el 0 es la
// neutra. Pero leído como dato, ese 0 es "cero horas" o "ese día no pasó":
// una semana sin anotar la actividad daba "8,0 h → 0,0 h" en "tu semana y la
// anterior". normalizarRegistro anota en el registro, en "sinDato", las
// respuestas que no traía; lo que describe las lee con esto, y las curvas
// siguen leyendo el 0. Como va en el registro, sobrevive a guardar, exportar
// e importar, y entra en la huella del análisis guardado.
function sinDato(r, k) {
  return !!r && Array.isArray(r.sinDato) && r.sinDato.includes(k);
}
// Una respuesta que se cuenta (un pensamiento, un acontecimiento, fuerza):
// su número, o null si el registro no la traía.
function respuestaNum(r, k) {
  if (sinDato(r, k)) return null;
  const x = r[k];
  return x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x);
}
// Horas de actividad y de descanso de un día. Tampoco hay dato si ese día no
// se contestó ninguna de las tres horas (el sueño queda vacío hasta que se
// contesta). Un 0 en un día con las horas contestadas sigue siendo cero
// horas. Lo que no se puede saber: el formulario guarda 0 si se contesta el
// sueño y no se toca lo demás.
function horasAnotadas(r, k) {
  const h = horasValidas(r[k]);
  if (k === "sueno" || h === null) return h;
  if (sinDato(r, k)) return null;
  if (h === 0 && horasValidas(r.sueno) === null && !(horasValidas(r.actividad) > 0) && !(horasValidas(r.descanso) > 0)) return null;
  return h;
}

// ── Horas: la única función que decide si un valor es una cantidad de horas ──
// Había cuatro validaciones de horas repartidas entre los dos archivos y cada
// vez que arreglábamos una quedaba otra. Esta es la única; script.js también
// la usa. Devuelve el número si es una cantidad de horas válida y null si no
// hay dato. Estricta a propósito: "7abc" no es 7, "7,5" es 7.5 —coma decimal,
// que en un CSV en español es lo normal— y ni false ni [] son horas.
function horasValidas(v) {
  if (v === null || v === undefined) return null;
  if (typeof v === "boolean") return null;
  if (typeof v === "number") return Number.isFinite(v) && v >= 0 && v <= 24 ? v : null;
  if (typeof v !== "string") return null;
  const txt = v.trim().replace(",", ".");
  if (txt === "" || !/^\d{1,2}(\.\d+)?$/.test(txt)) return null;
  const n = Number(txt);
  return Number.isFinite(n) && n >= 0 && n <= 24 ? n : null;
}
// Lo mismo para los campos declarados en porcentaje: `"abc" || 0` devuelve
// "abc", que es verdadero, y de ahí en adelante todo es NaN.
function pct(v) {
  const n = Number(v);
  return Number.isFinite(n) ? clamp(n, 0, 100) : 0;
}
function to100(x03) {
  return (nivel(x03) / 3) * 100;
}

// Dos registros del mismo día que son idénticos salvo por el timestamp son el
// mismo día anotado dos veces — vienen de versiones anteriores o de
// importaciones viejas, antes de que existiera el control de duplicados. No
// se borra nada del almacenamiento: se ignora el segundo al leer, que es
// reversible y no toca los datos de nadie. El motor cuenta un día por
// observación, así que un día repetido pesa doble en todo lo que sigue.
function dedupDias(regs) {
  // Un día del calendario tiene un valor, no dos. Dos registros distintos del
  // mismo día son dos respuestas que la persona dio: en el almacenamiento no
  // se toca ninguna (la copia de seguridad las exporta todas, ver
  // obtenerRegistrosCompletos), pero para analizar vale la MÁS RECIENTE.
  //
  // Antes esto eran dos pasos: primero descartar los idénticos, después elegir
  // el más reciente de los que quedaban. Y el orden daba un resultado
  // equivocado. Con A a las 08:00 (8h), B a las 12:00 (4h) y C a las 22:00
  // idéntico a A: el primer paso tiraba C por repetido, y el segundo elegía B
  // por ser el más reciente de los dos sobrevivientes. Pero la última
  // respuesta de la persona era C. Un solo paso resuelve los dos casos: si son
  // idénticos da igual cuál quede, y si son distintos queda el último.
  const ultimo = new Map();
  const otros = [];
  let colapsados = 0;
  for (const r of regs) {
    if (r.tipo !== "dia") {
      otros.push(r);
      continue;
    }
    const fecha = String(r.ts).slice(0, 10);
    const previo = ultimo.get(fecha);
    if (previo === undefined) {
      ultimo.set(fecha, r);
      continue;
    }
    colapsados++;
    if (String(r.ts) >= String(previo.ts)) ultimo.set(fecha, r);
  }
  const out = [...ultimo.values(), ...otros].sort(
    (a, b) => new Date(a.ts) - new Date(b.ts),
  );
  if (colapsados) {
    out.diasColapsados = colapsados;
    try {
      console.debug(`[ciclos] ${colapsados} registro(s) del mismo día: se analiza el más reciente`);
    } catch {}
  }
  return out;
}

// Para ANALIZAR: normalizados y con un registro por día.
function obtenerRegistros() {
  return dedupDias(obtenerRegistrosCompletos());
}

// Para RESPALDAR: todos los registros que la persona guardó, sin depurar.
// Una copia de seguridad no puede perder un dato porque el motor estadístico
// decidió no usarlo. Antes exportarCSV() leía la versión depurada: con dos
// registros del mismo día, el archivo salía con uno solo, y si la persona
// cambiaba de computadora y restauraba desde ahí, el otro se perdía para
// siempre —su nota del diario incluida.
function obtenerRegistrosCompletos() {
  const raw = JSON.parse(localStorage.getItem("ciclos") || "[]");
  // Normalizar en lectura para compatibilidad con registros anteriores
  // normalizarRegistro está definida en script.js y es global
  return typeof normalizarRegistro === "function"
    ? raw.map((r) => normalizarRegistro(r))
    : raw;
}

function obtenerRegistrosDiariosFiltrados() {
  let r = obtenerRegistros();
  const desde = document.getElementById("fechaDesde").value;
  const hasta = document.getElementById("fechaHasta").value;
  if (desde && hasta) {
    const [dy0, dm0, dd0] = desde.split("-").map(Number);
    const [dy1, dm1, dd1] = hasta.split("-").map(Number);
    const d0 = new Date(dy0, dm0 - 1, dd0, 0, 0, 0, 0);
    const d1 = new Date(dy1, dm1 - 1, dd1, 23, 59, 59, 999);
    r = r.filter((x) => {
      const f = localDateFromTs(x.ts);
      return f >= d0 && f <= d1;
    });
  }
  return r.filter((x) => x.tipo === "dia");
}

// ─── Ponderación con espontáneos ──────────────────────────────────────────

function obtenerEspontaneosPorDia(registrosDiarios) {
  // Para cada registro diario, busca espontáneos del mismo día calendario
  const todos = obtenerRegistros().filter((r) => r.tipo === "espontaneo");
  return registrosDiarios.map((rd) => {
    const fechaDia = formatDate(localDateFromTs(rd.ts));
    return todos.filter((re) => formatDate(localDateFromTs(re.ts)) === fechaDia);
  });
}

function calcularScoreEspontaneo(esp) {
  // Score simplificado de un registro espontáneo (solo F2 y pares)
  const atr = esp.fExp || 0,
    con = esp.fCon || 0;
  const totEC = atr + con || 1;
  const f1 = (atr / totEC - con / totEC) * 100;
  const sentNeto = calcularSentimientoNeto(esp.pairs);
  return { f1, f2: sentNeto };
}

// ─── Cálculo de scores compuestos ─────────────────────────────────────────

// Promedio ponderado por intensidad — un solo sentimiento cae exactamente en su label
function calcularSentimientoNeto(pairs) {
  if (!pairs) return 0;
  let totalScore = 0,
    count = 0;
  for (const s of sentimientosDeRegistro(pairs)) {
    totalScore += scoreSentimiento(s.par, s.lado, s.intensidad);
    count++;
  }
  return count === 0 ? 0 : clamp(totalScore / count, -100, 100);
}

// Expansión F2 — línea pasa por sentimientos en orden de slot (1→2→3).
// Máximo 3 sentimientos por día. La línea se expande dentro del día.
// 0 sent → 1pt (score día) | 1 → 1pt | 2 → 2pts | 3 → 3pts
function expandirF2(fechas, registros, scoresF2) {
  const labels = [];
  const valores = [];

  // Cargar espontáneos agrupados por fecha
  const todosEsps = obtenerRegistros().filter(r => r.tipo === "espontaneo");
  const espsMap = new Map();
  for (const esp of todosEsps) {
    const f = formatDate(localDateFromTs(esp.ts));
    if (!espsMap.has(f)) espsMap.set(f, []);
    espsMap.get(f).push(esp);
  }

  const diasMap = new Map();
  for (let i = 0; i < registros.length; i++) {
    const fecha = formatDate(fechas[i]);
    if (!diasMap.has(fecha)) diasMap.set(fecha, { scores: [], registros: [] });
    diasMap.get(fecha).scores.push(scoresF2[i]);
    diasMap.get(fecha).registros.push(registros[i]);
  }

  for (const [fecha, { scores: dayScores, registros: dayRegs }] of diasMap) {
    const centro = dayScores.reduce((a, b) => a + b, 0) / dayScores.length;

    const sents = [];
    // Registros diarios
    for (const r of dayRegs) {
      for (let j = 0; j < (r.pairs || []).length; j++) {
        const p = r.pairs?.[j];
        const a = p?.a || 0;
        const b = p?.b || 0;
        const slotA = [1,2,3].includes(p?.slotA) ? p.slotA : ([1,2,3].includes(p?.slot) ? p.slot : null);
        const slotB = [1,2,3].includes(p?.slotB) ? p.slotB : ([1,2,3].includes(p?.slot) ? p.slot : null);
        const refA = p?.nombre && SENT_POR_NOMBRE[p.nombre[0]];
        const refB = p?.nombre && SENT_POR_NOMBRE[p.nombre[1]];
        if (a > 0) sents.push({ score: scoreSentimiento(refA ? refA.par : j, refA ? refA.lado : 0, a), slot: slotA });
        if (b > 0) sents.push({ score: scoreSentimiento(refB ? refB.par : j, refB ? refB.lado : 1, b), slot: slotB });
      }
    }
    // Espontáneos del día
    for (const esp of (espsMap.get(fecha) || [])) {
      for (let j = 0; j < (esp.pairs || []).length; j++) {
        const p = esp.pairs?.[j];
        const a = p?.a || 0;
        const b = p?.b || 0;
        const slotA = [1,2,3].includes(p?.slotA) ? p.slotA : null;
        const slotB = [1,2,3].includes(p?.slotB) ? p.slotB : null;
        const refA = p?.nombre && SENT_POR_NOMBRE[p.nombre[0]];
        const refB = p?.nombre && SENT_POR_NOMBRE[p.nombre[1]];
        if (a > 0) sents.push({ score: scoreSentimiento(refA ? refA.par : j, refA ? refA.lado : 0, a), slot: slotA });
        if (b > 0) sents.push({ score: scoreSentimiento(refB ? refB.par : j, refB ? refB.lado : 1, b), slot: slotB });
      }
    }


    if (sents.length === 0) {
      labels.push(fecha);
      valores.push(centro);
      continue;
    }

    // Ordenar por slot (1→2→3); sin slot al final
    sents.sort((a, b) => {
      if (a.slot && b.slot) return a.slot - b.slot;
      if (a.slot) return -1;
      if (b.slot) return 1;
      return 0;
    });

    const pts = sents.slice(0, 3);

    if (pts.length === 1) {
      labels.push(fecha);
      valores.push(clamp(pts[0].score, -100, 100));
    } else if (pts.length === 2) {
      labels.push(fecha + "\u200b");
      labels.push(fecha);
      valores.push(clamp(pts[0].score, -100, 100));
      valores.push(clamp(pts[1].score, -100, 100));
    } else {
      labels.push(fecha + "\u200b");
      labels.push(fecha);
      labels.push(fecha + "\u200b\u200b");
      valores.push(clamp(pts[0].score, -100, 100));
      valores.push(clamp(pts[1].score, -100, 100));
      valores.push(clamp(pts[2].score, -100, 100));
    }
  }

  return { labels, valores };
}

// Banda superior: solo lado atracción (a)
function calcularSentimientoNetoAlto(pairs) {
  if (!pairs) return 0;
  let totalScore = 0,
    totalWeight = 0;
  for (const s of sentimientosDeRegistro(pairs)) {
    if (s.lado !== 0) continue;
    totalScore += scoreSentimiento(s.par, 0, s.intensidad) * s.intensidad;
    totalWeight += s.intensidad;
  }
  return totalWeight === 0 ? 0 : clamp(totalScore / totalWeight, 0, 100);
}

// Banda inferior: solo lado aversión (b)
function calcularSentimientoNetoBajo(pairs) {
  if (!pairs) return 0;
  let totalScore = 0,
    totalWeight = 0;
  for (const s of sentimientosDeRegistro(pairs)) {
    if (s.lado !== 1) continue;
    totalScore += scoreSentimiento(s.par, 1, s.intensidad) * s.intensidad;
    totalWeight += s.intensidad;
  }
  return totalWeight === 0 ? 0 : clamp(totalScore / totalWeight, -100, 0);
}

function calcularScores(registros) {
  const n = registros.length;
  const series = Array(6)
    .fill(null)
    .map(() => Array(n).fill(0));
  const f2alto = Array(n).fill(0);
  const f2bajo = Array(n).fill(0);
  const c1alto = Array(n).fill(0); // % Objeto real → positivo
  const c1bajo = Array(n).fill(0); // % Sujeto real → negativo
  const espontaneosPorDia = obtenerEspontaneosPorDia(registros);

  // Variable 12: variabilidad del día (cantidad de espontáneos)
  const variabilidad = espontaneosPorDia.map((esp) => Math.min(esp.length, 5));

  for (let i = 0; i < n; i++) {
    const r = registros[i];
    const esps = espontaneosPorDia[i];
    const nEsp = esps.length;

    // ── C1: Sujeto ↔ Objeto — Objeto arriba (+), Sujeto abajo (−) ──
    const suj = pct(r.cSujeto),
      mun = pct(r.cMundo);
    const totSM = suj + mun || 1;
    // Cada variable marcada agrega 11 puntos al lado correspondiente, luego se normaliza
    const _mCreacion = r.mCreacion || (r.mNuevo ? 1 : 0);
    const _mCierre = r.mCierre || (r.mTerminado ? 1 : 0);
    const c1ObjCount =
      (r.cCriticaMundo    ? 1 : 0) +
      (r.cRencor          ? 1 : 0) +
      (r.cDestacaBelleza  ? 1 : 0) +
      (r.cIdeasMejoraMundo? 1 : 0) +
      (r.cContemplativo   ? 1 : 0) +
      (_mCreacion         ? 1 : 0) +
      (_mCierre           ? 1 : 0) +
      ((r.mSanacion || 0) ? 1 : 0) +
      ((r.mDano     || 0) ? 1 : 0) +
      ((r.mSurgir   || 0) ? 1 : 0) +
      ((r.mTerminar || 0) ? 1 : 0);
    const c1SujCount =
      (r.cErrores           ? 1 : 0) +
      (r.cIdeasInferioridad ? 1 : 0) +
      (r.cDestacaBueno      ? 1 : 0) +
      (r.cIdeasMejoraSelf   ? 1 : 0) +
      (r.cAciertos          ? 1 : 0) +
      ((r.mSaludPlus  || 0) ? 1 : 0) +
      ((r.mSaludMinus || 0) ? 1 : 0) +
      ((r.mGanancia   || 0) ? 1 : 0) +
      ((r.mPerdida    || 0) ? 1 : 0);
    const munAdj = mun + c1ObjCount * (mun * 0.11);
    const sujAdj = suj + c1SujCount * (suj * 0.11);
    const totAdj = munAdj + sujAdj || 1;
    series[0][i] = clamp((munAdj / totAdj - sujAdj / totAdj) * 100, -100, 100);
    // Banda C1: % declarado puro — siempre suma 100
    // Distancia línea↔centro banda = orientación indirecta revelada
    c1alto[i] = (mun / totSM) * 100;
    c1bajo[i] = -(suj / totSM) * 100; // e.g. 30% sujeto → -30

    // ── C2: Pensamientos ── igual que C1: ajustar pos/neg y renormalizar
    const pos = pct(r.cPos),
      neg = pct(r.cNeg);
    const totPN = pos + neg || 1;
    // Normales: 11%/22%/33% por nivel; Belleza/Rencor: 15%/25%/35%
    const pctNormal = [0, 0.11, 0.22, 0.33];
    const pctExtra  = [0, 0.15, 0.25, 0.35];
    const posAdj = pos +
      (pctNormal[nivel(r.cAciertos)] +
       pctNormal[nivel(r.cDestacaBueno)] +
       pctNormal[nivel(r.cIdeasMejoraSelf)] +
       pctNormal[nivel(r.cIdeasMejoraMundo)] +
       pctExtra[nivel(r.cDestacaBelleza)]) * pos;
    const negAdj = neg +
      (pctNormal[nivel(r.cErrores)] +
       pctNormal[nivel(r.cPreocupado)] +
       pctNormal[nivel(r.cIdeasInferioridad)] +
       pctNormal[nivel(r.cCriticaMundo)] +
       pctExtra[nivel(r.cRencor)]) * neg;
    const totAdjC2 = posAdj + negAdj || 1;
    const contemp = nivel(r.cContemplativo) / 3;
    const contempModif = contemp * 0.33; // 11%/22%/33% de freno
    let c2 = (posAdj / totAdjC2 - negAdj / totAdjC2) * 100 * (1 - contempModif);
    series[1][i] = clamp(c2, -100, 100);

    // ── F1: Expansión ↔ Concentración ──
    const exp = pct(r.fExp),
      con = pct(r.fCon);
    const totEC = exp + con || 1;
    const fuerzaN = to100(r.fFuerza);
    const impotN = to100(r.fImpotencia);
    const penalCon = con / totEC > 0.7 ? (con / totEC - 0.7) * 100 : 0;
    let f1score = (exp / totEC - con / totEC) * 100 + (fuerzaN - impotN - penalCon) * 0.5;

    // Ponderar con espontáneos del día (item 13)
    if (nEsp > 0) {
      const f1Esps = esps.map((e) => calcularScoreEspontaneo(e).f1);
      const f1EspMean = mean(f1Esps);
      const peso = Math.min(nEsp * 0.15, 0.4); // máx 40% de peso a espontáneos
      f1score = f1score * (1 - peso) + f1EspMean * peso;
    }
    series[2][i] = clamp(f1score, -100, 100);

    // ── F2: Curva emocional ──
    const atr = pct(r.fAtr),
      arm = pct(r.fArm),
      avr = pct(r.fAvr);
    const totAAA = atr + arm + avr || 1;
    const armoniaFactor = 1 - (arm / totAAA) * 0.6;
    // Línea principal = dirección afectiva; sentimientos = marcadores scatter
    let f2score = (atr / totAAA - avr / totAAA) * 100 * armoniaFactor;

    // Ponderar con sentimientos del día (pairs) — peso fijo 33%
    const sentNeto = calcularSentimientoNeto(r.pairs);
    const nPairs = (r.pairs || []).filter(p => (p.a || 0) + (p.b || 0) > 0).length;
    if (nPairs > 0) {
      f2score = f2score * 0.67 + sentNeto * 0.33;
    }

    // Ponderar con espontáneos
    if (nEsp > 0) {
      const f2Esps = esps.map((e) => calcularScoreEspontaneo(e).f2);
      const f2EspMean = mean(f2Esps);
      const peso = Math.min(nEsp * 0.15, 0.4);
      f2score = f2score * (1 - peso) + f2EspMean * peso;
    }
    series[3][i] = clamp(f2score, -100, 100);

    // ── F2 banda: dirección atracción/aversión del día ──
    // Armonía alta → banda más estrecha
    const bandaAlto = (atr / totAAA) * 100 * armoniaFactor;
    const bandaBajo = -(avr / totAAA) * 100 * armoniaFactor;
    f2alto[i] = clamp(bandaAlto, 0, 100);
    f2bajo[i] = clamp(bandaBajo, -100, 0);

    // ── M1: Actividad ↔ Descanso ──
    // Base: solo sueño, centrado en S=8 → score 0
    // Actividad pesa la mitad que el sueño (wa=0.5)
    // Descanso despierto pesa la mitad que actividad (wr=0.25) — no es lo mismo que dormir
    // +50/-50 representan 12h de actividad/sueño extra respectivamente
    // Relajado pondera las horas libres (24-S-A) como descanso implícito
    // Inercia achata el score hacia 0
    {
      // Horas: un día tiene 24, y `"abc" || 0` devuelve "abc", que es
      // verdadero y envenena todo lo que sigue.
      const hs  = horasValidas(r.sueno);
      const S   = hs === null ? 8 : hs; // sin contestar: neutro, no aporta señal
      const A   = horas(r.actividad);
      const R   = horas(r.descanso);
      const v   = nivel(r.mEsforzado);  // 0-3
      const rel = nivel(r.mRelajado);   // 0-3
      const ine = nivel(r.mInercia);    // 0-3
      const wa  = 0.5;   // actividad pesa la mitad que sueño
      const wr  = 0.25;  // descanso despierto pesa la mitad que actividad
      // DECIDIDO: queda así. Acá había dos comentarios que se contradecían:
      // este decía "12h = 50 puntos" y el de abajo "12h = 100 puntos". Lo que
      // el código hace es lo segundo: (raw/12)*100. No era un error de
      // implementación sino una pregunta sobre el modelo, y cambiarla movería
      // todos los gráficos históricos, los umbrales y la clasificación de
      // estados. M1 nunca satura (rango observado -67 a +71 en 232 días), así
      // que la elección no cambia ningún resultado. No tocar sin volver a
      // medir el rango primero.
      const div = 12;

      const L = Math.max(24 - S - A, 0); // horas libres (ni sueño ni actividad)

      // Base: sueño desvía del neutro (S=8→0, S<8→positivo, S>8→negativo)
      const base = (8 - S);

      // Actividad: techo en 4h para esfuerzo intenso (rendimientos decrecientes)
      const A_equiv = (Math.min(A, 4) * (1 + v / 3) + Math.max(A - 4, 0)) * wa;

      // Descanso: horas declaradas + relajado tiñe las horas libres
      const R_total = (R + L * (rel / 3) * 0.4) * wr;

      const raw = base + A_equiv - R_total;

      // Normalizar: div=12 → cada 12h de desvío = 100 puntos
      let m1 = (raw / div) * 100;
      m1 *= (1 - 0.25 * ine / 3); // inercia achata hacia 0
      series[4][i] = clamp(m1, -100, 100);
    }

    // ── M2: Ganancias ↔ Pérdidas ──
    // Sale de M2_PREGUNTAS, que es la lista de preguntas vigentes. Los días
    // que no tuvieron una pregunta cuentan 0 en ese término: el divisor es
    // siempre el mismo, así que un mismo acontecimiento da el mismo número
    // sea de abril o de hoy.
    // Suma máx de pesos por lado: 1.0+0.8+0.8+0.3+0.3 = 3.2 en los dos.
    // Los cuatro pares pesan ahora lo mismo de los dos lados (1.0, 0.8, 0.8,
    // 0.3, 0.3), así que ambos extremos suman 3.2 y la escala llega a +100 y
    // a -100 sin recortar nada. Antes cerrar y ver morir pesaban 0.2 contra
    // los 0.3 de crear y ver nacer: el máximo positivo daba 106.67 y se
    // cortaba en 100.
    let m2num = 0;
    for (const q of M2_PREGUNTAS) m2num += to100(valorPregunta(r, q)) * q.peso * q.signo;
    series[5][i] = clamp(m2num / M2_DIVISOR, -100, 100);
  }

  // Adjuntar series auxiliares
  series._variabilidad = variabilidad;
  series._f2alto = f2alto;
  series._f2bajo = f2bajo;
  series._c1alto = c1alto;
  series._c1bajo = c1bajo;

  // C2 banda: % positivo y % negativo reales
  const c2alto = registros.map(r => {
    const pos = pct(r.cPos), neg = pct(r.cNeg);
    const tot = pos + neg || 1;
    return (pos / tot) * 100;
  });
  const c2bajo = registros.map(r => {
    const pos = pct(r.cPos), neg = pct(r.cNeg);
    const tot = pos + neg || 1;
    return -((neg / tot) * 100);
  });
  series._c2alto = c2alto;
  series._c2bajo = c2bajo;

  // F1 banda: % expansión y % concentración reales
  const f1alto = registros.map(r => {
    const exp = pct(r.fExp), con = pct(r.fCon);
    const tot = exp + con || 1;
    return (exp / tot) * 100;
  });
  const f1bajo = registros.map(r => {
    const exp = pct(r.fExp), con = pct(r.fCon);
    const tot = exp + con || 1;
    return -((con / tot) * 100);
  });
  series._f1alto = f1alto;
  series._f1bajo = f1bajo;
  return series;
}

// ─── Pipeline ACF → Fourier → Sinusoidal ─────────────────────────────────

// Pone la serie sobre un calendario corrido, con null en los días sin
// registro. Antes los registros se usaban como si fueran consecutivos: quien
// anota día por medio tenía "un ciclo de 7 registros" leído como 7 días,
// cuando en el calendario son 14. El null es explícito a propósito — el cero
// significa otra cosa dentro del modelo y no se puede usar para tapar huecos.
function serieCalendario(serie, fechas) {
  if (!fechas || fechas.length !== serie.length || !serie.length) return serie;
  const dia = 86400000;
  const d0 = new Date(fechas[0]).setHours(0, 0, 0, 0);
  const dN = new Date(fechas[fechas.length - 1]).setHours(0, 0, 0, 0);
  const largo = Math.round((dN - d0) / dia) + 1;
  const out = Array(largo).fill(null);
  for (let i = 0; i < serie.length; i++) {
    const k = Math.round((new Date(fechas[i]).setHours(0, 0, 0, 0) - d0) / dia);
    if (k >= 0 && k < largo) out[k] = serie[i];
  }
  // Siempre se devuelve el calendario armado, aunque no haya quedado ninguna
  // casilla vacía: si dos registros caen el mismo día, la lista original
  // tiene un elemento de más y las posiciones dejan de ser días. Comparar
  // longitudes, o mirar si hay huecos, no alcanzaba para notarlo.
  return out;
}

// Cuando no se pudo validar ningún modelo hay que decirlo, no fingir que
// alguno ganó.
function textoSinValidar() {
  try {
    return T[idioma].sinValidar;
  } catch {
    return "datos insuficientes para validar";
  }
}

// Días transcurridos desde el primer registro, uno por observación. Sin
// fechas, cae a las posiciones, que es lo correcto cuando no hay huecos.
function diasDesdeInicio(fechas, n) {
  if (!fechas || fechas.length !== n) return null;
  const dia = 86400000;
  const d0 = new Date(fechas[0]).setHours(0, 0, 0, 0);
  return fechas.map((f) => Math.round((new Date(f).setHours(0, 0, 0, 0) - d0) / dia));
}

// Rellena huecos por interpolación lineal, solo para el análisis espectral.
// Devuelve null si faltan demasiados días como para que el espectro signifique
// algo.
function paraEspectro(cal, maxHuecos = 1 / 3) {
  const faltan = cal.filter((v) => v === null || v === undefined).length;
  if (!faltan) return cal;
  if (faltan / cal.length > maxHuecos) return null;
  const out = cal.slice();
  let i = 0;
  while (i < out.length) {
    if (out[i] !== null && out[i] !== undefined) { i++; continue; }
    let j = i;
    while (j < out.length && (out[j] === null || out[j] === undefined)) j++;
    const antes = i > 0 ? out[i - 1] : null;
    const despues = j < out.length ? out[j] : null;
    for (let k = i; k < j; k++) {
      if (antes === null && despues === null) out[k] = 0;
      else if (antes === null) out[k] = despues;
      else if (despues === null) out[k] = antes;
      else out[k] = antes + ((despues - antes) * (k - i + 1)) / (j - i + 1);
    }
    i = j;
  }
  return out;
}

// ACF que tolera huecos: cada lag se calcula solo con los pares donde hay dato
// en las dos puntas, y se centra con la media de los presentes. Si a un lag le
// quedan menos de 10 pares, no se afirma nada para ese lag.
// UN SOLO estimador, con o sin huecos. Antes había dos: la autocorrelación
// clásica (covarianza dividida por n y por la varianza total) cuando la serie
// estaba completa, y Pearson por pares cuando faltaba aunque fuera un día.
// No son equivalentes, y la diferencia saltaba a la vista: en una onda
// perfecta de 14 días, quitar UNA observación movía el lag 42 de 0.767 a
// 1.000 — no porque cambiara la serie, sino porque cambiaba la fórmula.
// Queda Pearson sobre los pares válidos de cada lag, que es el mismo cálculo
// en los dos casos y está acotado en [-1, 1].
function calcularACF(serie, maxLag) {
  const n = serie.length;
  const pres = serie.filter((v) => v !== null && v !== undefined);
  if (pres.length < 10) return Array(maxLag).fill(0);
  // Correlación de Pearson sobre los pares válidos de CADA lag, con su propia
  // media y su propia varianza en cada punta. Antes la covarianza se contaba
  // sobre los pares pero se dividía por la varianza de TODAS las
  // observaciones: dos normalizaciones distintas, y el resultado se escapaba
  // de 1 (medido: 64 de 100 series con 40% de huecos, máximo 1.188). Así,
  // por Cauchy-Schwarz, queda acotado en [-1, 1] por construcción.
  const acf = [];
  const pares = [];
  for (let lag = 1; lag <= maxLag; lag++) {
    const xs = [], ys = [];
    for (let t = 0; t < n - lag; t++) {
      const a = serie[t], b = serie[t + lag];
      if (a === null || a === undefined || b === null || b === undefined) continue;
      xs.push(a);
      ys.push(b);
    }
    pares.push(xs.length);
    if (xs.length < 10) { acf.push(0); continue; }
    const mx = mean(xs), my = mean(ys);
    let num = 0, sx = 0, sy = 0;
    for (let i = 0; i < xs.length; i++) {
      const dx = xs[i] - mx, dy = ys[i] - my;
      num += dx * dy;
      sx += dx * dx;
      sy += dy * dy;
    }
    acf.push(sx > 0 && sy > 0 ? num / Math.sqrt(sx * sy) : 0);
  }
  // Cuántos pares sostienen cada lag: con huecos no son n, y la banda de
  // significación tiene que mirarlos.
  acf.pares = pares;
  return acf;
}

// Cuantil normal bilateral: el z tal que P(|Z| > z) = p. Aproximación de
// Acklam, error < 1e-9 — suficiente y sin dependencias.
function zBilateral(p) {
  const q = 1 - p / 2;
  const a = [-39.69683028665376, 220.9460984245205, -275.9285104469687,
             138.3577518672690, -30.66479806614716, 2.506628277459239];
  const b = [-54.47609879822406, 161.5858368580409, -155.6989798598866,
             66.80131188771972, -13.28068155288572];
  const c = [-0.007784894002430293, -0.3223964580411365, -2.400758277161838,
             -2.549732539343734, 4.374664141464968, 2.938163982698783];
  const d = [0.007784695709041462, 0.3224671290700398, 2.445134137142996,
             3.754408661907416];
  const plow = 0.02425;
  let x;
  if (q < plow) {
    const u = Math.sqrt(-2 * Math.log(q));
    x = (((((c[0] * u + c[1]) * u + c[2]) * u + c[3]) * u + c[4]) * u + c[5]) /
        ((((d[0] * u + d[1]) * u + d[2]) * u + d[3]) * u + 1);
  } else if (q <= 1 - plow) {
    const u = q - 0.5, r = u * u;
    x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * u /
        (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1);
  } else {
    const u = Math.sqrt(-2 * Math.log(1 - q));
    x = -(((((c[0] * u + c[1]) * u + c[2]) * u + c[3]) * u + c[4]) * u + c[5]) /
         ((((d[0] * u + d[1]) * u + d[2]) * u + d[3]) * u + 1);
  }
  return Math.abs(x);
}

// Un lag con correlación alta no es un ciclo. Hacen falta dos cosas más:
//
//  1. Que sea un PICO de la ACF, no la cola de una tendencia. Una serie que
//     sube todo el tiempo tiene correlación altísima a 5, 6 y 7 días sin
//     repetir nada; la batería sintética reportaba "ciclo de 5d" para una
//     recta y para un cambio de régimen.
//  2. Si la correlación es NEGATIVA, el lag no es el período: es medio
//     período. Una onda de 14 días se anticorrela a 7 (r=-0.91) y el motor
//     devolvía 7. El período real es el doble, y solo vale si a 2·lag hay
//     correlación positiva que lo confirme.
//
// `corr` se conserva con su signo — una anticorrelación es información — pero
// `periodo` ya viene interpretado, y es null cuando no se puede afirmar.
function lagsSignificativos(acf, n) {
  // La banda clásica 2/√n es para UN lag mirado de antemano. Acá se miran
  // hasta 45, así que por azar siempre hay dos o tres que la superan: el ruido
  // puro devolvía "ciclo de 16 días". Se corrige por la cantidad de lags
  // probados (Bonferroni sobre la normal), que sube la banda de 0.15 a 0.24
  // con 180 días y deja el ruido afuera.
  const m = Math.max(1, acf.length);
  const z = zBilateral(0.05 / m);
  // La banda de CADA lag depende de cuántos pares lo sostienen: con huecos no
  // son los mismos en todos. Un solo umbral general trataba igual a un lag
  // apoyado en 150 pares y a uno apoyado en 12.
  const umbralDe = (i) => {
    const nLag = acf.pares ? acf.pares[i] : n;
    return nLag >= 10 ? z / Math.sqrt(nLag) : Infinity;
  };

  // Tercera condición: para que haya ciclo, la ACF tiene que BAJAR a negativo
  // antes del pico — ese es el valle de la oscilación. Una tendencia o un
  // cambio de régimen dan correlaciones altísimas pero que solo decaen, sin
  // cruzar nunca el cero: medido sobre la batería, un escalón no baja de 0.60
  // y una recta de 0.65, mientras que un ritmo semanal llega a -0.33 y una
  // onda de 14 días a -0.91. Cada punto se compara con SU banda.
  const oscila = (lag) => {
    for (let k = 0; k < lag && k < acf.length; k++) {
      if (acf[k] < -umbralDe(k)) return true;
    }
    return false;
  };

  const esPico = (i) =>
    Math.abs(acf[i]) >= Math.abs(acf[i - 1] ?? -Infinity) &&
    Math.abs(acf[i]) >= Math.abs(acf[i + 1] ?? -Infinity);

  const candidatos = acf
    .map((v, i) => {
      const lag = i + 1;
      // Con huecos, cada lag se apoya en una cantidad distinta de pares.
      const nLag = acf.pares ? acf.pares[i] : n;
      const umbralLag = umbralDe(i);
      let periodo = null;
      if (v > 0) {
        periodo = lag;
      } else {
        // Confirmación a 2·lag: tiene que haber repetición positiva real, y
        // se mide con la banda de ESE lag, no con la general.
        const j = 2 * lag - 1;
        if (j < acf.length && acf[j] > umbralDe(j)) periodo = 2 * lag;
      }
      return { lag, corr: v, periodo, pico: esPico(i), nPares: nLag, umbralLag };
    })
    .filter((x) => Math.abs(x.corr) > x.umbralLag && x.pico && x.periodo !== null && oscila(x.lag));

  return sinArmonicos(candidatos);
}

// Una onda de 14 días también se repite a los 28 y a los 42, y con huecos un
// armónico puede salir más fuerte que el fundamental: ordenando por magnitud,
// el motor devolvía 42 para un ciclo de 14. El fundamental es el período más
// corto que explica a los demás, así que un candidato que sea múltiplo entero
// de otro más corto y ya aceptado se descarta. No se asume que el más corto
// siempre gana: para descartar a 28 tiene que existir el 14 con evidencia
// propia.
function sinArmonicos(cands) {
  const porPeriodo = new Map();
  for (const c of cands) {
    const prev = porPeriodo.get(c.periodo);
    if (!prev || Math.abs(c.corr) > Math.abs(prev.corr)) porPeriodo.set(c.periodo, c);
  }
  const unicos = [...porPeriodo.values()].sort((a, b) => a.periodo - b.periodo);
  const base = [];
  for (const c of unicos) {
    const esArmonico = base.some((f) => {
      const k = c.periodo / f.periodo;
      // Múltiplo entero (2x, 3x, 4x...) con una tolerancia de un día, que es
      // el error que meten los huecos.
      const kr = Math.round(k);
      return kr >= 2 && Math.abs(c.periodo - kr * f.periodo) <= 1;
    });
    if (!esArmonico) base.push(c);
  }
  return base.sort((a, b) => Math.abs(b.corr) - Math.abs(a.corr));
}

function dft(serie) {
  const n = serie.length;
  const mu = mean(serie);
  const centrada = serie.map((x) => x - mu);
  const resultado = [];
  for (let k = 1; k <= Math.floor(n / 2); k++) {
    let re = 0,
      im = 0;
    for (let t = 0; t < n; t++) {
      const angle = (2 * Math.PI * k * t) / n;
      re += centrada[t] * Math.cos(angle);
      im -= centrada[t] * Math.sin(angle);
    }
    re /= n;
    im /= n;
    const amplitud = 2 * Math.sqrt(re * re + im * im);
    const fase = Math.atan2(im, re);
    resultado.push({ k, periodo: n / k, amplitud, fase, re, im });
  }
  return resultado.sort((a, b) => b.amplitud - a.amplitud);
}

function frecuenciasDominantes(fourier, n, maxFreqs = 3) {
  const ampMax = fourier[0]?.amplitud || 1;
  return fourier
    .filter((f) => f.periodo >= 5 && f.periodo <= 90)
    .filter((f) => f.amplitud / ampMax > 0.15)
    .slice(0, maxFreqs);
}

// Corrige período de Fourier hacia el lag ACF más cercano
// Elimina drift de fase por n/k no ser entero exacto
function snapPeriodo(p, lags) {
  for (const L of lags) {
    const P = L.periodo ?? L.lag;
    if (Math.abs(p - P) <= 0.5) return P;
    if (Math.abs(p - 2 * P) <= 0.7) return 2 * P;
    if (Math.abs(p - 4 * P) <= 1.2) return 4 * P;
  }
  return Math.round(p);
}

// Ajuste armónico multiharmónico por mínimos cuadrados (LS + Ridge)
// Modelo: y(t) = c + Σ_j [ a_j*sin(2πt/P_j) + b_j*cos(2πt/P_j) ]
// `tiempos` son los días transcurridos desde el primer registro. Sin eso, el
// ajuste usaba la POSICIÓN del registro como tiempo: el motor descubría un
// período medido en días del calendario y después ajustaba la sinusoide
// contando registros. Con 31 días faltantes de 180, el error de predicción se
// multiplicaba por ocho aunque el período detectado fuera correcto.
// Trabajando con el tiempo real no hace falta inventar valores: se ajusta
// sobre las observaciones que existen, cada una en su día.
function ajusteArmonico(serie, periodos, lambda = 0.01, tiempos) {
  const n = serie.length;
  const T = tiempos && tiempos.length === n ? tiempos : serie.map((_, i) => i);
  const m = periodos.length;
  const ncols = 1 + 2 * m;
  const X = [];
  for (let t = 0; t < n; t++) {
    const row = [1];
    for (const P of periodos) {
      row.push(Math.sin((2 * Math.PI * T[t]) / P));
      row.push(Math.cos((2 * Math.PI * T[t]) / P));
    }
    X.push(row);
  }
  const y = serie;
  const XtX = Array(ncols)
    .fill(null)
    .map(() => Array(ncols).fill(0));
  for (let i = 0; i < ncols; i++)
    for (let j = 0; j < ncols; j++)
      for (let t = 0; t < n; t++) XtX[i][j] += X[t][i] * X[t][j];
  for (let i = 1; i < ncols; i++) XtX[i][i] += lambda * n;
  const Xty = Array(ncols).fill(0);
  for (let i = 0; i < ncols; i++) for (let t = 0; t < n; t++) Xty[i] += X[t][i] * y[t];
  const beta = resolverSistema(XtX, Xty);
  return { beta, periodos, n };
}

function resolverSistema(A, b) {
  const n = b.length;
  const M = A.map((row, i) => [...row, b[i]]);
  for (let col = 0; col < n; col++) {
    let maxRow = col;
    for (let r = col + 1; r < n; r++)
      if (Math.abs(M[r][col]) > Math.abs(M[maxRow][col])) maxRow = r;
    [M[col], M[maxRow]] = [M[maxRow], M[col]];
    const pivot = M[col][col];
    if (Math.abs(pivot) < 1e-12) continue;
    for (let r = 0; r < n; r++) {
      if (r === col) continue;
      const factor = M[r][col] / pivot;
      for (let c = col; c <= n; c++) M[r][c] -= factor * M[col][c];
    }
  }
  return M.map((row, i) => row[n] / (row[i] || 1e-12));
}

function evaluarArmonico(t, modelo) {
  const { beta, periodos } = modelo;
  let y = beta[0];
  for (let j = 0; j < periodos.length; j++) {
    y += beta[1 + j * 2] * Math.sin((2 * Math.PI * t) / periodos[j]);
    y += beta[1 + j * 2 + 1] * Math.cos((2 * Math.PI * t) / periodos[j]);
  }
  return y;
}

// Predicción multiharmónica LS con anclaje y decay condicionado por confianza
function predecirSinusoidal(serie, frecuencias, horizonte, confianza = 0.5, tiempos) {
  const n = serie.length;
  const T = tiempos && tiempos.length === n ? tiempos : serie.map((_, i) => i);
  const tUlt = T[n - 1];
  const periodos = frecuencias.slice(0, 2).map((f) => f.periodo);
  const modelo = ajusteArmonico(serie, periodos, 0.01, T);
  const valorModeloUltimo = evaluarArmonico(tUlt, modelo);
  const offsetAnclaje = serie[n - 1] - valorModeloUltimo;
  const intercepto = modelo.beta[0];
  const conf = clamp(confianza, 0, 1);
  // Amortiguación solo cuando confianza es baja
  const kill = Math.max(0, 0.6 - conf) / 0.6;
  const predicciones = [];
  for (let h = 1; h <= horizonte; h++) {
    const t = tUlt + h;
    const valorBase = evaluarArmonico(t, modelo);
    const decay = Math.exp(-h / (20 + 60 * (1 - kill)));
    const oscilacion = valorBase - intercepto;
    const valorPred = intercepto + oscilacion * (1 - 0.8 * kill * (1 - decay));
    const offsetDecay = offsetAnclaje * Math.exp(-h / 14);
    predicciones.push(clamp(valorPred + offsetDecay, -100, 100));
  }
  return predicciones;
}

function predecirACF(serie, lagsSign, horizonte, tiempos) {
  if (!lagsSign.length) return Array(horizonte).fill(mean(serie));
  const confianza = clamp(Math.abs(lagsSign[0].corr) * 0.7, 0, 1);
  // El PERÍODO, no el lag. Con una anticorrelación a 7 días el ciclo es de
  // 14: repetir cada 7 predice el signo invertido. pipelineM1 ya usaba
  // `periodo`; esta función se había quedado atrás.
  return predecirNaive(
    serie, lagsSign[0].periodo || lagsSign[0].lag, horizonte, confianza, tiempos);
}

// ─── Predictor M2: retorno exponencial con mu mezclado + MAD ─────────────

// ─── M2: Predictor probabilístico con matriz de transición ───────────────
//
// 1. Clasifica cada día histórico en: gain / loss / neutro
// 2. Calcula matriz de transición P(estado_t+1 | estado_t)
// 3. Modula con score de riesgo Rt del estado interno (C2, F2, M1)
// 4. Proyecta al futuro con decaimiento de Rt hacia tasa base
// Resultado: P(ganancia) - P(pérdida) en -100..+100

function sigmoide(x) {
  return 1 / (1 + Math.exp(-x));
}

function predecirM2(serieM2, horizonte, scores, idxUltimo) {
  const n = serieM2.length;
  if (n < 10) return Array(horizonte).fill(0);

  // Umbral: percentil 75 de |M2|
  const absVals = serieM2.map(Math.abs).sort((a, b) => a - b);
  const T = absVals[Math.floor(absVals.length * 0.75)] || 20;

  // Clasificar estados: 1=gain, -1=loss, 0=neutro
  const estados = serieM2.map((v) => (v > T ? 1 : v < -T ? -1 : 0));

  // Matriz de transición 3×3: [gain, neutro, loss]
  // trans[from][to] = count
  const idx = (s) => (s === 1 ? 0 : s === 0 ? 1 : 2);
  const trans = [
    [0, 0, 0],
    [0, 0, 0],
    [0, 0, 0],
  ];
  for (let i = 0; i < n - 1; i++) {
    trans[idx(estados[i])][idx(estados[i + 1])]++;
  }

  // Normalizar filas → probabilidades condicionales
  const prob = trans.map((row) => {
    const total = row.reduce((a, b) => a + b, 0) || 1;
    return row.map((v) => v / total);
  });

  // Tasas base históricas (para convergencia a largo plazo)
  const pGainBase = estados.filter((s) => s === 1).length / n;
  const pLossBase = estados.filter((s) => s === -1).length / n;

  // Score de riesgo del estado interno actual
  const c2 = (scores[1] || [])[idxUltimo] || 0;
  const f2 = (scores[3] || [])[idxUltimo] || 0;
  const m1 = (scores[4] || [])[idxUltimo] || 0;
  const Rt_now = 0.8 * -c2 + 0.6 * -f2 + 0.5 * -m1;

  // Estado actual de M2
  const estadoActual = idx(estados[n - 1]);

  // Proyección
  const tau = 14;
  const alpha = 0.02;
  const predicciones = [];

  for (let h = 1; h <= horizonte; h++) {
    // Distribución según matriz de transición desde estado actual
    // Para h>1, usar distribución estacionaria aproximada
    let pG, pL;
    if (h === 1) {
      pG = prob[estadoActual][0];
      pL = prob[estadoActual][2];
    } else {
      // Mezclar entre matriz de transición y tasa base según horizonte
      const w = Math.exp(-h / tau);
      pG = w * prob[estadoActual][0] + (1 - w) * pGainBase;
      pL = w * prob[estadoActual][2] + (1 - w) * pLossBase;
    }

    // Modulación por Rt (estado interno): Rt decae con el horizonte
    const Rt_h = Rt_now * Math.exp(-h / tau);
    const modGain = sigmoide(-alpha * Rt_h); // Rt negativo → más prob ganancia
    const modLoss = sigmoide(alpha * Rt_h); // Rt positivo → más prob pérdida

    const pGainFinal = clamp(pG * modGain * 2, 0, 1);
    const pLossFinal = clamp(pL * modLoss * 2, 0, 1);

    // Score neto en -100..+100
    predicciones.push(clamp((pGainFinal - pLossFinal) * 100, -100, 100));
  }
  return predicciones;
}

// MAD de Δ → estimación robusta de sigma para banda M2
function stdM2(serie) {
  const n = serie.length;
  if (n < 2) return 10;
  const deltas = [];
  for (let i = 1; i < n; i++) deltas.push(Math.abs(serie[i] - serie[i - 1]));
  return mean(deltas) * 1.4826;
}

// Pipeline M1: preferir naive estacional (señal débil)
// Predictor naive estacional: repite el valor del mismo lag en el pasado
// Predictor naive estacional con blend dependiente de confianza.
// Confianza alta → sigue más el patrón estacional.
// Confianza baja → blend más fuerte hacia la media personal.
// `tiempos` son los días transcurridos desde el primer registro. "Hace un
// período" tiene que significar hace tantos DÍAS, no hace tantos registros:
// con huecos, retroceder 7 posiciones puede llevar a diez días atrás y el
// predictor estacional se desfasa.
function predecirNaive(serie, lagDom, horizonte, confianza = 0.5, tiempos) {
  const mu = mean(serie.slice(-Math.min(30, serie.length)));
  const ultimo = serie[serie.length - 1];
  const T = tiempos && tiempos.length === serie.length ? tiempos : null;
  const tUlt = T ? T[T.length - 1] : serie.length - 1;
  // El registro de EXACTAMENTE ese día. Antes aceptaba el vecino a un día,
  // que para un ciclo semanal puede ser la diferencia entre un martes y un
  // domingo. Si ese día no se anotó se usa la media reciente, que es decir
  // "no sé" en vez de inventar un valor parecido.
  const valorEnDia = (dia) => {
    if (!T) return null;
    for (let i = T.length - 1; i >= 0; i--) {
      if (T[i] === dia) return serie[i];
      if (T[i] < dia) break;
    }
    return null;
  };
  const predicciones = [];
  for (let h = 1; h <= horizonte; h++) {
    let base;
    if (T) {
      const v = valorEnDia(tUlt + h - lagDom * Math.ceil(h / lagDom));
      base = v === null ? mu : v;
    } else {
      const idx = serie.length - lagDom + ((h - 1) % lagDom);
      base = idx >= 0 && idx < serie.length ? serie[idx] : mu;
    }
    const pesoEstacional = Math.min(h / lagDom, 1) * clamp(confianza, 0.1, 1.0);
    const valorEstacional =
      ultimo * (1 - Math.min(h / lagDom, 1)) + base * Math.min(h / lagDom, 1);
    predicciones.push(
      clamp(valorEstacional * pesoEstacional + mu * (1 - pesoEstacional), -100, 100),
    );
  }
  return predicciones;
}

function pipelineM1(serie, horizonte, fechas) {
  const n = serie.length;
  if (n < MIN_DIAS_PREDICCION) {
    return {
      predicciones: [],
      confianza: 0,
      metodo: "insuficiente",
      detalle: `Mínimo ${MIN_DIAS_PREDICCION} días (tenés ${n})`,
    };
  }
  const cal = serieCalendario(serie, fechas);
  const maxLag = Math.min(Math.floor(cal.length / 2), 45);
  const acf = calcularACF(cal, maxLag);
  // Ignorar lags < 5 — ciclos menores a 5 días no son realistas para actividad/descanso
  const lags = lagsSignificativos(acf, n).filter((x) => x.periodo >= 5);
  if (lags.length) {
    const lagDom = lags[0].periodo;
    const confianza = clamp(Math.abs(lags[0].corr) * 0.7, 0, 1);
    const predicciones = predecirNaive(
      serie, lagDom, horizonte, confianza, diasDesdeInicio(fechas, serie.length));
    return {
      predicciones,
      confianza,
      metodo: "naive estacional",
      detalle: `M1 naive · período: ${lagDom}d (lag ${lags[0].lag}d, r=${lags[0].corr.toFixed(2)})`,
      periodo: lagDom,
      lags,
    };
  }
  const mu = mean(serie.slice(-Math.min(14, n)));
  const ultimo = serie[n - 1];
  return {
    predicciones: Array(horizonte)
      .fill(null)
      .map((_, h) =>
        clamp(ultimo * (1 - Math.min(h / 14, 1)) + mu * Math.min(h / 14, 1), -100, 100),
      ),
    confianza: 0.1,
    metodo: "media",
    detalle: "M1: sin patrón ≥5d",
    periodo: null,
  };
}

// ─── Pipeline DOW: patrón semanal (día de la semana) ──────────────────────
//
// Muchas personas tienen ritmo dominado por el calendario laboral (lun-vie vs
// fin de semana). Ese patrón es una "onda cuadrada" semanal que Fourier
// sinusoidal no captura bien. Este pipeline:
// 1. Detecta si existe estructura semanal real (ACF lag-7 > umbral)
// 2. Si existe: predice con media exponencial POR día de semana + corrección
//    de nivel reciente. Backtest sobre datos reales: reduce MAE de ~30 a ~13.
// 3. Si no existe (vida menos estructurada): retorna null y el llamador
//    cae al pipeline Fourier/ACF genérico.

// Ventaja mínima que necesita el modelo plano (media suavizada) para ganarle a
// uno con estructura. Evita que un empate técnico devuelva una línea sin forma.
const MARGEN_ESTRUCTURA = 0.05;

const DOW_UMBRAL_ACF7 = 0.22;  // correlación mínima en lag 7 para considerar el modelo
                                // (bajo a propósito: la validación interna lo veta si no rinde)
// Peso de recencia en la media exponencial por día de semana.
// Adaptativo: con pocas semanas registradas conviene apoyarse en lo reciente
// (alpha alto); con historia larga, promediar más semanas predice mejor y evita
// que la predicción sea un eco de la última semana.
// Backtest con 147 días: alpha 0.2 → MAE 10.14 · alpha 0.5 → MAE 10.57.
function dowAlpha(n) {
  const semanas = n / 7;
  return clamp(4 / Math.max(1, semanas), 0.2, 0.5);
}
const DOW_W_NIVEL = 0.5;        // cuánto de la desviación reciente se corrige
const DOW_TAU_NIVEL = 7;        // decaimiento (días) de la corrección de nivel

function pipelineDOW(serie, horizonte, fechas, fechasFut) {
  const n = serie.length;
  if (n < MIN_DIAS_PREDICCION || !fechas || fechas.length !== n) return null;

  // ¿Hay estructura semanal? ACF en lag 7 — sobre el CALENDARIO. El modelo ya
  // usaba las fechas para promediar por día de la semana, pero el criterio
  // que decidía si podía usarse miraba 7 registros en vez de 7 días: quien no
  // anota todos los días quedaba afuera de un modelo que le serviría.
  const calDOW = serieCalendario(serie, fechas);
  const acf = calcularACF(calDOW, Math.min(14, Math.floor(calDOW.length / 2)));
  const acf7 = acf[6] || 0; // lag 7 (índice 6)
  if (acf7 < DOW_UMBRAL_ACF7) return null;

  const dowSerie = fechas.map((f) => f.getDay());
  const dowFut = fechasFut.map((f) => f.getDay());

  // Media exponencial por día de semana (los recientes pesan más)
  const alpha = dowAlpha(n);
  const emaDow = Array(7).fill(null);
  for (let i = 0; i < n; i++) {
    const d = dowSerie[i];
    emaDow[d] = emaDow[d] === null
      ? serie[i]
      : emaDow[d] * (1 - alpha) + serie[i] * alpha;
  }
  const muGlobal = mean(serie);

  // Corrección de nivel: ¿la última semana está corrida vs la norma?
  // En días de calendario. Antes eran los últimos 7 y 42 REGISTROS: para
  // quien anota tres veces por semana, "la última semana" abarcaba más de
  // dos semanas y "la norma" casi cuatro meses, así que la corrección
  // comparaba dos tramos que no eran los que dice comparar.
  const ultDias = (k) => {
    const vals = calDOW.slice(-k).filter(Number.isFinite);
    return vals.length ? mean(vals) : null;
  };
  const mu42 = ultDias(42) ?? mean(serie.slice(-Math.min(42, n)));
  const mu7c = ultDias(7);
  // Con menos de 3 días anotados en la última semana, la media de "esta
  // semana" es un solo día disfrazado de tendencia: no se corrige el nivel.
  const diasUlt7 = calDOW.slice(-7).filter(Number.isFinite).length;
  const nivel = mu7c !== null && diasUlt7 >= 3 ? mu7c - mu42 : 0;

  const predicciones = [];
  for (let h = 1; h <= horizonte; h++) {
    const d = dowFut[h - 1];
    const base = emaDow[d] !== null ? emaDow[d] : muGlobal;
    const corr = nivel * Math.exp(-h / DOW_TAU_NIVEL) * DOW_W_NIVEL;
    predicciones.push(clamp(base + corr, -100, 100));
  }

  const confianza = clamp(acf7 * 1.2, 0, 1);
  return {
    predicciones,
    confianza,
    metodo: "patrón semanal",
    detalle: `Ritmo semanal detectado (r₇=${acf7.toFixed(2)}) · media por día de semana`,
    periodo: 7,
  };
}

// ─── Pipeline EMA: media suavizada (series sin ciclo claro) ────────────────
// Para variables sin patrón cíclico ni semanal, extrapolar sinusoides genera
// oscilaciones ficticias. Una media exponencial que converge a la media de
// 42 días es más honesta y en backtest rinde mejor.
function pipelineEMA(serie, horizonte, fechas = null) {
  const alpha = 0.3;
  // El suavizado pesa por DÍAS transcurridos, no por anotaciones. Antes cada
  // registro movía la media lo mismo, así que dos registros separados por
  // tres semanas pesaban igual que dos de días seguidos, y la "media
  // reciente" de alguien que anota salteado se quedaba atrás del nivel real.
  // Con un hueco de g días el peso es 1-(1-alpha)^g, que con g=1 da
  // exactamente el alpha de siempre.
  const diasE = fechas && fechas.length === serie.length
    ? diasDesdeInicio(fechas, serie.length)
    : null;
  let ema = serie[0];
  for (let i = 1; i < serie.length; i++) {
    const g = diasE ? Math.max(1, diasE[i] - diasE[i - 1]) : 1;
    const w = 1 - Math.pow(1 - alpha, g);
    ema = ema * (1 - w) + serie[i] * w;
  }
  // "La media de los últimos 42 días" eran los últimos 42 REGISTROS. Para
  // alguien que anota tres veces por semana, eso son más de tres meses, y la
  // predicción tiraba hacia un nivel viejo. Se toman los días anotados dentro
  // de los últimos 42 días de calendario.
  const cal = serieCalendario(serie, fechas);
  const ult42 = cal.slice(-42).filter(Number.isFinite);
  // Con menos de 5 días anotados en las últimas 6 semanas no hay nivel
  // reciente que calcular y se usa el de largo plazo. Eso no es un error,
  // pero el texto tiene que decir cuál se usó: antes decía "media 42d" en
  // los dos casos.
  const hayReciente = ult42.length >= 5;
  const mu42 = hayReciente
    ? mean(ult42)
    : mean(serie.slice(-Math.min(42, serie.length)));
  const predicciones = [];
  for (let h = 1; h <= horizonte; h++) {
    const w = Math.exp(-h / 10);
    predicciones.push(clamp(ema * w + mu42 * (1 - w), -100, 100));
  }
  return {
    predicciones,
    confianza: 0.3,
    metodo: "media suavizada",
    detalle: hayReciente
      ? `EMA reciente → media de los ${ult42.length} días anotados en las últimas 6 semanas`
      : `EMA reciente → media de tus últimos ${Math.min(42, serie.length)} registros (no hay suficientes días recientes)`,
    periodo: null,
  };
}

// ─── Pipeline RELACIONAL: predecir vía variables correlacionadas ───────────
// Algunas variables (ej. C2 pensamientos) no tienen ritmo temporal propio,
// pero correlacionan con C1/F1 el mismo día — y esas sí son predecibles.
// Ajusta la relación histórica y = a + b·C1 + c·F1 y la aplica sobre las
// predicciones de C1 y F1. Solo compite como candidato en pipelineAuto.
function pipelineRelacional(scoresParcial, idxVariable, horizonte, fechas, fechasFut) {
  // No aplica a los predictores mismos (C1 y F1) — evita recursión
  if (idxVariable === 0 || idxVariable === 2) return null;
  const serie = scoresParcial[idxVariable];
  const n = serie.length;
  if (n < MIN_DIAS_PREDICCION || !fechas || fechas.length !== n) return null;

  const c1 = scoresParcial[0];
  const f1 = scoresParcial[2];

  // Regresión y ~ 1 + C1 + F1 (ecuaciones normales, reutiliza resolverSistema)
  const X = [[n, 0, 0], [0, 0, 0], [0, 0, 0]];
  const b = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    X[0][1] += c1[i];        X[0][2] += f1[i];
    X[1][1] += c1[i] * c1[i]; X[1][2] += c1[i] * f1[i];
    X[2][2] += f1[i] * f1[i];
    b[0] += serie[i];
    b[1] += c1[i] * serie[i];
    b[2] += f1[i] * serie[i];
  }
  X[1][0] = X[0][1]; X[2][0] = X[0][2]; X[2][1] = X[1][2];
  const beta = resolverSistema(X, b);

  // Predicciones futuras de C1 y F1 (idx 0 y 2 nunca usan relacional → sin recursión)
  const pC1 = pipelineAuto(c1, horizonte, fechas, fechasFut, 0).predicciones;
  const pF1 = pipelineAuto(f1, horizonte, fechas, fechasFut, 2).predicciones;
  if (pC1.length < horizonte || pF1.length < horizonte) return null;

  const predicciones = [];
  for (let h = 0; h < horizonte; h++) {
    predicciones.push(clamp(beta[0] + beta[1] * pC1[h] + beta[2] * pF1[h], -100, 100));
  }
  return {
    predicciones,
    confianza: 0.4,
    metodo: "relacional",
    detalle: "Sigue a C1 y F1 (regresión sobre sus predicciones)",
    periodo: null,
  };
}

// ─── Pipeline AUTO: selección de modelo por backtest interno ───────────────
//
// No todas las personas tienen los mismos ritmos: algunas viven en semana
// laboral, otras no tienen estructura semanal alguna. En lugar de asumir,
// este selector hace prueba y error con los datos de CADA variable:
// 1. Retiene los últimos 7 días de la serie como validación
// 2. Predice esos 7 días con cada método candidato (semanal, Fourier, EMA,
//    y relacional si hay scores de las demás variables disponibles)
// 3. Elige el que MENOS error tuvo y lo re-entrena con la serie completa
//
// Backtest (92 días reales): MAE 30.5 → 14.4 (53% mejor que Fourier solo).
// Empareja cada horizonte con la observación que cae en ESE día del
// calendario. El predictor devuelve "el día 1, el 2, ... el día H" contados
// desde el último registro; la evaluación comparaba eso con "los siguientes H
// registros", que para alguien que anota día por medio significa comparar la
// predicción del día 7 con lo que pasó el día 14. Los horizontes sin
// observación quedan fuera: no se rellenan ni cuentan como acierto.
function paresPorFecha(fechas, cut, H) {
  const dia = 86400000;
  const d = (f) => new Date(f).setHours(0, 0, 0, 0);
  if (!fechas || cut < 1 || cut >= fechas.length) return null;
  const tUlt = d(fechas[cut - 1]);
  const porDia = new Map();
  for (let i = cut; i < fechas.length; i++) {
    const k = Math.round((d(fechas[i]) - tUlt) / dia);
    if (k > H) break; // las fechas vienen ordenadas: más allá no hay nada que mirar
    if (k >= 1 && !porDia.has(k)) porDia.set(k, i);
  }
  return porDia; // h -> índice del registro de ese día
}

function pipelineAuto(serie, horizonte, fechas, fechasFut, idxVariable, scoresTodos) {
  const n = serie.length;
  if (n < MIN_DIAS_PREDICCION) {
    return {
      predicciones: [],
      confianza: 0,
      metodo: "insuficiente",
      detalle: `Mínimo ${MIN_DIAS_PREDICCION} días (tenés ${n})`,
    };
  }

  const esM1 = idxVariable === 4;
  const pipeClasico = (s, h, f) => (esM1 ? pipelineM1(s, h, f) : pipeline(s, h, f));

  // Con pocos datos no hay margen para validar: usar el clásico directo.
  // La ventana de validación acompaña al horizonte pedido: si vas a
  // extrapolar 30 días, hay que validar a 30 días — un método puede ganar
  // la semana y ser pésimo al mes. Tope: un cuarto de los datos.
  const VH = Math.max(7, Math.min(horizonte, Math.floor(n / 4), 30));
  if (n < MIN_DIAS_PREDICCION + VH) {
    // Hay predicción pero no alcanzó para validarla contra nada. Antes salía
    // sin marca, y la ausencia de marca se leía como validación exitosa.
    const r = pipeClasico(serie, horizonte, fechas);
    r.validado = false;
    r.detalle += ` · ${textoSinValidar()}`;
    return r;
  }

  // ── Validación: 2 folds si alcanzan los datos (estabilidad de selección) ──
  // Con 1 solo fold, dos candidatos parejos pueden alternar el ganador cada
  // vez que se agrega un día, y el gráfico cambia de carácter. Promediar el
  // error en 2 ventanas distintas estabiliza la elección.
  const nFolds = n >= MIN_DIAS_PREDICCION + 2 * VH ? 2 : 1;

  // Las fechas que vienen después del corte: los h días siguientes al último
  // día del entrenamiento. Antes se tomaban los registros siguientes, que con
  // huecos son otros días, y el modelo semanal calculaba contra los días de
  // la semana equivocados.
  const futurasDe = (k, h) => {
    if (!fechas || k < 1) return null;
    const base = new Date(fechas[k - 1]);
    const out = [];
    for (let i = 1; i <= h; i++) {
      const d = new Date(base);
      d.setDate(d.getDate() + i);
      out.push(d);
    }
    return out;
  };

  const err = { dow: 0, pipe: 0, ema: 0, rel: 0 };
  const disponible = { dow: true, rel: !!(scoresTodos && fechas) };
  for (let f = 1; f <= nFolds; f++) {
    const cut = n - VH * f;
    const train = serie.slice(0, cut);
    const fTrain = fechas ? fechas.slice(0, cut) : null;
    // Las fechas que el predictor va a predecir de verdad: los VH días
    // siguientes al corte, no los VH registros siguientes.
    const fVal = fTrain ? futurasDe(cut, VH) : null;
    const porDia = paresPorFecha(fechas, cut, VH);

    const maeDe = (pred) => {
      if (!pred || pred.length !== VH) return Infinity;
      if (!porDia) {
        const val = serie.slice(cut, cut + VH);
        return val.length === VH
          ? mean(val.map((r, i) => Math.abs(r - pred[i])))
          : Infinity;
      }
      const difs = [];
      for (const [h, idx] of porDia) {
        if (!Number.isFinite(serie[idx]) || !Number.isFinite(pred[h - 1])) continue;
        difs.push(Math.abs(serie[idx] - pred[h - 1]));
      }
      // Sin al menos la mitad de los días observados, este corte no sirve
      // para comparar modelos.
      return difs.length >= Math.max(2, VH / 2) ? mean(difs) : Infinity;
    };

    const dowVal = fTrain ? pipelineDOW(train, VH, fTrain, fVal) : null;
    if (dowVal) err.dow += maeDe(dowVal.predicciones);
    else disponible.dow = false;

    err.pipe += maeDe(pipeClasico(train, VH, fTrain).predicciones);
    err.ema += maeDe(pipelineEMA(train, VH, fTrain).predicciones);

    if (disponible.rel) {
      const scoresTrain = scoresTodos.map((x) => x.slice(0, cut));
      const relVal = pipelineRelacional(scoresTrain, idxVariable, VH, fTrain, fVal);
      if (relVal) err.rel += maeDe(relVal.predicciones);
      else disponible.rel = false;
    }
  }
  const errDow = disponible.dow ? err.dow / nFolds : Infinity;
  const errPipe = err.pipe / nFolds;
  const errEma = err.ema / nFolds;
  const errRel = disponible.rel ? err.rel / nFolds : Infinity;

  // ── Ganador → re-entrenar con la serie completa ──
  // Margen a favor de los modelos con estructura: la media suavizada dibuja una
  // línea plana, que ante error equivalente no informa nada. Solo gana si supera
  // a los estructurados por un margen claro. Medido en 4 perfiles distintos, el
  // costo en precisión es de ~0.4% y mejora los perfiles irregulares.
  const errEstructurado = Math.min(errDow, errPipe, errRel);
  const emaGanaClaro =
    Number.isFinite(errEma) && errEma < errEstructurado * (1 - MARGEN_ESTRUCTURA);

  // El ganador se reentrena en cortes del pasado para medir sus propios
  // errores por horizonte: con eso la banda deja de ser una fórmula.
  const conResiduos = (r, predecir) => {
    if (!r) return r;
    r.residuos = residuosPorHorizonte(
      serie, horizonte, predecir, MIN_DIAS_PREDICCION, fechas);
    return r;
  };

  if (emaGanaClaro) {
    const r = pipelineEMA(serie, horizonte, fechas);
    r.detalle += ` · elegido por validación (MAE ${errEma.toFixed(0)})`;
    r.validado = true;
    return conResiduos(r, (tr, h) =>
      pipelineEMA(tr, h, fechas ? fechas.slice(0, tr.length) : null).predicciones);
  }

  // Si ningún candidato se pudo validar, todos los errores son Infinity, y
  // `Infinity === Infinity` es true: el motor elegía el relacional y anunciaba
  // "elegido por validación (MAE Infinity)". Decir que algo ganó una
  // comparación que nunca ocurrió es justo lo que no hay que hacer.
  if (![errDow, errPipe, errEma, errRel].some(Number.isFinite)) {
    const r = pipeClasico(serie, horizonte, fechas);
    r.validado = false;
    r.detalle += ` · ${textoSinValidar()}`;
    return conResiduos(r, (tr, h) => {
      const k = tr.length;
      return pipeClasico(tr, h, fechas ? fechas.slice(0, k) : null).predicciones;
    });
  }

  const errMin = Math.min(errDow, errPipe, errRel);
  if (Number.isFinite(errRel) && errRel === errMin && scoresTodos) {
    const r = pipelineRelacional(scoresTodos, idxVariable, horizonte, fechas, fechasFut);
    if (r) {
      r.detalle += ` · elegido por validación (MAE ${errRel.toFixed(0)})`;
      r.validado = true;
      // El relacional necesita las otras series: se recorta todo al corte.
      return conResiduos(r, (tr, h) => {
        const k = tr.length;
        const rr = pipelineRelacional(
          scoresTodos.map((x) => x.slice(0, k)), idxVariable, h,
          fechas ? fechas.slice(0, k) : null, futurasDe(k, h));
        return rr && rr.predicciones;
      });
    }
  }
  if (Number.isFinite(errDow) && errDow === errMin) {
    const r = pipelineDOW(serie, horizonte, fechas, fechasFut);
    if (r) {
      r.detalle += ` · elegido por validación (MAE ${errDow.toFixed(0)})`;
      r.validado = true;
      return conResiduos(r, (tr, h) => {
        const k = tr.length;
        const rr = pipelineDOW(tr, h, fechas ? fechas.slice(0, k) : null, futurasDe(k, h));
        return rr && rr.predicciones;
      });
    }
  }
  if (Number.isFinite(errEma) && errEma < errPipe) {
    const r = pipelineEMA(serie, horizonte, fechas);
    r.detalle += ` · elegido por validación (MAE ${errEma.toFixed(0)})`;
    r.validado = true;
    return conResiduos(r, (tr, h) =>
      pipelineEMA(tr, h, fechas ? fechas.slice(0, tr.length) : null).predicciones);
  }
  // Esta rama también pasó por la comparación retrospectiva: ganó. Antes
  // salía con validado undefined, que no es ni sí ni no.
  const rPipe = conResiduos(pipeClasico(serie, horizonte, fechas), (tr, h) => {
    const k = tr.length;
    return pipeClasico(tr, h, fechas ? fechas.slice(0, k) : null).predicciones;
  });
  rPipe.validado = true;
  return rPipe;
}

function pipeline(serie, horizonte, fechas) {
  const n = serie.length;
  if (n < MIN_DIAS_PREDICCION) {
    return {
      predicciones: [],
      confianza: 0,
      metodo: "insuficiente",
      detalle: `Mínimo ${MIN_DIAS_PREDICCION} días (tenés ${n})`,
    };
  }
  const cal = serieCalendario(serie, fechas);
  const maxLag = Math.min(Math.floor(cal.length / 2), 45);
  const acf = calcularACF(cal, maxLag);
  const lags = lagsSignificativos(acf, cal.length).filter((x) => x.periodo >= 5);

  if (!lags.length) {
    return {
      predicciones: Array(horizonte).fill(mean(serie)),
      confianza: 0.1,
      metodo: "media",
      detalle: "Sin patrón cíclico — predicción: promedio personal",
      periodo: null,
    };
  }

  if (n >= MIN_DIAS_FOURIER) {
    // Fourier necesita muestras equiespaciadas; con huecos, usar la lista de
    // registros equivale a decir que no pasó el tiempo. Se arma sobre el
    // calendario y se rellenan los huecos por interpolación lineal, que es un
    // apaño honesto para el espectro: no inventa un valor para el diario ni
    // entra en ningún otro cálculo. Si faltan más de un tercio de los días,
    // no se usa Fourier.
    const espectro = paraEspectro(cal);
    const fourier = espectro ? dft(espectro) : null;
    // El período se mide en días del calendario, no en cantidad de registros.
    const freqs = fourier ? frecuenciasDominantes(fourier, cal.length) : [];
    if (freqs.length > 0) {
      // Snap períodos hacia lags ACF exactos — elimina drift de fase
      let freqsSnapped = freqs.map((f) => ({
        ...f,
        periodo: snapPeriodo(f.periodo, lags),
      }));
      // Dedupe: períodos a menos de 2 días entre sí generan "batidos"
      // (interferencia) que arruinan horizontes largos. Se conserva solo
      // el más dominante de cada grupo (freqs viene ordenado por amplitud).
      const unicos = [];
      for (const f of freqsSnapped) {
        if (!unicos.some((u) => Math.abs(u.periodo - f.periodo) < 2)) unicos.push(f);
      }
      freqsSnapped = unicos;
      const ampTotal = fourier.reduce((s, f) => s + f.amplitud, 0);
      const ampDom = freqs.reduce((s, f) => s + f.amplitud, 0);
      const confianza = clamp(ampDom / ampTotal + lags[0].corr * 0.3, 0, 1);
      // Días transcurridos desde el primer registro: el eje temporal real.
      const tiempos = diasDesdeInicio(fechas, serie.length);
      const predicciones = predecirSinusoidal(
        serie, freqsSnapped, horizonte, confianza, tiempos);
      const periodos = freqsSnapped.map((f) => `${f.periodo}d`).join(", ");
      console.debug(
        `[pipeline] → fourier+LS snapped=${periodos} confianza=${(confianza * 100).toFixed(0)}%`,
      );
      return {
        predicciones,
        confianza,
        metodo: "fourier+sinusoidal",
        detalle: `Períodos: ${periodos} · lag: ${lags[0].lag}d (r=${lags[0].corr.toFixed(2)})`,
        periodo: freqsSnapped[0].periodo,
        freqs: freqsSnapped,
        lags,
      };
    }
  }

  const predicciones = predecirACF(
    serie, lags, horizonte, diasDesdeInicio(fechas, serie.length));
  const confianza = clamp(Math.abs(lags[0].corr) * 0.7, 0, 1);
  return {
    predicciones,
    confianza,
    metodo: "acf",
    detalle: `Período: ${lags[0].periodo}d (lag ${lags[0].lag}d, r=${lags[0].corr.toFixed(2)})`,
    periodo: lags[0].periodo,
    lags,
  };
}

// Banda de predicción de M2: no representa un valor esperado sino el RANGO de
// lo que puede pasar. Se construye con los eventos propios de cada persona:
//  · el ancho sale de la magnitud típica de SUS eventos
//  · la asimetría sale de SU proporción histórica ganancia/pérdida
// Con pocos eventos la proporción se encoge hacia 50/50 (regla de sucesión):
// alguien con 3 ganancias y 0 pérdidas no tiene evidencia de ser afortunado.
// Caché del índice de predictibilidad medido por backtest. Lo llena
// actualizarEstadisticas y lo leen los gráficos para atenuar la línea punteada
// de las variables que predicen poco.
let _predIdxCache = null;

function calcularBandaM2(predicciones, serieM2, umbral) {
  const n = serieM2.length;
  const U = umbral === undefined ? M2_UMBRAL_MOV : umbral;
  const eventos = serieM2.filter((v) => Math.abs(v) > U);
  if (eventos.length < 4) {
    // Sin eventos suficientes: banda simétrica modesta
    return predicciones.map((v) => ({
      superior: clamp(v + 10, -100, 100),
      inferior: clamp(v - 10, -100, 100),
    }));
  }

  const ganancias = eventos.filter((v) => v > 0);
  const perdidas = eventos.filter((v) => v < 0);

  // Magnitud típica de cada lado: percentil 80 de su valor absoluto
  const p80 = (arr) => {
    if (!arr.length) return 10;
    const s = arr.map(Math.abs).sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor(s.length * 0.8))];
  };
  const magArriba = p80(ganancias);
  const magAbajo = p80(perdidas);

  // Proporción encogida hacia 50/50 según cuántos eventos haya (Laplace)
  const pGan = (ganancias.length + 1) / (eventos.length + 2);
  const pPer = 1 - pGan;

  // Banda CONSTANTE, no un embudo. El embudo comunica "cada día que pasa sé
  // menos", y acá es falso: los eventos son independientes entre sí (verificado
  // con la autocorrelación), así que el día 30 es tan (im)predecible como el
  // día 1. Lo que la banda muestra es el tamaño de un evento típico de cada
  // lado — la misma información para cualquier día futuro. Además, una franja
  // pareja se lee igual de bien con 7 días que con 30; el embudo, con pocos
  // días, quedaba como una cuña ilegible.
  void n;
  void U;
  const anchoArriba = magArriba * (0.5 + pGan);
  const anchoAbajo = magAbajo * (0.5 + pPer);
  return predicciones.map((v) => ({
    superior: clamp(v + anchoArriba, -100, 100),
    inferior: clamp(v - anchoAbajo, -100, 100),
  }));
}


// Banda calibrada con los errores que el propio predictor cometió.
//
// La fórmula anterior era `std * (1-confianza) * sqrt(h+1) * 0.5`: razonable
// de mirar, pero inventada. Medida con backtest sobre 234 días reales, cubría
// el 34-39% de los valores futuros, no el 90% que una banda sugiere. Una
// franja que parece un intervalo de confianza y atrapa un tercio de los datos
// engaña más que no mostrar nada.
//
// Ahora se reentrena el modelo en varios cortes del pasado, se guarda el error
// con signo para cada horizonte y la banda son los percentiles de esos
// errores. La incertidumbre queda respaldada por cómo le fue al predictor,
// no por una fórmula.
function residuosPorHorizonte(serie, horizonte, predecir, minTrain, fechas) {
  const n = serie.length;
  const base = minTrain || Math.max(30, Math.floor(n / 3));
  const res = Array.from({ length: horizonte }, () => []);
  // Además del pozo por horizonte, se guarda cada corte entero: para una
  // banda semanal hace falta el error del PROMEDIO de la semana, y el
  // percentil de un promedio no es el promedio de los percentiles.
  const porCorte = [];
  // Cortes repartidos por todo el historial, no solo al final. Con 12 cortes
  // el percentil 5 y el 95 eran casi el mínimo y el máximo de la muestra, y
  // la banda salía angosta: medido sobre una serie semanal sintética cubría
  // 73% en vez de 90%. Con ~40 cortes los percentiles ya tienen de dónde
  // agarrarse.
  const paso = Math.max(1, Math.floor((n - base - horizonte) / 40));
  if (n - base - horizonte < 1) return null;
  for (let corte = base; corte + horizonte <= n; corte += paso) {
    let pred;
    try {
      pred = predecir(serie.slice(0, corte), horizonte);
    } catch {
      return null;
    }
    if (!pred || pred.length < horizonte) continue;
    // El residuo del horizonte h se mide contra la observación de ESE día del
    // calendario. Si ese día no se anotó, ese horizonte no suma residuo en
    // este corte: no se rellena ni se usa el registro vecino.
    const fila = Array(horizonte).fill(null);
    const porDia = fechas ? paresPorFecha(fechas, corte, horizonte) : null;
    if (porDia) {
      // Number.isFinite y no typeof: `typeof NaN === "number"` es true, así
      // que un predictor que devolviera NaN producía una banda con límites
      // NaN marcada como calibrada.
      for (const [h, idx] of porDia) {
        if (Number.isFinite(serie[idx]) && Number.isFinite(pred[h - 1])) {
          res[h - 1].push(serie[idx] - pred[h - 1]);
          fila[h - 1] = serie[idx] - pred[h - 1];
        }
      }
    } else {
      for (let h = 0; h < horizonte; h++) {
        if (Number.isFinite(serie[corte + h]) && Number.isFinite(pred[h])) {
          res[h].push(serie[corte + h] - pred[h]);
          fila[h] = serie[corte + h] - pred[h];
        }
      }
    }
    porCorte.push(fila);
  }
  // Cada horizonte se calibra por su cuenta. Antes bastaba con que a UNO le
  // faltaran residuos para tirar toda la calibración, incluida la buena: con
  // registros día por medio sobran datos para los días 2, 4 y 6 y faltan
  // para 1, 3, 5 y 7. Ahora se usa lo que hay y se marca lo que no.
  const MIN = 15;
  if (!res.some((a) => a.length >= MIN)) return null;
  res.calibrado = res.map((a) => a.length >= MIN);
  res.porCorte = porCorte;
  return res;
}

// Error del promedio de un grupo de días, corte por corte. Una banda semanal
// se calibra con los errores de las semanas, no con el error del día 1: los
// errores de días seguidos están correlacionados y promediarlos no es lo
// mismo que promediar sus bandas.
// Qué residuos corresponden a la banda que se está dibujando. En vista
// diaria son los de siempre; en semanal o mensual, los del promedio de cada
// período. La interfaz consulta esto mismo para avisar: antes miraba los
// residuos diarios y podía callarse con una banda semanal sin calibrar.
function residuosDeVista(residuos, grupos) {
  if (!grupos || !grupos.length) return residuos;
  const agrupa = grupos.some((g) => (g.total || 1) > 1);
  if (!agrupa) return residuos;
  return residuosDeGrupos(residuos, grupos);
}

function residuosDeGrupos(residuos, grupos) {
  const porCorte = residuos && residuos.porCorte;
  if (!porCorte || !grupos || !grupos.length) return null;
  const MIN = 15;
  // Dos conjuntos separados. Los observados son los cortes que tenían TODOS
  // los días del período; los estimados suponen que los días que faltan
  // erraron como el promedio de los que están. Contarlos aparte no alcanzaba:
  // la bandera decía "calibrado" porque había 15 cortes completos, y después
  // los percentiles se calculaban sobre los 115, así que 100 cortes estimados
  // dominaban la banda entera. Medido con el caso del auditor: 15 cortes
  // observados de error 10 y 100 estimados de error 100 daban percentil 95 =
  // 100 en vez de 10.
  const obs = grupos.map(() => []);
  const todos = grupos.map(() => []);
  for (const fila of porCorte) {
    grupos.forEach((grupo, g) => {
      const hs = grupo.hs || [];
      const total = Math.max(grupo.total || hs.length, hs.length, 1);
      const vals = hs.map((h) => fila[h]).filter(Number.isFinite);
      // El grupo cuenta solo si el corte cubre al menos la mitad de sus días.
      if (!vals.length || vals.length < Math.ceil(hs.length / 2)) return;
      // La semana en curso mezcla días ya anotados con días por venir. Los
      // anotados no aportan error: ya se saben. Si la semana tiene seis días
      // anotados y uno predicho con 70 de error, el error del promedio
      // semanal es 70/7 = 10, no 70. Antes se dividía por los días futuros
      // y la banda salía siete veces más ancha de lo que corresponde.
      const medio = vals.reduce((a, b) => a + b, 0) / vals.length;
      const err = (medio * hs.length) / total;
      todos[g].push(err);
      if (vals.length === hs.length) obs[g].push(err);
    });
  }
  // Por grupo: si hay suficientes errores observados, la banda se calibra con
  // esos y nada más. Si no, se usa la aproximación y se dice que no está
  // calibrada, para que la interfaz la marque como orientativa.
  const out = grupos.map((_, g) => (obs[g].length >= MIN ? obs[g] : todos[g]));
  if (!out.some((a) => a.length >= MIN)) return null;
  out.calibrado = out.map((_, g) => obs[g].length >= MIN);
  return out;
}

function percentil(arr, q) {
  if (!arr.length) return 0;
  const s = [...arr].sort((a, b) => a - b);
  const i = (s.length - 1) * q;
  const lo = Math.floor(i), hi = Math.ceil(i);
  return lo === hi ? s[lo] : s[lo] + (s[hi] - s[lo]) * (i - lo);
}

function calcularBanda(predicciones, confianza, std, residuos) {
  // Percentiles 5 y 95 de los errores reales de ESE horizonte → 90% de
  // cobertura. Horizonte por horizonte: los que tienen residuos suficientes
  // van calibrados, los que no caen a la fórmula y quedan marcados.
  if (residuos && residuos.length >= predicciones.length) {
    const ok = residuos.calibrado;
    return predicciones.map((v, h) => {
      if (!ok || ok[h]) {
        return {
          superior: clamp(v + percentil(residuos[h], 0.95), -100, 100),
          inferior: clamp(v + percentil(residuos[h], 0.05), -100, 100),
          calibrada: true,
        };
      }
      const margen = std * (1 - confianza) * Math.sqrt(h + 1) * 0.5;
      return {
        superior: clamp(v + margen, -100, 100),
        inferior: clamp(v - margen, -100, 100),
        calibrada: false,
      };
    });
  }
  // Sin historial suficiente para calibrar, la banda se marca como no
  // calibrada para que la interfaz pueda decirlo en vez de fingir precisión.
  return predicciones.map((v, h) => {
    const margen = std * (1 - confianza) * Math.sqrt(h + 1) * 0.5;
    return {
      superior: clamp(v + margen, -100, 100),
      inferior: clamp(v - margen, -100, 100),
      calibrada: false,
    };
  });
}

function nivelConfianza(c) {
  if (c < 0.3) return t("patron").debil;
  if (c < 0.6) return t("patron").moderado;
  return t("patron").fuerte;
}

// ─── Agrupación temporal ───────────────────────────────────────────────────

function labelPeriodo(fecha, resolucion) {
  if (resolucion === "day") return formatDate(fecha);
  if (resolucion === "week") {
    const y = fecha.getFullYear();
    // Dos domingos al año duran 23 o 25 horas por el cambio de horario, y la
  // resta de milisegundos corría la semana un día entero. Medido en
  // California: el 12 de marzo de 2026 caía en S10 en vez de S11. Restando
  // fechas de calendario en UTC todos los días miden 24 horas.
  const dia = Date.UTC(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
  const w = Math.floor((dia - Date.UTC(y, 0, 1)) / (7 * 864e5)) + 1;
    return `${y}-S${w}`;
  }
  if (resolucion === "month")
    return fecha.toLocaleString("default", { month: "short", year: "numeric" });
  return fecha.getFullYear().toString();
}

// Agrupación que incluye puntos predichos antes de promediar (item 11)
// Cantidad de días que abarca el período al que pertenece una fecha.
// Se usa para descartar períodos futuros incompletos: un jueves suelto no es
// una semana, y dibujarlo como tal lo hace comparable con semanas enteras
// cuando no lo es (produce picos y caídas que no existen).
function diasEnPeriodo(fecha, resolucion) {
  if (resolucion === "week") {
    // La semana 53 arranca el 31 de diciembre (el 30 en año bisiesto): tiene
    // 1 o 2 días. Exigirle 7 hacía que nunca se considerara completa.
    const y = fecha.getFullYear();
    const ene1 = Date.UTC(y, 0, 1);
    const dia = Date.UTC(y, fecha.getMonth(), fecha.getDate());
    const w = Math.floor((dia - ene1) / (7 * 864e5));
    const inicio = ene1 + w * 7 * 864e5;
    const finAnio = Date.UTC(y, 11, 31);
    return Math.min(7, Math.round((finAnio - inicio) / 864e5) + 1);
  }
  if (resolucion === "month") {
    return new Date(fecha.getFullYear(), fecha.getMonth() + 1, 0).getDate();
  }
  if (resolucion === "year") {
    const y = fecha.getFullYear();
    return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0 ? 366 : 365;
  }
  return 1;
}

// El criterio de "este período está completo" vivía duplicado en los dos
// modos de agrupación y decidían distinto. Uno solo, acá.
function periodoCompleto(fRef, resolucion, cuenta) {
  const esperados = fRef ? diasEnPeriodo(fRef, resolucion) : 1;
  return cuenta >= esperados;
}

function agrupar(fechas, valoresReales, resolucion, modo, fechasFut, valoresPred) {
  // Boolean([]) es true, así que una predicción vacía pasaba el if de abajo y
  // terminaba sumando undefined: el gráfico mostraba NaN. Con menos de 14
  // registros el motor devuelve predicciones: [] y la interfaz manda las
  // fechas futuras igual. Se exige una predicción completa y numérica, o
  // ninguna.
  const predValida =
    Array.isArray(valoresPred) &&
    Array.isArray(fechasFut) &&
    valoresPred.length > 0 &&
    valoresPred.length === fechasFut.length &&
    valoresPred.every((v) => Number.isFinite(v));
  if (!predValida) {
    fechasFut = null;
    valoresPred = null;
  }
  const todasFechas = fechasFut ? [...fechas, ...fechasFut] : [...fechas];
  const todosValores = valoresPred
    ? [...valoresReales, ...valoresPred]
    : [...valoresReales];
  const nReales = valoresReales.length;

  if (resolucion === "day" || modo === "all_points") {
    // Agrupar por día — promediar registros del mismo día para evitar labels duplicados
    const gruposDia = new Map();
    fechas.forEach((f, i) => {
      const key = labelPeriodo(f, resolucion);
      if (!gruposDia.has(key)) gruposDia.set(key, { suma: 0, count: 0 });
      gruposDia.get(key).suma += valoresReales[i];
      gruposDia.get(key).count++;
    });
    const etiqReales = Array.from(gruposDia.keys());
    const valsReales = etiqReales.map(
      (k) => gruposDia.get(k).suma / gruposDia.get(k).count,
    );

    // La predicción tiene que quedar en la MISMA escala que el histórico. Antes
    // el histórico se promediaba por período y la predicción se dejaba día a
    // día: con "Semanas + todos los puntos" se veía una historia suave contra
    // una predicción con zigzag diario, como si el futuro fuera más volátil.
    let etiqFut = [];
    let valsFut = [];
    // Declarado acá y no dentro del if: el return de abajo lo usa, y con la
    // vista diaria con predicción tiraba "gruposFut is not defined" — el
    // gráfico no se dibujaba. Ninguno de los 17 tests lo tocaba porque todos
    // prueban funciones de cálculo, no el armado del gráfico.
    const gruposFut = new Map();
    if (fechasFut && valoresPred) {
      fechasFut.forEach((f, i) => {
        const key = labelPeriodo(f, resolucion);
        if (!gruposFut.has(key)) gruposFut.set(key, { suma: 0, count: 0, hs: [] });
        gruposFut.get(key).suma += valoresPred[i];
        gruposFut.get(key).count++;
        gruposFut.get(key).hs.push(i); // horizonte diario (0-based)
      });
      etiqFut = Array.from(gruposFut.keys());
      valsFut = etiqFut.map((k) => gruposFut.get(k).suma / gruposFut.get(k).count);

      // El primer período futuro suele ser el MISMO que el último histórico:
      // la semana en curso tiene días ya registrados y días por venir. Sin
      // fusionarlos aparecían dos puntos con la misma etiqueta y un salto
      // artificial entre ellos — dos mitades de una semana dibujadas como dos
      // semanas. Se combinan en un solo punto ponderado por cantidad de días,
      // que queda del lado de la predicción por contener días futuros.
      const ultReal = etiqReales[etiqReales.length - 1];
      const diasPorPeriodo = new Map();
      fechasFut.forEach((f) => {
        const key = labelPeriodo(f, resolucion);
        if (!diasPorPeriodo.has(key)) diasPorPeriodo.set(key, f);
      });

      const mezclado = etiqFut.length > 0 && etiqFut[0] === ultReal;
      if (mezclado) {
        const gReal = gruposDia.get(ultReal);
        const gFut = gruposFut.get(ultReal);
        const total = gReal.count + gFut.count;
        valsFut[0] = (gReal.suma + gFut.suma) / total;
        // Quitar ese período del histórico: ahora vive en la predicción
        etiqReales.pop();
        valsReales.pop();
        gruposFut.get(ultReal).count = total; // ya está completo
      }

      // Descartar períodos futuros que no llegaron a completarse. Solo se
      // recortan desde el final: un período intermedio siempre está completo.
      if (resolucion !== "day") {
        // Se descartan los períodos incompletos del final: el horizonte corta
        // a mitad de un mes y ese punto no representa el mes.
        while (etiqFut.length > 0) {
          const k = etiqFut[etiqFut.length - 1];
          if (periodoCompleto(diasPorPeriodo.get(k), resolucion, gruposFut.get(k).count)) break;
          // El período que mezcla días anotados con días predichos no se tira
          // acá: lo resuelve el bloque de abajo, que lo manda al histórico.
          if (mezclado && etiqFut[0] === k) break;
          etiqFut.pop();
          valsFut.pop();
        }
        // Un período con días ya anotados que quedó incompleto se muestra como
        // histórico, con el promedio de los días anotados nada más. Los
        // períodos completos que vengan DESPUÉS siguen su camino: antes, un
        // enero incompleto se llevaba puesto un febrero de 28 predicciones
        // válidas, y los dos modos de agrupación decidían distinto.
        if (mezclado && etiqFut.length > 0 && etiqFut[0] === ultReal &&
            !periodoCompleto(diasPorPeriodo.get(ultReal), resolucion, gruposFut.get(ultReal).count)) {
          const gReal = gruposDia.get(ultReal);
          if (gReal && gReal.count > 0) {
            etiqReales.push(ultReal);
            valsReales.push(gReal.suma / gReal.count);
          }
          etiqFut.shift();
          valsFut.shift();
        }
      }
    }

    return {
      etiquetas: [...etiqReales, ...etiqFut],
      valoresReales: valsReales,
      valoresPred: valsFut,
      etiquetasReales: etiqReales,
      etiquetasFut: etiqFut,
      // Qué días futuros compone cada punto de la predicción: sin esto, una
      // banda semanal se dibujaba con el error de un solo día.
      gruposVista: etiqFut.map((k) => {
        const g = gruposFut.get(k) || {};
        return { hs: g.hs || [], total: Math.max(g.count || 1, (g.hs || []).length) };
      }),
    };
  }

  // Modo promedio: agrupar todo junto
  const grupos = new Map();
  todasFechas.forEach((f, i) => {
    const key = labelPeriodo(f, resolucion);
    const esPred = i >= nReales;
    if (!grupos.has(key))
      grupos.set(key, { suma: 0, count: 0, sumaReal: 0, countReal: 0, tienePred: false, hs: [] });
    const g = grupos.get(key);
    g.suma += todosValores[i];
    g.count++;
    if (esPred) { g.tienePred = true; g.hs.push(i - nReales); }
    // Los días ya anotados se guardan aparte: si el período queda incompleto
    // hay que poder mostrarlos solos, sin la parte predicha.
    else { g.sumaReal += todosValores[i]; g.countReal++; }
  });
  const keys = Array.from(grupos.keys());
  const valores = keys.map((k) => grupos.get(k).suma / grupos.get(k).count);

  // Separar los períodos que contienen predicción, para que se dibujen
  // punteados y no se confundan con historia. Antes se devolvían mezclados
  // dentro de valoresReales y el futuro se veía como pasado.
  const idxPred = keys.findIndex((k) => grupos.get(k).tienePred);
  if (idxPred < 0 || !fechasFut || !valoresPred) {
    return {
      etiquetas: keys,
      valoresReales: valores,
      valoresPred: [],
      etiquetasReales: keys,
      etiquetasFut: [],
      tienePred: keys.map((k) => grupos.get(k).tienePred),
    };
  }

  // Igual que en el modo diario: los períodos futuros incompletos no se
  // muestran. Una "semana" armada con un solo día no es comparable con las
  // semanas enteras del histórico y produce picos y caídas inventados.
  let keysFinal = keys.slice();
  let valoresFinal = valores.slice();
  // Dónde arranca la parte predicha del gráfico. Puede correrse un lugar si
  // el primer período futuro resulta incompleto pero tiene días anotados.
  let corte = idxPred;
  if (resolucion !== "day") {
    const refPeriodo = new Map();
    todasFechas.forEach((f) => {
      const k = labelPeriodo(f, resolucion);
      if (!refPeriodo.has(k)) refPeriodo.set(k, f);
    });
    const completo = (k) =>
      periodoCompleto(refPeriodo.get(k), resolucion, grupos.get(k).count);
    while (keysFinal.length > idxPred + 1) {
      if (completo(keysFinal[keysFinal.length - 1])) break;
      keysFinal.pop();
      valoresFinal.pop();
    }
    // Mismo criterio que el otro modo: un período incompleto que mezcla días
    // anotados con días predichos se muestra como histórico, con el promedio
    // de los anotados nada más. Y descartarlo —o reclasificarlo— no se lleva
    // puestos los períodos que vienen después: antes, un enero incompleto
    // borraba un febrero con 28 predicciones completas y válidas.
    const k0 = keysFinal[idxPred];
    if (k0 !== undefined && !completo(k0)) {
      const g = grupos.get(k0);
      if (g.countReal > 0) {
        valoresFinal[idxPred] = g.sumaReal / g.countReal;
        g.tienePred = false;
        corte = idxPred + 1;
      } else {
        keysFinal.splice(idxPred, 1);
        valoresFinal.splice(idxPred, 1);
      }
    }
  }

  return {
    etiquetas: keysFinal,
    valoresReales: valoresFinal.slice(0, corte),
    valoresPred: valoresFinal.slice(corte),
    etiquetasReales: keysFinal.slice(0, corte),
    etiquetasFut: keysFinal.slice(corte),
    tienePred: keysFinal.map((k) => grupos.get(k).tienePred),
    gruposVista: keysFinal.slice(corte).map((k) => {
      const g = grupos.get(k);
      return { hs: g.hs || [], total: Math.max(g.count || 1, (g.hs || []).length) };
    }),
  };
}

// ─── Plugin: línea vertical "hoy" ─────────────────────────────────────────

const pluginLineaHoy = {
  id: "lineaHoy",
  afterDraw(chart, args, opts) {
    const { ctx, chartArea, scales } = chart;
    const labelHoy = opts.label;
    if (!labelHoy) return;
    const labels = chart.data.labels;
    const idx = labels.indexOf(labelHoy);
    if (idx < 0) return;
    const x = scales.x.getPixelForValue(idx);
    ctx.save();
    ctx.strokeStyle = "rgba(255,255,255,0.35)";
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(x, chartArea.top);
    ctx.lineTo(x, chartArea.bottom);
    ctx.stroke();
    ctx.fillStyle = "rgba(255,255,255,0.5)";
    ctx.font = "9px monospace";
    ctx.fillText(t("hoy"), x + 4, chartArea.top + 12);
    ctx.restore();
  },
};

Chart.register(pluginLineaHoy);

// Línea horizontal en la media histórica de la variable. El eje está centrado
// en cero, pero la vida de cada persona no: alguien cuyo C2 promedia +39 tiene
// la mitad de sus días entre 0 y 39, y sin esta referencia esos días se leen
// como "positivos" cuando en realidad son flojos para esa persona.
const pluginLineaNorma = {
  id: "lineaNorma",
  afterDraw(chart, args, opts) {
    const { ctx, chartArea, scales } = chart;
    if (opts?.valor === undefined || opts.valor === null) return;
    if (!scales.y) return;
    const y = scales.y.getPixelForValue(opts.valor);
    if (y < chartArea.top || y > chartArea.bottom) return;
    ctx.save();
    ctx.strokeStyle = opts.color || "rgba(255,255,255,0.22)";
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 5]);
    ctx.beginPath();
    ctx.moveTo(chartArea.left, y);
    ctx.lineTo(chartArea.right, y);
    ctx.stroke();
    ctx.fillStyle = opts.color || "rgba(255,255,255,0.4)";
    ctx.font = "9px monospace";
    const txt = `${t("tuNorma")} ${opts.valor > 0 ? "+" : ""}${opts.valor.toFixed(0)}`;
    ctx.fillText(txt, chartArea.left + 4, y - 3);
    ctx.restore();
  },
};

Chart.register(pluginLineaNorma);

const pluginSolarBand = {
  id: "solarBand",
  beforeDraw(chart) {
    const opts = chart.options?.plugins?.solarBand;
    if (!opts?.alto?.length || !opts?.bajo?.length) return;
    const { ctx, chartArea, scales } = chart;
    if (!chartArea) return;
    const yS = scales.y,
      xS = scales.x;
    if (!yS || !xS) return;
    const { alto, bajo, color: col = "#34d399" } = opts;
    const n = Math.min(alto.length, bajo.length);
    const y0 = yS.getPixelForValue(0);
    ctx.save();
    ctx.beginPath();
    ctx.rect(chartArea.left, chartArea.top, chartArea.width, chartArea.height);
    ctx.clip();
    // Opacidad fija muy baja para ambas — el contexto visual no debe dominar
    // Usar rgba directo para control preciso
    const hexToRgb = (h) => {
      const r = parseInt(h.slice(1, 3), 16),
        g = parseInt(h.slice(3, 5), 16),
        b = parseInt(h.slice(5, 7), 16);
      return `${r},${g},${b}`;
    };
    const rgb = hexToRgb(col.length === 7 ? col : "#34d399");
    const opBanda = 0.04; // sutil

    // LUZ (positivo → arriba)
    ctx.fillStyle = `rgba(${rgb},${opBanda})`;
    ctx.beginPath();
    ctx.moveTo(xS.getPixelForValue(0), y0);
    for (let i = 0; i < n; i++)
      ctx.lineTo(xS.getPixelForValue(i), yS.getPixelForValue(alto[i]));
    ctx.lineTo(xS.getPixelForValue(n - 1), y0);
    ctx.closePath();
    ctx.fill();
    // OSCURIDAD (negativo → abajo)
    ctx.fillStyle = `rgba(${rgb},${opBanda})`;
    ctx.beginPath();
    ctx.moveTo(xS.getPixelForValue(0), y0);
    for (let i = 0; i < n; i++)
      ctx.lineTo(xS.getPixelForValue(i), yS.getPixelForValue(bajo[i]));
    ctx.lineTo(xS.getPixelForValue(n - 1), y0);
    ctx.closePath();
    ctx.fill();
    // Borde punteado en techo de luz y piso de oscuridad
    ctx.strokeStyle = `rgba(${rgb},0.12)`;
    ctx.lineWidth = 1;
    ctx.setLineDash([3, 4]);
    // Techo de luz (arriba)
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      i === 0
        ? ctx.moveTo(xS.getPixelForValue(i), yS.getPixelForValue(alto[i]))
        : ctx.lineTo(xS.getPixelForValue(i), yS.getPixelForValue(alto[i]));
    }
    ctx.stroke();
    // Piso de oscuridad (abajo)
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      i === 0
        ? ctx.moveTo(xS.getPixelForValue(i), yS.getPixelForValue(bajo[i]))
        : ctx.lineTo(xS.getPixelForValue(i), yS.getPixelForValue(bajo[i]));
    }
    ctx.stroke();
    ctx.restore();
  },
};
Chart.register(pluginSolarBand);

// ─── Renderizado de gráficos ───────────────────────────────────────────────

function renderGrafico(canvasId, titulo, etiquetas, datasets, optsExtra) {
  const container = document.getElementById("graficos-container");
  const div = document.createElement("div");
  div.style.cssText =
    "border:1px solid var(--border);border-radius:4px;padding:0.5rem;margin-bottom:1rem;position:relative;";

  const isC1 = canvasId === "graf-0";
  const isF2 = canvasId === "graf-3";
  const isM1 = canvasId === "graf-4";

  const infoM1 = isM1
    ? ` <span class="graf-nota">${tpro().notaM1}</span>`
    : '';
  // Tooltip explicativo por variable (ícono ⓘ en el título del gráfico)
  const vIdx = parseInt(canvasId.replace("graf-", ""), 10);
  // El ícono lleva el color de su propia curva: así se distingue del título
  // y queda claro a qué gráfico pertenece.
  const colorVar = !isNaN(vIdx) && COLORES[vIdx] ? COLORES[vIdx] : null;
  const tipVar = !isNaN(vIdx) && tpro().tooltipVar[vIdx]
    ? `<span class="graf-info"${colorVar ? ` style="color:${colorVar}"` : ""} data-tooltip="${tpro().tooltipVar[vIdx].replace(/"/g, "&quot;")}">ⓘ</span>`
    : "";
  div.innerHTML = `<div class="graph-tag"><span>${titulo}${tipVar}</span></div>${infoM1}<div style="position:relative;height:460px;"><canvas id="${canvasId}"></canvas></div>`;
  container.appendChild(div);

  let tickStep = 25;
  let tickCb = (v) => (v === 0 ? "0" : v > 0 ? `+${v}` : `${v}`);
  let axisWidth = undefined;

  if (isC1) {
    tickCb = (v) => {
      if (v === 100) return `${t("objeto")}  100`;
      if (v === -100) return `${t("sujeto")}  100`;
      if (v === 0) return "0";
      return `${Math.abs(v)}`;
    };
    axisWidth = 110;
  }
  if (isF2) {
    tickStep = SENT_VALS[1][0] - SENT_VALS[0][0];
    tickCb = (v) => {
      const match = sentYLabels().find((s) => s.valor === Math.round(v));
      if (match) return `${match.label}  ${Math.abs(Math.round(v))}`;
      if (v === 0) return "0";
      return "";
    };
    axisWidth = 165;
  }
  if (isM1) {
    tickCb = (v) => {
      if (v === 100) return t("actividadLabel");
      if (v === -100) return t("descansoLabel");
      if (v === 0) return "0";
      return `${Math.abs(v)}`;
    };
    axisWidth = 90;
  }

  // Anotación de confianza dentro del gráfico
  const confianzaText = optsExtra?.confianzaText || "";

  if (charts[canvasId]) charts[canvasId].destroy();
  charts[canvasId] = new Chart(document.getElementById(canvasId).getContext("2d"), {
    type: "line",
    data: { labels: etiquetas, datasets },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        lineaHoy: { label: optsExtra?.labelHoy },
        lineaNorma: {
          valor: optsExtra?.norma,
          color: optsExtra?.normaColor,
        },
        solarBand: optsExtra?.solarBand || null,
        legend: {
          labels: {
            color: "#e2e2ee",
            font: { size: 9 },
            boxWidth: 12,
            filter: (item) => !item.text.startsWith("_") && !item.text.startsWith("~"),
          },
        },
        tooltip: {
          callbacks: {
            label: (ctx) => {
              const lbl = ctx.dataset.label?.replace(/^[~_]/, "") ?? "";
              return `${lbl}: ${ctx.parsed.y?.toFixed(1) ?? "—"}`;
            },
          },
        },
      },
      scales: {
        y: {
          min: -100,
          max: 100,
          grid: {
            color: (ctx) => {
              if (isF2) {
                if (ctx.tick?.value === 0) return "rgba(255,255,255,0.18)";
                // Línea sutil para cada sentimiento
                const isSent = sentYLabels().some(s => s.valor === Math.round(ctx.tick?.value));
                return isSent ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0)";
              }
              return (ctx.tick?.value ?? 1) === 0 ? "rgba(255,255,255,0.18)" : "#2a2a3a";
            },
            lineWidth: (ctx) => ((ctx.tick?.value ?? 1) === 0 ? 1.5 : 1),
          },
          afterBuildTicks:
            isF2 || isM1
              ? (axis) => {
                  if (isF2)
                    axis.ticks = [
                      { value: 0 },
                      ...sentYLabels().map((s) => ({ value: s.valor })),
                    ].sort((a, b) => b.value - a.value);
                  if (isM1)
                    axis.ticks = [100, 75, 50, 25, 0, -25, -50, -75, -100].map((v) => ({
                      value: v,
                    }));
                }
              : undefined,
          ticks: {
            color: "#e2e2ee",
            stepSize: tickStep,
            autoSkip: false,
            maxTicksLimit: undefined,
            font: { size: isF2 || isM1 || isC1 ? 9 : 10, family: "monospace" },
            callback: tickCb,
          },
          afterFit: axisWidth
            ? (scale) => {
                scale.width = axisWidth;
              }
            : undefined,
        },
        x: {
          ticks: {
            color: "#e2e2ee",
            maxRotation: 45,
            autoSkip: true,
            font: { size: 9 },
            callback: function (val, idx) {
              const cb = optsExtra?.xTickCb;
              // val puede ser índice numérico — convertir al label real
              const label = this.getLabelForValue(val);
              if (cb) return cb(label ?? val);
              return label ?? val;
            },
          },
        },
      },
    },
  });

  // Anotación de confianza dentro del canvas (esquina sup. derecha)
  if (confianzaText) {
    const canvas = document.getElementById(canvasId);
    const ctx2 = canvas.getContext("2d");
    // Dibujamos después del render
    setTimeout(() => {
      ctx2.save();
      ctx2.font = "10px monospace";
      ctx2.fillStyle = "rgba(255,255,255,0.35)";
      ctx2.textAlign = "right";
      ctx2.fillText(confianzaText, canvas.width - 10, 20);
      ctx2.restore();
    }, 50);
  }
}

// Agrega la línea de predicción atenuada por tramos + su banda a un array de
// datasets. Compartido entre el camino general (construirDatasets) y los
// caminos especiales (como la vista expandida de F2), para que TODOS los
// gráficos atenúen igual: por ancho de banda y por predictibilidad medida.
// Media histórica de una serie. Devuelve null si está cerca de cero — ahí el
// eje ya marca el centro correcto y una línea extra solo sería ruido.
function normaDe(serie) {
  if (!serie || serie.length < 14) return null;
  const mu = mean(serie);
  return Math.abs(mu) >= 8 ? mu : null;
}

// Variables cuya línea de predicción NO se dibuja: solo la banda.
// El criterio es medido, no estético. Backtest a 7 días sobre 10 semanas:
//   · F2 → acierta la dirección del día 69% de las veces (azar 50%) y predice
//     2% mejor que una línea plana. Su línea SÍ informa: hereda el ritmo
//     semanal de C1/F1 por el modelo relacional. Se dibuja.
//   · M2 → 53% de acierto direccional (azar) y 20% PEOR que la línea plana.
//     Dibujarla invitaría a seguir una trayectoria inexistente. Se oculta;
//     la banda y el texto de probabilidad dicen todo lo que se puede decir.
const SIN_LINEA_PREDICCION = [5];

function pushPrediccionAtenuada(datasets, indice, relleno, ancla, valoresPred, banda, color, labelPred) {
  const soloEventos = SIN_LINEA_PREDICCION.includes(indice);
  const anchoBanda = banda.map((b) => b.superior - b.inferior);
  const idxVar = _predIdxCache ? _predIdxCache.find((x) => x.v === indice) : null;
  // El factor es directamente la predictibilidad medida: una variable que
  // predice 20% se dibuja a ~20% de brillo. Sin piso alto — si no dice nada,
  // que no lo diga con firmeza.
  // El piso era 0.15 y el de abajo 0.12: una variable poco predecible salía
  // dibujada a 12% de opacidad, o sea casi invisible, y con banda ancha peor
  // todavía. Medido sobre 232 días: C2 quedaba en 0.21 y F2 en 0.28. La idea
  // de atenuar según lo que se sabe está bien, pero una línea que no se ve no
  // comunica incertidumbre, comunica nada. El piso sube a lo mínimo legible y
  // el orden entre variables se mantiene.
  const factorPred = idxVar ? clamp(idxVar.indice * 1.1, 0, 1) : 1;
  // Antes esto iba de 0.12 a 1, y una variable poco predecible salía dibujada
  // a 12% de opacidad: casi invisible, y con banda ancha peor. Medido sobre
  // 232 días, C2 quedaba en 0.21 y F2 en 0.28. Atenuar según lo que se sabe
  // está bien, pero una línea que no se ve no comunica incertidumbre:
  // no comunica nada. Ahora el mismo rango se mapea a 0.45–1, así que la
  // menos confiable sigue siendo la más tenue pero se ve.
  const OPAC_MIN = 0.45;
  const opacidadPunto = anchoBanda.map((a) => {
    const certezaBanda = clamp(1 - a / 80, 0, 1);
    const certeza = clamp(certezaBanda * factorPred, 0, 1);
    const op = OPAC_MIN + (1 - OPAC_MIN) * certeza;
    return Math.round(op * 255).toString(16).padStart(2, "0");
  });

  const nTramos = Math.min(6, Math.max(1, valoresPred.length));
  const largoTramo = Math.ceil(valoresPred.length / nTramos);
  // El ancla pega la línea punteada al último punto del histórico para que no
  // arranque flotando. Un usuario nuevo con todo en el mismo mes no tiene
  // histórico separado: ahí no hay ancla, y meter un null igual corría todos
  // los puntos una posición respecto de las etiquetas.
  const conAncla = ancla !== null && ancla !== undefined;
  const serieCompleta = conAncla
    ? [...relleno, ancla, ...valoresPred]
    : [...relleno, ...valoresPred];
  const baseIdx = relleno.length;
  const anchoAncla = conAncla ? 1 : 0;

  if (!soloEventos) {
    for (let t0 = 0; t0 < valoresPred.length; t0 += largoTramo) {
      const t1 = Math.min(t0 + largoTramo, valoresPred.length);
      const medio = Math.floor((t0 + t1 - 1) / 2);
      const opac = opacidadPunto[medio] || "ff";
      const desde = baseIdx + t0;
      const hasta = baseIdx + t1 - 1 + anchoAncla;
      const datos = serieCompleta.map((v, i) => (i >= desde && i <= hasta ? v : null));
      datasets.push({
        label: t0 === 0 ? labelPred : `_pred_${t0}`,
        data: datos,
        borderColor: color + opac,
        backgroundColor: "transparent",
        // Un poco más gruesa y con más tinta que hueco: a 0.45 de opacidad,
        // [6,4] sobre fondo claro se perdía igual.
        borderWidth: 2.5,
        borderDash: [7, 3],
        pointRadius: 0,
        tension: 0.3,
        spanGaps: false,
      });
    }
  }

  // Relleno más tenue cuando la banda es lo único que se muestra: tiene que
  // leerse como "la zona donde suele pasar todo", no como un bloque que compite
  // con los datos. Un contorno punteado le da forma sin peso.
  const relleno_ = soloEventos ? "14" : "1c";
  const contorno = soloEventos ? color + "55" : "transparent";
  datasets.push({
    label: soloEventos ? labelPred : "_banda_sup",
    data: conAncla
      ? [...relleno, ancla, ...banda.map((b) => b.superior)]
      : [...relleno, ...banda.map((b) => b.superior)],
    borderColor: contorno,
    backgroundColor: color + relleno_,
    borderWidth: soloEventos ? 1 : 0,
    borderDash: soloEventos ? [3, 4] : undefined,
    pointRadius: 0,
    fill: "+1",
    tension: 0.3,
  });
  datasets.push({
    label: "_banda_inf",
    data: conAncla
      ? [...relleno, ancla, ...banda.map((b) => b.inferior)]
      : [...relleno, ...banda.map((b) => b.inferior)],
    borderColor: contorno,
    backgroundColor: "transparent",
    borderWidth: soloEventos ? 1 : 0,
    borderDash: soloEventos ? [3, 4] : undefined,
    pointRadius: 0,
    tension: 0.3,
  });
}

function construirDatasets(indice, agrupado, resultado) {
  const color = COLORES[indice];
  const nombre = tNombre(indice);
  const datasets = [];
  const { etiquetasReales, etiquetasFut, valoresReales, valoresPred, tienePred } =
    agrupado;

  // Serie real
  datasets.push({
    label: nombre,
    data: valoresReales,
    borderColor: color,
    backgroundColor: "transparent",
    borderWidth: 2,
    pointRadius: 3,
    tension: 0.3,
  });

  if (!prediccionActiva || !resultado || !resultado.predicciones.length) return datasets;
  if (!valoresPred || !valoresPred.length) return datasets;

  // M2: la banda muestra el rango de eventos posibles (asimétrico según la
  // proporción ganancia/pérdida de esta persona), no un valor esperado.
  const std =
    indice === 5
      ? 8
      : Math.sqrt(mean(valoresReales.map((v) => (v - mean(valoresReales)) ** 2)));
  const banda =
    indice === 5
      ? calcularBandaM2(valoresPred, valoresReales)
      : indice === 3
        ? calcularBandaM2(valoresPred, valoresReales, F2_UMBRAL_CARGA)
        : calcularBanda(
          valoresPred,
          resultado.confianza,
          std,
          // Vista agrupada (semana o mes): los residuos tienen que ser los de
          // esos promedios. Si no se pueden armar, la banda sale sin calibrar
          // y la interfaz lo avisa, en vez de usar el error del día 1 para
          // una semana entera.
          residuosDeVista(resultado.residuos, agrupado.gruposVista),
        );
  // Un usuario nuevo puede tener todos sus registros dentro del mismo mes:
  // en vista mensual no queda ni un período puramente histórico, y
  // Array(-1) tiraba RangeError — el gráfico no se dibujaba. Sin histórico
  // no hay dónde anclar la línea punteada, así que arranca en su primer
  // valor en vez de pegarse al último registro.
  const hayHistorico = valoresReales.length > 0;
  const ancla = hayHistorico ? valoresReales[valoresReales.length - 1] : null;
  const relleno = Array(Math.max(0, valoresReales.length - 1)).fill(null);

  // Si modo promedio (tienePred existe), la predicción ya está mezclada en valoresReales
  // Solo agregar línea punteada si hay etiquetas futuras separadas
  if (etiquetasFut.length > 0) {
    // La línea se atenúa a medida que la banda se ensancha: el gráfico mismo
    // muestra dónde el modelo deja de saber, en vez de dibujar con la misma
    // firmeza el día 1 y el día 300.
    const anchoBanda = banda.map((b) => b.superior - b.inferior);
    // Dos cosas atenúan la línea, y son distintas:
    //  · la banda ancha → el modelo pierde precisión con el horizonte
    //  · la baja predictibilidad → esta variable dice poco SIEMPRE, aunque su
    //    banda sea angosta (el caso de F2 y M2: línea plana y firme que no
    //    afirma nada). Sin este factor, una serie chata se dibujaba opaca.
    const idxVar = _predIdxCache ? _predIdxCache.find((x) => x.v === indice) : null;
    const factorPred = idxVar ? clamp(0.35 + 0.65 * idxVar.indice, 0.35, 1) : 1;
    const opacidadPunto = anchoBanda.map((a) => {
      // ancho 0 → opaco · ancho ≥ 80 puntos de escala → muy tenue
      const certezaBanda = clamp(1 - a / 80, 0.15, 1);
      const certeza = clamp(certezaBanda * factorPred, 0.12, 1);
      return Math.round(certeza * 255).toString(16).padStart(2, "0");
    });
    pushPrediccionAtenuada(datasets, indice, relleno, ancla, valoresPred, banda, color, `${nombre} (${t("prediccion")})`);
  }

  return datasets;
}

// ─── Renderizado principal ────────────────────────────────────────────────

async function actualizarAnalisis() {
  const registros = obtenerRegistrosDiariosFiltrados();
  if (!registros.length) {
    mostrarSinDatos();
    return;
  }

  registros.sort((a, b) => new Date(a.ts) - new Date(b.ts));
  const fechas = registros.map((r) => localDateFromTs(r.ts));
  const scores = calcularScores(registros);

  const resolucion = document.getElementById("resolucion").value;
  // "Curva emocional" solo cambia algo con "Días" (todos los sentimientos o
  // el promedio del día en F2). Con semanas, meses o años las dos opciones
  // dibujaban exactamente lo mismo, y el desplegable se oculta: no puede
  // quedar un valor elegido antes, invisible, cambiando algo.
  const modoAgrup = resolucion === "day" ? document.getElementById("modoAgrupacion").value : "all_points";

  const ultimaFecha = fechas[fechas.length - 1];
  const horizonte = prediccionActiva ? getHorizonteDias(ultimaFecha) : 0;
  window.__ultimoHorizonte = horizonte > 0 ? horizonte : null;

  const fechasFut = [];
  for (let d = 1; d <= horizonte; d++) {
    const f = new Date(ultimaFecha);
    f.setDate(ultimaFecha.getDate() + d);
    fechasFut.push(f);
  }

  // Pipeline — todas las variables (M2 incluida) usan selección automática
  // de modelo (semanal / Fourier / media suavizada / relacional) validada
  // con los propios datos de cada variable.
  // Nota: M2 usaba un predictor probabilístico (predecirM2), pero el backtest
  // con 120 días mostró MAE 6.6 vs 2.2 del selector — 3× peor. Retirado.
  const resultados = scores.map((serie, i) => {
    if (horizonte > 0) return pipelineAuto(serie, horizonte, fechas, fechasFut, i, scores);
    // También sin predicción activa: la detección de ciclos necesita el
    // calendario. Con registros día por medio, sin fechas devolvía 7 días
    // donde el período real era 14.
    return pipeline(serie, horizonte, fechas);
  });

  // Suavizado M2 solo para visualización histórica — NO para la predicción
  const scoresViz = scores;

  // La predictibilidad medida se calcula ACÁ, antes de dibujar: los gráficos la
  // usan para atenuar la línea punteada de las variables que predicen poco.
  // (Antes se calculaba en actualizarEstadisticas, que corre después, así que
  //  el caché llegaba vacío y ninguna línea se atenuaba.)
  _predIdxCache = null;
  try {
    const nDias = fechas.length;
    if (prediccionActiva && horizonte > 0 && nDias >= 28) {
      _predIdxCache = calcularPredictibilidad(scores, fechas, nDias);
    }
  } catch (e) {
    _predIdxCache = null;
  }

  // Estado predicción
  const estadoDiv = document.getElementById("estadoPrediccion");
  if (prediccionActiva) {
    // La banda solo se puede calibrar con suficiente historial. Cuando no
    // alcanza se cae a la fórmula vieja, que no garantiza cobertura ninguna:
    // hay que decirlo, porque dibujada se ve igual de convincente.
    // Se agrupa igual que el gráfico y se pregunta por ESA banda. Antes
    // miraba los residuos diarios: podían estar todos calibrados y la banda
    // semanal dibujada ser orientativa, y el aviso no aparecía.
    // F2 y M2 dibujan el rango de eventos propios, no un intervalo
    // predictivo: preguntarles por la calibración de los residuos no tiene
    // sentido, ni para avisar ni para callarse. Se avisan aparte.
    const sinCalibrar = resultados.some((r, i) => {
      if (i === 3 || i === 5) return false;
      if (!r.predicciones || !r.predicciones.length) return true;
      let g = null;
      try {
        g = agrupar(fechas, scores[i], resolucion, modoAgrup, fechasFut, r.predicciones);
      } catch (e) {
        g = null;
      }
      const res = residuosDeVista(r.residuos, g ? g.gruposVista : null);
      return !res || (res.calibrado || []).some((x) => x === false);
    });
    // El motor sabía que no había podido validar el modelo, pero no se lo
    // contaba a nadie. Tres estados: validado, provisional (hay predicción
    // sin validar) e insuficiente (no hay predicción).
    const provisional = resultados.some(
      (r) => r.predicciones && r.predicciones.length && r.validado === false,
    );
    estadoDiv.innerHTML =
      horizonte > 0
        ? `🔮 ${horizonte} ${t("dias")} · ${[...new Set(resultados.map((r) => r.metodo))].join(", ")}` +
          (provisional
            ? `<br><span style="color:var(--accent);font-size:0.68rem">⚠ ${t("predProvisional")}</span>`
            : "") +
          (sinCalibrar
            ? `<br><span style="color:var(--dim);font-size:0.68rem">${t("bandaSinCalibrar")}</span>`
            : "") +
          (resultados.some((r, i) => (i === 3 || i === 5) && r.predicciones && r.predicciones.length)
            ? `<br><span style="color:var(--dim);font-size:0.68rem">${t("bandaEventos")}</span>`
            : "")
        : `⚠️ ${t("horizonteInvalido")}`;

    // Aviso cuando el horizonte es más corto que el período del eje: no hay
    // ningún período futuro completo que dibujar, y sin explicación el usuario
    // ve la predicción activada y nada nuevo en el gráfico.
    if (horizonte > 0 && resolucion !== "day") {
      const largoPeriodo = resolucion === "week" ? 7 : resolucion === "month" ? 30 : 365;
      if (horizonte < largoPeriodo) {
        const unidadH = resolucion === "week" ? t("periodoSemana")
          : resolucion === "month" ? t("periodoMes") : t("periodoAnio");
        estadoDiv.innerHTML +=
          `<div style="margin-top:0.5rem;color:var(--warn,#fbbf24);line-height:1.6;max-width:70ch">${t("horizonteCorto")(horizonte, unidadH)}</div>`;
      }
    }

    // Aviso de predicción plana por escala. Va acá, junto a los controles de
    // predicción, porque es donde el usuario está mirando cuando la ve plana.
    if (horizonte > 0 && resolucion !== "day" && modoAgrup === "all_points") {
      const muestraP = agrupar(
        fechas, scores[0], resolucion, modoAgrup, fechasFut,
        resultados[0]?.predicciones || null,
      );
      if (muestraP.valoresPred.length >= 2) {
        const sdArr = (arr) => {
          const mu = mean(arr);
          return Math.sqrt(mean(arr.map((x) => (x - mu) ** 2)));
        };
        const sdPred = sdArr(muestraP.valoresPred);
        const sdReal = sdArr(muestraP.valoresReales);
        if (sdReal > 0 && sdPred < sdReal * 0.25) {
          const rw = muestraP.valoresReales;
          const muW = mean(rw);
          let num = 0, den = 0;
          for (let i = 0; i < rw.length - 1; i++) num += (rw[i] - muW) * (rw[i + 1] - muW);
          for (let i = 0; i < rw.length; i++) den += (rw[i] - muW) ** 2;
          const acf = den > 0 ? num / den : 0;
          if (Math.abs(acf) < 0.25) {
            const unidad = resolucion === "week" ? t("periodoSemana")
              : resolucion === "month" ? t("periodoMes") : t("periodoAnio");
            estadoDiv.innerHTML +=
              `<div style="margin-top:0.5rem;font-style:italic;line-height:1.6;max-width:70ch">${t("prediccionPlana")(unidad)}</div>`;
          }
        }
      }
    }
  } else {
    estadoDiv.innerHTML = "";
  }

  // Label "hoy" para la línea vertical.
  // El período que contiene hoy puede haber quedado fusionado con la predicción
  // (la semana en curso tiene días registrados y días por venir). En ese caso la
  // línea debe ir en el último período PURAMENTE histórico, o queda dibujada al
  // final de todo, como si nada fuera futuro.
  let labelHoy = labelPeriodo(ultimaFecha, resolucion);
  // Vale para los dos modos de agrupación: desde que el modo promedio también
  // separa la predicción, su período en curso queda igualmente del lado futuro.
  if (prediccionActiva && horizonte > 0 && resolucion !== "day") {
    const muestra = agrupar(
      fechas, scores[0], resolucion, modoAgrup, fechasFut,
      resultados[0]?.predicciones || null,
    );
    const ultHist = muestra.etiquetasReales[muestra.etiquetasReales.length - 1];
    // Dos casos llevan al mismo lugar: que el período de hoy haya quedado del
    // lado de la predicción, o que se haya descartado por incompleto y ya no
    // esté en el eje. En ambos, la línea va al último período histórico.
    if (ultHist && !muestra.etiquetasReales.includes(labelHoy)) labelHoy = ultHist;
  }

  // Renderizar
  const container = document.getElementById("graficos-container");
  container.innerHTML = "";
  for (let id in charts) {
    if (charts[id]) charts[id].destroy();
  }
  charts = {};

  if (modoCombinado) {
    renderCombinado(
      scoresViz,
      fechas,
      fechasFut,
      resultados,
      resolucion,
      modoAgrup,
      horizonte,
      labelHoy,
    );
  } else {
    for (let i = 0; i < 6; i++) {
      const pred = resultados[i]?.predicciones || [];
      const agrupado = agrupar(
        fechas,
        scoresViz[i],
        resolucion,
        modoAgrup,
        horizonte > 0 ? fechasFut : null,
        horizonte > 0 ? pred : null,
      );

      // Etiquetas combinadas para el eje X
      const etiquetas = agrupado.etiquetas || [
        ...agrupado.etiquetasReales,
        ...agrupado.etiquetasFut,
      ];

      const ds = construirDatasets(i, agrupado, resultados[i]);

      // F2 (i=3): modo día → puntos reales por día + banda atracción/aversión
      //           otros modos → banda de oscilación (alto/bajo)
      if (i === 3) {
        const color = COLORES[3];
        if (resolucion === "day" && modoAgrup === "all_points") {
          const expandido = expandirF2(fechas, registros, scores[3]);

          // Banda: strip zwsp para lookup (labels expandidos pueden tener zwsp)
          const bandaLookup = new Map();
          fechas.forEach((f, fi) => {
            const key = formatDate(f);
            if (!bandaLookup.has(key)) {
              bandaLookup.set(key, {
                alto: scores._f2alto[fi],
                bajo: scores._f2bajo[fi],
              });
            }
          });
          const stripZwsp = (l) => l.replace(/\u200b/g, "");
          const bandaAltoExp = expandido.labels.map(
            (l) => bandaLookup.get(stripZwsp(l))?.alto ?? null,
          );
          const bandaBajoExp = expandido.labels.map(
            (l) => bandaLookup.get(stripZwsp(l))?.bajo ?? null,
          );

          const dsExpand = [
            {
              label: "_f2bajo",
              data: bandaBajoExp,
              borderColor: "transparent",
              backgroundColor: color + "18",
              borderWidth: 0,
              pointRadius: 0,
              tension: 0.4,
              fill: false,
            },
            {
              label: "_f2alto",
              data: bandaAltoExp,
              borderColor: "transparent",
              backgroundColor: color + "18",
              borderWidth: 0,
              pointRadius: 0,
              tension: 0.4,
              fill: "-1",
            },
            // Línea — se expande por sentimientos dentro del día (orden slot)
            {
              label: tNombre(3),
              data: expandido.valores,
              borderColor: color,
              backgroundColor: "transparent",
              borderWidth: 2,
              pointRadius: 3,
              tension: 0.3,
            },
          ];

          // Agregar predicción encima del scatter si está activa
          if (prediccionActiva && resultados[3]?.predicciones?.length) {
            const pred = resultados[3].predicciones;
            // Banda de eventos (picos propios), igual que en la vista normal
            const banda = calcularBandaM2(pred, scores[3], F2_UMBRAL_CARGA);
            const ancla = expandido.valores[expandido.valores.length - 1];
            const nReales = expandido.labels.length;
            const etFut = agrupado.etiquetasFut || [];
            if (etFut.length > 0) {
              const relleno = Array(Math.max(0, nReales - 1)).fill(null);
              pushPrediccionAtenuada(dsExpand, 3, relleno, ancla, pred, banda, color, `${tNombre(3)} (${t("prediccion")})`);
            }
          }

          renderGrafico(`graf-3`, tNombre(3), [...expandido.labels, ...(agrupado.etiquetasFut || [])], dsExpand, {
            labelHoy,
            confianzaText: resultados[3]?.confianzaText || "",
            norma: normaDe(scores[3]),
            normaColor: COLORES[3] + "55",
          });
          continue;
        }
        // Modo agregado: banda de oscilación
        const agrupAlto = agrupar(
          fechas,
          scores._f2alto,
          resolucion,
          modoAgrup,
          null,
          null,
        );
        const agrupBajo = agrupar(
          fechas,
          scores._f2bajo,
          resolucion,
          modoAgrup,
          null,
          null,
        );
        // El orden importa: fill "+1" rellena hacia el dataset SIGUIENTE. Con
        // bajo primero, la banda alta rellenaba hacia la línea de F2 y la mitad
        // de abajo (aversión) quedaba sin sombrear. Alto primero → rellena
        // hacia bajo, que es lo correcto.
        ds.unshift(
          {
            label: "_f2alto",
            data: agrupAlto.valoresReales,
            borderColor: color + "55",
            backgroundColor: color + "18",
            borderWidth: 1,
            borderDash: [2, 4],
            pointRadius: 0,
            tension: 0.4,
            fill: "+1",
          },
          {
            label: "_f2bajo",
            data: agrupBajo.valoresReales,
            borderColor: color + "55",
            backgroundColor: "transparent",
            borderWidth: 1,
            borderDash: [2, 4],
            pointRadius: 0,
            tension: 0.4,
            fill: false,
          },
        );
      }

      // C1 (i=0): inyectar banda Objeto(+) / Sujeto(-) usando % reales
      if (i === 0) {
        const color = COLORES[0];
        const agrupC1alto = agrupar(
          fechas,
          scores._c1alto,
          resolucion,
          modoAgrup,
          horizonte > 0 ? fechasFut : null,
          null,
        );
        const agrupC1bajo = agrupar(
          fechas,
          scores._c1bajo,
          resolucion,
          modoAgrup,
          horizonte > 0 ? fechasFut : null,
          null,
        );
        // Insertar banda al principio (detrás de la línea)
        ds.unshift(
          {
            label: "_c1alto",
            data: agrupC1alto.valoresReales,
            borderColor: "transparent",
            backgroundColor: color + "18",
            borderWidth: 0,
            pointRadius: 0,
            tension: 0.4,
            fill: false,
          },
          {
            label: "_c1bajo",
            data: agrupC1bajo.valoresReales,
            borderColor: "transparent",
            backgroundColor: color + "18",
            borderWidth: 0,
            pointRadius: 0,
            tension: 0.4,
            fill: "-1",
          },
        );
      }

      // C2 (i=1): banda positivo/negativo
      if (i === 1) {
        const color = COLORES[1];
        const agrupC2alto = agrupar(fechas, scores._c2alto, resolucion, modoAgrup, horizonte > 0 ? fechasFut : null, null);
        const agrupC2bajo = agrupar(fechas, scores._c2bajo, resolucion, modoAgrup, horizonte > 0 ? fechasFut : null, null);
        ds.unshift(
          { label: "_c2alto", data: agrupC2alto.valoresReales, borderColor: "transparent", backgroundColor: color + "18", borderWidth: 0, pointRadius: 0, tension: 0.4, fill: false },
          { label: "_c2bajo", data: agrupC2bajo.valoresReales, borderColor: "transparent", backgroundColor: color + "18", borderWidth: 0, pointRadius: 0, tension: 0.4, fill: "-1" },
        );
      }

      // F1 (i=2): banda expansión/concentración
      if (i === 2) {
        const color = COLORES[2];
        const agrupF1alto = agrupar(fechas, scores._f1alto, resolucion, modoAgrup, horizonte > 0 ? fechasFut : null, null);
        const agrupF1bajo = agrupar(fechas, scores._f1bajo, resolucion, modoAgrup, horizonte > 0 ? fechasFut : null, null);
        ds.unshift(
          { label: "_f1alto", data: agrupF1alto.valoresReales, borderColor: "transparent", backgroundColor: color + "18", borderWidth: 0, pointRadius: 0, tension: 0.4, fill: false },
          { label: "_f1bajo", data: agrupF1bajo.valoresReales, borderColor: "transparent", backgroundColor: color + "18", borderWidth: 0, pointRadius: 0, tension: 0.4, fill: "-1" },
        );
      }

      // M1 solar band handled below via plugin (see solarBand block)

      // TDZ fix: use let instead of const so continue statements above don't cause issues
      let confText = "";
      if (
        prediccionActiva &&
        resultados?.[i] &&
        resultados[i].metodo !== "insuficiente"
      ) {
        confText = nivelConfianza(resultados[i].confianza);
      }

      // M1 solar band: pass via solarBand plugin option instead of fill datasets
      if (i === 4 && _geoCache) {
        const solar = calcularBandaSolar(fechas, _geoCache);
        if (solar) {
          const color = COLORES[4];
          const agrupAlto = agrupar(
            fechas,
            solar.alto,
            resolucion,
            modoAgrup,
            horizonte > 0 ? fechasFut : null,
            null,
          );
          const agrupBajo = agrupar(
            fechas,
            solar.bajo,
            resolucion,
            modoAgrup,
            horizonte > 0 ? fechasFut : null,
            null,
          );
          renderGrafico(`graf-${i}`, tNombre(i), etiquetas, ds, {
            labelHoy,
            confianzaText: confText,
            norma: normaDe(scores[i]),
            normaColor: COLORES[i] + "55",
            solarBand: {
              alto: agrupAlto.valoresReales,
              bajo: agrupBajo.valoresReales,
              color,
            },
          });
          continue;
        }
      }

      renderGrafico(`graf-${i}`, tNombre(i), etiquetas, ds, {
        labelHoy,
        confianzaText: confText,
        norma: normaDe(scores[i]),
        normaColor: COLORES[i] + "55",
      });
    }
  }

  actualizarEstadisticas(
    registros,
    resultados,
    scores._variabilidad,
    scores[5],
    resolucion,
  );
}

function renderCombinado(
  scores,
  fechas,
  fechasFut,
  resultados,
  resolucion,
  modoAgrup,
  horizonte,
  labelHoy,
) {
  const checkboxes = ["combC1", "combC2", "combF1", "combF2", "combM1", "combM2"];
  const selec = checkboxes
    .map((id, i) => (document.getElementById(id)?.checked ? i : -1))
    .filter((i) => i >= 0);
  if (!selec.length) return;

  // Etiquetas base
  const agrup0 = agrupar(
    fechas,
    scores[selec[0]],
    resolucion,
    modoAgrup,
    horizonte > 0 ? fechasFut : null,
    horizonte > 0 ? resultados[selec[0]]?.predicciones : null,
  );
  const etiquetas = agrup0.etiquetas || [
    ...agrup0.etiquetasReales,
    ...agrup0.etiquetasFut,
  ];

  const datasets = [];
  const valoresPorSerie = [];

  for (const i of selec) {
    const pred = resultados[i]?.predicciones || [];
    const agrupado = agrupar(
      fechas,
      scores[i],
      resolucion,
      modoAgrup,
      horizonte > 0 ? fechasFut : null,
      horizonte > 0 ? pred : null,
    );
    valoresPorSerie.push({ indice: i, valores: agrupado.valoresReales });
    const ds = construirDatasets(i, agrupado, resultados[i]);
    datasets.push(...ds.filter((d) => !d.label.startsWith("_")));
  }

  renderGrafico("graf-combinado", t("combinados"), etiquetas, datasets, { labelHoy });
}

// ─── Estadísticas ──────────────────────────────────────────────────────────

// Umbral de movimiento material y de incidente destacado
const M2_UMBRAL_MOV = 5;
const M2_UMBRAL_DESTACADO = 15;
// F2 se comporta igual que M2: no oscila, puntúa. La mayoría de los días queda
// cerca de la calma y aparecen picos sueltos. Por eso recibe el mismo trato:
// banda construida con sus propios picos, no un cono de confianza genérico.
const F2_UMBRAL_CARGA = 15;
const F2_UMBRAL_PICO = 40;

// Frecuencia y probabilidad de picos emocionales — hermano de calcularRiesgoM2.
// F2 no se predice como curva sino como eventos: cuántos días traen carga
// marcada, de qué lado, y con qué probabilidad aparece un pico.
function calcularRiesgoF2(serieF2) {
  const n = serieF2.length;
  if (n < 14) return null;
  const arriba = serieF2.filter((v) => v > F2_UMBRAL_CARGA).length;
  const abajo = serieF2.filter((v) => v < -F2_UMBRAL_CARGA).length;
  const nEventos = arriba + abajo;
  if (nEventos === 0) return null;
  const pCarga = nEventos / n;

  const picos = serieF2.filter((v) => Math.abs(v) > F2_UMBRAL_PICO).length;
  const pPico = picos / n;

  // Composición día a día solo si los eventos no se agrupan
  const ev = serieF2.map((v) => (Math.abs(v) > F2_UMBRAL_CARGA ? 1 : 0));
  const muEv = mean(ev);
  let num = 0, den = 0;
  for (let i = 0; i < n - 1; i++) num += (ev[i] - muEv) * (ev[i + 1] - muEv);
  for (let i = 0; i < n; i++) den += (ev[i] - muEv) ** 2;
  const independientes = den > 0 ? Math.abs(num / den) < 0.25 : true;

  const propArriba = (arriba + 1) / (nEventos + 2); // Laplace
  const margenProp = Math.round(
    1.96 * Math.sqrt((propArriba * (1 - propArriba)) / nEventos) * 100,
  );

  return {
    nEventos, arriba, abajo, pCarga, picos, pPico,
    propArriba, margenProp,
    pPicoEn: (dias) =>
      independientes && picos > 0 ? 1 - Math.pow(1 - pPico, Math.max(1, dias)) : null,
    nivel: pCarga < 0.15 ? "bajo" : pCarga < 0.35 ? "medio" : "alto",
  };
}

function calcularRiesgoM2(serieM2) {
  const n = serieM2.length;
  if (n < 14) return null;
  // Frecuencias base observadas (umbral fijo: movimiento significativo = |M2| > 5)
  // Nota: la versión anterior usaba el percentil 85 de los saltos como umbral,
  // lo que garantizaba ~15%/día de "eventos" por definición — circular.
  const UMBRAL = M2_UMBRAL_MOV;
  const diasGanancia = serieM2.filter((v) => v > UMBRAL).length;
  const diasPerdida = serieM2.filter((v) => v < -UMBRAL).length;
  const pGanancia = diasGanancia / n;
  const pPerdida = diasPerdida / n;
  const pMov = pGanancia + pPerdida;
  const esperado30 = pMov * 30;
  const nivel = pMov < 0.15 ? "bajo" : pMov < 0.35 ? "medio" : "alto";

  // Probabilidad de un incidente destacado. Componer día a día es válido solo
  // si los eventos no se agrupan; se verifica con la autocorrelación en lag 1.
  const destacados = serieM2.filter((v) => Math.abs(v) > M2_UMBRAL_DESTACADO).length;
  const pDest = destacados / n;
  const ev = serieM2.map((v) => (Math.abs(v) > UMBRAL ? 1 : 0));
  const muEv = mean(ev);
  let num = 0, den = 0;
  for (let i = 0; i < n - 1; i++) num += (ev[i] - muEv) * (ev[i + 1] - muEv);
  for (let i = 0; i < n; i++) den += (ev[i] - muEv) ** 2;
  const acfEv = den > 0 ? num / den : 0;
  const independientes = Math.abs(acfEv) < 0.25;

  // Proporción ganancia/pérdida entre los eventos, con su margen de error
  const nEventos = diasGanancia + diasPerdida;
  const propGan = nEventos > 0 ? diasGanancia / nEventos : 0.5;
  // Error estándar de una proporción → margen al 95%
  const margenProp = nEventos > 0
    ? Math.round(1.96 * Math.sqrt((propGan * (1 - propGan)) / nEventos) * 100)
    : 50;

  const p80 = (arr) => {
    if (!arr.length) return 0;
    const s = arr.map(Math.abs).sort((a, b) => a - b);
    return s[Math.min(s.length - 1, Math.floor(s.length * 0.8))];
  };
  const magGan = p80(serieM2.filter((v) => v > UMBRAL));
  const magPer = p80(serieM2.filter((v) => v < -UMBRAL));

  return {
    pGanancia, pPerdida, pMov, esperado30, nivel,
    nEventos, propGan, margenProp, magGan, magPer,
    destacados,
    pDest,
    pDestEn: (dias) =>
      independientes && destacados > 0 ? 1 - Math.pow(1 - pDest, Math.max(1, dias)) : null,
  };
}

// Días que abarca la predicción activa. Los textos de probabilidad de F2 y M2
// se calculan sobre este número, no sobre 7 fijo: si el usuario pide un mes,
// la probabilidad tiene que ser la de un mes.
function horizonteActivo() {
  try {
    const res = window.__ultimoHorizonte;
    if (typeof res === "number" && res > 0) return res;
  } catch (e) {
    /* sin horizonte */
  }
  return 7;
}

// Compara los últimos 14 días con el historial completo y devuelve la variable
// que más se aleja de su propia norma, medida en desvíos estándar de esa misma
// persona. No usa el cero como referencia: usa el centro de gravedad de cada
// uno, así funciona igual para alguien con línea base alta o baja.
const RECIENTE_DIAS = 14;
const RECIENTE_UMBRAL_Z = 0.5;

function calcularDesvioReciente(registros) {
  const n = registros.length;
  if (n < RECIENTE_DIAS * 2) return null;
  let scores;
  try {
    scores = calcularScores(registros);
  } catch (e) {
    return null;
  }

  let mejor = null;
  for (let v = 0; v < 6; v++) {
    const serie = scores[v];
    const mu = mean(serie);
    const sd = Math.sqrt(mean(serie.map((x) => (x - mu) ** 2)));
    if (!sd || sd < 1) continue;
    const reciente = mean(serie.slice(-RECIENTE_DIAS));
    const z = (reciente - mu) / sd;
    if (!mejor || Math.abs(z) > Math.abs(mejor.z)) {
      mejor = { v, z, delta: reciente - mu };
    }
  }
  if (!mejor) return null;

  const P = tpro();
  if (Math.abs(mejor.z) < RECIENTE_UMBRAL_Z) {
    return { texto: t("recienteEnNorma"), z: mejor.z, delta: mejor.delta, v: mejor.v };
  }
  const nombre = (P.nombresVar && P.nombresVar[mejor.v]) || nombresVar()[mejor.v];
  const dir = mejor.z > 0 ? t("recienteArriba") : t("recienteAbajo");
  return {
    texto: `${nombre} ${dir}`,
    z: mejor.z,
    delta: mejor.delta,
  };
}

function actualizarEstadisticas(
  registros,
  resultados,
  variabilidad,
  serieM2,
  resolucion,
) {
  const n = registros.length;
  const fechas = registros.map((r) => localDateFromTs(r.ts));
  const avg = (key) => (registros.reduce((s, r) => s + (r[key] || 0), 0) / n).toFixed(1);
  const varMedia = variabilidad ? mean(variabilidad).toFixed(1) : "0";

  // Período según resolución
  let periodoCount, periodoLabel;
  if (!resolucion || resolucion === "day") {
    periodoCount = n;
    periodoLabel = t("registros");
  } else {
    const claves = { week: "semanas", month: "meses", year: "anios" };
    periodoLabel = t(claves[resolucion] || "registros");
    periodoCount = new Set(fechas.map((f) => labelPeriodo(f, resolucion))).size;
  }

  const p = t("prom");
  let html = `<strong>📅 ${periodoCount} ${periodoLabel}</strong> · `;
  html += `🛌 ${t("sueno")} ${p}: ${avg("sueno")}h · ⚡ ${t("actividad")} ${p}: ${avg("actividad")}h · `;
  // Días con estado: cuánto material aprovechable hay
  let conEstado = 0;
  try {
    const sc = calcularScores(registros);
    const coh = calcularCoherencia(sc);
    conEstado = coh.conteo ? Object.values(coh.conteo).reduce((a, b) => a + b, 0) : 0;
  } catch (e) {
    conEstado = 0;
  }
  html += `✦ ${t("statConEstado")}: ${conEstado}/${n}`;

  // Cómo viene el período reciente contra el propio historial. Se reporta la
  // variable que MÁS se desvía de su norma, en desvíos estándar propios: así el
  // dato no depende de dónde esté el cero de cada persona ni se convierte en
  // una calificación global del tipo "X% de días negativos".
  const desvio = calcularDesvioReciente(registros);
  if (desvio) {
    html += ` · 📈 ${t("statReciente")}: ${desvio.texto}`;
  }

  if (prediccionActiva && resultados) {
    // ── Aviso si se proyecta más allá de lo que los datos soportan ──
    // Regla: no más de la mitad de los días registrados.
    const horizontePedido = resultados[0]?.predicciones?.length || 0;
    // periodoCount son PERÍODOS (semanas, meses), no días. Usarlo como si
    // fueran días daba "30 días con 25 registrados" cuando había 170.
    const diasRegistrados = registros.length;
    const sugerido = Math.floor(diasRegistrados / 2);
    if (horizontePedido > sugerido && sugerido > 0) {
      html += `<br><br><span class="pro-exceso">${tpro().horizonteExcesivo(horizontePedido, diasRegistrados, sugerido)}</span>`;
    }

    // ── Fecha puntual: resumen de ese día en vez de leer la curva ──
    const tipoHor = document.getElementById("tipoHorizonte")?.value;
    if (tipoHor === "custom" && horizontePedido > 0) {
      const inputF = document.getElementById("fechaPrediccion")?.value;
      if (inputF) {
        const fObj = new Date(inputF + "T12:00:00");
        if (!isNaN(fObj)) {
          const diasSem = idioma === "en"
            ? ["Sunday","Monday","Tuesday","Wednesday","Thursday","Friday","Saturday"]
            : ["domingo","lunes","martes","miércoles","jueves","viernes","sábado"];
          const idx = horizontePedido - 1;
          html += `<br><br><strong>${tpro().diaPuntualTitulo(
            fObj.toLocaleDateString(idioma === "en" ? "en-US" : "es-AR"),
            diasSem[fObj.getDay()],
          )}</strong><br>`;
          html += `<span style="color:var(--dim);font-size:0.9em">${tpro().diaPuntualIntro(horizontePedido)}</span><br>`;
          const scoresDP = calcularScores(registros);
          resultados.forEach((r, i) => {
            if (r.metodo === "insuficiente" || !r.predicciones || r.predicciones[idx] === undefined) return;
            const v = r.predicciones[idx];
            const serieV = scoresDP[i] || [];
            const muV = serieV.length ? mean(serieV) : 0;
            const stdV = serieV.length
              ? Math.sqrt(mean(serieV.map((x) => (x - muV) ** 2)))
              : 10;
            const b = (i === 5
              ? calcularBandaM2(r.predicciones, serieV)
              : calcularBanda(r.predicciones, r.confianza, stdV, r.residuos))[idx];
            html += `<span style="color:${COLORES[i]}">${tpro().diaPuntualVar(
              tNombre(i), v.toFixed(0), b.inferior.toFixed(0), b.superior.toFixed(0),
            )}</span><br>`;
          });
        }
      }
    }

    html += `<br><br><strong>${t("analisisCiclos")}:</strong><br>`;
    // Índice de predictibilidad medido por backtest — la misma fuente que usa
    // el análisis pro, para que ambos digan lo mismo. Si no se puede calcular
    // (pocos días), se cae a la confianza que el modelo se auto-asigna.
    let predIdx = _predIdxCache;
    let scoresParaResumen = null;
    try {
      scoresParaResumen = calcularScores(registros);
    } catch (e) {
      scoresParaResumen = null;
    }
    if (!predIdx) {
      try {
        const regsPI = obtenerRegistrosDiariosFiltrados();
        regsPI.sort((a, b) => new Date(a.ts) - new Date(b.ts));
        if (regsPI.length >= 28) {
          const scoresPI = calcularScores(regsPI);
          const fechasPI = regsPI.map((x) => localDateFromTs(x.ts));
          predIdx = calcularPredictibilidad(scoresPI, fechasPI, regsPI.length);
          _predIdxCache = predIdx;
        }
      } catch (e) {
        predIdx = null;
      }
    }
    resultados.forEach((r, i) => {
      if (r.metodo === "insuficiente") return;
      const medido = predIdx ? predIdx.find((x) => x.v === i) : null;
      // `null * 100` es 0 en JavaScript, así que "no se pudo medir" llegaba al
      // resumen como "patrón débil": el análisis PRO lo decía bien y el
      // resumen lo contradecía. Si no hay evidencia, acá tampoco se dibuja
      // una barra.
      if (medido && (medido.sinEvidencia || medido.indice === null)) {
        html += `<span style="color:${COLORES[i]};font-weight:bold">${tNombre(i)}</span>: `;
        html += `<em style="color:var(--dim)">${t("predNoMedida")}</em><br>`;
        return;
      }
      const valor = medido ? medido.indice : r.confianza;
      const pct = Math.round((Number.isFinite(valor) ? valor : 0) * 100);
      const bar =
        "█".repeat(Math.round(pct / 10)) + "░".repeat(10 - Math.round(pct / 10));

      // F2: igual que M2, se describe por eventos y no por confianza de onda
      if (i === 3) {
        const sF2 = scoresParaResumen ? scoresParaResumen[3] : null;
        const rF2 = sF2 ? calcularRiesgoF2(sF2) : null;
        if (rF2) {
          const colorF =
            rF2.nivel === "alto" ? "#f87171" : rF2.nivel === "medio" ? "#fbbf24" : "#34d399";
          html += `<span style="color:${COLORES[i]};font-weight:bold">${tNombre(i)}</span>: `;
          html += `${tpro().f2Carga}: <span style="color:${colorF}">${({bajo:{es:'baja',en:'low'},medio:{es:'media',en:'medium'},alto:{es:'alta',en:'high'}})[rF2.nivel]?.[idioma] || rF2.nivel}</span>`;
          html += tpro().f2Linea(
            Math.round(rF2.pCarga * 100),
            Math.round(rF2.propArriba * 100),
            Math.round((1 - rF2.propArriba) * 100),
          );
          const diasF2 = horizonteActivo();
          const pF2 = rF2.pPicoEn(diasF2);
          if (pF2 !== null) {
            html += tpro().f2Pico(Math.round(pF2 * 100), rF2.picos, diasF2);
          }
          html += "<br>";
          return;
        }
      }

      if (i === 5 && serieM2) {
        // M2: mostrar riesgo de evento en lugar de confianza de onda
        const riesgo = calcularRiesgoM2(serieM2);
        if (riesgo) {
          const color =
            riesgo.nivel === "alto"
              ? "#f87171"
              : riesgo.nivel === "medio"
                ? "#fbbf24"
                : "#34d399";
          html += `<span style="color:${COLORES[i]};font-weight:bold">${tNombre(i)}</span>: `;
          html += `${tpro().m2Movimiento}: <span style="color:${color}">${({bajo:{es:'bajo',en:'low'},medio:{es:'medio',en:'medium'},alto:{es:'alto',en:'high'}})[riesgo.nivel]?.[idioma] || riesgo.nivel}</span>`;
          html += tpro().m2Linea(Math.round(riesgo.pMov * 100), Math.round(riesgo.pGanancia * 100), Math.round(riesgo.pPerdida * 100), riesgo.esperado30.toFixed(0));
          const diasM2 = horizonteActivo();
          const pM2 = riesgo.pDestEn(diasM2);
          if (pM2 !== null) {
            html += tpro().m2Destacado(Math.round(pM2 * 100), diasM2);
          }
          if (riesgo.nEventos >= 6) {
            html += tpro().m2Proporcion(
              Math.round(riesgo.propGan * 100),
              Math.round((1 - riesgo.propGan) * 100),
              riesgo.nEventos,
              riesgo.margenProp,
            );
            html += tpro().m2Banda(riesgo.magGan.toFixed(0), riesgo.magPer.toFixed(0));
          }
          html += "<br>";
        }
        return;
      }

      const periodo = r.periodo
        ? ` · ${t("periodoEst")}: ~${r.periodo} ${t("dias")}`
        : "";
      html += `<span style="color:${COLORES[i]};font-weight:bold">${tNombre(i)}</span>: `;
      html += `${bar} ${nivelConfianza(valor)}${periodo}<br>`;
    });
  }

  document.getElementById("stats-resumen").innerHTML = html;
}

// ─── Controles ─────────────────────────────────────────────────────────────

function getHorizonteDias(ultimaFecha) {
  const tipo = document.getElementById("tipoHorizonte").value;
  if (tipo === "week") return 7;
  if (tipo === "month") return 30;
  if (tipo === "year") return 365;
  if (tipo === "custom") {
    const f = new Date(document.getElementById("fechaPrediccion").value);
    if (isNaN(f) || f <= ultimaFecha) return 0;
    return Math.ceil((f - ultimaFecha) / 864e5);
  }
  return 0;
}

function togglePrediccion() {
  prediccionActiva = !prediccionActiva;
  const btn = document.getElementById("btnAplicarPrediccion");
  btn.textContent = prediccionActiva ? t("desactivarPred") : t("activarPred");
  btn.style.borderColor = prediccionActiva ? "var(--accent)" : "";
  btn.style.color = prediccionActiva ? "var(--accent)" : "";
  actualizarAnalisis();
}

function setModoCombinado(v) {
  modoCombinado = v;
  actualizarAnalisis();
}

function mostrarSinDatos() {
  for (let id in charts) if (charts[id]) charts[id].destroy();
  charts = {};
  document.getElementById("graficos-container").innerHTML =
    `<div style="text-align:center;padding:2rem;color:var(--dim);">${t("sinDatos")}</div>`;
  document.getElementById("stats-resumen").innerHTML = "";
}

function abrirAnalisis() {
  const modal = document.getElementById("modal-analisis");
  if (!modal) return;
  modal.style.display = "block";
  const registros = obtenerRegistros();
  if (registros.length) {
    const fechas = registros.map((r) => localDateFromTs(r.ts));
    document.getElementById("fechaDesde").value = formatDate(
      new Date(Math.min(...fechas)),
    );
    document.getElementById("fechaHasta").value = formatDate(
      new Date(Math.max(...fechas)),
    );
  }
  document.getElementById("tipoHorizonte").onchange = () => {
    document.getElementById("fechaPrediccion").style.display =
      document.getElementById("tipoHorizonte").value === "custom"
        ? "inline-block"
        : "none";
  };
  // La curva emocional se elige solo con "Días": aparece y desaparece al
  // cambiar los períodos, antes de apretar "actualizar".
  const res = document.getElementById("resolucion");
  res.onchange = mostrarCtrlCurva;
  mostrarCtrlCurva();
  actualizarAnalisis();
}

function mostrarCtrlCurva() {
  const ctrl = document.getElementById("ctrlCurvaEmocional"), res = document.getElementById("resolucion");
  if (ctrl && res) ctrl.style.display = res.value === "day" ? "" : "none";
}

function cerrarAnalisis() {
  const modal = document.getElementById("modal-analisis");
  if (modal) modal.style.display = "none";
}

// ─── BANDA SOLAR M1 ────────────────────────────────────────────────────────
const GEO_KEY = "ciclos_geo";
function obtenerGeo() {
  try {
    return JSON.parse(localStorage.getItem(GEO_KEY) || "null");
  } catch {
    return null;
  }
}
function guardarGeo(lat, lng, fuente) {
  try {
    localStorage.setItem(GEO_KEY, JSON.stringify({ lat, lng, fuente }));
  } catch {}
}

function solicitarGeolocalizacion(callback) {
  const geo = obtenerGeo();
  if (geo) {
    callback(geo);
    return;
  }
  if (navigator.geolocation) {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        guardarGeo(lat, lng, "gps");
        callback({ lat, lng, fuente: "gps" });
      },
      () => {
        const coords = tzToCoords(Intl.DateTimeFormat().resolvedOptions().timeZone);
        guardarGeo(coords.lat, coords.lng, "timezone");
        callback({ ...coords, fuente: "timezone" });
      },
      { timeout: 5000 },
    );
  } else {
    const coords = tzToCoords(Intl.DateTimeFormat().resolvedOptions().timeZone);
    guardarGeo(coords.lat, coords.lng, "timezone");
    callback({ ...coords, fuente: "timezone" });
  }
}

function tzToCoords(tz) {
  const map = {
    "America/Buenos_Aires": { lat: -34.6, lng: -58.4 },
    "America/Argentina/Buenos_Aires": { lat: -34.6, lng: -58.4 },
    "America/Sao_Paulo": { lat: -23.5, lng: -46.6 },
    "America/Santiago": { lat: -33.5, lng: -70.7 },
    "America/Bogota": { lat: 4.7, lng: -74.1 },
    "America/Lima": { lat: -12.0, lng: -77.0 },
    "America/Mexico_City": { lat: 19.4, lng: -99.1 },
    "America/New_York": { lat: 40.7, lng: -74.0 },
    "America/Chicago": { lat: 41.9, lng: -87.6 },
    "America/Denver": { lat: 39.7, lng: -104.9 },
    "America/Los_Angeles": { lat: 34.1, lng: -118.2 },
    "Europe/Madrid": { lat: 40.4, lng: -3.7 },
    "Europe/London": { lat: 51.5, lng: -0.1 },
    "Europe/Paris": { lat: 48.9, lng: 2.3 },
    "Europe/Berlin": { lat: 52.5, lng: 13.4 },
    "Asia/Tokyo": { lat: 35.7, lng: 139.7 },
    "Asia/Shanghai": { lat: 31.2, lng: 121.5 },
    "Australia/Sydney": { lat: -33.9, lng: 151.2 },
  };
  return map[tz] || { lat: 0, lng: 0 };
}

function calcularSolFecha(fecha, lat, lng) {
  // Spencer 1971 — ±0.3° accuracy, proven correct for all latitudes
  const D2R = Math.PI / 180;
  const start = new Date(fecha.getFullYear(), 0, 1);
  const doy = Math.floor((fecha - start) / 86400000) + 1;
  const B = D2R * (360 / 365) * (doy - 81);
  const decl = 23.45 * Math.sin(B);
  const cosH = -Math.tan(lat * D2R) * Math.tan(decl * D2R);
  if (cosH >= 1) return { horasLuz: 0 }; // polar night
  if (cosH <= -1) return { horasLuz: 24 }; // midnight sun
  const horasLuz = (2 / 15) * Math.acos(cosH) * (180 / Math.PI);
  return { horasLuz: Math.min(24, Math.max(0, horasLuz)) };
}

// Retorna { alto[], bajo[] } — luz en zona positiva, oscuridad en zona negativa
function calcularBandaSolar(fechas, geo) {
  if (!geo) return null;
  const alto = [],
    bajo = [];
  for (const f of fechas) {
    const { horasLuz } = calcularSolFecha(f, geo.lat, geo.lng);
    alto.push((horasLuz / 24) * 100);
    bajo.push(-((24 - horasLuz) / 24) * 100);
  }
  return { alto, bajo };
}

let _geoCache = obtenerGeo();
solicitarGeolocalizacion((geo) => {
  _geoCache = geo;
});

// ─── ANÁLISIS PRO ──────────────────────────────────────────────────────────
// Bloque 1: Changepoints (CUSUM media + rolling varianza)
// Bloque 2: Cross-correlación guiada por hipótesis
// Bloque 3: Capa de plantillas interpretables
// Mínimos: changepoints ≥45, cross-corr ≥21
// Cache: lastProcessedTs + N_records en localStorage

const PRO_CACHE_KEY = "ciclos_pro_cache";
const PRO_CACHE_VERSION = "170"; // v170: el retrato no muestra "lo que fue cambiando" si no cambió nada

// La cantidad de registros y la fecha del último no alcanzan para notar un
// cambio: al reescribir un día ya guardado, script.js conserva el timestamp
// original a propósito, así que n y lastTs quedan idénticos y la caché
// devolvía el análisis viejo. Esto es una huella del contenido (FNV-1a de 32
// bits), que además cubre los cambios de filtro de fechas.
function huellaRegistros(registros) {
  const s = JSON.stringify(registros);
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return (h >>> 0).toString(36) + "." + s.length.toString(36);
}

function proGetCache() {
  try {
    const c = JSON.parse(localStorage.getItem(PRO_CACHE_KEY) || "null");
    if (!c || c.version !== PRO_CACHE_VERSION) return null;
    return c;
  } catch {
    return null;
  }
}
function proSetCache(data) {
  try {
    localStorage.setItem(
      PRO_CACHE_KEY,
      JSON.stringify({ ...data, version: PRO_CACHE_VERSION }),
    );
  } catch {}
}

// ── Changepoints ────────────────────────────────────────────────────────────
// CUSUM para cambio de media + rolling std para cambio de varianza
function detectarChangepoints(serie, opts = {}) {
  const { umbralMedia = 3.0, ventanaVar = 7, umbralVar = 2.0, minGap = 5 } = opts;
  const n = serie.length;
  if (n < 10) return [];

  const mu = serie.reduce((a, b) => a + b, 0) / n;
  const sigma = Math.sqrt(serie.reduce((a, b) => a + (b - mu) ** 2, 0) / n) || 1;

  const changepoints = [];
  let cusumPos = 0,
    cusumNeg = 0;
  const k = sigma * 0.5; // allowance
  const h = sigma * umbralMedia; // threshold

  // Rolling std baseline (primera mitad)
  const mitad = Math.floor(n / 2);
  const stdBaseline = (() => {
    const sub = serie.slice(0, mitad);
    const m = sub.reduce((a, b) => a + b, 0) / sub.length;
    return Math.sqrt(sub.reduce((a, b) => a + (b - m) ** 2, 0) / sub.length) || 1;
  })();

  let lastCp = -minGap;

  for (let i = 1; i < n; i++) {
    const x = serie[i];
    cusumPos = Math.max(0, cusumPos + (x - mu) - k);
    cusumNeg = Math.max(0, cusumNeg - (x - mu) - k);

    // Cambio de media
    if ((cusumPos > h || cusumNeg > h) && i - lastCp >= minGap) {
      changepoints.push({ idx: i, tipo: "media", dir: cusumPos > h ? "+" : "-" });
      cusumPos = 0;
      cusumNeg = 0;
      lastCp = i;
    }

    // Cambio de varianza (rolling std en ventana)
    if (i >= ventanaVar) {
      const ventana = serie.slice(i - ventanaVar, i);
      const mV = ventana.reduce((a, b) => a + b, 0) / ventanaVar;
      const stdV = Math.sqrt(ventana.reduce((a, b) => a + (b - mV) ** 2, 0) / ventanaVar);
      const ratio = stdV / stdBaseline;
      if (ratio > umbralVar && i - lastCp >= minGap) {
        changepoints.push({ idx: i, tipo: "varianza", ratio: +ratio.toFixed(2) });
        lastCp = i;
      }
    }
  }
  return changepoints;
}

// ── Cross-correlación guiada ────────────────────────────────────────────────
// Pares con hipótesis: [fuente, destino, descripcion]
const CROSS_HIPOTESIS = [
  [0, 3, "C1 → F2"],
  [1, 2, "C2 → F1"],
  [2, 4, "F1 → M1"],
  [3, 4, "F2 → M1"],
  [4, 1, "M1 → C2"],
  [5, 0, "M2 → C1"],
  [5, 1, "M2 → C2"],
];

// Correlación cruzada por CALENDARIO. Antes el desfase se contaba en
// registros: con días sin anotar, "lag 5" eran 5 anotaciones, no 5 días.
// Medido sobre una relación real de 5 días con 40% de huecos, el motor
// informaba 3 días; con 20% de huecos ya acertaba 1 de 20 veces. Acá cada
// par es (día d, día d+lag) del calendario, y los días que faltan no entran.
const MIN_PARES_CROSS = 20;
function crossCorrCal(calA, calB, lag) {
  const n = Math.min(calA.length, calB.length);
  let na = 0, sa = 0, sb = 0;
  const xs = [], ys = [];
  for (let i = 0; i + lag < n; i++) {
    const x = calA[i], y = calB[i + lag];
    if (!Number.isFinite(x) || !Number.isFinite(y)) continue;
    xs.push(x); ys.push(y); na++;
  }
  if (na < MIN_PARES_CROSS) return { r: 0, pares: na };
  const ma = xs.reduce((p, v) => p + v, 0) / na;
  const mb = ys.reduce((p, v) => p + v, 0) / na;
  let num = 0;
  for (let i = 0; i < na; i++) {
    const da = xs[i] - ma, db = ys[i] - mb;
    num += da * db; sa += da * da; sb += db * db;
  }
  return { r: sa * sb === 0 ? 0 : num / Math.sqrt(sa * sb), pares: na };
}

// El nulo rota el calendario entero, huecos incluidos: así la serie rotada
// conserva el mismo patrón de días sin anotar que la real, y el nulo no sale
// más limpio que los datos.
function nullCrossCorrCal(calA, calB, maxLag) {
  const n = Math.min(calA.length, calB.length);
  const rotar = (x, k) => x.slice(k).concat(x.slice(0, k));
  const picoDe = (x, y) => {
    let m = 0;
    for (let lag = 1; lag <= Math.min(maxLag, x.length - 5); lag++) {
      const { r } = crossCorrCal(x, y, lag);
      if (Math.abs(r) > Math.abs(m)) m = r;
    }
    return Math.abs(m);
  };
  const nulos = [];
  for (let k = maxLag + 1; k < n - maxLag; k++) nulos.push(picoDe(calA, rotar(calB, k)));
  return nulos;
}

function crossCorr(a, b, lag) {
  const n = Math.min(a.length, b.length) - lag;
  if (n < 5) return 0;
  const ax = a.slice(0, n),
    bx = b.slice(lag, lag + n);
  const ma = ax.reduce((s, v) => s + v, 0) / n;
  const mb = bx.reduce((s, v) => s + v, 0) / n;
  let num = 0,
    sa = 0,
    sb = 0;
  for (let i = 0; i < n; i++) {
    const da = ax[i] - ma,
      db = bx[i] - mb;
    num += da * db;
    sa += da * da;
    sb += db * db;
  }
  return sa * sb === 0 ? 0 : num / Math.sqrt(sa * sb);
}

// Un umbral fijo no sirve acá. Se prueban 30 desfases por hipótesis y se
// guarda el más fuerte, así que el máximo de 30 intentos supera 0.35 casi
// siempre: con series autocorreladas pero INDEPENDIENTES, el 33% de los pares
// daba un "hallazgo". Y el umbral honesto depende de cada historial, porque
// depende de cuánta autocorrelación y cuántos días tenga.
//
// Se construye el nulo con los datos de la persona: se rota circularmente una
// de las dos series, lo que conserva su autocorrelación y destruye solo la
// relación con la otra. Se excluyen las rotaciones de menos de maxLag en
// cualquier sentido, porque el propio buscador de desfases las desharía y el
// nulo saldría inflado. Se recorren TODAS las rotaciones válidas en vez de
// sortear: mismo costo y el resultado no cambia entre corridas.
function nullCrossCorr(a, b, maxLag) {
  const n = Math.min(a.length, b.length);
  const rotar = (x, k) => x.slice(k).concat(x.slice(0, k));
  const picoDe = (x, y) => {
    let m = 0;
    for (let lag = 1; lag <= Math.min(maxLag, x.length - 5); lag++) {
      const r = crossCorr(x, y, lag);
      if (Math.abs(r) > Math.abs(m)) m = r;
    }
    return Math.abs(m);
  };
  const nulos = [];
  for (let k = maxLag + 1; k < n - maxLag; k++) nulos.push(picoDe(a, rotar(b, k)));
  return nulos;
}

// El p empírico no puede bajar de 1/(rotaciones+1). Con 236 días son 175
// rotaciones, o sea p >= 0.00568, mientras que BH le exigía a un hallazgo
// aislado 0.01/7 = 0.00143: era IMPOSIBLE reportar una relación, por fuerte
// que fuera. Lo comprobé inyectando dos series con correlación 1.00 a 7 días
// y el motor no las encontraba.
//
// El máximo sobre muchos lags sigue aproximadamente una Gumbel, así que
// cuando el valor observado cae en la cola —donde el recuento se queda sin
// resolución— el p sale del ajuste. Con evidencia empírica suficiente
// (5 rotaciones o más por encima) manda el recuento, que no supone nada.
// IMPORTANTE, sobre qué es este número.
//
// Por encima del piso empírico (1/(rotaciones+1), unos 0.0057 con 236 días)
// el p es empírico y se interpreta como un p. Por debajo es una
// EXTRAPOLACIÓN de la cola con un Gumbel ajustado por momentos, y medida
// contra el nulo resulta anti-conservadora: sobre 1500 corridas de series
// independientes de 236 días, la proporción con p < 0.01 dio 7.9% en vez de
// 1%, y con p < 0.005 dio 2.3% en vez de 0.5%. Las rotaciones no son
// independientes entre sí y la cola real es más gruesa que la del Gumbel.
//
// Por eso este valor NO se muestra como "probabilidad de que sea casualidad"
// ni se compara contra 0.05: funciona como puntaje monótono, y el umbral de
// decisión (BH con q = 0.005 sobre las 7 hipótesis) se eligió midiendo el
// comportamiento de punta a punta, no por teoría. Medido así: 0 de 50
// historiales independientes producen un hallazgo, y 20 de 20 con una
// relación plantada de r≈0.8 la encuentran. El p empírico solo no sirve de
// reemplazo: con q = 0.005 no detecta nada (el piso le queda arriba del
// umbral) y con q = 0.05 informa falsos positivos en el 34% de los casos.
// Si se toca el q, hay que volver a medir las dos cosas.
//
// Validación con distintos patrones de ausencia (lo que faltaba de las
// auditorías). Mismo detector, proceso nulo, q = 0.005 sobre 7 hipótesis:
//
//   sin huecos ............... 0% falsos · 20/20 detecta
//   al azar 20% .............. 0% · 20/20
//   al azar 40% .............. 0% · 20/20
//   en bloques (1 semana de cada 4 sin anotar) .. 3% · 20/20
//   solo días de semana ...... 3% · 20/20
//   anota cada vez menos ..... 0% · 20/20
//
// Por largo de historial, con 30% de huecos: 340 días o más dan 0%, 240 dan
// 4%, y 180 días (126 anotados) dan 4.7% sobre 150 corridas, con margen de
// 1.2% a 8.1%. La detección fue perfecta en todos los casos.
//
// Conclusión: el punto de operación se porta como una prueba familiar al 5%
// con historial corto, y mejor que eso cuando hay más días. NO al 0.5% que
// sugeriría leer q = 0.005 como una tasa de falsos descubrimientos. Es otra
// razón para leer el resultado como evidencia exploratoria y no como una
// afirmación estadística cerrada.
function pColaMaxima(nulos, obs) {
  const n = nulos.length;
  if (!n) return 1;
  const cuantos = nulos.filter((v) => v >= obs).length;
  const emp = (cuantos + 1) / (n + 1);
  if (cuantos >= 5) return emp;
  const media = nulos.reduce((a, b) => a + b, 0) / n;
  const sd = Math.sqrt(nulos.reduce((a, b) => a + (b - media) ** 2, 0) / n);
  if (!(sd > 0)) return emp;
  const beta = (sd * Math.sqrt(6)) / Math.PI;
  const mu = media - 0.5772156649 * beta;
  const pG = -Math.expm1(-Math.exp(-(obs - mu) / beta));
  return Math.min(emp, Math.max(pG, 1e-9));
}

// q = 0.005, calibrado midiendo las dos cosas a la vez: cuántas relaciones
// falsas inventa y cuántas verdaderas encuentra. El nulo por rotación es algo
// optimista —el empalme circular mete un salto que la serie original no
// tiene— así que el q nominal no se cumple y hay que medirlo:
//
//   q        falsos    encuentra r=0.50   encuentra r=0.82
//   0.01       8%            65%               100%
//   0.005      5%            50%               100%
//   0.002      0%            30%                93%
//
// En 0.005 encuentra siempre las relaciones fuertes, la mitad de las
// medianas, ninguna de r≈0.29, y se equivoca el 5% de las veces. Bajar más
// compra pureza a cambio de quedarse ciego.
function calcularCrossCorr(scores, maxLag = 30, q = 0.005, fechas = null) {
  const candidatos = [];
  for (const [src, dst, desc] of CROSS_HIPOTESIS) {
    // Los días se cuentan en el calendario, no en la lista de registros.
    const a = serieCalendario(scores[src], fechas);
    const b = serieCalendario(scores[dst], fechas);
    // Con menos de 3·maxLag días no quedan rotaciones limpias para armar el
    // nulo. Antes que inventar un umbral, no se afirma nada.
    if (!a || !b || a.length < 3 * maxLag) continue;
    let mejorR = 0,
      mejorLag = 0,
      mejorPares = 0;
    for (let lag = 1; lag <= Math.min(maxLag, a.length - 5); lag++) {
      const { r, pares } = crossCorrCal(a, b, lag);
      if (Math.abs(r) > Math.abs(mejorR)) {
        mejorR = r;
        mejorLag = lag;
        mejorPares = pares;
      }
    }
    if (!mejorLag) continue;
    const nulos = nullCrossCorrCal(a, b, maxLag);
    if (!nulos.length) continue;
    // +1 arriba y abajo: un p empírico nunca puede ser exactamente 0.
    const p = pColaMaxima(nulos, Math.abs(mejorR));
    candidatos.push({
      src, dst, desc, lag: mejorLag, r: +mejorR.toFixed(3), p, pares: mejorPares,
    });
  }
  // Benjamini-Hochberg sobre las hipótesis, igual que en los cruces de palabras
  return filtrarPorEvidencia(candidatos, candidatos.length, q)
    .sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
}

// ── Coherencia entre variables ──────────────────────────────────────────────
// Días donde variables "deberían" moverse juntas pero no lo hacen
// ── Definición de los 8 estados ────────────────────────────────────────────
const ESTADOS_DEF = [
  {
    nombre: "Cielo", calif: "Creatividad · Contacto",
    c1: "obj", f1: "exp", em: "pos",
    desc: "Creatividad en acción: contacto vivo con el mundo y el acierto. Construir, aprender, dar; generosidad, flow.",
    exceso: "Expectativas infladas hacia afuera; olvida necesidades propias, se vacía por sostener lo externo.",
    en: { nombre: "Heaven", calif: "Creativity · Contact", desc: "Creativity in action: living contact with the world and with getting it right. Building, learning, giving; generosity, flow.", exceso: "Inflated expectations outward; forgets own needs, empties itself sustaining the external." }
  },
  {
    nombre: "Lago", calif: "Aventura · Conquista",
    c1: "obj", f1: "exp", em: "neg",
    desc: "Atracción hacia lo desconocido afuera: aventura, ganas de cambiar el mundo. Conquista / choque. Agitación y reactividad: queja activa, polémica, fricción.",
    exceso: "Crítica u hostilidad hacia el exterior; abuso, posesividad, dominación.",
    en: { nombre: "Lake", calif: "Adventure · Conquest", desc: "Attraction toward the unknown outside: adventure, desire to change the world. Conquest / clash. Agitation and reactivity: active complaint, controversy, friction.", exceso: "Criticism or hostility toward the exterior; abuse, possessiveness, domination." }
  },
  {
    nombre: "Viento", calif: "Contemplación · Servicio",
    c1: "obj", f1: "con", em: "pos",
    desc: "Contemplación y apreciación: sabiduría en retirada. Enseñar y compartir lo aprendido; influencia suave. Servicio silencioso: retiro parcial orientado a otros. Ordenar, cuidar sin apropiarse.",
    exceso: "Nostalgia; quedarse mirando el horizonte, vivir en lo posible sin volver a lo real.",
    en: { nombre: "Wind", calif: "Contemplation · Service", desc: "Contemplation and appreciation: wisdom in retreat. Teaching and sharing what was learned; gentle influence. Silent service: partial withdrawal oriented to others. Ordering, caring without appropriating.", exceso: "Nostalgia; staring at the horizon, living in the possible without returning to the real." }
  },
  {
    nombre: "Agua", calif: "Soltar · Retiro",
    c1: "obj", f1: "con", em: "neg",
    desc: "Soltar y dejar ir, pero desde la herida: retiro defensivo contra el mundo. Proyección, crítica, resentimiento.",
    exceso: "Aislamiento con resentimiento ('el mundo pesa'); rumiación hacia afuera, conflicto persistente, erosión constante.",
    en: { nombre: "Water", calif: "Letting go · Retreat", desc: "Letting go and releasing, but from the wound: defensive retreat against the world. Projection, criticism, resentment.", exceso: "Isolation with resentment ('the world weighs'); outward rumination, persistent conflict, constant erosion." }
  },
  {
    nombre: "Fuego", calif: "Potencia · Voluntad",
    c1: "suj", f1: "exp", em: "pos",
    desc: "Autoconfianza plena, identidad fuerte. Potencia interior. Sabe lo que quiere. Ambición y aspiración: voluntad clara, afirmación, avance.",
    exceso: "Arrogancia; consume lo que lo rodea, pierde el límite y el vínculo.",
    en: { nombre: "Fire", calif: "Power · Will", desc: "Full self-confidence, strong identity. Inner power. Knows what it wants. Ambition and aspiration: clear will, affirmation, advance.", exceso: "Arrogance; consumes what surrounds it, loses the limit and the bond." }
  },
  {
    nombre: "Trueno", calif: "Impulso · Entusiasmo",
    c1: "suj", f1: "exp", em: "neg",
    desc: "Vitalidad espontánea; entusiasmo ingenuo. Ego en combustión. Impulso sin dirección: hay energía, pero no hay brújula. Crecimiento sin conocimiento, movimiento sin mapa.",
    exceso: "Impulsividad y torpeza; agitación interna, rumiación activa. Hacer lo que sospecha que no quiere o no le conviene; empuje con autocrítica, desgaste.",
    en: { nombre: "Thunder", calif: "Impulse · Enthusiasm", desc: "Spontaneous vitality; naive enthusiasm. Ego in combustion. Impulse without direction: there is energy, but no compass. Growth without knowledge, movement without a map.", exceso: "Impulsiveness and clumsiness; internal agitation, active rumination. Doing what it suspects it doesn't want; drive with self-criticism, wear." }
  },
  {
    nombre: "Montaña", calif: "Introspección · Reposo",
    c1: "suj", f1: "con", em: "pos",
    desc: "Introspección, autocuidado, aceptación. Reposo nutritivo. Retiro sano: reparar, integrar, meditar. Descanso reflexivo, memoria de lo bueno, paz interior.",
    exceso: "Autoengaño; impotencia disfrazada de virtud, refugio que evita el paso siguiente.",
    en: { nombre: "Mountain", calif: "Introspection · Rest", desc: "Introspection, self-care, acceptance. Nourishing rest. Healthy retreat: repairing, integrating, meditating. Reflective rest, memory of the good, inner peace.", exceso: "Self-deception; impotence disguised as virtue, refuge that avoids the next step." }
  },
  {
    nombre: "Tierra", calif: "Vaciamiento · Incubación",
    c1: "suj", f1: "con", em: "neg",
    desc: "Quietud total, vaciamiento del yo. Entrega y receptividad: silencio oscuro, incubación. No es una muerte: es la presión necesaria para que ocurra el nacimiento.",
    exceso: "Sufrimiento, autocrítica, depresión, pérdida de sentido, escapismo. Encierro, abatimiento, culpa, miedo.",
    en: { nombre: "Earth", calif: "Emptying · Incubation", desc: "Total stillness, emptying of the self. Surrender and receptivity: dark silence, incubation. It is not a death: it is the pressure necessary for birth to occur.", exceso: "Suffering, self-criticism, depression, loss of meaning, escapism. Confinement, dejection, guilt, fear." }
  }
];

// ─── Umbrales de detección de estado ───────────────────────────────────────
// UMBRAL_C1 es simétrico: mirar al mundo o a uno mismo no tiene sesgo de registro.
// En los ejes energético y de valencia el umbral negativo es más bajo: la mayoría
// de las personas marca su negatividad con menos facilidad que su positividad,
// así que exigir la misma intensidad de un lado y del otro deja fuera estados que
// sí ocurrieron. El umbral de EXCESO sigue simétrico y alto a propósito: las
// variantes intensas (sufrimiento, arrogancia) solo deben aparecer con registro
// realmente extremo.
const UMBRAL_C1 = 18;
const UMBRAL_POS = 18;
const UMBRAL_NEG = 12;

// Tensión: cuando la dirección de la fuerza y el signo del deseo se oponen, o
// cuando lo que pasó y cómo se lo pensó se oponen. No es un error de registro:
// es la marca de que algo distinto de la inclinación gobernó el día.
// ── Escala de la tensión ──
// La magnitud es min(fuerza, deseo): el lado más flojo manda, porque la
// tensión no puede ser mayor que el más débil de los dos que tiran. Eso es
// correcto, pero los dos ejes NO viven en la misma escala: en datos reales
// |F1| ronda 50 de mediana y la carga de F2 ronda 9. Comparados crudos, F2
// decide SIEMPRE y el umbral quedaba calibrado para un rango que ese eje no
// alcanza nunca. Se normaliza cada eje contra el p75 de la propia persona, así
// la magnitud pasa a ser "qué fracción de tu propio rango" y los dos pesan
// igual. Los pisos evitan que alguien con un eje casi plano infle todo.
const TENSION_PISO_F1 = 20;
const TENSION_PISO_F2 = 10;

function escalaTension(scores, n) {
  const f2a = scores._f2alto, f2b = scores._f2bajo;
  const absF1 = [], absF2 = [];
  for (let i = 0; i < n; i++) {
    absF1.push(Math.abs(scores[2][i]));
    absF2.push(Math.abs(f2a[i] + f2b[i]));
  }
  const p75 = (a) => {
    if (!a.length) return 1;
    const b = [...a].sort((x, y) => x - y);
    return b[Math.min(b.length - 1, Math.floor(b.length * 0.75))];
  };
  return {
    f1: Math.max(TENSION_PISO_F1, p75(absF1)),
    f2: Math.max(TENSION_PISO_F2, p75(absF2)),
  };
}

// Umbrales en % del rango propio (antes eran puntos crudos de la escala ±100)
const TENSION_LEVE = 45;
const TENSION_MARCADA = 80;
// M2 se mueve en un rango mucho más chico que C2 (la mayoría de los días es 0),
// así que la tensión de valencia necesita su propia escala o nunca se dispararía.
const TENSION_VAL_LEVE = 8;
const TENSION_VAL_MARCADA = 16;

// Detecta las dos tensiones del día:
//  · fuerza: la dirección de F1 contra el signo del deseo (F2)
//  · valencia: lo que cruzó el borde (M2) contra cómo se lo pensó (C2)
// Devuelve null si ninguna alcanza el umbral leve.

// Recuento de tensiones y coherencias sobre todos los días — para el análisis pro.
// Se calcula aparte de los estados: un día puede estar en tensión aunque sus
// polos no alcancen umbral para recibir uno de los 8 estados.
// Serie diaria de tensión de fuerza (magnitud 0-100) y su cuadrante.
// Se deriva de F1 y F2, así que NO se agrega como dimensión al clustering ni al
// HMM: sería colinear con variables que esos modelos ya usan. En su lugar se
// reporta el perfil de tensión de cada grupo y de cada fase.
// Detecta registro de baja variación: cuando los tres ejes se mueven en un
// rango muy estrecho, no hay polaridad que reportar y casi ningún día alcanza
// umbral de estado. No es un fallo del análisis — es cómo se está registrando,
// y es lo único que el usuario puede cambiar. Requiere varias semanas para no
// avisar prematuramente.
const BAJA_VARIACION_MIN_DIAS = 28;

function detectarBajaVariacion(scores, n, coherencia) {
  if (n < BAJA_VARIACION_MIN_DIAS) return null;
  // Días con estado: si son muchos, el registro tiene amplitud suficiente
  const conEstado = coherencia && coherencia.conteo
    ? Object.values(coherencia.conteo).reduce((a, b) => a + b, 0)
    : 0;
  if (conEstado / n > 0.15) return null;

  // Amplitud típica de cada eje (desviación estándar)
  const sd = (serie) => {
    const mu = mean(serie);
    return Math.sqrt(mean(serie.map((x) => (x - mu) ** 2)));
  };
  const sdC1 = sd(scores[0]);
  const sdF1 = sd(scores[2]);
  const sdC2 = sd(scores[1]);
  const sdMedia = (sdC1 + sdF1 + sdC2) / 3;

  // Rango usado: qué tan lejos del centro llegan los registros
  const maxAbs = (serie) => Math.max(...serie.map(Math.abs));
  const alcance = (maxAbs(scores[0]) + maxAbs(scores[2]) + maxAbs(scores[1])) / 3;

  if (sdMedia >= 18 && alcance >= 45) return null; // amplitud normal

  return {
    conEstado,
    pctConEstado: Math.round((conEstado / n) * 100),
    sdMedia,
    alcance,
    n,
  };
}

function calcularSerieTension(scores, n) {
  const f2a = scores._f2alto, f2b = scores._f2bajo;
  const esc = escalaTension(scores, n);
  const magnitud = new Array(n).fill(0);
  const cuadrante = new Array(n).fill(null);
  for (let i = 0; i < n; i++) {
    const t = detectarTension(scores[2][i], f2a[i] + f2b[i], scores[1][i], scores[5][i] || 0, esc);
    if (!t) continue;
    if (t.fuerza) { magnitud[i] = t.fuerza.magnitud; cuadrante[i] = t.fuerza.cuadrante; }
    else if (t.coherencia) cuadrante[i] = t.coherencia;
  }
  return { magnitud, cuadrante };
}

// Resumen de tensión de un subconjunto de días (un grupo o una fase)
function resumenTension(idxs, serieTension) {
  if (!idxs || idxs.length === 0) return null;
  const mags = idxs.map((i) => serieTension.magnitud[i]);
  const media = mean(mags);
  const tensos = mags.filter((m) => m > 0).length;
  const conteo = {};
  for (const i of idxs) {
    const c = serieTension.cuadrante[i];
    if (c) conteo[c] = (conteo[c] || 0) + 1;
  }
  let dominante = null, maxN = 0;
  for (const [k, v] of Object.entries(conteo)) if (v > maxN) { maxN = v; dominante = k; }
  const conCuadrante = Object.values(conteo).reduce((a, b) => a + b, 0);
  return {
    media,
    tensos,
    pctTensos: Math.round((tensos / idxs.length) * 100),
    dominante,
    dominanteN: maxN,
    conteo,
    sinSenal: idxs.length - conCuadrante,
    total: idxs.length,
  };
}

function calcularTensiones(scores, n) {
  if (n < 14) return null;
  const f2a = scores._f2alto, f2b = scores._f2bajo;
  const esc = escalaTension(scores, n);
  const conteo = { expAtr: 0, conAvr: 0, expAvr: 0, conAtr: 0 };
  const niveles = { leve: 0, marcada: 0 };
  const valencia = { gananciaMalPensada: 0, perdidaBienPensada: 0 };
  let diasTensos = 0, diasCoherentes = 0, sumaMagnitud = 0;

  for (let i = 0; i < n; i++) {
    const t = detectarTension(scores[2][i], f2a[i] + f2b[i], scores[1][i], scores[5][i] || 0, esc);
    if (!t) continue;
    if (t.coherencia) { conteo[t.coherencia]++; diasCoherentes++; }
    if (t.fuerza) {
      conteo[t.fuerza.cuadrante]++;
      niveles[t.fuerza.nivel]++;
      diasTensos++;
      sumaMagnitud += t.fuerza.magnitud;
    }
    if (t.valencia) valencia[t.valencia.tipo]++;
  }

  const totalValencia = valencia.gananciaMalPensada + valencia.perdidaBienPensada;
  if (diasTensos === 0 && diasCoherentes === 0 && totalValencia === 0) return null;

  // Cuadrante predominante entre los cuatro
  let predominante = null, maxN = 0;
  for (const [k, v] of Object.entries(conteo)) if (v > maxN) { maxN = v; predominante = k; }

  return {
    n,
    conteo,
    niveles,
    valencia,
    totalValencia,
    diasTensos,
    diasCoherentes,
    pctTensos: Math.round((diasTensos / n) * 100),
    magnitudMedia: diasTensos > 0 ? sumaMagnitud / diasTensos : 0,
    predominante,
  };
}

function detectarTension(f1, netoF2, c2, m2, escala) {
  const salida = { fuerza: null, valencia: null };
  const esc = escala || { f1: 50, f2: 15 };   // respaldo si falta la serie

  // ── Tensión de fuerza: cuadrante y magnitud ──
  if (Math.abs(f1) > 10 && Math.abs(netoF2) > 8) {
    const opuestos = (f1 > 0 && netoF2 < 0) || (f1 < 0 && netoF2 > 0);
    // Cada lado como fracción del rango propio, y de nuevo el más flojo manda
    const magnitud = Math.min(
      (Math.abs(f1) / esc.f1) * 100,
      (Math.abs(netoF2) / esc.f2) * 100,
    );
    const cuadrante = (f1 > 0 ? "exp" : "con") + (netoF2 > 0 ? "Atr" : "Avr");
    if (opuestos && magnitud >= TENSION_LEVE) {
      salida.fuerza = {
        cuadrante,                                   // expAvr (deber) | conAtr (contención)
        magnitud: Math.round(magnitud),
        nivel: magnitud >= TENSION_MARCADA ? "marcada" : "leve",
      };
    } else if (!opuestos) {
      salida.coherencia = cuadrante;                 // expAtr (impulso) | conAvr (repliegue)
    }
  }

  // ── Tensión de valencia: el hecho contra el juicio ──
  if (Math.abs(m2) > 5 && Math.abs(c2) > 8) {
    const opuestos = (m2 > 0 && c2 < 0) || (m2 < 0 && c2 > 0);
    const magnitud = Math.min(Math.abs(m2), Math.abs(c2));
    if (opuestos && magnitud >= TENSION_VAL_LEVE) {
      salida.valencia = {
        tipo: m2 > 0 ? "gananciaMalPensada" : "perdidaBienPensada",
        magnitud: Math.round(magnitud),
        nivel: magnitud >= TENSION_VAL_MARCADA ? "marcada" : "leve",
      };
    }
  }

  return (salida.fuerza || salida.valencia || salida.coherencia) ? salida : null;
}

function detectarEstadoDia(c1, f1, c2, f2alto, f2bajo, m2, escala) {
  const UMBRAL_EXCESO = 55;
  const m2v = m2 || 0;

  // ── Eje energético (línea 2: ritmo del movimiento) ──
  // La carga afectiva TOTAL (atracción + aversión) amplifica la dirección que
  // la fuerza ya tiene: atracción intensa y aversión intensa son ambas energía
  // movilizada; lo que las diferencia es el signo, y ese va a la valencia.
  // La amplificación es PROPORCIONAL, no aditiva: el afecto intensifica la
  // fuerza que existe, no la inventa. Con una versión aditiva, un día de fuerza
  // casi nula pero mucho afecto saltaba a ±16 con el signo decidido por ruido.
  const cargaF2 = Math.abs(f2alto) + Math.abs(f2bajo);
  let energetico = f1;
  if (cargaF2 > 5) {
    energetico = clamp(f1 * (1 + (cargaF2 / 100) * 0.66), -100, 100);
  }

  // ── Eje de valencia (línea 3: el signo del día) ──
  // Tres entradas para la misma pregunta: C2 juzga lo que pasó, M2 es lo que
  // cruzó el borde entre lo propio y lo ajeno, F2 es el signo del deseo.
  const netoF2 = f2alto + f2bajo;      // atracción − aversión
  const actM2 = Math.abs(m2v) > 5;
  const actF2 = Math.abs(netoF2) > 5;
  let cognitivo;
  if (actM2 && actF2) cognitivo = c2 * 0.5 + m2v * 0.25 + netoF2 * 0.25;
  else if (actM2)     cognitivo = c2 * 0.67 + m2v * 0.33;
  else if (actF2)     cognitivo = c2 * 0.67 + netoF2 * 0.33;
  else                cognitivo = c2;

  const objFocus    = c1 >  UMBRAL_C1;
  const selfFocus   = c1 < -UMBRAL_C1;
  const expanding   = energetico >  UMBRAL_POS;
  const contracting = energetico < -UMBRAL_NEG;
  const posCog = cognitivo >  UMBRAL_POS;
  const negCog = cognitivo < -UMBRAL_NEG;

  if (!objFocus && !selfFocus) return null;
  if (!expanding && !contracting) return null;
  if (!posCog && !negCog) return null;

  const c1key = objFocus ? "obj" : "suj";
  const f1key = expanding ? "exp" : "con";
  const emkey = posCog ? "pos" : "neg";

  const def = ESTADOS_DEF.find(e => e.c1 === c1key && e.f1 === f1key && e.em === emkey);
  if (!def) return null;

  // Intensidad: exceso si los 3 ejes superan umbral_exceso
  const enExceso = Math.abs(c1) >= UMBRAL_EXCESO &&
                   Math.abs(energetico) >= UMBRAL_EXCESO &&
                   Math.abs(cognitivo) >= UMBRAL_EXCESO;

  return {
    nombre: def.nombre,
    desc: def.desc,
    exceso: enExceso ? def.exceso : null,
    tension: detectarTension(f1, netoF2, c2, m2v, escala),
  };
}

function calcularCoherencia(scores, fechas = null) {
  const n = scores[0]?.length || 0;
  const escT = n > 0 ? escalaTension(scores, n) : null;
  // El estado del ÚLTIMO día es un cálculo de un solo día: se puede dar desde
  // el primer registro. Lo que necesita historial es la distribución de estados
  // a lo largo del tiempo (el "score" de coherencia y el conteo). Antes ambos
  // estaban tras el mismo candado de 7 días y el usuario no veía su estado de
  // hoy aunque estuviera perfectamente calculado.
  if (n < 7) {
    let estadoHoy = null;
    if (n >= 1) {
      const a = scores._f2alto || Array(n).fill(0);
      const b = scores._f2bajo || Array(n).fill(0);
      const i = n - 1;
      estadoHoy = detectarEstadoDia(
        scores[0][i], scores[2][i], scores[1][i], a[i], b[i], scores[5][i], escT,
      );
    }
    return { score: null, estados: [], conteo: {}, n, estadoHoy, soloHoy: true };
  }

  const f2alto = scores._f2alto || Array(n).fill(0);
  const f2bajo = scores._f2bajo || Array(n).fill(0);
  const estados = [];

  for (let i = 0; i < n; i++) {
    const c1 = scores[0][i];
    const c2 = scores[1][i];
    const f1 = scores[2][i];
    const m2 = scores[5][i];
    const resultado = detectarEstadoDia(c1, f1, c2, f2alto[i], f2bajo[i], m2, escT);
    if (resultado) estados.push({ idx: i, ...resultado });
  }

  const conteo = {};
  for (const e of estados) conteo[e.nombre] = (conteo[e.nombre] || 0) + 1;

  // Estado de hoy (último día)
  const estadoHoy = estados.length > 0 && estados[estados.length - 1].idx === n - 1
    ? estados[estados.length - 1] : null;

  // Con fechas, todo en días de calendario: "los últimos 14 días" son los
  // 14 días hasta el último registro, y un día sin registro corta una racha.
  // Sin fechas, se cuentan registros.
  const diaCal = (i) => (fechas && fechas[i] ? Math.round((new Date(fechas[i]).setHours(12, 0, 0, 0) - new Date(fechas[0]).setHours(12, 0, 0, 0)) / 86400000) : i);
  const ultimoDia = diaCal(n - 1);

  // Predominante en últimos 14 días
  const ultimos14 = estados.filter(e => diaCal(e.idx) > ultimoDia - 14);

  // Racha consecutiva: el mismo estado en días seguidos. Un día de
  // transición (sin estado) o sin registro en el medio la corta: antes solo
  // se miraba que el estado anterior de la lista fuera el mismo, y cuatro
  // días de Cielo separados por días de transición daban "4 días consecutivos".
  let rachaMax = null, rachaActual = null, rachaCount = 0;
  for (const e of ultimos14) {
    if (rachaActual && e.nombre === rachaActual.nombre && diaCal(e.idx) === diaCal(rachaActual.idx) + 1) {
      rachaCount++;
      if (rachaCount >= 3 && (!rachaMax || rachaCount > rachaMax.count)) {
        rachaMax = { nombre: e.nombre, count: rachaCount };
      }
    } else {
      rachaCount = 1;
    }
    rachaActual = e;
  }

  // Más frecuente en 14 días
  const conteo14 = {};
  for (const e of ultimos14) conteo14[e.nombre] = (conteo14[e.nombre] || 0) + 1;
  const masFrec = Object.entries(conteo14).sort((a, b) => b[1] - a[1])[0];
  const predominanteFrecuente = masFrec && masFrec[1] >= 2
    ? { nombre: masFrec[0], count: masFrec[1] } : null;

  return { score: null, estados, conteo, n, estadoHoy, rachaMax, predominanteFrecuente };
}

// ── Plantillas interpretables ───────────────────────────────────────────────
const NOMBRES_VAR = ["C1", "C2", "F1", "F2", "M1", "M2"];
const NOMBRES_VAR_ES = [
  "conciencia (sujeto ↔ objeto)",
  "pensamientos",
  "fuerza (expansión ↔ concentración)",
  "curva emocional (atracción ↔ rechazo)",
  "actividad ↔ descanso",
  "ganancias ↔ pérdidas",
];

// ─── TPRO: todos los textos del análisis pro, en ambos idiomas ─────────────
// Cada texto vive acá y solo acá. El render los compone en el idioma activo,
// así el cambio de idioma afecta también al análisis pro (antes era solo ES).
const NOMBRES_VAR_I18N = {
  es: NOMBRES_VAR_ES,
  en: [
    "awareness (self ↔ world)",
    "thoughts",
    "force (expansion ↔ concentration)",
    "emotional curve (attraction ↔ rejection)",
    "activity ↔ rest",
    "gains ↔ losses",
  ],
};

const TPRO = {
  es: {
    // ── Títulos de sección ──
    secEstados: "estados detectados",
    secPredominante: "predominante · últimos 14 días",
    secHoy: "estado de hoy",
    secMovimientos: "movimientos recientes",
    secSemana: "tu semana y la anterior",
    introSemana: "Los 7 días anteriores → tus últimos 7 días.",
    semPos: "pensamientos positivos",
    semSueno: "sueño",
    semPct: (x) => `${Math.round(x)}%`,
    semHoras: (x) => `${x.toFixed(1).replace(".", ",")} h`,
    semDias: (d, de) => (de ? `${d} de ${de} días` : `${d} ${d === 1 ? "día" : "días"}`),
    semCobertura: (k) => `${k} días de cada semana`,
    semNinguno: "No hubo diferencias para destacar entre las dos semanas.",
    semTrio: (v) => semTrioPct(v).map((x) => `${x}%`).join(" / "),
    semOtros: { actividad: "actividad", descanso: "descanso", cMundo: "pensamientos sobre el mundo", fExp: "expansión", fAtr: "atracción", fArm: "armonía", fAvr: "rechazo" },
    introMovimientos: "Qué se movió en tus últimos días. Una línea por variable, con todo lo que el análisis detectó sobre ella.",
    movNinguno: "En tus últimos días no se detectaron cambios.",
    movTendencia: (dir, dias, delta) => `viene ${dir} (${dias} ${dias === 1 ? "día" : "días"}, ${delta} pts)`,
    movNivelCambio: (dir, cuando) => `cambió de nivel ${cuando} (${dir})`,
    movVarCambio: (ratio, dias, cero) => {
      const cuando = dias <= 7 ? "en la última semana" : "en las últimas dos semanas";
      return cero === "despues" ? `dejó de variar ${cuando}` : cero === "antes" ? `empezó a variar ${cuando}`
        : `su variabilidad ${ratio >= 1 ? "subió" : "bajó"} ${(ratio >= 1 ? ratio : 1 / ratio).toFixed(1).replace(".", ",")}× ${cuando}`;
    },
    movNivelActual: (desvio) => `está ${desvio} que lo normal en vos`,
    movReversion: (dias, desde, hasta) => `pero en los últimos ${dias} días se da vuelta: de ${desde} a ${hasta}`,
    movReciente: (dir, dias, desde, hasta) => `viene ${dir} hace ${dias} días: de ${desde} a ${hasta}`,
    movUnion: " y ",
    movConvergencia: "◆ tres señales coinciden · ◇ dos señales coinciden. Cuando varios cálculos apuntan a lo mismo, el movimiento es más sólido que cuando lo dice uno solo.",
    secTendencias: "tendencias",
    secObservaciones: "observaciones",
    hoySinEstado: "Hoy no quedó definido por ningún estado: alguno de los tres ejes se mantuvo cerca del centro. Es un día de transición, no un día en blanco.",
    proArranque: (n) => `Llevás ${n} ${n === 1 ? "día registrado" : "días registrados"}. El análisis pro no es una lectura de hoy: busca patrones a lo largo del tiempo, y para eso necesita tiempo. Abajo está la lista de lo que se va abriendo y en qué día llega cada cosa. Lo primero aparece a los 7 días. Mientras tanto, los gráficos y el estado de cada jornada ya funcionan desde el primer registro.`,
    secRelaciones: "relaciones entre variables",
    // ── Relaciones entre variables (cómo se relacionan, no solo cuándo se repiten) ──
    rel: {
      intro: "Lo que se ve descontando tu rutina semanal.",
      insuficiente: (n, m) => `Para buscar relaciones entre variables hacen falta al menos ${m} días anotados. Llevás ${n}.`,
      c2f2Titulo: "lo que pensás y lo que sentís",
      c2f2MismoDia: (fuerza) => `Los días que pensás más en positivo de lo habitual, también sentís más atracción. Es una relación ${fuerza}.`,
      c2f2MismoDiaNeg: (fuerza) => `Los días que pensás más en positivo de lo habitual, sentís más rechazo. Es una relación ${fuerza}.`,
      c2f2Estable: "Aparece en las dos mitades de tu historial.",
      c2f2Evento: (con, sin) => `Cuando te pasa algo —una ganancia o una pérdida— van ${con > sin ? "más" : "menos"} juntos que en los días tranquilos.`,
      mismoDiaTitulo: "relaciones del mismo día",
      otrasTitulo: "otras relaciones del mismo día",
      // Las que reciben una lista dicen todo lo que va con una misma variable
      // o un mismo acontecimiento en una frase.
      lista: listaEs,
      linea: (polA, polB) => `Los días que vas más hacia ${polA} de lo habitual, también vas más ${TPRO.es.rel.lista([].concat(polB).map((x) => `hacia ${x}`))}.`,
      tambien: (polos) => `Esos días también vas más ${TPRO.es.rel.lista(polos.map((x) => `hacia ${x}`))}.`,
      ocultaDe: (polos) => `La relación con ${TPRO.es.rel.lista(polos)} no se ve sin descontar tu rutina semanal.`,
      grupo: (polos) => {
        const resto = polos.slice(1).map((x) => `hacia ${x}`);
        const lista = resto.length > 1 ? `${resto.slice(0, -1).join(", ")} y ${resto[resto.length - 1]}` : resto[0];
        const cuantas = ["", "", "dos", "tres", "cuatro", "cinco", "seis"][polos.length];
        return `Los días que vas más hacia ${polos[0]} de lo habitual, también vas más ${lista}: las ${cuantas} van juntas.`;
      },
      oculta: "Sin descontar tu rutina semanal no se ve.",
      eventosTitulo: "los días con una pérdida o una ganancia",
      tendencia: (polos) => {
        const h = polos.map((x) => `hacia ${x}`);
        const lista = h.length > 1 ? `${h.slice(0, -1).join(", ")} y ${h[h.length - 1]}` : h[0];
        return `Esos días también se ve una tendencia ${lista}, que todavía no alcanza para afirmarla.`;
      },
      reaccion: (ev, polo) => `Los días con una ${ev} vas más ${TPRO.es.rel.lista([].concat(polo).map((x) => `hacia ${x}`))} que en un día tranquilo.`,
      quienMasSiente: (ev) => `Ante una ${ev}, se mueve más lo que sentís que lo que pensás.`,
      quienMasPiensa: (ev) => `Ante una ${ev}, se mueve más lo que pensás que lo que sentís.`,
      perdida: "pérdida", ganancia: "ganancia",
      diasCon: (n, ev) => `${n} días con ${ev}`,
      recuperaPiensa: "Después de una pérdida, lo que pensás vuelve a lo habitual antes que lo que sentís.",
      recuperaSiente: "Después de una pérdida, lo que sentís vuelve a lo habitual antes que lo que pensás.",
      dirTitulo: "de un día al siguiente",
      dirLinea: (polA, polB) => `Al día siguiente de ir más hacia ${polA} de lo habitual, vas más ${TPRO.es.rel.lista([].concat(polB).map((x) => `hacia ${x}`))}.`,
      segundoTitulo: "más allá de la correlación",
      intensidad: (a, b, r) => {
        const l = Array.isArray(b) ? b : [{ b, r }];
        return `Los días con más ${a} tenés ${TPRO.es.rel.lista(l.map((x, i) => `${x.r >= 0 ? (i === 0 ? "también más" : "más") : "menos"} ${x.b}`))}.`;
      },
      intA: { m2: "acontecimientos", c2: "pensamientos marcados", f2: "carga emocional" },
      intB: { m2: "acontecimientos", c2: "pensamientos marcados", f2: "carga emocional (atracción o rechazo, en vez de armonía)" },
      condicional: (nombre, ra, rb) => {
        const m = ra > rb ? "más" : "menos";
        return {
          "C2F2|evento": `Lo que pensás y lo que sentís van ${m} juntos los días que te pasa algo —una ganancia o una pérdida— que los días tranquilos.`,
          "C2F2|C1": `Lo que pensás y lo que sentís van ${m} juntos los días que tu conciencia mira más hacia el mundo de lo habitual que los días que mira más hacia vos.`,
          "F1M1|F2": `La expansión y la actividad van ${m} juntas los días que sentís más atracción de lo habitual que los días que sentís menos.`,
        }[nombre] || "";
      },
      interaccion: (d) => `La expansión y la actividad van ${d > 0 ? "más" : "menos"} juntas los días que tu conciencia mira más hacia el mundo de lo habitual.`,
      desacople: (pEv, pNo) => `Los días que te pasa algo, lo que pensás y lo que sentís se apartan de lo habitual para lados opuestos ${pEv > pNo ? "más" : "menos"} seguido que los días tranquilos.`,
      noLineal: (x, polo) => {
        const X = { M1: "tu actividad", F1: "tu expansión", sueno: "tus horas de sueño" }[x] || x;
        return `Con ${X} en un punto medio vas más ${TPRO.es.rel.lista([].concat(polo).map((p) => `hacia ${p}`))} que en los dos extremos.`;
      },
      rachaSi: (a, b) => `Después de 3 o más días seguidos más hacia ${a} de lo habitual, vas más hacia ${b} que después de solo 1 o 2.`,
      rachas: (largas, cortas) => (relFin(cortas) ? `${largas} rachas largas · ${cortas} cortas` : `${largas} rachas`),
      lagTitulo: "relaciones con días de diferencia",
      comoTitulo: "cómo se obtuvieron",
      comoLeer: (total) => `Cada día se compara con tus días iguales de la semana: un martes contra tus martes de siempre. Se hicieron ${total} pruebas juntas y acá aparece solo lo que las pasó, apareció en las dos mitades de tu historial y tiene un tamaño que importa. C1 con C2, y C1 con M2, comparten preguntas en sus fórmulas, así que no se cuentan.`,
      fuerza: (r) => { const a = Math.abs(r); return a >= 0.6 ? "muy fuerte" : a >= 0.4 ? "clara" : a >= 0.25 ? "moderada" : "débil"; },
    },
    secClustering: "tus tipos de día",
    secPrecursores: "precursores de tus días extremos",
    secPredictibilidad: "predictibilidad: reloj vs clima",
    secHmm: "fases de tu vida (secuencias)",
    secVocabulario: "vocabulario de tus días",
    // Título de la sección del diario en el análisis pro. Se había borrado en
    // la v114 junto con la transcripción del diario en el informe, creyendo
    // que solo la usaba esa parte: el panel pro mostraba "undefined".
    secDiario: "tu diario",
    introDiario: "Lo que escribís, leído junto a lo que marcás. Todo se calcula en este dispositivo: las notas no salen de acá.",
    diarioCobertura: (nn, n, pct) => `${nn} notas en ${n} días (${pct}%), de ${nn === 1 ? "una" : "unas"} ${"{L}"} caracteres típicos.`,
    diarioLargo: (nn, n, pct, largo) => `${nn} notas en ${n} días (${pct}%). Largo típico: ${largo} caracteres.`,
    diarioSesgoParejo: "Escribís por igual en tus días intensos y en los tranquilos: el diario no te sale solo cuando pasa algo.",
    diarioProximo: (que, faltan) => `Con ${faltan} ${faltan === 1 ? "nota más" : "notas más"} se abre: ${que}.`,
    diarioProxConcordancia: "si lo que escribís coincide con lo que marcás",
    diarioProxVocabulario: "tus palabras más repetidas y el vocabulario de cada estado",
    diarioProxPrecursoras: "qué palabras aparecen antes de tus días bajos",
    diarioSesgoIntensos: "Escribís sobre todo en tus días marcados, no en los planos: el diario te sale cuando algo pasa.",
    diarioSesgoPlanos: "Escribís más en tus días tranquilos que en los intensos: el diario te sale cuando hay lugar para escribir.",
    diarioEstado: (est, pct, lift) => `Donde más escribís es en tus días de ${est}: ${pct}% de ellos tienen nota, ${lift}× tu promedio.`,
    diarioConcordanciaAlta: (r) => `Lo que escribís coincide con lo que marcás. Tus notas y tus números cuentan la misma historia.`,
    diarioConcordanciaBaja: (r) => `Lo que escribís y lo que marcás van bastante por su cuenta. No es un error: puede que las escalas capten algo que las palabras no, o al revés.`,
    diarioConcordanciaInversa: (r) => `Tus notas y tus números apuntan a lados distintos. Vale mirarlo: quizás escribís lo que te pesa y marcás lo que hiciste.`,
    diarioFrecuentes: "palabras que más repetís",
    diarioConcTodas: "cuánto acompaña el tono de lo escrito a cada variable",
    corrMuyFuerte: "acompaña de cerca",
    corrClara: "acompaña",
    corrDebil: "acompaña apenas",
    corrNula: "va por su cuenta",
    corrSentidoInverso: "en sentido inverso",
    corrHacia: (polo) => `hacia ${polo}`,
    diarioConcComoLeer: "Se compara el tono del texto de cada nota con el valor que marcaste ese mismo día. El polo que se nombra es hacia dónde se inclina tu día cuando escribís en tono más positivo.",
    diarioConcVar: (nombre, r) => `${nombre}: ${r}`,
    diarioConcMejor: (nombre) => `Con lo que más coincide tu escritura es con <strong>${nombre}</strong>.`,
    diarioVocabTension: (cuad, n) => `en tus días de ${cuad} (${n} notas)`,
    diarioIndice: "qué pasó los días en que escribiste cada palabra",
    diarioIndiceLinea: (palabra, n, nombre, desvio) => `<strong>${palabra}</strong> (${n} días) — ${nombre}: ${desvio}`,
    diarioPrecObj: (objetivo, nDias) => `antes de tus ${nDias} ${objetivo}`,
    diarioPrecVacias: (cob) => `Las palabras precursoras ya están disponibles, pero tus notas todavía no sostienen ninguna. Para que una palabra cuente tiene que repetirse justo antes de tus días marcados, y hoy escribís ${cob} de cada 100 días. No hacen falta más meses: hace falta escribir más seguido.`,
    diarioVocabEstado: (est, n) => `en tus días de ${est} (${n} notas)`,
    diarioPrecursoras: (nDias) => `Palabras que aparecen en tus notas los días previos a tus ${nDias} días de pensamientos más bajos:`,
    diarioPrecursorasNota: "Son asociaciones, no causas. Sirven como aviso, no como explicación.",
    diarioPocas: (nn, faltan) => `Llevás ${nn} ${nn === 1 ? "nota" : "notas"}. Con ${faltan} más se abre el análisis del diario: qué escribís, cuándo, y si tus palabras coinciden con tus números.`,
    secBajaVariacion: "sobre tu forma de registrar",
    bajaVariacionTxt: (dias, pct) => `En ${dias} días registrados, solo el ${pct}% alcanzó a definir un estado. Tus valores vienen quedando cerca del centro de las escalas, y sin polos marcados el análisis no tiene qué distinguir. Si eso refleja lo que viviste, está perfecto — no hay nada que corregir. Pero si algunos días fueron claramente más hacia un lado que hacia el otro, probá usar el rango completo: los extremos también son parte de lo que pasó.`,
    secTension: "tensión: cuando la fuerza va contra el deseo",
    introTension: "Tu fuerza tiene una dirección (expandirse o concentrarse) y tu deseo tiene un signo (atracción o aversión). Cuando coinciden, seguiste tu inclinación. Cuando se oponen, algo distinto gobernó el día: el deber, la disciplina, una decisión. La tensión no es un error de registro ni un problema — es la marca de que hubo voluntad. Los días sin señal son aquellos en que la fuerza o el deseo fueron demasiado leves para formar un par: ni coherentes ni en tensión.",
    cuadrantes: {
      expAtr: { nombre: "impulso", desc: "vas hacia lo que te atrae; la fuerza y el deseo apuntan al mismo lado" },
      conAvr: { nombre: "repliegue", desc: "te retirás de lo que rechazás; la fuerza y el rechazo coinciden" },
      expAvr: { nombre: "deber", desc: "saliste hacia lo que no te atraía; actuaste contra tu inclinación" },
      conAtr: { nombre: "contención", desc: "te retuviste de lo que te atraía; sostuviste el deseo sin seguirlo" },
    },
    tensionDesglose: (partes) => `Con ${partes}.`,
    tensionUnion: " y ",
    tensionItem: (n, nombre, primero) => primero ? `${n} día${n !== 1 ? "s" : ""} de ${nombre}` : `${n} de ${nombre}`,
    tensionSinCuadrantes: "sin días con fuerza y deseo marcados a la vez",
    tensionEstadoHoy: (est) => `Hoy: <strong>${est}</strong>`,
    tensionHoySin: "sin tensión",
    tensionHoyTransicion: "día de transición",
    tensionCoherentes: "días coherentes",
    tensionContradictorios: "días en tensión",
    tensionLinea: (nombre, desc, dias, pct) => `<strong>${nombre}</strong> · ${dias} día${dias !== 1 ? "s" : ""} (${pct}%) — ${desc}`,
    tensionResumen: (dias, pct, mag) => `En total, ${dias} de tus días (${pct}%) tuvieron la fuerza en contra del deseo, con una intensidad media de ${mag}.`,
    tensionNiveles: (leve, marcada) => `${leve} leve${leve !== 1 ? "s" : ""} · ${marcada} marcada${marcada !== 1 ? "s" : ""}`,
    tensionPredominante: (nombre) => `tu forma más frecuente: <strong>${nombre}</strong>`,
    secTensionValencia: "tensión entre lo que pasó y cómo lo pensaste",
    introTensionValencia: "Cuando lo material y el pensamiento apuntan a lados distintos: días en que perdiste algo y lo pensaste bien, o ganaste algo y no lo viviste así.",
    valGananciaMal: (n) => `${n} día${n !== 1 ? "s" : ""} de ganancia que no viviste como tal`,
    valPerdidaBien: (n) => `${n} día${n !== 1 ? "s" : ""} de pérdida que pensaste en positivo`,
    // Modificador de tensión junto al estado del día
    enTension: (nombre) => `⚡ en tensión (${nombre})`,
    enTensionMarcada: (nombre) => `⚡ en tensión marcada (${nombre})`,
    tensionExplicaFuerza: (cuad) => cuad === "expAvr"
      ? "tu fuerza fue expansiva pero tu deseo tiraba al otro lado"
      : "tu fuerza se concentró pero tu deseo tiraba hacia afuera",
    secDesbloqueo: "se desbloquea con más días",

    // ── Intros de sección (línea humana bajo cada título) ──
    introEstados: "Cada día se ubica en uno de 8 estados según la combinación de tres ejes: hacia dónde miró tu conciencia (mundo o vos mismo), qué hizo tu fuerza (expandirse o concentrarse) y qué tono tuvo tu cognición (positivo o negativo). Los días sin ningún polo marcado son de transición — también dicen algo. Los nombres y la división en ocho estados se inspiran en los trigramas del I Ching (el Libro de las mutaciones), con una interpretación propia.",
    leyendaTitulo: "los 8 estados",
    ejeMundo: "mundo", ejeVos: "vos mismo",
    ejeExp: "expansión", ejeCon: "concentración",
    ejePos: "positivo", ejeNeg: "negativo",
    introTendencias: "Variables cuya media móvil viene subiendo o bajando sostenidamente en la última semana.",
    introObservaciones: "Cambios puntuales que el análisis detectó en tus últimos días, en una línea cada uno.",
    introRelaciones: "Cuando una variable se mueve, ¿alguna otra la sigue días después? Correlación con retardo — no implica causa.",
    introClustering: "Tus días agrupados por parecido entre sí, mirando las 6 variables a la vez. Los grupos salen de tus propios datos, y cada día se archiva en el más cercano. Ojo con una cosa: el nombre de un grupo es el promedio de todos sus días, así que puede no describir a un día en particular — por eso tu último día aparece primero, con su propia lectura. (Las fases, más abajo, miran en cambio períodos que duran varios días.)",
    introPrecursores: (dias) => `Qué venía pasando en los días anteriores a tus días más marcados, del día antes hasta ${dias} días antes. Esos días previos se comparan con tus días normales del mismo día de la semana, para que la rutina no cuente, y aparece solo lo que se repite antes de esos días más de lo que daría el azar. Asociación, no causa.`,
    introPredictibilidad: "¿Qué tan bien se puede anticipar cada variable? 100% = sigue un patrón fiable (reloj) · 0% = solo se puede observar (clima).",
    introHmm: (K) => `Tu vida agrupada en ${K} fases que duran varios días. A diferencia de los tipos de día — donde cada día se mira solo —, acá importa la permanencia: cuánto dura cada fase y hacia dónde suele pasar después. La cantidad de fases la elige el análisis probando de 2 a 5 y quedándose con la que mejor explica tus datos.`,
    introVocabulario: "Los ítems singulares, fuera de las curvas: qué se repite, qué aparece junto más de lo que el azar explica, y qué es raro. La interpretación es tuya.",
    introVocabularioInicio: "Los ítems singulares, fuera de las curvas: qué se repite. La interpretación es tuya.",

    // ── Estados ──
    diaSing: "día", diaPlur: "días",
    vecesSuf: "veces",
    diasConsecutivos: (n) => `${n} días consecutivos`,
    enExceso: "⚠ en exceso:",

    // ── Tendencias ──
    tendAsc: "ascendente", tendDesc: "descendente",
    tendLinea: (nombre, dir, dias, delta) => `<strong>${nombre}</strong> — tendencia ${dir} (${dias} día${dias > 1 ? "s" : ""}, ${delta > 0 ? "+" : ""}${delta} pts)`,

    // ── Observaciones (plantillas) ──
    obsCuando: (d) => (d === 0 ? "hoy" : d === 1 ? "hace 1 día" : `hace ${d} días`),
    obsSubio: "subió", obsBajo: "bajó",
    obsCpMedia: (nombre, dir, cuando) => `${nombre} ${dir} de nivel ${cuando}.`,
    obsCpVar: (nombre, ratio, cuando) => `${nombre} muestra más oscilación de lo habitual (×${ratio}) ${cuando}.`,
    obsEncima: "por encima", obsDebajo: "por debajo",
    obsDelta: (nombre, pts, dir) => `Esta semana, ${nombre} estuvo ${pts} puntos ${dir} de tu promedio histórico.`,
    obsVacio: "Aún no hay suficientes datos para generar observaciones.",

    // ── Relaciones (lags) ──
    relMismaDir: "en la misma dirección", relOpuesta: "en dirección opuesta",
    relDiaSig: "al día siguiente", relDiasDesp: (d) => `${d} días después`,
    relLinea: (src, dst, lagStr, dir) => `Cuando ${src} cambia, ${dst} suele seguirlo ${lagStr} ${dir}.`,
    relLineaGrupo: (src, sig) => `Cuando ${src} cambia, ${sig.map((x, i) => (i === 0 ? `${x.dst} suele seguirlo ${x.lag} ${x.dir}` : `${x.dst} ${x.lag} ${x.dir}`)).reduce((a, x, i, l) => (i === 0 ? x : a + (i === l.length - 1 ? " y " : ", ") + x), "")}.`,

    // ── Clustering / HMM: vocabulario de etiquetas ──
    lblExterna: "orientación externa", lblInterna: "orientación interna",
    lblExpansivo: "expansivo", lblConcentrado: "concentrado",
    lblCogPos: "cognitivo positivo", lblCogNeg: "cognitivo negativo",
    lblActivo: "activo", lblReposo: "en reposo",
    // La curva emocional y ganancias/pérdidas faltaban en la etiqueta: dos
    // fases que solo se distinguían por ellas salían con el mismo nombre.
    lblAtraccion: "con atracción", lblRechazo: "con rechazo",
    lblGanancias: "con ganancias", lblPerdidas: "con pérdidas",
    lblNeutro: "neutro / mixto",
    lblMasMarcada: " · la más marcada", lblMasSuave: " · la más suave",
    lblDesemboca: (n, pct) => ` — suele desembocar en la fase ${n} (${pct}%)`,
    lblIntAlta: " · intensidad alta",
    lblIntMedia: " · intensidad media",
    lblIntLeve: " · intensidad leve",
    grupo: "grupo", regimen: "fase",
    enUltimos14: (n) => `${n} en últimos 14d`,
    notaEstrella: "★ = el grupo donde quedó archivado tu último día. El nombre del grupo es el promedio de todos sus días, no una descripción de ese día.",
    tuUltimoDia: (f) => `Tu último día — ${f}`,
    hoyCoincide: (g) => `Se parece al grupo ${g}, y el nombre del grupo le queda bien.`,
    hoyNoCoincide: (g, vars) =>
      `Quedó en el grupo ${g} porque es el más cercano en las 6 variables a la vez, pero va al revés que ese grupo en ${vars}. El nombre del grupo no describe este día.`,
    variasVariables: "varias variables",
    hoyLejos: "Además está más lejos de su grupo que el 90% de tus días: hoy no se parece del todo a ninguno de tus tipos.",
    hoyUnico: (n) => `Es la única vez en ${n} días que registrás esta combinación.`,
    hoyRaro: (c, n) => `Solo ${c} de tus ${n} días tienen esta combinación.`,
    hoyComun: (c, n) => `${c} de tus ${n} días tienen esta combinación.`,
    gruposElegidos: (k) => `El análisis probó de 2 a 6 grupos y se quedó con ${k}: es el reparto que mejor separa tus días.`,
    duraTipico: (media, max) => `dura ~${media} días (máx ${max})`,
    transTipicas: "transiciones típicas",
    sinTransiciones: "todavía no hay suficientes días seguidos anotados para medirlas",
    hoyEnRegimenSinManiana: (f) =>
      `Hoy estás en la fase ${f}. Para decir algo de mañana hacen falta más días seguidos anotados.`,
    transLinea: (i, pSeguir, j, pPasa) => `F${i}: sigue ${pSeguir}% / pasa a F${j} ${pPasa}%`,
    diasSemanaLargo: ["domingos", "lunes", "martes", "miércoles", "jueves", "viernes", "sábados"],
    faseDias: (dias) => `sobre todo ${dias.length === 1 ? dias[0] : dias.slice(0, -1).join(", ") + " y " + dias[dias.length - 1]}`,
    maniananaPorDiaTxt: (hoy, man) => `Calculado con lo que pasó en tus ${man} que siguieron a ${hoy} en esta misma fase, no con el promedio de toda la semana.`,
    hoyEnRegimen: (k, probs) => `Hoy estás en la <strong>fase ${k}</strong> · mañana: ${probs}`,
    ultimos14dias: "últimos 14 días",

    // ── Precursores ──
    precObjetivos: {
      tension: "días en tensión (fuerza contra deseo)",
      c2bajo: "días de pensamientos bajos",
      c2alto: "días de pensamientos altos",
      f2bajo: "días de emociones negativas",
      f2alto: "días de emociones positivas",
      m2pos: "días de ganancia",
      m2neg: "días de pérdida",
    },
    precDias: (n, ep) => (ep && ep < n ? `— tus ${n} días más marcados, en ${ep} episodios` : `— tus ${n} días más marcados`),
    precHallazgo: (variable, desvio, tramo) => `${variable}: ${desvio} que lo habitual ${tramo}`,
    precSueno: (h, menos, tramo) => `sueño: ${h}h ${menos ? "menos" : "más"} que lo habitual ${tramo}`,
    precTendencia: (partes) => `también se ve, todavía sin confirmar: ${partes.join(" · ")}`,
    precAvance: (ep, tipo) => `Se están juntando tus días marcados: ${ep} episodios de ${tipo}. Cuantos más episodios, mejor se distingue un aviso del azar.`,
    precTramo: ([desde, hasta]) => {
      if (desde === hasta) return desde === 1 ? "el día anterior" : `${desde} días antes`;
      if (desde === 1) return `en los ${hasta} días previos`;
      return `entre ${desde} y ${hasta} días antes`;
    },

    // ── Predictibilidad ──
    predEtiquetas: { reloj: "reloj", clima: "clima", mixto: "mixto", estable: "estable" },
    predSinEvidencia:
      "no se pudo medir — no hay días registrados dentro del horizonte evaluado",
    predSinVentaja: "puro clima",
    predSinVentajaNota: "«Puro clima» quiere decir que tratar de adivinar cómo va a estar un día en particular no sirve: le acertás más suponiendo que vas a andar como de costumbre.",

    // ── Vocabulario ──
    vocCogLabels: {
      cErrores: "errores", cAciertos: "aciertos", cContemplativo: "contemplación",
      cPreocupado: "preocupado", cIdeasInferioridad: "ideas de inferioridad",
      cCriticaMundo: "crítica al mundo", cIdeasMejoraSelf: "ideas de mejora propia",
      cIdeasMejoraMundo: "ideas de mejora del mundo", cRencor: "rencor",
      cDestacaBelleza: "destaca belleza", cDestacaBueno: "destaca lo bueno",
    },
    vocMatLabels: {
      mGanancia: "ganancia", mPerdida: "pérdida", mSaludPlus: "salud +",
      mSaludMinus: "salud −", mCreacion: "creación", mCierre: "cierre",
      mSanacion: "ayudaste o mejoraste algo", mDano: "daño", mSurgir: "surgir",
      mTerminar: "terminar", mNuevo: "nuevo", mTerminado: "terminado",
      mEsforzado: "esfuerzo", mInercia: "inercia", mRelajado: "relajación",
    },
    vocIntensidad: "intensidad",
    vocDiversidad: (d) => `diversidad: ${d} sentimientos por día en promedio, en los días en que anotás alguno`,
    vocJuntos: "aparecen juntos más que el azar",
    vocNotaPct: "Los porcentajes son sobre el total de sentimientos que registraste: qué parte de tu vida emocional ocupa cada uno.",
    vocNotaFiltro: (probadas, descartadas) => `Se miraron ${probadas} combinaciones y solo quedan las que no se explican por azar. Con tantos intentos algo siempre coincide, así que cada una se mide contra lo que habría dado el azar solo${descartadas > 0 ? `; ${descartadas} ${descartadas === 1 ? "quedó afuera" : "quedaron afuera"} por no llegar` : ""}.`,
    vocCruce: (a, b, juntos, diasA) => `De tus ${diasA} días con <strong>${a}</strong>, <strong>${juntos}</strong> tuvieron también ${b}.`,
    vocFueLabels: { fFuerza: "fuerza", fImpotencia: "impotencia" },
    // Cómo se dice cada cantidad cuando es más (true) o menos (false). Con
    // "más altos/más bajos", "tus pensamientos sobre el mundo son más bajos"
    // sonaba a pensamientos malos: quiere decir que pensás menos en el mundo.
    vocSujetos: {
      cPos: (m) => `tenés ${m ? "más" : "menos"} pensamientos positivos`,
      cMundo: (m) => `pensás ${m ? "más" : "menos"} en el mundo`,
      fExp: (m) => `vas ${m ? "más" : "menos"} hacia la expansión`,
      fAtr: (m) => `sentís ${m ? "más" : "menos"} atracción`,
      fArm: (m) => `sentís ${m ? "más" : "menos"} armonía`,
      fAvr: (m) => `sentís ${m ? "más" : "menos"} rechazo`,
      sueno: (m) => `dormís ${m ? "más" : "menos"}`,
      actividad: (m) => `tenés ${m ? "más" : "menos"} horas de actividad`,
      descanso: (m) => `descansás ${m ? "más" : "menos"}`,
    },
    vocSujetoInt: (nombre) => (m) => `anotás ${nombre} con ${m ? "más" : "menos"} intensidad`,
    // Todo lo que va con una misma respuesta, en un solo párrafo.
    // g: { pares, invs, sems, cants, subens }. Cada par trae sus días (los que
    // tienen dato de las dos respuestas): si no son los del primero, se dicen.
    vocGrupo: (a, g) => {
      const y = listaEs;
      const pares = g.pares || [], invs = g.invs || [], sems = g.sems || [], cants = g.cants || [], subens = g.subens || [];
      const frases = [];
      const dias = [];
      const cab = (pares[0] || invs[0] || {}).dias;
      const de = (x) => (x.dias !== cab ? ` (de ${x.dias})` : "");
      if (pares.length) dias.push(y(pares.map((x, i) => `<strong>${x.juntos}</strong>${de(x)} ${i === 0 ? "tuvieron también " : ""}${x.b}`)));
      if (invs.length) dias.push(y(invs.map((x) => (x.juntos === 0 ? `ninguno${de(x)} tuvo ${x.b}` : `solo <strong>${x.juntos}</strong>${de(x)} ${x.juntos === 1 ? "tuvo" : "tuvieron"} ${x.b}`))));
      if (dias.length) frases.push(`De tus ${cab} días con <strong>${a}</strong>, ${dias.join("; ")}.`);
      const esos = () => (frases.length ? "esos días" : `los días con <strong>${a}</strong>`);
      for (const x of sems) {
        frases.push(`Comparando con tus días iguales de la semana, ${esos()} tuvieron ${x.mas ? "más" : "menos"} seguido ${x.b}: ${x.con}% contra ${x.sin}%.`);
      }
      if (cants.length) {
        const una = (c) => {
          const num = `${c.con}${c.unidad} contra ${c.sin}${c.unidad}`;
          return `${c.suj(c.sube)}${cants.length > 1 ? ` (${num})` : `: ${num}`}`;
        };
        const e = esos();
        frases.push(`${e[0].toUpperCase()}${e.slice(1)} ${y(cants.map(una))}.`);
      }
      // Las que no se ven sin descontar la semana van aparte, y se dice.
      for (const grupo of [subens.filter((x) => !x.oculta), subens.filter((x) => x.oculta)]) {
        if (!grupo.length) continue;
        frases.push(`Cuando ${grupo[0].sujA(true)}, ${y(grupo.map((x) => x.suj(x.igual)))}.` +
          (grupo[0].oculta ? ` ${TPRO.es.rel.oculta}` : ""));
      }
      return frases.join(" ");
    },
    // ── Tu retrato ──
    secRetrato: "tu retrato (conclusión)",
    ret: {
      y: listaEs,
      habitual: "Lo habitual.", semana: "Tu semana.", junto: "Lo que suele ir junto.", cambio: "Lo que fue cambiando.",
      // Sentimientos por cuántos días aparecen.
      enDias: { casiTodos: "en casi todos tus días", mayoria: "en la mayoría de tus días", muchos: "en muchos de tus días" },
      enCorto: { casiTodos: "en casi todos", mayoria: "en la mayoría", muchos: "en muchos" },
      // Cuando los días con sentimientos anotados no son casi todos, las
      // frases de sentimientos empiezan diciendo de qué días se habla.
      sentParcial: "En los días en que anotás sentimientos, ",
      sentFrecuentes: (partes, parcial) => partes.map((p, i) => {
        const nombres = TPRO.es.ret.y(p.nombres);
        return i === 0 ? `${nombres} ${p.nombres.length > 1 ? "están" : "está"} ${TPRO.es.ret[parcial ? "enCorto" : "enDias"][p.nivel]}` : `${nombres} ${TPRO.es.ret.enCorto[p.nivel]}`;
      }).reduce((a, x, i, l) => (i === 0 ? x : a + (i === l.length - 1 ? ", y " : ", ") + x), "") + ".",
      sentMenos: (algunos, pocos, resto) => {
        const y = TPRO.es.ret.y, partes = [];
        if (algunos) partes.push(`${y(algunos)} ${algunos.length > 1 ? "aparecen" : "aparece"} algunos días`);
        if (pocos) partes.push(partes.length ? `${y(pocos)} pocos` : `${y(pocos)} ${pocos.length > 1 ? "aparecen" : "aparece"} pocos días`);
        // "No aparece" habla de lo anotado; "nunca" afirmaba lo que no se sabe.
        const r = resto === "casiNunca" ? "aparece muy poco o no aparece" : "no aparece";
        if (!partes.length) return resto ? `El resto ${r}.` : "";
        const t = partes.join(", y ");
        return `${t[0].toUpperCase()}${t.slice(1)}${resto ? `; el resto ${r}` : ""}.`;
      },
      pos: { mayor: "Lo que pensás es mayormente positivo.", parejo: "Lo que pensás es tan positivo como negativo.", menor: "Lo que pensás es mayormente negativo." },
      cog: (l) => (l.length === 1 ? `De tus pensamientos, lo que más anotás es ${l[0]}.` : `De tus pensamientos, lo que más anotás es ${l[0]}; después, ${TPRO.es.ret.y(l.slice(1))}.`),
      dias: ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"],
      grupoDias: (ws) => {
        const D = TPRO.es.ret.dias, orden = ws.map((w) => (w + 6) % 7).sort((a, b) => a - b);
        const seguidos = orden.every((x, i) => i === 0 || x === orden[i - 1] + 1);
        const nom = (x) => D[(x + 1) % 7];
        if (seguidos && orden.length >= 3) return `de ${nom(orden[0])} a ${nom(orden[orden.length - 1])}`;
        return TPRO.es.ret.y(orden.map(nom));
      },
      // Cómo se dice cada cantidad en la semana: [cuando es más, cuando es menos].
      q: {
        cMundo: ["pensás más en el mundo", "pensás más en vos"],
        cPos: ["lo que pensás es más positivo", "lo que pensás es más negativo"],
        fExp: ["vas más hacia la expansión", "vas más hacia la concentración"],
        fAtr: ["sentís más atracción"], fArm: ["sentís más armonía"], fAvr: ["sentís más rechazo"],
        actividad: ["tenés más actividad"], sueno: ["dormís más"], descanso: ["descansás más"],
      },
      // Un lado sin nada no se dice (antes salía "De lunes a viernes
      // undefined."); el otro, entonces, no dice "es al revés".
      ladoA: (dias, frases, items) => {
        const t = [...frases];
        if (items.length) t.push(`anotás más seguido ${TPRO.es.ret.y(items)}`);
        if (!t.length) return "";
        const cuerpo = t.length > 1 ? `${t.slice(0, -1).join(", ")} y ${t[t.length - 1]}` : t[0];
        return `${dias[0].toUpperCase()}${dias.slice(1)} ${cuerpo}.`;
      },
      ladoB: (dias, frases, items, aVacio) => {
        const t = [...frases];
        if (items.length) t.push(`anotás más seguido ${TPRO.es.ret.y(items)}`);
        const D = `${dias[0].toUpperCase()}${dias.slice(1)}`;
        if (!t.length) return aVacio ? "" : `${D} es al revés.`;
        const cuerpo = t.length > 1 ? `${t.slice(0, -1).join(", ")} y ${t[t.length - 1]}` : t[0];
        return aVacio ? `${D} ${cuerpo}.` : `${D} es al revés: ${cuerpo}.`;
      },
      medio: (dia, mas) => `El ${dia} queda en el medio${mas ? `, y es el día con más ${mas}` : ""}.`,
      posIgual: "Lo positivo de lo que pensás casi no cambia en toda la semana.",
      // Lo que suele ir junto.
      juntoFrase: (a, partes) => `Cuando anotás ${a}, ${partes.map((p, i) => {
        const yy = i === 0 ? "" : "y ";
        return {
          casiSiempre: `${yy}casi siempre anotás también ${p.b}`, mayoria: `${yy}la mayoría de las veces anotás también ${p.b}`,
          mitad: `${yy}la mitad de las veces anotás también ${p.b}`, mas: `${yy}anotás ${p.b} más que otros días`,
          nunca: `${yy}nunca anotás ${p.b}`, casiNunca: `${yy}casi nunca anotás ${p.b}`, menos: `${yy}anotás ${p.b} menos que otros días`,
        }[p.como];
      }).join(", ")}.`,
      // Lo que fue cambiando.
      igual: "Lo que más anotás sigue siendo lo mismo.",
      empieza: (l) => `En la segunda mitad empezás a anotar ${TPRO.es.ret.y(l)}, que antes no anotabas.`,
      deja: (l) => `En la segunda mitad dejás de anotar ${TPRO.es.ret.y(l)}.`,
      mas: (l) => `En la segunda mitad anotás más seguido ${TPRO.es.ret.y(l)}.`,
      menos: (l) => `En la segunda mitad anotás menos seguido ${TPRO.es.ret.y(l)}.`,
      // Porcentajes y horas: las de dos polos se dicen por el polo que sube.
      cant: (l) => `En la segunda mitad ${TPRO.es.ret.y(l.map((x) => TPRO.es.ret.q[x.k][x.mas ? 0 : 1] || TPRO.es.vocSujetos[x.k](x.mas)))}.`,
    },
    // El grado ("algo", "bastante", "mucho") viene de la proporción entre los
    // dos lados: así la frase cambia de tono en vez de aparecer y desaparecer.
    vocGrado: { algo: "algo más", bastante: "bastante más", mucho: "mucho más" },
    vocEspejos: {
      erroresAciertos: (a, b, g) => `Registrás errores en ${a} días y aciertos en ${b} — anotás ${g} ${a > b ? "lo que sale mal que lo que sale bien" : "lo que sale bien que lo que sale mal"}.`,
      mejora: (a, b, g) => `Ideas de mejora: del mundo ${a} días, propias ${b} — tu impulso de mejora apunta ${g} ${a > b ? "hacia afuera que hacia adentro" : "hacia adentro que hacia afuera"}.`,
      critica: (a, b, g) => `Crítica al mundo ${a} días vs destacar lo bueno ${b} — tu mirada al mundo registra ${g} ${a > b ? "lo criticable que lo bueno" : "lo bueno que lo criticable"}.`,
    },
    vocEspejoDias: (k) => `${k} días con las dos respuestas`,
    vocRarezas: "rarezas — aparecieron pocas veces",

    // ── Desbloqueos ──
    desbNombres: {
      coherencia: "coherencia de estados",
      predicciones: "primeras predicciones",
      vocabulario: "vocabulario de tus días",
      tension: "tensión entre fuerza y deseo",
      crosscorr: "relaciones con días de diferencia",
      predictibilidad: "predictibilidad",
      retrato: "tu retrato",
      semana: "tu semana y la anterior",
      juntos: "lo que aparece junto",
      stl: "tendencias y precursores",
      changepoints: "detección de cambios de nivel",
      relaciones: "relaciones entre variables",
      clustering: "tus tipos de día",
      hmm: "fases de tu vida (secuencias)",
      variabilidad: "cambios de variabilidad",
    },
    desbProgreso: (n, min) => `día ${n} de ${min}`,

    // ── Resumen M2 bajo los gráficos ──
    horizonteExcesivo: (pedidos, registrados, sugerido) => `⚠ Estás proyectando ${pedidos} días con ${registrados} días registrados. Más allá de ~${sugerido} días la incertidumbre supera a la señal: la línea punteada se vuelve tenue porque el modelo ya no distingue nada. Podés mirarla igual, sabiendo eso.`,
    diaPuntualTitulo: (fecha, diaSem) => `${fecha} · ${diaSem}`,
    diaPuntualIntro: (dias) => `A ${dias} día${dias !== 1 ? "s" : ""} de tu último registro. Esto es lo que el modelo espera para ese día:`,
    diaPuntualVar: (nombre, valor, inf, sup) => `${nombre}: <strong>${valor}</strong> (entre ${inf} y ${sup})`,
    f2Carga: "carga emocional",
    f2Linea: (pct, pArr, pAbj) => ` — en el ${pct}% de tus días hubo carga emocional marcada (${pArr}% hacia la atracción · ${pAbj}% hacia el rechazo). La curva no oscila: puntúa. La línea plana es la mejor apuesta diaria; la banda muestra el tamaño de los picos que sí ocurren.`,
    f2Pico: (p, n, dias) => ` Probabilidad de un pico fuerte en los próximos ${dias} días: <strong>${p}%</strong> (tuviste ${n}).`,
    m2Movimiento: "eventos materiales",
    m2Linea: (pMov, pG, pP, esp30) => ` — en el ${pMov}% de tus días pasó algo material (ganancia ${pG}% · pérdida ${pP}%). Si el ritmo se mantiene, ~${esp30} de los próximos 30 días traerán algún movimiento.`,
    m2Destacado: (p, dias) => ` Probabilidad de algo destacado (ganancia o pérdida marcada) en los próximos ${dias} días: <strong>${p}%</strong>.`,
    m2Proporcion: (pG, pP, nEv, margen) => ` Cuando algo pasa, en tu historial ${pG}% fueron ganancias y ${pP}% pérdidas (sobre ${nEv} eventos, ±${margen} puntos).`,
    m2Banda: (magG, magP) => ` La banda combina esa frecuencia con el tamaño típico de cada lado (ganancias ~${magG} · pérdidas ~${magP}): no predice qué día, sino cuánto lugar darle a cada posibilidad.`,

    // ── Tooltips de gráficos ──
    tooltipVar: [
      "¿Tu atención estuvo puesta en el mundo (arriba) o en vos mismo (abajo)? Ninguno de los dos polos es mejor: son fases de un ciclo. No se trata de para quién lo hacés —casi todo lo hacemos para nosotros— sino de dónde estuvo tu cabeza: en la tarea o en vos haciéndola.",
      "El tono de tus pensamientos: positivos (arriba) o negativos (abajo). Es la variable más 'clima' de todas: se observa más de lo que se predice.",
      "¿Tu energía se expandió hacia afuera (arriba) o se concentró hacia adentro (abajo)?",
      "Tus emociones con nombre, ordenadas de la atracción intensa (arriba) al rechazo intenso (abajo). El centro no es una emoción: es la plenitud, el estado sin desvío. Las emociones son sus giros — hacia lo que atrae o hacia lo que rechaza.",
      "Actividad y descanso respecto a tu norma de 8h de sueño. La banda sombreada muestra la luz del día en tu ubicación.",
      "Lo que ganaste o perdiste en lo material: bienes, salud, vínculos, ciclos que abren o cierran. La mayoría de los días es neutro — los picos son eventos.",
    ],
    notaM1: "Tomamos el 0 como la norma base de 8h de sueño. La línea representa el promedio entre actividad y descanso extras. La banda sombreada indica la proporción luz/oscuridad del día.",
  },

  en: {
    secEstados: "detected states",
    secPredominante: "predominant · last 14 days",
    secHoy: "today's state",
    secMovimientos: "recent movements",
    secSemana: "your week and the one before",
    introSemana: "The 7 days before → your last 7 days.",
    semPos: "positive thoughts",
    semSueno: "sleep",
    semPct: (x) => `${Math.round(x)}%`,
    semHoras: (x) => `${x.toFixed(1)} h`,
    semDias: (d, de) => (de ? `${d} of ${de} days` : `${d} ${d === 1 ? "day" : "days"}`),
    semCobertura: (k) => `${k} days of each week`,
    semNinguno: "No differences stood out between the two weeks.",
    semTrio: (v) => semTrioPct(v).map((x) => `${x}%`).join(" / "),
    semOtros: { actividad: "activity", descanso: "rest", cMundo: "thoughts about the world", fExp: "expansion", fAtr: "attraction", fArm: "harmony", fAvr: "rejection" },
    introMovimientos: "What moved in your last few days. One line per variable, with everything the analysis found about it.",
    movNinguno: "No changes were detected in your recent days.",
    movTendencia: (dir, dias, delta) => `has been ${dir} (${dias} ${dias === 1 ? "day" : "days"}, ${delta} pts)`,
    movNivelCambio: (dir, cuando) => `shifted level ${cuando} (${dir})`,
    movVarCambio: (ratio, dias, cero) => {
      const cuando = dias <= 7 ? "in the last week" : "in the last two weeks";
      return cero === "despues" ? `stopped varying ${cuando}` : cero === "antes" ? `started to vary ${cuando}`
        : `its variability ${ratio >= 1 ? "rose" : "fell"} ${(ratio >= 1 ? ratio : 1 / ratio).toFixed(1)}× ${cuando}`;
    },
    movNivelActual: (desvio) => `is ${desvio} than what's normal for you`,
    movReversion: (dias, desde, hasta) => `but over the last ${dias} days it turns around: from ${desde} to ${hasta}`,
    movReciente: (dir, dias, desde, hasta) => `has been ${dir} for ${dias} days: from ${desde} to ${hasta}`,
    movUnion: " and ",
    movConvergencia: "◆ three signals agree · ◇ two signals agree. When several calculations point the same way, the movement is more solid than when only one does.",
    secTendencias: "trends",
    secObservaciones: "observations",
    hoySinEstado: "Today wasn't defined by any state: one of the three axes stayed near the center. It's a transition day, not a blank one.",
    proArranque: (n) => `You've logged ${n} ${n === 1 ? "day" : "days"}. Pro analysis isn't a reading of today: it looks for patterns over time, and that takes time. Below is the list of what unlocks and on which day. The first thing arrives at 7 days. Meanwhile, the charts and each day's state already work from the very first entry.`,
    secRelaciones: "relationships between variables",
    rel: {
      intro: "What shows up once your weekly routine is taken out.",
      insuficiente: (n, m) => `Looking for relationships between variables needs at least ${m} logged days. You have ${n}.`,
      c2f2Titulo: "what you think and what you feel",
      c2f2MismoDia: (fuerza) => `On days you think more positively than usual, you also feel more attraction. It's a ${fuerza} relationship.`,
      c2f2MismoDiaNeg: (fuerza) => `On days you think more positively than usual, you feel more rejection. It's a ${fuerza} relationship.`,
      c2f2Estable: "It shows up in both halves of your history.",
      c2f2Evento: (con, sin) => `When something happens to you —a gain or a loss— they move ${con > sin ? "more" : "less"} together than on quiet days.`,
      mismoDiaTitulo: "same-day relationships",
      otrasTitulo: "other same-day relationships",
      lista: (l) => (l.length <= 1 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`),
      linea: (polA, polB) => `On days you lean more toward ${polA} than usual, you also lean more ${TPRO.en.rel.lista([].concat(polB).map((x) => `toward ${x}`))}.`,
      tambien: (polos) => `On those days you also lean more ${TPRO.en.rel.lista(polos.map((x) => `toward ${x}`))}.`,
      ocultaDe: (polos) => `The relationship with ${TPRO.en.rel.lista(polos)} doesn't show without taking out your weekly routine.`,
      grupo: (polos) => {
        const resto = polos.slice(1).map((x) => `toward ${x}`);
        const lista = resto.length > 1 ? `${resto.slice(0, -1).join(", ")} and ${resto[resto.length - 1]}` : resto[0];
        const cuantas = ["", "", "two", "three", "four", "five", "six"][polos.length];
        return `On days you lean more toward ${polos[0]} than usual, you also lean more ${lista}: the ${cuantas} go together.`;
      },
      oculta: "Without taking out your weekly routine it doesn't show.",
      eventosTitulo: "days with a loss or a gain",
      tendencia: (polos) => {
        const h = polos.map((x) => `toward ${x}`);
        const lista = h.length > 1 ? `${h.slice(0, -1).join(", ")} and ${h[h.length - 1]}` : h[0];
        return `On those days there is also a tendency ${lista}, not yet enough to state it.`;
      },
      reaccion: (ev, polo) => `On days with a ${ev} you lean more ${TPRO.en.rel.lista([].concat(polo).map((x) => `toward ${x}`))} than on a quiet day.`,
      quienMasSiente: (ev) => `After a ${ev}, what you feel moves more than what you think.`,
      quienMasPiensa: (ev) => `After a ${ev}, what you think moves more than what you feel.`,
      perdida: "loss", ganancia: "gain",
      diasCon: (n, ev) => `${n} days with a ${ev}`,
      recuperaPiensa: "After a loss, what you think returns to usual before what you feel.",
      recuperaSiente: "After a loss, what you feel returns to usual before what you think.",
      dirTitulo: "from one day to the next",
      dirLinea: (polA, polB) => `The day after leaning more toward ${polA} than usual, you lean more ${TPRO.en.rel.lista([].concat(polB).map((x) => `toward ${x}`))}.`,
      segundoTitulo: "beyond correlation",
      intensidad: (a, b, r) => {
        const l = Array.isArray(b) ? b : [{ b, r }];
        return `On days with more ${a} you ${l[0].r >= 0 ? "also " : ""}have ${TPRO.en.rel.lista(l.map((x) => `${x.r >= 0 ? "more" : "less"} ${x.b}`))}.`;
      },
      intA: { m2: "events", c2: "marked thoughts", f2: "emotional charge" },
      intB: { m2: "events", c2: "marked thoughts", f2: "emotional charge (attraction or rejection, rather than harmony)" },
      condicional: (nombre, ra, rb) => {
        const m = ra > rb ? "more" : "less";
        return {
          "C2F2|evento": `What you think and what you feel move ${m} together on days something happens to you —a gain or a loss— than on quiet days.`,
          "C2F2|C1": `What you think and what you feel move ${m} together on days your awareness faces the world more than usual than on days it faces yourself more.`,
          "F1M1|F2": `Expansion and activity move ${m} together on days you feel more attraction than usual than on days you feel less.`,
        }[nombre] || "";
      },
      interaccion: (d) => `Expansion and activity move ${d > 0 ? "more" : "less"} together on days your awareness faces the world more than usual.`,
      desacople: (pEv, pNo) => `On days something happens to you, what you think and what you feel move away from usual in opposite directions ${pEv > pNo ? "more" : "less"} often than on quiet days.`,
      noLineal: (x, polo) => {
        const X = { M1: "your activity", F1: "your expansion", sueno: "your hours of sleep" }[x] || x;
        return `With ${X} at a middle point you lean more ${TPRO.en.rel.lista([].concat(polo).map((p) => `toward ${p}`))} than at either extreme.`;
      },
      rachaSi: (a, b) => `After 3 or more days in a row leaning more toward ${a} than usual, you lean more toward ${b} than after just 1 or 2.`,
      rachas: (largas, cortas) => (relFin(cortas) ? `${largas} long streaks · ${cortas} short` : `${largas} streaks`),
      lagTitulo: "relationships a few days apart",
      comoTitulo: "how these were found",
      comoLeer: (total) => `Each day is compared with your same weekdays: a Tuesday against your usual Tuesdays. ${total} tests were run together, and only what passed them, showed up in both halves of your history and is large enough to matter appears here. C1 with C2, and C1 with M2, share questions in their formulas, so they don't count.`,
      fuerza: (r) => { const a = Math.abs(r); return a >= 0.6 ? "very strong" : a >= 0.4 ? "clear" : a >= 0.25 ? "moderate" : "weak"; },
    },
    secClustering: "your types of days",
    secPrecursores: "precursors of your extreme days",
    secPredictibilidad: "predictability: clock vs weather",
    secHmm: "phases of your life (sequences)",
    secVocabulario: "vocabulary of your days",
    secDiario: "your journal",
    introDiario: "What you write, read alongside what you log. Everything is computed on this device: the notes never leave it.",
    diarioLargo: (nn, n, pct, largo) => `${nn} notes across ${n} days (${pct}%). Typical length: ${largo} characters.`,
    diarioSesgoParejo: "You write equally on intense and quiet days: the journal doesn't only come out when something happens.",
    diarioProximo: (que, faltan) => `${faltan} more ${faltan === 1 ? "note" : "notes"} unlocks: ${que}.`,
    diarioProxConcordancia: "whether what you write matches what you log",
    diarioProxVocabulario: "your most repeated words and each state's vocabulary",
    diarioProxPrecursoras: "which words appear before your low days",
    diarioSesgoIntensos: "You write mostly on your marked days, not the flat ones: the journal comes out when something happens.",
    diarioSesgoPlanos: "You write more on quiet days than on intense ones: the journal comes out when there's room to write.",
    diarioEstado: (est, pct, lift) => `You write most on your ${est} days: ${pct}% of them have a note, ${lift}× your average.`,
    diarioConcordanciaAlta: (r) => `What you write matches what you log. Your notes and your numbers tell the same story.`,
    diarioConcordanciaBaja: (r) => `What you write and what you log go their own ways. Not an error: the scales may catch something words don't, or the reverse.`,
    diarioConcordanciaInversa: (r) => `Your notes and your numbers point opposite ways. Worth a look: maybe you write what weighs on you and log what you did.`,
    diarioFrecuentes: "words you repeat most",
    diarioConcTodas: "how closely the tone of what you write follows each variable",
    corrMuyFuerte: "follows closely",
    corrClara: "follows",
    corrDebil: "barely follows",
    corrNula: "goes its own way",
    corrSentidoInverso: "in the opposite direction",
    corrHacia: (polo) => `toward ${polo}`,
    diarioConcComoLeer: "Each note's text tone is compared with the value you logged that same day. The pole named is where your day leans when you write in a more positive tone.",
    diarioConcVar: (nombre, r) => `${nombre}: ${r}`,
    diarioConcMejor: (nombre) => `What your writing matches most is <strong>${nombre}</strong>.`,
    diarioVocabTension: (cuad, n) => `on your ${cuad} days (${n} notes)`,
    diarioIndice: "what happened on the days you wrote each word",
    diarioIndiceLinea: (palabra, n, nombre, desvio) => `<strong>${palabra}</strong> (${n} days) — ${nombre}: ${desvio}`,
    diarioPrecObj: (objetivo, nDias) => `before your ${nDias} ${objetivo}`,
    diarioPrecVacias: (cob) => `Precursor words are unlocked, but your notes don't support any yet. For a word to count it has to recur right before your marked days, and you currently write on ${cob} of every 100 days. It's not about more months: it's about writing more often.`,
    diarioVocabEstado: (est, n) => `on your ${est} days (${n} notes)`,
    diarioPrecursoras: (nDias) => `Words appearing in your notes on the days before your ${nDias} lowest-thought days:`,
    diarioPrecursorasNota: "These are associations, not causes. Useful as a heads-up, not as an explanation.",
    diarioPocas: (nn, faltan) => `You have ${nn} ${nn === 1 ? "note" : "notes"}. ${faltan} more opens the journal analysis: what you write, when, and whether your words match your numbers.`,
    secBajaVariacion: "about how you're logging",
    bajaVariacionTxt: (dias, pct) => `In ${dias} logged days, only ${pct}% reached a defined state. Your values keep landing near the center of the scales, and without marked poles the analysis has nothing to tell apart. If that reflects what you lived, it's fine — nothing to fix. But if some days clearly leaned one way, try using the full range: the extremes are part of what happened too.`,
    secTension: "tension: when force goes against desire",
    introTension: "Your force has a direction (expanding or concentrating) and your desire has a sign (attraction or aversion). When they agree, you followed your inclination. When they oppose, something else governed the day: duty, discipline, a decision. Tension is not a logging error or a problem — it's the mark that will was involved. Days with no signal are those where force or desire were too faint to form a pair: neither coherent nor in tension.",
    cuadrantes: {
      expAtr: { nombre: "impulse", desc: "you move toward what draws you; force and desire point the same way" },
      conAvr: { nombre: "withdrawal", desc: "you pull back from what you reject; force and rejection coincide" },
      expAvr: { nombre: "duty", desc: "you moved out toward what didn't draw you; you acted against your inclination" },
      conAtr: { nombre: "restraint", desc: "you held back from what drew you; you sustained the desire without following it" },
    },
    tensionDesglose: (partes) => `With ${partes}.`,
    tensionUnion: " and ",
    tensionItem: (n, nombre, primero) => primero ? `${n} day${n !== 1 ? "s" : ""} of ${nombre}` : `${n} of ${nombre}`,
    tensionSinCuadrantes: "no days with both force and desire marked",
    tensionEstadoHoy: (est) => `Today: <strong>${est}</strong>`,
    tensionHoySin: "no tension",
    tensionHoyTransicion: "transition day",
    tensionCoherentes: "coherent days",
    tensionContradictorios: "days in tension",
    tensionLinea: (nombre, desc, dias, pct) => `<strong>${nombre}</strong> · ${dias} day${dias !== 1 ? "s" : ""} (${pct}%) — ${desc}`,
    tensionResumen: (dias, pct, mag) => `In total, ${dias} of your days (${pct}%) had force against desire, with an average intensity of ${mag}.`,
    tensionNiveles: (leve, marcada) => `${leve} mild · ${marcada} strong`,
    tensionPredominante: (nombre) => `your most frequent form: <strong>${nombre}</strong>`,
    secTensionValencia: "tension between what happened and how you thought about it",
    introTensionValencia: "When the material and the thought point in different directions: days when you lost something and thought well of it, or gained something and didn't live it that way.",
    valGananciaMal: (n) => `${n} day${n !== 1 ? "s" : ""} of gain you didn't experience as such`,
    valPerdidaBien: (n) => `${n} day${n !== 1 ? "s" : ""} of loss you thought about positively`,
    enTension: (nombre) => `⚡ in tension (${nombre})`,
    enTensionMarcada: (nombre) => `⚡ in strong tension (${nombre})`,
    tensionExplicaFuerza: (cuad) => cuad === "expAvr"
      ? "your force was expansive but your desire pulled the other way"
      : "your force concentrated but your desire pulled outward",
    secDesbloqueo: "unlocks with more days",

    introEstados: "Each day lands in one of 8 states based on the combination of three axes: where your awareness looked (the world or yourself), what your force did (expand or concentrate), and the tone of your cognition (positive or negative). Days with no marked pole are transitions — they say something too. The names and the division into eight states are inspired by the trigrams of the I Ching (the Book of Changes), with an interpretation of its own.",
    leyendaTitulo: "the 8 states",
    ejeMundo: "world", ejeVos: "yourself",
    ejeExp: "expansion", ejeCon: "concentration",
    ejePos: "positive", ejeNeg: "negative",
    introTendencias: "Variables whose moving average has been steadily rising or falling over the last week.",
    introObservaciones: "Specific changes the analysis detected in your recent days, one line each.",
    introRelaciones: "When one variable moves, does another follow days later? Lagged correlation — it does not imply cause.",
    introClustering: "Your days grouped by similarity, looking at all 6 variables at once. The groups emerge from your own data, and each day is filed into the nearest one. One caveat: a group's name is the average of all its days, so it may not describe any particular day — which is why your last day appears first, with a reading of its own. (Phases, further down, look at multi-day periods instead.)",
    introPrecursores: (dias) => `What was going on in the days before your most marked days, from the day before up to ${dias} days before. Those prior days are compared with your normal days on the same weekday, so the routine doesn't count, and only what repeats before those days more than chance would give appears. Association, not cause.`,
    introPredictibilidad: "How well can each variable be anticipated? 100% = follows a reliable pattern (clock) · 0% = can only be observed (weather).",
    introHmm: (K) => `Your life grouped into ${K} phases that last several days. Unlike types of days — where each day is seen alone — here persistence matters: how long each phase lasts and where it usually goes next. The number of phases is chosen by the analysis, trying 2 to 5 and keeping the one that best explains your data.`,
    introVocabulario: "The singular items, outside the curves: what repeats, what appears together more than chance explains, and what is rare. The interpretation is yours.",
    introVocabularioInicio: "The singular items, outside the curves: what repeats. The interpretation is yours.",

    diaSing: "day", diaPlur: "days",
    vecesSuf: "times",
    diasConsecutivos: (n) => `${n} consecutive days`,
    enExceso: "⚠ in excess:",

    tendAsc: "rising", tendDesc: "falling",
    tendLinea: (nombre, dir, dias, delta) => `<strong>${nombre}</strong> — ${dir} trend (${dias} day${dias > 1 ? "s" : ""}, ${delta > 0 ? "+" : ""}${delta} pts)`,

    obsCuando: (d) => (d === 0 ? "today" : d === 1 ? "1 day ago" : `${d} days ago`),
    obsSubio: "rose", obsBajo: "dropped",
    obsCpMedia: (nombre, dir, cuando) => `${nombre} ${dir} in level ${cuando}.`,
    obsCpVar: (nombre, ratio, cuando) => `${nombre} shows more oscillation than usual (×${ratio}) ${cuando}.`,
    obsEncima: "above", obsDebajo: "below",
    obsDelta: (nombre, pts, dir) => `This week, ${nombre} was ${pts} points ${dir} your historical average.`,
    obsVacio: "Not enough data yet to generate observations.",

    relMismaDir: "in the same direction", relOpuesta: "in the opposite direction",
    relDiaSig: "the next day", relDiasDesp: (d) => `${d} days later`,
    relLinea: (src, dst, lagStr, dir) => `When ${src} changes, ${dst} tends to follow ${lagStr} ${dir}.`,
    relLineaGrupo: (src, sig) => `When ${src} changes, ${sig.map((x, i) => (i === 0 ? `${x.dst} tends to follow ${x.lag} ${x.dir}` : `${x.dst} ${x.lag} ${x.dir}`)).reduce((a, x, i, l) => (i === 0 ? x : a + (i === l.length - 1 ? " and " : ", ") + x), "")}.`,

    lblExterna: "outward orientation", lblInterna: "inward orientation",
    lblExpansivo: "expansive", lblConcentrado: "concentrated",
    lblCogPos: "positive cognition", lblCogNeg: "negative cognition",
    lblActivo: "active", lblReposo: "at rest",
    lblAtraccion: "with attraction", lblRechazo: "with rejection",
    lblGanancias: "with gains", lblPerdidas: "with losses",
    lblNeutro: "neutral / mixed",
    lblMasMarcada: " · the strongest", lblMasSuave: " · the mildest",
    lblDesemboca: (n, pct) => ` — usually leads into phase ${n} (${pct}%)`,
    lblIntAlta: " · high intensity",
    lblIntMedia: " · medium intensity",
    lblIntLeve: " · low intensity",
    grupo: "group", regimen: "phase",
    enUltimos14: (n) => `${n} in last 14d`,
    notaEstrella: "★ = the group your last logged day was filed into. The group's name is the average of all its days, not a description of that day.",
    tuUltimoDia: (f) => `Your last day — ${f}`,
    hoyCoincide: (g) => `It resembles group ${g}, and the group's name fits it.`,
    hoyNoCoincide: (g, vars) =>
      `It landed in group ${g} because that's the nearest across all 6 variables at once, but it runs opposite to that group in ${vars}. The group's name does not describe this day.`,
    variasVariables: "several variables",
    hoyLejos: "It also sits farther from its group than 90% of your days: today doesn't quite resemble any of your types.",
    hoyUnico: (n) => `It's the only time in ${n} days you've logged this combination.`,
    hoyRaro: (c, n) => `Only ${c} of your ${n} days have this combination.`,
    hoyComun: (c, n) => `${c} of your ${n} days have this combination.`,
    gruposElegidos: (k) => `The analysis tried 2 to 6 groups and settled on ${k}: that split separates your days best.`,
    duraTipico: (media, max) => `lasts ~${media} days (max ${max})`,
    transTipicas: "typical transitions",
    transLinea: (i, pSeguir, j, pPasa) => `P${i}: stays ${pSeguir}% / moves to P${j} ${pPasa}%`,
    diasSemanaLargo: ["Sundays", "Mondays", "Tuesdays", "Wednesdays", "Thursdays", "Fridays", "Saturdays"],
    faseDias: (dias) => `mostly ${dias.length === 1 ? dias[0] : dias.slice(0, -1).join(", ") + " and " + dias[dias.length - 1]}`,
    maniananaPorDiaTxt: (hoy, man) => `Based on what happened on your ${man} that followed ${hoy} in this same phase, not on the whole-week average.`,
    sinTransiciones: "not enough consecutive days logged yet to measure them",
    hoyEnRegimenSinManiana: (f) =>
      `Today you are in phase ${f}. Saying anything about tomorrow needs more consecutive days logged.`,
    hoyEnRegimen: (k, probs) => `Today you are in <strong>phase ${k}</strong> · tomorrow: ${probs}`,
    ultimos14dias: "last 14 days",

    precObjetivos: {
      tension: "days in tension (force against desire)",
      c2bajo: "days of low thoughts",
      c2alto: "days of high thoughts",
      f2bajo: "days of negative emotions",
      f2alto: "days of positive emotions",
      m2pos: "days of gain",
      m2neg: "days of loss",
    },
    precDias: (n, ep) => (ep && ep < n ? `— your ${n} most marked days, in ${ep} episodes` : `— your ${n} most marked days`),
    precHallazgo: (variable, desvio, tramo) => `${variable}: ${desvio} than usual ${tramo}`,
    precSueno: (h, menos, tramo) => `sleep: ${h}h ${menos ? "less" : "more"} than usual ${tramo}`,
    precTendencia: (partes) => `also visible, not yet confirmed: ${partes.join(" · ")}`,
    precAvance: (ep, tipo) => `Your marked days are adding up: ${ep} episodes of ${tipo}. The more episodes, the better a warning sign can be told from chance.`,
    precTramo: ([desde, hasta]) => {
      if (desde === hasta) return desde === 1 ? "the day before" : `${desde} days before`;
      if (desde === 1) return `in the ${hasta} prior days`;
      return `${desde} to ${hasta} days before`;
    },

    predEtiquetas: { reloj: "clock", clima: "weather", mixto: "mixed", estable: "stable" },
    predSinEvidencia:
      "could not be measured — no recorded days within the horizon evaluated",
    predSinVentaja: "pure weather",
    predSinVentajaNota: "\"Pure weather\" means trying to guess how any particular day will go doesn't help: you get closer by assuming you'll be your usual self.",

    vocCogLabels: {
      cErrores: "mistakes", cAciertos: "successes", cContemplativo: "contemplation",
      cPreocupado: "worried", cIdeasInferioridad: "inferiority thoughts",
      cCriticaMundo: "criticism of the world", cIdeasMejoraSelf: "self-improvement ideas",
      cIdeasMejoraMundo: "world-improvement ideas", cRencor: "resentment",
      cDestacaBelleza: "noticing beauty", cDestacaBueno: "noticing the good",
    },
    vocMatLabels: {
      mGanancia: "gain", mPerdida: "loss", mSaludPlus: "health +",
      mSaludMinus: "health −", mCreacion: "creation", mCierre: "completion",
      mSanacion: "you helped or improved something", mDano: "harm", mSurgir: "emergence",
      mTerminar: "ending", mNuevo: "new", mTerminado: "finished",
      mEsforzado: "effort", mInercia: "inertia", mRelajado: "relaxation",
    },
    vocIntensidad: "intensity",
    vocDiversidad: (d) => `diversity: ${d} feelings per day on average, on the days you record any`,
    vocJuntos: "appear together more than chance",
    vocNotaPct: "Percentages are out of all the feelings you logged: what share of your emotional life each one takes up.",
    vocNotaFiltro: (probadas, descartadas) => `${probadas} combinations were examined and only the ones chance does not explain are kept. With that many tries something always lines up, so each one is measured against what chance alone would have given${descartadas > 0 ? `; ${descartadas} did not make it` : ""}.`,
    vocCruce: (a, b, juntos, diasA) => `Of your ${diasA} days with <strong>${a}</strong>, <strong>${juntos}</strong> also had ${b}.`,
    vocFueLabels: { fFuerza: "strength", fImpotencia: "powerlessness" },
    vocSujetos: {
      cPos: (m) => `you have ${m ? "more" : "fewer"} positive thoughts`,
      cMundo: (m) => `you think ${m ? "more" : "less"} about the world`,
      fExp: (m) => `you lean ${m ? "more" : "less"} toward expansion`,
      fAtr: (m) => `you feel ${m ? "more" : "less"} attraction`,
      fArm: (m) => `you feel ${m ? "more" : "less"} harmony`,
      fAvr: (m) => `you feel ${m ? "more" : "less"} rejection`,
      sueno: (m) => `you sleep ${m ? "more" : "less"}`,
      actividad: (m) => `you have ${m ? "more" : "fewer"} hours of activity`,
      descanso: (m) => `you rest ${m ? "more" : "less"}`,
    },
    vocSujetoInt: (nombre) => (m) => `you log ${nombre} with ${m ? "more" : "less"} intensity`,
    vocGrupo: (a, g) => {
      const y = (l) => (l.length <= 1 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`);
      const pares = g.pares || [], invs = g.invs || [], sems = g.sems || [], cants = g.cants || [], subens = g.subens || [];
      const frases = [];
      const dias = [];
      const cab = (pares[0] || invs[0] || {}).dias;
      const de = (x) => (x.dias !== cab ? ` (of ${x.dias})` : "");
      if (pares.length) dias.push(y(pares.map((x, i) => `<strong>${x.juntos}</strong>${de(x)} ${i === 0 ? "also had " : ""}${x.b}`)));
      if (invs.length) dias.push(y(invs.map((x) => (x.juntos === 0 ? `none${de(x)} had ${x.b}` : `only <strong>${x.juntos}</strong>${de(x)} had ${x.b}`))));
      if (dias.length) frases.push(`Of your ${cab} days with <strong>${a}</strong>, ${dias.join("; ")}.`);
      const esos = () => (frases.length ? "those days" : `days with <strong>${a}</strong>`);
      for (const x of sems) {
        frases.push(`Compared with your same weekdays, ${esos()} ${x.mas ? "more" : "less"} often had ${x.b}: ${x.con}% vs ${x.sin}%.`);
      }
      if (cants.length) {
        const una = (c) => {
          const num = `${c.con}${c.unidad} vs ${c.sin}${c.unidad}`;
          return `${c.suj(c.sube)}${cants.length > 1 ? ` (${num})` : `: ${num}`}`;
        };
        frases.push(`On ${esos()} ${y(cants.map(una))}.`);
      }
      for (const grupo of [subens.filter((x) => !x.oculta), subens.filter((x) => x.oculta)]) {
        if (!grupo.length) continue;
        frases.push(`When ${grupo[0].sujA(true)}, ${y(grupo.map((x) => x.suj(x.igual)))}.` +
          (grupo[0].oculta ? ` ${TPRO.en.rel.oculta}` : ""));
      }
      return frases.join(" ");
    },
    secRetrato: "your portrait (conclusion)",
    ret: {
      y: (l) => (l.length <= 1 ? l.join("") : `${l.slice(0, -1).join(", ")} and ${l[l.length - 1]}`),
      habitual: "Your usual.", semana: "Your week.", junto: "What tends to go together.", cambio: "What has been changing.",
      enDias: { casiTodos: "in almost all your days", mayoria: "in most of your days", muchos: "in many of your days" },
      enCorto: { casiTodos: "in almost all", mayoria: "in most", muchos: "in many" },
      sentParcial: "On the days you log feelings, ",
      sentFrecuentes: (partes, parcial) => partes.map((p, i) => {
        const nombres = TPRO.en.ret.y(p.nombres);
        return i === 0 ? `${nombres} ${p.nombres.length > 1 ? "are" : "is"} ${TPRO.en.ret[parcial ? "enCorto" : "enDias"][p.nivel]}` : `${nombres} ${TPRO.en.ret.enCorto[p.nivel]}`;
      }).reduce((a, x, i, l) => (i === 0 ? x : a + (i === l.length - 1 ? ", and " : ", ") + x), "") + ".",
      sentMenos: (algunos, pocos, resto) => {
        const y = TPRO.en.ret.y, partes = [];
        if (algunos) partes.push(`${y(algunos)} ${algunos.length > 1 ? "show" : "shows"} up on some days`);
        if (pocos) partes.push(partes.length ? `${y(pocos)} on few` : `${y(pocos)} ${pocos.length > 1 ? "show" : "shows"} up on few days`);
        const r = resto === "casiNunca" ? "barely shows up or doesn't show up" : "doesn't show up";
        if (!partes.length) return resto ? `The rest ${r}.` : "";
        const t = partes.join(", and ");
        return `${t[0].toUpperCase()}${t.slice(1)}${resto ? `; the rest ${r}` : ""}.`;
      },
      pos: { mayor: "What you think is mostly positive.", parejo: "What you think is as positive as it is negative.", menor: "What you think is mostly negative." },
      cog: (l) => (l.length === 1 ? `Of your thoughts, what you log most is ${l[0]}.` : `Of your thoughts, what you log most is ${l[0]}; then, ${TPRO.en.ret.y(l.slice(1))}.`),
      dias: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
      grupoDias: (ws) => {
        const D = TPRO.en.ret.dias, orden = ws.map((w) => (w + 6) % 7).sort((a, b) => a - b);
        const seguidos = orden.every((x, i) => i === 0 || x === orden[i - 1] + 1);
        const nom = (x) => D[(x + 1) % 7];
        if (seguidos && orden.length >= 3) return `from ${nom(orden[0])} to ${nom(orden[orden.length - 1])}`;
        return `on ${TPRO.en.ret.y(orden.map(nom))}`;
      },
      q: {
        cMundo: ["you think more about the world", "you think more about yourself"],
        cPos: ["what you think is more positive", "what you think is more negative"],
        fExp: ["you lean more toward expansion", "you lean more toward concentration"],
        fAtr: ["you feel more attraction"], fArm: ["you feel more harmony"], fAvr: ["you feel more rejection"],
        actividad: ["you're more active"], sueno: ["you sleep more"], descanso: ["you rest more"],
      },
      ladoA: (dias, frases, items) => {
        const t = [...frases];
        if (items.length) t.push(`you log ${TPRO.en.ret.y(items)} more often`);
        if (!t.length) return "";
        const cuerpo = t.length > 1 ? `${t.slice(0, -1).join(", ")} and ${t[t.length - 1]}` : t[0];
        return `${dias[0].toUpperCase()}${dias.slice(1)} ${cuerpo}.`;
      },
      ladoB: (dias, frases, items, aVacio) => {
        const t = [...frases];
        if (items.length) t.push(`you log ${TPRO.en.ret.y(items)} more often`);
        const D = `${dias[0].toUpperCase()}${dias.slice(1)}`;
        if (!t.length) return aVacio ? "" : `${D} it's the other way around.`;
        const cuerpo = t.length > 1 ? `${t.slice(0, -1).join(", ")} and ${t[t.length - 1]}` : t[0];
        return aVacio ? `${D} ${cuerpo}.` : `${D} it's the other way around: ${cuerpo}.`;
      },
      medio: (dia, mas) => `${dia} is in between${mas ? `, and it's the day with the most ${mas}` : ""}.`,
      posIgual: "How positive your thoughts are barely changes across the week.",
      juntoFrase: (a, partes) => `When you log ${a}, ${partes.map((p, i) => {
        const yy = i === 0 ? "" : "and ";
        return {
          casiSiempre: `${yy}you almost always also log ${p.b}`, mayoria: `${yy}most of the time you also log ${p.b}`,
          mitad: `${yy}half the time you also log ${p.b}`, mas: `${yy}you log ${p.b} more than on other days`,
          nunca: `${yy}you never log ${p.b}`, casiNunca: `${yy}you hardly ever log ${p.b}`, menos: `${yy}you log ${p.b} less than on other days`,
        }[p.como];
      }).join(", ")}.`,
      igual: "What you log most is still the same.",
      empieza: (l) => `In the second half you start logging ${TPRO.en.ret.y(l)}, which you didn't log before.`,
      deja: (l) => `In the second half you stop logging ${TPRO.en.ret.y(l)}.`,
      mas: (l) => `In the second half you log ${TPRO.en.ret.y(l)} more often.`,
      menos: (l) => `In the second half you log ${TPRO.en.ret.y(l)} less often.`,
      cant: (l) => `In the second half ${TPRO.en.ret.y(l.map((x) => TPRO.en.ret.q[x.k][x.mas ? 0 : 1] || TPRO.en.vocSujetos[x.k](x.mas)))}.`,
    },
    vocGrado: { algo: "somewhat more", bastante: "considerably more", mucho: "far more" },
    vocEspejos: {
      erroresAciertos: (a, b, g) => `You log errors on ${a} days and successes on ${b} — you record ${g} ${a > b ? "of what goes wrong than what goes right" : "of what goes right than what goes wrong"}.`,
      mejora: (a, b, g) => `Improvement ideas: about the world ${a} days, about yourself ${b} — your drive to improve points ${g} ${a > b ? "outward than inward" : "inward than outward"}.`,
      critica: (a, b, g) => `Criticism of the world ${a} days vs noticing the good ${b} — your gaze records ${g} ${a > b ? "of the criticizable than the good" : "of the good than the criticizable"}.`,
    },
    vocEspejoDias: (k) => `${k} days with both answers`,
    vocRarezas: "rarities — appeared few times",

    desbNombres: {
      coherencia: "state coherence",
      predicciones: "first predictions",
      vocabulario: "vocabulary of your days",
      tension: "tension between force and desire",
      crosscorr: "relationships a few days apart",
      predictibilidad: "predictability",
      retrato: "your portrait",
      semana: "your week and the one before",
      juntos: "what appears together",
      stl: "trends and precursors",
      changepoints: "level-change detection",
      relaciones: "relationships between variables",
      clustering: "your types of days",
      hmm: "phases of your life (sequences)",
      variabilidad: "changes in variability",
    },
    desbProgreso: (n, min) => `day ${n} of ${min}`,

    horizonteExcesivo: (pedidos, registrados, sugerido) => `⚠ You're projecting ${pedidos} days with ${registrados} days logged. Beyond ~${sugerido} days uncertainty exceeds signal: the dotted line fades because the model no longer distinguishes anything. You can still look at it, knowing that.`,
    diaPuntualTitulo: (fecha, diaSem) => `${fecha} · ${diaSem}`,
    diaPuntualIntro: (dias) => `${dias} day${dias !== 1 ? "s" : ""} from your last entry. This is what the model expects for that day:`,
    diaPuntualVar: (nombre, valor, inf, sup) => `${nombre}: <strong>${valor}</strong> (between ${inf} and ${sup})`,
    f2Carga: "emotional charge",
    f2Linea: (pct, pArr, pAbj) => ` — ${pct}% of your days carried marked emotional charge (${pArr}% toward attraction · ${pAbj}% toward rejection). The curve doesn't oscillate: it spikes. The flat line is the best daily bet; the band shows the size of the spikes that do occur.`,
    f2Pico: (p, n, dias) => ` Probability of a strong spike in the next ${dias} days: <strong>${p}%</strong> (you've had ${n}).`,
    m2Movimiento: "material events",
    m2Linea: (pMov, pG, pP, esp30) => ` — something material happened on ${pMov}% of your days (gain ${pG}% · loss ${pP}%). If the pace holds, ~${esp30} of the next 30 days will bring some movement.`,
    m2Destacado: (p, dias) => ` Probability of something notable (marked gain or loss) in the next ${dias} days: <strong>${p}%</strong>.`,
    m2Proporcion: (pG, pP, nEv, margen) => ` When something happens, in your history ${pG}% were gains and ${pP}% losses (over ${nEv} events, ±${margen} points).`,
    m2Banda: (magG, magP) => ` The band combines that frequency with each side's typical size (gains ~${magG} · losses ~${magP}): it doesn't predict which day, but how much room to give each possibility.`,

    tooltipVar: [
      "Was your attention on the world (up) or on yourself (down)? Neither pole is better: they are phases of a cycle. It is not about who you do it for —we do almost everything for ourselves— but about where your head was: on the task, or on yourself doing it.",
      "The tone of your thoughts: positive (up) or negative (down). The most 'weather-like' variable of all: observed more than predicted.",
      "Did your energy expand outward (up) or concentrate inward (down)?",
      "Your named emotions, ordered from intense attraction (up) to intense rejection (down). The center is not an emotion: it is fullness, the state without deviation. Emotions are its turns — toward what draws or what repels.",
      "Activity and rest relative to your 8h sleep norm. The shaded band shows daylight at your location.",
      "What you gained or lost materially: goods, health, bonds, cycles opening or closing. Most days are neutral — the spikes are events.",
    ],
    notaM1: "We take 0 as the base norm of 8h of sleep. The line represents the average of extra activity and rest. The shaded band shows the day's light/darkness proportion.",
  },
};

function tpro() {
  return TPRO[idioma] || TPRO.es;
}

function nombresVar() {
  return NOMBRES_VAR_I18N[idioma] || NOMBRES_VAR_ES;
}

// Etiqueta descriptiva de un perfil de 6 promedios (clustering y HMM)
function etiquetaPerfil(perfil, conIntensidad) {
  const P = tpro();
  const [c1, c2, f1, f2, m1, m2] = perfil;
  const partes = [];
  if (Math.abs(c1) > 15) partes.push(c1 > 0 ? P.lblExterna : P.lblInterna);
  if (Math.abs(f1) > 15) partes.push(f1 > 0 ? P.lblExpansivo : P.lblConcentrado);
  if (Math.abs(c2) > 15) partes.push(c2 > 0 ? P.lblCogPos : P.lblCogNeg);
  if (Math.abs(m1) > 15) partes.push(m1 > 0 ? P.lblActivo : P.lblReposo);
  // F2 y M2 entraron después: sin ellas, una fase cuyo único rasgo propio era
  // el rechazo salía con el mismo nombre que otra que no lo tenía.
  if (Math.abs(f2) > 15) partes.push(f2 > 0 ? P.lblAtraccion : P.lblRechazo);
  if (Math.abs(m2) > 15) partes.push(m2 > 0 ? P.lblGanancias : P.lblPerdidas);
  let etiqueta = partes.length ? partes.join(" · ") : P.lblNeutro;
  if (conIntensidad && partes.length) {
    // Distingue grupos con la misma dirección pero distinta fuerza
    const magnitud = (Math.abs(c1) + Math.abs(f1) + Math.abs(m1)) / 3;
    etiqueta += magnitud >= 40 ? P.lblIntAlta : magnitud >= 20 ? P.lblIntMedia : P.lblIntLeve;
  }
  return etiqueta;
}

// Texto localizado de un estado (ESTADOS_DEF con campo en:{})
function locEstado(def) {
  if (!def) return null;
  if (idioma === "en" && def.en) return { nombre: def.en.nombre, calif: def.en.calif, desc: def.en.desc, exceso: def.en.exceso };
  return { nombre: def.nombre, calif: def.calif, desc: def.desc, exceso: def.exceso };
}


// ── Cambios recientes de nivel o de variabilidad ──
// Mira si en las últimas dos semanas una variable cambió de nivel, o si pasó
// a variar más o menos.
//  - Lo de siempre se mide antes de las últimas dos semanas: el promedio de
//    cada día de la semana, el desvío y las rachas. Si se midieran con todo,
//    el cambio que se busca entraría en su propia referencia.
//  - El desvío tiene un piso en puntos: una variable que nunca se movió y de
//    pronto se mueve también cambió, y una diferencia de milésimas no es un
//    cambio aunque el historial sea casi constante. Por eso, además de los
//    mínimos relativos, hay mínimos en puntos.
//  - El margen de error es uno solo para toda la sección (1 en 20), repartido
//    entre las 6 variables, las dos cosas que se miran y los días candidatos.
//    Y cuenta con cuántos días sueltos equivale el historial: con poco
//    historial, o con días muy parecidos entre sí, lo de siempre se conoce
//    peor y hace falta un cambio más grande.
//  - Nivel: lo que vino después del día candidato (5 días anotados o más)
//    contra las 4 semanas anteriores, contando las rachas según el largo de
//    cada tramo. El desvío es el de siempre, o el de esos mismos días si es
//    mayor. Los últimos 3 días tienen que seguir en el nivel nuevo, y la
//    semana anterior al día candidato no tiene que estar ya en él. Entre los
//    días que pasan, se elige el de mayor diferencia en desvíos, no el de
//    menor p: con cambios grandes la p se vuelve cero para todos y ganaba el
//    primero.
//  - Variabilidad: cuánto varía un tramo alrededor de su nivel, dejando que
//    el nivel cambie hasta dos veces (si no, un cambio de nivel, unos días
//    en otro nivel o un día raro se leían como más variabilidad). Lo
//    esperable sale del propio historial: la misma cuenta en todos los
//    tramos anteriores del mismo largo. Así no hace falta suponer cómo se
//    reparten los valores ni cuánto se parecen los días seguidos. Tiene que
//    haber cambiado también respecto de las 4 semanas anteriores, al doble o
//    a la mitad, en las dos mitades, y no venir ya de la semana anterior. Se
//    dice el período (la última semana o las últimas dos), no el día. Los
//    tramos son de días de calendario (ver abajo).
// Medido con 1.000 historiales de 150 días por caso (6 variables, rutina
// semanal, 1 de cada 10 días sin anotar; un desvío son 20 puntos), con días
// sueltos, con días algo parecidos y con días muy parecidos entre sí
// (memoria 0 / 0,5 / 0,85). Sin ningún cambio, algo aparece en 4 / 4 / 0 (con
// la versión anterior, y 200 historiales: 11 / 7 / 5); con 60 días de
// historial, en 1 / 9 / 28. Un cambio de nivel de hace 10 días que se
// mantiene se dice en 83 / 22 / 2 si es de 1 desvío, en 711 / 205 / 19 si es
// de 2 y en 981 / 642 / 130 si es de 3 (con días muy parecidos casi no se
// puede distinguir de una racha), y el día queda a 2 o menos del verdadero
// en 19 de cada 20. Cuando solo cambia el nivel, la variabilidad no se dice
// nunca (antes, con días sueltos, en 1 de cada 20). Una variabilidad que
// hace 11 días pasó al doble se dice en 196 / 189 / 201; al triple, en 719 /
// 713 / 809; si desapareció, en 874 / 921 / 941.
// Lo que todavía confunde, de cada 1.000 con días sueltos: una variabilidad
// que cambió hace 25 días se dice como reciente en 95; un cambio de nivel
// de 4 desvíos de hace 18 días, como de hace 13, en 45; uno que duró 8 días
// y volvió hace 3, en 45; un solo día muy raro, como más variabilidad, en 10.
const CAMBIO_DESPUES_MIN = 5; // días anotados después del cambio, para el nivel
const CAMBIO_VAR_MIN = 6; // ídem, para la variabilidad
const CAMBIO_ANTES = 28;
const CAMBIO_PISO_SD = 2; // puntos: por debajo, la variable no se mueve
const CAMBIO_MIN_NIVEL = 10; // puntos, como "está más alto que lo normal"
const CAMBIO_MIN_VAR = 5; // puntos de desvío
const CAMBIO_MIN_TRAMOS = 6; // tramos anteriores para saber qué es lo esperable
// Margen de toda la sección: 1 en 20, repartido entre las 6 variables y las
// dos cosas que se miran en cada una (nivel y variabilidad).
const CAMBIO_ALFA = 0.05 / 12;
// Días para mirar la variabilidad de las dos últimas semanas: esas dos
// semanas y, antes, tantos tramos de dos semanas como hacen falta para saber
// qué es lo esperable. La de la última semana sola puede aparecer antes.
const CAMBIO_VAR_DIAS = 14 + CAMBIO_MIN_TRAMOS * 14;

// Variabilidad de un tramo alrededor de su nivel, dejando que el nivel
// cambie hasta dos veces: la menor suma de cuadrados entre todas las maneras
// de partirlo en tres pedazos seguidos. Así no cuentan como variabilidad un
// cambio de nivel a mitad del tramo, ni unos días en otro nivel que después
// vuelven, ni un solo día raro (un pedazo de un día).
function cambioVarTramo(y) {
  const n = y.length;
  if (n < 5) return null;
  const s1 = [0], s2 = [0];
  for (const x of y) { s1.push(s1[s1.length - 1] + x); s2.push(s2[s2.length - 1] + x * x); }
  const sc = (a, b) => (b > a ? Math.max(0, s2[b] - s2[a] - (s1[b] - s1[a]) ** 2 / (b - a)) : 0);
  let mejor = Infinity;
  for (let i = 0; i <= n; i++) for (let j = i; j <= n; j++) mejor = Math.min(mejor, sc(0, i) + sc(i, j) + sc(j, n));
  return mejor / (n - 3);
}
// Tramos seguidos de L días de calendario, hacia atrás desde `fin` y sin
// pasar de `desde`: los valores anotados de cada uno, si son al menos `min`.
// Un tramo de referencia puede tener menos datos que el reciente (5 de 14
// días, si antes se anotaba poco). Medido con 300 historiales por caso, sin
// cambios, que antes se anotaban 6 de cada 10 días o 1 de cada 3 y las dos
// últimas semanas todos, con días sueltos, algo y muy parecidos entre sí: no
// apareció ninguna variabilidad falsa (0 en 1.800 series en cada caso). Lo
// que se pierde es ver cambios reales: un aumento al triple se ve en 30 a
// 107 de 300, contra 236 a 275 con días parejos.
function cambioVentanas(cal, fin, L, desde, min) {
  const out = [];
  for (let f = fin; f - L >= desde; f -= L) {
    const y = cal.slice(f - L, f).filter(Number.isFinite);
    if (y.length >= min) out.push(y);
  }
  return out;
}

// Lo de siempre de una variable, medido solo con los días anteriores a
// `corte`: el promedio de cada día de la semana, el desvío (con su piso) y
// cuánto se parecen los días seguidos. Devuelve también cuánto se aparta
// cada día, incluidos los recientes, del promedio de su día de la semana.
function cambioReferencia(cal, d0, corte) {
  const dowC = cal.map((_, t) => (d0 + t) % 7);
  const porDia = [0, 1, 2, 3, 4, 5, 6].map((w) => cal.filter((x, t) => t < corte && Number.isFinite(x) && dowC[t] === w));
  if (porDia.some((d) => d.length < 3)) return null;
  const mw = porDia.map(relMedia);
  const res = cal.map((x, t) => (Number.isFinite(x) ? x - mw[dowC[t]] : null));
  const pre = res.slice(0, corte), pf = pre.filter(Number.isFinite);
  let sc0 = 0;
  for (const x of pf) sc0 += x * x; // ya están centrados por día de la semana
  const sd = Math.max(Math.sqrt(sc0 / Math.max(1, pf.length - 7)), CAMBIO_PISO_SD);
  // Rachas: cuánto se parecen los días seguidos, hasta donde deja de notarse.
  const ac = [];
  for (let L = 1; L <= 14 && sc0 > 1e-12; L++) {
    let c = 0, k = 0;
    for (let t = L; t < pre.length; t++) if (Number.isFinite(pre[t]) && Number.isFinite(pre[t - L])) { c += pre[t] * pre[t - L]; k++; }
    const r = k ? (c / k) / (sc0 / pf.length) : 0;
    if (!(r > 0)) break;
    ac.push(Math.min(r, 0.99));
  }
  // Cuánto más incierto es el promedio de n días seguidos que el de n días sueltos.
  const racha = (n) => { let s = 0; for (let k = 1; k < n && k <= ac.length; k++) s += (1 - k / n) * ac[k - 1]; return 1 + 2 * s; };
  // Con cuántos días sueltos equivale lo medido: el desvío sale de ahí, y con
  // poco historial o días muy parecidos entre sí se conoce peor.
  const gl = Math.max(1, (pf.length - 7) / (1 + 2 * ac.reduce((s, r) => s + r, 0)));
  return { mw, res, sd, ac, racha, gl };
}

function cambiosRecientes(scores, fechas) {
  const out = [];
  if (!fechas || !fechas.length) return out;
  const d0 = new Date(fechas[0]).getDay();
  for (let v = 0; v < 6; v++) {
    const cal = serieCalendario(scores[v], fechas);
    const N = cal.length;
    if (N < CAMBIO_ANTES + 14) continue;
    const corte = N - 14; // lo de siempre se mide antes de este día
    const R = cambioReferencia(cal, d0, corte);
    if (!R) continue;
    const { res, sd, racha, gl } = R;

    const candidatos = [];
    for (let c = corte; c <= N - CAMBIO_DESPUES_MIN; c++) if (c > 0) candidatos.push(c);

    // ── Nivel ──
    const alfa = CAMBIO_ALFA / candidatos.length;
    let mejorNivel = null;
    for (const c of candidatos) {
      const desp = res.slice(c).filter(Number.isFinite), antes = res.slice(Math.max(0, c - CAMBIO_ANTES), c).filter(Number.isFinite);
      if (desp.length < CAMBIO_DESPUES_MIN || antes.length < 14) continue;
      const mA = relMedia(antes), dif = relMedia(desp) - mA, s = Math.sign(dif);
      // La diferencia de un grupo de días con las 4 semanas anteriores, en
      // desvíos de su propio margen (las rachas cuentan según el largo). El
      // desvío es el de siempre, o el de estos mismos días si es mayor: con
      // más ruido cualquier semana parece otro nivel; si lo de después no es
      // parejo, el cambio no empezó ese día; y si en las semanas de antes
      // hubo unos días muy bajos, volver a lo de siempre no es subir.
      const sdL = Math.max(sd, relDesvio(desp), relDesvio(antes));
      const enDesvios = (a) => (relMedia(a) - mA) / (sdL * Math.sqrt(racha(a.length) / a.length + racha(antes.length) / antes.length));
      const z = enDesvios(desp);
      if (Math.abs(dif) < Math.max(0.5 * sd, CAMBIO_MIN_NIVEL) || !(relPT(z, gl) < alfa)) continue;
      // Los últimos 3 días siguen en el nivel nuevo, también por sí solos: un
      // cambio que ya volvió no es un cambio de nivel.
      const ultimos = desp.slice(-3);
      if ((relMedia(ultimos) - mA) * s < 0.5 * Math.abs(dif) || enDesvios(ultimos) * s < 2) continue;
      // Ya venía de antes: la semana anterior al día candidato ya estaba, al
      // menos en un tercio, en el nivel nuevo. Entonces el cambio es más viejo
      // que ese día (y si es el primer día que se mira, más viejo que estas
      // dos semanas).
      const previa = res.slice(Math.max(0, c - 7), c).filter(Number.isFinite), vieja = res.slice(Math.max(0, c - CAMBIO_ANTES), Math.max(0, c - 7)).filter(Number.isFinite);
      if (previa.length >= 3 && vieja.length >= 7 && (relMedia(previa) - relMedia(vieja)) * s >= Math.abs(dif) / 3) continue;
      if (!mejorNivel || Math.abs(z) > Math.abs(mejorNivel.z)) mejorNivel = { c, z, dir: s > 0 ? "+" : "-" };
    }
    if (mejorNivel) out.push({ k: "cpMedia", v, dir: mejorNivel.dir, d: N - 1 - mejorNivel.c });

    // ── Variabilidad ──
    // Con los valores tal cual, no con lo que se apartan de su día de la
    // semana: si una variable con rutina semanal se queda quieta, lo que se
    // aparta de la rutina sigue variando, y lo que la persona ve es que dejó
    // de variar. La rutina entra igual en lo esperable, porque sale de tramos
    // del mismo largo.
    // Los tramos son de días de calendario, no de registros: si antes se
    // anotaba día por medio, 14 registros eran 4 semanas, y con días que se
    // parecen a los vecinos, 4 semanas varían más que 2. Lo esperable salía
    // más alto y un aumento real se veía menos. Medido con 400 historiales que
    // antes se anotaban día por medio: con días muy parecidos entre sí, un
    // aumento al triple se decía en 9 y ahora en 20; sin cambios, nunca.
    const cubo = (tramos) => tramos.map((y) => Math.cbrt(cambioVarTramo(y)));
    const semanas = cubo(cambioVentanas(cal, corte, 7, 0, 5)), semanaTipica = semanas.length >= CAMBIO_MIN_TRAMOS ? relMedia(semanas) ** 1.5 : null;
    const variab = (c) => {
      const L = N - c, desp = cal.slice(c).filter(Number.isFinite), antes = cambioVentanas(cal, c, L, Math.max(0, c - CAMBIO_ANTES), 5);
      const nD = desp.length;
      if (nD < CAMBIO_VAR_MIN || antes.length < 2) return null;
      const ref = cubo(cambioVentanas(cal, corte, L, 0, 5)); // lo esperable: todos los tramos anteriores del mismo largo
      if (ref.length < CAMBIO_MIN_TRAMOS) return null;
      const tD = Math.cbrt(cambioVarTramo(desp)), mT = relMedia(ref);
      // La dispersión entre tramos no puede ser menor que la que habría con días sueltos.
      const sT = Math.max(relDesvio(ref), Math.sqrt(2 / (nD - 3)) / 3 * Math.max(mT, Math.cbrt(CAMBIO_PISO_SD ** 2)));
      const t = (tD - mT) / (sT * Math.sqrt(1 + 1 / ref.length));
      return { L, desp, antes, nD, t, p: relPT(t, ref.length - 1), sdD: tD ** 1.5 };
    };
    // Primero, si hubo un cambio: la última semana y las últimas dos, las dos
    // únicas pruebas. Después, desde cuándo: el día que mejor lo muestra entre
    // los que cumplen todo lo demás. De ese día se dice solo si cae en la
    // última semana o en las últimas dos: con tan pocos días, el día exacto
    // desde el que algo varía distinto no se puede saber (medido: quedaba a
    // más de 2 días del verdadero en 1 de cada 4).
    const puertas = [N - 14, N - 7].map(variab).filter((x) => x && x.p < CAMBIO_ALFA / 2);
    if (!puertas.length) continue;
    const s = Math.sign(puertas.reduce((m, x) => (x.p < m.p ? x : m)).t);
    let mejorVar = null;
    for (let c = corte; c <= N - CAMBIO_VAR_MIN; c++) {
      const x = variab(c);
      if (!x || Math.sign(x.t) !== s) continue;
      const sdA = relMedia(cubo(x.antes)) ** 1.5;
      const ratio = Math.max(x.sdD, CAMBIO_PISO_SD) / Math.max(sdA, CAMBIO_PISO_SD);
      if (!(ratio >= 2 || ratio <= 0.5) || Math.abs(x.sdD - sdA) < CAMBIO_MIN_VAR || Math.sign(x.sdD - sdA) !== s) continue;
      // Las dos mitades, contra tramos de ese mismo largo de las 4 semanas anteriores.
      const hv = x.nD >> 1, medio = Math.sqrt(ratio);
      const mitades = cambioVentanas(cal, c, Math.ceil(x.L / 2), Math.max(0, c - CAMBIO_ANTES), 3);
      if (!mitades.length) continue;
      const sdAh = Math.max(Math.sqrt(relMedia(mitades.map((y) => relDesvio(y) ** 2))), CAMBIO_PISO_SD);
      const mitad = (y) => { const q = Math.max(relDesvio(y), CAMBIO_PISO_SD) / sdAh; return ratio > 1 ? q >= medio : q <= medio; };
      if (!mitad(x.desp.slice(0, hv)) || !mitad(x.desp.slice(x.nD - hv))) continue;
      // Ya venía de antes: la semana anterior al día candidato ya variaba así
      // (contra lo que varía una semana cualquiera).
      const previa = cal.slice(Math.max(0, c - 7), c).filter(Number.isFinite);
      if (previa.length >= 5 && semanaTipica !== null) {
        const q = Math.max(Math.sqrt(cambioVarTramo(previa)), CAMBIO_PISO_SD) / Math.max(semanaTipica, CAMBIO_PISO_SD);
        if (ratio > 1 ? q >= medio : q <= medio) continue;
      }
      if (!mejorVar || x.p < mejorVar.p || (x.p === mejorVar.p && Math.abs(x.t) > Math.abs(mejorVar.t)))
        mejorVar = { p: x.p, t: x.t, dias: N - c <= 7 ? 7 : 14, ratio: +ratio.toFixed(2), cero: x.sdD < CAMBIO_PISO_SD ? "despues" : sdA < CAMBIO_PISO_SD ? "antes" : null };
    }
    if (mejorVar) out.push({ k: "cpVar", v, dias: mejorVar.dias, ratio: mejorVar.ratio, cero: mejorVar.cero });
  }
  return out;
}

function generarPlantillas(scores, fechas, changepoints6, crossCorrs, coherencia) {
  const textos = [];
  const n = fechas.length;

  // 1. Cambios recientes de nivel o de variabilidad (últimos 14 días)
  if (n >= 45) textos.push(...cambiosRecientes(scores, fechas));

  // 2. Lags fuertes
  // Lags — se muestran en "relaciones entre variables", no aquí

  // 4. Delta vs baseline (últimos 7 días vs histórico)
  if (n >= 14) {
    for (let v = 0; v < 6; v++) {
      const serie = scores[v];
      const baseline = serie.reduce((a, b) => a + b, 0) / n;
      const reciente = serie.slice(-7).reduce((a, b) => a + b, 0) / 7;
      const delta = reciente - baseline;
      if (Math.abs(delta) >= 10) {
        textos.push({ k: "delta", v, pts: Math.abs(delta).toFixed(0), dir: delta > 0 ? "+" : "-" });
      }
    }
  }

  return textos.length > 0 ? textos : [{ k: "vacio" }];
}

// ── Runner principal pro ────────────────────────────────────────────────────

// ── STL light: tendencia suavizada por media móvil 7 días ──────────────────
// Una reversión necesita al menos estos días seguidos en contra de la
// tendencia y este recorrido: con menos, es ruido de un día suelto.
const REVERSION_MIN_DIAS = 3;
const REVERSION_MIN_PTS = 20;
// Una tendencia necesita al menos estos días seguidos en la misma dirección.
// Con 1 día se reportaba el último escalón de la media suavizada como si fuera
// una tendencia: era el 53% de los casos, y producía frases contradictorias
// ("viene descendente 1 día, pero en los últimos 3 días se da vuelta").
const TENDENCIA_MIN_DIAS = 3;

function calcularSTL(scores, n, fechas = null) {
  if (n < 30) return [];
  const VENTANA = 7;
  const resultados = [];
  const prom = (a) => {
    const f = a.filter(Number.isFinite);
    return f.length ? f.reduce((s, x) => s + x, 0) / f.length : null;
  };

  for (let v = 0; v < 6; v++) {
    // Todo en días de calendario. Antes la "ventana de 7 días" eran 7
    // registros y "la última semana" los últimos 7 registros: con días sin
    // anotar, eso podía abarcar tres semanas y la tendencia se comparaba
    // contra un tramo de otra época.
    const cal = serieCalendario(scores[v], fechas);
    const nc = cal.length;
    if (nc < 14) continue;
    const media = Math.floor(VENTANA / 2);
    const tendencia = cal.map((_, i) =>
      prom(cal.slice(Math.max(0, i - media), Math.min(nc - 1, i + media) + 1)));

    // Comparar tendencia últimos 7 días vs los 7 días anteriores
    const mediaRec = prom(tendencia.slice(-7));
    const mediaAnt = prom(tendencia.slice(-14, -7));
    if (mediaRec === null || mediaAnt === null) continue;
    const delta = mediaRec - mediaAnt;

    if (Math.abs(delta) < 8) continue; // cambio no significativo

    // Días de calendario consecutivos en la misma dirección. Un día sin
    // anotar corta la cuenta: no se puede afirmar que siguió bajando.
    const dir = delta > 0 ? 1 : -1;
    let diasConsecutivos = 0;
    for (let i = nc - 1; i > 0; i--) {
      const a = tendencia[i], b = tendencia[i - 1];
      if (a === null || b === null) break;
      if ((a - b) * dir > 0) diasConsecutivos++;
      else break;
    }
    diasConsecutivos = Math.max(diasConsecutivos, 1);
    const serie = scores[v];

    // ── Reversión reciente ──
    // La tendencia mira la media de la última semana, que arrastra lo que pasó
    // hace días. Cuando los valores CRUDOS de los últimos días van en contra,
    // decir solo "viene bajando" contradice lo que la persona ve en la curva.
    // Se reporta la reversión cuando hay al menos REVERSION_MIN_DIAS seguidos
    // en contra y el recorrido supera REVERSION_MIN_PTS.
    let reversion = null;
    {
      // También en días de calendario, y sobre el último día ANOTADO: decir
      // "cuatro días seguidos subiendo" exige cuatro días seguidos.
      let fin = nc - 1;
      while (fin >= 0 && !Number.isFinite(cal[fin])) fin--;
      let seguidos = 1;
      for (let i = fin; i > 0 && seguidos < 8; i--) {
        const a = cal[i], b = cal[i - 1];
        if (!Number.isFinite(a) || !Number.isFinite(b)) break;
        if ((a - b) * dir < 0) seguidos++;
        else break;
      }
      if (fin >= 0 && seguidos >= REVERSION_MIN_DIAS) {
        const desde = cal[fin - seguidos + 1];
        const hasta = cal[fin];
        if (Number.isFinite(desde) && Math.abs(hasta - desde) >= REVERSION_MIN_PTS) {
          reversion = { dias: seguidos, desde: Math.round(desde), hasta: Math.round(hasta) };
        }
      }
    }

    // Si no hay tendencia sostenida y tampoco reversión, no hay nada que decir.
    // Si la reversión es igual o más larga que la tendencia, lo viejo es la
    // tendencia: se muestra solo el movimiento reciente.
    const tendenciaVale = diasConsecutivos >= TENDENCIA_MIN_DIAS;
    const soloReversion = reversion && (!tendenciaVale || reversion.dias >= diasConsecutivos);
    if (!tendenciaVale && !reversion) continue;

    resultados.push({
      v,
      delta: Math.round(delta),
      dir: dir > 0 ? "ascendente" : "descendente",
      diasConsecutivos,
      // El último día del calendario puede no estar anotado: se informa el
      // último valor que existe de verdad.
      valorActual: Math.round(
        [...tendencia].reverse().find(Number.isFinite) ?? mediaRec,
      ),
      reversion,
      soloReversion,
    });
  }

  return resultados;
}

// ── K-means clustering de días ──────────────────────────────────────────────
function calcularClustering(scores, n, fechas) {
  if (n < 60) return null;

  const ITERS = 60;
  const K_MIN = 2, K_MAX = 6;
  const NOMBRES_VAR = ["C1", "C2", "F1", "F2", "M1", "M2"];

  // Construir matriz de puntos: cada día = vector de 6 scores normalizados
  const puntos = [];
  for (let i = 0; i < n; i++) {
    puntos.push([
      scores[0][i], scores[1][i], scores[2][i],
      scores[3][i], scores[4][i], scores[5][i],
    ]);
  }

  // Normalizar dividiendo por la dispersión de cada variable.
  //
  // Antes era min-máx, y tenía dos problemas. Uno: estiraba todas las
  // variables al mismo rango sin importar cuánto se mueven de verdad. Si F1
  // recorre 194 puntos y M2 apenas 60, min-máx los iguala y un punto de M2
  // termina pesando tres veces un punto de F1 al decidir a qué grupo va un
  // día. Dos: el rango lo fijaban el día más alto y el más bajo, así que un
  // solo día extremo recalibraba la escala de todos los demás.
  //
  // Dividir por el desvío arregla las dos cosas y además conserva el cero:
  // estas escalas son de dos polos y el 0 es el equilibrio real entre ellos,
  // no un punto cualquiera. Restar el promedio —lo habitual— lo correría al
  // "día típico tuyo", que es otra pregunta.
  const desvios = Array(6).fill(0).map((_, d) => {
    const m = puntos.reduce((s, p) => s + p[d], 0) / n;
    return Math.sqrt(puntos.reduce((s, p) => s + (p[d] - m) ** 2, 0) / n);
  });
  const norm = puntos.map(p =>
    p.map((v, d) => (desvios[d] < 1 ? 0 : v / desvios[d]))
  );

  // Una corrida de K-means para un K dado
  function corridaKmeans(K) {
    // Inicializar centroides: espaciado máximo
    const centroides = [norm[Math.floor(n / 2)].slice()];
    while (centroides.length < K) {
      let mejorIdx = 0, mejorDist = -1;
      for (let i = 0; i < n; i++) {
        const dMin = Math.min(...centroides.map(c => distEuclid(norm[i], c)));
        if (dMin > mejorDist) { mejorDist = dMin; mejorIdx = i; }
      }
      centroides.push([...norm[mejorIdx]]);
    }
    let asg = Array(n).fill(0);
    for (let iter = 0; iter < ITERS; iter++) {
      const nuevas = Array(n).fill(0);
      for (let i = 0; i < n; i++) {
        let mejorK = 0, mejorD = Infinity;
        for (let k = 0; k < K; k++) {
          const d = distEuclid(norm[i], centroides[k]);
          if (d < mejorD) { mejorD = d; mejorK = k; }
        }
        nuevas[i] = mejorK;
      }
      for (let k = 0; k < K; k++) {
        const miembros = norm.filter((_, i) => nuevas[i] === k);
        if (miembros.length === 0) continue;
        for (let d = 0; d < 6; d++) {
          centroides[k][d] = miembros.reduce((s, p) => s + p[d], 0) / miembros.length;
        }
      }
      const cambio = nuevas.some((a, i) => a !== asg[i]);
      asg = nuevas;
      if (!cambio) break;
    }
    return { asg, centroides };
  }

  // Silueta: para cada día, cuánto más cerca está de los suyos que del grupo
  // ajeno más próximo. Va de −1 a 1; el promedio mide si el reparto separa
  // de verdad o si está partiendo una nube continua en pedazos arbitrarios.
  //
  // Compara cada día contra cada otro, así que el costo crece al cuadrado: con
  // seis años de registro eran casi cinco segundos de pantalla congelada. Se
  // calcula sobre una muestra pareja de días —elegir cuántos grupos no
  // necesita mirarlos todos— y así el costo queda acotado.
  const SIL_MAX = 300;
  const muestraSil = n <= SIL_MAX
    ? Array.from({ length: n }, (_, i) => i)
    : Array.from({ length: SIL_MAX }, (_, i) => Math.round((i * (n - 1)) / (SIL_MAX - 1)));

  function silueta(asg, K) {
    const miembros = Array(K).fill(0).map(() => []);
    for (const i of muestraSil) miembros[asg[i]].push(i);
    if (miembros.some(m => m.length < 2)) return -1; // grupo de un día: no cuenta
    let suma = 0, cuenta = 0;
    for (const i of muestraSil) {
      const propio = miembros[asg[i]];
      const a = propio.length < 2 ? 0
        : propio.reduce((s, j) => s + (j === i ? 0 : distEuclid(norm[i], norm[j])), 0) / (propio.length - 1);
      let b = Infinity;
      for (let k = 0; k < K; k++) {
        if (k === asg[i] || !miembros[k].length) continue;
        const d = miembros[k].reduce((s, j) => s + distEuclid(norm[i], norm[j]), 0) / miembros[k].length;
        if (d < b) b = d;
      }
      if (b === Infinity) continue;
      const mx = Math.max(a, b);
      if (mx > 0) suma += (b - a) / mx;
      cuenta++;
    }
    return cuenta ? suma / cuenta : -1;
  }

  // Elegir cuántos grupos según los datos, en vez de fijarlos de antemano.
  // Las fases ya elegían su cantidad; el agrupamiento usaba 4 siempre, sin
  // preguntarle nada a la base.
  let K = K_MIN, asignaciones = null, mejorSil = -Infinity;
  for (let k = K_MIN; k <= K_MAX; k++) {
    if (n < k * 10) break; // con menos de 10 días por grupo el reparto no se sostiene
    const { asg } = corridaKmeans(k);
    const s = silueta(asg, k);
    if (s > mejorSil) { mejorSil = s; K = k; asignaciones = asg; }
  }
  if (!asignaciones) { const r = corridaKmeans(K_MIN); K = K_MIN; asignaciones = r.asg; }

  // Renombrar clusters por orden de C1 promedio (obj→suj)
  const promediosC1 = Array(K).fill(0).map((_, k) => {
    const miembros = puntos.filter((_, i) => asignaciones[i] === k);
    return miembros.length === 0 ? 0 : miembros.reduce((s, p) => s + p[0], 0) / miembros.length;
  });
  const ordenK = Array.from({length: K}, (_, k) => k)
    .sort((a, b) => promediosC1[b] - promediosC1[a]); // mayor C1 primero
  const remap = Array(K);
  ordenK.forEach((k, nuevoIdx) => { remap[k] = nuevoIdx; });
  asignaciones = asignaciones.map(k => remap[k]);

  // Calcular perfil de cada cluster: promedio real (no normalizado) por dimensión
  const serieTensionC = calcularSerieTension(scores, n);
  const clusters = Array.from({length: K}, (_, k) => {
    const idxs = asignaciones.map((a, i) => a === k ? i : -1).filter(i => i >= 0);
    const promedios = Array(6).fill(0).map((_, d) =>
      idxs.length === 0 ? 0 : Math.round(idxs.reduce((s, i) => s + puntos[i][d], 0) / idxs.length)
    );
    // Dimensión dominante: mayor desviación del 0
    const domIdx = promedios.reduce((best, v, d) =>
      Math.abs(v) > Math.abs(promedios[best]) ? d : best, 0);
    // Días recientes (últimos 14)
    const ultimos14 = idxs.filter(i => i >= n - 14);

    return {
      k,
      count: idxs.length,
      idxs,
      promedios,
      domVar: NOMBRES_VAR[domIdx],
      domVal: promedios[domIdx],
      ultimos14: ultimos14.length,
      tension: resumenTension(idxs, serieTensionC),
    };
  }).sort((a, b) => a.k - b.k);

  // Cluster del día más reciente
  const clusterHoy = asignaciones[n - 1];

  // ── Cómo le queda el grupo al último día ──────────────────────────────
  // Un día se archiva en el grupo más cercano, pero "el más cercano" puede
  // estar lejos: el nombre del grupo sale del promedio de todos sus días y
  // puede contradecir al día que acaba de entrar. Esta sección se llama
  // "tus tipos de día" y promete hablar del día, así que el día necesita su
  // propia etiqueta —armada con sus propios números— y un aviso cuando no
  // se parece al grupo donde quedó.
  const centroidesFinales = clusters.map(c =>
    c.idxs.length
      ? Array(6).fill(0).map((_, d) => c.idxs.reduce((s, i) => s + norm[i][d], 0) / c.idxs.length)
      : Array(6).fill(0)
  );
  const distPropia = asignaciones.map((k, i) => distEuclid(norm[i], centroidesFinales[k]));
  const distOrden = [...distPropia].sort((a, b) => a - b);
  const distP90 = distOrden[Math.floor(distOrden.length * 0.9)] ?? 0;

  const perfilHoy = puntos[n - 1].map(v => Math.round(v));
  const etiquetaHoy = etiquetaPerfil(perfilHoy, false);
  const etiquetaGrupoHoy = etiquetaPerfil(clusters[clusterHoy].promedios, false);
  // Cuántos de tus días comparten exactamente esta combinación
  const diasComoHoy = puntos.reduce(
    (c, p) => c + (etiquetaPerfil(p.map(v => Math.round(v)), false) === etiquetaHoy ? 1 : 0), 0);

  const hoy = {
    perfil: perfilHoy,
    etiqueta: etiquetaHoy,
    grupo: clusterHoy,
    etiquetaGrupo: etiquetaGrupoHoy,
    coincide: etiquetaHoy === etiquetaGrupoHoy,
    lejosDeTodos: distPropia[n - 1] > distP90,
    diasComoHoy,
    // En qué variables el día va al revés que su grupo. Guardo los índices,
    // no los nombres: el idioma lo pone el render.
    contrastes: [0, 1, 2, 3, 4, 5].filter(d => {
      const a = perfilHoy[d], b = clusters[clusterHoy].promedios[d];
      return Math.abs(a) > 15 && Math.abs(b) > 15 && Math.sign(a) !== Math.sign(b);
    }),
  };

  // Etiquetas descriptivas basadas en C1/F1/C2
  const etiquetas = clusters.map(cl => {
    const [c1, c2, f1, f2, m1, m2] = cl.promedios;
    const partes = [];
    if (Math.abs(c1) > 15) partes.push(c1 > 0 ? "orientación externa" : "orientación interna");
    if (Math.abs(f1) > 15) partes.push(f1 > 0 ? "expansivo" : "concentrado");
    if (Math.abs(c2) > 15) partes.push(c2 > 0 ? "cognitivo positivo" : "cognitivo negativo");
    if (Math.abs(m1) > 15) partes.push(m1 > 0 ? "activo" : "en reposo");
    return partes.length > 0 ? partes.join(" · ") : "neutro / mixto";
  });

  return { clusters, asignaciones, clusterHoy, etiquetas, hoy, K, n };
}

function distEuclid(a, b) {
  return Math.sqrt(a.reduce((s, v, i) => s + (v - b[i]) ** 2, 0));
}

// ── Precursores: ¿qué pasa 1-2 días antes de los días cognitivamente bajos? ──
// ─── HMM: secuencias ocultas (regímenes multi-día) ─────────────────────────
//
// Modelo de Markov oculto con emisiones gaussianas sobre las 6 variables.
// A diferencia del clustering (que clasifica cada día por separado), el HMM
// modela la PERSISTENCIA temporal: encuentra regímenes que duran varios días,
// sus probabilidades de transición, y la secuencia más probable (Viterbi).
// K (cantidad de regímenes) se elige automáticamente por BIC entre 2 y 4.
// Semilla fija → resultados reproducibles entre corridas.

function hmmRng(seed) {
  return function () {
    seed |= 0; seed = (seed + 0x6D2B79F5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hmmLogsumexp(arr) {
  const m = Math.max(...arr);
  if (!isFinite(m)) return -Infinity;
  return m + Math.log(arr.reduce((s, x) => s + Math.exp(x - m), 0));
}

// Dónde arranca un tramo de días seguidos. Un hueco de 9 días no es una
// transición: el modelo la contaba como "de la fase A se pasa a la B al día
// siguiente". Cada tramo de días consecutivos se trata como una secuencia
// propia, con su propio arranque.
function hmmTramos(fechas, n) {
  const esInicio = Array(n).fill(false);
  esInicio[0] = true;
  if (!fechas || fechas.length !== n) return esInicio;
  const dias = diasDesdeInicio(fechas, n);
  for (let t = 1; t < n; t++) if (dias[t] - dias[t - 1] !== 1) esInicio[t] = true;
  return esInicio;
}

function hmmEntrenar(X, K, rng, iters = 60, esInicio = null) {
  const n = X.length, D = X[0].length;
  const VAR_MIN = 0.05;
  const inicio = esInicio || hmmTramos(null, n);
  // Último día de cada tramo: ahí termina una secuencia.
  const esFin = Array(n).fill(false);
  for (let t = 0; t < n; t++) esFin[t] = t === n - 1 || inicio[t + 1];

  let pi = Array(K).fill(1 / K);
  let A = Array(K).fill(0).map((_, i) =>
    Array(K).fill(0).map((_, j) => (i === j ? 0.8 : 0.2 / (K - 1))));
  let mu = Array(K).fill(0).map(() => [...X[Math.floor(rng() * n)]]);
  let va = Array(K).fill(0).map(() => Array(D).fill(1));

  const logN = (x, k) => {
    let s = 0;
    for (let d = 0; d < D; d++)
      s += -0.5 * Math.log(2 * Math.PI * va[k][d]) - ((x[d] - mu[k][d]) ** 2) / (2 * va[k][d]);
    return s;
  };

  let logLPrev = -Infinity;
  for (let it = 0; it < iters; it++) {
    // E-step: forward-backward en espacio log (sin underflow)
    const logB = X.map(x => Array(K).fill(0).map((_, k) => logN(x, k)));
    const logAlpha = [];
    for (let t = 0; t < n; t++) {
      if (inicio[t]) {
        logAlpha.push(Array(K).fill(0).map((_, k) => Math.log(pi[k]) + logB[t][k]));
      } else {
        logAlpha.push(Array(K).fill(0).map((_, k) =>
          hmmLogsumexp(logAlpha[t - 1].map((la, j) => la + Math.log(A[j][k]))) + logB[t][k]));
      }
    }
    const logBeta = Array(n).fill(0).map(() => Array(K).fill(0));
    for (let t = n - 2; t >= 0; t--) {
      if (esFin[t]) continue; // fin de tramo: beta queda en 0
      for (let k = 0; k < K; k++) {
        logBeta[t][k] = hmmLogsumexp(
          Array(K).fill(0).map((_, j) => Math.log(A[k][j]) + logB[t + 1][j] + logBeta[t + 1][j]));
      }
    }
    // La verosimilitud es la suma de la de cada tramo, no la del último día.
    let logL = 0;
    const logLTramo = Array(n).fill(0);
    {
      let actual = 0;
      for (let t = 0; t < n; t++) {
        if (esFin[t]) {
          actual = hmmLogsumexp(logAlpha[t]);
          logL += actual;
        }
      }
      // A cada día le corresponde la verosimilitud de SU tramo, para
      // normalizar gamma y xi dentro del tramo.
      let fin = -1;
      for (let t = n - 1; t >= 0; t--) {
        if (esFin[t]) fin = t;
        logLTramo[t] = hmmLogsumexp(logAlpha[fin]);
      }
    }

    const gamma = logAlpha.map((la, t) =>
      la.map((x, k) => Math.exp(x + logBeta[t][k] - logLTramo[t])));
    const xiSum = Array(K).fill(0).map(() => Array(K).fill(1e-10));
    for (let t = 0; t < n - 1; t++) {
      if (esFin[t]) continue; // no hay transición por encima de un hueco
      for (let i = 0; i < K; i++) {
        for (let j = 0; j < K; j++) {
          xiSum[i][j] += Math.exp(
            logAlpha[t][i] + Math.log(A[i][j]) + logB[t + 1][j] + logBeta[t + 1][j] - logLTramo[t]);
        }
      }
    }

    // M-step
    // pi sale del arranque de CADA tramo, no solo del primer día.
    pi = Array(K).fill(0);
    let nTramos = 0;
    for (let t = 0; t < n; t++) {
      if (!inicio[t]) continue;
      nTramos++;
      for (let k = 0; k < K; k++) pi[k] += gamma[t][k];
    }
    pi = pi.map(g => Math.max(g / Math.max(1, nTramos), 1e-6));
    const piSum = pi.reduce((a, b) => a + b, 0);
    pi = pi.map(p => p / piSum);
    for (let i = 0; i < K; i++) {
      const rowSum = xiSum[i].reduce((a, b) => a + b, 0);
      A[i] = xiSum[i].map(x => x / rowSum);
    }
    for (let k = 0; k < K; k++) {
      const gSum = gamma.reduce((s, g) => s + g[k], 0) + 1e-10;
      for (let d = 0; d < D; d++) {
        mu[k][d] = gamma.reduce((s, g, t) => s + g[k] * X[t][d], 0) / gSum;
        va[k][d] = Math.max(VAR_MIN,
          gamma.reduce((s, g, t) => s + g[k] * (X[t][d] - mu[k][d]) ** 2, 0) / gSum);
      }
    }

    if (Math.abs(logL - logLPrev) < 1e-4) { logLPrev = logL; break; }
    logLPrev = logL;
  }
  return { pi, A, mu, va, logL: logLPrev, K };
}

function hmmViterbi(X, modelo, esInicio = null) {
  const { pi, A, mu, va, K } = modelo;
  const n = X.length, D = X[0].length;
  const inicio = esInicio || hmmTramos(null, n);
  const logN = (x, k) => {
    let s = 0;
    for (let d = 0; d < D; d++)
      s += -0.5 * Math.log(2 * Math.PI * va[k][d]) - ((x[d] - mu[k][d]) ** 2) / (2 * va[k][d]);
    return s;
  };
  const delta = [], psi = [];
  for (let t = 0; t < n; t++) {
    if (inicio[t]) {
      delta.push(Array(K).fill(0).map((_, k) => Math.log(pi[k]) + logN(X[t], k)));
      psi.push(Array(K).fill(-1)); // -1: acá no se viene de ningún día
      continue;
    }
    const dRow = [], pRow = [];
    for (let k = 0; k < K; k++) {
      let best = -Infinity, bestJ = 0;
      for (let j = 0; j < K; j++) {
        const v = delta[t - 1][j] + Math.log(A[j][k]);
        if (v > best) { best = v; bestJ = j; }
      }
      dRow.push(best + logN(X[t], k));
      pRow.push(bestJ);
    }
    delta.push(dRow); psi.push(pRow);
  }
  // El backtracking tampoco cruza huecos: cada tramo se cierra en su último día.
  const path = Array(n).fill(0);
  for (let t = n - 1; t >= 0; t--) {
    const finDeTramo = t === n - 1 || inicio[t + 1];
    if (finDeTramo) path[t] = delta[t].indexOf(Math.max(...delta[t]));
    else path[t] = psi[t + 1][path[t + 1]];
  }
  return path;
}

const HMM_MIN_DIAS = 90;

// Fusión de fases. El criterio no es un número mágico sino lo que el lector
// ve: si dos fases muestran EXACTAMENTE el mismo texto (misma dirección en
// cada eje y misma intensidad), son la misma fase con dos nombres, por más que
// sus medias difieran en algunos puntos. La distancia queda como tope de
// seguridad para no unir cosas que casualmente comparten etiqueta, y como
// criterio propio para perfiles casi idénticos que caen en distinto tramo de
// intensidad por unos decimales.
const HMM_DIST_FUSION = 25;       // casi idénticas: se unen aunque difiera la etiqueta
const HMM_DIST_MAX_ETIQ = 70;     // con misma etiqueta: tope para unirlas igual

function fusionables(pa, pb, d) {
  if (d < HMM_DIST_FUSION) return true;
  if (d > HMM_DIST_MAX_ETIQ) return false;
  return etiquetaPerfil(pa.map(Math.round), true) === etiquetaPerfil(pb.map(Math.round), true);
}
// Casos mínimos del mismo par de días para predecir mañana con ellos.
const HMM_MIN_CASOS_DIA = 5;
// Hueco máximo, en días sin anotar, que no corta una fase en dos.
const HMM_PUENTE = 2;

function calcularHMM(scores, n, fechas) {
  if (n < HMM_MIN_DIAS) return null;
  const D = 6;

  // Estandarizar con piso de sd (no amplificar variables casi constantes)
  const mus = [], sds = [];
  for (let v = 0; v < D; v++) {
    const m = mean(scores[v]);
    const sd = Math.max(10, Math.sqrt(mean(scores[v].map(x => (x - m) ** 2))));
    mus.push(m); sds.push(sd);
  }
  const X = Array(n).fill(0).map((_, t) =>
    Array(D).fill(0).map((_, v) => (scores[v][t] - mus[v]) / sds[v]));

  // Qué días son consecutivos de verdad. Todo lo que tiene que ver con el
  // paso del tiempo —entrenamiento, Viterbi, duraciones, transiciones— se
  // corta acá.
  const esInicio = hmmTramos(fechas, n);
  const dias = fechas && fechas.length === n ? diasDesdeInicio(fechas, n) : null;
  const seguidos = (t) => !dias || dias[t + 1] - dias[t] === 1;

  // Selección de K por BIC, con 4 reinicios por K (semillas fijas)
  let mejor = null;
  for (const K of [2, 3, 4, 5]) {
    for (let r = 0; r < 4; r++) {
      const rng = hmmRng(1000 * K + r);
      const m = hmmEntrenar(X, K, rng, 60, esInicio);
      const p = (K - 1) + K * (K - 1) + 2 * K * D;
      const bic = -2 * m.logL + p * Math.log(n);
      if (!mejor || bic < mejor.bic) mejor = { ...m, bic };
    }
  }

  const pathViterbi = hmmViterbi(X, mejor, esInicio);
  let K = mejor.K;

  // ── Fusión de fases con perfiles casi iguales ──
  // El modelo puede partir un mismo modo en dos porque tienen distinta
  // DINÁMICA (una dura un día, otra tres) aunque el PERFIL sea el mismo. Para
  // quien lo lee son la misma fase con dos nombres. Se fusionan las que
  // quedan a menos de HMM_DIST_FUSION en el espacio de las seis variables.
  let pathM = pathViterbi.slice();
  {
    const perfilDe = (k) => Array(6).fill(0).map((_, v) => {
      const idx = pathM.map((p, t) => p === k ? t : -1).filter(t => t >= 0);
      return idx.length ? mean(idx.map(t => scores[v][t])) : 0;
    });
    let seguir = true;
    while (seguir) {
      seguir = false;
      const vivos = [...new Set(pathM)];
      if (vivos.length <= 2) break;
      let mejorPar = null, mejorD = Infinity;
      for (let a = 0; a < vivos.length; a++) {
        for (let b = a + 1; b < vivos.length; b++) {
          const pa = perfilDe(vivos[a]), pb = perfilDe(vivos[b]);
          const d = Math.sqrt(pa.reduce((acc, x, i) => acc + (x - pb[i]) ** 2, 0));
          if (!fusionables(pa, pb, d)) continue;
          if (d < mejorD) { mejorD = d; mejorPar = [vivos[a], vivos[b]]; }
        }
      }
      if (mejorPar && fusionables(perfilDe(mejorPar[0]), perfilDe(mejorPar[1]), mejorD)) {
        pathM = pathM.map((p) => (p === mejorPar[1] ? mejorPar[0] : p));
        seguir = true;
      }
    }
    // Compactar etiquetas a 0..K-1
    const vivos = [...new Set(pathM)].sort((a, b) => a - b);
    const compacto = {};
    vivos.forEach((k, i) => { compacto[k] = i; });
    pathM = pathM.map((p) => compacto[p]);
    K = vivos.length;
  }
  // ── Reasignación por cercanía ──
  // Viterbi prioriza la continuidad de la secuencia: para no romper la cadena
  // puede dejar un día en una fase que no se le parece, y entonces la persona
  // lee una descripción que contradice lo que vivió. Acá cada día se reasigna
  // a la fase cuyo perfil tiene más cerca, y los perfiles se recalculan, hasta
  // que la asignación se estabiliza (como k-means, partiendo de Viterbi).
  {
    const centroide = (k, p) => {
      const idx = [];
      for (let t = 0; t < n; t++) if (p[t] === k) idx.push(t);
      if (!idx.length) return null;
      return Array(6).fill(0).map((_, v) => mean(idx.map((t) => scores[v][t])));
    };
    for (let iter = 0; iter < 12; iter++) {
      const cents = Array(K).fill(0).map((_, k) => centroide(k, pathM));
      const nuevo = pathM.slice();
      for (let t = 0; t < n; t++) {
        let mejor = pathM[t], dmin = Infinity;
        for (let k = 0; k < K; k++) {
          if (!cents[k]) continue;
          let d = 0;
          for (let v = 0; v < 6; v++) d += (cents[k][v] - scores[v][t]) ** 2;
          if (d < dmin) { dmin = d; mejor = k; }
        }
        nuevo[t] = mejor;
      }
      // Ninguna fase puede quedar vacía: si pasa, se deshace esta iteración.
      const ocupadas = new Set(nuevo);
      if (ocupadas.size < K) break;
      const igual = nuevo.every((x, t) => x === pathM[t]);
      pathM = nuevo;
      if (igual) break;
    }
  }

  const path = pathM;

  // Reordenar regímenes por actividad (C1+F1+M1) descendente para numeración estable
  const actividad = Array(K).fill(0).map((_, k) => {
    const idxs = path.map((p, t) => p === k ? t : -1).filter(t => t >= 0);
    if (!idxs.length) return -Infinity;
    return mean(idxs.map(t => (scores[0][t] + scores[2][t] + scores[4][t]) / 3));
  });
  const orden = Array.from({ length: K }, (_, k) => k).sort((a, b) => actividad[b] - actividad[a]);
  const remap = Array(K);
  orden.forEach((k, i) => { remap[k] = i; });
  const pathR = path.map(k => remap[k]);
  const A_R = Array(K).fill(0).map(() => Array(K).fill(0));
  // Cuántas transiciones entre días REALMENTE consecutivos hay detrás de cada
  // fila. Acá estaba el agujero que quedó del arreglo anterior: el
  // entrenamiento y el Viterbi ya respetaban los huecos, pero esta matriz se
  // reconstruía contando registros seguidos. Medido con 100 registros hechos
  // día por medio, alternando dos fases, informaba 0% y 100% con cero
  // transiciones diarias observadas: afirmaba con certeza que mañana cambiás
  // de fase sin haber visto nunca dos días seguidos.
  // Transiciones entre días seguidos que hacen falta para afirmar algo sobre
  // el paso de una fase a otra. Lo usan los tres lugares que leen la matriz:
  // la flecha de la interfaz, la probabilidad de mañana y la etiqueta de cada
  // fase.
  const MIN_TRANS_DIA = 8;
  const transObs = Array(K).fill(0);
  {
    const cuenta = Array(K).fill(0).map(() => Array(K).fill(0));
    for (let t = 0; t < n - 1; t++) {
      if (!seguidos(t)) continue;
      cuenta[pathR[t]][pathR[t + 1]]++;
    }
    for (let i = 0; i < K; i++) {
      const tot = cuenta[i].reduce((a, b) => a + b, 0);
      transObs[i] = tot;
      for (let j = 0; j < K; j++) A_R[i][j] = tot > 0 ? cuenta[i][j] / tot : 1 / K;
    }
  }

  // Perfil, duraciones y etiqueta de cada régimen
  const serieTensionH = calcularSerieTension(scores, n);
  const regimenes = Array(K).fill(0).map((_, k) => {
    const idxs = pathR.map((p, t) => p === k ? t : -1).filter(t => t >= 0);
    const perfil = Array(D).fill(0).map((_, v) =>
      idxs.length ? Math.round(mean(idxs.map(t => scores[v][t]))) : 0);
    // "Esta fase dura 5 días" tiene que querer decir cinco días de
    // calendario. Antes contaba registros: con un hueco de dos semanas en el
    // medio, dos rachas de 2 y 3 días se informaban como una de 5. Y contar
    // solo días anotados también miente, para el otro lado: un día sin
    // anotar en medio de una fase de 4 días la parte en dos de 2. Un hueco
    // de hasta HMM_PUENTE días entre dos días de la misma fase se considera
    // parte de la fase; uno más largo la corta.
    const rachas = [];
    {
      let ini = null, prev = null;
      const cerrar = () => {
        if (ini === null) return;
        rachas.push(dias ? dias[prev] - dias[ini] + 1 : prev - ini + 1);
        ini = null;
      };
      for (let t = 0; t < n; t++) {
        if (pathR[t] !== k) continue;
        const hueco = ini !== null && dias ? dias[t] - dias[prev] - 1 : 0;
        const sigue =
          ini !== null && pathR[prev] === k && hueco <= HMM_PUENTE &&
          !pathR.slice(prev + 1, t).some((p) => p !== k);
        if (!sigue) { cerrar(); ini = t; }
        prev = t;
      }
      cerrar();
    }

    // La etiqueta sale de etiquetaPerfil, la misma que usan los grupos.
    // Antes se armaba acá a mano, en castellano fijo —así que en inglés las
    // fases salían en castellano— y nombraba solo cuatro de las seis
    // variables. El calificador de intensidad se arma más abajo, y solo
    // cuando de verdad hace falta para distinguir dos fases.
    const [c1, f1, m1] = [perfil[0], perfil[2], perfil[4]];
    const etiqueta = etiquetaPerfil(perfil, false);
    const magnitud = (Math.abs(c1) + Math.abs(f1) + Math.abs(m1)) / 3;

    return {
      magnitud,
      k, dias: idxs.length, pct: Math.round((idxs.length / n) * 100),
      pctTxt: pctTxt(idxs.length, n),
      perfil, etiqueta,
      duracionMedia: rachas.length ? mean(rachas) : 0,
      duracionMax: rachas.length ? Math.max(...rachas) : 0,
      tension: resumenTension(idxs, serieTensionH),
      diasSemana: diasDominantes(idxs, fechas),
    };
  });

  // ── Desambiguar fases que quedaron con el mismo nombre ──
  //
  // Dos fases pueden tener la misma dirección en las seis variables y
  // diferenciarse solo en cuánta amplitud tienen. Decir "intensidad media"
  // en todas no ayuda: el lector ve dos fases con el mismo nombre y no sabe
  // en qué se distinguen. Acá el calificador se agrega SOLO cuando hay
  // empate, y nombra cuál es la marcada y cuál la suave.
  {
    const P = tpro();
    const porNombre = {};
    regimenes.forEach((r) => { (porNombre[r.etiqueta] = porNombre[r.etiqueta] || []).push(r); });
    for (const grupo of Object.values(porNombre)) {
      if (grupo.length < 2) continue;
      const ord = [...grupo].sort((a, b) => b.magnitud - a.magnitud);
      ord[0].etiqueta += P.lblMasMarcada;
      ord[ord.length - 1].etiqueta += P.lblMasSuave;
    }
    // Una fase corta que casi siempre desemboca en otra no es una versión
    // floja de nada: es el pasaje. Decirlo vale más que un número de
    // intensidad, y es lo que la distingue de la fase que se le parece.
    regimenes.forEach((r) => {
      const fila = A_R[r.k];
      if (!fila) return;
      // Sin transiciones entre días seguidos, la fila de la matriz es el 1/K
      // de relleno. Con dos fases eso da 50%, y la etiqueta decía "suele
      // desembocar en la fase 2 (50%)" sin haber observado ni una transición
      // diaria. Era el tercer lugar que leía la matriz sin preguntar.
      if (transObs[r.k] < MIN_TRANS_DIA) return;
      let mejor = -1, pMejor = 0;
      fila.forEach((p, j) => { if (j !== r.k && p > pMejor) { pMejor = p; mejor = j; } });
      if (mejor >= 0 && pMejor >= 0.5) {
        r.etiqueta += P.lblDesemboca(mejor + 1, Math.round(pMejor * 100));
      }
    });
  }

  // ── A. Predicción de mañana según el día de la semana ──
  // La matriz de transiciones del HMM no sabe qué día es: mezcla "sábado →
  // domingo" (casi siempre se sigue en la fase de fin de semana) con
  // "domingo → lunes" (casi siempre se sale). Promediadas dan un número que
  // no es verdad para ningún día. Se usa lo que efectivamente pasó en ESE par
  // de días; si hay pocos casos, se vuelve a la matriz general.
  const hoyR = pathR[n - 1];
  // Sin un mínimo de transiciones diarias observadas desde la fase de hoy no
  // hay nada que decir sobre mañana. Antes salía la fila de una matriz
  // armada con pares que no eran días seguidos, o el 1/K de relleno
  // disfrazado de probabilidad medida.
  let probManiana = transObs[hoyR] >= MIN_TRANS_DIA ? A_R[hoyR] : null;
  let maniananaPorDia = false;
  if (fechas && fechas.length === n) {
    const dowHoy = fechas[n - 1].getDay();
    const cuenta = Array(K).fill(0);
    let casos = 0;
    for (let t = 0; t < n - 1; t++) {
      // pathR[t+1] es el próximo REGISTRO, que no siempre es mañana. Si entre
      // los dos hay días sin anotar, ese par no dice nada sobre el día
      // siguiente y no se cuenta.
      if (!seguidos(t)) continue;
      if (fechas[t].getDay() === dowHoy && pathR[t] === hoyR) {
        cuenta[pathR[t + 1]]++;
        casos++;
      }
    }
    if (casos >= HMM_MIN_CASOS_DIA) {
      // Suavizado leve para no dar 0% a lo que es solo poco frecuente
      probManiana = cuenta.map((c) => (c + 0.5) / (casos + 0.5 * K));
      maniananaPorDia = true;
    }
  }

  return {
    K,
    regimenes,
    transiciones: A_R,
    // Cuántas transiciones entre días seguidos sostienen cada fila, para que
    // la interfaz no muestre porcentajes que no están medidos.
    transObs,
    path: pathR,
    regimenHoy: hoyR,
    probManiana,
    maniananaPorDia,
  };
}

// Días de la semana en que cae cada fase: devuelve los que concentran la
// mayoría, en orden, o null si la fase está repartida en toda la semana.
function diasDominantes(idxs, fechas) {
  if (!fechas || !idxs.length) return null;
  const c = Array(7).fill(0);
  for (const t of idxs) if (fechas[t]) c[fechas[t].getDay()]++;
  const orden = [0, 1, 2, 3, 4, 5, 6].sort((a, b) => c[b] - c[a]);
  const tomados = [];
  let acum = 0;
  for (const d of orden) {
    if (c[d] === 0) break;
    tomados.push(d);
    acum += c[d];
    if (acum / idxs.length >= 0.7) break;
  }
  // Si hacen falta más de 4 días para llegar al 70%, la fase no es de ningún
  // día en particular: mejor no decir nada.
  if (tomados.length > 4 || acum / idxs.length < 0.7) return null;
  // Orden natural de la semana, lunes primero
  return tomados.sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
}

// ─── Vocabulario de tus días: análisis de ítems crudos (sin curvas) ────────
//
// Las 6 curvas comprimen los datos; acá se analizan los ítems singulares:
// qué sentimientos con nombre aparecen y cuánto se repiten, qué aparece
// JUNTO más de lo que el azar explicaría (lift), y las rarezas.
// Cuántos días aparece cada sentimiento y con qué intensidad es una cuenta:
// está desde la primera semana. Las rarezas y las asimetrías (más errores
// que aciertos, etc.) esperan a los 20 días: con una semana, todo apareció
// "pocas veces" y cualquier asimetría es de dos o tres días. Lo que aparece
// junto es una prueba y tiene su propio mínimo (el de las relaciones).
// Espejo, no oráculo: muestra el patrón; la interpretación es del usuario.

const VOCAB_MIN_DIAS = 20;
const VOCAB_MIN_INVENTARIO = 7;
// Qué va junto: una respuesta entra si al menos 10 días es distinta de lo de
// siempre; se muestra desde r = 0,4; hasta 12 líneas.
const VOCAB_MIN_DISTINTOS = 10;
// Medido con la v143 (cantidades cruzadas entre sí incluidas): con datos
// reales con las respuestas corridas en el tiempo para romper toda relación,
// 0 de 200 muestran alguna línea; con historiales inventados sin relación
// (200 por largo), 9 a los 90 días, 7 a los 120 y 0 a los 245, 365 y 730.
const VOCAB_VER_R = 0.4;
const VOCAB_MAX_CRUCES = 12;
const VOCAB_PCT = ["cPos", "cMundo", "fExp", "fAtr", "fArm", "fAvr"];
const VOCAB_HORAS = ["sueno", "actividad", "descanso"];
const VOCAB_FUE = ["fFuerza", "fImpotencia"];
// Cómo fue el día (esforzado, inercia, relajado) no se cruza con las horas de
// sueño, actividad y descanso: dicen lo mismo, cómo se pasó el día.
const VOCAB_COMO_DIA = ["mEsforzado", "mInercia", "mRelajado"];
// De cuál de las seis variables es cada cantidad (C1, C2, F1, F2, M1). Dos de
// la misma se reparten un mismo total y no se cruzan.
const VOCAB_VAR = { cMundo: 0, cPos: 1, fExp: 2, fAtr: 3, fArm: 3, fAvr: 3, sueno: 4, actividad: 4, descanso: 4 };
// Cada porcentaje es parte de un total (positivo y negativo; vos y el mundo;
// expansión y concentración; atracción, armonía y rechazo). Un día con ese
// total en cero no tiene el dato: no es un día "0% positivo". Al cargar, las
// respuestas que faltan quedan en 0, así que es la única forma de verlo.
const VOCAB_TOTAL = {
  cPos: ["cPos", "cNeg"], cMundo: ["cSujeto", "cMundo"], fExp: ["fExp", "fCon"],
  fAtr: ["fAtr", "fArm", "fAvr"], fArm: ["fAtr", "fArm", "fAvr"], fAvr: ["fAtr", "fArm", "fAvr"],
};
// Y se dice como parte del total: 35 positivo y 15 negativo es lo mismo que
// 70 y 30. Antes se usaba el número tal cual, y bajar los dos a la mitad se
// leía como "lo que pensás es más negativo". Hay días cuyo total no da 100.
// Un casillero vacío se guarda como 0, igual que un 0 puesto a propósito.
// Si el total no da 100 y alguna parte está en 0 (o falta), puede ser un
// casillero que quedó vacío: ese día no se usa. Con 70 positivo y negativo
// vacío se leía "100% positivo".
function pctConDato(r, k) {
  const num = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x));
  const partes = VOCAB_TOTAL[k];
  if (!partes) return num(r[k]);
  let total = 0, hayCero = false;
  for (const parte of partes) {
    const x = num(r[parte]);
    if (!(x > 0)) hayCero = true;
    total += x || 0;
  }
  if (!(total > 0) || (hayCero && Math.abs(total - 100) > 0.5)) return null;
  return (100 * num(r[k]) || 0) / total;
}
// "a, b y c" — y "e" delante de i- o hi- ("contemplativo e ideas de
// inferioridad"), salvo diptongo ("y hielo").
function listaEs(l) {
  if (l.length <= 1) return l.join("");
  const ultima = String(l[l.length - 1]).replace(/<[^>]+>/g, "").trim();
  return `${l.slice(0, -1).join(", ")} ${/^(i|hi(?![aeo]))/i.test(ultima) ? "e" : "y"} ${l[l.length - 1]}`;
}

const VOCAB_LABELS_COG = {
  cErrores: "errores", cAciertos: "aciertos", cContemplativo: "contemplación",
  cPreocupado: "preocupado", cIdeasInferioridad: "ideas de inferioridad",
  cCriticaMundo: "crítica al mundo", cIdeasMejoraSelf: "ideas de mejora propia",
  cIdeasMejoraMundo: "ideas de mejora del mundo", cRencor: "rencor",
  cDestacaBelleza: "destaca belleza", cDestacaBueno: "destaca lo bueno",
};
const VOCAB_LABELS_MAT = {
  mGanancia: "ganancia", mPerdida: "pérdida", mSaludPlus: "salud +",
  mSaludMinus: "salud −", mCreacion: "creación", mCierre: "cierre",
  mSanacion: "ayudaste o mejoraste algo", mDano: "daño", mSurgir: "surgir",
  mTerminar: "terminar", mNuevo: "nuevo", mTerminado: "terminado",
  mEsforzado: "esfuerzo", mInercia: "inercia", mRelajado: "relajación",
};
// "Creación" y "cierre" se guardaban antes como "nuevo" y "terminado": son la
// misma respuesta con otro nombre. Al cargar un registro viejo, el valor se
// copia al nombre actual y el viejo también queda. Leídos como dos respuestas,
// el mismo acontecimiento salía dos veces ("creación" y "nuevo", cada uno en
// su línea y cada uno con su prueba), o como un cambio que no hubo ("nuevo ·
// 7 días → 0 días") cuando solo había cambiado el nombre del campo. Cada
// acontecimiento se lee una vez, con su nombre actual. Si el campo actual
// está, vale lo que diga, el 0 incluido (puede ser una corrección hecha a
// propósito); si no está, vale el viejo. Es la misma regla de la curva M2:
// antes acá valía cualquiera de los dos, y un registro con el actual en 0 y
// el viejo en 3 contaba como acontecimiento acá y no en la curva.
const VOCAB_MAT_VIEJOS = { mCreacion: "mNuevo", mCierre: "mTerminado" };
const VOCAB_MAT_CLAVES = Object.keys(VOCAB_LABELS_MAT).filter((k) => !Object.values(VOCAB_MAT_VIEJOS).includes(k));
function vocMat(r, k) {
  const num = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x));
  if (sinDato(r, k)) return null;
  const v = num(r[k]), viejo = VOCAB_MAT_VIEJOS[k];
  if (v !== null || !viejo) return v;
  const w = num(r[viejo]);
  return w === null ? null : Math.min(3, Math.max(0, w));
}

// ══════════════════════════════════════════════════════════════════════════
// ANÁLISIS DEL DIARIO
// Todo corre local, en el navegador: léxicos embebidos, sin API ni servidor.
// Cada hallazgo tiene su propio umbral de notas — quien escribe poco ve poco,
// quien escribe mucho ve todo, y nadie ve ruido presentado como patrón.
// ══════════════════════════════════════════════════════════════════════════

const DIARIO_MIN_META = 15;      // metadatos: cuándo y cuánto escribe
const DIARIO_MIN_CONCORDANCIA = 30; // texto vs números
const DIARIO_MIN_VOCAB = 40;     // frecuencias y vocabulario por estado
const DIARIO_MIN_PRECURSOR = 60; // palabras que preceden a días marcados
const DIARIO_MIN_APARICIONES = 3; // una palabra necesita esto para contar

const STOPWORDS_ES = new Set(("a al algo algun alguna algunas alguno algunos ante antes aqui asi aun aunque cada casi como con contra cual cuales cuando de del desde donde dos el ella ellas ellos en entre era eran eres es esa esas ese eso esos esta estaba estan estar estas este esto estos estoy fue fueron fui ha habia han hasta hay he hoy incluso ir la las le les lo los mas me mi mis mucho muy nada ni no nos nosotros o os otra otras otro otros para pero poco por porque que quien se sea segun ser si sido sin sobre solo son su sus tambien tan tanto te tener tengo ti tiene tienen todo todos tras tu tus un una unas uno unos vez y ya yo el la lo me mi te tu se nos les del al").split(" "));

const STOPWORDS_EN = new Set(("a about above after again all am an and any are as at be because been before being below between both but by can did do does doing down during each few for from further had has have having he her here hers him his how i if in into is it its just me more most my no nor not now of off on once only or other our out over own same she should so some such than that the their them then there these they this those through to too under until up very was we were what when where which while who whom why will with you your").split(" "));

// Léxico de sentimiento compacto. Pesos −2 a +2. No pretende precisión clínica:
// sirve para el gist de una nota corta.
const LEXICO_ES = {
  feliz:2, alegre:2, alegria:2, contento:2, genial:2, excelente:2, hermoso:2, maravilloso:2,
  bien:1, bueno:1, lindo:1, tranquilo:1, calma:1, paz:1, gracias:1, logre:1, logro:1, avance:1,
  disfrute:2, disfrutar:2, ame:2, amor:2, orgulloso:2, satisfecho:1, aliviado:1, esperanza:1,
  motivado:1, energia:1, productivo:1, util:1, claro:1, facil:1, gane:1, exito:2, celebrar:2,
  mal:-1, malo:-1, triste:-2, tristeza:-2, dolor:-2, duele:-2, miedo:-2, ansiedad:-2, ansioso:-2,
  cansado:-1, agotado:-2, harto:-2, enojado:-2, enojo:-2, bronca:-2, ira:-2, frustrado:-2,
  frustracion:-2, preocupado:-1, preocupacion:-1, estres:-2, estresado:-2, nervioso:-1,
  solo:-1, soledad:-2, vacio:-2, perdi:-1, perdida:-2, fracaso:-2, error:-1, problema:-1,
  dificil:-1, pesado:-1, aburrido:-1, desanimo:-2, deprimido:-2, culpa:-1, verguenza:-2,
  peor:-2, terrible:-2, horrible:-2, odio:-2, molesto:-1, incomodo:-1, confundido:-1,
  // ── Ampliación ──
  // Con el léxico original solo 11 de 30 notas reales puntuaban, por debajo
  // del mínimo de 12 que necesita la correlación. Estas son las palabras que
  // aparecían en las notas y no estaban: descanso, logro y desgaste.
  gran:1, placer:2, gozo:2, bello:2, bendito:1, bendicion:2, agradecido:2, agradezco:2,
  suerte:1, afortunado:2, relax:1, relajado:1, relajante:1, descanso:1, descansar:1,
  descanse:1, calmo:1, sereno:1, comodo:1, liviano:1, suelto:1, despejado:1,
  consegui:1, conseguir:1, logrado:2, alcance:1, termine:1, complete:1, cumpli:1,
  resolvi:1, arregle:1, funciona:1, andando:1, listo:1, fluido:1,
  aprendi:1, entendi:1, descubri:1, claridad:2, lucido:2, inspirado:2,
  ganas:1, entusiasmado:2, animado:1, optimista:2, pleno:2,
  mala:-1, malo:-1, peor:-2, pesimo:-2, horrible:-2, terrible:-2, feo:-1,
  pereza:-1, perezoso:-1, flojera:-1, monotonia:-1, monotono:-1, aburrido:-1,
  aburrimiento:-1, rutina:-1, tedioso:-1, pesado:-1, trabado:-1, atascado:-2, estancado:-2,
  duda:-1, dudas:-1, incierto:-1, confundido:-2, perdido:-2, desorientado:-2,
  preocupado:-2, preocupacion:-2, inquieto:-1, nervioso:-2, tenso:-2,
  enojado:-2, molesto:-2, fastidio:-1, irritado:-2, harto:-2, bronca:-2,
  bajon:-2, desanimado:-2, vacio:-2, soledad:-2,
  temor:-2, angustia:-2, culpa:-2, verguenza:-2,
  duele:-2, enfermo:-2, malestar:-1, agotado:-2, exhausto:-2,
  fracaso:-2, fallo:-1, falle:-2, problema:-1, problemas:-1,
  riesgo:-1, peligro:-2, perdida:-2, perdi:-2, deuda:-1,
  // ── De notas reales que no puntuaban ──
  finalmente:1, consiguiendo:1, salio:0, placentero:2, placentera:2,
  gusta:1, gustan:1, gustar:1, encanta:2, encantan:2, prefiero:1,
  jaja:1, jeje:1, jaj:1, jua:1, risa:1, reir:2, sonrisa:2,
  infeccion:-2, bacteria:-2, muela:-1, diente:-1, dentista:-1, medico:-1,
  chequeo:-1, encarnada:-1, hinchado:-1, fiebre:-2, gripe:-2, resfrio:-1,
  puta:-2, puto:-2, mierda:-2, carajo:-2, pinche:-2, joder:-2,
  relleno:-1, fugaz:-1, madrugar:-1, aguantando:-1, aguantar:-1,
  choca:-1, chocan:-1, decepcion:-2, decepcionado:-2, resignado:-1,
  queja:-1, quejas:-1, reclamo:-1, discusion:-1, pelea:-2,
  alivio:2, aliviado:2, aliviar:2, desaparecio:1, mejoro:1, mejorando:1,
  avanzando:1, progreso:1, orden:1, ordenado:1, limpio:1,
  atrasado:-1, atraso:-1, tarde:-1, apurado:-1, apuro:-1, corriendo:-1,
  perdiendo:-1, perdiendo:-1, desperdicio:-2, inutil:-2, vacio:-2,
  semanita:-1, pesadilla:-2, insomnio:-2, desvelo:-1,
};
const LEXICO_EN = {
  happy:2, joy:2, glad:2, great:2, excellent:2, beautiful:2, wonderful:2, love:2, loved:2,
  good:1, nice:1, calm:1, peace:1, thanks:1, achieved:1, progress:1, enjoyed:2, proud:2,
  satisfied:1, relieved:1, hope:1, motivated:1, energy:1, productive:1, useful:1, clear:1,
  easy:1, won:1, success:2, celebrate:2,
  bad:-1, sad:-2, sadness:-2, pain:-2, hurts:-2, fear:-2, anxiety:-2, anxious:-2,
  tired:-1, exhausted:-2, fed:-1, angry:-2, anger:-2, rage:-2, frustrated:-2, frustration:-2,
  worried:-1, worry:-1, stress:-2, stressed:-2, nervous:-1, lonely:-2, loneliness:-2,
  empty:-2, lost:-1, loss:-2, failure:-2, mistake:-1, problem:-1, hard:-1, heavy:-1,
  boring:-1, depressed:-2, guilt:-1, shame:-2, worse:-2, terrible:-2, horrible:-2,
  hate:-2, annoyed:-1, uncomfortable:-1, confused:-1,
  // ── Expansion ── same reasoning as the Spanish list above.
  pleasure:2, delight:2, blessed:1, blessing:2, grateful:2, thankful:2, lucky:1, fortunate:2,
  relaxed:1, relaxing:1, rest:1, rested:1, resting:1, serene:1, comfortable:1, light:1,
  managed:1, achieved2:1, finished:1, completed:1, solved:1, fixed:1, works:1, working:1,
  learned:1, understood:1, discovered:1, clarity:2, lucid:2, inspired:2,
  eager:1, excited:2, upbeat:1, optimistic:2, fulfilled:2,
  bad:-1, worse:-2, awful:-2, horrible:-2, terrible:-2, ugly:-1,
  lazy:-1, laziness:-1, boring:-1, boredom:-1, monotony:-1, monotonous:-1, routine:-1,
  tedious:-1, heavy:-1, stuck:-2, stalled:-2,
  doubt:-1, doubts:-1, uncertain:-1, confused:-2, lost:-2,
  worried:-2, worry:-2, restless:-1, nervous:-2, tense:-2,
  angry:-2, annoyed:-2, irritated:-2, fed:-2, upset:-2,
  down:-2, discouraged:-2, empty:-2, lonely:-2, loneliness:-2,
  fear:-2, anguish:-2, guilt:-2, shame:-2,
  hurts:-2, sick:-2, unwell:-1, exhausted:-2, drained:-2,
  failure:-2, failed:-2, problem:-1, problems:-1,
  risk:-1, danger:-2, loss:-2, debt:-1,
  // ── From real notes that scored nothing ──
  finally:1, pleasant:2, pleasurable:2, likes:1, like:1, enjoy:2, prefer:1,
  haha:1, hehe:1, laugh:2, smile:2, laughter:2,
  infection:-2, bacteria:-2, tooth:-1, teeth:-1, dentist:-1, doctor:-1,
  checkup:-1, swollen:-1, fever:-2, flu:-2, cold:-1,
  shit:-2, damn:-2, fuck:-2, crap:-2,
  filler:-1, fleeting:-1, enduring:-1, endure:-1,
  disappointment:-2, disappointed:-2, resigned:-1,
  complaint:-1, argument:-1, fight:-2,
  relief:2, relieved:2, improved:1, improving:1, progress:1, tidy:1, clean:1,
  late:-1, rushed:-1, rush:-1, behind:-1,
};

// Normaliza: minúsculas, sin acentos, sin puntuación. Sin stemming agresivo —
// en español recorta mal y junta palabras que no van juntas. Solo plurales.
function normalizarPalabra(p) {
  const base = p
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9ñ]/g, "");
  if (base.length > 4 && base.endsWith("es")) return base.slice(0, -2);
  if (base.length > 3 && base.endsWith("s")) return base.slice(0, -1);
  return base;
}

function tokenizarNota(texto) {
  return String(texto || "")
    .split(/\s+/)
    .map(normalizarPalabra)
    .filter((p) => p.length >= 3);
}

// La raíz sirve para agrupar ("todo"/"todos", "examen"/"exámenes") pero no
// siempre es una palabra: "viernes" queda en "viern" y "dios" en "dio", y los
// acentos y la ñ se pierden por el camino. Se agrupa por raíz y se muestra la
// forma que la persona escribió de verdad: la más frecuente de cada raíz.
function mapaSuperficie(textos) {
  const cuenta = {};
  for (const txt of textos) {
    for (const bruta of String(txt || "").split(/\s+/)) {
      const raiz = normalizarPalabra(bruta);
      if (raiz.length < 3) continue;
      const forma = bruta.toLowerCase().replace(/[^a-z0-9áéíóúüñ]/g, "");
      if (!forma) continue;
      if (!cuenta[raiz]) cuenta[raiz] = {};
      cuenta[raiz][forma] = (cuenta[raiz][forma] || 0) + 1;
    }
  }
  const mapa = {};
  for (const [raiz, formas] of Object.entries(cuenta)) {
    // Empate: gana la forma que coincide con la raíz, y si no el orden
    // alfabético, para que no dependa de en qué orden se leyeron las notas.
    const orden = Object.entries(formas).sort(
      (a, b) =>
        b[1] - a[1] ||
        (a[0] === raiz ? -1 : b[0] === raiz ? 1 : 0) ||
        a[0].localeCompare(b[0]),
    );
    mapa[raiz] = orden[0][0];
  }
  return mapa;
}

// Detecta el idioma de las notas por densidad de palabras vacías.
function idiomaDeNotas(notas) {
  let es = 0, en = 0;
  for (const t of notas) {
    for (const p of String(t).toLowerCase().split(/\s+/)) {
      const w = p.replace(/[^a-záéíóúñ]/g, "");
      if (STOPWORDS_ES.has(w)) es++;
      if (STOPWORDS_EN.has(w)) en++;
    }
  }
  return en > es ? "en" : "es";
}

// Los léxicos se escriben en castellano/inglés normal, pero el tokenizador
// normaliza (saca acentos y plurales) antes de buscar. Sin pasar las claves por
// la misma normalización, toda entrada en plural quedaba muerta: "gracias" se
// tokeniza como "gracia" y nunca encontraba su entrada. Se indexa una sola vez.
const _lexNorm = {};
function lexiconDe(lang) {
  const key = lang === "en" ? "en" : "es";
  if (_lexNorm[key]) return _lexNorm[key];
  const fuente = key === "en" ? LEXICO_EN : LEXICO_ES;
  const out = {};
  for (const [palabra, peso] of Object.entries(fuente)) {
    const n = normalizarPalabra(palabra);
    if (n.length >= 3 && out[n] === undefined) out[n] = peso;
  }
  _lexNorm[key] = out;
  return out;
}

// Negadores: invierten el signo de lo que viene justo después. Sin esto
// "no pude avanzar" sumaba positivo por "avanzar", que es lo contrario de lo
// que la nota dice.
const NEGADORES = {
  es: new Set(["no", "nunca", "sin", "tampoco", "jamas", "nadie", "ningun", "ninguna", "apenas"]),
  en: new Set(["not", "no", "never", "without", "neither", "nor", "hardly", "barely", "cant", "dont", "didnt", "wasnt", "isnt"]),
};
const NEG_ALCANCE = 2; // palabras que alcanza la negación, y nunca cruza una coma

// Expresiones de dos palabras cuyo sentido no está en ninguna por separado:
// "al fin" es alivio, pero "fin" solo aparece igual en "fin de semana".
const BIGRAMAS = {
  es: { "al fin": 2, "por fin": 2, "menos mal": 2, "vale la": 1, "ni ganas": -2,
        "hacer nada": -1, "perder tiempo": -2, "perdiendo tiempo": -2,
        "harto de": -2, "cansado de": -2, "lo peor": -2, "lo mejor": 2 },
  en: { "at last": 2, "finally got": 2, "thank god": 2, "worth it": 2,
        "fed up": -2, "waste of": -2, "wasting time": -2, "sick of": -2 },
};

function puntuarNota(texto, lang) {
  const key = lang === "en" ? "en" : "es";
  const lex = lexiconDe(key);
  const negs = NEGADORES[key];
  // Los negadores son cortos y el tokenizador descarta lo de menos de 3
  // letras, así que se tokeniza aparte para no perder el "no".
  // Se conserva si la palabra cerraba cláusula: la negación no puede saltar
  // una coma. Sin esto, "no pude avanzar, frustrado" daba POSITIVO, porque el
  // "no" alcanzaba a "frustrado" al otro lado de la coma y le invertía el signo.
  const crudas = String(texto || "").split(/\s+/);
  const toks = [];
  for (const w of crudas) {
    const n = normalizarPalabra(w);
    if (n.length > 0) toks.push({ t: n, corta: /[,;.:!?¡¿…]$/.test(w.trim()) });
  }
  let suma = 0, hits = 0, restan = 0;
  // Bigramas primero, sobre el texto ya normalizado palabra por palabra
  const plano = toks.map((x) => x.t).join(" ");
  for (const [frase, peso] of Object.entries(BIGRAMAS[key])) {
    let desde = 0, pos;
    while ((pos = plano.indexOf(frase, desde)) !== -1) {
      const antes = pos === 0 || plano[pos - 1] === " ";
      const fin = pos + frase.length;
      const despues = fin === plano.length || plano[fin] === " ";
      if (antes && despues) { suma += peso; hits++; }
      desde = pos + 1;
    }
  }
  for (const { t, corta } of toks) {
    if (negs.has(t)) { restan = NEG_ALCANCE; continue; }
    if (t.length >= 3 && lex[t] !== undefined) {
      suma += restan > 0 ? -lex[t] : lex[t];
      hits++;
    }
    if (corta) restan = 0;          // la cláusula terminó
    else if (restan > 0) restan--;
  }
  return { score: hits > 0 ? suma / hits : null, hits, palabras: toks.length };
}

// Análisis del diario. Devuelve solo lo que la cantidad de notas sostiene:
// cada bloque tiene su umbral y se omite si no llega.
// ¿Una correlación r, medida sobre n pares, se distingue del cero?
// Antes esto era un corte fijo en 0.25, puesto a ojo. Pero el |r| que hace
// falta depende del tamaño de la muestra: con 40 notas hay que llegar a 0.31,
// con 100 alcanza 0.20. Un número fijo afirma de más cuando hay pocas notas y
// esconde hallazgos reales cuando hay muchas. Intervalo de confianza del 95%
// por la transformación de Fisher: si el cero queda adentro, no se afirma nada.
function corrSeDistingue(r, n) {
  if (!n || n < 6 || Math.abs(r) >= 0.999) return Math.abs(r) >= 0.25;
  const z = 0.5 * Math.log((1 + r) / (1 - r));
  const se = 1.96 / Math.sqrt(n - 3);
  return Math.abs(z) > se;
}

// ── Palabras: qué se distingue de verdad ──────────────────────────────────
// Elegir entre cientos de palabras las que más se destacan en un grupo de días
// siempre encuentra alguna: en diarios sin ninguna relación con las variables,
// las palabras "precursoras" salían en 40 de 40 historiales y el índice de
// palabras en todos. Estas dos pruebas hacen con las palabras lo mismo que el
// resto del análisis hace con los números:
//  - cada palabra se compara con lo que se escribe en días de referencia del
//    mismo día de la semana (los sábados contra otros sábados);
//  - se tiene en cuenta que las palabras vienen en rachas (un tema dura unos
//    días) y los grupos de días también: eso vale por menos datos;
//  - todas las palabras probadas pasan juntas por la corrección por muchas
//    pruebas, y lo que se muestra tiene que aparecer en las dos mitades del
//    historial;
//  - solo se prueban palabras que aparecen en al menos DIARIO_MIN_PRUEBA notas:
//    con menos no hay con qué distinguir nada.
const DIARIO_MIN_PRUEBA = 5;

// ¿Aparece la palabra en los días del grupo más de lo que se esperaría?
// palabrasCal[t]: Set de palabras de la nota del día t del calendario (null
// sin nota). grupo[t]: true (del grupo), false (referencia), null (no cuenta).
//
// La prueba es exacta y de dos grupos: dadas las notas que tienen la palabra,
// ¿cuántas caen en el grupo y cuántas en la referencia? Se cuenta por
// separado en cada día de la semana (los sábados con los sábados), y se suman. No se
// compara contra una "tasa normal" fija: con pocas notas de referencia esa
// tasa sale en cero por azar, y entonces cualquier aparición en el grupo
// parecía extraordinaria (40 de 40 diarios sin relación mostraban palabras).
// La memoria (temas que duran unos días, grupos de días seguidos) se cobra
// después, achicando la evidencia. La memoria de la palabra se mide en los
// días de referencia: medida en todos los días incluía la propia señal (una
// palabra que aparece antes de cada día marcado se repite al ritmo de esos
// días) y se la cobraba como si fuera memoria.
//
// Agrega una prueba por palabra a la familia `fam` (una cola) con efecto =
// logaritmo de cuántas veces más aparece que lo esperado.
// (lnComb, el logaritmo de las combinaciones, está más abajo, con pCoincidencia.)
function diarioPalabrasGrupo(palabrasCal, grupo, dowCal, candidatas, fam, meta) {
  const N = palabrasCal.length, mid = Math.floor(N / 2);
  const G = grupo.map((g, t) => (g === null || g === undefined || !palabrasCal[t] ? null : g ? 1 : 0));
  const estrato = (t) => dowCal[t];
  const n1 = Array(7).fill(0), n0 = Array(7).fill(0);
  for (let t = 0; t < N; t++) { if (G[t] === 1) n1[estrato(t)]++; else if (G[t] === 0) n0[estrato(t)]++; }
  const nGrupo = n1.reduce((a, b) => a + b, 0), nRef = n0.reduce((a, b) => a + b, 0);
  if (nGrupo < 8 || nRef < 20) return [];
  const pruebas = [];
  for (const w of candidatas) {
    const a = Array(7).fill(0), m = Array(7).fill(0);
    const Wref = Array(N).fill(null);
    let nPares = 0;
    for (let t = 0; t < N; t++) {
      if (G[t] === null) continue;
      const tiene = palabrasCal[t].has(w);
      if (G[t] === 0) Wref[t] = tiene ? 1 : 0;
      nPares++;
      if (tiene) { m[estrato(t)]++; if (G[t] === 1) a[estrato(t)]++; }
    }
    // Distribución exacta del total en el grupo: suma de hipergeométricas.
    let dist = [1];
    let O = 0, E = 0;
    for (let k = 0; k < 7; k++) {
      if (!m[k]) continue;
      const Nk = n1[k] + n0[k];
      O += a[k];
      E += (n1[k] * m[k]) / Nk;
      const lo = Math.max(0, m[k] - n0[k]), hi = Math.min(m[k], n1[k]);
      const pmf = [];
      const den = lnComb(Nk, m[k]);
      for (let x = 0; x <= hi; x++) pmf.push(x < lo ? 0 : Math.exp(lnComb(n1[k], x) + lnComb(n0[k], m[k] - x) - den));
      const nueva = Array(dist.length + hi).fill(0);
      for (let i = 0; i < dist.length; i++) if (dist[i]) for (let x = lo; x <= hi; x++) nueva[i + x] += dist[i] * pmf[x];
      dist = nueva;
    }
    if (E <= 0) continue; // la palabra no aparece en ningún día que cuente
    let pExacta = 0;
    for (let i = O; i < dist.length; i++) pExacta += dist[i];
    pExacta = Math.min(1, Math.max(pExacta, 1e-300));
    // Memoria: la misma prueba, con menos evidencia. Se pasa el p exacto a
    // desvíos de una normal, se lo achica por la raíz del factor y se vuelve.
    // Por mitad del historial: lo que cayó en el grupo contra lo esperado.
    const OH = [0, 0], EH = [0, 0];
    for (let t = 0; t < N; t++) {
      if (G[t] !== 1) continue;
      const k = estrato(t), h = t < mid ? 0 : 1;
      EH[h] += m[k] / (n1[k] + n0[k]);
      if (palabrasCal[t].has(w)) OH[h]++;
    }
    const f = relFactor(G, Wref, nPares);
    let p = pExacta;
    if (f > 1 && pExacta < 0.5) p = relPZ(relZdeP(2 * pExacta) / Math.sqrt(f)) / 2;
    const lift = O / E;
    const mitades = OH.map((o, h) => (o >= 2 && EH[h] > 0 ? Math.log(o / EH[h]) : null));
    pruebas.push(fam.agregar(p, Math.log(Math.max(O, 0.5) / E), mitades,
      { ...meta, palabra: w, obs: O, esp: E, lift, nGrupo }));
  }
  return pruebas;
}
// Palabras precursoras, con el episodio como unidad. Una palabra repetida en
// las tres notas antes de un mismo día marcado es un solo episodio, no tres:
// contando notas, una palabra que apareció antes de apenas 2 episodios (6
// notas) salía confirmada en 4 de cada 10 diarios de vocabulario chico.
// Cada ventana previa (los `hasta` días antes de un episodio) se compara con
// ventanas de control del mismo largo: las que terminan el mismo día de la
// semana, en días que no son de ningún episodio ni de sus ventanas previas, y
// con la misma cantidad de notas (una ventana con 3 notas tiene más chances de
// contener cualquier palabra que una con 1). Las ventanas de control que
// terminan días seguidos se pisan y comparten notas (una nota entra hasta en
// tres): por eso valen por menos ventanas, y la prueba lo descuenta más
// abajo. Usar solo ventanas que no se pisan deja tan pocas por día de la
// semana que una palabra plantada de verdad se encontraba en 2 de 5 diarios
// en vez de 5 de 5.
// El día de cada ventana de control tiene que estar registrado: de un día sin
// registro no se sabe si fue un día normal.
// Un tema que dura no es un aviso repetido: si entre un episodio y el
// siguiente la palabra no dejó de aparecer (no pasaron más de `hasta` días
// con alguna nota sin ella), los dos cuentan una vez. Una palabra que estuvo
// en dos temporadas, con tres episodios en cada una, son 2 coincidencias, no
// 6.
// La pregunta es, en cada grupo de ventanas iguales: dadas las ventanas que
// tienen la palabra, ¿cuántas son previas a un episodio? Prueba exacta, como
// diarioPalabrasGrupo. Efecto = logaritmo de cuántas veces más que lo
// esperado; obs = episodios con la palabra.
function diarioPalabrasEpisodios(palabrasCal, episodios, ocupados, dowCal, hasta, candidatas, fam, meta, observado = null) {
  const N = palabrasCal.length, mid = Math.floor(N / 2);
  const notasEn = (fin) => { // notas en [fin-hasta+1, fin], o -1 si se sale
    if (fin - hasta + 1 < 0) return -1;
    let c = 0;
    for (let t = fin - hasta + 1; t <= fin; t++) if (palabrasCal[t]) c++;
    return c;
  };
  const ventanas = []; // { fin, grupo: 1|0, estrato, mitad }
  const esEpisodio = new Set(episodios.map((ep) => ep.dia));
  for (const ep of episodios) {
    const c = notasEn(ep.dia - 1);
    if (c > 0) ventanas.push({ fin: ep.dia - 1, grupo: 1, estrato: dowCal[ep.dia] * 4 + c, mitad: ep.dia < mid ? 0 : 1 });
  }
  for (let t = hasta; t < N; t++) {
    if (esEpisodio.has(t) || (observado && !observado[t])) continue;
    let libre = true;
    for (let d = t - hasta; d <= t; d++) if (ocupados[d]) { libre = false; break; }
    if (!libre) continue;
    const c = notasEn(t - 1);
    if (c > 0) ventanas.push({ fin: t - 1, grupo: 0, estrato: dowCal[t] * 4 + c, mitad: t < mid ? 0 : 1 });
  }
  const n1 = {}, n0 = {};
  for (const v of ventanas) (v.grupo ? n1 : n0)[v.estrato] = ((v.grupo ? n1 : n0)[v.estrato] || 0) + 1;
  const nGrupo = ventanas.filter((v) => v.grupo).length, nCtrl = ventanas.length - nGrupo;
  if (nGrupo < 8 || nCtrl < 20) return [];
  const pruebas = [];
  for (const w of candidatas) {
    const a = {}, m = {};
    const tiene = (v) => { for (let t = v.fin - hasta + 1; t <= v.fin; t++) if (palabrasCal[t] && palabrasCal[t].has(w)) return true; return false; };
    const conPalabra = ventanas.map(tiene);
    // Temporadas de la palabra: se corta cuando pasan más de `hasta` días y
    // en el medio hay alguna nota sin ella.
    const temporada = Array(N).fill(-1);
    let nTemp = -1, ultima = -1, sinEllaDesde = false;
    for (let t = 0; t < N; t++) {
      if (!palabrasCal[t]) continue;
      if (!palabrasCal[t].has(w)) { sinEllaDesde = true; continue; }
      if (ultima < 0 || (t - ultima > hasta && sinEllaDesde)) nTemp++;
      temporada[t] = nTemp; ultima = t; sinEllaDesde = false;
    }
    // Episodios que repiten una temporada ya contada: no entran en la prueba.
    const repetido = ventanas.map(() => false);
    const n1w = { ...n1 };
    const vistas = new Set();
    let nRep = 0;
    ventanas.map((v, i) => i).filter((i) => ventanas[i].grupo && conPalabra[i])
      .sort((x, y) => ventanas[x].fin - ventanas[y].fin)
      .forEach((i) => {
        const v = ventanas[i];
        let id = -1;
        for (let t = v.fin - hasta + 1; t <= v.fin; t++) if (temporada[t] >= 0) { id = temporada[t]; break; }
        if (vistas.has(id)) { repetido[i] = true; n1w[v.estrato]--; nRep++; } else vistas.add(id);
      });
    ventanas.forEach((v, i) => { if (conPalabra[i] && !repetido[i]) { m[v.estrato] = (m[v.estrato] || 0) + 1; if (v.grupo) a[v.estrato] = (a[v.estrato] || 0) + 1; } });
    let dist = [1], O = 0, E = 0;
    const OH = [0, 0], EH = [0, 0];
    for (const k of Object.keys(m)) {
      const k1 = n1w[k] || 0, k0 = n0[k] || 0, mk = m[k], Nk = k1 + k0;
      if (!k1) continue;
      O += a[k] || 0;
      E += (k1 * mk) / Nk;
      const lo = Math.max(0, mk - k0), hi = Math.min(mk, k1);
      const den = lnComb(Nk, mk);
      const pmf = [];
      for (let x = 0; x <= hi; x++) pmf.push(x < lo ? 0 : Math.exp(lnComb(k1, x) + lnComb(k0, mk - x) - den));
      const nueva = Array(dist.length + hi).fill(0);
      for (let i = 0; i < dist.length; i++) if (dist[i]) for (let x = lo; x <= hi; x++) nueva[i + x] += dist[i] * pmf[x];
      dist = nueva;
    }
    if (E <= 0) continue;
    // Por mitad: episodios con la palabra contra lo esperado.
    ventanas.forEach((v, i) => {
      if (!v.grupo || repetido[i]) return;
      const k = v.estrato, Nk = (n1w[k] || 0) + (n0[k] || 0);
      EH[v.mitad] += (m[k] || 0) / Nk;
      if (conPalabra[i]) OH[v.mitad]++;
    });
    let p = 0;
    for (let i = O; i < dist.length; i++) p += dist[i];
    p = Math.min(1, Math.max(p, 1e-300));
    // Las ventanas de control que se pisan comparten notas, y un tema que
    // dura días hace que las vecinas se parezcan: valen por menos ventanas.
    // Cuántas, sale de cuánto se parecen las de control seguidas (sumando
    // mientras el parecido sea positivo), y la prueba se achica en esa medida.
    const ctrl = [];
    ventanas.forEach((v, i) => { if (!v.grupo) ctrl.push(conPalabra[i] ? 1 : 0); });
    const ac = relAcf(ctrl);
    let sAc = 0;
    for (const r of ac) { if (!(r > 0)) break; sAc += r; }
    const nG = nGrupo - nRep;
    const f = (1 / nG + (1 + 2 * sAc) / nCtrl) / (1 / nG + 1 / nCtrl);
    if (f > 1 && p < 0.5) p = relPZ(relZdeP(2 * p) / Math.sqrt(f)) / 2;
    const mitades = OH.map((o, h) => (o >= 2 && EH[h] > 0 ? Math.log(o / EH[h]) : null));
    pruebas.push(fam.agregar(p, Math.log(Math.max(O, 0.5) / E), mitades,
      { ...meta, palabra: w, obs: O, esp: E, lift: O / E, nGrupo, memoria: f, repetidos: nRep }));
  }
  return pruebas;
}

// Las que pasaron: confirmadas, con tamaño (aparecen al menos `minLift`
// veces más que lo esperado, en al menos 4 notas del grupo), ordenadas.
function diarioPalabrasQuePasan(pruebas, minLift) {
  return pruebas.filter((t) => t.estado === "confirmado" && t.lift >= minLift && t.obs >= 4)
    .sort((a, b) => a.p - b.p);
}

function calcularDiario(registros, scores, fechas = null) {
  const n = registros.length;
  const conNota = [];
  for (let i = 0; i < n; i++) {
    const txt = String(registros[i].nota || "").trim();
    if (txt.length >= 3) conNota.push({ i, txt });
  }
  const nNotas = conNota.length;
  if (nNotas < DIARIO_MIN_META) return { nNotas, n, insuficiente: true };

  const lang = idiomaDeNotas(conNota.map((x) => x.txt));
  const stop = lang === "en" ? STOPWORDS_EN : STOPWORDS_ES;
  const out = { nNotas, n, lang, cobertura: Math.round((nNotas / n) * 100) };

  // Todo se cuenta y se cruza por raíz; `sup` solo traduce a la forma escrita
  // en el momento de mostrar. Ningún conteo cambia.
  const superficie = mapaSuperficie(conNota.map((x) => x.txt));
  const sup = (p) => superficie[p] || p;

  // Las notas en su día del calendario, para las pruebas de palabras.
  const diasCal = fechas && fechas.length === n ? diasDesdeInicio(fechas, n) : registros.map((_, i) => i);
  const Ncal = n ? diasCal[n - 1] + 1 : 0;
  const d0Cal = fechas && fechas.length === n ? new Date(fechas[0]) : null;
  const dowCal = Array.from({ length: Ncal }, (_, t) => {
    if (!d0Cal) return t % 7;
    const d = new Date(d0Cal); d.setDate(d.getDate() + t); return d.getDay();
  });
  const palabrasCal = Array(Ncal).fill(null);
  for (const { i, txt } of conNota) {
    const set = palabrasCal[diasCal[i]] || new Set();
    for (const t of tokenizarNota(txt)) if (!stop.has(t) && t.length >= 3) set.add(t);
    palabrasCal[diasCal[i]] = set;
  }
  const cuentaPal = {};
  for (const set of palabrasCal) if (set) for (const t of set) cuentaPal[t] = (cuentaPal[t] || 0) + 1;
  const candidatas = Object.keys(cuentaPal).filter((t) => cuentaPal[t] >= DIARIO_MIN_PRUEBA);

  // ── Etapa 1: metadatos. Cuándo y cuánto escribe ──
  const largos = conNota.map((x) => x.txt.length);
  largos.sort((a, b) => a - b);
  out.largoMediano = largos[Math.floor(largos.length / 2)];

  // ¿Escribe más en días marcados o en días planos?
  if (scores) {
    const intensidad = (i) =>
      (Math.abs(scores[0][i]) + Math.abs(scores[1][i]) + Math.abs(scores[2][i])) / 3;
    const conIdx = new Set(conNota.map((x) => x.i));
    const intCon = [], intSin = [];
    for (let i = 0; i < n; i++) (conIdx.has(i) ? intCon : intSin).push(intensidad(i));
    if (intSin.length >= 5 && intCon.length >= 5) {
      const dif = mean(intCon) - mean(intSin);
      // Escribir por igual también es un hallazgo: responde "¿solo escribo
      // cuando pasa algo?", que es una pregunta real sobre uno mismo.
      out.sesgoIntensidad = Math.abs(dif) < 5 ? "parejo" : dif > 0 ? "intensos" : "planos";
    }
    // ¿En qué estado escribe más?
    const coh = calcularCoherencia(scores);
    if (coh && coh.estados && coh.estados.length > 0) {
      const porEstado = {}, totalPorEstado = {};
      for (const e of coh.estados) {
        totalPorEstado[e.nombre] = (totalPorEstado[e.nombre] || 0) + 1;
        if (conIdx.has(e.idx)) porEstado[e.nombre] = (porEstado[e.nombre] || 0) + 1;
      }
      // El umbral es RELATIVO a la cobertura propia, no absoluto. Con 10% de
      // días escritos, ningún estado llega nunca a un 40% fijo; lo informativo
      // es escribir MÁS en un estado que en el propio promedio.
      const tasaGlobal = nNotas / n;
      let mejor = null;
      for (const [nom, tot] of Object.entries(totalPorEstado)) {
        if (tot < 5) continue;
        const escritas = porEstado[nom] || 0;
        if (escritas < 3) continue;
        const tasa = escritas / tot;
        const lift = tasaGlobal > 0 ? tasa / tasaGlobal : 0;
        if (!mejor || lift > mejor.lift) mejor = { nombre: nom, tasa, tot, lift, escritas };
      }
      if (mejor && mejor.lift >= 1.35) out.estadoMasEscrito = mejor;
    }
  }

  // ── Etapa 2: concordancia entre lo escrito y lo marcado ──
  if (nNotas >= DIARIO_MIN_CONCORDANCIA && scores) {
    // Se correlaciona el sentimiento de la nota contra las SEIS variables, no
    // solo contra pensamientos. Que el texto acompañe a la curva emocional pero
    // no a los pensamientos (o al revés) dice qué registra cada persona cuando
    // escribe, y eso es un hallazgo por sí mismo.
    const pares = [];
    for (const { i, txt } of conNota) {
      const p = puntuarNota(txt, lang);
      if (p.score !== null) pares.push({ score: p.score, i });
    }
    if (pares.length >= 12) {
      const corr = (vals) => {
        const xs = pares.map((p) => p.score);
        const mx = mean(xs), my = mean(vals);
        let num = 0, dx = 0, dy = 0;
        for (let k = 0; k < xs.length; k++) {
          num += (xs[k] - mx) * (vals[k] - my);
          dx += (xs[k] - mx) ** 2;
          dy += (vals[k] - my) ** 2;
        }
        return dx > 0 && dy > 0 ? num / Math.sqrt(dx * dy) : 0;
      };
      const todas = [];
      for (let v = 0; v < 6; v++) {
        todas.push({ v, r: corr(pares.map((p) => scores[v][p.i])) });
      }
      todas.sort((a, b) => Math.abs(b.r) - Math.abs(a.r));
      out.concordancia = {
        r: todas.find((x) => x.v === 1)?.r ?? 0,  // C2, para el texto principal
        nPares: pares.length,
        todas,
        mejor: todas[0],
      };
    }
  }

  // ── Etapa 3: vocabulario ──
  if (nNotas >= DIARIO_MIN_VOCAB) {
    const freq = {};
    for (const { txt } of conNota) {
      const vistos = new Set();
      for (const t of tokenizarNota(txt)) {
        if (stop.has(t) || t.length < 3) continue;
        if (vistos.has(t)) continue; // cuenta notas, no repeticiones
        vistos.add(t);
        freq[t] = (freq[t] || 0) + 1;
      }
    }
    const top = Object.entries(freq)
      .filter(([, c]) => c >= DIARIO_MIN_APARICIONES)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 12);
    if (top.length > 0) out.frecuentes = top.map(([p, c]) => ({ palabra: sup(p), n: c }));

    // Vocabulario por estado: palabras que aparecen más en los días de cada
    // estado que en los días de los otros estados (ver diarioPalabrasGrupo).
    if (scores) {
      const coh = calcularCoherencia(scores);
      if (coh && coh.estados && coh.estados.length > 0) {
        const estadoCal = Array(Ncal).fill(null);
        for (const e of coh.estados) if (diasCal[e.idx] !== undefined) estadoCal[diasCal[e.idx]] = e.nombre;
        const fam = relFamilia();
        const porEstado = [];
        for (const est of [...new Set(coh.estados.map((e) => e.nombre))]) {
          const grupo = estadoCal.map((x) => (x === null ? null : x === est));
          const notas = grupo.filter((g, t) => g === true && palabrasCal[t]).length;
          porEstado.push({ est, notas, pruebas: diarioPalabrasGrupo(palabrasCal, grupo, dowCal, candidatas, fam, { grupo: est }) });
        }
        fam.cerrar();
        const vocabEstados = [];
        for (const { est, notas, pruebas } of porEstado) {
          const pasan = diarioPalabrasQuePasan(pruebas, 1.5).slice(0, 5);
          if (pasan.length) vocabEstados.push({ estado: est, notas, palabras: pasan.map((t) => sup(t.palabra)) });
        }
        if (vocabEstados.length > 0) out.vocabEstados = vocabEstados;
      }
    }
  }

  // ── Palabras por cuadrante de tensión ──
  // Impulso, deber, contención y repliegue son la distinción más propia del
  // sistema. Ver con qué palabras habla cada uno es donde más se nota. Cada
  // cuadrante contra los demás días con nota (ver diarioPalabrasGrupo).
  if (nNotas >= DIARIO_MIN_VOCAB && scores) {
    const serieT = calcularSerieTension(scores, n);
    const cuadCal = Array(Ncal).fill(null);
    for (let i = 0; i < n; i++) if (serieT.cuadrante[i]) cuadCal[diasCal[i]] = serieT.cuadrante[i];
    const fam = relFamilia();
    const porCuad = [];
    for (const c of [...new Set(cuadCal.filter(Boolean))]) {
      const grupo = cuadCal.map((x, t) => (palabrasCal[t] ? x === c : null));
      const notas = grupo.filter((g) => g === true).length;
      porCuad.push({ c, notas, pruebas: diarioPalabrasGrupo(palabrasCal, grupo, dowCal, candidatas, fam, { grupo: c }) });
    }
    fam.cerrar();
    const cuadrantes = [];
    for (const { c, notas, pruebas } of porCuad) {
      const pasan = diarioPalabrasQuePasan(pruebas, 1.5).slice(0, 5);
      if (pasan.length) cuadrantes.push({ cuadrante: c, notas, palabras: pasan.map((t) => sup(t.palabra)) });
    }
    if (cuadrantes.length > 0) out.vocabTension = cuadrantes;
  }

  // ── Índice inverso: qué pasó los días en que aparece cada palabra ──
  // Invierte la pregunta habitual. En vez de "¿qué palabras preceden a X?",
  // responde "¿cómo fueron tus días cuando escribiste esta palabra?". Cada
  // variable, sin la semana, en los días con la palabra contra los otros días
  // con nota; con la memoria de las dos cosas, todas las palabras y variables
  // juntas en la corrección por muchas pruebas, y en las dos mitades del
  // historial. Antes bastaba con medio desvío en 4 días, y salía siempre.
  if (nNotas >= DIARIO_MIN_VOCAB && scores) {
    const fam = relFamilia();
    const pruebas = [];
    const midCal = Math.floor(Ncal / 2);
    for (let v = 0; v < 6; v++) {
      const cal = Array(Ncal).fill(null);
      scores[v].forEach((x, i) => { if (Number.isFinite(x)) cal[diasCal[i]] = x; });
      const adj = relSinSemana(cal, dowCal);
      const enNota = adj.map((x, t) => (palabrasCal[t] && relFin(x) ? x : null));
      const sd = relDesvio(enNota);
      if (!sd || enNota.filter(relFin).length < 20) continue;
      for (const w of candidatas) {
        const W = enNota.map((x, t) => (x === null ? null : palabrasCal[t].has(w) ? 1 : 0));
        const A = [], B = [], AH = [[], []], BH = [[], []];
        for (let t = 0; t < Ncal; t++) {
          if (W[t] === null) continue;
          const h = t < midCal ? 0 : 1;
          if (W[t]) { A.push(enNota[t]); AH[h].push(enNota[t]); } else { B.push(enNota[t]); BH[h].push(enNota[t]); }
        }
        if (A.length < DIARIO_MIN_PRUEBA || B.length < 5) continue;
        const d = relMedia(A) - relMedia(B);
        const f = relFactor(W, enNota, A.length + B.length);
        const z = d / (sd * Math.sqrt((1 / A.length + 1 / B.length) * f));
        const mitades = [0, 1].map((h) => (AH[h].length >= 2 && BH[h].length >= 3 ? (relMedia(AH[h]) - relMedia(BH[h])) / sd : null));
        pruebas.push(fam.agregar(relPZ(z), d / sd, mitades, { palabra: w, v, delta: d, n: A.length }));
      }
    }
    fam.cerrar();
    const porPal = new Map();
    for (const t of pruebas) {
      if (t.estado !== "confirmado" || Math.abs(t.efecto) < 0.5) continue;
      const prev = porPal.get(t.palabra);
      if (!prev || Math.abs(t.efecto) > Math.abs(prev.efecto)) porPal.set(t.palabra, t);
    }
    const indice = [...porPal.values()].sort((a, b) => Math.abs(b.efecto) - Math.abs(a.efecto))
      .map((t) => ({ palabra: sup(t.palabra), n: t.n, top: { v: t.v, z: t.efecto, delta: t.delta } }));
    if (indice.length > 0) out.indicePalabras = indice.slice(0, 6);
  }

  // ── Palabras precursoras, para todos los objetivos ──
  // Antes solo miraba los días de pensamientos bajos. Ahora recorre los mismos
  // objetivos que usa el análisis de precursores numéricos, así el diario
  // responde las mismas preguntas que los números pero con palabras.
  if (nNotas >= DIARIO_MIN_PRECURSOR && scores) {
    // Mismos días marcados y mismos episodios que los precursores numéricos
    // (precEpisodios), con la ventana más ancha: las notas de los 3 días
    // previos. Antes las palabras tomaban todo día a más de 0,8 desvíos, sin
    // agrupar los seguidos, miraban 2 días, y no tenían a las emociones
    // positivas como objetivo.
    //
    // Y se comparan con lo que se escribe en días normales del MISMO día de
    // la semana, no con todo lo escrito. Si los domingos son tus días de
    // pensamientos más bajos y los sábados escribís sobre la montaña,
    // "montaña" aparece justo antes de esos domingos sin anunciar nada: es
    // tu sábado. Contra el promedio de todas las notas salía como palabra
    // precursora; contra los otros sábados, no. Y tiene que pasar la prueba
    // de diarioPalabrasGrupo: elegir las que más se destacaban, sin prueba,
    // daba palabras precursoras en 40 de 40 diarios sin ninguna relación.
    const hastaP = PREC_HASTA;
    const epi = precEpisodios(scores, n, fechas, hastaP);
    const observadoCal = Array(Ncal).fill(false);
    for (const t of diasCal) observadoCal[t] = true;
    const fam = relFamilia();
    const porObj = [];
    for (const obj of epi.lista) {
      // Días ocupados: los episodios de este tipo y sus ventanas previas. Las
      // ventanas de control se arman con los demás días.
      const ocupados = Array(Ncal).fill(false);
      for (const ep of obj.episodios) for (let d = ep.dia - hastaP; d <= ep.ultimo; d++) if (d >= 0 && d < Ncal) ocupados[d] = true;
      let nAntes = 0;
      for (const ep of obj.episodios) for (let d = ep.dia - hastaP; d < ep.dia; d++) if (d >= 0 && palabrasCal[d]) nAntes++;
      if (nAntes < 12) continue;
      porObj.push({ obj, nAntes, pruebas: diarioPalabrasEpisodios(palabrasCal, obj.episodios, ocupados, dowCal, hastaP, candidatas, fam, { id: obj.id }, observadoCal) });
    }
    fam.cerrar();
    const resultados = [];
    for (const { obj, nAntes, pruebas } of porObj) {
      const pasan = diarioPalabrasQuePasan(pruebas, 2).slice(0, 5);
      if (pasan.length) resultados.push({ id: obj.id, palabras: pasan.map((t) => sup(t.palabra)), nDias: obj.extremos.length, nAntes });
    }
    if (resultados.length > 0) out.precursorasPorObjetivo = resultados;
    else {
      // Desbloqueado por cantidad de notas, pero ninguna palabra se repite lo
      // bastante justo antes de los días marcados. Sin esto el usuario que
      // llega a las 60 notas no ve nada y tampoco le dice nada: la línea de
      // "con N notas más se abre" ya desapareció. El cuello de botella no es
      // cuántos meses lleva, es con qué frecuencia escribe.
      out.precursorasVacias = { cobertura: Math.round((nNotas / n) * 100) };
    }
  }

  // Próximo hallazgo que se abre con más notas — mismo criterio de progreso
  // que usa el resto de la app.
  const etapas = [
    [DIARIO_MIN_CONCORDANCIA, "concordancia"],
    [DIARIO_MIN_VOCAB, "vocabulario"],
    [DIARIO_MIN_PRECURSOR, "precursoras"],
  ];
  for (const [min, key] of etapas) {
    if (nNotas < min) { out.proximo = { key, faltan: min - nNotas, min }; break; }
  }

  return out;
}

// ─── Probabilidad de una coincidencia por azar ─────────────────────────────
// Dos marcas pueden caer en los mismos días sin que una tenga que ver con la
// otra. Esto calcula qué tan probable es que el azar solo produzca al menos
// esa cantidad de días en común (cola de la hipergeométrica, exacta).
function lnGamma(x) {
  const c = [76.18009172947146, -86.50532032941677, 24.01409824083091,
             -1.231739572450155, 0.1208650973866179e-2, -0.5395239384953e-5];
  let y = x, t = x + 5.5;
  t -= (x + 0.5) * Math.log(t);
  let s = 1.000000000190015;
  for (let j = 0; j < 6; j++) s += c[j] / ++y;
  return -t + Math.log(2.5066282746310005 * s / x);
}
const lnComb = (a, b) => (b < 0 || b > a) ? -Infinity
  : lnGamma(a + 1) - lnGamma(b + 1) - lnGamma(a - b + 1);

// N días en total, K con la primera marca, M con la segunda, k con las dos
function pCoincidencia(N, K, M, k) {
  if (!(N > 0) || K <= 0 || M <= 0) return 1;
  let acc = 0;
  const tope = Math.min(K, M);
  for (let i = k; i <= tope; i++) acc += Math.exp(lnComb(K, i) + lnComb(N - K, M - i) - lnComb(N, M));
  return Math.min(1, Math.max(0, acc));
}

// Benjamini-Hochberg: de un montón de candidatos, cuáles sobreviven si se
// acepta que como mucho una proporción Q de los que se muestren sea casual.
// Hace falta porque se prueban más de cien combinaciones: con tantos
// intentos, algo siempre coincide. Con el filtro viejo —tres días juntos y
// nada más— barajar los mismos datos al azar producía algún "hallazgo" el
// 98% de las veces. Con este, el 1%.
const CRUCE_Q = 0.05;
function filtrarPorEvidencia(items, pruebas, q) {
  if (!items.length || !pruebas) return [];
  const ord = [...items].sort((a, b) => a.p - b.p);
  let corte = -1;
  ord.forEach((c, i) => { if (c.p <= (q * (i + 1)) / pruebas) corte = i; });
  return corte < 0 ? [] : ord.slice(0, corte + 1);
}

// ── Qué va junto el mismo día, entre todas las respuestas ──
// Sentimientos, contenidos de lo que pensaste, fuerza e impotencia,
// acontecimientos, los porcentajes y las horas. No depende del inventario de
// sentimientos ni de las seis variables.
//
// LA PRUEBA. Cada respuesta se prueba tal como se anotó (su intensidad, con 0
// cuando no estuvo). Cada par, con la prueba de las relaciones: sin el día de
// la semana (si no, el fin de semana junta todo lo que pasa el fin de semana:
// gozo con relajado y con contemplativo), con N efectivo, la corrección por
// muchas pruebas, igual en las dos mitades y solo desde r = 0,4, en los dos
// sentidos. Se probó mirar solo si la respuesta estuvo o no (v139) y se perdía
// lo que vive en la intensidad: con datos reales, molestia y crítica al mundo
// daban 0,42 con la intensidad y 0,24 por sí o no.
//
// QUÉ SE CRUZA. Todo con todo, salvo:
//  - lo que se reparte un mismo total: atracción, armonía y rechazo (suman
//    100) y las horas de sueño, actividad y descanso (son el mismo día);
//  - cómo fue el día (esforzado, inercia, relajado) con las horas: dicen lo
//    mismo.
// Dos cantidades cuya relación ya se dice entre las seis variables (por
// ejemplo pensamientos positivos y atracción, que es C2 con F2) se prueban
// pero no se repiten acá: `dichas` trae los pares de variables ya dichos.
//
// CÓMO SE DICE. El texto dice lo mismo que se probó, con números que se
// pueden comparar:
//  - una respuesta que falta al menos 10 días y aparece al menos 10 se cuenta
//    por días ("de tus 18 días con…"), contando solo los días en que las dos
//    respuestas tienen dato: un día sin dato no es un día sin la respuesta;
//  - los días con la respuesta se comparan con los demás días con el mismo
//    reparto de días de la semana (los dos promedios, no uno tal cual y el
//    otro corregido): si no, una respuesta que cae en ciertos días de la
//    semana podía mostrar lo contrario de lo que se probó;
//  - la cuenta por días sale solo si también así, tal cual, va para el mismo
//    lado; si solo se ve comparando días iguales de la semana, se dice así y
//    con porcentajes;
//  - si mirando por días (estuvo o no) no va para el lado de la prueba, la
//    relación está en la intensidad y se dice como intensidad;
//  - los porcentajes, las horas y la intensidad de una respuesta que está
//    casi todos los días son cantidades: "cuando sube…".
//
// Medido: ver las pruebas "que va junto" y el comentario de VOCAB_VER_R.
// Debajo de 0,4 la prueba confirma algo falso en 1 de cada 4 mezclas: no se
// muestra. No se miran relaciones de un día al siguiente entre respuestas:
// con las relaciones rotas, esa prueba daba algo falso en 22 de 30 mezclas.
function calcularRelacionesItems(registros, fechas = null, dichas = null) {
  const n = registros.length;
  if (n < REL_MIN_DIAS) return null;
  const conFechas = fechas && fechas.length === n;
  const num = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x));
  const distintos = (vals) => {
    const c = {};
    let v = 0;
    for (const x of vals) if (x !== null) { c[x] = (c[x] || 0) + 1; v++; }
    return v - Math.max(0, ...Object.values(c));
  };
  const items = [];
  const respuesta = (key, tipo, vals) => {
    let pres = 0, aus = 0;
    for (const x of vals) { if (x === null) continue; if (x > 0) pres++; else aus++; }
    if (pres >= VOCAB_MIN_DISTINTOS && aus >= VOCAB_MIN_DISTINTOS) {
      items.push({ key, tipo, clase: "pres", dias: pres, vals, esta: vals.map((x) => (x === null ? null : x > 0 ? 1 : 0)) });
    } else if (aus < VOCAB_MIN_DISTINTOS && distintos(vals) >= VOCAB_MIN_DISTINTOS) {
      items.push({ key, tipo, clase: "int", vals });
    }
  };
  const cantidad = (key, tipo, vals) => {
    if (distintos(vals) >= VOCAB_MIN_DISTINTOS) items.push({ key, tipo, clase: "cant", vals });
  };
  const sent = {};
  for (const r of registros) for (const p of (r.pairs || [])) {
    if (!p.nombre || p.nombre.length < 2) continue;
    if (p.a > 0) sent[p.nombre[0]] = (sent[p.nombre[0]] || 0) + 1;
    if (p.b > 0) sent[p.nombre[1]] = (sent[p.nombre[1]] || 0) + 1;
  }
  // Un día sin ningún sentimiento anotado no se sabe si los tuvo: no cuenta
  // como un día sin cada uno.
  const conSent = registros.map((r) => (r.pairs || []).some((p) => (num(p?.a) || 0) > 0 || (num(p?.b) || 0) > 0));
  for (const nombre of Object.keys(sent).sort((x, y) => sent[y] - sent[x])) {
    respuesta(nombre, "sent", registros.map((r, i) => {
      if (!conSent[i]) return null;
      for (const p of (r.pairs || [])) {
        if (p.nombre?.[0] === nombre) return num(p.a) || 0;
        if (p.nombre?.[1] === nombre) return num(p.b) || 0;
      }
      return 0;
    }));
  }
  for (const k of Object.keys(VOCAB_LABELS_COG)) respuesta(k, "cog", registros.map((r) => respuestaNum(r, k)));
  for (const k of VOCAB_MAT_CLAVES) respuesta(k, "mat", registros.map((r) => vocMat(r, k)));
  for (const k of VOCAB_FUE) respuesta(k, "fue", registros.map((r) => respuestaNum(r, k)));
  for (const k of VOCAB_PCT) cantidad(k, "pct", registros.map((r) => pctConDato(r, k)));
  for (const k of VOCAB_HORAS) cantidad(k, "horas", registros.map((r) => horasAnotadas(r, k)));
  if (items.length < 2) return { cruces: [], pruebas: 0, descartados: 0 };

  const dowReg = registros.map((_, i) => (conFechas ? new Date(fechas[i]).getDay() : i % 7));
  for (const it of items) it.serie = conFechas ? serieCalendario(it.vals, fechas) : it.vals;
  const N = items[0].serie.length;
  const d0 = conFechas ? new Date(fechas[0]).getDay() : 0;
  const dow = Array.from({ length: N }, (_, t) => (d0 + t) % 7);
  const adj = items.map((it) => relSinSemana(it.serie, dow));
  const fam = relFamilia(), pruebas = [];
  for (let a = 0; a < items.length; a++) {
    for (let b = a + 1; b < items.length; b++) {
      if (items[a].clase === "cant" && items[b].clase === "cant" && VOCAB_VAR[items[a].key] === VOCAB_VAR[items[b].key]) continue;
      if ([[a, b], [b, a]].some(([x, y]) => VOCAB_COMO_DIA.includes(items[x].key) && items[y].tipo === "horas")) continue;
      const aj = relCorrSerie(adj[a], adj[b]);
      if (!relFin(aj.r) || aj.n < 20) continue;
      const nef = relNEf(adj[a], adj[b], aj.n);
      const mit = [0, 1].map((h) => relCorrSerie(relMitad(adj[a], h), relMitad(adj[b], h)).r);
      pruebas.push(fam.agregar(relPR(aj.r, nef), aj.r, mit, { a, b }));
    }
  }
  fam.cerrar();

  // Los días con x contra los días sin x, solo con los días en que los dos
  // tienen dato y solo con los días de la semana en que hay de los dos. Cada
  // día de la semana pesa lo que pesa en la prueba (n1·n0/(n1+n0)), igual
  // para los dos promedios: así se comparan con el mismo reparto de días de
  // la semana y su diferencia es la que mira la prueba. Los dos son promedios
  // de lo anotado: no hay nada que recortar.
  // (Se probó darle a cada día de la semana el peso de los días con x: para
  // una respuesta casi toda de fin de semana, como relajado, compara casi solo
  // fines de semana y una relación de r = −0,46 salía "28% contra 30%".)
  const porSemana = (x, y) => {
    const s1 = Array(7).fill(0), n1 = Array(7).fill(0), s0 = Array(7).fill(0), n0 = Array(7).fill(0);
    for (let i = 0; i < n; i++) {
      if (x[i] === null || y[i] === null) continue;
      const w = dowReg[i];
      if (x[i] > 0) { s1[w] += y[i]; n1[w]++; } else { s0[w] += y[i]; n0[w]++; }
    }
    let con = 0, sin = 0, peso = 0;
    for (let w = 0; w < 7; w++) {
      if (!n1[w] || !n0[w]) continue;
      const om = (n1[w] * n0[w]) / (n1[w] + n0[w]);
      con += om * (s1[w] / n1[w]); sin += om * (s0[w] / n0[w]); peso += om;
    }
    return peso > 0 ? { con: con / peso, sin: sin / peso } : null;
  };
  const vaPara = (k, signo) => !!k && Math.sign(k.con - k.sin) === signo;
  // Sin descontar la semana, ¿se ve para el mismo lado?
  const seVe = (A, B, signo) => {
    const c = relCorrSerie(A.serie, B.serie).r;
    return relFin(c) && Math.sign(c) === signo && Math.abs(c) >= REL_VER_OCULTA;
  };
  const sube = (A, B, cA, cB, t) => ({ tipo: "suben", a: A.key, tipoA: A.tipo, claseA: cA, b: B.key, tipoB: B.tipo, claseB: cB,
    igual: t.efecto > 0, oculta: !seVe(A, B, Math.sign(t.efecto)) });
  const vistos = [];
  let descartados = 0;
  for (const t of pruebas) {
    let linea = null, callar = false;
    if (t.estado === "confirmado" && Math.abs(t.efecto) >= VOCAB_VER_R) {
      const A = items[t.a], B = items[t.b], signo = Math.sign(t.efecto);
      if (A.clase === "pres" && B.clase === "pres") {
        const k = porSemana(A.esta, B.esta);
        if (vaPara(k, signo)) {
          // Si van al revés, se cuenta desde la que aparece menos días.
          const [X, Y] = signo < 0 && B.dias < A.dias ? [B, A] : [A, B];
          let juntos = 0, diasX = 0, yOtros = 0, otros = 0;
          for (let i = 0; i < n; i++) {
            if (X.esta[i] === null || Y.esta[i] === null) continue;
            if (X.esta[i]) { diasX++; if (Y.esta[i]) juntos++; } else { otros++; if (Y.esta[i]) yOtros++; }
          }
          const talCual = diasX && otros ? Math.sign(juntos / diasX - yOtros / otros) : 0;
          if (talCual === signo) {
            if (signo < 0 || juntos >= 3) linea = { tipo: signo > 0 ? "par" : "parInv", a: X.key, tipoA: X.tipo, b: Y.key, tipoB: Y.tipo, juntos, diasA: diasX };
            else callar = true;
          } else {
            // Solo se ve comparando días iguales de la semana.
            linea = { tipo: "parSem", a: A.key, tipoA: A.tipo, b: B.key, tipoB: B.tipo,
              con: Math.round(k.con * 100), sin: Math.round(k.sin * 100), mas: signo > 0 };
          }
        }
        if (!linea && !callar) linea = sube(A, B, "int", "int", t);
      } else if (A.clase === "pres" || B.clase === "pres") {
        const [X, Q] = A.clase === "pres" ? [A, B] : [B, A];
        const k = porSemana(X.esta, Q.vals);
        if (vaPara(k, signo)) {
          const fmt = (v) => (Q.tipo === "pct" ? String(Math.round(v)) : v.toFixed(1));
          const con = fmt(k.con), sin = fmt(k.sin);
          if (con !== sin) linea = { tipo: "cant", a: X.key, tipoA: X.tipo, q: Q.key, tipoQ: Q.tipo, claseQ: Q.clase, con, sin, sube: signo > 0 };
          else callar = true;
        }
        if (!linea && !callar) linea = sube(X, Q, "int", Q.clase, t);
      } else if (A.clase === "cant" && B.clase === "cant" && dichas &&
        dichas.has([VOCAB_VAR[A.key], VOCAB_VAR[B.key]].sort().join("-"))) {
        callar = true; // ya se dice entre las seis variables
      } else {
        linea = sube(A, B, A.clase, B.clase, t);
      }
    }
    if (linea) vistos.push({ ...linea, r: t.efecto });
    else if (!callar && t.p < 0.05) descartados++;
  }
  vistos.sort((x, y) => Math.abs(y.r) - Math.abs(x.r));
  return { cruces: vistos.slice(0, VOCAB_MAX_CRUCES), pruebas: pruebas.length, descartados };
}

// ── Tu semana y la anterior ──
// Tus últimos 7 días al lado de los 7 anteriores: lo positivo de lo que
// pensás, las horas de sueño y los días con cada sentimiento. Es una cuenta,
// no una prueba: dice qué números tuviste, no que algo haya cambiado de
// verdad (para eso están los movimientos recientes). Los 7 días terminan en
// el último registro, así cada lado tiene un día de cada día de la semana.
// Cada número se calcula con los mismos días de la semana en los dos lados:
// si un lunes no se anotó, tampoco cuenta el lunes del otro lado. Si no,
// con una rutina que no cambia, dejar de anotar unos días hábiles daba
// "90% → 55%" y "6 → 9,5 h" sin que hubiera cambiado nada. Cada lado
// necesita al menos 4 días registrados, y cada número, al menos 3 días
// iguales con ese dato; si son menos de 7, se dice cuántos. De los
// sentimientos se muestran 4: primero los que más cambiaron, después los
// más frecuentes; los días se cuentan sobre los días con algún sentimiento
// anotado en los dos lados.
// Lo que no cambió no se muestra (tal como se ve: "70% → 70%" o "8,9 h → 8,9
// h" tampoco). Si no queda nada para mostrar, se dice que no hubo diferencias
// para destacar, no que no hubo cambios: hay cambios que no se miran (la
// intensidad) y otros que no llegan al mínimo.
// Del resto de las respuestas (actividad, descanso, cuánto pensás en el
// mundo, expansión, atracción-armonía-rechazo, fuerza, impotencia, cada
// pensamiento y cada acontecimiento) se muestran solo las 3 que más
// cambiaron, y solo si cambiaron al menos 1 hora, 10 puntos o 2 días; para
// elegir entre ellas, cada cambio se mide en esas unidades. Atracción,
// armonía y rechazo se reparten un mismo total y se leen juntas: la armonía
// puede bajar 30 puntos hacia la atracción, hacia el rechazo o hacia las
// dos, y son tres cosas distintas. Van en una sola fila, con las tres antes
// y después, y cuentan como una respuesta; su cambio son los puntos que
// pasaron de una a otra.
const SEMANA_MIN_LADO = 4;
const SEMANA_MIN_DATO = 3;
const SEMANA_MAX_SENT = 4;
const SEMANA_MAX_OTROS = 3;
const SEMANA_OTROS_HORAS = ["actividad", "descanso"]; // 1 hora
const SEMANA_OTROS_PCT = ["cMundo", "fExp"]; // 10 puntos
const SEMANA_OTROS_TRIO = ["fAtr", "fArm", "fAvr"]; // 10 puntos entre las tres; una sola fila
const SEMANA_EPS = 1e-9; // margen para los decimales de la cuenta
// Tres porcentajes enteros que suman lo mismo que los originales. Redondeando
// cada uno por su lado, "17,5 / 76,5 / 6" salía "18% / 77% / 6%", que suma
// 101. Se baja cada uno al entero y los puntos que faltan van a los de
// mayor decimal. Solo para mostrar: las cuentas usan todos los decimales.
function semTrioPct(v) {
  const r = v.map((x) => Math.floor(x));
  let faltan = Math.round(v.reduce((s, x) => s + x, 0)) - r.reduce((s, x) => s + x, 0);
  const orden = v.map((x, i) => [x - r[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
  for (const [, i] of orden) { if (faltan <= 0) break; r[i]++; faltan--; }
  return r;
}
// Con un registro por día, la primera vez que hay 4 días en los 7 anteriores.
const SEMANA_MIN_DIAS = 7 + SEMANA_MIN_LADO;
function calcularSemanaAnterior(registros, fechas) {
  const n = registros.length;
  if (n < 2 * SEMANA_MIN_LADO || !fechas || fechas.length !== n) return null;
  const dia = (f) => Math.round(new Date(f).setHours(12, 0, 0, 0) / 864e5);
  const ultimo = dia(fechas[n - 1]);
  // lados[0]: los 7 anteriores, lados[1]: los últimos 7; la posición k es el
  // mismo día de la semana en los dos.
  const lados = [Array(7).fill(null), Array(7).fill(null)];
  registros.forEach((r, i) => {
    const d = ultimo - dia(fechas[i]);
    if (d >= 0 && d < 7) lados[1][d] = r;
    else if (d >= 7 && d < 14) lados[0][d - 7] = r;
  });
  const cuantos = lados.map((l) => l.filter(Boolean).length);
  if (cuantos.some((c) => c < SEMANA_MIN_LADO)) return null;
  // Un número: el promedio de cada lado en los días de la semana que tienen
  // el dato en los dos.
  const par = (f) => {
    const x = lados.map((l) => l.map((r) => { const v = r ? f(r) : null; return v !== null && Number.isFinite(v) ? v : null; }));
    const ks = [0, 1, 2, 3, 4, 5, 6].filter((k) => x[0][k] !== null && x[1][k] !== null);
    return ks.length >= SEMANA_MIN_DATO ? { v: x.map((l) => relMedia(ks.map((k) => l[k]))), dias: ks.length } : null;
  };
  const pos = par((r) => pctConDato(r, "cPos"));
  const sueno = par((r) => horasValidas(r.sueno));
  // Sentimientos: días con cada uno, sobre los días con alguno en los dos lados.
  const sentDe = lados.map((l) => l.map((r) => (r ? new Set(sentimientosDeRegistro(r.pairs).map((x) => PAIRS_NAMES[x.par][x.lado])) : new Set())));
  const ks = [0, 1, 2, 3, 4, 5, 6].filter((k) => sentDe[0][k].size > 0 && sentDe[1][k].size > 0);
  let sent = [];
  if (ks.length >= SEMANA_MIN_DATO) {
    const nombres = new Set(ks.flatMap((k) => [...sentDe[0][k], ...sentDe[1][k]]));
    sent = [...nombres].map((nom) => {
      const d = sentDe.map((l) => ks.filter((k) => l[k].has(nom)).length);
      return { nombre: nom, dias: d, cambio: Math.abs(d[1] - d[0]) };
    }).filter((x) => Math.max(...x.dias) >= 2 && x.cambio > 0)
      .sort((x, y) => y.cambio - x.cambio || (y.dias[0] + y.dias[1]) - (x.dias[0] + x.dias[1]))
      .slice(0, SEMANA_MAX_SENT);
  }
  // El resto de las respuestas: solo lo que más cambió.
  const otros = [];
  for (const k of SEMANA_OTROS_HORAS) { const x = par((r) => horasAnotadas(r, k)); if (x) otros.push({ tipo: "horas", clave: k, ...x, cambio: Math.abs(x.v[1] - x.v[0]) }); }
  const pct = (k) => { const x = par((r) => pctConDato(r, k)); return x ? { tipo: "pct", clave: k, ...x, cambio: Math.abs(x.v[1] - x.v[0]) / 10 } : null; };
  for (const k of SEMANA_OTROS_PCT) { const x = pct(k); if (x) otros.push(x); }
  const trio = SEMANA_OTROS_TRIO.map((k) => par((r) => pctConDato(r, k)));
  if (trio.every(Boolean)) {
    const pasaron = trio.reduce((s, x) => s + Math.abs(x.v[1] - x.v[0]), 0) / 2; // puntos que pasaron de una a otra
    otros.push({ tipo: "trio", clave: "trio", v: [0, 1].map((lado) => trio.map((x) => x.v[lado])), dias: Math.min(...trio.map((x) => x.dias)), cambio: pasaron / 10 });
  }
  for (const [grupo, claves] of [["cog", Object.keys(VOCAB_LABELS_COG)], ["mat", VOCAB_MAT_CLAVES], ["fue", VOCAB_FUE]]) for (const k of claves) {
    const x = lados.map((l) => l.map((r) => (r ? (grupo === "mat" ? vocMat(r, k) : respuestaNum(r, k)) : null)));
    const kd = [0, 1, 2, 3, 4, 5, 6].filter((w) => x[0][w] !== null && x[1][w] !== null);
    if (kd.length < SEMANA_MIN_DATO) continue;
    const d = x.map((l) => kd.filter((w) => l[w] > 0).length);
    otros.push({ tipo: grupo, clave: k, d, dias: kd.length, cambio: Math.abs(d[1] - d[0]) / 2 });
  }
  // "Al menos 10 puntos" incluye los 10 justos. La cuenta con decimales
  // puede dar 9,999999999999998 para un cambio de 10 exactos (30% → 20% con
  // promedios de 7 días), y la fila se perdía.
  const cambios = otros.filter((o) => o.cambio >= 1 - SEMANA_EPS).sort((x, y) => y.cambio - x.cambio).slice(0, SEMANA_MAX_OTROS);
  // Sin ningún dato para comparar, no hay sección; con datos y sin nada
  // para mostrar, la sección dice que no hubo diferencias para destacar.
  if (!pos && !sueno && ks.length < SEMANA_MIN_DATO && !otros.length) return null;
  const cambio = (x, f) => (x && f(x.v[0]) !== f(x.v[1]) ? x : null);
  return {
    dias: cuantos,
    pos: cambio(pos, (v) => Math.round(v)),
    sueno: cambio(sueno, (v) => v.toFixed(1)),
    sent, diasSent: ks.length, otros: cambios,
  };
}

// ── Tu retrato ──
// Un resumen en palabras, sin números (los números están en el resto del
// análisis): lo habitual, cómo cambia según el día de la semana, lo que suele
// ir junto y lo que fue cambiando. Describe, no califica: nada de "sereno" ni
// "autoexigente". Cada frase sale de un cálculo que pasa una prueba; lo que no
// la pasa no se dice. Las palabras ("casi todos tus días", "la mitad de las
// veces") salen de las proporciones, con los cortes de abajo.
// El retrato aparece a los 14 días, con lo habitual: es una descripción de
// lo anotado, no una prueba. Lo demás tiene sus propios mínimos (tu semana,
// 8 semanas; lo que suele ir junto, lo que ya pasó la prueba en "qué va
// junto"; lo que fue cambiando, 120 días).
const RET_MIN_DIAS = 14;
// Cada frase de "lo habitual" necesita sus propios días con dato: al menos 14
// y al menos la mitad del historial. Con un solo día con pensamientos anotado
// de 60 se decía "lo que pensás es mayormente positivo". Antes eran al menos
// 30: a los 30 días hacían falta sentimientos en los 30, y con 26 de 30 el
// retrato no decía nada de lo que sentís.
const retMinHabitual = (n) => Math.max(RET_MIN_DIAS, n / 2);
// En "lo que fue cambiando", cada mitad necesita al menos 30 días con dato.
const RET_CAMBIO_MIN_MITAD = 30;
// Una rutina que se repite igual todas las semanas no deja ninguna variación
// dentro de un mismo día de la semana. Para medir las diferencias se usa esa
// variación con un piso de un cuarto de la de todos los días juntos; sin el
// piso, 12 horas de actividad de lunes a viernes y 2 el fin de semana, todas
// las semanas, no se veía como rutina.
const RET_PISO_SD = 0.25;
const RET_SEMANA_MIN_SEMANAS = 8;
const RET_CAMBIO_MIN_DIAS = 120;
// Lo que se compara entre días de la semana. Las de dos polos se dicen para
// los dos lados ("pensás más en el mundo" / "pensás más en vos"); las de uno,
// solo donde son más.
const RET_SEMANA_Q = ["cMundo", "cPos", "fExp", "fAtr", "fArm", "fAvr", "actividad", "sueno", "descanso"];
// Atracción, armonía y rechazo son partes de un mismo total: si cambian, se
// dice solo la que más cambió en puntos (si una sube, las otras bajan).
const RET_TRIO = ["fAtr", "fArm", "fAvr"];
// Además de medio desvío (o lo que pida cada parte), una diferencia tiene que
// importar en lo que se anota: 5 puntos en los porcentajes, media hora en las
// horas. Si no, con un historial muy parejo, 8,00 contra 8,01 horas salía
// "dormís más".
const retMinAbs = (k) => (VOCAB_HORAS.includes(k) ? 0.5 : 5);
const RET_DOS_POLOS = ["cMundo", "cPos", "fExp"];
// Cuántos días tiene un sentimiento → cómo se dice.
function retFrecuencia(frac, dias) {
  if (frac >= 0.85) return "casiTodos";
  if (frac >= 0.5) return "mayoria";
  if (frac >= 0.25) return "muchos";
  if (frac >= 0.05) return "algunos";
  if (dias >= 4) return "pocos";
  return dias > 0 ? "casiNunca" : "nunca";
}
// De los días con a, en cuántos está b → cómo se dice.
function retJuntos(prop, inversa) {
  if (inversa) return prop === 0 ? "nunca" : prop <= 0.1 ? "casiNunca" : "menos";
  return prop >= 0.8 ? "casiSiempre" : prop >= 0.6 ? "mayoria" : prop >= 0.4 ? "mitad" : "mas";
}

function calcularRetrato(registros, fechas, vocabulario, relaciones) {
  const n = registros.length;
  if (n < RET_MIN_DIAS || !fechas || fechas.length !== n) return null;
  const num = (x) => (x === null || x === undefined || x === "" || !Number.isFinite(Number(x)) ? null : Number(x));
  const dow = fechas.map((f) => new Date(f).getDay());
  const valorQ = (r, k) => (VOCAB_HORAS.includes(k) ? horasAnotadas(r, k) : pctConDato(r, k));
  const minHabitual = retMinHabitual(n);

  // Respuestas que se cuentan por días: sentimientos, pensamientos,
  // acontecimientos, fuerza e impotencia.
  // Un día sin ningún sentimiento anotado no dice que ese día no hubo
  // ninguno: puede ser que no se hayan anotado (al cargar, las dos cosas
  // quedan iguales). Los sentimientos se cuentan sobre los días que tienen
  // alguno.
  const sentDe = registros.map((r) => new Set(sentimientosDeRegistro(r.pairs).map((x) => PAIRS_NAMES[x.par][x.lado])));
  const nSent = sentDe.filter((x) => x.size > 0).length;
  const presencia = [];
  for (const [a, b] of PAIRS_NAMES) for (const nom of [a, b]) {
    presencia.push({ key: nom, tipo: "sent", vals: sentDe.map((x) => (x.size ? (x.has(nom) ? 1 : 0) : null)) });
  }
  for (const k of Object.keys(VOCAB_LABELS_COG)) presencia.push({ key: k, tipo: "cog", vals: registros.map((r) => { const v = respuestaNum(r, k); return v === null ? null : v > 0 ? 1 : 0; }) });
  for (const k of VOCAB_MAT_CLAVES) presencia.push({ key: k, tipo: "mat", vals: registros.map((r) => { const v = vocMat(r, k); return v === null ? null : v > 0 ? 1 : 0; }) });
  for (const k of VOCAB_FUE) presencia.push({ key: k, tipo: "fue", vals: registros.map((r) => { const v = respuestaNum(r, k); return v === null ? null : v > 0 ? 1 : 0; }) });
  for (const it of presencia) {
    it.conDato = it.vals.filter((v) => v !== null).length;
    it.dias = it.vals.filter((v) => v === 1).length;
  }

  // ── Lo habitual ──
  const habitual = {};
  if (nSent >= minHabitual) {
    const niveles = {};
    for (const it of presencia.filter((x) => x.tipo === "sent")) {
      const nivel = retFrecuencia(it.dias / nSent, it.dias);
      (niveles[nivel] = niveles[nivel] || []).push({ nom: it.key, d: it.dias });
    }
    for (const k of Object.keys(niveles)) niveles[k].sort((x, y) => y.d - x.d);
    habitual.sent = ["casiTodos", "mayoria", "muchos", "algunos", "pocos"]
      .filter((k) => niveles[k]).map((k) => ({ nivel: k, nombres: niveles[k].map((x) => x.nom) }));
    habitual.resto = niveles.casiNunca ? "casiNunca" : niveles.nunca ? "nunca" : null;
    // Si falta algún día con sentimientos (más de 1 de cada 20), se dice de
    // cuáles se habla: "el resto, nunca" es sobre los días anotados.
    habitual.sentParcial = nSent < 0.95 * n;
  }
  // Lo positivo de lo que pensás: la parte positiva del total, solo con los
  // días que tienen algo anotado.
  const posDias = registros.map((r) => pctConDato(r, "cPos")).filter((v) => v !== null);
  if (posDias.length >= minHabitual) {
    const pos = relMedia(posDias);
    habitual.pos = pos >= 60 ? "mayor" : pos <= 40 ? "menor" : "parejo";
  }
  habitual.cog = presencia.filter((it) => it.tipo === "cog" && it.conDato >= minHabitual && it.dias >= VOCAB_MIN_DISTINTOS)
    .sort((x, y) => y.dias - x.dias).slice(0, 3).map((it) => it.key);

  // ── Tu semana ──
  // Se buscan los dos grupos de días de la semana más distintos entre sí y
  // se prueba la diferencia. Medido con 200 historiales de 245 días: con un
  // corte limpio de lunes a viernes contra el fin de semana, no se inventa un
  // día del medio en ninguno.
  // Primero con los porcentajes y las horas. Si ahí no aparece ninguna
  // diferencia, se busca el corte con lo que se anota por días (sentimientos,
  // pensamientos, acontecimientos): alguien puede tener los mismos números
  // toda la semana y anotar Gozo solo el fin de semana. Medido con 200
  // historiales de 245 días sin rutina: "tu semana" aparece en 1 (antes de
  // buscar en lo anotado, en ninguno); Gozo en 3 de cada 4 fines de semana
  // contra 1 de cada 10 días de semana, sin otra rutina, se dice en los 200.
  // Con la v152 (lado y tamaño de lo probado): Gozo en 1 de cada 2 días del
  // fin de semana contra 1 de cada 5 de semana se dice en 123 de 200; con 3
  // de cada 10 días sin sentimientos y sin rutina, aparece algo en 3 de 200.
  let semana = null;
  const nSemanas = Math.round((new Date(fechas[n - 1]) - new Date(fechas[0])) / (7 * 864e5));
  if (nSemanas >= RET_SEMANA_MIN_SEMANAS) {
    // Cada cosa: sus valores, su promedio por día de la semana y cuánto varía
    // dentro de un mismo día de la semana (con piso: una rutina que se repite
    // igual todas las semanas no varía nada dentro de cada día).
    const describir = (vals) => {
      const porDia = [0, 1, 2, 3, 4, 5, 6].map((w) => vals.filter((v, i) => v !== null && dow[i] === w));
      if (porDia.some((d) => d.length < 4)) return null;
      const medias = porDia.map(relMedia);
      let ss = 0, gl = 0;
      porDia.forEach((d, w) => { for (const v of d) ss += (v - medias[w]) ** 2; gl += d.length - 1; });
      // Si no se mueve nunca, no hay rutina que contar.
      const sdTodos = relDesvio(vals);
      let escala = 1;
      for (const v of vals) if (v !== null && Math.abs(v) > escala) escala = Math.abs(v);
      if (!(sdTodos > 1e-6 * escala)) return null;
      return { vals, medias, sd: Math.max(Math.sqrt(ss / Math.max(1, gl)), RET_PISO_SD * sdTodos) };
    };
    const qs = RET_SEMANA_Q.map((k) => { const d = describir(registros.map((r) => valorQ(r, k))); return d && { k, ...d }; }).filter(Boolean);
    const items = presencia.filter((it) => it.dias >= VOCAB_MIN_DISTINTOS);
    const itemsDesc = items.map((it) => { const d = describir(it.vals); return d && { it, ...d }; }).filter(Boolean);
    const lunes0 = (() => { const d = new Date(fechas[0]); return Math.floor((d - (dow[0] === 0 ? 6 : dow[0] - 1) * 864e5) / 864e5); })();
    const semanaDe = (i) => Math.floor((Math.floor(new Date(fechas[i]) / 864e5) - lunes0) / 7);
    const alfa = 0.01 / (qs.length + items.length);
    const frecEn = (it, dias) => {
      const v = it.vals.filter((x, i) => x !== null && dias.includes(dow[i]));
      return v.length ? v.filter((x) => x === 1).length / v.length : null;
    };

    const probarCorte = (feats) => {
      // El corte: el que más separa los promedios de cada día de la semana.
      const z = feats.map((q) => { const m = relMedia(q.medias); return q.medias.map((x) => (x - m) / q.sd); });
      let mejor = null;
      for (let mask = 1; mask < 127; mask++) {
        if (mask & 1) continue; // cada corte una vez: el domingo queda siempre en el segundo grupo
        const A = [0, 1, 2, 3, 4, 5, 6].filter((w) => mask & (1 << w)), B = [0, 1, 2, 3, 4, 5, 6].filter((w) => !(mask & (1 << w)));
        let sep = 0;
        for (const zq of z) {
          const ca = relMedia(A.map((w) => zq[w])), cb = relMedia(B.map((w) => zq[w]));
          sep += ((A.length * B.length) / 7) * (ca - cb) ** 2;
        }
        if (!mejor || sep > mejor.sep) mejor = { A, B, sep };
      }
      let { A, B } = mejor;
      if (B.length > A.length || (B.length === A.length && B.includes(1))) [A, B] = [B, A];
      // El día que queda en el medio: puesto sobre la línea que va del
      // promedio de su grupo (sin él) al del otro, cae entre el 20% y el 80%
      // del camino. Un día que es del todo de su grupo cae cerca de 0.
      let medio = null, mejorT = 1;
      for (const [G, O] of [[A, B], [B, A]]) {
        if (G.length < 2) continue;
        for (const w of G) {
          const otros = G.filter((x) => x !== w);
          let num = 0, den = 0;
          for (const zq of z) {
            const ca = relMedia(otros.map((x) => zq[x])), cb = relMedia(O.map((x) => zq[x]));
            num += (zq[w] - ca) * (cb - ca); den += (cb - ca) ** 2;
          }
          const t = den > 0 ? num / den : 0;
          if (t >= 0.2 && t <= 0.8 && Math.abs(t - 0.5) < mejorT) { medio = w; mejorT = Math.abs(t - 0.5); }
        }
      }
      if (medio !== null) { A = A.filter((w) => w !== medio); B = B.filter((w) => w !== medio); }
      // La prueba, semana por semana (cada semana es una observación: los
      // días seguidos se parecen). Una diferencia se dice si es grande (0,8
      // desvíos o más), importa en lo que se anota y pasa la prueba con un
      // margen estricto, porque se eligió el mejor de los 63 cortes.
      const pareada = (vals) => {
        const porSem = new Map();
        vals.forEach((v, i) => {
          if (v === null || v === undefined) return;
          const g = A.includes(dow[i]) ? 0 : B.includes(dow[i]) ? 1 : -1;
          if (g < 0) return;
          const s = semanaDe(i);
          if (!porSem.has(s)) porSem.set(s, [[], []]);
          porSem.get(s)[g].push(v);
        });
        const dif = [], ma = [], mb = [];
        for (const [a, b] of porSem.values()) {
          if (!a.length || !b.length) continue;
          ma.push(relMedia(a)); mb.push(relMedia(b)); dif.push(ma[ma.length - 1] - mb[mb.length - 1]);
        }
        if (dif.length < RET_SEMANA_MIN_SEMANAS) return null;
        const m = relMedia(dif), sd = relDesvio(dif);
        // ma, mb: cada grupo en las semanas que tienen de los dos.
        return { m, ma: relMedia(ma), mb: relMedia(mb), p: sd > 0 ? relPZ(m / (sd / Math.sqrt(dif.length))) : (m !== 0 ? 0 : 1) };
      };
      const lado = { A: { q: [], items: [] }, B: { q: [], items: [] } };
      const qVistas = [];
      for (const q of qs) {
        const t = pareada(q.vals);
        if (!t) continue;
        const d = t.m / q.sd;
        if (Math.abs(d) >= 0.8 && Math.abs(t.m) >= retMinAbs(q.k) && t.p < alfa) qVistas.push({ k: q.k, d, m: t.m });
      }
      // De atracción, armonía y rechazo, solo la que más se aparta.
      const trio = qVistas.filter((x) => RET_TRIO.includes(x.k)).sort((a, b) => Math.abs(b.m) - Math.abs(a.m));
      for (const x of qVistas.filter((x) => !RET_TRIO.includes(x.k) || x === trio[0])) {
        const masA = x.d > 0;
        if (RET_DOS_POLOS.includes(x.k)) { lado.A.q.push({ k: x.k, mas: masA }); lado.B.q.push({ k: x.k, mas: !masA }); }
        else lado[masA ? "A" : "B"].q.push({ k: x.k, mas: true });
      }
      // Lo que se anota por días: el lado y el tamaño salen de lo que se
      // prueba (las semanas que tienen días de los dos grupos), y además
      // todos los días juntos tienen que ir para el mismo lado. Si no, con
      // los días sin dato repartidos distinto, podía decir "de lunes a
      // viernes anotás más seguido Gozo" cuando en las semanas comparables
      // era al revés.
      for (const it of items) {
        const fa = frecEn(it, A), fb = frecEn(it, B);
        if (fa === null || fb === null) continue;
        const t = pareada(it.vals);
        if (!t || t.p >= alfa) continue;
        if (Math.abs(t.ma - t.mb) < 0.3 || Math.max(t.ma, t.mb) < 2 * Math.min(t.ma, t.mb)) continue;
        if (Math.sign(fa - fb) !== Math.sign(t.ma - t.mb)) continue;
        lado[t.ma > t.mb ? "A" : "B"].items.push({ key: it.key, tipo: it.tipo, dif: Math.abs(t.ma - t.mb) });
      }
      for (const L of [lado.A, lado.B]) L.items.sort((x, y) => y.dif - x.dif).splice(4);
      return { A, B, medio, lado };
    };

    let corte = qs.length ? probarCorte(qs) : null;
    if (!corte || !(corte.lado.A.q.length || corte.lado.B.q.length)) {
      const otro = itemsDesc.length ? probarCorte(itemsDesc) : null;
      const hay = (c) => !!c && (c.lado.A.q.length || c.lado.B.q.length || c.lado.A.items.length || c.lado.B.items.length);
      corte = hay(otro) ? otro : null;
    }
    if (corte) {
      const { A, B, medio, lado } = corte;
      // "Lo positivo casi no cambia en toda la semana" se dice mirando los
      // siete días, cada uno contra los otros seis (el día del medio
      // también: antes quedaba afuera, y un viernes 60 puntos más bajo no
      // impedía la frase). Que no haya una diferencia clara no alcanza: la
      // diferencia vista tiene que ser chica (menos de 0,4 desvíos, la mitad
      // de lo que cuenta como grande) y los datos tienen que descartar una
      // grande (0,8) en cada día. Medido con 200 historiales de 245 días:
      // cuando de verdad no cambia, se dice en 188; con el fin de semana 0,6
      // desvíos más bajo, se dice (mal) en 16.
      const qPos = qs.find((q) => q.k === "cPos");
      const posIgual = !!qPos && !lado.A.q.some((x) => x.k === "cPos") && [0, 1, 2, 3, 4, 5, 6].every((w) => {
        const a = qPos.vals.filter((v, i) => v !== null && dow[i] === w), b = qPos.vals.filter((v, i) => v !== null && dow[i] !== w);
        const d = Math.abs(relMedia(a) - relMedia(b)) / qPos.sd;
        return d < 0.4 && d + 1.96 * Math.sqrt(1 / a.length + 1 / b.length) < 0.8;
      });
      // En el día del medio, lo que tiene más que cualquier otro día. Con
      // ese día anotado al menos 8 veces, y más seguido que los demás días
      // juntos con la misma prueba estricta que el resto de la semana. Con un
      // solo viernes con sentimientos anotados, un Gozo ese día bastaba para
      // "es el día con más Gozo".
      let medioMas = null;
      if (medio !== null) {
        for (const it of items) {
          const enDia = (w) => it.vals.filter((v, i) => v !== null && dow[i] === w);
          const dm = enDia(medio);
          if (dm.length < RET_SEMANA_MIN_SEMANAS) continue;
          const f = [0, 1, 2, 3, 4, 5, 6].map((w) => frecEn(it, [w]));
          const otros = Math.max(...f.filter((x, w) => w !== medio && x !== null));
          if (!(f[medio] >= 0.5 && f[medio] >= 1.15 * otros)) continue;
          const resto = it.vals.filter((v, i) => v !== null && dow[i] !== medio);
          const p1 = relMedia(dm), p0 = relMedia(resto), pp = (p1 * dm.length + p0 * resto.length) / (dm.length + resto.length);
          const se = Math.sqrt(pp * (1 - pp) * (1 / dm.length + 1 / resto.length));
          if (!(se > 0) || relPZ((p1 - p0) / se) >= alfa) continue;
          if (!medioMas || f[medio] > medioMas.f) medioMas = { key: it.key, tipo: it.tipo, f: f[medio] };
        }
      }
      semana = { A, B, medio, medioMas: medioMas && { key: medioMas.key, tipo: medioMas.tipo }, lados: lado, posIgual };
    }
  }

  // ── Lo que suele ir junto ──
  // Sale de "qué va junto" (lo que ya pasó la prueba allá) y de las
  // reacciones ante pérdidas y ganancias.
  const grupos = new Map();
  for (const c of ((vocabulario && vocabulario.cruces) || []).filter((c) => c.tipo === "par" || c.tipo === "parInv")) {
    const k = `${c.tipoA}:${c.a}`;
    if (!grupos.has(k)) grupos.set(k, { a: c.a, tipoA: c.tipoA, partes: [] });
    const g = grupos.get(k);
    if (g.partes.length < 2) g.partes.push({ b: c.b, tipoB: c.tipoB, como: retJuntos(c.diasA ? c.juntos / c.diasA : 0, c.tipo === "parInv") });
  }
  const reacciones = [];
  const tri = (relaciones && relaciones.triangulo && relaciones.triangulo.efectos) || [];
  for (const g of ["perdida", "ganancia"]) {
    const f = tri.filter((x) => x.tipo === "triangulo" && x.grupo === g && x.estado === "confirmado" && REL_NOM.indexOf(x.v) >= 0 &&
      relFin(x.efecto) && Math.abs(x.efecto) >= REL_VER_D).sort((a, b) => Math.abs(b.efecto) - Math.abs(a.efecto));
    if (f.length) reacciones.push({ g, polos: f.map((x) => ({ v: REL_NOM.indexOf(x.v), mas: x.efecto > 0 })) });
  }
  const junto = grupos.size || reacciones.length ? { grupos: [...grupos.values()].slice(0, 4), reacciones } : null;

  // ── Lo que fue cambiando ──
  // Primera mitad contra segunda, cada respuesta con una prueba que:
  //  - compara dentro de cada día de la semana (si una mitad tiene más fines
  //    de semana anotados que la otra, lo que es del fin de semana parecía
  //    haber cambiado);
  //  - cuenta que los días seguidos se parecen (una racha no es un cambio);
  //  - corrige por muchas pruebas.
  // "Lo que más anotás es lo mismo" dice solo eso: que las respuestas más
  // frecuentes son las mismas en las dos mitades, y además que ninguna de
  // ellas cambió de frecuencia. Antes decía "lo habitual es lo mismo" con
  // cinco respuestas que habían pasado de 90% a 20% de los días.
  // Además de las respuestas que se cuentan por días, los porcentajes y las
  // horas: si lo positivo de lo que pensás pasa de 90% a 10%, se dice. Con
  // la misma prueba (dentro de cada día de la semana, contando las rachas) y
  // en la misma corrección por muchas pruebas; y la diferencia tiene que ser
  // de medio desvío o más.
  let cambio = null;
  if (n >= RET_CAMBIO_MIN_DIAS) {
    const mid = Math.floor(n / 2);
    const top = (a, b) => presencia.map((it) => ({ k: `${it.tipo}:${it.key}`, d: it.vals.slice(a, b).filter((v) => v === 1).length }))
      .filter((x) => x.d > 0).sort((x, y) => y.d - x.d).slice(0, 5).map((x) => x.k);
    const t1 = top(0, mid), t2 = top(mid, n);
    const pruebas = [];
    for (const it of presencia) {
      if (it.dias < VOCAB_MIN_DISTINTOS) continue;
      const nA = Array(7).fill(0), xA = Array(7).fill(0), nB = Array(7).fill(0), xB = Array(7).fill(0);
      it.vals.forEach((v, i) => {
        if (v === null) return;
        if (i < mid) { nA[dow[i]]++; xA[dow[i]] += v; } else { nB[dow[i]]++; xB[dow[i]] += v; }
      });
      // Solo los días de la semana que están en las dos mitades.
      let suma = 0, peso = 0, vari = 0, a = 0, b = 0, na = 0, nb = 0;
      for (let w = 0; w < 7; w++) {
        if (!nA[w] || !nB[w]) continue;
        const om = (nA[w] * nB[w]) / (nA[w] + nB[w]), pw = (xA[w] + xB[w]) / (nA[w] + nB[w]);
        suma += om * (xB[w] / nB[w] - xA[w] / nA[w]); peso += om; vari += om * pw * (1 - pw);
        a += xA[w]; b += xB[w]; na += nA[w]; nb += nB[w];
      }
      if (na < RET_CAMBIO_MIN_MITAD || nb < RET_CAMBIO_MIN_MITAD || !(peso > 0)) continue;
      let f = 1;
      for (const parte of [it.vals.slice(0, mid).filter((v) => v !== null), it.vals.slice(mid).filter((v) => v !== null)]) {
        const m = relMedia(parte);
        let v0 = 0;
        for (const x of parte) v0 += (x - m) ** 2;
        if (!(v0 > 0)) continue;
        let sAc = 0;
        for (let k = 1; k <= 30; k++) {
          let c = 0;
          for (let i = k; i < parte.length; i++) c += (parte[i] - m) * (parte[i - k] - m);
          if (!(c / v0 > 0)) break;
          sAc += c / v0;
        }
        f = Math.max(f, 1 + 2 * sAc);
      }
      const se = Math.sqrt(vari * f) / peso;
      if (!(se > 0)) continue;
      pruebas.push({ key: it.key, tipo: it.tipo, a, b, sube: suma > 0, p: relPZ(suma / peso / se) });
    }
    for (const k of RET_SEMANA_Q) {
      const vals = registros.map((r) => valorQ(r, k));
      const A = [...Array(7)].map(() => []), B = [...Array(7)].map(() => []);
      vals.forEach((v, i) => { if (v !== null) (i < mid ? A : B)[dow[i]].push(v); });
      let suma = 0, peso = 0, vari = 0, na = 0, nb = 0;
      const medias = [A.map(relMedia), B.map(relMedia)];
      for (let w = 0; w < 7; w++) {
        if (A[w].length < 2 || B[w].length < 2) continue;
        const om = (A[w].length * B[w].length) / (A[w].length + B[w].length);
        let ss = 0;
        for (const x of A[w]) ss += (x - medias[0][w]) ** 2;
        for (const x of B[w]) ss += (x - medias[1][w]) ** 2;
        suma += om * (medias[1][w] - medias[0][w]); peso += om; vari += om * ss / (A[w].length + B[w].length - 2);
        na += A[w].length; nb += B[w].length;
      }
      if (na < RET_CAMBIO_MIN_MITAD || nb < RET_CAMBIO_MIN_MITAD || !(peso > 0)) continue;
      // Piso del desvío como en "tu semana": una serie que repite siempre lo
      // mismo dentro de cada mitad no deja variación, pero puede cambiar.
      const sdTodos = relDesvio(vals);
      let escala = 1;
      for (const v of vals) if (v !== null && Math.abs(v) > escala) escala = Math.abs(v);
      if (!(sdTodos > 1e-6 * escala)) continue;
      const sd = Math.max(Math.sqrt(vari / peso), RET_PISO_SD * sdTodos);
      // Las rachas, con lo que queda sin el día de la semana ni la mitad.
      const resto = vals.map((v, i) => (v === null ? null : v - medias[i < mid ? 0 : 1][dow[i]]));
      let f = 1;
      for (const parte of [resto.slice(0, mid).filter((v) => relFin(v)), resto.slice(mid).filter((v) => relFin(v))]) {
        let v0 = 0;
        for (const x of parte) v0 += x * x;
        if (!(v0 > 0)) continue;
        let sAc = 0;
        for (let L = 1; L <= 30; L++) {
          let c = 0;
          for (let i = L; i < parte.length; i++) c += parte[i] * parte[i - L];
          if (!(c / v0 > 0)) break;
          sAc += c / v0;
        }
        f = Math.max(f, 1 + 2 * sAc);
      }
      const dif = suma / peso, se = sd * Math.sqrt(f / peso);
      pruebas.push({ cant: true, key: k, sube: dif > 0, puntos: Math.abs(dif), grande: Math.abs(dif) / sd >= 0.5 && Math.abs(dif) >= retMinAbs(k), p: relPZ(dif / se) });
    }
    // Dos familias, cada una con su corrección: lo que anotás (qué aparece) y
    // cuánto (porcentajes y horas), que son preguntas distintas. Medido con
    // 200 historiales de 245 días sin ningún cambio: con dos familias alguno
    // aparece en 13 (5 en lo que anotás, 8 en cantidades); con una, en 6.
    // Pensamientos positivos 0,7 desvíos más bajos en la segunda mitad se
    // dicen en 110 de 200 con dos familias y en 88 con una. Cada familia
    // cumple lo que promete su corrección (5 de cada 100).
    const bh = (L) => {
      L.sort((x, y) => x.p - y.p);
      let kMax = -1;
      L.forEach((t, i) => { if (t.p <= (0.05 * (i + 1)) / L.length) kMax = i; });
      return L.slice(0, kMax + 1);
    };
    const pasanTodas = [...bh(pruebas.filter((t) => !t.cant)), ...bh(pruebas.filter((t) => t.cant))];
    const cantVistas = pasanTodas.filter((t) => t.cant && t.grande);
    const trio = cantVistas.filter((t) => RET_TRIO.includes(t.key)).sort((a, b) => b.puntos - a.puntos);
    const cant = cantVistas.filter((t) => !RET_TRIO.includes(t.key) || t === trio[0]).map((t) => ({ k: t.key, mas: t.sube }));
    const pasan = pasanTodas.filter((t) => !t.cant);
    const cambiaron = new Set(pasan.map((t) => `${t.tipo}:${t.key}`));
    const igual = t1.length >= 4 && t1.filter((k) => t2.includes(k)).length >= 4 &&
      ![...t1, ...t2].some((k) => cambiaron.has(k));
    const de = (f) => pasan.filter(f).map((t) => ({ key: t.key, tipo: t.tipo }));
    const c = {
      igual,
      empieza: de((t) => t.a === 0),
      deja: de((t) => t.b === 0),
      mas: de((t) => t.a > 0 && t.b > 0 && t.sube),
      menos: de((t) => t.a > 0 && t.b > 0 && !t.sube),
      cant,
    };
    // Solo hay párrafo si algo cambió. "Lo que más anotás sigue siendo lo
    // mismo" es un cierre, no un cambio: sola, bajo el título "lo que fue
    // cambiando", decía que no cambió nada.
    if (pasan.length || cant.length) cambio = c;
  }

  const hayHabitual = (habitual.sent && habitual.sent.length) || habitual.pos || habitual.cog.length;
  if (!hayHabitual && !semana && !junto && !cambio) return null;
  return { habitual: hayHabitual ? habitual : null, semana, junto, cambio };
}

function calcularVocabulario(registros, fechas = null, dichas = null) {
  const n = registros.length;
  if (n < VOCAB_MIN_INVENTARIO) return null;
  const completo = n >= VOCAB_MIN_DIAS;

  // ── Inventario de sentimientos (desde pairs) ──
  const sent = {};
  for (const r of registros) {
    for (const p of (r.pairs || [])) {
      if (!p.nombre || p.nombre.length < 2) continue;
      if (p.a > 0) {
        (sent[p.nombre[0]] = sent[p.nombre[0]] || { dias: 0, total: 0 });
        sent[p.nombre[0]].dias++; sent[p.nombre[0]].total += p.a;
      }
      if (p.b > 0) {
        (sent[p.nombre[1]] = sent[p.nombre[1]] || { dias: 0, total: 0 });
        sent[p.nombre[1]].dias++; sent[p.nombre[1]].total += p.b;
      }
    }
  }
  // El porcentaje va sobre el TOTAL DE SENTIMIENTOS registrados, no sobre los
  // dias: asi suman 100 y se leen como partes de un todo. Antes era "% de dias
  // en que aparecio" y pasaba de 100 porque un mismo dia podes sentir varios.
  const totalApariciones = Object.values(sent).reduce((a, s) => a + s.dias, 0) || 1;
  const inventario = Object.entries(sent)
    .map(([nombre, s]) => ({
      nombre, dias: s.dias,
      pct: Math.round((s.dias / totalApariciones) * 100),
      pctTxt: pctTxt(s.dias, totalApariciones),
      intMedia: s.total / s.dias,
    }))
    .sort((a, b) => b.dias - a.dias);
  // Diversidad emocional: cuántos sentimientos por día, en los días con
  // alguno. Antes contaba como cero los días sin sentimientos anotados: con
  // Paz sola en 7 de 14 días daba 0,5 en vez de 1.
  const divPorDia = registros.map((r) => {
    let c = 0;
    for (const p of (r.pairs || [])) { if (p.a > 0) c++; if (p.b > 0) c++; }
    return c;
  }).filter((c) => c > 0);
  const diversidad = divPorDia.length ? mean(divPorDia) : 0;

  // ── Qué va junto el mismo día: aparte, no depende de los sentimientos ──
  const rel = calcularRelacionesItems(registros, fechas, dichas);
  if (inventario.length === 0 && !(rel && rel.cruces.length)) return null;

  // ── Rarezas: sentimientos que aparecieron 1-3 veces ──
  const rarezas = completo ? inventario.filter((s) => s.dias <= 3) : [];

  // ── Espejos: asimetrías de registro (solo si son marcadas) ──
  const espejos = [];
  // Cada par se cuenta en los días que tienen las dos respuestas: un día al
  // que le falta una no dice nada del par. Antes cada respuesta se contaba
  // en todos los días: con 21 días de errores y la columna de aciertos
  // ausente salía "errores en 21 días y aciertos en 0", y con aciertos en
  // solo 6 de esos días, "21 y 6" cuando en esos 6 días eran 6 y 6. Hacen
  // falta tantos días con las dos respuestas como días pide la sección.
  // El corte en exactamente 2× era un acantilado: al pasar de 2.0 a 1.9 la
  // frase desaparecía de golpe. Ahora entra desde 1.5× y el texto gradúa
  // cuánto pesa la asimetría, así cambia de tono en vez de esfumarse.
  const parEspejo = (id, cA, cB) => {
    const pares = registros.map((r) => [respuestaNum(r, cA), respuestaNum(r, cB)]).filter(([x, y]) => x !== null && y !== null);
    if (pares.length < VOCAB_MIN_DIAS) return;
    const a = pares.filter(([x]) => x > 0).length, b = pares.filter(([, y]) => y > 0).length;
    const menor = Math.max(1, Math.min(a, b));
    const ratio = Math.max(a, b) / menor;
    if (a + b >= 8 && ratio >= 1.5) {
      espejos.push({ id, a, b, dias: pares.length, grado: ratio >= 2.5 ? "mucho" : ratio >= 1.9 ? "bastante" : "algo" });
    }
  };
  if (completo) {
    parEspejo("erroresAciertos", "cErrores", "cAciertos");
    parEspejo("mejora", "cIdeasMejoraMundo", "cIdeasMejoraSelf");
    parEspejo("critica", "cCriticaMundo", "cDestacaBueno");
  }

  return {
    n,
    completo,
    inventario: inventario.slice(0, 12),
    diversidad,
    cruces: rel ? rel.cruces : [],
    crucesPruebas: rel ? rel.pruebas : 0,
    crucesDescartados: rel ? rel.descartados : 0,
    rarezas,
    espejos,
  };
}

// Generalizado a 4 tipos de día objetivo, cada uno con textos propios según
// el patrón detectado (actividad previa alta / baja / sin patrón).
// Incluye el sueño de las noches previas como precursor si está registrado.
// Una diferencia de sueño de menos de una hora no se destaca.
const PREC_SUENO_MIN = 1;
const PRECURSOR_OBJETIVOS = [
  // serie: índice en scores, o "tension" para la serie derivada de tensión.
  // signo: el día tiene que tener ese signo para contar. Una ganancia es un
  // día con ganancia neta, no uno de los días "menos malos" de alguien que
  // solo anotó pérdidas: sin esto, un historial sin ninguna ganancia tenía
  // 45 "días de ganancia" y hasta un precursor de ellos. Lo mismo vale para
  // las emociones positivas y negativas. Pensamientos "bajos" y "altos" son
  // relativos a lo propio y no llevan signo.
  { id: "tension", serie: "tension", dir: 1, titulo: "días en tensión (fuerza contra deseo)" },
  { id: "c2bajo", serie: 1, dir: -1, titulo: "días de pensamientos bajos" },
  { id: "c2alto", serie: 1, dir: 1, titulo: "días de pensamientos altos" },
  { id: "f2bajo", serie: 3, dir: -1, signo: -1, titulo: "días de emociones negativas" },
  { id: "f2alto", serie: 3, dir: 1, signo: 1, titulo: "días de emociones positivas" },
  { id: "m2pos", serie: 5, dir: 1, signo: 1, titulo: "días de ganancia" },
  { id: "m2neg", serie: 5, dir: -1, signo: -1, titulo: "días de pérdida" },
];

// Qué pasó antes de tus días más marcados, con el método de las relaciones:
//  - se miran cinco ventanas: el día anterior, los 2 y los 3 anteriores, y
//    el segundo y el tercer día antes solos; de cada variable queda la que
//    muestra más. Una sola ventana fija pierde
//    señales: una de 3 días diluye lo que pasa solo el día antes (a -0,74
//    desvíos el día anterior le corresponden -0,43 en dos días), y una de 1
//    no ve lo que se arma en varios. Elegir la mejor tiene un costo, y se
//    cobra: el valor p se ajusta por la cantidad efectiva de ventanas
//    distintas (se parecen entre sí, así que valen por menos de cinco). Lo que pasa con más días de diferencia lo busca el detector de
//    relaciones con rezago;
//  - los días previos se comparan con días normales del mismo día de la
//    semana: el promedio de cada día de la semana se saca SIN la semana
//    anterior a cada episodio ni el episodio mismo. Comparar contra el
//    promedio de todo metía en "lo habitual" lo mismo que se estaba
//    buscando, y una señal fuerte de 4 a 7 días antes aparecía, invertida,
//    en los días inmediatos. Tampoco cuentan como normales los días previos
//    a los episodios del tipo opuesto. Como "lo normal" sale de menos días,
//    su propia imprecisión entra en la cuenta;
//  - los días marcados que quedan a una ventana o menos de distancia son un
//    mismo episodio y se cuentan una vez, desde el primero: así la ventana
//    previa de un episodio nunca contiene otro día marcado del mismo tipo.
//    Cada ventana arma sus episodios: con la del día anterior se separan más
//    (con tus datos, 20 episodios de emociones negativas contra 13 con la de
//    tres días);
//  - todas las pruebas juntas pasan por la corrección por muchas pruebas de
//    las relaciones, con PREC_Q, y lo que se muestra tiene que aparecer igual
//    en las dos mitades del historial y tener un tamaño que importe.
// No se mira la variable del propio día marcado ni las que comparten
// preguntas con ella: que antes de un día de pensamientos bajos ya vinieras
// pensando bajo es la memoria de la serie, no un aviso.
// Además, el segundo y el tercer día antes solos: un aviso que aparece solo
// dos días antes, con el día anterior normal, se diluía en los promedios que
// empiezan el día anterior y a los 2 años se veía en 3 de cada 100
// historiales; mirándolo solo, en 50.
// La ventana del segundo y el tercer día juntos se midió y no agrega: un
// aviso sostenido esos dos días ya se ve con estas cinco en 68 de cada 100
// historiales de 2 años, y con ella en 70; los falsos no cambian.
const PREC_TRAMOS = [[1, 1], [1, 2], [1, 3], [2, 2], [3, 3]];
const PREC_HASTA = Math.max(...PREC_TRAMOS.map((t) => t[1]));
// Una diferencia de menos de 3 puntos (en una escala de -100 a 100) no se
// destaca aunque pase la prueba: en una variable que casi no se mueve, una
// diferencia mínima puede dar muchos desvíos.
const PREC_VER_ABS = 3;
const PREC_ZONA = Math.max(7, PREC_HASTA); // días antes de un episodio que no cuentan como "normales"
const PREC_MIN_EPISODIOS = 6;
// Corrección por muchas pruebas de los precursores: 0,075 en vez del 0,05 de
// las relaciones. Con las cinco ventanas, en historiales sin nada (300 por
// largo, 6 meses, 1 y 2 años), alguno muestra un precursor falso: con 0,05 en
// 1, 13 y 11; con 0,075 en 2, 15 y 17; con 0,10 en 4, 22 y 23 (hasta 8 de
// cada 100). Con 0,075 un aviso de 1 desvío el día anterior se ve en 18 de
// cada 100 al año y en 65 a los 2 años.
// Con 1.000 historiales sin nada por largo, a 0,075: 17, 38 y 70 muestran
// algún precursor falso (1,7%, 3,8% y 7,0%). Es la parte de historiales con
// algo falso, no la parte de hallazgos falsos; en un historial sin nada, el
// tope de esa parte es el mismo 7,5%.
const PREC_Q = 0.075;
const PREC_VER_EFECTO = 0.4; // en desvíos de la variable, ya sin la semana
// El tipo de día opuesto a cada uno.
const PREC_ESPEJOS = { c2bajo: "c2alto", c2alto: "c2bajo", f2bajo: "f2alto", f2alto: "f2bajo", m2neg: "m2pos", m2pos: "m2neg" };
const PREC_EXCLUYE = {
  tension: [2, 3], c2bajo: [1, 0], c2alto: [1, 0], f2bajo: [3], f2alto: [3], m2pos: [5, 0], m2neg: [5, 0],
};

// Lo que se compara entre episodios no son días sueltos sino promedios de
// una ventana de w días, y dos de esos promedios se parecen más que dos días
// sueltos a la misma distancia (con memoria 0,5, a 3 días: 0,28 contra
// 0,125). Devuelve ese parecido para cada distancia D entre ventanas, a
// partir de la autocorrelación día a día ac[k].
function precParecidoVentanas(ac, w) {
  const g = (d) => { const k = Math.abs(d); return k < ac.length ? ac[k] : 0; };
  let base = 0;
  for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) base += g(i - j);
  return (D) => {
    if (D === 0) return 1;
    let num = 0;
    for (let i = 0; i < w; i++) for (let j = 0; j < w; j++) num += g(D + i - j);
    return base > 0 ? Math.max(0, num / base) : 0;
  };
}

// Los días más marcados de cada tipo y sus episodios. Una sola definición:
// la usan los precursores numéricos y las palabras del diario, para que los
// dos hablen de los mismos días.
function precEpisodios(scores, n, fechas = null, hasta = PREC_HASTA) {
  const diasP = fechas && fechas.length === n ? diasDesdeInicio(fechas, n) : scores[0].map((_, i) => i);
  const K = Math.max(5, Math.round(n * 0.08));
  const serieTension = calcularSerieTension(scores, n);
  const lista = [], omitidos = [];
  for (const obj of PRECURSOR_OBJETIVOS) {
    const serie = obj.serie === "tension" ? serieTension.magnitud : scores[obj.serie];
    const media = mean(serie);
    // Los K días más marcados, tal como los anotaste: son "tus días más
    // marcados". La semana se descuenta en lo que pasó antes, no acá.
    let extremos = serie.map((v, i) => ({ v, i }))
      .sort((a, b) => (obj.dir < 0 ? a.v - b.v : b.v - a.v))
      .slice(0, K);
    if (obj.serie === "tension") extremos = extremos.filter((e) => e.v >= TENSION_LEVE);
    if (obj.signo) extremos = extremos.filter((e) => (obj.signo > 0 ? e.v > 0 : e.v < 0));
    const sdSerie = Math.sqrt(mean(serie.map((x) => (x - media) ** 2))) || 1;
    if (extremos.length < 4 ||
        Math.abs(mean(extremos.map((e) => e.v)) - media) < Math.max(4, sdSerie * 0.5)) {
      omitidos.push(obj.id); continue;
    }
    // Episodios: dos días marcados a una ventana o menos de distancia cuentan
    // una vez. Así la ventana previa de un episodio no contiene otro día
    // marcado (antes, a 3 días justos, la ventana del segundo incluía al
    // primero, y lo que pasaba ESE día se contaba como aviso del siguiente).
    const dias = [...new Set(extremos.map((e) => diasP[e.i]))].sort((a, b) => a - b);
    const episodios = [];
    for (const d of dias) {
      if (episodios.length && d - episodios[episodios.length - 1].ultimo <= hasta) episodios[episodios.length - 1].ultimo = d;
      else episodios.push({ dia: d, ultimo: d });
    }
    lista.push({ id: obj.id, extremos, episodios });
  }
  return { diasP, lista, omitidos };
}

// Cuántas ventanas distintas valen las que se probaron. Las tres empiezan el
// día anterior y se pisan (la de 3 días contiene a la de 1), así que sus
// resultados se parecen: elegir la mejor de tres cuesta menos que tres
// pruebas sueltas. La correlación entre los promedios de dos ventanas sale
// de la memoria de la variable (ac[k]), y la cantidad efectiva, de los
// autovalores de esa matriz (Li y Ji, 2005).
function precVentanasEfectivas(ac, tramos) {
  const M = tramos.length;
  if (M <= 1) return 1;
  const g = (d) => { const k = Math.abs(d); return k < ac.length ? ac[k] : 0; };
  const suma = (A, B) => {
    let s = 0;
    for (let i = A[0]; i <= A[1]; i++) for (let j = B[0]; j <= B[1]; j++) s += g(i - j);
    return s;
  };
  const C = tramos.map((A) => tramos.map((B) => suma(A, B) / Math.sqrt(suma(A, A) * suma(B, B))));
  // Autovalores de una matriz simétrica chica (Jacobi).
  const a = C.map((f) => f.slice());
  for (let it = 0; it < 60; it++) {
    let p = 0, q = 1, max = 0;
    for (let i = 0; i < M; i++) for (let j = i + 1; j < M; j++) if (Math.abs(a[i][j]) > max) { max = Math.abs(a[i][j]); p = i; q = j; }
    if (max < 1e-12) break;
    const th = 0.5 * Math.atan2(2 * a[p][q], a[q][q] - a[p][p]);
    const c = Math.cos(th), sn = Math.sin(th);
    for (let k = 0; k < M; k++) {
      const akp = a[k][p], akq = a[k][q];
      a[k][p] = c * akp - sn * akq; a[k][q] = sn * akp + c * akq;
    }
    for (let k = 0; k < M; k++) {
      const apk = a[p][k], aqk = a[q][k];
      a[p][k] = c * apk - sn * aqk; a[q][k] = sn * apk + c * aqk;
    }
  }
  let mEf = 0;
  for (let i = 0; i < M; i++) {
    const l = Math.round(Math.abs(a[i][i]) * 1e9) / 1e9; // 2,9999999 es 3
    mEf += (l >= 1 ? 1 : 0) + (l - Math.floor(l));
  }
  return Math.min(M, Math.max(1, mEf));
}

// Promedio de la ventana [a, b] días antes del día `dia`. Solo con la ventana
// completa: si falta uno de esos días no se sabe si lo que se ve es de 1, 2 o
// 3 días, y una ventana "de 2 días" con un solo día anotado se describía
// igual como de 2.
function precMediaVentana(serie, dia, a, b) {
  let s = 0;
  for (let k = a; k <= b; k++) {
    const t = dia - k;
    if (t < 0 || !(serie[t] !== null && serie[t] !== undefined && Number.isFinite(serie[t]))) return null;
    s += serie[t];
  }
  return s / (b - a + 1);
}

// De las ventanas probadas, cuál queda. Se elige entre las que podrían
// mostrarse: con un tamaño que importa (al menos PREC_VER_EFECTO desvíos y la
// diferencia mínima en las unidades de la variable) y que aparecen en las dos
// mitades del historial; de ellas, la de menor p. Antes se elegía primero la
// de menor p y después se miraba lo demás: si esa no alcanzaba, la variable
// se descartaba aunque otra ventana sí sirviera. Si ninguna sirve, queda la
// de menor p (no se va a mostrar, pero cuenta en la corrección). El costo de
// haber mirado varias se cobra igual, por todas.
function precElegirVentana(porVentana, esSueno) {
  const minAbs = esSueno ? PREC_SUENO_MIN : PREC_VER_ABS;
  const sirven = porVentana.filter((x) => Math.abs(x.efecto) >= PREC_VER_EFECTO && Math.abs(x.diff) >= minAbs &&
    relReplica(x.efecto, x.mitades || [null, null], x.p));
  const relevantes = sirven.length ? sirven
    : porVentana.filter((x) => Math.abs(x.efecto) >= PREC_VER_EFECTO && Math.abs(x.diff) >= minAbs);
  const entre = relevantes.length ? relevantes : porVentana;
  return entre.reduce((x, y) => (y.p < x.p ? y : x));
}

function calcularPrecursores(scores, n, registros, fechas = null) {
  if (n < 30) return null;
  // Episodios de cada ventana (la más ancha es la de referencia: de ahí
  // salen "lo normal" y la lista de tipos de día).
  const porHasta = {};
  for (const [, b] of PREC_TRAMOS) if (!porHasta[b]) porHasta[b] = precEpisodios(scores, n, fechas, b);
  const { diasP, lista, omitidos } = porHasta[PREC_HASTA];
  const N = diasP[n - 1] + 1;
  const d0 = fechas && fechas.length === n ? new Date(fechas[0]) : null;
  const dow = Array.from({ length: N }, (_, t) => {
    if (!d0) return t % 7;
    const d = new Date(d0); d.setDate(d.getDate() + t); return d.getDay();
  });
  const fin = (x) => x !== null && x !== undefined && Number.isFinite(x);
  const alCal = (serie) => {
    const c = Array(N).fill(null);
    serie.forEach((x, i) => { if (fin(x)) c[diasP[i]] = x; });
    return c;
  };
  // Cada valor menos el promedio de su día de la semana en los días normales
  // (los que no están en "fuera").
  const contraNormales = (c, fuera) => {
    const su = Array(7).fill(0), cu = Array(7).fill(0);
    c.forEach((x, t) => { if (fin(x) && !fuera[t]) { su[dow[t]] += x; cu[dow[t]]++; } });
    return c.map((x, t) => (fin(x) && cu[dow[t]] >= 2 ? x - su[dow[t]] / cu[dow[t]] : null));
  };
  const desvioCrudo = (a) => {
    const v = a.filter(fin);
    if (v.length < 2) return 0;
    const m = v.reduce((x, y) => x + y, 0) / v.length;
    return Math.sqrt(v.reduce((x, y) => x + (y - m) ** 2, 0) / v.length);
  };
  const desvio = (a) => desvioCrudo(a) || 1;

  // Predictores: las seis variables y el sueño (si hay cobertura).
  const crudas = [0, 1, 2, 3, 4, 5].map((v) => ({ v, cal: alCal(scores[v]) }));
  const suenoVals = registros ? registros.map((r) => horasValidas(r && r.sueno)) : [];
  if (suenoVals.filter((x) => x !== null).length >= n * 0.6) crudas.push({ v: "sueno", cal: alCal(suenoVals) });

  // Cuánto se parecen entre sí dos episodios cercanos. Con mucha memoria,
  // diez episodios seguidos valen como pocos; sin esto, en historiales sin
  // nada, una variable muy lenta daba "precursores" en 14 de cada 100.
  // Primero la autocorrelación día a día de la variable en los días
  // normales (sin los previos a los episodios, para no contar como memoria
  // lo mismo que se prueba), sumada solo mientras es claramente positiva.
  const ACF_MAX = 40;
  const acfNormales = (serie) => {
    const ac = [1];
    let sigue = true;
    for (let k = 1; k <= ACF_MAX; k++) {
      if (sigue) {
        const { r, n: nk } = relCorrSerie(serie, serie, k);
        if (!(nk > 10 && relFin(r) && r > 2 / Math.sqrt(nk))) sigue = false;
        else { ac.push(r); continue; }
      }
      ac.push(0);
    }
    return ac;
  };
  const mid = Math.floor(N / 2);
  const fam = relFamilia(PREC_Q);
  const candidatos = [];

  for (const { id, extremos, episodios } of lista) {
    // Días que no son "normales" para este tipo de episodio: la semana
    // anterior a cada uno y el episodio mismo, y también los días previos a
    // los episodios del tipo opuesto. Un día normal es el que no viene antes
    // de un día marcado, ni para un lado ni para el otro: si no, lo que
    // anuncia los días bajos queda dentro de "lo normal" de los altos y
    // aparece ahí invertido.
    const fuera = Array(N).fill(false);
    for (const ep of episodios) {
      for (let t = Math.max(0, ep.dia - PREC_ZONA); t <= Math.min(N - 1, ep.ultimo); t++) fuera[t] = true;
    }
    const opuesto = lista.find((o) => o.id === PREC_ESPEJOS[id]);
    for (const ep of (opuesto ? opuesto.episodios : [])) {
      for (let t = Math.max(0, ep.dia - PREC_HASTA); t <= Math.min(N - 1, ep.ultimo); t++) fuera[t] = true;
    }
    const excluye = PREC_EXCLUYE[id] || [];
    const resultados = [];
    for (const cr of crudas) {
      if (excluye.includes(cr.v)) continue;
      const serie = contraNormales(cr.cal, fuera);
      const normales = serie.map((x, t) => (fuera[t] ? null : x));
      // Una variable que, sin la semana, no se mueve en ningún día (por
      // ejemplo, la misma rutina todas las semanas) no tiene qué anunciar.
      // Sin este piso, una diferencia de 10⁻¹⁵ —el redondeo de la
      // computadora— dividida por un desvío igual de chico daba
      // "precursores" de casi un desvío. Si se mueve solo antes de los días
      // marcados (siempre 8 horas de sueño menos esas noches, en 0) sí hay
      // algo, y se mide contra el desvío de toda la serie.
      let escala = 1;
      for (const x of cr.cal) if (fin(x) && Math.abs(x) > escala) escala = Math.abs(x);
      const sdTodo = desvioCrudo(serie);
      if (!(sdTodo > 1e-6 * escala)) continue;
      const sdNorm = desvioCrudo(normales);
      const sdN = sdNorm > 1e-6 * escala ? sdNorm : sdTodo;
      const ac = acfNormales(normales);
      // Imprecisión de "lo normal": sale de nNorm días que además se parecen
      // entre sí (memoria), así que valen por menos.
      const nNorm = normales.filter(fin).length;
      if (nNorm < 21) continue; // menos de tres semanas de días normales: no hay con qué comparar
      const memoria = 1 + 2 * ac.slice(1).reduce((x, y) => x + y, 0);
      const varBase = (sdN * sdN * memoria) / nNorm;
      const porVentana = [];
      for (const [a, b] of PREC_TRAMOS) {
        const w = b - a + 1;
        const deVentana = porHasta[b].lista.find((o) => o.id === id);
        if (!deVentana) continue;
        const porEp = [];
        for (const ep of deVentana.episodios) {
          const m = precMediaVentana(serie, ep.dia, a, b);
          if (m !== null) porEp.push({ dia: ep.dia, m });
        }
        if (porEp.length < PREC_MIN_EPISODIOS) continue;
        const ms = porEp.map((e) => e.m);
        const m = ms.reduce((x, y) => x + y, 0) / ms.length;
        const sd = desvio(ms) * Math.sqrt(ms.length / (ms.length - 1));
        const parecido = precParecidoVentanas(ac, w);
        let suma = 0;
        for (const e1 of porEp) for (const e2 of porEp) suma += parecido(Math.abs(e1.dia - e2.dia));
        const nEf = Math.max(3, Math.min(ms.length, (ms.length * ms.length) / suma));
        const tt = m / Math.sqrt((sd * sd) / nEf + varBase);
        const mitades = [0, 1].map((h) => {
          const parte = porEp.filter((e) => (h === 0 ? e.dia < mid : e.dia >= mid)).map((e) => e.m);
          return parte.length >= 3 ? parte.reduce((x, y) => x + y, 0) / parte.length / sdN : null;
        });
        porVentana.push({ tramo: [a, b], p: relPT(tt, nEf - 1), efecto: m / sdN, diff: m, mitades, nEpisodios: ms.length });
      }
      if (!porVentana.length) continue;
      // La ventana que más muestra, con su p ajustado por haber elegido
      // entre varias: 1 - (1 - p)^M, con M las ventanas efectivas.
      const mejor = precElegirVentana(porVentana, cr.v === "sueno");
      const mEf = precVentanasEfectivas(ac, porVentana.map((x) => x.tramo));
      const pAj = Math.min(1, -Math.expm1(mEf * Math.log1p(-Math.min(mejor.p, 1 - 1e-12))));
      resultados.push(fam.agregar(pAj, mejor.efecto, mejor.mitades,
        { id, v: cr.v, tramo: mejor.tramo, diff: mejor.diff, nEpisodios: mejor.nEpisodios, pVentana: mejor.p, ventanas: mEf,
          porVentana: porVentana.map(({ tramo, efecto, p }) => ({ tramo, efecto, p })) }));
    }
    candidatos.push({ id, nExtremos: extremos.length, nEpisodios: episodios.length, resultados });
  }
  fam.cerrar();

  // ── Lo que un tipo de día comparte con su opuesto no lo distingue ──
  // Si tanto los días de pensamientos bajos como los altos llegan después de
  // lo mismo, eso no anuncia ni unos ni otros: no se dice. Se compara en la
  // misma ventana.
  const porId = {};
  for (const c of candidatos) porId[c.id] = c;
  const sobresale = (t, otro) => {
    const o = otro && otro.resultados.find((x) => x.v === t.v);
    const ov = o && (o.porVentana || []).find((w) => w.tramo[0] === t.tramo[0] && w.tramo[1] === t.tramo[1]);
    return !ov || Math.sign(ov.efecto) !== Math.sign(t.efecto) || Math.abs(ov.efecto) < Math.abs(t.efecto) * 0.5;
  };
  // Además de pasar la prueba, tiene que notarse en las unidades de la
  // variable: 3 puntos en las seis variables, una hora en el sueño.
  const seNota = (t) => (t.v === "sueno" ? Math.abs(t.diff) >= PREC_SUENO_MIN : Math.abs(t.diff) >= PREC_VER_ABS);
  const visibles = [];
  for (const c of candidatos) {
    const otro = porId[PREC_ESPEJOS[c.id]];
    const firmes = c.resultados.filter((t) =>
      t.estado === "confirmado" && Math.abs(t.efecto) >= PREC_VER_EFECTO && sobresale(t, otro) && seNota(t))
      .sort((x, y) => Math.abs(y.efecto) - Math.abs(x.efecto));
    const hallazgos = firmes.filter((t) => t.v !== "sueno")
      .map((t) => ({ v: t.v, diff: t.diff, tramo: t.tramo, efecto: t.efecto, nEpisodios: t.nEpisodios }));
    const s = firmes.find((t) => t.v === "sueno");
    const sueno = s ? { diff: s.diff, tramo: s.tramo, nEpisodios: s.nEpisodios } : null;
    if (!hallazgos.length && !sueno) continue;
    // Posibles precursores: lo único sin confirmar que se muestra, como las
    // tendencias ante pérdidas y ganancias. Solo junto a un precursor
    // confirmado del mismo tipo de día (sin esa condición, en historiales
    // sin nada aparecerían seguido: son 37 pruebas por persona), con tamaño,
    // p nominal bajo 0,05 y el mismo signo en las dos mitades.
    const tendencias = c.resultados.filter((t) => t.estado === "exploratorio" && t.v !== "sueno" &&
      Math.abs(t.efecto) >= PREC_VER_EFECTO && seNota(t) && sobresale(t, otro) &&
      (t.mitades || []).every((m) => relFin(m) && Math.sign(m) === Math.sign(t.efecto)))
      .sort((x, y) => Math.abs(y.efecto) - Math.abs(x.efecto))
      .map((t) => ({ v: t.v, diff: t.diff, tramo: t.tramo, efecto: t.efecto }));
    // Episodios que de verdad entraron en la cuenta: los que tenían datos en
    // los días previos. Es el número que respalda lo que se muestra.
    const usados = Math.min(...firmes.map((t) => t.nEpisodios));
    visibles.push({ id: c.id, hallazgos, sueno, tendencias, nExtremos: c.nExtremos, nEpisodios: usados });
  }
  const total = candidatos.reduce((a, c) => a + c.resultados.length, 0);
  return visibles.length > 0 ? { objetivos: visibles, omitidos, pruebas: total } : null;
}

// Mientras no hay precursores: cuántos episodios lleva el tipo de día que más
// tiene. Sin una meta ni un plazo: cuántos hacen falta depende de qué tan
// fuerte sea el aviso (uno fuerte puede verse con 12 episodios, uno débil no
// verse ni con 50), así que no hay un número que valga para todos.
function precAvance(scores, n, fechas = null) {
  if (n < 30) return null;
  const { lista } = precEpisodios(scores, n, fechas, PREC_HASTA);
  if (!lista.length) return null;
  const mas = lista.reduce((a, b) => (b.episodios.length > a.episodios.length ? b : a));
  return { id: mas.id, episodios: mas.episodios.length };
}

// ── Predictibilidad: ¿qué tan "reloj" o "clima" es cada variable? ──────────
// Backtest interno: predice tramos pasados conocidos y mide el error real.
// Índice = 1 − MAE/desviación → 100% = perfectamente predecible, 0% = azar.
// Backtest de predictibilidad: una ventana cada PRED_PASO días, hasta
// PRED_MAX_VENTANAS. Con 4 ventanas el índice rebotaba hasta 30 puntos entre
// días consecutivos; con 10 queda estable y deja de dar 0% por azar.
const PRED_PASO = 14;
const PRED_MAX_VENTANAS = 10;

// Un conteo mayor que cero jamás debe mostrarse como "0%": con 205 días, un
// solo día es 0.49% y redondea a cero, y "1 día (0%)" se lee como un error.
// Devuelve HTML: el "<" va escapado, porque suelto el navegador lo toma por
// el principio de una etiqueta y se come el número entero.
function pctTxt(parte, total) {
  if (!total) return "0";
  const p = (parte / total) * 100;
  if (parte > 0 && p < 0.5) return "&lt;1";
  return String(Math.round(p));
}

const PRED_MIN_DIAS = 28;
function calcularPredictibilidad(scores, fechas, n) {
  if (n < PRED_MIN_DIAS) return null;
  const NOMBRES = ["C1 conciencia", "C2 pensamientos", "F1 fuerza", "F2 emociones", "M1 actividad", "M2 ganancias"];
  const H = 7;
  // Ventanas de backtest. Antes eran 4 fijas, todas dentro de los últimos 28
  // días: el índice rebotaba 30 puntos de un día para otro y, peor, quedaba
  // sesgado cuando ese último mes no era representativo de la variable. Ahora
  // se recorre el historial cada PRED_PASO días, con un tope para no volver
  // lento el recálculo diario.
  const origins = [];
  for (let o = n - H; o >= MIN_DIAS_PREDICCION + H && origins.length < PRED_MAX_VENTANAS; o -= PRED_PASO) {
    origins.push(o);
  }
  if (origins.length === 0) return null;

  const resultados = [];
  for (let v = 0; v < 6; v++) {
    let mae = 0, usadas = 0, comprobadas = 0;
    for (const o of origins) {
      const sT = scores.map((x) => x.slice(0, o));
      // Los H días siguientes al corte, y las observaciones que caen en esos
      // días. Antes se comparaba contra los H registros siguientes: para
      // alguien que anota día por medio, el "índice de predictibilidad a 7
      // días" medía en realidad 14.
      const fFut = [];
      for (let k = 1; k <= H; k++) {
        const d = new Date(fechas[o - 1]);
        d.setDate(d.getDate() + k);
        fFut.push(d);
      }
      const p = pipelineAuto(sT[v], H, fechas.slice(0, o), fFut, v, sT);
      if (!p.predicciones || p.predicciones.length < H) continue;
      const porDia = paresPorFecha(fechas, o, H);
      const difs = [];
      if (porDia !== null) {
        // Hay calendario: solo cuentan los días con observación. Que no haya
        // NINGUNA no es lo mismo que no tener fechas — antes caía a comparar
        // por posición y el índice daba 100% sin haber comprobado nada.
        // Una diferencia NaN no es una comprobación. Con un predictor roto el
        // motor informaba indice NaN sobre 42 "comprobaciones" sin un solo
        // número válido adentro.
        for (const [h, idx] of porDia) {
          const real = scores[v][idx], est = p.predicciones[h - 1];
          if (Number.isFinite(real) && Number.isFinite(est)) difs.push(Math.abs(real - est));
        }
      } else {
        const real = scores[v].slice(o, o + H);
        real.forEach((r, i) => {
          if (Number.isFinite(r) && Number.isFinite(p.predicciones[i]))
            difs.push(Math.abs(r - p.predicciones[i]));
        });
      }
      if (!difs.length) continue;
      mae += mean(difs);
      usadas++;
      comprobadas += difs.length;
    }
    // Una ventana con una sola observación acertada no es "100% predecible".
    // Hace falta un mínimo de evidencia antes de publicar un número: tres
    // ventanas y diez predicciones comprobadas. Medido con 28 registros
    // semanales, el motor informaba 100% en las seis variables a partir de
    // una única comprobación.
    const MIN_VENTANAS = 3, MIN_COMPROBADAS = 10;
    if (usadas < MIN_VENTANAS || comprobadas < MIN_COMPROBADAS) {
      resultados.push({
        v, variable: NOMBRES[v], indice: null, mae: null, sd: null,
        etiquetaKey: "sinDatos", sinVentaja: false, sinEvidencia: true,
        ventanas: usadas, comprobadas,
      });
      continue;
    }
    mae = mae / usadas;
    const mu = mean(scores[v]);
    const sd = Math.sqrt(mean(scores[v].map((x) => (x - mu) ** 2))) || 1;
    const indice = clamp(1 - mae / sd, 0, 1);
    // Cuando el error iguala o supera la variación propia, el índice se recorta
    // a 0 y mostrar "0%" miente: no significa que no haya nada que entender,
    // sino que intentar adivinar el día concreto no le gana a suponer que la
    // persona va a andar como de costumbre. Eso se dice con palabras.
    const sinVentaja = mae >= sd;
    let etiquetaKey;
    if (sd < 10) etiquetaKey = "estable";           // casi siempre neutro (ej. M2)
    else if (indice >= 0.55) etiquetaKey = "reloj"; // sigue un patrón fiable
    else if (indice <= 0.35) etiquetaKey = "clima"; // solo observable, no predecible
    else etiquetaKey = "mixto";
    resultados.push({
      v, variable: NOMBRES[v], indice, mae, sd, etiquetaKey, sinVentaja,
      ventanas: usadas, comprobadas,
    });
  }
  return resultados;
}

// ═══════════════════════════════════════════════════════════════════════════
// RELACIONES ENTRE VARIABLES
// ═══════════════════════════════════════════════════════════════════════════
//
// Hasta acá Ciclos buscaba cuándo se repite cada variable. Esto busca cómo se
// relacionan entre sí: si lo que pensás y lo que sentís van juntos, si una va
// antes que la otra, si una relación cambia según lo que te pasa, qué se
// recupera primero después de una pérdida.
//
// El riesgo de buscar en tantas direcciones a la vez es encontrar dibujos en
// el ruido: con cincuenta pruebas, alguna sale "significativa" por azar. Hay
// dos salvaguardas, y las dos valen para TODO lo de esta sección:
//
//   1. Todas las pruebas forman una sola familia y pasan juntas por
//      Benjamini-Hochberg. Una relación tiene que sobrevivir sabiendo que se
//      probaron todas las demás.
//
//   2. A falta de otras personas con quienes comparar, el historial se parte
//      en dos mitades y la relación tiene que aparecer en las dos, con el
//      mismo signo y un tamaño parecido. Es lo más cerca de "replicar" que se
//      puede llegar con los datos de una sola persona.
//
// Lo que pasa las dos queda CONFIRMADO. Lo que pasa una sola, o tiene una p
// nominal chica pero no sobrevive la familia, queda EXPLORATORIO y se dice
// así. Lo demás no se muestra como hallazgo.
//
// Todo se calcula sobre el calendario —días que faltan son huecos, no se
// saltean— y con la rutina semanal descontada: si una persona trabaja de lunes
// a viernes, casi todas sus variables se mueven con el calendario, y eso
// fabrica correlaciones que no dicen nada de cómo se relacionan entre sí.

const REL_MIN_DIAS = 60;    // días anotados para que valga la pena
const REL_Q = 0.05;         // Benjamini-Hochberg sobre toda la familia
const REL_MITAD_MIN = 0.5;  // en cada mitad, al menos la mitad del efecto total

// Pares que comparten preguntas en sus fórmulas. Los diez ítems de
// pensamiento también corren el balance sujeto/mundo de C1, y los
// acontecimientos materiales cuentan como "objeto" en C1. Una correlación en
// estos pares está en parte armada por la fórmula, así que no se prueba como
// hipótesis ni se muestra como descubrimiento: se dice que comparten.
// (Verificado leyendo qué campos usa cada variable. C2–F2, C1–M1 y F1–F2 no
// comparten ninguno.)
const REL_COMPARTEN = new Set(["0-1", "0-5"]);
const REL_P_EXPLORA = 0.05; // p nominal para mostrar algo como exploratorio

// ── Estadística ───────────────────────────────────────────────────────────

// Beta incompleta regularizada, para la t de Student exacta. Con mitades de
// historial o con pocos acontecimientos los grados de libertad son pocos, y
// ahí la aproximación normal se equivoca.
function relBetaCF(a, b, x) {
  const MAXIT = 300, EPS = 3e-12, FPMIN = 1e-300;
  const qab = a + b, qap = a + 1, qam = a - 1;
  let c = 1, d = 1 - (qab * x) / qap;
  if (Math.abs(d) < FPMIN) d = FPMIN;
  d = 1 / d;
  let h = d;
  for (let m = 1; m <= MAXIT; m++) {
    const m2 = 2 * m;
    let aa = (m * (b - m) * x) / ((qam + m2) * (a + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d; h *= d * c;
    aa = (-(a + m) * (qab + m) * x) / ((a + m2) * (qap + m2));
    d = 1 + aa * d; if (Math.abs(d) < FPMIN) d = FPMIN;
    c = 1 + aa / c; if (Math.abs(c) < FPMIN) c = FPMIN;
    d = 1 / d;
    const del = d * c;
    h *= del;
    if (Math.abs(del - 1) < EPS) break;
  }
  return h;
}
function relBetaI(a, b, x) {
  if (x <= 0) return 0;
  if (x >= 1) return 1;
  const lbt = lnGamma(a + b) - lnGamma(a) - lnGamma(b) + a * Math.log(x) + b * Math.log(1 - x);
  const bt = Math.exp(lbt);
  if (x < (a + 1) / (a + b + 2)) return (bt * relBetaCF(a, b, x)) / a;
  return 1 - (bt * relBetaCF(b, a, 1 - x)) / b;
}
// p bilateral de una t con gl grados de libertad
function relPT(t, gl) {
  if (!Number.isFinite(t) || !(gl > 0)) return 1;
  return Math.min(1, Math.max(0, relBetaI(gl / 2, 0.5, gl / (gl + t * t))));
}
// p bilateral de una correlación con n efectivo
function relPR(r, n) {
  if (!(n > 3) || !Number.isFinite(r)) return 1;
  const rr = Math.min(0.999999, Math.abs(r));
  return relPT(rr * Math.sqrt((n - 2) / (1 - rr * rr)), n - 2);
}
// p bilateral normal (para diferencias de correlaciones por Fisher)
function relPZ(z) {
  if (!Number.isFinite(z)) return 1;
  // complemento de la normal por la función de error (Abramowitz-Stegun)
  const x = Math.abs(z) / Math.SQRT2;
  const t = 1 / (1 + 0.3275911 * x);
  const y = 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x);
  return Math.min(1, Math.max(0, 1 - y));
}
// p binomial bilateral exacta (prueba de los signos)
function relPBinom(k, n) {
  if (!(n > 0)) return 1;
  const lo = Math.min(k, n - k);
  let acc = 0;
  for (let i = 0; i <= lo; i++) acc += Math.exp(lnComb(n, i) - n * Math.LN2);
  return Math.min(1, 2 * acc);
}

function relFin(v) {
  return v !== null && v !== undefined && Number.isFinite(v);
}
function relMedia(a) {
  const f = a.filter(relFin);
  return f.length ? f.reduce((s, v) => s + v, 0) / f.length : null;
}
function relDesvio(a) {
  const f = a.filter(relFin);
  if (f.length < 2) return null;
  const m = f.reduce((s, v) => s + v, 0) / f.length;
  return Math.sqrt(f.reduce((s, v) => s + (v - m) ** 2, 0) / (f.length - 1));
}
function relCorr(xs, ys) {
  const n = xs.length;
  if (n < 3) return null;
  let mx = 0, my = 0;
  for (let i = 0; i < n; i++) { mx += xs[i]; my += ys[i]; }
  mx /= n; my /= n;
  let num = 0, sx = 0, sy = 0;
  for (let i = 0; i < n; i++) {
    const dx = xs[i] - mx, dy = ys[i] - my;
    num += dx * dy; sx += dx * dx; sy += dy * dy;
  }
  return sx * sy > 0 ? num / Math.sqrt(sx * sy) : null;
}
// Pares (a[i], b[i+lag]) donde los dos días existen.
function relPares(a, b, lag = 0) {
  const xs = [], ys = [];
  const n = Math.min(a.length, b.length);
  for (let i = 0; i + lag < n; i++) {
    if (relFin(a[i]) && relFin(b[i + lag])) { xs.push(a[i]); ys.push(b[i + lag]); }
  }
  return { xs, ys };
}
function relCorrSerie(a, b, lag = 0) {
  const { xs, ys } = relPares(a, b, lag);
  return { r: relCorr(xs, ys), n: xs.length };
}

// N efectivo de Bartlett. Días seguidos se parecen entre sí, así que 200 días
// no son 200 observaciones independientes: N_ef = N / (1 + 2·Σ ρa(k)·ρb(k)).
// Se guarda la autocorrelación de cada serie para no recalcularla en cada par.
const relAcfCache = new WeakMap();
function relAcf(a, maxK = 20) {
  if (relAcfCache.has(a)) return relAcfCache.get(a);
  const out = [];
  for (let k = 1; k <= maxK; k++) {
    const { r, n } = relCorrSerie(a, a, k);
    out.push(n > 10 && relFin(r) ? r : 0);
  }
  relAcfCache.set(a, out);
  return out;
}
function relNEf(a, b, nPares) {
  const ra = relAcf(a), rb = relAcf(b);
  let s = 0;
  for (let k = 0; k < ra.length; k++) s += ra[k] * rb[k];
  return Math.max(6, Math.min(nPares, nPares / (1 + 2 * s)));
}

// Cuánto achica el N la memoria de las series: n / N_ef. Las pruebas que no
// son una correlación directa —regresiones, grupos de días, diferencias— lo
// usan para no tratar como independientes días que se parecen entre sí.
// Sin esto, con series de memoria moderada, el 8% de historiales hechos de
// puro ruido salía con algún "confirmado".
function relFactor(a, b, nPares) {
  return nPares > 6 ? Math.max(1, nPares / relNEf(a, b, nPares)) : 1;
}
// Pone valores de vuelta en sus días del calendario.
function relAlCalendario(n, idx, vals) {
  const out = Array(n).fill(null);
  idx.forEach((t, k) => { out[t] = vals[k]; });
  return out;
}

// Mínimos cuadrados con intercepto. X: filas ya con el 1 adelante.
function relInv(M) {
  const n = M.length;
  const A = M.map((f, i) => [...f, ...Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))]);
  for (let c = 0; c < n; c++) {
    let piv = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r;
    if (Math.abs(A[piv][c]) < 1e-12) return null;
    [A[c], A[piv]] = [A[piv], A[c]];
    const div = A[c][c];
    for (let k = 0; k < 2 * n; k++) A[c][k] /= div;
    for (let r = 0; r < n; r++) {
      if (r === c) continue;
      const f = A[r][c];
      if (f) for (let k = 0; k < 2 * n; k++) A[r][k] -= f * A[c][k];
    }
  }
  return A.map((f) => f.slice(n));
}
function relOLS(X, y) {
  const n = y.length;
  if (!n) return null;
  const p = X[0].length;
  if (n <= p + 2) return null;
  const A = Array.from({ length: p }, () => Array(p).fill(0));
  const b = Array(p).fill(0);
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < p; j++) {
      b[j] += X[i][j] * y[i];
      for (let k = 0; k < p; k++) A[j][k] += X[i][j] * X[i][k];
    }
  }
  const inv = relInv(A);
  if (!inv) return null;
  const beta = inv.map((f) => f.reduce((s, v, k) => s + v * b[k], 0));
  const resid = y.map((yi, i) => yi - X[i].reduce((s, v, k) => s + v * beta[k], 0));
  const gl = n - p;
  const s2 = resid.reduce((s, e) => s + e * e, 0) / gl;
  const se = inv.map((f, j) => Math.sqrt(Math.max(0, f[j] * s2)));
  return { beta, resid, se, gl, n };
}

// ── Calendario, semana, mitades ───────────────────────────────────────────

function relSinSemana(cal, dow) {
  const suma = Array(7).fill(0), cuenta = Array(7).fill(0);
  cal.forEach((v, i) => { if (relFin(v)) { suma[dow[i]] += v; cuenta[dow[i]]++; } });
  const m = suma.map((s, d) => (cuenta[d] ? s / cuenta[d] : 0));
  const res = cal.map((v, i) => (relFin(v) ? v - m[dow[i]] : null));
  // Si sin la semana no queda nada (la misma semana repetida), lo que queda
  // es el redondeo de la computadora, y dos de esos restos se "correlacionan"
  // entre sí porque se repiten con la misma semana: -0,44 entre dos rutinas
  // fijas, confirmado. Comparado con el tamaño de la variable original.
  let escala = 1;
  for (const v of cal) if (relFin(v) && Math.abs(v) > escala) escala = Math.abs(v);
  const sd = relDesvio(res);
  if (!(sd > 1e-6 * escala)) return cal.map(() => null);
  return res;
}
function relZ(a) {
  const m = relMedia(a), s = relDesvio(a);
  // Una serie que (ya sin la semana) no se mueve no tiene relaciones que
  // mostrar: dividir el redondeo de la computadora por un desvío igual de
  // chico fabricaba valores enormes.
  let escala = 1;
  for (const v of a) if (relFin(v) && Math.abs(v) > escala) escala = Math.abs(v);
  if (!(s > 1e-6 * escala)) return a.map(() => null);
  return a.map((v) => (relFin(v) ? (v - m) / s : null));
}
// La serie sin la semana y en desvíos, con el promedio de cada día de la
// semana, el promedio y el desvío sacados solo de la mitad `otra`. Null si en
// esa mitad falta algún día de la semana o la serie no se mueve.
function relZDeOtraMitad(cal, dow, otra) {
  const parte = relMitad(cal, otra);
  const suma = Array(7).fill(0), cuenta = Array(7).fill(0);
  parte.forEach((x, i) => { if (relFin(x)) { suma[dow[i]] += x; cuenta[dow[i]]++; } });
  if (cuenta.some((k) => k < 2)) return null;
  const m = suma.map((x, d) => x / cuenta[d]);
  const res = cal.map((x, i) => (relFin(x) ? x - m[dow[i]] : null));
  const resOtra = relMitad(res, otra);
  const mu = relMedia(resOtra), sd = relDesvio(resOtra);
  let escala = 1;
  for (const x of cal) if (relFin(x) && Math.abs(x) > escala) escala = Math.abs(x);
  if (!(sd > 1e-6 * escala)) return null;
  return res.map((x) => (relFin(x) ? (x - mu) / sd : null));
}
// Copia con null fuera de la mitad h (0 = primera, 1 = segunda).
function relMitad(a, h) {
  const mid = Math.floor(a.length / 2);
  return a.map((v, i) => ((h === 0 ? i < mid : i >= mid) ? v : null));
}

// ── El ritmo propio de una variable ───────────────────────────────────────
// Cuánto dicen los días anteriores sobre el siguiente (autorregresión por
// mínimos cuadrados). Se usa para saber qué hacía esperar la variable por su
// vaivén normal: una oscilación regular y la vuelta al promedio quedan
// adentro de esta predicción. Se ajustan modelos de 7, 5, 3, 2 y 1 días de
// memoria (los que tengan suficientes días con todos los anteriores
// anotados), para poder usar siempre uno cuyos días previos se conocen.
function relRitmo(x) {
  const modelos = [];
  for (const p of [7, 5, 3, 2, 1]) {
    const filas = [], ys = [];
    for (let t = p; t < x.length; t++) {
      if (!relFin(x[t])) continue;
      const f = [1];
      for (let k = 1; k <= p; k++) { if (relFin(x[t - k])) f.push(x[t - k]); else break; }
      if (f.length === p + 1) { filas.push(f); ys.push(x[t]); }
    }
    if (filas.length < Math.max(40, 10 * p)) continue;
    const o = relOLS(filas, ys);
    if (o && o.beta.every(relFin)) modelos.push({ p, beta: o.beta, n: filas.length });
  }
  return modelos.length ? { modelos } : null;
}
// Lo que el ritmo hace esperar para los H días que siguen al día "desde",
// usando solo lo anotado hasta ese día, con el modelo de más memoria cuyos
// días previos están todos anotados. Antes un día sin anotar se tomaba como
// un día promedio, y eso cambiaba lo esperado justo donde había huecos.
// null si no hay ninguno que sirva.
function relRitmoSigue(ritmo, x, desde, H) {
  const mod = ritmo.modelos.find((m) => {
    for (let k = 0; k < m.p; k++) if (desde - k < 0 || !relFin(x[desde - k])) return false;
    return true;
  });
  if (!mod) return null;
  const hist = [];
  for (let k = 0; k < mod.p; k++) hist.push(x[desde - k]);
  const out = [];
  for (let h = 0; h < H; h++) {
    let y = mod.beta[0];
    for (let q = 1; q <= mod.p; q++) y += mod.beta[q] * hist[q - 1];
    out.push(y);
    hist.unshift(y); hist.pop();
  }
  return out;
}

// ── La familia de pruebas ─────────────────────────────────────────────────

function relFamilia(q = REL_Q) {
  const pruebas = [];
  return {
    // efecto: el número que se informa; mitades: el mismo número en cada mitad
    agregar(p, efecto, mitades, extra = {}) {
      const t = { p: relFin(p) ? p : 1, efecto, mitades: mitades || [null, null], ...extra };
      pruebas.push(t);
      return t;
    },
    cerrar() {
      const orden = pruebas.map((t, i) => ({ p: t.p, i })).sort((a, b) => a.p - b.p);
      const m = orden.length;
      let kMax = -1;
      orden.forEach((o, k) => { if (o.p <= (q * (k + 1)) / m) kMax = k; });
      const sobreviven = new Set(orden.slice(0, kMax + 1).map((o) => o.i));
      pruebas.forEach((t, i) => {
        t.sobrevive = sobreviven.has(i);
        t.replica = relReplica(t.efecto, t.mitades, t.p);
        t.estado = t.sobrevive && t.replica
          ? "confirmado"
          : t.p < REL_P_EXPLORA ? "exploratorio" : null;
      });
      return { total: m, confirmados: pruebas.filter((t) => t.estado === "confirmado").length };
    },
  };
}
// ¿Aparece igual en las dos mitades del historial? Dos cosas distintas:
//  - dirección: el mismo signo en las dos mitades;
//  - estabilidad: ninguna mitad por debajo de un cuarto del efecto total, y
//    además cada mitad muestra al menos la mitad del efecto, o la
//    diferencia entre las dos mitades entra en lo que puede dar el azar con
//    esa cantidad de datos.
// Sin el piso de un cuarto, con poca evidencia pasaba un efecto de 0,5 con
// mitades de 0,00001 y 1: misma dirección, pero no estable. Lo segundo evita el corte a cuchillo: un
// efecto de -0,66 con mitades de -1,00 y -0,32 quedaba afuera porque -0,32
// es 0,008 menos que la mitad de 0,66, cuando esas dos mitades no se
// distinguen entre sí. La imprecisión sale del propio valor p: si el efecto
// total está a z desvíos de cero, su error es |efecto|/z, el de cada mitad es
// raíz de 2 veces eso, y el de la diferencia entre mitades, el doble.
function relZdeP(p) {
  if (!relFin(p) || p >= 1) return 0;
  if (p <= 0) return 40;
  let lo = 0, hi = 40;
  for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2; if (relPZ(m) > p) lo = m; else hi = m; }
  return (lo + hi) / 2;
}
const REL_MITAD_PISO = 0.25;
function relReplica(efecto, mitades, p) {
  if (!relFin(efecto) || efecto === 0) return false;
  if (!mitades.every((m) => relFin(m) && Math.sign(m) === Math.sign(efecto))) return false;
  if (!mitades.every((m) => Math.abs(m) >= REL_MITAD_PISO * Math.abs(efecto))) return false;
  if (mitades.every((m) => Math.abs(m) >= REL_MITAD_MIN * Math.abs(efecto))) return true;
  const z = relZdeP(p);
  if (!(z > 0)) return false;
  const errorDif = (2 * Math.abs(efecto)) / z;
  return Math.abs(mitades[0] - mitades[1]) <= 1.96 * errorDif;
}

// ── Intensidad de cada día ────────────────────────────────────────────────
//
// La dirección neta esconde cuánto pasó: un día con pérdida grande y ganancia
// grande y un día en que no pasó nada dan el mismo M2. La intensidad cuenta
// las dos puntas en vez de restarlas. Se arma solo con lo que la persona
// contestó, sin inventar escalas nuevas:
//   C2 — cuántos de los diez ítems de pensamiento marcó, y con qué fuerza
//   F2 — cuánto de lo que sintió fue atracción o rechazo, contra armonía
//   M2 — los acontecimientos de las dos puntas sumados, en vez de restados
const REL_ITEMS_C2 = [
  "cAciertos", "cDestacaBueno", "cIdeasMejoraSelf", "cIdeasMejoraMundo", "cDestacaBelleza",
  "cErrores", "cPreocupado", "cIdeasInferioridad", "cCriticaMundo", "cRencor",
];
function relIntensidades(registros) {
  const c2 = [], f2 = [], m2 = [], sueno = [];
  for (const r of registros) {
    c2.push((REL_ITEMS_C2.reduce((s, k) => s + nivel(r[k]), 0) / 30) * 100);
    const atr = pct(r.fAtr), arm = pct(r.fArm), avr = pct(r.fAvr);
    const tot = atr + arm + avr;
    f2.push(tot > 0 ? ((atr + avr) / tot) * 100 : null);
    let m = 0;
    for (const q of M2_PREGUNTAS) m += to100(valorPregunta(r, q)) * q.peso;
    m2.push(m / (2 * M2_DIVISOR));
    sueno.push(horasValidas(r.sueno));
  }
  return { c2, f2, m2, sueno };
}

// ── El análisis ───────────────────────────────────────────────────────────

const REL_NOM = ["C1", "C2", "F1", "F2", "M1", "M2"];

function calcularRelaciones(scores, fechas, registros) {
  if (!scores || !fechas || fechas.length < 2) return { insuficiente: true };
  const anotados = scores[0].filter(relFin).length;
  if (anotados < REL_MIN_DIAS) return { insuficiente: true, anotados, minimo: REL_MIN_DIAS };

  const cal = scores.slice(0, 6).map((s) => serieCalendario(s, fechas));
  const n = cal[0].length;
  const dow0 = new Date(fechas[0]).getDay();
  const dow = Array.from({ length: n }, (_, i) => (dow0 + i) % 7);
  const adj = cal.map((c) => relSinSemana(c, dow));
  const z = adj.map(relZ);

  const ints = registros ? relIntensidades(registros) : null;
  const calInt = ints
    ? { c2: serieCalendario(ints.c2, fechas), f2: serieCalendario(ints.f2, fechas),
        m2: serieCalendario(ints.m2, fechas), sueno: serieCalendario(ints.sueno, fechas) }
    : null;
  const adjInt = calInt
    ? { c2: relSinSemana(calInt.c2, dow), f2: relSinSemana(calInt.f2, dow), m2: relSinSemana(calInt.m2, dow) }
    : null;

  // Qué pasó cada día en lo material: "perdida", "ganancia", "compensado"
  // (pasaron cosas de los dos signos y el neto dio cero) o "sin" (no pasó
  // nada). Sale de la intensidad total, no del neto: con el neto solo, un día
  // de ganancia y pérdida compensadas contaba como día tranquilo. Sin los
  // registros originales no hay intensidad y se usa el neto.
  const tipoDia = (t) => {
    if (!relFin(cal[5][t])) return null;
    if (cal[5][t] < -0.01) return "perdida";
    if (cal[5][t] > 0.01) return "ganancia";
    if (calInt && relFin(calInt.m2[t]) && calInt.m2[t] > 0.01) return "compensado";
    return "sin";
  };

  const fam = relFamilia();
  const out = { anotados, diasCalendario: n };

  // ── 1. Matriz: los 15 pares, el mismo día ──
  const pares = [];
  for (let i = 0; i < 6; i++) {
    for (let j = i + 1; j < 6; j++) {
      const crudo = relCorrSerie(cal[i], cal[j]);
      const aj = relCorrSerie(adj[i], adj[j]);
      if (!relFin(aj.r) || aj.n < 20) continue;
      const nef = relNEf(adj[i], adj[j], aj.n);
      const mit = [0, 1].map((h) => relCorrSerie(relMitad(adj[i], h), relMitad(adj[j], h)).r);
      const extra = { tipo: "matriz", i, j, rCrudo: crudo.r, nPares: aj.n, nEf: Math.round(nef) };
      if (REL_COMPARTEN.has(`${i}-${j}`)) {
        pares.push({ ...extra, efecto: aj.r, mitades: mit, p: relPR(aj.r, nef), estado: "estructural" });
        continue;
      }
      pares.push(fam.agregar(relPR(aj.r, nef), aj.r, mit, extra));
    }
  }
  out.matriz = pares;

  // ── 2. Dirección: ¿lo de ayer en X ayuda a predecir Y hoy, más allá de Y ayer? ──
  // Correlación parcial de X(t-1) con Y(t) descontando Y(t-1). Con un registro
  // por día no se puede ordenar lo que pasa dentro del mismo día; esto mira
  // lo único que sí se puede: si una variable anticipa a la otra al día
  // siguiente.
  const parcialRezago = (X, Y, mask) => {
    const rows = [], yv = [], xv = [], idx = [];
    for (let t = 1; t < n; t++) {
      if (mask && !mask(t)) continue;
      if (relFin(Y[t]) && relFin(Y[t - 1]) && relFin(X[t - 1])) {
        rows.push([1, Y[t - 1]]); yv.push(Y[t]); xv.push(X[t - 1]); idx.push(t);
      }
    }
    if (yv.length < 20) return { r: null, n: yv.length };
    const ry = relOLS(rows, yv), rx = relOLS(rows, xv);
    if (!ry || !rx) return { r: null, n: yv.length };
    const f = relFactor(relAlCalendario(n, idx, ry.resid), relAlCalendario(n, idx, rx.resid), idx.length);
    return { r: relCorr(rx.resid, ry.resid), n: yv.length, nEf: yv.length / f };
  };
  const mid = Math.floor(n / 2);
  // Ocho direcciones elegidas de antemano. Se probó extenderlo a los 26
  // sentidos posibles (v127): cada prueba sola está bien calibrada y encuentra
  // lo plantado, pero al sumar 18 pruebas los historiales sin nada que
  // muestran algo falso pasan de 1,6% a 3,3% (2.000 historiales), y con
  // tendencias llegan a 5–9%. Antes de abrirlo hay que descontar la
  // tendencia en esta prueba.
  const PARES_DIR = [[1, 3], [0, 4], [5, 3], [2, 3]]; // C2↔F2, C1↔M1, M2↔F2, F1↔F2
  out.direccion = PARES_DIR.map(([a, b]) => {
    const lados = [[a, b], [b, a]].map(([x, y]) => {
      const full = parcialRezago(adj[x], adj[y]);
      const mit = [
        parcialRezago(adj[x], adj[y], (t) => t < mid).r,
        parcialRezago(adj[x], adj[y], (t) => t >= mid).r,
      ];
      return fam.agregar(relFin(full.r) ? relPR(full.r, full.nEf) : 1, full.r, mit,
        { tipo: "direccion", x, y, n: full.n });
    });
    return { a, b, ab: lados[0], ba: lados[1] };
  });

  // ── 3. C2 ↔ F2 en detalle: pensamiento y sentimiento ──
  {
    // La parcial de C2–F2 (¿sigue estando si se descuentan las otras cuatro
    // variables?) se calcula en el paso 10, igual que la de cualquier otro
    // par: antes tenía una prueba propia dentro de la familia principal.
    const parcial = null;
    // Desacoples: días en que lo que pensaste y lo que sentiste fueron para
    // lados opuestos, los dos con fuerza. ¿Pasan más cuando te pasa algo?
    let desac = 0, total = 0, desacEv = 0, totEv = 0, desacNo = 0, totNo = 0;
    // Lo mismo por mitad del historial: [con evento, total con evento, sin, total sin]
    const porMitad = [[0, 0, 0, 0], [0, 0, 0, 0]];
    for (let t = 0; t < n; t++) {
      if (!relFin(z[1][t]) || !relFin(z[3][t])) continue;
      total++;
      const d = Math.sign(z[1][t]) !== Math.sign(z[3][t]) &&
        Math.abs(z[1][t]) > 0.5 && Math.abs(z[3][t]) > 0.5;
      if (d) desac++;
      const td = tipoDia(t);
      if (td !== null) {
        const h = porMitad[t < mid ? 0 : 1];
        if (td !== "sin") { totEv++; h[1]++; if (d) { desacEv++; h[0]++; } }
        else { totNo++; h[3]++; if (d) { desacNo++; h[2]++; } }
      }
    }
    let pruebaDesac = null;
    if (totEv >= 10 && totNo >= 10) {
      const p1 = desacEv / totEv, p2 = desacNo / totNo;
      const pp = (desacEv + desacNo) / (totEv + totNo);
      const fd = relFactor(z[1], z[3], total);
      const se = Math.sqrt(pp * (1 - pp) * (fd / totEv + fd / totNo));
      const zz = se > 0 ? (p1 - p2) / se : 0;
      // La diferencia en cada mitad, como en el resto de las pruebas. Antes
      // se pasaba [null, null]: sin mitades que comparar nunca podía quedar
      // confirmada, y entonces nunca se mostraba.
      const mitades = porMitad.map(([dEv, tEv, dNo, tNo]) =>
        (tEv >= 5 && tNo >= 5 ? dEv / tEv - dNo / tNo : null));
      pruebaDesac = fam.agregar(relPZ(zz), p1 - p2, mitades,
        { tipo: "desacople", pEv: p1, pNo: p2 });
    }
    out.c2f2 = {
      mismoDia: pares.find((t) => t.i === 1 && t.j === 3) || null,
      parcial,
      desacoples: { n: desac, de: total, enEventos: totEv ? desacEv / totEv : null,
        sinEventos: totNo ? desacNo / totNo : null, prueba: pruebaDesac },
    };
  }

  // ── 4. Intensidad contra intensidad ──
  out.intensidad = [];
  if (adjInt) {
    const ejes = [["m2", "f2"], ["m2", "c2"], ["c2", "f2"]];
    for (const [a, b] of ejes) {
      const { r, n: np } = relCorrSerie(adjInt[a], adjInt[b]);
      if (!relFin(r) || np < 20) continue;
      const nef = relNEf(adjInt[a], adjInt[b], np);
      const mit = [0, 1].map((h) => relCorrSerie(relMitad(adjInt[a], h), relMitad(adjInt[b], h)).r);
      out.intensidad.push(fam.agregar(relPR(r, nef), r, mit, { tipo: "intensidad", a, b, n: np }));
    }
    // Días en que M2 dio cero pero pasaron cosas que se compensaron.
    let ceroNeto = 0, ceroConEventos = 0;
    for (let t = 0; t < n; t++) {
      if (!relFin(cal[5][t]) || !relFin(calInt.m2[t])) continue;
      if (Math.abs(cal[5][t]) < 0.01) { ceroNeto++; if (calInt.m2[t] > 0.01) ceroConEventos++; }
    }
    out.m2Compensado = { ceroNeto, ceroConEventos };
  }

  // ── 5. Relaciones no lineales ──
  // ¿Algo que es bueno hasta cierto punto y malo a partir de otro? Una
  // correlación da casi cero con una forma así aunque la relación sea fuerte.
  // Se ajusta Y = a + b·x + c·x² y se prueba c. Para mostrar, los promedios
  // de Y en los tercios bajo, medio y alto de X.
  out.noLineal = [];
  const NOLIN = [
    ["M1", cal[4], adj[1], "C2"],
    ["M1", cal[4], adj[3], "F2"],
    ["F1", cal[2], adj[5], "M2"],
  ];
  if (calInt) NOLIN.push(["sueno", calInt.sueno, adj[1], "C2"], ["sueno", calInt.sueno, adj[3], "F2"]);
  for (const [nx, X, Y, ny] of NOLIN) {
    const ajustar = (mask) => {
      const xs = [], ys = [], idx = [];
      for (let t = 0; t < n; t++) {
        if (mask && !mask(t)) continue;
        if (relFin(X[t]) && relFin(Y[t])) { xs.push(X[t]); ys.push(Y[t]); idx.push(t); }
      }
      if (xs.length < 30) return null;
      const mx = relMedia(xs), sx = relDesvio(xs) || 1;
      const u = xs.map((v) => (v - mx) / sx);
      const o = relOLS(u.map((v) => [1, v, v * v]), ys);
      if (!o) return null;
      const f = relFactor(relAlCalendario(n, idx, o.resid), relAlCalendario(n, idx, u.map((v) => v * v)), idx.length);
      return { c: o.beta[2], b: o.beta[1], t: o.beta[2] / (o.se[2] || Infinity) / Math.sqrt(f),
        gl: Math.max(3, o.gl / f), xs, ys, mx, sx };
    };
    const full = ajustar();
    if (!full) continue;
    const mit = [ajustar((t) => t < mid), ajustar((t) => t >= mid)].map((m) => (m ? m.c : null));
    // tercios para mostrar
    const orden = full.xs.map((x, k) => [x, full.ys[k]]).sort((p, q) => p[0] - q[0]);
    const tercio = (k) => relMedia(orden.slice(Math.floor((k * orden.length) / 3),
      Math.floor(((k + 1) * orden.length) / 3)).map((p) => p[1]));
    const tercios = [tercio(0), tercio(1), tercio(2)];
    // Tamaño de la curva en algo que se entiende: cuánto se aparta el tercio
    // del medio del promedio de los dos extremos, en desvíos de Y. El
    // coeficiente c solo no dice si la curva se nota.
    const sdY = relDesvio(full.ys) || 1;
    const magnitud = (tercios[1] - (tercios[0] + tercios[2]) / 2) / sdY;
    // forma: ∩ o U si el vértice cae adentro del rango central de los datos
    const vert = full.c !== 0 ? -full.b / (2 * full.c) : Infinity; // en unidades estándar
    const forma = Math.abs(vert) < 1.28 ? (full.c < 0 ? "∩" : "U") : "curva";
    out.noLineal.push(fam.agregar(relPT(full.t, full.gl), full.c, mit,
      { tipo: "nolineal", x: nx, y: ny, tercios, forma, magnitud, n: full.xs.length }));
  }

  // ── 6. Acumulación: después de varios días de expansión, ¿viene contracción? ──
  // Se miran los días 2 a 4 después de terminada la racha, no el 1: el día
  // siguiente a una racha de días altos es por definición más bajo, y medirlo
  // inventaría una "contracción" en cualquier serie.
  // Todas las variables menos M2 (casi siempre en cero, no hace rachas), en
  // sus dos polos: después de varios días hacia un polo, ¿viene un
  // movimiento hacia el otro que sea más que el vaivén normal?
  //
  // Mirar solo "después de una racha baja" no alcanza: en una variable que
  // oscila, después de un pico siempre viene una bajada, y una onda pura de
  // 12 días daba "compensación" confirmada en los dos sentidos sin tener
  // ningún mecanismo de acumulación. Por eso hay dos controles:
  //  1. lo que se mide es cuánto se aparta cada día de lo que su propio ritmo
  //     hacía esperar (relRitmo: los días anteriores predicen el siguiente;
  //     eso se lleva la periodicidad y la vuelta al promedio);
  //  2. las rachas largas (3 días o más) se comparan con las cortas (1 o 2)
  //     del mismo polo: ¿quedarse más tiempo trae un movimiento mayor hacia
  //     el otro lado?
  // Y esa comparación tiene que dar lo mismo de las dos maneras: con lo que
  // se aparta del ritmo y con los valores tal cual. Cada una sola falla en
  // un caso distinto (medido sobre 560 días sin ninguna acumulación): con
  // los valores tal cual, una onda con ruido da "compensación" en 57 de cada
  // 100; con lo que se aparta del ritmo, alguien que alterna entre dos
  // estados la da el doble de lo debido. Pedir las dos no le quita nada a
  // una acumulación real: se encuentra igual de seguido.
  // Se miran los días 2 a 4 después de la racha (el primero cae bajo el
  // umbral por definición), con al menos dos anotados, y solo las rachas
  // cuyo final se vio (el día siguiente está anotado). La prueba es de un
  // solo lado, la compensación.
  out.acumulacion = [];
  for (const v of [0, 1, 2, 3, 4]) {
    for (const signo of [1, -1]) {
      // Fuera de muestra: las rachas de cada mitad se miden con todo sacado
      // de la otra mitad: el ajuste por la semana, la escala y el ritmo. Así
      // lo esperado no sale de los mismos días que se están mirando. Si la
      // otra mitad no alcanza para ajustar un ritmo, esas rachas no se usan,
      // y tampoco una racha de la primera mitad cuya respuesta cae en la
      // segunda: esos días se usaron para ajustar lo que la mide.
      const largas = [], cortas = [];
      for (const h of [0, 1]) {
        const zh = relZDeOtraMitad(cal[v], dow, 1 - h);
        if (!zh) continue;
        const zf = zh.map((x) => (relFin(x) ? signo * x : x));
        const rOtro = relRitmo(relMitad(zf, 1 - h));
        if (!rOtro) continue;
        let ini = null;
        let respuestaHasta = -1; // último día de la respuesta de la racha anterior
        for (let t = 0; t <= n; t++) {
          const alto = t < n && relFin(zf[t]) && zf[t] > 0.5;
          if (alto && ini === null) ini = t;
          if (!alto && ini !== null) {
            const a = ini, b = t - 1;
            ini = null;
            if (b + 1 >= n || !relFin(zf[b + 1])) continue; // no se vio el final
            // Dos rachas cercanas no comparten días de respuesta: cada día
            // cuenta para una sola, la primera. Si no, una misma bajada se
            // contaba dos veces y la comparación tomaba como independientes
            // cosas que no lo son. La racha reclama sus días aunque después
            // no se cuente (por ejemplo, porque no se vio su comienzo): lo
            // que viene después de ella está marcado por ella.
            if (b + 2 <= respuestaHasta) continue;
            respuestaHasta = b + 4;
            // Tampoco sirve si no se vio el comienzo: con el día anterior sin
            // anotar, una racha de 3 días podía contarse como corta y caer
            // justo en el grupo de comparación.
            if (a === 0 || !relFin(zf[a - 1])) continue;
            if ((b < mid ? 0 : 1) !== h) continue; // se mide con la otra pasada
            if (b < mid && b + 4 >= mid) continue; // la respuesta cruza a la otra mitad
            const esperado = relRitmoSigue(rOtro, zf, b + 1, 3);
            if (!esperado) continue;
            const apartes = [], crudos = [];
            for (let k = 1; k <= 3; k++) {
              const d = b + 1 + k;
              if (d < n && relFin(zf[d])) { apartes.push(zf[d] - esperado[k - 1]); crudos.push(zf[d]); }
            }
            if (apartes.length < 2) continue;
            (b - a + 1 >= 3 ? largas : cortas).push({ dia: b, m: relMedia(apartes), crudo: relMedia(crudos) });
          }
        }
      }
      // Con menos de 8 rachas largas o de 8 cortas no hay con qué comparar.
      if (largas.length < 8 || cortas.length < 8) {
        out.acumulacion.push({ tipo: "racha", v, signo, k: 3, nRachas: largas.length, nCortas: cortas.length, insuficiente: true });
        continue;
      }
      const compara = (L, C) => {
        const mL = relMedia(L), mC = relMedia(C);
        const vL = relDesvio(L) ** 2 * (L.length / (L.length - 1)), vC = relDesvio(C) ** 2 * (C.length / (C.length - 1));
        const se2 = vL / L.length + vC / C.length;
        const gl = se2 * se2 / ((vL / L.length) ** 2 / (L.length - 1) + (vC / C.length) ** 2 / (C.length - 1));
        return { d: mL - mC, t: se2 > 0 ? (mL - mC) / Math.sqrt(se2) : 0, gl, mL, mC };
      };
      // De un solo lado (compensación), y de las dos maneras: vale la menos
      // favorable.
      const unLado = (c) => { const p2 = relPT(c.t, c.gl); return c.t < 0 ? p2 / 2 : 1 - p2 / 2; };
      const porRitmo = compara(largas.map((r) => r.m), cortas.map((r) => r.m));
      const tal = compara(largas.map((r) => r.crudo), cortas.map((r) => r.crudo));
      const mitades = [0, 1].map((h) => {
        const L = largas.filter((r) => (h === 0 ? r.dia < mid : r.dia >= mid));
        const C = cortas.filter((r) => (h === 0 ? r.dia < mid : r.dia >= mid));
        if (L.length < 3 || C.length < 3) return null;
        return Math.max(relMedia(L.map((r) => r.m)) - relMedia(C.map((r) => r.m)),
          relMedia(L.map((r) => r.crudo)) - relMedia(C.map((r) => r.crudo)));
      });
      out.acumulacion.push(fam.agregar(Math.max(unLado(porRitmo), unLado(tal)), Math.max(porRitmo.d, tal.d), mitades,
        { tipo: "racha", v, signo, k: 3, nRachas: largas.length, nCortas: cortas.length,
          trasLargas: porRitmo.mL, trasCortas: porRitmo.mC }));
    }
  }

  // ── 7. Recuperación: después de una pérdida, ¿qué vuelve antes, lo que
  //       pensás o lo que sentís? ──
  {
    const eventos = [];
    let ultimo = -99;
    for (let t = 7; t < n - 7; t++) {
      if (!relFin(cal[5][t]) || cal[5][t] >= -0.01) continue;
      if (t - ultimo < 8) continue; // la semana siguiente a una pérdida no abre otra
      ultimo = t;
      eventos.push(t);
    }
    const recupera = (v, t) => {
      const base = relMedia(z[v].slice(t - 7, t));
      if (base === null || !relFin(z[v][t])) return null;
      if (z[v][t] > base - 0.25) return { cayo: false };
      // Tres salidas distintas: volvió (se sabe qué día), no volvió en una
      // semana que sí se anotó, o no se sabe. Antes las dos últimas eran la
      // misma, y una semana sin anotar contaba como "tardó más de 7 días":
      // con los datos de una variable borrados, la otra "se recuperaba antes"
      // 10 de 10 veces. Tampoco se sabe si en el medio hubo otra pérdida: ahí
      // se deja de mirar.
      let vistos = 0;
      for (let d = 1; d <= 7; d++) {
        if (relFin(cal[5][t + d]) && cal[5][t + d] < -0.01) return null;
        if (!relFin(z[v][t + d])) continue;
        vistos++;
        if (z[v][t + d] >= base - 0.25) return { cayo: true, dias: d };
      }
      return vistos >= 5 ? { cayo: true, dias: 8 } : null;
    };
    const detalle = [];
    for (const t of eventos) {
      const c = recupera(1, t), f = recupera(3, t);
      if (c && f) detalle.push({ t, c, f });
    }
    const ambos = detalle.filter((d) => d.c.cayo && d.f.cayo);
    let antesC = 0, antesF = 0, empate = 0;
    const mitC = [[0, 0], [0, 0]];
    for (const d of ambos) {
      const h = d.t < mid ? 0 : 1;
      if (d.c.dias < d.f.dias) { antesC++; mitC[h][0]++; }
      else if (d.f.dias < d.c.dias) { antesF++; mitC[h][1]++; }
      else empate++;
    }
    const nDec = antesC + antesF;
    const rec = {
      perdidas: eventos.length,
      cayoPensamiento: detalle.filter((d) => d.c.cayo).length,
      cayoSentimiento: detalle.filter((d) => d.f.cayo).length,
      ambos: ambos.length, antesPensamiento: antesC, antesSentimiento: antesF, empate,
      diasPensamiento: relMedia(ambos.map((d) => d.c.dias)),
      diasSentimiento: relMedia(ambos.map((d) => d.f.dias)),
    };
    if (nDec >= 6) {
      // efecto: proporción que recupera antes el pensamiento, menos la mitad
      const efecto = antesC / nDec - 0.5;
      const mit = mitC.map(([a, b]) => (a + b >= 3 ? a / (a + b) - 0.5 : null));
      rec.prueba = fam.agregar(relPBinom(antesC, nDec), efecto, mit, { tipo: "recuperacion" });
    }
    out.recuperacion = rec;
  }

  // ── 8. Relaciones condicionadas ──
  // ¿Una relación cambia según otra variable? No se usan los ocho estados para
  // partir los días: se arman con estas mismas variables, y una relación "que
  // depende del estado" podría ser la definición del estado leída al revés.
  out.condicional = [];
  {
    // 8a. ¿La expansión se traduce en actividad igual sin importar hacia dónde
    //     mira la conciencia? M1 = a + b·F1 + c·C1 + d·(F1·C1)
    const inter = (mask) => {
      const X = [], y = [], idx = [];
      for (let t = 0; t < n; t++) {
        if (mask && !mask(t)) continue;
        if ([0, 2, 4].every((v) => relFin(z[v][t]))) {
          X.push([1, z[2][t], z[0][t], z[2][t] * z[0][t]]);
          y.push(z[4][t]); idx.push(t);
        }
      }
      const o = relOLS(X, y);
      if (!o) return null;
      const f = relFactor(relAlCalendario(n, idx, o.resid), relAlCalendario(n, idx, X.map((r) => r[3])), idx.length);
      return { d: o.beta[3], t: o.beta[3] / (o.se[3] || Infinity) / Math.sqrt(f), gl: Math.max(3, o.gl / f), n: o.n };
    };
    const f = inter();
    if (f) {
      out.condicional.push(fam.agregar(relPT(f.t, f.gl), f.d,
        [inter((t) => t < mid), inter((t) => t >= mid)].map((m) => (m ? m.d : null)),
        { tipo: "interaccion", nombre: "F1xC1->M1", n: f.n }));
    }

    // 8b-d. Una correlación en dos grupos de días, comparadas por Fisher.
    const compara = (nombre, a, b, enA) => {
      const r = (mask) => {
        const xa = [], ya = [], xb = [], yb = [];
        for (let t = 0; t < n; t++) {
          if (mask && !mask(t)) continue;
          if (!relFin(adj[a][t]) || !relFin(adj[b][t])) continue;
          const g = enA(t);
          if (g === true) { xa.push(adj[a][t]); ya.push(adj[b][t]); }
          else if (g === false) { xb.push(adj[a][t]); yb.push(adj[b][t]); }
        }
        return { ra: relCorr(xa, ya), na: xa.length, rb: relCorr(xb, yb), nb: xb.length };
      };
      const full = r();
      if (!relFin(full.ra) || !relFin(full.rb) || full.na < 15 || full.nb < 15) return;
      const fz = (v) => Math.atanh(Math.max(-0.999, Math.min(0.999, v)));
      const fc = relFactor(adj[a], adj[b], full.na + full.nb);
      const ea = Math.max(4, full.na / fc), eb = Math.max(4, full.nb / fc);
      const zz = (fz(full.ra) - fz(full.rb)) / Math.sqrt(1 / (ea - 3) + 1 / (eb - 3));
      const mit = [r((t) => t < mid), r((t) => t >= mid)]
        .map((m) => (relFin(m.ra) && relFin(m.rb) && m.na >= 8 && m.nb >= 8 ? m.ra - m.rb : null));
      out.condicional.push(fam.agregar(relPZ(zz), full.ra - full.rb, mit,
        { tipo: "condicional", nombre, a, b, ra: full.ra, rb: full.rb, na: full.na, nb: full.nb }));
    };
    const hayEvento = (t) => { const td = tipoDia(t); return td === null ? null : td !== "sin"; };
    const haciaMundo = (t) => (relFin(adj[0][t]) ? adj[0][t] > 0 : null);
    const sentirBien = (t) => (relFin(adj[3][t]) ? adj[3][t] > 0 : null);
    compara("C2F2|evento", 1, 3, hayEvento);
    compara("C2F2|C1", 1, 3, haciaMundo);
    compara("F1M1|F2", 2, 4, sentirBien);
  }

  // ── 9. El triángulo: lo que acontece, cómo lo pensás, cómo lo sentís ──
  {
    const grupos = { perdida: [], ganancia: [], compensado: [], sin: [] };
    for (let t = 0; t < n; t++) {
      const g = tipoDia(t);
      if (g) grupos[g].push(t);
    }
    const media = (v, ts) => relMedia(ts.map((t) => z[v][t]));
    // Cuánta evidencia hay de verdad. Comparar los días con acontecimiento
    // contra los tranquilos es correlacionar la variable con un "pasó / no
    // pasó", y lo que achica la evidencia es que las DOS cosas tengan
    // memoria: la variable y los acontecimientos. Antes se usaba solo la
    // memoria de la variable, como si las pérdidas vinieran tan en racha
    // como los sentimientos; con acontecimientos sueltos eso descontaba de
    // más, y en historiales sin nada la prueba daba p < 0,05 en 0 a 1 de
    // cada 100 en vez de 5.
    const factorGrupo = {};
    const factorDe = (v, g) => {
      const clave = `${v}|${g}`;
      if (factorGrupo[clave] !== undefined) return factorGrupo[clave];
      const marca = Array(n).fill(null);
      let usados = 0;
      for (const t of grupos[g]) if (relFin(z[v][t])) { marca[t] = 1; usados++; }
      for (const t of grupos.sin) if (relFin(z[v][t])) { marca[t] = 0; usados++; }
      const zUsada = z[v].map((x, t) => (marca[t] === null ? null : x));
      return (factorGrupo[clave] = relFactor(marca, zUsada, usados));
    };
    const base = { c2: media(1, grupos.sin), f2: media(3, grupos.sin) };
    const welch = (v, g, mask) => {
      const A = grupos[g].filter((t) => (!mask || mask(t)) && relFin(z[v][t])).map((t) => z[v][t]);
      const B = grupos.sin.filter((t) => (!mask || mask(t)) && relFin(z[v][t])).map((t) => z[v][t]);
      if (A.length < 5 || B.length < 5) return null;
      const ma = relMedia(A), mb = relMedia(B);
      const va = relDesvio(A) ** 2, vb = relDesvio(B) ** 2;
      const f = factorDe(v, g);
      const na = Math.max(3, A.length / f), nb = Math.max(3, B.length / f);
      const se = Math.sqrt(va / na + vb / nb) || Infinity;
      const gl = (va / na + vb / nb) ** 2 /
        ((va / na) ** 2 / (na - 1) + (vb / nb) ** 2 / (nb - 1));
      return { d: ma - mb, t: (ma - mb) / se, gl, n: A.length };
    };
    const tri = { n: { perdida: grupos.perdida.length, ganancia: grupos.ganancia.length,
      compensado: grupos.compensado.length, sin: grupos.sin.length }, efectos: [] };
    for (const g of ["perdida", "ganancia"]) {
      // C1 no entra: comparte preguntas con M2 y su reacción estaría armada
      // en parte por la fórmula.
      for (const [v, nom] of [[1, "C2"], [3, "F2"], [2, "F1"], [4, "M1"]]) {
        const full = welch(v, g);
        if (!full) continue;
        const mit = [welch(v, g, (t) => t < mid), welch(v, g, (t) => t >= mid)].map((m) => (m ? m.d : null));
        tri.efectos.push(fam.agregar(relPT(full.t, full.gl), full.d, mit,
          { tipo: "triangulo", grupo: g, v: nom, n: full.n }));
      }
      // ¿Ante este acontecimiento se mueve más el sentimiento que el
      // pensamiento? Por día: cuánto se corrió F2 de lo habitual menos cuánto
      // se corrió C2. Positivo: se mueve más lo que sentís.
      const dif = (mask) => grupos[g]
        .filter((t) => (!mask || mask(t)) && relFin(z[1][t]) && relFin(z[3][t]))
        .map((t) => Math.abs(z[3][t] - base.f2) - Math.abs(z[1][t] - base.c2));
      const d = dif();
      if (d.length >= 8) {
        const m = relMedia(d), s = relDesvio(d) || 1;
        // Días con acontecimiento que caen cerca uno de otro se parecen: se
        // suma ese parecido par por par, con la memoria de lo que se mide.
        const serieDif = z[1].map((x, t) => (relFin(x) && relFin(z[3][t])
          ? Math.abs(z[3][t] - base.f2) - Math.abs(x - base.c2) : null));
        const acDif = relAcf(serieDif);
        const dias = grupos[g].filter((t) => relFin(serieDif[t]));
        let suma = 0;
        for (const t1 of dias) for (const t2 of dias) {
          const k = Math.abs(t1 - t2);
          suma += k === 0 ? 1 : k <= acDif.length ? Math.max(0, acDif[k - 1]) : 0;
        }
        const ne = Math.max(3, Math.min(d.length, (d.length * d.length) / suma));
        const mit = [dif((t) => t < mid), dif((t) => t >= mid)].map((a) => (a.length >= 4 ? relMedia(a) : null));
        tri.efectos.push(fam.agregar(relPT(m / (s / Math.sqrt(ne)), ne - 1), m, mit,
          { tipo: "quienMas", grupo: g, n: d.length }));
      }
    }
    out.triangulo = tri;
  }

  out.familia = fam.cerrar();

  // ── 10. ¿Cada par confirmado sigue estando si se descuentan las otras
  //        cuatro variables? Si no, probablemente lo explica otra relación.
  //        Se prueba solo lo que la familia principal confirmó, en una familia
  //        aparte: no le resta evidencia a las 41 pruebas de arriba.
  {
    const fam2 = relFamilia();
    for (const t of pares) {
      if (t.estado !== "confirmado") continue;
      const i = t.i, j = t.j, ctrl = [0, 1, 2, 3, 4, 5].filter((v) => v !== i && v !== j);
      const filas = [], yi = [], yj = [], idx = [];
      for (let k = 0; k < n; k++) {
        if (![i, j, ...ctrl].every((v) => relFin(adj[v][k]))) continue;
        filas.push([1, ...ctrl.map((v) => adj[v][k])]);
        yi.push(adj[i][k]); yj.push(adj[j][k]); idx.push(k);
      }
      const oi = relOLS(filas, yi), oj = relOLS(filas, yj);
      if (!oi || !oj) continue;
      const ri = Array(n).fill(null), rj = Array(n).fill(null);
      idx.forEach((k, q) => { ri[k] = oi.resid[q]; rj[k] = oj.resid[q]; });
      const r = relCorr(oi.resid, oj.resid);
      const nef = relNEf(ri, rj, idx.length);
      const mit = [0, 1].map((h) => relCorrSerie(relMitad(ri, h), relMitad(rj, h)).r);
      t.parcial = fam2.agregar(relPR(r, Math.max(6, nef - ctrl.length)), r, mit, { tipo: "parcialPar", i, j });
    }
    fam2.cerrar();
    if (out.c2f2 && out.c2f2.mismoDia) out.c2f2.parcial = out.c2f2.mismoDia.parcial || null;
  }
  return out;
}

function correrAnalisisPro() {
  const registros = obtenerRegistrosDiariosFiltrados();
  registros.sort((a, b) => new Date(a.ts) - new Date(b.ts));
  const n = registros.length;

  // Verificar cache
  const lastTs = registros[n - 1]?.ts || "";
  // Los espontáneos no están en `registros` (que son solo los diarios), pero
  // calcularScores sí los usa para F1 y F2. Sin ellos en la huella, agregar
  // un momento cambiaba el análisis y la caché devolvía el anterior.
  const huella = huellaRegistros(registros) + "+" +
    huellaRegistros(obtenerRegistros().filter((r) => r.tipo === "espontaneo"));
  const cache = proGetCache();
  if (cache && cache.huella === huella) {
    mostrarResultadosPro(cache.resultado);
    return;
  }

  const fechas = registros.map((r) => localDateFromTs(r.ts));
  const scores = calcularScores(registros);

  // Changepoints por variable
  const changepoints6 = scores.map((s) => (n >= 45 ? detectarChangepoints(s) : []));

  // Cross-correlación
  const crossCorrs = n >= 21 ? calcularCrossCorr(scores, 30, 0.005, fechas) : [];
  const stlResultados = n >= 30 ? calcularSTL(scores, n, fechas) : [];

  // Coherencia
  const coherencia = calcularCoherencia(scores, fechas);

  // Clustering
  const clustering = calcularClustering(scores, n, fechas);

  // Precursores y predictibilidad
  const precursores = calcularPrecursores(scores, n, registros, fechas);
  const precursoresAvance = precursores ? null : precAvance(scores, n, fechas);
  const predictibilidad = calcularPredictibilidad(scores, fechas, n);

  // Secuencias ocultas (HMM)
  const hmm = calcularHMM(scores, n, fechas);

  // Tensión entre fuerza y deseo, y entre hecho y juicio
  const tensiones = calcularTensiones(scores, n);

  // Diario: se analiza local, con umbrales propios por cada hallazgo
  const diario = calcularDiario(registros, scores, fechas);

  // Relaciones entre variables: cómo se relacionan, no solo cuándo se repiten
  let relaciones = null;
  try {
    relaciones = calcularRelaciones(scores, fechas, registros);
  } catch (e) {
    try { console.debug("[ciclos] calcularRelaciones: " + (e && e.message)); } catch {}
  }

  // Vocabulario de ítems crudos (sin curvas). Va después de las relaciones:
  // lo que ya se dice entre las seis variables no se repite entre respuestas.
  const dichas = new Set();
  for (const t of (relaciones && relaciones.matriz) || []) {
    if (t.estado === "confirmado" && relFin(t.efecto) && Math.abs(t.efecto) >= REL_VER_R) dichas.add([t.i, t.j].sort().join("-"));
  }
  const vocabulario = calcularVocabulario(registros, fechas, dichas);
  let semanaAnterior = null;
  try { semanaAnterior = calcularSemanaAnterior(registros, fechas); } catch (e) {
    try { console.debug("[ciclos] semana: " + (e && e.message)); } catch {}
  }

  // Tu retrato: junta lo anterior en palabras.
  let retrato = null;
  try {
    retrato = calcularRetrato(registros, fechas, vocabulario, relaciones);
  } catch (e) {
    try { console.debug("[ciclos] calcularRetrato: " + (e && e.message)); } catch {}
  }

  // Aviso si el registro viene con muy poca variación
  const bajaVariacion = detectarBajaVariacion(scores, n, coherencia);

  // Plantillas
  const plantillas = generarPlantillas(
    scores,
    fechas,
    changepoints6,
    crossCorrs,
    coherencia,
  );

  const resultado = {
    n,
    stlResultados,
    changepoints6,
    crossCorrs,
    coherencia,
    clustering,
    precursores,
    precursoresAvance,
    predictibilidad,
    hmm,
    vocabulario,
    semanaAnterior,
    retrato,
    tensiones,
    diario,
    relaciones,
    bajaVariacion,
    plantillas,
    fechas: fechas.map((f) => formatDate(f)),
  };

  // Guardar cache
  proSetCache({ huella, lastTs, n, resultado });
  mostrarResultadosPro(resultado);
}

// Sección "relaciones entre variables" del análisis pro. En palabras: el
// coeficiente queda chico al costado para quien lo quiera. C2↔F2 va primero
// y aparte porque es la relación central del marco: lo que acontece, cómo se
// piensa y cómo se siente.
// Qué tamaño tiene que tener algo confirmado para que se diga. Un solo
// criterio por tipo de medida, el mismo para todas las variables: antes
// pensamiento–sentimiento se mostraba desde 0,30 y el resto desde 0,40, y un
// par más fuerte quedaba oculto mientras uno más débil aparecía.
const REL_VER_R = 0.4;       // correlación del mismo día
const REL_VER_LAG = 0.3;     // de un día al siguiente
const REL_VER_D = 0.5;       // diferencia ante pérdidas o ganancias, en desvíos
const REL_VER_DIF = 0.2;     // diferencia entre dos correlaciones
const REL_VER_OCULTA = 0.15; // sin descontar la semana casi no se veía
const REL_VER_CURVA = 0.5;   // el punto medio contra los dos extremos, en desvíos
const REL_VER_RACHA = 0.3;   // promedio de los tres días después de una racha, en desvíos
const REL_VER_REC = 0.2;     // recuperación: 7 de cada 10 veces para el mismo lado
const REL_VER_INTER = 0.2;   // cuánto cambia una pendiente por desvío de la otra variable
const REL_VER_DESAC = 0.15;  // diferencia entre dos proporciones de días

// Grupos de variables que van todas juntas de a pares: un solo hallazgo, no
// tres o seis. Se arman todos los grupos posibles con los pares que quedan,
// se elige el más fuerte, se sacan sus pares y se vuelve a empezar. Antes se
// tomaba el primer triángulo en orden numérico, y con dos triángulos que
// compartían un par podía quedar agrupado el débil y suelto el fuerte.
function relGrupos(pares) {
  const clave = (a, b) => (a < b ? `${a}-${b}` : `${b}-${a}`);
  const libres = new Map(pares.map((t) => [clave(t.i, t.j), t]));
  const grupos = [];
  for (;;) {
    const cands = [];
    for (let m = 7; m < 64; m++) {
      const vs = [0, 1, 2, 3, 4, 5].filter((v) => m & (1 << v));
      if (vs.length < 3) continue;
      const ts = [];
      let completo = true;
      for (let x = 0; x < vs.length && completo; x++) {
        for (let y = x + 1; y < vs.length; y++) {
          const t = libres.get(clave(vs[x], vs[y]));
          if (!t) { completo = false; break; }
          ts.push(t);
        }
      }
      if (!completo) continue;
      // Hacia qué polo va cada variable cuando la primera va hacia el suyo;
      // y todos los pares tienen que ser coherentes con eso.
      const s = vs.map((v, k) => (k === 0 ? 1 : Math.sign(libres.get(clave(vs[0], v)).efecto)));
      if (!ts.every((t) => Math.sign(t.efecto) === s[vs.indexOf(t.i)] * s[vs.indexOf(t.j)])) continue;
      cands.push({ vs, s, ts, fuerza: ts.reduce((a, t) => a + Math.abs(t.efecto), 0) / ts.length });
    }
    // Solo los que no entran enteros en otro más grande.
    const maximos = cands.filter((c) =>
      !cands.some((d) => d.vs.length > c.vs.length && c.vs.every((v) => d.vs.includes(v))));
    if (!maximos.length) break;
    maximos.sort((a, b) => b.fuerza - a.fuerza || b.vs.length - a.vs.length);
    grupos.push(maximos[0]);
    for (const t of maximos[0].ts) libres.delete(clave(t.i, t.j));
  }
  return { grupos, sueltos: [...libres.values()] };
}

// Calcular todo, mostrar solo lo relevante. El motor corre todas sus pruebas
// y guarda todo en resultado.relaciones; acá se elige qué vale la pena decir.
// Algo se muestra si pasó la prueba (confirmado, nunca exploratorio) y tiene
// un tamaño que importa. Cada hallazgo se decide por su cuenta: ninguno
// depende de que aparezca otro, y el texto sale del signo que se midió, no
// del que se esperaba. Lo que no aparece, lo que faltan datos para ver, o lo
// que salió chico, no se dice.
function renderRelaciones(r, P, NV) {
  const R = r.relaciones;
  const T2 = P.rel;
  const lang = idioma === "en" ? "en" : "es";
  // En inglés los polos que usa el resto del programa van sin artículo
  // ("toward world"); en una frase entera necesitan el suyo.
  const REL_POL_EN = [
    ["the world", "the self"], ["the positive", "the negative"], ["expansion", "concentration"],
    ["attraction", "rejection"], ["activity", "rest"], ["gain", "loss"],
  ];
  const pol = lang === "en" ? REL_POL_EN : POLOS_ART.es;
  const intro = (txt) => `<div class="pro-item" style="font-size:0.72rem;color:var(--dim)">${txt}</div>`;
  const tag = (txt) => `<br><span class="pro-lag-tag">${txt}</span>`;
  const firme = (t) => !!t && t.estado === "confirmado" && relFin(t.efecto);
  const linea = (txt, num) =>
    `<div class="pro-item"><span class="pro-lag-desc">${txt}</span>${num ? tag(num) : ""}</div>`;
  const titulo = (txt) => `<div class="pro-item" style="border-left:none;padding-left:0"><strong>${txt}</strong></div>`;
  const rTxt = (v) => `r = ${v.toFixed(2)}`;
  const tieneLags = r.crossCorrs && r.crossCorrs.length > 0;

  let cuerpo = "";
  // Si todavía faltan días, lo dice la lista de lo que se desbloquea: acá
  // se repetía, y aparecía desde el primer día aunque no hubiera nada más.
  if (R && !R.insuficiente) {
    const conds = R.condicional || [];
    const condVale = (t) => firme(t) && relFin(t.ra) && relFin(t.rb) && Math.abs(t.ra - t.rb) >= REL_VER_DIF;
    const dosR = (t) => `${t.ra.toFixed(2)} / ${t.rb.toFixed(2)}`;

    // ── Lo que pensás y lo que sentís ──
    // Va primero porque es la pregunta central del método; el criterio para
    // mostrarla es el de cualquier otro par. Si C2 y F2 entran en un grupo
    // con otra variable, lo que va primero es ese grupo: decir la relación
    // sola y después otra vez dentro del grupo sería repetirla.
    const pares = (R.matriz || []).filter((t) => firme(t) && Math.abs(t.efecto) >= REL_VER_R);
    const { grupos, sueltos } = relGrupos(pares);
    const lineaGrupo = (g) => {
      const rs = g.ts.map((t) => Math.abs(t.efecto));
      return linea(T2.grupo(g.vs.map((v, k) => pol[v][g.s[k] > 0 ? 0 : 1])),
        `${g.vs.map((v) => REL_NOM[v]).join("–")} · r = ${Math.min(...rs).toFixed(2)}–${Math.max(...rs).toFixed(2)}`);
    };
    const grupoC2F2 = grupos.find((g) => g.vs.includes(1) && g.vs.includes(3));
    let b1 = "";
    const md = (R.matriz || []).find((t) => t.i === 1 && t.j === 3);
    const ev = conds.find((x) => x.nombre === "C2F2|evento");
    if (grupoC2F2) {
      b1 += lineaGrupo(grupoC2F2);
      if (condVale(ev)) b1 += linea(T2.condicional("C2F2|evento", ev.ra, ev.rb), dosR(ev));
    } else if (firme(md) && Math.abs(md.efecto) >= REL_VER_R) {
      let txt = (md.efecto > 0 ? T2.c2f2MismoDia : T2.c2f2MismoDiaNeg)(T2.fuerza(md.efecto)) + ` ${T2.c2f2Estable}`;
      if (condVale(ev)) txt += ` ${T2.c2f2Evento(ev.ra, ev.rb)}`;
      b1 += linea(txt, rTxt(md.efecto));
    } else if (condVale(ev)) {
      // Pueden ir juntos solo cuando pasa algo y no en el conjunto: se dice
      // igual, aunque no haya relación general que mostrar.
      b1 += linea(T2.condicional("C2F2|evento", ev.ra, ev.rb), dosR(ev));
    }
    if (b1) cuerpo += titulo(T2.c2f2Titulo) + b1;

    // ── Relaciones del mismo día ──
    // Todo lo que va con una misma primera variable, en un solo párrafo: el
    // grupo que empieza por ella, si hay, y los pares sueltos que empiezan por
    // ella. En el orden de la relación más fuerte.
    let b2 = "";
    const otros = sueltos.filter((t) => !(t.i === 1 && t.j === 3)) // C2–F2 tiene su línea arriba
      .sort((x, y) => Math.abs(y.efecto) - Math.abs(x.efecto));
    const porPrimera = new Map();
    const parrafo = (v) => { if (!porPrimera.has(v)) porPrimera.set(v, { grupo: null, pares: [] }); return porPrimera.get(v); };
    for (const g of grupos) if (g !== grupoC2F2) parrafo(g.vs[0]).grupo = g;
    for (const t of otros) parrafo(t.i).pares.push(t);
    const fuerzaDe = (x) => Math.max(x.grupo ? x.grupo.fuerza : 0, ...x.pares.map((t) => Math.abs(t.efecto)));
    for (const [v, x] of [...porPrimera.entries()].sort((a, b) => fuerzaDe(b[1]) - fuerzaDe(a[1]))) {
      const poloDe = (t) => pol[t.j][t.efecto > 0 ? 0 : 1];
      const ocultos = x.pares.filter((t) => relFin(t.rCrudo) && Math.abs(t.rCrudo) < REL_VER_OCULTA);
      const frases = [], nums = [];
      if (x.grupo) {
        const g = x.grupo, rs = g.ts.map((t) => Math.abs(t.efecto));
        frases.push(T2.grupo(g.vs.map((w, k) => pol[w][g.s[k] > 0 ? 0 : 1])));
        nums.push(`${g.vs.map((w) => REL_NOM[w]).join("–")} · r = ${Math.min(...rs).toFixed(2)}–${Math.max(...rs).toFixed(2)}`);
        if (x.pares.length) frases.push(T2.tambien(x.pares.map(poloDe)));
      } else if (x.pares.length) {
        frases.push(T2.linea(pol[v][0], x.pares.map(poloDe)));
      }
      if (ocultos.length) frases.push(x.pares.length === 1 && !x.grupo ? T2.oculta : T2.ocultaDe(ocultos.map(poloDe)));
      for (const t of x.pares) nums.push(`${REL_NOM[t.i]}–${REL_NOM[t.j]} · ${rTxt(t.efecto)}`);
      b2 += linea(frases.join(" "), nums.join(" · "));
    }
    if (b2) cuerpo += titulo(b1 ? T2.otrasTitulo : T2.mismoDiaTitulo) + b2;

    // ── Los días con una pérdida o una ganancia ──
    // Una sola frase para las cuatro variables y los dos signos: una pérdida
    // puede venir con pensamientos más positivos, y eso también se dice. Son
    // asociaciones del mismo día: no se sabe qué vino primero.
    // Todo lo de un mismo acontecimiento en un solo párrafo: hacia dónde vas
    // esos días, las tendencias, qué se mueve más y qué vuelve antes.
    let b3 = "";
    const tri = (R.triangulo && R.triangulo.efectos) || [];
    const nDe = (g) => (R.triangulo && R.triangulo.n ? R.triangulo.n[g] : 0);
    const nomEv = (g) => (g === "perdida" ? T2.perdida : T2.ganancia);
    const quienes = tri.filter((x) => x.tipo === "quienMas" && firme(x) && Math.abs(x.efecto) >= REL_VER_D);
    const rec = R.recuperacion;
    const recVale = rec && firme(rec.prueba) && Math.abs(rec.prueba.efecto) >= REL_VER_REC;
    for (const g of ["perdida", "ganancia"]) {
      const frases = [], nums = [];
      const delGrupo = tri.filter((x) => x.tipo === "triangulo" && x.grupo === g && REL_NOM.indexOf(x.v) >= 0 &&
        relFin(x.efecto) && Math.abs(x.efecto) >= REL_VER_D);
      const firmes = delGrupo.filter(firme).sort((a, b) => Math.abs(b.efecto) - Math.abs(a.efecto));
      if (firmes.length) {
        frases.push(T2.reaccion(nomEv(g), firmes.map((t) => pol[REL_NOM.indexOf(t.v)][t.efecto > 0 ? 0 : 1])));
        nums.push(`${firmes.map((t) => t.v).join(" · ")} · ${T2.diasCon(nDe(g), nomEv(g))}`);
      }
      // Tendencias: la única cosa sin confirmar que se muestra, y con
      // condiciones. Solo cuando ya hay una reacción confirmada ante ese
      // mismo tipo de acontecimiento (sin eso, de 2.000 historiales sin
      // ninguna relación, 15 de cada 100 mostraban una "tendencia" inventada
      // por el azar; con la condición, 1 en 2.000), y
      // solo las que tienen tamaño, p nominal bajo 0,05 y el mismo signo en
      // las dos mitades. Van todas en una línea.
      const tend = !firmes.length ? [] : delGrupo.filter((t) => t.estado === "exploratorio" &&
        (t.mitades || []).every((m) => relFin(m) && Math.sign(m) === Math.sign(t.efecto)))
        .sort((a, b) => Math.abs(b.efecto) - Math.abs(a.efecto));
      if (tend.length) {
        frases.push(T2.tendencia(tend.map((t) => pol[REL_NOM.indexOf(t.v)][t.efecto > 0 ? 0 : 1])));
        nums.push((nums.length ? "/ " : "") + tend.map((t) => t.v).join(" · "));
      }
      for (const q of quienes.filter((x) => x.grupo === g)) frases.push((q.efecto > 0 ? T2.quienMasSiente : T2.quienMasPiensa)(nomEv(g)));
      if (g === "perdida" && recVale) frases.push(rec.prueba.efecto > 0 ? T2.recuperaPiensa : T2.recuperaSiente);
      if (frases.length) b3 += linea(frases.join(" "), nums.join(" "));
    }
    if (b3) cuerpo += titulo(T2.eventosTitulo) + b3;

    // ── De un día al siguiente ──
    const dirs = [];
    for (const d of R.direccion || []) {
      for (const t of [d.ab, d.ba]) if (firme(t) && Math.abs(t.efecto) >= REL_VER_LAG) dirs.push(t);
    }
    dirs.sort((a, b) => Math.abs(b.efecto) - Math.abs(a.efecto));
    if (dirs.length) {
      cuerpo += titulo(T2.dirTitulo);
      const porX = new Map();
      for (const t of dirs) { if (!porX.has(t.x)) porX.set(t.x, []); porX.get(t.x).push(t); }
      for (const [x, ts] of porX) {
        cuerpo += linea(T2.dirLinea(pol[x][0], ts.map((t) => pol[t.y][t.efecto > 0 ? 0 : 1])),
          ts.map((t) => `${REL_NOM[t.x]} → ${REL_NOM[t.y]} · ${rTxt(t.efecto)}`).join(" · "));
      }
    }

    // ── Más allá de la correlación ──
    let b4 = "";
    const porA = new Map();
    for (const t of (R.intensidad || []).filter((t) => firme(t) && Math.abs(t.efecto) >= REL_VER_R)) {
      if (!porA.has(t.a)) porA.set(t.a, []);
      porA.get(t.a).push(t);
    }
    for (const [a, ts] of porA) {
      b4 += linea(T2.intensidad(T2.intA[a], ts.map((t) => ({ b: T2.intB[t.b], r: t.efecto }))), ts.map((t) => rTxt(t.efecto)).join(" · "));
    }
    for (const t of conds) {
      if (t.nombre === "C2F2|evento") continue; // va con lo que pensás y lo que sentís
      if (t.tipo === "interaccion") {
        if (firme(t) && Math.abs(t.efecto) >= REL_VER_INTER) b4 += linea(T2.interaccion(t.efecto));
        continue;
      }
      if (!condVale(t)) continue;
      const txt = T2.condicional(t.nombre, t.ra, t.rb);
      if (txt) b4 += linea(txt, dosR(t));
    }
    const des = R.c2f2 && R.c2f2.desacoples && R.c2f2.desacoples.prueba;
    if (firme(des) && Math.abs(des.efecto) >= REL_VER_DESAC) {
      b4 += linea(T2.desacople(des.pEv, des.pNo),
        `${Math.round(des.pEv * 100)}% / ${Math.round(des.pNo * 100)}%`);
    }
    // Curvas: solo las que tienen el pico o el valle adentro de los datos, y
    // con una diferencia que se note entre el medio y los extremos.
    const POLO_Y = { C2: 1, F2: 3, M2: 5 };
    const porXc = new Map();
    for (const t of (R.noLineal || []).filter(firme)) {
      if (t.forma !== "∩" && t.forma !== "U") continue;
      if (!relFin(t.magnitud) || Math.abs(t.magnitud) < REL_VER_CURVA) continue;
      const vy = POLO_Y[t.y];
      if (vy === undefined) continue;
      if (!porXc.has(t.x)) porXc.set(t.x, []);
      porXc.get(t.x).push(pol[vy][t.magnitud > 0 ? 0 : 1]);
    }
    for (const [x, polos] of porXc) b4 += linea(T2.noLineal(x, polos));
    // Rachas: más movimiento hacia el otro polo después de las largas que
    // después de las cortas, y por debajo de lo que el ritmo hacía esperar.
    for (const t of (R.acumulacion || []).filter((x) => firme(x) && relFin(x.v) && x.efecto <= -REL_VER_RACHA &&
      (!relFin(x.trasLargas) || x.trasLargas < 0))) {
      const [pA, pB] = t.signo > 0 ? [pol[t.v][0], pol[t.v][1]] : [pol[t.v][1], pol[t.v][0]];
      b4 += linea(T2.rachaSi(pA, pB), `${REL_NOM[t.v]} · ${T2.rachas(t.nRachas, t.nCortas)}`);
    }
    if (b4) cuerpo += titulo(T2.segundoTitulo) + b4;
  }

  // ── Relaciones con días de diferencia (el detector de siempre) ──
  if (tieneLags) {
    if (cuerpo) cuerpo += titulo(T2.lagTitulo);
    cuerpo += intro(P.introRelaciones);
    // Un párrafo por variable que se mueve primero.
    const porSrc = new Map();
    for (const cc of r.crossCorrs) { if (!porSrc.has(cc.src)) porSrc.set(cc.src, []); porSrc.get(cc.src).push(cc); }
    for (const [src, ccs] of porSrc) {
      const sig = ccs.map((cc) => ({ dst: NV[cc.dst], lag: cc.lag === 1 ? P.relDiaSig : P.relDiasDesp(cc.lag), dir: cc.r > 0 ? P.relMismaDir : P.relOpuesta }));
      cuerpo += `<div class="pro-item">`;
      cuerpo += `<span class="pro-lag-tag">${ccs.map((cc) => `${cc.desc} · lag ${cc.lag}d · r=${cc.r}`).join(" / ")}</span>`;
      cuerpo += `<br><span class="pro-lag-desc">${ccs.length === 1 ? P.relLinea(NV[src], sig[0].dst, sig[0].lag, sig[0].dir) : P.relLineaGrupo(NV[src], sig)}</span>`;
      cuerpo += `</div>`;
    }
  }

  // Nada que decir: la sección no aparece.
  if (!cuerpo) return "";

  let h = `<div class="pro-section"><div class="pro-title">${P.secRelaciones}</div>`;
  if (R && !R.insuficiente) h += intro(T2.intro);
  h += cuerpo;
  if (R && !R.insuficiente && R.familia) {
    h += `<details class="pro-item" style="font-size:0.66rem;color:var(--dim);border-left:none;padding-left:0">` +
      `<summary style="cursor:pointer">${T2.comoTitulo}</summary>${T2.comoLeer(R.familia.total)}</details>`;
  }
  h += "</div>";
  return h;
}

// Tu retrato en palabras. Sin números: cada frase sale de r.retrato, que ya
// decidió qué se puede decir.
function renderRetrato(r, P) {
  const R = r.retrato;
  if (!R) return "";
  const RT = P.ret;
  const etiq = (key, tipo) => (tipo === "cog" ? P.vocCogLabels[key] : tipo === "mat" ? P.vocMatLabels[key] : tipo === "fue" ? P.vocFueLabels[key] : sentLoc(key)) || key;
  const bloque = (titulo, frases) => {
    const t = frases.filter(Boolean).join(" ");
    return t ? `<div class="pro-item"><strong>${titulo}</strong> ${t}</div>` : "";
  };
  let h = "";
  const H = R.habitual;
  if (H) {
    const fr = [];
    if (H.sent && H.sent.length) {
      const arriba = H.sent.filter((x) => ["casiTodos", "mayoria", "muchos"].includes(x.nivel)).map((x) => ({ nivel: x.nivel, nombres: x.nombres.map(sentLoc) }));
      const de = (nivel) => { const x = H.sent.find((g) => g.nivel === nivel); return x ? x.nombres.map(sentLoc) : null; };
      const sentTxt = [arriba.length ? RT.sentFrecuentes(arriba, H.sentParcial) : "", RT.sentMenos(de("algunos"), de("pocos"), H.resto)].filter(Boolean).join(" ");
      if (sentTxt) fr.push((H.sentParcial ? RT.sentParcial : "") + sentTxt);
    }
    if (H.pos) fr.push(RT.pos[H.pos]);
    if (H.cog && H.cog.length) fr.push(RT.cog(H.cog.map((k) => P.vocCogLabels[k] || k)));
    h += bloque(RT.habitual, fr);
  }
  const S = R.semana;
  if (S) {
    const frasesDe = (L) => L.q.map((x) => RT.q[x.k][x.mas ? 0 : 1]).filter(Boolean);
    const itemsDe = (L) => L.items.map((x) => etiq(x.key, x.tipo));
    const aTxt = RT.ladoA(RT.grupoDias(S.A), frasesDe(S.lados.A), itemsDe(S.lados.A));
    const fr = [aTxt, RT.ladoB(RT.grupoDias(S.B), frasesDe(S.lados.B), itemsDe(S.lados.B), !aTxt)];
    if (S.medio !== null && S.medio !== undefined) fr.push(RT.medio(RT.dias[S.medio], S.medioMas ? etiq(S.medioMas.key, S.medioMas.tipo) : null));
    if (S.posIgual) fr.push(RT.posIgual);
    h += bloque(RT.semana, fr);
  }
  const J = R.junto;
  if (J) {
    const fr = J.grupos.map((g) => RT.juntoFrase(etiq(g.a, g.tipoA), g.partes.map((p) => ({ b: etiq(p.b, p.tipoB), como: p.como }))));
    const POL = idioma === "en" ? [["the world", "the self"], ["the positive", "the negative"], ["expansion", "concentration"], ["attraction", "rejection"], ["activity", "rest"], ["gain", "loss"]] : POLOS_ART.es;
    for (const x of J.reacciones) fr.push(P.rel.reaccion(x.g === "perdida" ? P.rel.perdida : P.rel.ganancia, x.polos.map((p) => POL[p.v][p.mas ? 0 : 1])));
    h += bloque(RT.junto, fr);
  }
  const C = R.cambio;
  if (C) {
    const n = (l) => l.map((x) => etiq(x.key, x.tipo));
    const fr = [];
    if (C.empieza.length) fr.push(RT.empieza(n(C.empieza)));
    if (C.deja.length) fr.push(RT.deja(n(C.deja)));
    if (C.mas.length) fr.push(RT.mas(n(C.mas)));
    if (C.menos.length) fr.push(RT.menos(n(C.menos)));
    if (C.cant && C.cant.length) fr.push(RT.cant(C.cant));
    // Al final: mira solo las 5 respuestas que más se anotan, así que puede
    // ser cierta junto con un cambio en otra. Primero sonaba a desmentida de
    // lo que venía después ("lo que más anotás es lo mismo… en la segunda
    // mitad empezás a anotar ideas de mejora propia"); al final cierra.
    if (C.igual) fr.push(RT.igual);
    h += bloque(RT.cambio, fr);
  }
  return h ? `<div class="pro-section"><div class="pro-title">${P.secRetrato}</div>${h}</div>` : "";
}

function mostrarResultadosPro(r) {
  const el = document.getElementById("pro-output");
  if (!el) return;
  const P = tpro();
  const NV = nombresVar();
  const intro = (txt) => `<div class="pro-item" style="font-size:0.72rem;color:var(--dim)">${txt}</div>`;

  // Desglose de cuadrantes de un grupo o fase: solo los presentes, tensos primero
  const lineaTension = (t) => {
    if (!t) return null;
    // Orden de lectura: tensos primero, luego coherentes
    const orden = ["expAvr", "conAtr", "expAtr", "conAvr"];
    const items = [];
    for (const k of orden) {
      const v = t.conteo[k];
      if (!v) continue;
      items.push(P.tensionItem(v, P.cuadrantes[k].nombre, items.length === 0));
    }
    if (items.length === 0) return P.tensionSinCuadrantes;
    // "A, B y C" — coma entre todos menos el último, que va con "y"
    const frase = items.length === 1
      ? items[0]
      : items.slice(0, -1).join(", ") + P.tensionUnion + items[items.length - 1];
    return P.tensionDesglose(frase);
  };

  let html = "";

  // ── Arranque en frío: con muy pocos días, explicar qué es esto en vez de
  // abrir con una lista de carencias. El primer contacto no debería ser un
  // aviso de que falta todo.
  if (r.n < 7) {
    html += `<div class="pro-section">`;
    html += `<div class="pro-item" style="font-size:0.78rem;line-height:1.7">${P.proArranque(r.n)}</div>`;
    html += "</div>";
  }

  // ── Aviso de baja variación (va primero: explica por qué falta lo demás) ──
  if (r.bajaVariacion) {
    const bv = r.bajaVariacion;
    html += `<div class="pro-section"><div class="pro-title">${P.secBajaVariacion}</div>`;
    html += `<div class="pro-item">${P.bajaVariacionTxt(bv.n, bv.pctConEstado)}</div>`;
    html += "</div>";
  }

  // ── Estados nombrados ──
  // ── Estado de hoy: es un cálculo de un solo día, se muestra desde el primer
  // registro. Va antes de la distribución de estados, que sí necesita historial.
  if (r.coherencia?.estadoHoy) {
    const e = r.coherencia.estadoHoy;
    const def = ESTADOS_DEF.find((d) => d.nombre === e.nombre);
    const loc = locEstado(def);
    html += `<div class="pro-section"><div class="pro-title">${P.secHoy}</div>`;
    const etiquetaHoy = loc ? `${loc.calif} (${loc.nombre})` : e.nombre;
    html += `<div class="pro-item"><strong>${etiquetaHoy}</strong> — ${loc?.desc || e.desc}</div>`;
    if (e.exceso) html += `<div class="pro-item pro-exceso">${P.enExceso} ${loc?.exceso || e.exceso}</div>`;
    if (e.tension?.fuerza) {
      const tf = e.tension.fuerza;
      const nom = P.cuadrantes[tf.cuadrante].nombre;
      const et = tf.nivel === "marcada" ? P.enTensionMarcada(nom) : P.enTension(nom);
      html += `<div class="pro-item pro-tension">${et} — ${P.tensionExplicaFuerza(tf.cuadrante)}</div>`;
    }
    html += "</div>";
  } else if (r.coherencia && r.n >= 1) {
    // Sin estado: decirlo explícitamente en vez de no mostrar nada. Antes,
    // desde el día 7, solo se decía si ningún día anterior tenía estado: si
    // otros lo tenían y el último era de transición, la sección desaparecía.
    html += `<div class="pro-section"><div class="pro-title">${P.secHoy}</div>`;
    html += `<div class="pro-item">${P.hoySinEstado}</div>`;
    html += "</div>";
  }

  if (r.coherencia?.estados?.length > 0) {
    const coh = r.coherencia;

    html += `<div class="pro-section"><div class="pro-title">${P.secEstados}</div>`;
    html += intro(P.introEstados);
    // Leyenda compacta: los 8 estados con sus 3 polos
    html += `<div class="pro-item" style="font-size:0.68rem;color:var(--dim);line-height:1.9">`;
    html += `<strong style="letter-spacing:0.1em">${P.leyendaTitulo}</strong><br>`;
    // Orden del ciclo, de Tierra a Montaña, en vez del orden interno.
    const ORDEN_LEYENDA = ["Tierra", "Trueno", "Fuego", "Lago", "Cielo", "Viento", "Agua", "Montaña"];
    const defsOrden = ORDEN_LEYENDA.map((n) => ESTADOS_DEF.find((e) => e.nombre === n)).filter(Boolean);
    for (const d of (defsOrden.length === ESTADOS_DEF.length ? defsOrden : ESTADOS_DEF)) {
      const l = locEstado(d);
      const polos = [
        d.c1 === "obj" ? P.ejeMundo : P.ejeVos,
        d.f1 === "exp" ? P.ejeExp : P.ejeCon,
        d.em === "pos" ? P.ejePos : P.ejeNeg,
      ].join(" + ");
      html += `<span style="color:var(--accent)">${l.nombre}</span> · ${l.calif} <span style="opacity:0.7">— ${polos}</span><br>`;
    }
    html += `</div>`;
    // Separador: arriba la referencia general (qué es cada estado),
    // abajo los datos propios de esta persona.
    html += `<div class="pro-separador"></div>`;
    // De más frecuente a menos: lo destacado arriba.
    for (const [nombre, count] of Object.entries(coh.conteo).sort((a, b) => b[1] - a[1])) {
      const pct = pctTxt(count, coh.n);
      const def = ESTADOS_DEF.find((e) => e.nombre === nombre);
      const loc = locEstado(def);
      const calif = loc ? `${loc.calif} (${loc.nombre})` : nombre;
      html += `<div class="pro-item"><strong>${calif}</strong> · ${count} ${count > 1 ? P.diaPlur : P.diaSing} (${pct}%)</div>`;
    }
    html += "</div>";

    const hayPredom = coh.rachaMax || coh.predominanteFrecuente;
    if (hayPredom) {
      html += `<div class="pro-section"><div class="pro-title">${P.secPredominante}</div>`;
      if (coh.rachaMax) {
        const def = ESTADOS_DEF.find((e) => e.nombre === coh.rachaMax.nombre);
        const loc = locEstado(def);
        const calif = loc ? `${loc.calif} (${loc.nombre})` : coh.rachaMax.nombre;
        html += `<div class="pro-item"><strong>${calif}</strong> · ${P.diasConsecutivos(coh.rachaMax.count)} — ${loc?.desc || ""}</div>`;
      }
      if (coh.predominanteFrecuente && (!coh.rachaMax || coh.predominanteFrecuente.nombre !== coh.rachaMax.nombre)) {
        const def = ESTADOS_DEF.find((e) => e.nombre === coh.predominanteFrecuente.nombre);
        const loc = locEstado(def);
        const calif = loc ? `${loc.calif} (${loc.nombre})` : coh.predominanteFrecuente.nombre;
        html += `<div class="pro-item"><strong>${calif}</strong> · ${coh.predominanteFrecuente.count} ${P.vecesSuf} — ${loc?.desc || ""}</div>`;
      }
      html += "</div>";
    }

  }

  // ── Movimientos recientes ──
  // Antes esto eran dos secciones, "tendencias" y "observaciones", organizadas
  // por método de cálculo. Una misma variable podía aparecer en tres líneas
  // distintas y se leía como repetición. Ahora se agrupa por VARIABLE: una
  // línea cada una, con todas las señales que tenga. Los tres cálculos siguen
  // siendo distintos (pendiente, escalón de nivel, nivel actual) y una sola
  // señal basta para que la variable aparezca — pero cuando coinciden, esa
  // convergencia queda visible en vez de repartida entre secciones.
  {
    const porVar = new Map();
    const anota = (v, tipo, dato) => {
      if (v === undefined || v === null) return;
      if (!porVar.has(v)) porVar.set(v, {});
      porVar.get(v)[tipo] = dato;
    };

    if (r.stlResultados) {
      for (const t of r.stlResultados) anota(t.v, "tendencia", t);
    }
    if (r.plantillas) {
      for (const t of r.plantillas) {
        if (!t || typeof t === "string" || t.k === "vacio") continue;
        if (t.k === "cpMedia") anota(t.v, "nivelCambio", t);
        else if (t.k === "cpVar") anota(t.v, "varCambio", t);
        else if (t.k === "delta") anota(t.v, "nivelActual", t);
      }
    }

    if (porVar.size > 0) {
      // Más señales primero: lo que varios cálculos confirman va arriba
      const filas = [...porVar.entries()]
        .map(([v, d]) => ({ v, d, nSenales: Object.keys(d).length }))
        .sort((a, b) => b.nSenales - a.nSenales || a.v - b.v);

      html += `<div class="pro-section"><div class="pro-title">${P.secMovimientos}</div>`;
      html += intro(P.introMovimientos);
      for (const { v, d, nSenales } of filas) {
        const partes = [];
        if (d.tendencia) {
          const te = d.tendencia;
          if (te.soloReversion && te.reversion) {
            // El movimiento real es el reciente; la tendencia suavizada ya
            // quedó atrás y nombrarla solo confunde.
            const rv = te.reversion;
            const subiendo = rv.hasta > rv.desde;
            partes.push(P.movReciente(subiendo ? P.tendAsc : P.tendDesc, rv.dias, rv.desde, rv.hasta));
          } else {
            const dirTxt = te.dir === "ascendente" ? P.tendAsc : P.tendDesc;
            partes.push(P.movTendencia(dirTxt, te.diasConsecutivos, te.delta));
            if (te.reversion) {
              const rv = te.reversion;
              partes.push(P.movReversion(rv.dias, rv.desde, rv.hasta));
            }
          }
        }
        if (d.nivelCambio) {
          partes.push(P.movNivelCambio(
            d.nivelCambio.dir === "+" ? P.obsSubio : P.obsBajo,
            P.obsCuando(d.nivelCambio.d),
          ));
        }
        if (d.varCambio) {
          partes.push(P.movVarCambio(d.varCambio.ratio, d.varCambio.dias, d.varCambio.cero));
        }
        if (d.nivelActual) {
          const signo = d.nivelActual.dir === "+" ? 1 : -1;
          partes.push(P.movNivelActual(haciaPoloTxt(v, signo * Number(d.nivelActual.pts))));
        }
        if (partes.length === 0) continue;
        // "a, b y c"
        const frase = partes.length === 1
          ? partes[0]
          : partes.slice(0, -1).join(", ") + P.movUnion + partes[partes.length - 1];
        const marca = nSenales >= 3 ? "◆ " : nSenales === 2 ? "◇ " : "";
        html += `<div class="pro-item">${marca}<strong>${NV[v]}</strong> — ${frase}.</div>`;
      }
      if (filas.some((f) => f.nSenales >= 2)) {
        html += `<div class="pro-item" style="font-size:0.72rem;color:var(--dim)">${P.movConvergencia}</div>`;
      }
      html += "</div>";
    } else if (r.n >= 14) {
      // Sin movimientos también se dice: con historial suficiente para verlos,
      // que no haya ninguno es un resultado.
      html += `<div class="pro-section"><div class="pro-title">${P.secMovimientos}</div>`;
      html += `<div class="pro-item">${P.movNinguno}</div></div>`;
    }
  }

  // ── Relaciones entre variables ──
  // Cómo se relacionan entre sí, no solo cuándo se repite cada una. Incluye,
  // al final, las relaciones con días de diferencia que ya buscaba el
  // detector de cruzadas.
  try {
    html += renderRelaciones(r, P, NV);
  } catch (e) {
    try { console.debug("[ciclos] relaciones: " + (e && e.message)); } catch {}
  }

  // ── Tus tipos de día (clustering) ──
  if (r.clustering) {
    const cl = r.clustering;
    html += `<div class="pro-section"><div class="pro-title">${P.secClustering}</div>`;
    html += intro(P.introClustering);

    // El día primero, con su etiqueta propia. Antes la sección arrancaba con
    // los grupos y la estrella, y se leía como si el nombre del grupo fuera
    // el del día.
    if (cl.hoy) {
      const h = cl.hoy;
      const f = r.fechas && r.fechas.length ? r.fechas[r.fechas.length - 1] : "";
      const fmt = (x) => `${x > 0 ? "+" : ""}${x}`;
      const [a1, a2, a3, a4, a5, a6] = h.perfil;
      html += `<div class="pro-item" style="border-left-color:var(--c1)">`;
      html += `<strong>${P.tuUltimoDia(f)}</strong> · ${h.etiqueta}`;
      html += `<br><span class="pro-lag-tag">C1 ${fmt(a1)} · C2 ${fmt(a2)} · F1 ${fmt(a3)} · F2 ${fmt(a4)} · M1 ${fmt(a5)} · M2 ${fmt(a6)}</span>`;
      html += `<span class="pro-lag-desc">`;
      const NVh = nombresVar();
      html += h.coincide
        ? P.hoyCoincide(h.grupo + 1)
        : P.hoyNoCoincide(h.grupo + 1,
            h.contrastes.length ? h.contrastes.map((d) => NVh[d]).join(" y ") : P.variasVariables);
      if (h.lejosDeTodos) html += " " + P.hoyLejos;
      html += "</span>";
      const cuantos = h.diasComoHoy === 1 ? P.hoyUnico(cl.n)
        : h.diasComoHoy <= Math.max(3, Math.round(cl.n * 0.02)) ? P.hoyRaro(h.diasComoHoy, cl.n)
        : P.hoyComun(h.diasComoHoy, cl.n);
      html += `<span class="pro-lag-desc" style="color:var(--accent);opacity:0.85">${cuantos}</span>`;
      html += `</div>`;
      html += `<div class="pro-separador"></div>`;
    }

    for (let k = 0; k < cl.clusters.length; k++) {
      const c = cl.clusters[k];
      const etiq = etiquetaPerfil(c.promedios, true);
      const esHoy = cl.clusterHoy === k;
      const pct = Math.round((c.count / cl.n) * 100);
      const [c1, c2, f1, f2, m1, m2] = c.promedios;
      const detalle = `C1 ${c1 > 0 ? "+" : ""}${c1} · C2 ${c2 > 0 ? "+" : ""}${c2} · F1 ${f1 > 0 ? "+" : ""}${f1} · F2 ${f2 > 0 ? "+" : ""}${f2} · M1 ${m1 > 0 ? "+" : ""}${m1} · M2 ${m2 > 0 ? "+" : ""}${m2}`;
      html += `<div class="pro-item">`;
      html += `<strong>${P.grupo} ${k + 1}${esHoy ? " ★" : ""}</strong> · ${etiq} · ${c.count} ${c.count !== 1 ? P.diaPlur : P.diaSing} (${pct}%)`;
      if (c.ultimos14 > 0) html += ` · <em>${P.enUltimos14(c.ultimos14)}</em>`;
      html += `<br><span class="pro-lag-tag">${detalle}</span>`;
      const ltc = lineaTension(c.tension);
      if (ltc) html += `<br><span class="pro-lag-tag" style="color:var(--accent);opacity:0.8">${ltc}</span>`;
      html += `</div>`;
    }
    if (cl.clusterHoy !== undefined) {
      html += `<div class="pro-item" style="font-size:0.72rem;color:var(--dim)">${P.notaEstrella}`;
      if (cl.K) html += `<br>${P.gruposElegidos(cl.K)}`;
      html += `</div>`;
    }
    html += "</div>";
  }

  // ── Precursores: solo lo que pasó la prueba (ver calcularPrecursores) ──
  if (r.precursores && r.precursores.objetivos && r.precursores.objetivos.length) {
    html += `<div class="pro-section"><div class="pro-title">${P.secPrecursores}</div>`;
    html += intro(P.introPrecursores(PREC_HASTA));
    for (const o of r.precursores.objetivos) {
      const titulo = o.id ? P.precObjetivos[o.id] : o.titulo;
      html += `<div class="pro-item" style="margin-top:0.5rem"><strong>${titulo}</strong> <span class="pro-lag-tag">${P.precDias(o.nExtremos, o.nEpisodios)}</span>`;
      for (const h of o.hallazgos || []) {
        const tramo = P.precTramo(h.tramo || PREC_TRAMOS[0]);
        html += `<br><span class="pro-lag-tag">${P.precHallazgo(NV[h.v], haciaPoloTxt(h.v, h.diff), tramo)}</span>`;
      }
      if (o.sueno && relFin(o.sueno.diff)) {
        const tramo = P.precTramo(o.sueno.tramo || PREC_TRAMOS[0]);
        html += `<br><span class="pro-lag-tag">${P.precSueno(Math.abs(o.sueno.diff).toFixed(1), o.sueno.diff < 0, tramo)}</span>`;
      }
      // Posibles precursores: en una sola línea, y solo junto a uno confirmado.
      if (o.tendencias && o.tendencias.length) {
        const partes = o.tendencias.map((t) => P.precHallazgo(NV[t.v], haciaPoloTxt(t.v, t.diff), P.precTramo(t.tramo)));
        html += `<br><span class="pro-lag-tag" style="opacity:0.75">${P.precTendencia(partes)}</span>`;
      }
      html += `</div>`;
    }
    html += "</div>";
  } else if (r.precursoresAvance) {
    // Sin precursores todavía: cuánto lleva juntado y cuánto falta.
    const a = r.precursoresAvance;
    html += `<div class="pro-section"><div class="pro-title">${P.secPrecursores}</div>`;
    html += `<div class="pro-item"><span class="pro-lag-tag">${P.precAvance(a.episodios, P.precObjetivos[a.id])}</span></div>`;
    html += "</div>";
  }

  // ── Fases (HMM) ──
  if (r.hmm) {
    const h = r.hmm;
    const diasSem = idioma === "en"
      ? ["sun", "mon", "tue", "wed", "thu", "fri", "sat"]
      : ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
    html += `<div class="pro-section"><div class="pro-title">${P.secHmm}</div>`;
    html += intro(P.introHmm(h.K));

    for (const reg of h.regimenes) {
      const esHoy = h.regimenHoy === reg.k;
      // reg.etiqueta ya trae el desempate por amplitud y el aviso de pasaje:
      // recalcularla acá con etiquetaPerfil los perdía y devolvía el
      // "intensidad media" que no distinguía una fase de otra.
      const etiq = reg.etiqueta || etiquetaPerfil(reg.perfil, true);
      const [c1, c2, f1, f2, m1, m2] = reg.perfil;
      const fmt = (x) => `${x > 0 ? "+" : ""}${x}`;
      html += `<div class="pro-item">`;
      html += `<strong>${P.regimen} ${reg.k + 1}${esHoy ? " ★" : ""}</strong> · ${etiq}`;
      if (reg.diasSemana && reg.diasSemana.length) {
        html += `<br><span style="color:var(--accent);opacity:0.85">${P.faseDias(reg.diasSemana.map((d) => P.diasSemanaLargo[d]))}</span>`;
      }
      html += `<br><span class="pro-lag-tag">${reg.dias} ${P.diaPlur} (${reg.pctTxt ?? reg.pct}%) · ${P.duraTipico(reg.duracionMedia.toFixed(1), reg.duracionMax)} · C1 ${fmt(c1)} · C2 ${fmt(c2)} · F1 ${fmt(f1)} · F2 ${fmt(f2)} · M1 ${fmt(m1)} · M2 ${fmt(m2)}</span>`;
      const ltf = lineaTension(reg.tension);
      if (ltf) html += `<br><span class="pro-lag-tag" style="color:var(--accent);opacity:0.8">${ltf}</span>`;
      html += `</div>`;
    }

    html += `<div class="pro-item"><span class="pro-lag-tag">${P.transTipicas}</span><span class="pro-lag-desc">`;
    const flechas = [];
    for (let i = 0; i < h.K; i++) {
      // Una fila sin transiciones entre días seguidos no tiene porcentaje que
      // mostrar: lo que había ahí era el 1/K de relleno.
      if ((h.transObs || [])[i] !== undefined && h.transObs[i] < 8) continue;
      let mejorJ = -1, mejorP = 0;
      for (let j = 0; j < h.K; j++) {
        if (j !== i && h.transiciones[i][j] > mejorP) { mejorP = h.transiciones[i][j]; mejorJ = j; }
      }
      flechas.push(P.transLinea(i + 1, (h.transiciones[i][i] * 100).toFixed(0), mejorJ + 1, (mejorP * 100).toFixed(0)));
    }
    html += (flechas.length ? flechas.join(" · ") : P.sinTransiciones) + `</span></div>`;

    const probs = !h.probManiana
      ? null
      : h.probManiana
      .map((p, j) => ({ j, p }))
      .sort((a, b) => b.p - a.p)
      .filter((x) => x.p >= 0.05)
      .map((x) => {
        const et = etiquetaPerfil(h.regimenes[x.j]?.perfil || [], false);
        const pref = idioma === "en" ? "P" : "F";
        return `<strong>${pref}${x.j + 1}</strong> ${(x.p * 100).toFixed(0)}%${et ? ` <span style="opacity:0.7">(${et})</span>` : ""}`;
      })
      .join(" · ");
    html += `<div class="pro-item">${
      probs
        ? P.hoyEnRegimen(h.regimenHoy + 1, probs)
        : P.hoyEnRegimenSinManiana(h.regimenHoy + 1)
    }</div>`;
    if (h.maniananaPorDia && r.fechas && r.fechas.length) {
      const fUlt = new Date(r.fechas[r.fechas.length - 1] + "T12:00:00");
      const dHoy = fUlt.getDay(), dMan = (dHoy + 1) % 7;
      html += `<div class="pro-item"><span class="pro-lag-tag">${P.maniananaPorDiaTxt(P.diasSemanaLargo[dHoy], P.diasSemanaLargo[dMan])}</span></div>`;
    }

    if (r.fechas && r.fechas.length >= 14) {
      const pref = idioma === "en" ? "P" : "F";
      const ult = h.path.slice(-14).map((k, i) => {
        const idx = h.path.length - 14 + i;
        const f = new Date(r.fechas[idx] + "T12:00:00");
        return `${diasSem[f.getDay()]}:<strong>${pref}${k + 1}</strong>`;
      }).join(" ");
      html += `<div class="pro-item"><span class="pro-lag-tag">${P.ultimos14dias}</span><span class="pro-lag-desc" style="font-family:monospace;font-size:0.68rem">${ult}</span></div>`;
    }
    html += "</div>";
  }

  // ── Vocabulario de tus días ──
  if (r.vocabulario) {
    const vb = r.vocabulario;
    html += `<div class="pro-section"><div class="pro-title">${P.secVocabulario}</div>`;
    // Antes de los 20 días solo está lo que se repite: la presentación no
    // promete lo que todavía no aparece.
    html += intro(vb.completo === false ? P.introVocabularioInicio : P.introVocabulario);

    for (const s of vb.inventario) {
      const maxDias = vb.inventario[0]?.dias || 1;
      const llenos = Math.max(1, Math.round((s.dias / maxDias) * 24));
      const barra = "▪".repeat(llenos);
      html += `<div class="pro-item"><span class="pro-lag-tag">${sentLoc(s.nombre)}</span> <span style="font-family:monospace;color:var(--c1)">${barra}</span> <span class="pro-lag-tag">${s.dias}d (${s.pctTxt ?? s.pct}%) · ${P.vocIntensidad} ${s.intMedia.toFixed(1)}</span></div>`;
    }
    if (vb.inventario.length > 0) {
      html += intro(P.vocDiversidad(vb.diversidad.toFixed(1)));
      html += intro(P.vocNotaPct);
    }

    if (vb.cruces.length > 0) {
      html += `<div class="pro-item" style="margin-top:0.5rem"><span class="pro-lag-tag">${P.vocJuntos}</span></div>`;
      if (vb.crucesPruebas) html += intro(P.vocNotaFiltro(vb.crucesPruebas, vb.crucesDescartados || 0));
      const etiq = (key, tipo) => (tipo === "cog" ? P.vocCogLabels[key] : tipo === "mat" ? P.vocMatLabels[key] : tipo === "fue" ? P.vocFueLabels[key] : sentLoc(key)) || key;
      const sujeto = (key, tipo, clase) => (clase === "int" ? P.vocSujetoInt(etiq(key, tipo)) : P.vocSujetos[key]);
      // Un párrafo por respuesta: todo lo que va con ella, junto, en el orden
      // de la relación más fuerte.
      const grupos = new Map();
      for (const c of vb.cruces) {
        const k = `${c.tipoA}:${c.a}`;
        if (!grupos.has(k)) grupos.set(k, { c, pares: [], invs: [], sems: [], cants: [], subens: [] });
        const g = grupos.get(k);
        if (c.tipo === "par") g.pares.push({ b: etiq(c.b, c.tipoB), juntos: c.juntos, dias: c.diasA });
        else if (c.tipo === "parInv") g.invs.push({ b: etiq(c.b, c.tipoB), juntos: c.juntos, dias: c.diasA });
        else if (c.tipo === "parSem") g.sems.push({ b: etiq(c.b, c.tipoB), con: c.con, sin: c.sin, mas: c.mas });
        else if (c.tipo === "cant") g.cants.push({ suj: sujeto(c.q, c.tipoQ, c.claseQ), con: c.con, sin: c.sin, sube: c.sube, unidad: c.tipoQ === "pct" ? "%" : "" });
        else if (c.tipo === "suben") g.subens.push({ sujA: sujeto(c.a, c.tipoA, c.claseA), suj: sujeto(c.b, c.tipoB, c.claseB), igual: c.igual, oculta: !!c.oculta });
      }
      for (const g of grupos.values()) {
        const txt = P.vocGrupo(etiq(g.c.a, g.c.tipoA), g);
        if (txt) html += `<div class="pro-item">${txt}</div>`;
      }
    }

    for (const e of vb.espejos) {
      const grado = P.vocGrado[e.grado] || P.vocGrado.bastante;
      let txt = typeof e === "string" ? e : (P.vocEspejos[e.id] ? P.vocEspejos[e.id](e.a, e.b, grado) : "");
      // Si no todos los días tienen las dos respuestas, se dice cuántos.
      if (txt && e.dias && e.dias < vb.n) txt += ` (${P.vocEspejoDias(e.dias)})`;
      if (txt) html += `<div class="pro-item"><em>${txt}</em></div>`;
    }

    if (vb.rarezas.length > 0) {
      const lista = vb.rarezas.map((s) => `${sentLoc(s.nombre)} (${s.dias})`).join(" · ");
      html += `<div class="pro-item"><span class="pro-lag-tag">${P.vocRarezas}</span><span class="pro-lag-desc">${lista}</span></div>`;
    }
    html += "</div>";
  }

  // ── Tensión: fuerza contra deseo ──
  if (r.tensiones) {
    const tn = r.tensiones;
    const pct = (x) => Math.round((x / tn.n) * 100);
    html += `<div class="pro-section"><div class="pro-title">${P.secTension}</div>`;
    // La tensión modifica al estado del día, así que conviene recordarlo acá:
    // antes había que volver a la sección de arriba para saber cuál era.
    if (r.coherencia?.estadoHoy) {
      const eT = r.coherencia.estadoHoy;
      const defT = ESTADOS_DEF.find((x) => x.nombre === eT.nombre);
      const locT = locEstado(defT);
      let linea = P.tensionEstadoHoy(locT?.nombre || eT.nombre);
      if (eT.tension?.fuerza) {
        const tf = eT.tension.fuerza;
        const nomC = P.cuadrantes[tf.cuadrante].nombre;
        linea += " · " + (tf.nivel === "marcada" ? P.enTensionMarcada(nomC) : P.enTension(nomC));
      } else {
        linea += " · " + P.tensionHoySin;
      }
      html += `<div class="pro-item">${linea}</div>`;
    } else if (r.coherencia) {
      // Día de transición: también hay que decirlo, o la sección arranca sin
      // contexto y no se sabe sobre qué día habla.
      html += `<div class="pro-item">${P.tensionEstadoHoy(P.tensionHoyTransicion)}</div>`;
    }
    html += intro(P.introTension);

    // Coherentes
    html += `<div class="pro-item" style="margin-top:0.4rem"><span class="pro-lag-tag">${P.tensionCoherentes}</span></div>`;
    for (const k of ["expAtr", "conAvr"]) {
      const c = P.cuadrantes[k];
      html += `<div class="pro-item">${P.tensionLinea(c.nombre, c.desc, tn.conteo[k], pct(tn.conteo[k]))}</div>`;
    }
    // Contradictorios
    html += `<div class="pro-item" style="margin-top:0.4rem"><span class="pro-lag-tag">${P.tensionContradictorios}</span></div>`;
    for (const k of ["expAvr", "conAtr"]) {
      const c = P.cuadrantes[k];
      html += `<div class="pro-item">${P.tensionLinea(c.nombre, c.desc, tn.conteo[k], pct(tn.conteo[k]))}</div>`;
    }

    if (tn.diasTensos > 0) {
      html += `<div class="pro-item">${P.tensionResumen(tn.diasTensos, tn.pctTensos, tn.magnitudMedia.toFixed(0))}`;
      html += ` <span class="pro-lag-tag">(${P.tensionNiveles(tn.niveles.leve, tn.niveles.marcada)})</span>`;
      if (tn.predominante) html += `<br>${P.tensionPredominante(P.cuadrantes[tn.predominante].nombre)}`;
      html += `</div>`;
    }
    html += "</div>";

    // Tensión de valencia (hecho vs juicio)
    if (tn.totalValencia > 0) {
      html += `<div class="pro-section"><div class="pro-title">${P.secTensionValencia}</div>`;
      html += intro(P.introTensionValencia);
      if (tn.valencia.gananciaMalPensada > 0)
        html += `<div class="pro-item">${P.valGananciaMal(tn.valencia.gananciaMalPensada)}</div>`;
      if (tn.valencia.perdidaBienPensada > 0)
        html += `<div class="pro-item">${P.valPerdidaBien(tn.valencia.perdidaBienPensada)}</div>`;
      html += "</div>";
    }
  }

  // ── Tu semana y la anterior ──
  if (r.semanaAnterior) {
    const S = r.semanaAnterior;
    const fila = (nombre, antes, ahora, extra = "") => `<div class="pro-item"><strong>${nombre}</strong> · ${antes} → ${ahora}${extra}</div>`;
    // Si un número sale de menos de 7 días de cada semana, se dice de cuántos.
    const cobertura = (x) => (x.dias < 7 ? ` (${P.semCobertura(x.dias)})` : "");
    html += `<div class="pro-section"><div class="pro-title">${P.secSemana}</div>`;
    html += intro(P.introSemana);
    if (!S.pos && !S.sueno && !(S.sent || []).length && !(S.otros || []).length) html += intro(P.semNinguno);
    if (S.pos) html += fila(P.semPos, P.semPct(S.pos.v[0]), P.semPct(S.pos.v[1]), cobertura(S.pos));
    if (S.sueno) html += fila(P.semSueno, P.semHoras(S.sueno.v[0]), P.semHoras(S.sueno.v[1]), cobertura(S.sueno));
    // Los sentimientos, sobre cuántos días con sentimientos, si son menos de 7:
    // "3 días → 3 días" se leía como 3 de 7, y eran 3 de 3.
    const de = S.diasSent < 7 ? S.diasSent : null;
    for (const s of S.sent || []) html += fila(sentLoc(s.nombre), P.semDias(s.dias[0], de), P.semDias(s.dias[1], de));
    // Lo que más cambió del resto de las respuestas.
    for (const o of S.otros || []) {
      if (o.tipo === "horas") html += fila(P.semOtros[o.clave], P.semHoras(o.v[0]), P.semHoras(o.v[1]), cobertura(o));
      else if (o.tipo === "pct") html += fila(P.semOtros[o.clave], P.semPct(o.v[0]), P.semPct(o.v[1]), cobertura(o));
      else if (o.tipo === "trio") html += fila(SEMANA_OTROS_TRIO.map((k) => P.semOtros[k]).join(" / "), P.semTrio(o.v[0]), P.semTrio(o.v[1]), cobertura(o));
      else {
        const nombre = (o.tipo === "cog" ? P.vocCogLabels : o.tipo === "fue" ? P.vocFueLabels : P.vocMatLabels)[o.clave] || o.clave, deO = o.dias < 7 ? o.dias : null;
        html += fila(nombre, P.semDias(o.d[0], deO), P.semDias(o.d[1], deO));
      }
    }
    html += "</div>";
  }

  // ── Predictibilidad: reloj vs clima ──
  if (r.predictibilidad) {
    html += `<div class="pro-section"><div class="pro-title">${P.secPredictibilidad}</div>`;
    html += intro(P.introPredictibilidad);
    // Las que no se pudieron medir van al final, sin barra ni porcentaje.
    const orden = [...r.predictibilidad].sort(
      (a, b) => (b.indice ?? -1) - (a.indice ?? -1),
    );
    for (const p of orden) {
      const nombreVar = p.v !== undefined ? NV[p.v] : p.variable;
      if (p.sinEvidencia || p.indice === null || p.indice === undefined) {
        // Ninguna ventana tenía observaciones en el horizonte evaluado.
        html += `<div class="pro-item"><span class="pro-lag-tag">${nombreVar}</span><br><em>${P.predSinEvidencia}</em></div>`;
        continue;
      }
      const llenos = Math.round(p.indice * 20);
      const barra = "█".repeat(llenos) + "░".repeat(20 - llenos);
      const etiq = p.etiquetaKey ? P.predEtiquetas[p.etiquetaKey] : p.etiqueta;
      // Con 0% la barra mentía: decía "cero predictibilidad" cuando lo que
      // pasa es que adivinar el día no le gana a suponer lo de siempre.
      const marca = p.sinVentaja
        ? `<em>${P.predSinVentaja}</em>`
        : `${(p.indice * 100).toFixed(0)}% · <em>${etiq}</em>`;
      html += `<div class="pro-item"><span class="pro-lag-tag">${nombreVar}</span><br><span style="font-family:monospace;letter-spacing:-1px">${barra}</span> ${marca}</div>`;
    }
    if (orden.some((p) => p.sinVentaja)) html += intro(P.predSinVentajaNota);
    html += "</div>";
  }

  // ── Diario ──
  if (r.diario && !r.diario.insuficiente) {
    const d = r.diario;
    const esc = (s) => String(s).replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]);
    html += `<div class="pro-section"><div class="pro-title">${P.secDiario}</div>`;
    html += intro(P.introDiario);
    html += `<div class="pro-item">${P.diarioLargo(d.nNotas, d.n, d.cobertura, d.largoMediano)}</div>`;

    if (d.sesgoIntensidad) {
      const txtSesgo = d.sesgoIntensidad === "intensos" ? P.diarioSesgoIntensos
        : d.sesgoIntensidad === "planos" ? P.diarioSesgoPlanos
        : P.diarioSesgoParejo;
      html += `<div class="pro-item">${txtSesgo}</div>`;
    }
    if (d.estadoMasEscrito) {
      const def = ESTADOS_DEF.find((x) => x.nombre === d.estadoMasEscrito.nombre);
      const loc = locEstado(def);
      html += `<div class="pro-item">${P.diarioEstado(
        loc?.nombre || d.estadoMasEscrito.nombre,
        Math.round(d.estadoMasEscrito.tasa * 100),
        d.estadoMasEscrito.lift.toFixed(1),
      )}</div>`;
    }

    if (d.concordancia) {
      const rr = d.concordancia.r;
      const txt = rr >= 0.35 ? P.diarioConcordanciaAlta(rr.toFixed(2))
        : rr <= -0.2 ? P.diarioConcordanciaInversa(rr.toFixed(2))
        : P.diarioConcordanciaBaja(rr.toFixed(2));
      html += `<div class="pro-item">${txt}</div>`;
      if (d.concordancia.todas) {
        // En palabras, no en coeficientes: un 0.48 no le dice nada a quien no
        // lee correlaciones. Mismos niveles que usa el informe, para que las
        // dos partes digan lo mismo de la misma manera.
        const lang = idioma === "en" ? "en" : "es";
        // "Va por su cuenta" pasa a significar exactamente lo que debe:
        // los datos no distinguen esta relación del cero.
        const nPares = d.concordancia.nPares;
        const vale = (r) => corrSeDistingue(r, nPares);
        const fuerzaConc = (r) => {
          if (!vale(r)) return P.corrNula;
          const a = Math.abs(r);
          if (a >= 0.6) return P.corrMuyFuerte;
          if (a >= 0.4) return P.corrClara;
          return P.corrDebil;
        };
        // Las variables con las que el tono no tiene relación no se listan:
        // decir de cuatro variables que "van por su cuenta" no informa nada.
        const acompanan = d.concordancia.todas.filter((x) => vale(x.r));
        if (acompanan.length) {
        html += `<div class="pro-item"><span class="pro-lag-tag">${P.diarioConcTodas}</span><br>`;
        html += acompanan
          .map((x) => {
            // Nunca "+/−" ni "en sentido inverso": en cuatro de las seis
            // variables ningún polo es el malo, así que un signo invita a
            // leer mal. Se nombra el polo hacia el que se inclina el día
            // cuando el tono de lo escrito sube.
            const pol = POLOS_ART[lang] && POLOS_ART[lang][x.v];
            const hacia = !vale(x.r) || !pol ? ""
              : `, ${P.corrHacia(x.r > 0 ? pol[0] : pol[1])}`;
            return `${NV[x.v]} — <strong>${fuerzaConc(x.r)}</strong>${hacia} <span style="opacity:0.55">(${x.r.toFixed(2)})</span>`;
          })
          .join("<br>");
        html += `</div>`;
        html += intro(P.diarioConcComoLeer);
        }
        if (d.concordancia.mejor && Math.abs(d.concordancia.mejor.r) >= 0.3) {
          html += `<div class="pro-item">${P.diarioConcMejor(NV[d.concordancia.mejor.v])}</div>`;
        }
      }
    }

    if (d.frecuentes) {
      html += `<div class="pro-item" style="margin-top:0.5rem"><span class="pro-lag-tag">${P.diarioFrecuentes}</span><br>`;
      html += d.frecuentes.map((f) => `${esc(f.palabra)} <span style="opacity:0.6">${f.n}</span>`).join(" · ");
      html += `</div>`;
    }

    if (d.vocabEstados) {
      for (const ve of d.vocabEstados) {
        const def = ESTADOS_DEF.find((x) => x.nombre === ve.estado);
        const loc = locEstado(def);
        html += `<div class="pro-item"><span class="pro-lag-tag">${P.diarioVocabEstado(loc?.nombre || ve.estado, ve.notas)}</span><br>`;
        html += ve.palabras.map(esc).join(" · ");
        html += `</div>`;
      }
    }

    if (d.vocabTension) {
      for (const vt of d.vocabTension) {
        const nom = P.cuadrantes[vt.cuadrante]?.nombre || vt.cuadrante;
        html += `<div class="pro-item"><span class="pro-lag-tag">${P.diarioVocabTension(nom, vt.notas)}</span><br>`;
        html += vt.palabras.map(esc).join(" · ");
        html += `</div>`;
      }
    }

    if (d.indicePalabras) {
      html += `<div class="pro-item" style="margin-top:0.5rem"><span class="pro-lag-tag">${P.diarioIndice}</span></div>`;
      for (const it of d.indicePalabras) {
        const desvio = haciaPoloTxt(it.top.v, it.top.delta);
        html += `<div class="pro-item">${P.diarioIndiceLinea(esc(it.palabra), it.n, NV[it.top.v], desvio)}</div>`;
      }
    }

    if (d.precursorasVacias) {
      html += intro(P.diarioPrecVacias(d.precursorasVacias.cobertura));
    }

    if (d.precursorasPorObjetivo) {
      html += `<div class="pro-item" style="margin-top:0.5rem"><span class="pro-lag-tag">${P.diarioFrecuentes === undefined ? "" : ""}${P.precursoresTitulo || ""}</span></div>`;
      for (const po of d.precursorasPorObjetivo) {
        const nomObj = P.precObjetivos[po.id] || po.id;
        html += `<div class="pro-item">${P.diarioPrecObj(nomObj, po.nDias)}: <strong>${po.palabras.map(esc).join(" · ")}</strong></div>`;
      }
      html += `<div class="pro-item"><span class="pro-lag-tag">${P.diarioPrecursorasNota}</span></div>`;
    }

    if (d.proximo) {
      const queTxt = {
        concordancia: P.diarioProxConcordancia,
        vocabulario: P.diarioProxVocabulario,
        precursoras: P.diarioProxPrecursoras,
      }[d.proximo.key];
      html += `<div class="pro-item" style="font-size:0.72rem;color:var(--dim)">${P.diarioProximo(queTxt, d.proximo.faltan)}</div>`;
    }

    if (d.precursoras) {
      html += `<div class="pro-item" style="margin-top:0.5rem">${P.diarioPrecursoras(d.precursoras.nDias)}<br>`;
      html += `<strong>${d.precursoras.palabras.map(esc).join(" · ")}</strong><br>`;
      html += `<span class="pro-lag-tag">${P.diarioPrecursorasNota}</span></div>`;
    }
    html += "</div>";
  } else if (r.diario && r.diario.insuficiente && r.diario.nNotas > 0) {
    html += `<div class="pro-section"><div class="pro-title">${P.secDiario}</div>`;
    html += `<div class="pro-item">${P.diarioPocas(r.diario.nNotas, DIARIO_MIN_META - r.diario.nNotas)}</div>`;
    html += "</div>";
  }

  // ── Se desbloquea con más días ──
  // Cada mínimo es el que usa el cálculo, no uno aparte: antes la lista decía
  // "relaciones entre variables: día 21" y el cálculo pedía 60, y no estaban
  // el retrato ni la predictibilidad. Las relaciones cuentan días anotados,
  // como su cálculo.
  const relAnotados = r.relaciones && r.relaciones.insuficiente && Number.isFinite(r.relaciones.anotados) ? r.relaciones.anotados : null;
  const proximos = [
    { key: "coherencia", min: 7 },
    { key: "vocabulario", min: VOCAB_MIN_INVENTARIO },
    { key: "predicciones", min: MIN_DIAS_PREDICCION },
    { key: "tension", min: 14 },
    { key: "semana", min: SEMANA_MIN_DIAS },
    { key: "retrato", min: RET_MIN_DIAS },
    { key: "crosscorr", min: 21 },
    { key: "predictibilidad", min: PRED_MIN_DIAS },
    { key: "stl", min: 30 },
    { key: "changepoints", min: 45 },
    { key: "relaciones", min: REL_MIN_DIAS, n: relAnotados, falta: !r.relaciones || !!r.relaciones.insuficiente },
    { key: "juntos", min: REL_MIN_DIAS },
    { key: "clustering", min: 60 },
    { key: "hmm", min: HMM_MIN_DIAS },
    { key: "variabilidad", min: CAMBIO_VAR_DIAS },
  ].map((p) => ({ ...p, n: p.n ?? r.n })).filter((p) => (p.falta ?? true) && p.n < p.min);
  if (proximos.length > 0) {
    html += `<div class="pro-section pro-pending"><div class="pro-title">${P.secDesbloqueo}</div>`;
    for (const p of proximos) {
      const pct = p.n / p.min;
      const llenos = Math.round(pct * 12);
      const barra = "▪".repeat(llenos) + "·".repeat(12 - llenos);
      html += `<div class="pro-item">${P.desbNombres[p.key]} <span class="pro-lag-tag" style="font-family:monospace">${barra}</span> ${P.desbProgreso(p.n, p.min)}</div>`;
    }
    html += "</div>";
  }

  // Al final, el retrato: la conclusión de todo lo anterior.
  const ret = renderRetrato(r, P);
  if (ret) html += ret;

  el.innerHTML = html;
}

function abrirAnalisisPro() {
  const modal = document.getElementById("modal-pro");
  if (modal) {
    modal.style.display = "block";
    correrAnalisisPro();
  }
}

function cerrarAnalisisPro() {
  const modal = document.getElementById("modal-pro");
  if (modal) modal.style.display = "none";
}


// ══════════════════════════════════════════════════════════════════════════
// INFORME DE PERÍODO
// Dos lectores, dos lenguajes. El mismo motor produce ambos:
//  · "usuario":   habla en el idioma en que la persona registró — estados,
//                 tensiones con sus nombres, movimientos. Para releerse.
//  · "clinico":   habla en el idioma del profesional — constructos estándar,
//                 sin trigramas, diario excluido salvo pedido explícito.
//                 Para llevar a sesión.
// Sale como HTML autocontenido: se abre en cualquier navegador, se imprime a
// PDF desde ahí. Nada sale del dispositivo hasta que la persona lo comparte.
// ══════════════════════════════════════════════════════════════════════════

// Nombres de los dos polos de cada variable. En los gráficos el signo es una
// convención necesaria (hay que poner algo arriba y algo abajo), pero en un
// informe "−42" se lee como déficit, y en cuatro de las seis variables ningún
// polo es peor que el otro: sujeto no es peor que objeto, ni descanso peor que
// actividad. Nombrando el polo desaparece esa lectura falsa.
const POLOS = {
  es: [
    ["objeto", "sujeto"],
    ["positivo", "negativo"],
    ["expansión", "concentración"],
    ["atracción", "rechazo"],
    ["actividad", "descanso"],
    ["ganancia", "pérdida"],
  ],
  en: [
    ["world", "self"],
    ["positive", "negative"],
    ["expansion", "concentration"],
    ["attraction", "rejection"],
    ["activity", "rest"],
    ["gain", "loss"],
  ],
};

// Los mismos polos con artículo, para las frases donde el polo va solo
// ("hacia la atracción") y no detrás de un número ("22 más hacia objeto").
const POLOS_ART = {
  es: [
    ["el objeto", "el sujeto"],
    ["lo positivo", "lo negativo"],
    ["la expansión", "la concentración"],
    ["la atracción", "el rechazo"],
    ["la actividad", "el descanso"],
    ["la ganancia", "la pérdida"],
  ],
  en: POLOS.en,
};

const CONSTRUCTOS = {
  es: [
    ["conciencia (sujeto ↔ objeto)", "atención autoenfocada vs. orientada al mundo"],
    ["pensamientos", "valencia cognitiva · pensamientos automáticos"],
    ["fuerza (expansión ↔ concentración)", "activación vs. inhibición conductual (BAS/BIS)"],
    ["curva emocional (atracción ↔ rechazo)", "valencia afectiva · afecto central"],
    ["actividad ↔ descanso", "nivel de activación conductual"],
    ["ganancias ↔ pérdidas", "eventos vitales positivos/negativos"],
  ],
  en: [
    ["awareness (self ↔ world)", "self-focused vs. world-focused attention"],
    ["thoughts", "cognitive valence · automatic thoughts"],
    ["force (expansion ↔ concentration)", "behavioral activation vs. inhibition (BAS/BIS)"],
    ["emotional curve (attraction ↔ rejection)", "affective valence · core affect"],
    ["activity ↔ rest", "behavioral activation level"],
    ["gains ↔ losses", "positive/negative life events"],
  ],
};

// Describe un desvío nombrando el polo, no el signo. "+16" no dice nada por sí
// solo y "por encima" sugiere que un lado es mejor; "16 más hacia objeto" dice
// exactamente qué pasó sin cargar juicio. Vale para las seis variables: en
// cuatro de ellas ningún polo es preferible al otro.
function haciaPoloTxt(v, dif, lang) {
  const L = lang || (idioma === "en" ? "en" : "es");
  const P = POLOS[L] ? POLOS[L][v] : null;
  const mag = Math.abs(Math.round(dif));
  if (!P) return `${dif > 0 ? "+" : ""}${Math.round(dif)}`;
  if (mag < 2) return L === "en" ? "no shift" : "sin desplazamiento";
  const polo = dif > 0 ? P[0] : P[1];
  return L === "en" ? `${mag} more toward ${polo}` : `${mag} más hacia ${polo}`;
}

function generarInforme(registrosTodos, modo, opts) {
  const dias = opts?.dias || 0;           // 0 = todo el historial
  const lang = idioma === "en" ? "en" : "es";
  const P = TPRO[lang];
  const I = TINFORME[lang];
  const esc = (s) => String(s ?? "").replace(/[<>&]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c]);

  let regs = registrosTodos.filter((r) => r.tipo === "dia").slice();
  regs.sort((a, b) => new Date(a.ts) - new Date(b.ts));
  // "Últimos 30 días" son 30 días de calendario, no las últimas 30
  // anotaciones. Con registros semanales, un informe de 30 días abarcaba 204
  // días y lo presentaba como un mes.
  if (dias > 0 && regs.length) {
    const fUlt = localDateFromTs(regs[regs.length - 1].ts);
    const desde = new Date(fUlt);
    desde.setDate(desde.getDate() - (dias - 1));
    regs = regs.filter((r) => localDateFromTs(r.ts) >= desde);
  }
  const n = regs.length;
  if (n < 7) return null;

  const scores = calcularScores(regs);
  const fechas = regs.map((r) => localDateFromTs(r.ts));
  // Qué registros caen en los últimos 14 días de calendario del informe.
  const ventanaUlt14 = (() => {
    if (!fechas.length) return null;
    const corte = new Date(fechas[fechas.length - 1]);
    corte.setDate(corte.getDate() - 13);
    const idx = [];
    fechas.forEach((f, i) => { if (f >= corte) idx.push(i); });
    return idx;
  })();
  const desde = fechas[0].toLocaleDateString(lang === "en" ? "en-US" : "es-AR");
  const hasta = fechas[n - 1].toLocaleDateString(lang === "en" ? "en-US" : "es-AR");
  const NV = nombresVar();
  const fmt = (x) => (x > 0 ? "+" : "") + Math.round(x);
  const sd = (a) => { const m = mean(a); return Math.sqrt(mean(a.map((x) => (x - m) ** 2))); };

  let h = "";
  const sec = (titulo) => { h += `<h2>${esc(titulo)}</h2>`; };
  const p = (txt) => { h += `<p>${txt}</p>`; };

  // ── Encabezado ──
  h += `<h1>${esc(modo === "clinico" ? I.tituloClinico : I.tituloUsuario)}</h1>`;
  p(`${esc(I.periodo)}: <strong>${desde} → ${hasta}</strong> · ${n} ${esc(I.diasRegistrados)}`);
  if (modo === "clinico") p(`<em>${esc(I.notaClinica)}</em>`);

  // ── Variables ──
  sec(modo === "clinico" ? I.secVariablesClin : I.secVariablesUsr);
  // Cada valor se expresa como "N hacia <polo>", nunca como número con signo.
  const haciaPolo = (v, x) => {
    const [pos, neg] = POLOS[lang][v];
    const mag = Math.abs(Math.round(x));
    if (mag < 3) return I.centrado;
    return I.hacia(mag, x > 0 ? pos : neg);
  };
  h += `<table><tr><th>${esc(I.variable)}</th>${modo === "clinico" ? `<th>${esc(I.constructo)}</th>` : ""}<th>${esc(I.predominio)}</th><th>${esc(I.balanceDias)}</th><th>${esc(I.ultimos14)}</th></tr>`;
  for (let v = 0; v < 6; v++) {
    const s = scores[v];
    const mu = mean(s);
    // Igual acá: los últimos 14 días del calendario, no las últimas 14
    // anotaciones. Si en esos 14 días no hay nada anotado, no hay columna.
    const ult14 = ventanaUlt14 ? ventanaUlt14.map((i) => s[i]) : s.slice(-14);
    const rec = ult14.length ? mean(ult14) : null;
    const [pPos, pNeg] = POLOS[lang][v];
    const nPos = s.filter((x) => x > 3).length;
    const nNeg = s.filter((x) => x < -3).length;
    const pct = (k) => Math.round((k / n) * 100);
    const balance = `${pct(nPos)}% ${esc(pPos)} · ${pct(nNeg)}% ${esc(pNeg)}`;
    const z = rec !== null && sd(s) > 0 ? (rec - mu) / sd(s) : 0;
    const tag = rec === null
      ? I.sinDatosUlt14
      : Math.abs(z) < 0.5
      ? I.enNorma
      : I.masHacia(z > 0 ? pPos : pNeg);
    h += `<tr><td>${esc(NV[v])}</td>${modo === "clinico" ? `<td class="dim">${esc(CONSTRUCTOS[lang][v][1])}</td>` : ""}<td>${esc(haciaPolo(v, mu))}</td><td class="dim">${balance}</td><td>${esc(tag)}</td></tr>`;
  }
  h += `</table>`;
  p(`<span class="dim">${esc(I.notaEscala)}</span>`);

  // ── Sueño ──
  // Una noche de cero horas es una observación, y de las más informativas.
  // El filtro `> 0` la tiraba junto con los días sin contestar: con un
  // historial que alterna 8h y 0h, el informe decía "promedio 8h, rango 8–8"
  // cuando el promedio real es 4h.
  const suenos = regs.map((r) => horasValidas(r.sueno)).filter((x) => x !== null);
  if (suenos.length >= 7) {
    sec(I.secSueno);
    const muS = mean(suenos);
    const cortas = suenos.filter((x) => x < muS - 1).length;
    p(`${esc(I.suenoMedio)}: <strong>${muS.toFixed(1)}h</strong> · ${esc(I.suenoRango)}: ${Math.min(...suenos).toFixed(1)}–${Math.max(...suenos).toFixed(1)}h · ${cortas} ${esc(I.nochesCortas)}`);
  }

  // ── Eventos (M2) ──
  const riesgo = calcularRiesgoM2(scores[5]);
  if (riesgo && riesgo.nEventos > 0) {
    sec(I.secEventos);
    p(I.eventosTxt(Math.round(riesgo.pGanancia * n), Math.round(riesgo.pPerdida * n), n));
  }

  // ── Estados y tensión (solo usuario) ──
  if (modo === "usuario") {
    const coh = calcularCoherencia(scores);
    if (coh && coh.conteo && Object.keys(coh.conteo).length) {
      sec(I.secEstados);
      const tot = Object.values(coh.conteo).reduce((a, b) => a + b, 0);
      h += `<ul>`;
      for (const [nom, c] of Object.entries(coh.conteo).sort((a, b) => b[1] - a[1])) {
        const def = ESTADOS_DEF.find((d) => d.nombre === nom);
        const loc = locEstado(def);
        h += `<li><strong>${esc(loc?.nombre || nom)}</strong> — ${c} ${esc(I.dias)} (${Math.round((c / tot) * 100)}%) <span class="dim">· ${esc(loc?.calif || "")}</span></li>`;
      }
      h += `</ul>`;
      p(`<span class="dim">${esc(I.estadosNota(n - tot))}</span>`);
    }
    const tn = calcularTensiones(scores, n);
    if (tn) {
      sec(I.secTension);
      const lineas = [];
      for (const k of ["expAvr", "conAtr", "expAtr", "conAvr"]) {
        if (tn.conteo[k]) lineas.push(`${tn.conteo[k]} ${esc(I.dias)} ${esc(I.de)} <strong>${esc(P.cuadrantes[k].nombre)}</strong>`);
      }
      if (lineas.length) p(lineas.join(" · "));
    }
  }

  // ── Tensión como conflicto aproximación-evitación (clínico) ──
  if (modo === "clinico") {
    const tn = calcularTensiones(scores, n);
    if (tn && tn.diasTensos > 0) {
      sec(I.secConflicto);
      p(I.conflictoTxt(tn.diasTensos, tn.pctTensos, tn.conteo.expAvr || 0, tn.conteo.conAtr || 0));
    }
  }

  // ── Precursores ──
  const prec = calcularPrecursores(scores, n, regs, fechas);
  const precItems = [];
  for (const o of (prec && prec.objetivos) || []) {
    const tramo = (t) => esc(P.precTramo(t || PREC_TRAMOS[0]));
    const partes = o.hallazgos.map((x) => `${esc(NV[x.v])}: ${esc(haciaPoloTxt(x.v, x.diff, lang))} (${tramo(x.tramo)})`);
    if (o.sueno) partes.push(`${esc(I.sueno)} ${o.sueno.diff > 0 ? "+" : ""}${o.sueno.diff.toFixed(1)}h (${tramo(o.sueno.tramo)})`);
    if (partes.length) precItems.push(`<li><strong>${esc(P.precObjetivos[o.id])}</strong> (${esc(I.episodios(o.nEpisodios))}): ${partes.join(" · ")}</li>`);
  }
  if (precItems.length) {
    sec(I.secPrecursores);
    p(`<span class="dim">${esc(I.precursoresIntro(PREC_HASTA))}</span>`);
    h += `<ul>${precItems.join("")}</ul>`;
  }

  // ── Análisis del diario ──
  // Va directo, sin opción: son hallazgos agregados, no el contenido. Nunca
  // transcribe una nota. Hereda los umbrales del análisis: si la persona
  // escribió poco, la sección simplemente no aparece — un informe con secciones
  // vacías se lee como incompleto, uno que solo muestra lo que tiene se lee
  // como honesto.
  {
    const dia = calcularDiario(regs, scores, fechas);
    if (dia && !dia.insuficiente) {
      const hayAlgo = dia.concordancia || dia.vocabEstados || dia.vocabTension ||
        dia.indicePalabras || dia.precursorasPorObjetivo || dia.precursoras;
      if (hayAlgo) {
        sec(I.secDiarioAnalisis);
        p(`<span class="dim">${esc(I.diarioNota(dia.nNotas, dia.cobertura))}</span>`);

        if (dia.concordancia && dia.concordancia.todas) {
          // En palabras, no en coeficientes: un 0.74 no le dice nada a quien no
          // lee correlaciones a diario, y este informe también lo lee el propio
          // usuario. El número queda entre paréntesis para quien sí lo quiera.
          const fuerza = (r) => {
            const a = Math.abs(r);
            if (a >= 0.6) return I.corrMuyFuerte;
            if (a >= 0.4) return I.corrClara;
            return I.corrDebil;
          };
          const valeInf = (r) => corrSeDistingue(r, dia.concordancia.nPares);
          // Igual que en el análisis pro: las variables con las que el tono
          // no tiene relación no se listan.
          // Mismo criterio que el panel: entra lo que los datos distinguen
          // del cero. Antes el informe pedía además 0,25 y un 0,24 que el
          // panel listaba acá no aparecía.
          const acompanan = dia.concordancia.todas.filter((x) => valeInf(x.r));
          if (acompanan.length) {
            h += `<p><strong>${esc(I.concordancia)}</strong></p><ul>`;
            for (const x of acompanan) {
              // El polo con nombre, nunca el signo: ver la nota del análisis pro.
              const pol = POLOS_ART[lang] && POLOS_ART[lang][x.v];
              const hacia = !pol ? "" : `, ${I.corrHacia(x.r > 0 ? pol[0] : pol[1])}`;
              h += `<li>${esc(NV[x.v])} — <strong>${esc(fuerza(x.r))}</strong>${esc(hacia)} <span class="dim">(r = ${x.r.toFixed(2)})</span></li>`;
            }
            h += `</ul>`;
            p(`<span class="dim">${esc(I.concordanciaComoLeer)}</span>`);
          }
          p(`<span class="dim">${esc(I.concordanciaNota)}</span>`);
        }

        if (dia.precursorasPorObjetivo) {
          h += `<p><strong>${esc(I.palabrasPrecursoras(PREC_HASTA))}</strong></p><ul>`;
          for (const po of dia.precursorasPorObjetivo) {
            h += `<li>${esc(I.antesDe)} ${esc(P.precObjetivos[po.id] || po.id)}: ${esc(po.palabras.join(", "))}</li>`;
          }
          h += `</ul>`;
        } else if (dia.precursoras) {
          p(`<strong>${esc(I.palabrasPrecursoras(PREC_HASTA))}</strong>: ${esc(dia.precursoras.palabras.join(", "))}`);
        }

        if (dia.vocabTension) {
          h += `<p><strong>${esc(I.vocabTension)}</strong></p><ul>`;
          for (const vt of dia.vocabTension) {
            const nom = P.cuadrantes[vt.cuadrante]?.nombre || vt.cuadrante;
            h += `<li>${esc(nom)} (${vt.notas}): ${esc(vt.palabras.join(", "))}</li>`;
          }
          h += `</ul>`;
        }

        if (dia.indicePalabras) {
          h += `<p><strong>${esc(I.indicePalabras)}</strong></p><ul>`;
          for (const it of dia.indicePalabras) {
            h += `<li>«${esc(it.palabra)}» (${it.n} ${esc(I.dias)}) — ${esc(NV[it.top.v])}: ${esc(haciaPoloTxt(it.top.v, it.top.delta, lang))}</li>`;
          }
          h += `</ul>`;
        }
        p(`<span class="dim">${esc(I.diarioAsociaciones)}</span>`);
      }
    }
  }

  // El informe analiza el diario —arriba— pero no lo transcribe. Antes había
  // una opción que copiaba todas las notas una abajo de la otra: eso no es un
  // informe, es el diario de vuelta, y encima convertía un documento que se
  // puede mostrar a un profesional en algo privado de punta a punta.

  h += `<footer>${esc(I.pie)}</footer>`;

  const css = `body{font-family:Georgia,serif;max-width:52rem;margin:2rem auto;padding:0 1.5rem;color:#222;line-height:1.55}
h1{font-weight:normal;font-size:1.6rem;letter-spacing:0.04em;margin-bottom:0.2rem}h2{font-size:0.85rem;letter-spacing:0.12em;text-transform:uppercase;color:#666;margin-top:2rem;border-bottom:1px solid #ddd;padding-bottom:0.3rem}
table{border-collapse:collapse;width:100%;font-size:0.9rem}th,td{text-align:left;padding:0.4rem 0.6rem;border-bottom:1px solid #eee;vertical-align:top}th{font-weight:normal;color:#888;font-size:0.75rem;letter-spacing:0.08em;text-transform:uppercase}
.dim{color:#777;font-size:0.85em}ul{padding-left:1.2rem}li{margin:0.3rem 0}footer{margin-top:3rem;padding-top:1rem;border-top:1px solid #ddd;font-size:0.75rem;color:#888}
@media print{body{margin:0;max-width:none}}`;
  return `<!DOCTYPE html><html lang="${lang}"><head><meta charset="utf-8"><title>Ciclos — ${esc(modo === "clinico" ? I.tituloClinico : I.tituloUsuario)}</title><style>${css}</style></head><body>${h}</body></html>`;
}

function descargarInforme(modo, dias) {
  const regs = typeof obtenerRegistros === "function" ? obtenerRegistros() : [];
  const html = generarInforme(regs, modo, { dias });
  if (!html) {
    alert(TINFORME[idioma === "en" ? "en" : "es"].insuficiente);
    return;
  }
  const blob = new Blob([html], { type: "text/html" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const hoy = new Date().toISOString().slice(0, 10);
  a.download = `ciclos_informe_${modo}_${hoy}.html`;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(a.href);
}

const TINFORME = {
  es: {
    tituloUsuario: "Informe de período", tituloClinico: "Informe de período — para el profesional",
    periodo: "Período", diasRegistrados: "días registrados",
    notaClinica: "Registro diario de autoinforme. Las variables son escalas propias del usuario; las normas de referencia son las del propio usuario, no poblacionales. No es un instrumento validado ni diagnóstico.",
    secVariablesUsr: "tus seis variables", secVariablesClin: "variables registradas",
    variable: "variable", constructo: "constructo aproximado", predominio: "predominio", balanceDias: "balance de días", ultimos14: "últimos 14 días",
    enNorma: "en su norma", hacia: (n, polo) => `${n} hacia ${polo}`, masHacia: (polo) => `más hacia ${polo}`, centrado: "centrado",
    sinDatosUlt14: "sin registros en esos días",
    notaEscala: "Las escalas son bipolares: cada variable va de un polo al otro y ningún extremo es mejor que el otro. Los valores indican hacia qué lado y cuánto, sobre un máximo de 100.",
    secSueno: "sueño", suenoMedio: "duración media", suenoRango: "rango", nochesCortas: "noches ≥1h bajo la media",
    secEventos: "eventos materiales", eventosTxt: (g, p, n) => `${g} días con ganancia y ${p} con pérdida marcadas, sobre ${n} registrados.`,
    secEstados: "tus estados", dias: "días", de: "de", estadosNota: (k) => `${k} días sin estado definido (transición).`,
    secTension: "tensión entre fuerza y deseo",
    secConflicto: "conflicto aproximación-evitación",
    conflictoTxt: (d, pct, deber, cont) => `${d} días (${pct}%) con dirección de la conducta opuesta a la valencia del deseo: ${deber} de aproximación con aversión, ${cont} de retirada con atracción.`,
    episodios: (n) => `${n} episodios`,
    secPrecursores: "precursores", precursoresIntro: (dias) => `Lo que se repite entre el día anterior y ${dias} días antes de los días más marcados de cada tipo, comparado con los días normales del mismo día de la semana de la persona. Solo lo que supera la corrección por muchas pruebas y aparece en las dos mitades del historial. Asociaciones, no causas.`,
    sueno: "sueño",
    secDiario: "diario (transcripción)",
    secDiarioAnalisis: "análisis del diario",
    diarioNota: (nn, pct) => `Sobre ${nn} notas escritas (${pct}% de los días). No se transcribe ninguna: lo que sigue son hallazgos agregados.`,
    concordancia: "Cuánto acompaña el tono de lo escrito a cada variable registrada",
    corrMuyFuerte: "acompaña de cerca",
    corrClara: "acompaña",
    corrDebil: "acompaña apenas",
    corrNula: "va por su cuenta",
    corrMismoSentido: "en el mismo sentido",
    corrSentidoInverso: "en sentido inverso",
    corrHacia: (polo) => `hacia ${polo}`,
    corrHacia: (polo) => `hacia ${polo}`,
    concordanciaComoLeer: "Se compara el tono del texto de cada nota con el valor registrado ese mismo día. El polo que se nombra es hacia dónde se inclina el día cuando el texto es de tono más positivo.",
    concordanciaNota: "Indica sobre qué presta atención la persona al escribir, no la exactitud del registro.",
    palabrasPrecursoras: (dias) => `Palabras frecuentes en las notas de los ${dias} días previos`,
    antesDe: "antes de",
    vocabTension: "Vocabulario por tipo de día (dirección de la conducta vs. valencia del deseo)",
    indicePalabras: "Perfil de los días en que aparece cada palabra",
    diarioAsociaciones: "Todas estas relaciones son asociativas, no causales, y provienen de un léxico de sentimiento simple aplicado localmente.",
    pie: "Generado por Ciclos. Datos de autoinforme del propio usuario; no constituye evaluación clínica.",
    insuficiente: "Hacen falta al menos 7 días registrados en el período elegido.",
  },
  en: {
    tituloUsuario: "Period report", tituloClinico: "Period report — for the professional",
    periodo: "Period", diasRegistrados: "days logged",
    notaClinica: "Daily self-report log. Variables are the user's own scales; reference norms are the user's own, not population norms. Not a validated or diagnostic instrument.",
    secVariablesUsr: "your six variables", secVariablesClin: "logged variables",
    variable: "variable", constructo: "approximate construct", predominio: "predominance", balanceDias: "day balance", ultimos14: "last 14 days",
    enNorma: "at their norm", hacia: (n, polo) => `${n} toward ${polo}`, masHacia: (polo) => `more toward ${polo}`, centrado: "centered",
    sinDatosUlt14: "no records in those days",
    notaEscala: "The scales are bipolar: each variable runs from one pole to the other and neither end is better. Values show which side and how far, out of 100.",
    secSueno: "sleep", suenoMedio: "mean duration", suenoRango: "range", nochesCortas: "nights ≥1h below mean",
    secEventos: "material events", eventosTxt: (g, p, n) => `${g} days with marked gain and ${p} with marked loss, out of ${n} logged.`,
    secEstados: "your states", dias: "days", de: "of", estadosNota: (k) => `${k} days with no defined state (transition).`,
    secTension: "tension between force and desire",
    secConflicto: "approach-avoidance conflict",
    conflictoTxt: (d, pct, deber, cont) => `${d} days (${pct}%) with behavioral direction opposite to desire valence: ${deber} approach-with-aversion, ${cont} withdrawal-with-attraction.`,
    episodios: (n) => `${n} episodes`,
    secPrecursores: "precursors", precursoresIntro: (dias) => `What repeats between the day before and ${dias} days before the most marked days of each kind, compared with the person's normal days on the same weekday. Only what survives the correction for many tests and appears in both halves of the history. Associations, not causes.`,
    sueno: "sleep",
    secDiario: "journal (transcript)",
    secDiarioAnalisis: "journal analysis",
    diarioNota: (nn, pct) => `Based on ${nn} written notes (${pct}% of days). None are transcribed: what follows are aggregate findings.`,
    concordancia: "How closely the tone of what's written follows each logged variable",
    corrMuyFuerte: "follows closely",
    corrClara: "follows",
    corrDebil: "barely follows",
    corrNula: "goes its own way",
    corrMismoSentido: "in the same direction",
    corrSentidoInverso: "in the opposite direction",
    corrHacia: (polo) => `toward ${polo}`,
    corrHacia: (polo) => `toward ${polo}`,
    concordanciaComoLeer: "Each note's text tone is compared with the value logged that same day. The pole named is where the day leans when the text is more positive in tone.",
    concordanciaNota: "Indicates what the person attends to when writing, not the accuracy of the log.",
    palabrasPrecursoras: (dias) => `Words frequent in notes from the ${dias} prior days`,
    antesDe: "before",
    vocabTension: "Vocabulary by day type (behavioral direction vs. desire valence)",
    indicePalabras: "Profile of the days each word appears on",
    diarioAsociaciones: "All these relations are associative, not causal, and come from a simple sentiment lexicon applied locally.",
    pie: "Generated by Ciclos. User self-report data; does not constitute clinical assessment.",
    insuficiente: "At least 7 logged days are needed in the chosen period.",
  },
};

// ─── Copia de seguridad en JSON ───────────────────────────────────────────
//
// El CSV sirve para análisis afuera, pero no es reversible del todo: recorta
// los espacios al principio y al final de una nota, un «⏎» escrito a mano se
// convierte en salto de línea al volver, y cualquier campo que no esté en la
// lista de columnas se pierde —lo que importa cuando el cuestionario cambie y
// aparezcan preguntas nuevas. Encima exporta los registros normalizados, no
// los originales.
//
// Esto copia lo que hay guardado, tal cual, sin tocar nada. Es lo que hay que
// usar para respaldar. Sale como lista para que lo lea el mismo importador.
function exportarJSON() {
  const crudo = localStorage.getItem("ciclos") || "[]";
  let n = 0;
  try { n = JSON.parse(crudo).length; } catch (e) { n = 0; }
  if (!n) {
    alert(T[idioma].sinDatosExportar);
    return;
  }
  const blob = new Blob([crudo], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const fecha = new Date().toISOString().slice(0, 10);
  const nombre = prompt(T[idioma].nombreArchivo, `ciclos_${fecha}`);
  if (nombre === null) return; // canceló
  a.download = nombre.endsWith(".json") ? nombre : nombre + ".json";
  a.click();
  URL.revokeObjectURL(a.href);
  try { localStorage.setItem(EXPORT_KEY, new Date().toISOString()); } catch (e) { /* sin espacio */ }
  renderRecordatorioExport();
  return true;
}

// Empezar de nuevo: borra todo lo de esta persona en este navegador (sus
// registros, la ubicación, la fecha del último respaldo, el análisis
// guardado y que ya vio la bienvenida), para que otra persona empiece su
// propia historia en la misma computadora. El idioma se deja. Primero ofrece
// exportar una copia; después pide escribir una palabra, para que no se
// borre todo por tocar un botón sin querer.
//  - Si pidió la copia y no se hizo (canceló el nombre del archivo, o no
//    había qué exportar), no se sigue: borrar sin la copia que pidió sería
//    lo contrario de lo que quiso.
//  - Aunque no haya registros, puede quedar lo demás de la persona anterior:
//    eso también se borra.
//  - Después de borrar se comprueba que se borró. Si el navegador no dejó,
//    se dice, y no se recarga como si hubiera salido bien.
//  - Los registros se borran al final: si el navegador no deja borrar lo
//    demás, se para antes y los registros quedan.
function empezarDeNuevo() {
  const t = T[idioma];
  const RESTO = [BIENV_KEY, EXPORT_KEY, GEO_KEY, PRO_CACHE_KEY];
  const queda = (k) => { try { return localStorage.getItem(k) !== null; } catch (e) { return true; } };
  const borrar = (claves) => {
    for (const k of claves) {
      try { localStorage.removeItem(k); } catch (e) { /* se comprueba abajo */ }
    }
    if (claves.some(queda)) {
      alert(t.reinicioFallo);
      return false;
    }
    return true;
  };
  let n = 0;
  try { n = JSON.parse(localStorage.getItem("ciclos") || "[]").length; } catch (e) { n = 0; }
  if (!n) {
    const habia = RESTO.some(queda);
    if (habia && !borrar(RESTO)) return false;
    alert(t.reinicioNada);
    if (habia) location.reload();
    return habia;
  }
  let conCopia = false;
  if (confirm(t.reinicioExportar(n))) {
    if (exportarJSON() !== true) {
      alert(t.reinicioNoBorrado);
      return false;
    }
    conCopia = true;
  }
  const r = prompt(t.reinicioConfirmar(n, conCopia), "");
  if (r === null || r.trim().toLowerCase() !== t.reinicioPalabra) {
    alert(t.reinicioNoBorrado);
    return false;
  }
  if (!borrar(RESTO) || !borrar(["ciclos"])) return false;
  location.reload();
  return true;
}

function exportarCSV() {
  // Respaldo: todos los registros, sin depurar. Ver obtenerRegistrosCompletos.
  const registros = obtenerRegistrosCompletos();
  if (!registros.length) {
    alert(T[idioma].sinDatosExportar);
    return;
  }
  const csvField = (v) => {
    const s = typeof v === "object" ? JSON.stringify(v) : String(v ?? "");
    // Los saltos de línea romperían el parser de import (que lee línea a línea)
    return '"' + s.replace(/"/g, '""').replace(/\r?\n/g, " ⏎ ") + '"';
  };
  // Columnas canónicas fijas — independiente del primer registro guardado
  const COLS = [
    "cSujeto","cMundo","cPos","cNeg","cErrores","cAciertos","cContemplativo",
    "cPreocupado","cIdeasInferioridad","cCriticaMundo","cIdeasMejoraSelf",
    "cIdeasMejoraMundo","cRencor","cDestacaBelleza","cDestacaBueno",
    "fExp","fCon","fFuerza","fImpotencia","fAtr","fArm","fAvr",
    "pairs","sueno","actividad","descanso",
    "mEsforzado","mInercia","mRelajado",
    "mGanancia","mPerdida","mSaludPlus","mSaludMinus",
    "mCreacion","mCierre","mSanacion","mDano","mSurgir","mTerminar",
    "mNuevo","mTerminado",
    "nota",
    "origen", // de los registros espontáneos: sin esta columna, exportar e
              // importar lo borraba en silencio
    "ts","tipo"
  ];
  const encabezados = COLS.join(",");
  // Una respuesta que el registro no traía sale vacía, no como 0: al
  // importar la planilla vuelve a quedar sin dato. Y con ella, su nombre
  // viejo: "creación" salía vacía pero "nuevo" salía con su 0 de relleno, y
  // al importar ese 0 se leía como una respuesta ("7 días → 0 días").
  const actualDe = Object.fromEntries(Object.entries(VOCAB_MAT_VIEJOS).map(([actual, viejo]) => [viejo, actual]));
  const sinCelda = (r, k) => sinDato(r, k) || (!!actualDe[k] && sinDato(r, actualDe[k]) && !(Number(r[k]) > 0));
  const filas = registros.map((r) => COLS.map((k) => csvField(sinCelda(r, k) ? "" : (r[k] ?? ""))).join(","));
  const blob = new Blob([[encabezados, ...filas].join("\n")], { type: "text/csv" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  const fecha = new Date().toISOString().slice(0, 10);
  const nombre = prompt(T[idioma].nombreArchivo, `ciclos_${fecha}`);
  if (nombre === null) return; // canceló
  a.download = nombre.endsWith(".csv") ? nombre : nombre + ".csv";
  a.click();
  URL.revokeObjectURL(a.href);
  // Queda anotado para el recordatorio de abajo
  try { localStorage.setItem(EXPORT_KEY, new Date().toISOString()); } catch (e) { /* sin espacio */ }
  renderRecordatorioExport();
}

// ─── Recordatorio de exportación ───────────────────────────────────────────
// Los datos viven solo en este navegador: si se borran los datos del sitio,
// se pierden. Exportar seguido es la única protección real, así que la app lo
// recuerda a los EXPORT_DIAS días del último respaldo.
const EXPORT_KEY = "ciclos_ultimo_export";
const EXPORT_DIAS = 7;

function diasSinExportar() {
  let prev = null;
  try { prev = localStorage.getItem(EXPORT_KEY); } catch (e) { return null; }
  if (!prev) return null;
  const d = new Date(prev);
  if (isNaN(d)) return null;
  return Math.floor((Date.now() - d.getTime()) / 86400000);
}

function renderRecordatorioExport() {
  const div = document.getElementById("recordatorio-export");
  if (!div) return;
  const regs = typeof obtenerRegistros === "function" ? obtenerRegistros() : [];
  const dias = regs.filter((r) => r.tipo === "dia").length;
  // Con menos de una semana registrada todavía no hay nada que perder
  const ocultar = () => { div.innerHTML = ""; div.style.display = "none"; };
  const mostrar = (html) => { div.innerHTML = html; div.style.display = ""; };
  if (dias < EXPORT_DIAS) { ocultar(); return; }

  const sin = diasSinExportar();
  const T_ = TEXPORT[idioma === "en" ? "en" : "es"];
  if (sin === null) {
    mostrar(`<div class="export-aviso">${T_.nunca(dias)}</div>`);
  } else if (sin >= EXPORT_DIAS) {
    mostrar(`<div class="export-aviso">${T_.hace(sin)}</div>`);
  } else {
    ocultar();
  }
}

const TEXPORT = {
  es: {
    nunca: (d) => `⬆ Llevás ${d} días registrados y todavía no hiciste una copia. Tus datos viven solo en este navegador: si borrás los datos del sitio, se pierden.`,
    hace: (d) => `⬆ Hace ${d} días que no exportás. Tus datos viven solo en este navegador — conviene guardar una copia.`,
  },
  en: {
    nunca: (d) => `⬆ You have ${d} days logged and no backup yet. Your data lives only in this browser: clearing the site's data erases it.`,
    hace: (d) => `⬆ It's been ${d} days since your last export. Your data lives only in this browser — worth saving a copy.`,
  },
};

// ─── Textos de bienvenida (primer uso) ─────────────────────────────────────
const TBIENV = {
  es: {
    autor: "Sabiduría Globalizada del s.XXI",
    presenta: "presenta",
    titulo: "Ciclos",
    // Glosa bajo el título: vacía en castellano, donde la palabra se entiende
    subtitulo: "",
    cuerpo: `
      <p><strong>Un espejo, no un oráculo.</strong> Ciclos te devuelve tu propia historia para que la leas vos, no te dice cómo deberías vivir.</p>
      <p><strong>Cómo funciona.</strong> Una vez por día registrás cómo viviste ese día en tres planos — <em>conciencia</em> (dónde estuvo tu atención y qué tono tuvieron tus pensamientos), <em>fuerza</em> (si tu energía se expandió o se concentró, y qué sentiste) y <em>materia</em> (actividad, descanso, lo que ganaste o perdiste). Toma un par de minutos.</p>
      <p><strong>Qué obtenés.</strong> Desde el primer día, el estado en que viviste esa jornada. Con las semanas aparecen tus curvas, tus ciclos, tus tipos de día y las fases que atraviesa tu vida. Algunas de las estadísticas necesitan más datos que otras; la app te va avisando qué se desbloquea y cuándo.</p>
      <p><strong>Los datos son tuyos.</strong> Todo queda guardado en este dispositivo. No hay cuenta, no hay servidor, nadie más los ve. Exportalos (salvalos) cuando quieras — y hacelo seguido, porque si borrás los datos del navegador se pierden. Cada navegador guarda su propia base: si usás la app en la compu y en el celular, son dos registros separados. Para unirlos, exportá de uno e importá en el otro.</p>
      <p style="opacity:0.75"><strong>Una sugerencia:</strong> lo valioso no son los gráficos, es la pregunta diaria. Si un día no registrás, no pasa nada — retomá cuando puedas.</p>
      <p style="margin-top:1rem;padding-top:0.8rem;border-top:1px solid var(--border);font-size:0.9em;opacity:0.85"><strong>Ciclos no es una herramienta clínica.</strong> No diagnostica ni reemplaza la atención de un profesional. Si estás atravesando un momento difícil, hablá con alguien de confianza o con un profesional de salud mental. En muchos países hay líneas de ayuda gratuitas y confidenciales, disponibles a cualquier hora — buscá "línea de prevención del suicidio" junto al nombre de tu país, o acudí a una guardia si la urgencia es inmediata.</p>
    `,
    noMostrar: "no volver a mostrar esto",
    btn: "empezar",
  },
  en: {
    autor: "Globalized Wisdom of the 21st c.",
    presenta: "presents",
    titulo: "Ciclos",
    // El nombre no se traduce —es nombre propio— pero en inglés una glosa
    // bajo el título dice qué significa, sin interrumpir la primera frase.
    subtitulo: "cycles",
    cuerpo: `
      <p><strong>A mirror, not an oracle.</strong> Ciclos gives your own history back to you, for you to read; it doesn't tell you how to live.</p>
      <p><strong>How it works.</strong> Once a day you record how you lived that day across three planes — <em>awareness</em> (where your attention was and the tone of your thoughts), <em>force</em> (whether your energy expanded or concentrated, and what you felt) and <em>matter</em> (activity, rest, what you gained or lost). It takes a couple of minutes.</p>
      <p><strong>What you get.</strong> From day one, the state you lived that day in. Over the weeks your curves appear, your cycles, your types of days and the phases your life moves through. Some statistics need more data than others; the app tells you what unlocks and when.</p>
      <p><strong>The data is yours.</strong> Everything is stored on this device. No account, no server, nobody else sees it. Export it (save it) whenever you want — and do it often, because clearing your browser data will erase it. Each browser keeps its own database: if you use the app on your computer and your phone, those are two separate logs. To merge them, export from one and import into the other.</p>
      <p style="opacity:0.75"><strong>One suggestion:</strong> the valuable part isn't the charts, it's the daily question. If you miss a day, nothing breaks — pick it up when you can.</p>
      <p style="margin-top:1rem;padding-top:0.8rem;border-top:1px solid var(--border);font-size:0.9em;opacity:0.85"><strong>Ciclos is not a clinical tool.</strong> It doesn't diagnose or replace professional care. If you're going through a hard time, talk to someone you trust or a mental health professional. Many countries have free, confidential helplines available at any hour — search for "suicide prevention lifeline" along with your country's name, or go to an emergency room if the need is immediate.</p>
    `,
    noMostrar: "don't show this again",
    btn: "start",
  },
};
