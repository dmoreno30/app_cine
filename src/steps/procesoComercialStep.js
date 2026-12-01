import { ENTIDADES, ORDEN_ENTIDADES, PERMISOS_CRM, ROL_SUPERVISOR, PERIFERICOS, PERI_LABEL } from "../data/config.js";
import { pipelineConfig, PIPELINE_NOMBRE_DEF } from "../state.js";
import { renderEntityMap, attachEntityMapListeners } from "../components/entityMap.js";
import { renderStageList, attachStageListeners } from "../components/stageList.js";
import { renderFieldList, attachFieldListeners } from "../components/fieldList.js";
import { renderExampleStages } from "../components/ejemploEtapas.js";
import { escapeHtml, escapeAttr, pipeActivo } from "../utils.js";

// Sub-estado local a este paso: cuál entidad se está configurando (una sola,
// resaltada en el mapa) y cuál sub-sección está activa. Vive aquí (no en el
// estado persistido) porque es solo de navegación, no data del cliente.
let activeEntityTab = null;   // pieza seleccionada = la que se configura
let rolesColapsado = false;   // minimizar el bloque de Roles y permisos
let formColapsado = false;    // minimizar todo el proceso (form de la entidad)
let activeSection = null;     // pestaña de sección activa dentro de la entidad

function entidadesHabilitadasEnOrden(state) {
  return ORDEN_ENTIDADES.filter((k) => ENTIDADES[k].obligatorio || state.entidadesHabilitadas[k]);
}

export function renderProcesoComercialStep(state) {
  const habilitadas = entidadesHabilitadasEnOrden(state);
  if (!activeEntityTab || !habilitadas.includes(activeEntityTab)) {
    activeEntityTab = habilitadas[0] || null;
  }

  const rolesHtml = renderRolesCRM(state);
  // El mapa resalta la pieza que se está configurando (única selección).
  const mapHtml = renderEntityMap(state, activeEntityTab);

  const formHtml = activeEntityTab ? renderEntityForm(state, activeEntityTab) : `<p class="step-helper">No hay piezas activas todavía. Activá al menos una en el mapa de arriba.</p>`;

  const introHtml = `
    <div class="field-block">
      <label class="field-label">Explicación del proceso comercial completo <span style="color:#d00">*</span></label>
      <p class="step-helper">Describe de inicio a fin cómo funciona el proceso comercial: qué entidades intervienen, cómo se conectan y cómo fluye una oportunidad hasta el cierre.</p>
      <textarea data-proceso-intro rows="4" placeholder="Explica el proceso comercial completo…">${escapeHtml(state.procesoIntro || "")}</textarea>
    </div>`;

  const capList = (state.cip && Array.isArray(state.cip.proceso)) ? state.cip.proceso : [];
  const capRows = capList.map((c, i) => `
    <div class="row-flex">
      <input type="text" data-pc-cap-idx="${i}" data-pc-cap-prop="titulo" value="${escapeAttr(c.titulo || "")}" placeholder="Título de la capacitación (ej. Uso del CRM comercial)">
      <input type="text" data-pc-cap-idx="${i}" data-pc-cap-prop="tiempo" value="${escapeAttr(c.tiempo || "")}" placeholder="Tiempo (ej. 4 h)" style="max-width:150px">
      <button class="icon-btn" data-pc-cap-remove="${i}"><i class="ti ti-x"></i></button>
    </div>`).join("");
  const capHtml = `
    <div class="field-block">
      <label class="field-label"><i class="ti ti-school"></i> Capacitación del proceso comercial <span style="color:#d00">*</span></label>
      <p class="step-helper">Capacitaciones para todo el proceso comercial (no dependen de la entidad). Se suman a la tabla de tiempos del iCINE (CIP).</p>
      ${capRows}
      <button class="add-btn" data-pc-cap-add><i class="ti ti-plus" style="margin-right:4px"></i>Agregar capacitación</button>
    </div>`;

  return `
    ${rolesHtml}
    ${introHtml}
    ${capHtml}
    ${mapHtml}
    <div id="entity-form-container" class="entity-form-panel">${formHtml}</div>`;
}

// Fija qué entidad se configura (para el nodo del árbol de ese macroproceso).
// Reinicia la sub-sección al cambiar de entidad.
export function prepararEntidad(key) {
  if (activeEntityTab !== key) { activeEntityTab = key; activeSection = null; }
}

// Nodo "Procesos comerciales" del árbol: explicación general del proceso,
// capacitación, consideraciones y el selector de macroprocesos (qué entidades
// se incluyen). Cada entidad elegida aparece como su propio nodo en el árbol.
export function renderProcSel(state) {
  const introHtml = `
    <div class="field-block">
      <label class="field-label">Explicación del proceso comercial completo <span style="color:#d00">*</span></label>
      <p class="step-helper">Describe de inicio a fin cómo funciona el proceso comercial: qué entidades intervienen, cómo se conectan y cómo fluye una oportunidad hasta el cierre.</p>
      <textarea data-proceso-intro rows="4" placeholder="Explica el proceso comercial completo…">${escapeHtml(state.procesoIntro || "")}</textarea>
    </div>`;

  const capList = (state.cip && Array.isArray(state.cip.proceso)) ? state.cip.proceso : [];
  const capRows = capList.map((c, i) => `
    <div class="row-flex">
      <input type="text" data-pc-cap-idx="${i}" data-pc-cap-prop="titulo" value="${escapeAttr(c.titulo || "")}" placeholder="Título de la capacitación (ej. Uso del CRM comercial)">
      <input type="text" data-pc-cap-idx="${i}" data-pc-cap-prop="tiempo" value="${escapeAttr(c.tiempo || "")}" placeholder="Tiempo (ej. 4 h)" style="max-width:150px">
      <button class="icon-btn" data-pc-cap-remove="${i}"><i class="ti ti-x"></i></button>
    </div>`).join("");
  const capHtml = `
    <div class="field-block">
      <label class="field-label"><i class="ti ti-school"></i> Capacitación del proceso comercial <span style="color:#d00">*</span></label>
      <p class="step-helper">Capacitaciones para todo el proceso comercial (no dependen de la entidad). Se suman a la tabla de tiempos del iCINE (CIP).</p>
      ${capRows}
      <button class="add-btn" data-pc-cap-add><i class="ti ti-plus" style="margin-right:4px"></i>Agregar capacitación</button>
    </div>`;

  const consVal = escapeHtml((state.consideraciones && state.consideraciones.proceso) || "");
  const consHtml = `
    <div class="field-block" style="border-top:1px solid #eee;margin-top:16px;padding-top:14px">
      <label class="field-label"><i class="ti ti-note"></i> Consideraciones</label>
      <p class="step-helper" style="margin-top:2px">Texto libre que se agregará al final de esta NE en el iCINE.</p>
      <textarea data-consideraciones="proceso" rows="3" placeholder="Aclaraciones, supuestos, dependencias…">${consVal}</textarea>
    </div>`;

  const selHelp = `
    <div class="field-block">
      <label class="field-label"><i class="ti ti-sitemap"></i> Macroprocesos comerciales</label>
      <p class="step-helper">Elegí qué procesos incluye este desarrollo. Cada uno aparece en el árbol de la izquierda para configurarlo por separado.</p>
    </div>`;
  const mapHtml = renderEntityMap(state, null);

  return `${introHtml}${capHtml}${selHelp}${mapHtml}${consHtml}`;
}

/* ============================================================
   VERSIONES CLIENTE (extranet) — formulario reducido e intuitivo.
   Al cliente NO se le pide: paso a paso, actividades, tiempos,
   capacitación ni consideraciones. Sí, en lenguaje simple: qué procesos
   usa y, por proceso: cómo funciona, sus etapas (con un dibujo guía),
   los campos que necesita, cómo se comunica, automatizaciones deseadas,
   si se integra con otro software, si genera entregables (documentos /
   firmas), si necesita migrar datos y si necesita reportería.
   ============================================================ */

// Nombres amables de cada proceso para el cliente.
const CLI_PROC_LABEL = {
  prospectos: "Prospección", negociaciones: "Negociación", contactos: "Gestión de Contacto",
  companias: "Gestión de Compañías", cotizaciones: "Cotización", facturas: "Facturación", postventa: "Post-venta"
};

// Texto amigable de encabezado por proceso.
const CLI_ENT_INTRO = {
  prospectos: "Cuéntanos cómo captas y haces seguimiento a tus posibles clientes, desde que muestran interés hasta que se convierten en una oportunidad o se descartan.",
  negociaciones: "Cuéntanos cómo llevas tus oportunidades de venta, desde que se abren hasta que se ganan o se pierden. Si vendes de varias formas, puedes definir más de un flujo.",
  contactos: "Cuéntanos qué información necesitas tener de cada persona con la que te relacionas.",
  companias: "Cuéntanos qué información necesitas tener de cada empresa con la que trabajas.",
  cotizaciones: "Cuéntanos cómo armas y envías tus cotizaciones a los clientes.",
  facturas: "Cuéntanos cómo manejas tus facturas dentro de tu proceso de venta."
};

// Frase amigable para la sección de etapas, por proceso.
const CLI_ETAPAS_INTRO = {
  prospectos: "Vamos a definir las fases por las que avanza tu prospecto.",
  negociaciones: "Vamos a definir las fases por las que avanza tu oportunidad de venta.",
  cotizaciones: "Vamos a definir las fases por las que avanza tu cotización.",
  facturas: "Vamos a definir las fases por las que avanza tu factura."
};

// Ejemplo de reporte adaptado a cada proceso (placeholder del campo de reportería).
const CLI_REP_EJ = {
  prospectos: "Ej. Cuántos prospectos entran por mes y cuántos se califican",
  negociaciones: "Ej. Oportunidades ganadas vs. perdidas y monto en el pipeline",
  contactos: "Ej. Contactos nuevos por origen o por responsable",
  companias: "Ej. Compañías por industria, tamaño o ubicación",
  cotizaciones: "Ej. Cotizaciones enviadas vs. aceptadas y monto promedio",
  facturas: "Ej. Facturación por mes y facturas pendientes de cobro",
  postventa: "Ej. Tickets de soporte por mes y tiempo de resolución",
  cobranza: "Ej. Cuánto está pendiente de cobro y qué tan atrasado",
  aprobacion: "Ej. Solicitudes aprobadas vs. rechazadas por mes"
};

/* ---------- Resolución del objeto destino (entidad o periférico) ---------- */
// sk = "ent:<entidad>" | "peri:<periferico>"
function cliTarget(state, sk) {
  const [scope, key] = sk.split(":");
  if (scope === "peri") { if (!state.perifericos) state.perifericos = {}; return state.perifericos[key]; }
  return state.entidades[key];
}
function ensureAD(o, prop) { if (!o[prop] || typeof o[prop] !== "object") o[prop] = { activo: false, detalle: "" }; return o[prop]; }
function ensureRep(o) {
  if (!o.reporteria || typeof o.reporteria !== "object") o.reporteria = { activo: false, items: [] };
  if (!Array.isArray(o.reporteria.items)) o.reporteria.items = o.reporteria.detalle ? [o.reporteria.detalle] : [];
  return o.reporteria;
}

/* ---------- Bloques comunes (reutilizados por entidades y periféricos) ---------- */
function bloqueComunicacion(sk, obj) {
  return `
    <div class="field-block cli-sec">
      <label class="field-label">¿Por dónde te comunicas con el cliente en este proceso?</label>
      <p class="step-helper">Los canales que usas para hablar con el cliente en esta parte (pueden cambiar según el proceso: por ejemplo, prospección por WhatsApp y correo, pero negociación con llamadas y reuniones).</p>
      <input type="text" data-cli-comunica="${sk}" value="${escapeAttr(obj.comunicacion || "")}" placeholder="Ej. WhatsApp y correo / llamadas y reuniones…">
    </div>`;
}
function bloqueAutos(sk, obj) {
  const a = obj.automatizacionesCliente || { activo: false, detalle: "" };
  return `
    <div class="field-block cli-sec">
      <label class="chk-line"><input type="checkbox" data-cli-auto="${sk}" ${a.activo ? "checked" : ""}> Me gustaría automatizar algo en este proceso</label>
      ${a.activo ? `
        <p class="step-helper" style="margin-top:6px">Cuéntanos qué te gustaría que pase solo. Ej. recordatorios automáticos, crear tareas internas, enviar o recibir información de otro software. (Si involucra otro software, márcalo también en la conexión de abajo.)</p>
        <textarea data-cli-auto-det="${sk}" rows="3" placeholder="Ej. Que al llegar a 'Propuesta' se cree una tarea para el supervisor y se envíe un recordatorio al asesor a los 2 días…">${escapeHtml(a.detalle || "")}</textarea>`
      : `<p class="step-helper" style="margin-top:2px;font-size:12px">Márcalo si quieres recordatorios, tareas automáticas u otros automatismos aquí.</p>`}
    </div>`;
}
function bloqueIntegracion(sk, obj) {
  const integ = obj.integracion || { activo: false, detalle: "" };
  return `
    <div class="field-block cli-sec">
      <label class="chk-line"><input type="checkbox" data-cli-integ="${sk}" ${integ.activo ? "checked" : ""}> Este proceso necesita conectarse con otro software</label>
      ${integ.activo ? `
        <div class="rep-field" style="margin-top:8px">
          <label>¿Con cuál y para qué?</label>
          <input type="text" data-cli-integ-det="${sk}" value="${escapeAttr(integ.detalle || "")}" placeholder="Ej. Con nuestro sistema de facturación, para traer las facturas…">
        </div>` : `<p class="step-helper" style="margin-top:2px;font-size:12px">Márcalo solo si este proceso debe leer o enviar datos a otro sistema que ya usas.</p>`}
    </div>`;
}
function bloqueEntregables(sk, obj) {
  const e = obj.entregables || { activo: false, detalle: "" };
  return `
    <div class="field-block cli-sec">
      <label class="chk-line"><input type="checkbox" data-cli-entregable="${sk}" ${e.activo ? "checked" : ""}> En este proceso se genera algún documento o entregable</label>
      ${e.activo ? `
        <p class="step-helper" style="margin-top:6px">Un documento que se arma o se entrega aquí (ej. contrato, cotización en PDF, acta). Bitrix24 puede generarlo e incluso gestionar su <b>firma</b>. Cuéntanos cuál y si necesita firma.</p>
        <textarea data-cli-entregable-det="${sk}" rows="2" placeholder="Ej. Se genera un contrato en PDF que el cliente debe firmar…">${escapeHtml(e.detalle || "")}</textarea>`
      : `<p class="step-helper" style="margin-top:2px;font-size:12px">Márcalo si aquí se produce un documento (con o sin firma).</p>`}
    </div>`;
}
function bloqueMigracion(sk, obj, nota) {
  const m = obj.migracion || { activo: false, detalle: "" };
  return `
    <div class="field-block cli-sec">
      <label class="chk-line"><input type="checkbox" data-cli-migra="${sk}" ${m.activo ? "checked" : ""}> Necesito pasar información que ya tengo a Bitrix24</label>
      ${m.activo ? `
        <p class="step-helper" style="margin-top:6px">Datos que hoy están en otro lado (un Excel/CSV u otro sistema) y hay que importar al arranque. Cuéntanos qué y desde dónde.</p>
        ${nota ? `<p class="cli-nota"><i class="ti ti-info-circle"></i> ${nota}</p>` : ""}
        <textarea data-cli-migra-det="${sk}" rows="2" placeholder="Ej. Tenemos 2.000 clientes en un Excel que hay que subir…">${escapeHtml(m.detalle || "")}</textarea>`
      : `<p class="step-helper" style="margin-top:2px;font-size:12px">Márcalo si hay que importar datos existentes (por ejemplo desde un Excel/CSV).</p>`}
    </div>`;
}
function bloqueReporteria(sk, obj, key) {
  const repObj = obj.reporteria || {};
  const repActivo = !!repObj.activo;
  const repItems = Array.isArray(repObj.items) ? repObj.items : (repObj.detalle ? [repObj.detalle] : [""]);
  const ej = CLI_REP_EJ[key] || "Ej. Qué quieres medir y cómo verlo";
  const repRows = repItems.map((v, i) => `
    <div class="row-flex">
      <input type="text" data-cli-rep-item="${sk}" data-cli-rep-idx="${i}" value="${escapeAttr(v)}" placeholder="${ej}">
      <button class="icon-btn" data-cli-rep-del="${sk}|${i}"><i class="ti ti-x"></i></button>
    </div>`).join("");
  return `
    <div class="field-block cli-sec">
      <label class="chk-line"><input type="checkbox" data-cli-rep="${sk}" ${repActivo ? "checked" : ""}> Necesito reportes o indicadores sobre este proceso</label>
      ${repActivo ? `
        <p class="step-helper" style="margin-top:6px">¿Qué quieres que muestre el reporte y de qué manera? Puedes agregar varios.</p>
        ${repRows}
        <button class="add-btn" data-cli-rep-add="${sk}"><i class="ti ti-plus" style="margin-right:4px"></i>Agregar reporte</button>`
      : `<p class="step-helper" style="margin-top:2px;font-size:12px">Márcalo si quieres tableros o reportes de este proceso.</p>`}
    </div>`;
}

// Listeners de los bloques comunes (entidades y periféricos) por SCOPE:KEY.
function attachCliComunes(container, state, onChange) {
  container.querySelectorAll("[data-cli-comunica]").forEach((el) => el.addEventListener("input", (e) => {
    const o = cliTarget(state, el.getAttribute("data-cli-comunica")); if (o) { o.comunicacion = e.target.value; onChange({ rerender: false }); }
  }));
  container.querySelectorAll("[data-cli-auto]").forEach((el) => el.addEventListener("change", (e) => {
    const o = cliTarget(state, el.getAttribute("data-cli-auto")); if (o) { ensureAD(o, "automatizacionesCliente").activo = e.target.checked; onChange({ rerender: true }); }
  }));
  container.querySelectorAll("[data-cli-auto-det]").forEach((el) => el.addEventListener("input", (e) => {
    const o = cliTarget(state, el.getAttribute("data-cli-auto-det")); if (o) { ensureAD(o, "automatizacionesCliente").detalle = e.target.value; onChange({ rerender: false }); }
  }));
  container.querySelectorAll("[data-cli-integ]").forEach((el) => el.addEventListener("change", (e) => {
    const o = cliTarget(state, el.getAttribute("data-cli-integ")); if (o) { ensureAD(o, "integracion").activo = e.target.checked; onChange({ rerender: true }); }
  }));
  container.querySelectorAll("[data-cli-integ-det]").forEach((el) => el.addEventListener("input", (e) => {
    const o = cliTarget(state, el.getAttribute("data-cli-integ-det")); if (o) { ensureAD(o, "integracion").detalle = e.target.value; onChange({ rerender: false }); }
  }));
  container.querySelectorAll("[data-cli-entregable]").forEach((el) => el.addEventListener("change", (e) => {
    const o = cliTarget(state, el.getAttribute("data-cli-entregable")); if (o) { ensureAD(o, "entregables").activo = e.target.checked; onChange({ rerender: true }); }
  }));
  container.querySelectorAll("[data-cli-entregable-det]").forEach((el) => el.addEventListener("input", (e) => {
    const o = cliTarget(state, el.getAttribute("data-cli-entregable-det")); if (o) { ensureAD(o, "entregables").detalle = e.target.value; onChange({ rerender: false }); }
  }));
  container.querySelectorAll("[data-cli-migra]").forEach((el) => el.addEventListener("change", (e) => {
    const o = cliTarget(state, el.getAttribute("data-cli-migra")); if (o) { ensureAD(o, "migracion").activo = e.target.checked; onChange({ rerender: true }); }
  }));
  container.querySelectorAll("[data-cli-migra-det]").forEach((el) => el.addEventListener("input", (e) => {
    const o = cliTarget(state, el.getAttribute("data-cli-migra-det")); if (o) { ensureAD(o, "migracion").detalle = e.target.value; onChange({ rerender: false }); }
  }));
  container.querySelectorAll("[data-cli-rep]").forEach((el) => el.addEventListener("change", (e) => {
    const o = cliTarget(state, el.getAttribute("data-cli-rep")); if (!o) return;
    const r = ensureRep(o); r.activo = e.target.checked; if (r.activo && r.items.length === 0) r.items = [""]; onChange({ rerender: true });
  }));
  container.querySelectorAll("[data-cli-rep-item]").forEach((el) => el.addEventListener("input", (e) => {
    const o = cliTarget(state, el.getAttribute("data-cli-rep-item")); if (!o) return;
    ensureRep(o).items[parseInt(el.getAttribute("data-cli-rep-idx"), 10)] = e.target.value; onChange({ rerender: false });
  }));
  container.querySelectorAll("[data-cli-rep-add]").forEach((el) => el.addEventListener("click", () => {
    const o = cliTarget(state, el.getAttribute("data-cli-rep-add")); if (!o) return; ensureRep(o).items.push(""); onChange({ rerender: true });
  }));
  container.querySelectorAll("[data-cli-rep-del]").forEach((el) => el.addEventListener("click", () => {
    const raw = el.getAttribute("data-cli-rep-del"); const i = raw.lastIndexOf("|");
    const sk = raw.slice(0, i); const idx = parseInt(raw.slice(i + 1), 10);
    const o = cliTarget(state, sk); if (!o) return; ensureRep(o).items.splice(idx, 1); onChange({ rerender: true });
  }));
}

// "Mi proceso comercial está compuesto por…" (cliente): selección de procesos,
// procesos periféricos, catálogo y pasarelas de pago.
export function renderClienteProcSel(state) {
  if (!state.entidadesHabilitadas) state.entidadesHabilitadas = {};
  if (!state.perifericos) state.perifericos = {};
  if (!state.pasarelas) state.pasarelas = { stripe: false, paypal: false, mercadopago: false, otros: "" };

  const cards = ORDEN_ENTIDADES.map((key) => {
    const cfg = ENTIDADES[key];
    const oblig = cfg.obligatorio;
    const on = oblig || !!state.entidadesHabilitadas[key];
    const marca = oblig
      ? `<span class="cli-pill">Siempre</span>`
      : `<span class="cli-tick ${on ? "on" : ""}">${on ? '<i class="ti ti-check"></i>' : ""}</span>`;
    return `
      <div class="cli-card ${on ? "on" : ""} ${oblig ? "fija" : ""}" ${oblig ? "" : `data-cli-entidad="${key}"`}>
        <div class="cli-card-ico"><i class="ti ${cfg.icon}"></i></div>
        <div class="cli-card-body">
          <div class="cli-card-tit">${CLI_PROC_LABEL[key] || cfg.label}</div>
          <div class="cli-card-desc">${escapeHtml(cfg.info || "")}</div>
        </div>
        ${marca}
      </div>`;
  }).join("");

  const periCards = PERIFERICOS.map((p) => {
    const on = !!(state.perifericos[p.key] && state.perifericos[p.key].on);
    return `
      <div class="cli-card ${on ? "on" : ""}" data-cli-peri="${p.key}">
        <div class="cli-card-ico"><i class="ti ${p.icon}"></i></div>
        <div class="cli-card-body">
          <div class="cli-card-tit">${p.label}</div>
          <div class="cli-card-desc">${escapeHtml(p.info || "")}</div>
        </div>
        <span class="cli-tick ${on ? "on" : ""}">${on ? '<i class="ti ti-check"></i>' : ""}</span>
      </div>`;
  }).join("");

  const pas = state.pasarelas;
  const pasChip = (k, label) => `<div class="canal-chip ${pas[k] ? "on" : ""}" data-cli-pas="${k}">${label}</div>`;
  const pasarelasHtml = `
    <div class="field-block cli-sec" style="border-top:1px solid #eee;margin-top:20px;padding-top:16px">
      <label class="field-label"><i class="ti ti-credit-card"></i> ¿Quieres cobrar en línea? (pasarelas de pago)</label>
      <p class="step-helper">Bitrix24 puede conectarse con pasarelas de pago para cobrar desde cotizaciones, facturas o tu tienda en línea. Marca las que usas o te interesen.</p>
      <div class="canal-grid">
        ${pasChip("stripe", "Stripe")}
        ${pasChip("paypal", "PayPal")}
        ${pasChip("mercadopago", "Mercado Pago")}
      </div>
      <input type="text" data-cli-pas-otros value="${escapeAttr(pas.otros || "")}" placeholder="¿Otra pasarela? escríbela aquí (ej. Culqi, Niubiz…)" style="margin-top:8px">
    </div>`;

  return `
    <p class="step-title">Mi proceso comercial está compuesto por…</p>
    <p class="step-helper">Toca las partes de tu proceso de ventas que usas hoy. Cada una que marques aparece en el menú de la izquierda para que nos cuentes cómo funciona. Contacto, Compañías y Negociación son la base y van siempre.</p>
    <div class="cli-cards">${cards}</div>

    <p class="field-label" style="margin-top:22px"><i class="ti ti-circles-relation"></i> Procesos periféricos</p>
    <p class="step-helper" style="margin-top:2px">Otros procesos que podemos sumar a tu CRM. Marca los que apliquen.</p>
    <div class="cli-cards">${periCards}</div>

    ${pasarelasHtml}`;
}

export function attachClienteProcSel(container, state, onChange) {
  if (!state.entidadesHabilitadas) state.entidadesHabilitadas = {};
  if (!state.perifericos) state.perifericos = {};
  if (!state.pasarelas) state.pasarelas = { stripe: false, paypal: false, mercadopago: false, otros: "" };
  container.querySelectorAll("[data-cli-entidad]").forEach((el) => el.addEventListener("click", () => {
    const k = el.getAttribute("data-cli-entidad");
    state.entidadesHabilitadas[k] = !state.entidadesHabilitadas[k];
    onChange({ rerender: true });
  }));
  container.querySelectorAll("[data-cli-peri]").forEach((el) => el.addEventListener("click", () => {
    const k = el.getAttribute("data-cli-peri");
    if (!state.perifericos[k]) state.perifericos[k] = { on: false };
    state.perifericos[k].on = !state.perifericos[k].on;
    onChange({ rerender: true });
  }));
  container.querySelectorAll("[data-cli-pas]").forEach((el) => el.addEventListener("click", () => {
    const k = el.getAttribute("data-cli-pas"); state.pasarelas[k] = !state.pasarelas[k]; onChange({ rerender: true });
  }));
  const pasOtros = container.querySelector("[data-cli-pas-otros]");
  if (pasOtros) pasOtros.addEventListener("input", (e) => { state.pasarelas.otros = e.target.value; onChange({ rerender: false }); });
}

// Un subproceso (prospección, negociación, etc.) para el cliente.
export function renderClienteEntidad(state, key) {
  const cfg = ENTIDADES[key];
  if (cfg.type === "postventa") return renderPostventaForm(state.entidades[key]);
  const esPipeline = cfg.type === "pipeline";
  const ent = state.entidades[key];
  const pipe = esPipeline ? pipeActivo(state, key) : ent;
  if (!Array.isArray(ent.camposPersonalizados)) ent.camposPersonalizados = [];
  const sk = "ent:" + key;
  const label = (CLI_PROC_LABEL[key] || cfg.label).toLowerCase();

  const intro = CLI_ENT_INTRO[key] ? `<p class="step-helper">${CLI_ENT_INTRO[key]}</p>` : "";

  const flujo = `
    <div class="field-block">
      <label class="field-label">¿Cómo funciona este proceso?</label>
      <p class="step-helper">Cuéntanos con tus palabras cómo se maneja hoy, de principio a fin.</p>
      <textarea data-entity-text="${key}" data-entity-prop="flujo" rows="5" placeholder="Ej. Llega un interesado, lo registramos, lo contactamos y le hacemos seguimiento hasta cerrar o descartar…">${escapeHtml(pipe.flujo || "")}</textarea>
    </div>`;

  // Varios flujos (pipelines) — solo para pipeline distinto de prospectos.
  let pipesBar = "";
  if (esPipeline && key !== "prospectos") {
    const pipes = Array.isArray(ent.pipelines) ? ent.pipelines : [];
    const pIdx = ent.pipelineActivo || 0;
    const chips = pipes.map((p, i) => `
      <div class="pipe-tab ${i === pIdx ? "active" : ""}" data-pipe-tab="${i}"><i class="ti ti-git-branch"></i> ${escapeHtml(p.nombre || ("Flujo " + (i + 1)))}</div>`).join("");
    pipesBar = `
      <div class="field-block cli-sec">
        <label class="field-label">¿Manejas más de un flujo de ${label}?</label>
        <p class="step-helper">Si vendes de varias maneras (por ejemplo, ventas al público y ventas a empresas), cada una puede tener sus propias etapas. Los datos que guardas (campos) son los mismos para todas.</p>
        <div class="pipes-bar">${chips}<button class="pipe-add" data-pipe-add><i class="ti ti-plus"></i> Agregar flujo</button></div>
        <div class="rep-field" style="margin-top:8px"><label>Nombre de este flujo</label>
          <div class="row-flex"><input type="text" data-pipe-nombre value="${escapeAttr(pipe.nombre || "")}" placeholder="Ej. Ventas a empresas">${pipes.length > 1 ? '<button class="icon-btn" data-pipe-remove title="Quitar este flujo"><i class="ti ti-trash"></i></button>' : ""}</div>
        </div>
      </div>`;
  }

  const etapas = esPipeline ? `
    <div class="field-block cli-sec">
      <label class="field-label">¿Qué etapas tiene este proceso?</label>
      <p class="step-helper">${CLI_ETAPAS_INTRO[key] || "Las fases por las que pasa."} Están las etapas de avance (mientras progresa) y las de descarte (cuando no se concreta). Así se ve normalmente:</p>
      ${renderExampleStages(key)}
      ${renderStageList(key, "etapasProgreso", "Etapas de avance", pipe.etapasProgreso, "et-progreso")}
      ${renderStageList(key, "etapasFallo", "Etapas de descarte (cuando no se concreta)", pipe.etapasFallo, "et-descarte")}
    </div>` : "";

  const campos = `
    <div class="field-block cli-sec">
      <label class="field-label">¿Necesitas guardar algún dato especial?</label>
      <p class="step-helper">Los datos básicos ya vienen en Bitrix24. Agrega aquí solo los campos propios de tu negocio que quieras registrar (puedes sumar varios).</p>
      ${renderFieldList(key, ent.camposPersonalizados)}
    </div>`;

  const notaMigra = key === "negociaciones"
    ? "Para migrar negociaciones, lo ideal es migrar también sus contactos y compañías para no perder la relación."
    : "";

  return `
    <p class="step-title">${CLI_PROC_LABEL[key] || cfg.label}</p>
    ${intro}
    ${flujo}
    ${pipesBar}
    ${etapas}
    ${campos}
    ${bloqueComunicacion(sk, ent)}
    ${bloqueAutos(sk, ent)}
    ${bloqueIntegracion(sk, ent)}
    ${bloqueEntregables(sk, ent)}
    ${bloqueMigracion(sk, ent, notaMigra)}
    ${bloqueReporteria(sk, ent, key)}`;
}

// Listeners del subproceso cliente: reusa flujo/etapas/campos/pipelines del dev
// (defensivo) y agrega los bloques comunes.
export function attachClienteEntidad(container, state, onChange) {
  attachProcesoComercialListeners(container, state, onChange);
  attachCliComunes(container, state, onChange);
}

/* ============================================================
   PROCESOS PERIFÉRICOS (solo cliente) — cobranza, aprobación crediticia,
   e-commerce y catálogo. Se guardan en state.perifericos[key].
   ============================================================ */

// Lista simple de texto (etapas / campos) para periféricos.
function renderListaSimple(sk, attr, arr, label, helper, ph) {
  const rows = (arr || []).map((v, i) => `
    <div class="row-flex">
      <input type="text" data-cli-peri-list="${sk}|${attr}" data-cli-peri-idx="${i}" value="${escapeAttr(v)}" placeholder="${ph}">
      <button class="icon-btn" data-cli-peri-del="${sk}|${attr}|${i}"><i class="ti ti-x"></i></button>
    </div>`).join("");
  return `
    <div class="field-block cli-sec">
      <label class="field-label">${label}</label>
      ${helper ? `<p class="step-helper">${helper}</p>` : ""}
      ${rows}
      <button class="add-btn" data-cli-peri-add="${sk}|${attr}"><i class="ti ti-plus" style="margin-right:4px"></i>Agregar</button>
    </div>`;
}

// Periférico genérico (cobranza / aprobación crediticia).
export function renderClientePeriferico(state, key) {
  if (!state.perifericos) state.perifericos = {};
  if (!state.perifericos[key]) state.perifericos[key] = {};
  const p = state.perifericos[key];
  if (!Array.isArray(p.etapas)) p.etapas = [];
  if (!Array.isArray(p.campos)) p.campos = [];
  const sk = "peri:" + key;
  const label = (PERI_LABEL[key] || "Proceso").toLowerCase();

  return `
    <p class="step-title">${PERI_LABEL[key] || "Proceso"}</p>
    <p class="step-helper">Cuéntanos cómo es tu proceso de ${label}; nuestro equipo lo configura en Bitrix24.</p>
    <div class="field-block">
      <label class="field-label">¿Cuál es el objetivo de este proceso?</label>
      <textarea data-cli-peri-txt="${sk}|objetivo" rows="2" placeholder="Ej. Asegurar que todas las ventas a crédito se cobren a tiempo…">${escapeHtml(p.objetivo || "")}</textarea>
    </div>
    <div class="field-block">
      <label class="field-label">¿Cómo funciona hoy, de principio a fin?</label>
      <textarea data-cli-peri-txt="${sk}|flujo" rows="4" placeholder="Describe el proceso con tus palabras…">${escapeHtml(p.flujo || "")}</textarea>
    </div>
    ${renderListaSimple(sk, "etapas", p.etapas, "¿Qué etapas tiene?", "Las fases por las que pasa (ej. Pendiente → Recordatorio enviado → Cobrado / Incobrable).", "Ej. Pendiente de cobro")}
    ${renderListaSimple(sk, "campos", p.campos, "¿Necesitas guardar algún dato especial?", "Solo los datos propios de tu negocio (los básicos ya vienen en Bitrix24).", "Ej. Fecha de vencimiento")}
    ${bloqueComunicacion(sk, p)}
    ${bloqueAutos(sk, p)}
    ${bloqueIntegracion(sk, p)}
    ${bloqueEntregables(sk, p)}
    ${bloqueMigracion(sk, p, "")}
    ${bloqueReporteria(sk, p, key)}`;
}

// E-commerce (cliente): tienda externa o nueva, ventas desde el chat, integración.
export function renderClienteEcommerce(state) {
  if (!state.perifericos) state.perifericos = {};
  if (!state.perifericos.ecommerce) state.perifericos.ecommerce = {};
  const e = state.perifericos.ecommerce;
  const sk = "peri:ecommerce";
  const modo = e.modo || "";
  const opt = (val, tit, desc) => `
    <label class="cli-opt ${modo === val ? "on" : ""}">
      <input type="radio" name="ecom-modo" data-cli-ecom-modo="${val}" ${modo === val ? "checked" : ""}>
      <span><b>${tit}</b><br><span class="step-helper">${desc}</span></span>
    </label>`;

  return `
    <p class="step-title">E-commerce / Tienda en línea</p>
    <p class="step-helper">Cuéntanos cómo quieres vender en línea. Bitrix24 puede conectarse con una tienda que ya tengas o crear una nueva.</p>

    <div class="field-block">
      <label class="field-label">¿Qué prefieres?</label>
      ${opt("externa", "Ya tengo una tienda en línea", "Quiero vincular mi tienda actual (ej. Shopify, WooCommerce, etc.) con Bitrix24.")}
      ${opt("nueva", "Quiero crear una tienda nueva", "Crear una tienda con lo que ofrece Bitrix24.")}
    </div>

    ${modo === "externa" ? `
      <div class="field-block">
        <label class="field-label">¿Qué tienda tienes y qué te gustaría sincronizar?</label>
        <textarea data-cli-ecom-tienda rows="3" placeholder="Ej. Tengo WooCommerce y quiero que los pedidos entren como negociaciones en Bitrix24…">${escapeHtml(e.tiendaExterna || "")}</textarea>
      </div>` : ""}
    ${modo === "nueva" ? `
      <div class="field-block">
        <label class="field-label">Cuéntanos qué te gustaría vender y cómo</label>
        <textarea data-cli-ecom-detalle rows="3" placeholder="Ej. Un catálogo de 50 productos con pago en línea…">${escapeHtml(e.detalle || "")}</textarea>
      </div>` : ""}

    <div class="field-block cli-sec">
      <label class="chk-line"><input type="checkbox" data-cli-ecom-chat ${e.ventasChat ? "checked" : ""}> Me interesan las ventas desde el chat</label>
      <p class="cli-nota"><i class="ti ti-info-circle"></i> Las <b>ventas desde el chat</b> permiten cobrarle al cliente dentro de la misma conversación (WhatsApp, web, redes): le envías un enlace o botón de pago y cierra la compra sin salir del chat. Para cobrar en línea se vinculan pasarelas de pago (las eliges en "Mi proceso comercial está compuesto por…").</p>
    </div>

    ${bloqueIntegracion(sk, e)}`;
}

// Catálogo comercial (cliente): inventario externo a integrar o dentro de Bitrix24.
export function renderClienteCatalogo(state) {
  if (!state.perifericos) state.perifericos = {};
  if (!state.perifericos.catalogo) state.perifericos.catalogo = {};
  const c = state.perifericos.catalogo;
  const modo = c.modo || "";
  const opt = (val, tit, desc) => `
    <label class="cli-opt ${modo === val ? "on" : ""}">
      <input type="radio" name="cat-modo" data-cli-cat-modo="${val}" ${modo === val ? "checked" : ""}>
      <span><b>${tit}</b><br><span class="step-helper">${desc}</span></span>
    </label>`;
  return `
    <p class="step-title">Catálogo de productos</p>
    <p class="step-helper">¿Dónde viven tus productos e inventario? Bitrix24 puede guardarlos o conectarse con el sistema que ya usas.</p>
    <div class="field-block">
      <label class="field-label">¿Cómo quieres manejar tu catálogo?</label>
      ${opt("interno", "Dentro de Bitrix24", "Quiero cargar y gestionar mis productos directamente en Bitrix24.")}
      ${opt("externo", "Lo tengo fuera y quiero integrarlo", "Mi inventario está en otro sistema (ERP, tienda, Excel) y quiero conectarlo con Bitrix24.")}
    </div>
    <div class="field-block">
      <label class="field-label">Cuéntanos un poco más</label>
      <textarea data-cli-cat-detalle rows="3" placeholder="Ej. Tenemos 800 productos en un ERP y queremos que se sincronicen con Bitrix24…">${escapeHtml(c.detalle || "")}</textarea>
    </div>`;
}

// Listeners de los periféricos (genéricos, e-commerce, catálogo).
export function attachClientePeriferico(container, state, onChange) {
  attachCliComunes(container, state, onChange);
  if (!state.perifericos) state.perifericos = {};
  const periOf = (sk) => { const key = sk.split(":")[1]; if (!state.perifericos[key]) state.perifericos[key] = {}; return state.perifericos[key]; };

  container.querySelectorAll("[data-cli-peri-txt]").forEach((el) => el.addEventListener("input", (e) => {
    const [sk, prop] = el.getAttribute("data-cli-peri-txt").split("|");
    periOf(sk)[prop] = e.target.value; onChange({ rerender: false });
  }));
  container.querySelectorAll("[data-cli-peri-list]").forEach((el) => el.addEventListener("input", (e) => {
    const [sk, attr] = el.getAttribute("data-cli-peri-list").split("|");
    const o = periOf(sk); if (!Array.isArray(o[attr])) o[attr] = [];
    o[attr][parseInt(el.getAttribute("data-cli-peri-idx"), 10)] = e.target.value; onChange({ rerender: false });
  }));
  container.querySelectorAll("[data-cli-peri-add]").forEach((el) => el.addEventListener("click", () => {
    const [sk, attr] = el.getAttribute("data-cli-peri-add").split("|");
    const o = periOf(sk); if (!Array.isArray(o[attr])) o[attr] = []; o[attr].push(""); onChange({ rerender: true });
  }));
  container.querySelectorAll("[data-cli-peri-del]").forEach((el) => el.addEventListener("click", () => {
    const [sk, attr, i] = el.getAttribute("data-cli-peri-del").split("|");
    const o = periOf(sk); if (Array.isArray(o[attr])) o[attr].splice(parseInt(i, 10), 1); onChange({ rerender: true });
  }));

  // E-commerce
  container.querySelectorAll("[data-cli-ecom-modo]").forEach((el) => el.addEventListener("change", () => {
    const e = periOf("peri:ecommerce"); e.modo = el.getAttribute("data-cli-ecom-modo"); onChange({ rerender: true });
  }));
  const ecomT = container.querySelector("[data-cli-ecom-tienda]");
  if (ecomT) ecomT.addEventListener("input", (e) => { periOf("peri:ecommerce").tiendaExterna = e.target.value; onChange({ rerender: false }); });
  const ecomD = container.querySelector("[data-cli-ecom-detalle]");
  if (ecomD) ecomD.addEventListener("input", (e) => { periOf("peri:ecommerce").detalle = e.target.value; onChange({ rerender: false }); });
  const ecomC = container.querySelector("[data-cli-ecom-chat]");
  if (ecomC) ecomC.addEventListener("change", (e) => { periOf("peri:ecommerce").ventasChat = e.target.checked; onChange({ rerender: false }); });

  // Catálogo
  container.querySelectorAll("[data-cli-cat-modo]").forEach((el) => el.addEventListener("change", () => {
    const c = periOf("peri:catalogo"); c.modo = el.getAttribute("data-cli-cat-modo"); onChange({ rerender: true });
  }));
  const catD = container.querySelector("[data-cli-cat-detalle]");
  if (catD) catD.addEventListener("input", (e) => { periOf("peri:catalogo").detalle = e.target.value; onChange({ rerender: false }); });
}

export function renderEntityForm(state, key) {
  const cfg = ENTIDADES[key];
  const data = state.entidades[key];

  if (cfg.type === "postventa") return renderPostventaForm(data);

  const cabecera = `
    <div class="pc-form-head">
      <p class="step-title" style="margin:0;display:flex;align-items:center;gap:8px">
        <span class="pc-config-tag"><i class="ti ti-adjustments-alt"></i> Configurando</span>
        <i class="ti ${cfg.icon}" style="color:var(--ae-red)"></i> ${cfg.label}
        <span class="badge">${cfg.type === "pipeline" ? "proceso" : "solo campos"}</span>
      </p>
      <button class="rep-cat-btn" data-form-toggle><i class="ti ti-chevrons-${formColapsado ? "down" : "up"}"></i> ${formColapsado ? "Expandir" : "Minimizar"} todo</button>
    </div>
    <p class="step-helper">${cfg.helper}</p>`;
  if (formColapsado) return cabecera;

  // Secciones en pestañas para evitar el scroll infinito.
  const secciones = cfg.type === "pipeline"
    ? [
        { key: "flujo", label: "Flujo general", icon: "ti-route" },
        { key: "etapas", label: "Etapas", icon: "ti-stack-2" },
        { key: "pasos", label: "Paso a paso", icon: "ti-list-numbers" },
        { key: "campos", label: "Campos", icon: "ti-forms" },
        { key: "autos", label: "Automatizaciones", icon: "ti-settings-automation" }
      ]
    : [
        { key: "campos", label: "Campos", icon: "ti-forms" },
        { key: "autos", label: "Procesos de negocio", icon: "ti-settings-automation" }
      ];
  if (!activeSection || !secciones.some((s) => s.key === activeSection)) activeSection = secciones[0].key;
  const tabsBar = secciones.map((s) => `
    <div class="sec-tab ${s.key === activeSection ? "active" : ""}" data-sec-tab="${s.key}"><i class="ti ${s.icon}"></i> ${s.label}</div>`).join("");

  // Para entidades pipeline: trabajamos sobre el PIPELINE ACTIVO (puede haber varios).
  const esPipeline = cfg.type === "pipeline";
  const pipe = esPipeline ? pipeActivo(state, key) : data;

  // Barra de selección de pipelines. Prospectos NUNCA tiene varios pipelines,
  // así que no mostramos ni el selector ni el campo "Nombre del pipeline".
  const permiteMultiPipeline = esPipeline && key !== "prospectos";
  let pipesBar = "";
  if (permiteMultiPipeline) {
    const pipes = Array.isArray(data.pipelines) ? data.pipelines : [];
    const pIdx = data.pipelineActivo || 0;
    const chips = pipes.map((p, i) => `
      <div class="pipe-tab ${i === pIdx ? "active" : ""}" data-pipe-tab="${i}"><i class="ti ti-git-branch"></i> ${escapeHtml(p.nombre || "Pipeline " + (i + 1))}</div>`).join("");
    pipesBar = `
      <div class="pipes-bar">
        ${chips}
        <button class="pipe-add" data-pipe-add><i class="ti ti-plus"></i> Nuevo pipeline</button>
      </div>
      <div class="field-block">
        <label class="field-label">Nombre del pipeline</label>
        <div class="row-flex">
          <input type="text" data-pipe-nombre value="${escapeAttr(pipe.nombre || "")}" placeholder="Ej. Ventas generales">
          ${pipes.length > 1 ? '<button class="icon-btn" data-pipe-remove title="Quitar este pipeline"><i class="ti ti-trash"></i></button>' : ""}
        </div>
      </div>`;
  }

  let body = "";
  if (activeSection === "flujo") {
    body = `
      <div class="field-block">
        <label class="field-label pc-sec">Flujo del proceso de venta (${cfg.label.toLowerCase()}) <span style="color:#d00">*</span></label>
        <p class="step-helper">En tus palabras, cómo se mueve un registro desde que entra hasta que se cierra o se descarta.</p>
        <textarea data-entity-text="${key}" data-entity-prop="flujo" rows="5" placeholder="Describe el flujo comercial completo…">${escapeHtml(pipe.flujo || "")}</textarea>
      </div>
      ${key === "cotizaciones" ? renderOrigenExternoCotizaciones(data.origenExterno) : ""}`;
  } else if (activeSection === "etapas") {
    body = `
      ${renderStageList(key, "etapasProgreso", "Etapas de progreso", pipe.etapasProgreso, "et-progreso")}
      ${renderStageList(key, "etapasFallo", "Etapas de descarte", pipe.etapasFallo, "et-descarte")}
      ${renderExitoStage(key, pipe.exito || { titulo: "", descripcion: "" })}
      ${renderActividad(key, "actividadEtapas", `Crear las etapas del proceso de ${cfg.label.toLowerCase()}`, pipe.actividadEtapas)}`;
  } else if (activeSection === "pasos") {
    body = renderPasoAPaso(key, pipe.flujoPasos || [], cfg.label);
  } else if (activeSection === "campos") {
    body = renderFieldList(key, pipe.camposPersonalizados)
      + renderActividad(key, "actividadCampos", `Crear los campos y ordenar la ficha de ${cfg.label.toLowerCase()}`, pipe.actividadCampos);
  } else if (activeSection === "autos") {
    body = renderAutomatizaciones(key, pipe.automatizaciones || [], cfg.type);
  }

  return `${cabecera}
    ${pipesBar}
    <div class="sec-tabs">${tabsBar}</div>
    <div class="sec-body">${body}</div>`;
}

function renderActividad(key, slot, label, act) {
  act = act || { descripcion: "", tiempo: "" };
  return `
    <div class="field-block pc-actividad">
      <label class="field-label"><i class="ti ti-clock-bolt" style="color:#056AA1"></i> Actividad - ${label} <span style="font-weight:400;color:var(--text-secondary)">— se suma al iCINE</span></label>
      <input type="text" data-act="${key}" data-act-slot="${slot}" data-act-prop="tiempo" value="${escapeAttr(act.tiempo || "")}" placeholder="Tiempo que tomará (ej. 2 h)" style="max-width:200px">
    </div>`;
}

function renderOrigenExternoCotizaciones(oe) {
  return `
    <div class="field-block">
      <label class="checkbox-row">
        <input type="checkbox" data-cot-bool="usaOtroSoftware" ${oe.usaOtroSoftware ? "checked" : ""}>
        Algunos clientes cotizan en otro software y luego siguen la negociación en Bitrix24
      </label>
    </div>
    ${oe.usaOtroSoftware ? `
    <div class="field-block">
      <label class="field-label">¿En qué software cotizan?</label>
      <input type="text" data-cot-text="cual" value="${escapeAttr(oe.cual)}" placeholder="Ej. Excel, un ERP, otro CRM...">
    </div>
    <div class="field-block">
      <label class="field-label">¿Cómo continúa el proceso una vez que pasa a Bitrix24?</label>
      <textarea data-cot-text="continuidad" rows="2" placeholder="Ej. Se adjunta la cotización como archivo a la negociación, se copian los montos manualmente...">${escapeHtml(oe.continuidad)}</textarea>
    </div>` : ""}`;
}

function renderPostventaForm(data) {
  return `
    <p class="step-title">Post-venta<span class="badge">opcional</span></p>
    <p class="step-helper">Si existe un proceso después de ganar la venta, contanos cómo funciona — sobre todo la facturación, que casi siempre vive fuera de Bitrix24.</p>
    <div class="field-block">
      <label class="checkbox-row">
        <input type="checkbox" data-postventa-bool="facturaERP" ${data.facturaERP ? "checked" : ""}>
        ¿Facturan mediante un ERP o sistema contable externo?
      </label>
    </div>
    ${data.facturaERP ? `
    <div class="field-block">
      <label class="field-label">¿Cuál sistema usan?</label>
      <input type="text" data-postventa-text="erpNombre" value="${escapeAttr(data.erpNombre)}" placeholder="Ej. Contpaqi, SAP Business One, Siigo...">
    </div>
    <div class="field-block">
      <label class="checkbox-row">
        <input type="checkbox" data-postventa-bool="deseaIntegracion" ${data.deseaIntegracion ? "checked" : ""}>
        ¿Les interesa integrar Bitrix24 con ese sistema?
      </label>
    </div>
    ${data.deseaIntegracion ? `
    <div class="field-block">
      <label class="field-label">¿Qué información debería sincronizarse?</label>
      <textarea data-postventa-text="detalleIntegracion" rows="3" placeholder="Ej. Que al ganar la negociación se cree el cliente automáticamente en el ERP, o que el estado de la factura se refleje de vuelta en Bitrix24...">${escapeHtml(data.detalleIntegracion)}</textarea>
    </div>` : ""}` : ""}
    <div class="field-block">
      <label class="field-label">Describí el proceso de post-venta en general</label>
      <textarea data-postventa-text="procesoDescripcion" rows="3" placeholder="Ej. Después de ganar, se agenda instalación, se hace seguimiento de garantía por 6 meses...">${escapeHtml(data.procesoDescripcion)}</textarea>
    </div>`;
}


function renderExitoStage(key, exito) {
  return `
    <div class="field-block">
      <label class="field-label et-exito">Etapa de Éxito <span style="font-weight:400;color:var(--text-secondary)">— única, no se agregan más</span></label>
      <div class="stage-item">
        <input type="text" data-exito="${key}" data-exito-prop="titulo" value="${escapeAttr(exito.titulo || "")}" placeholder="Título de la etapa de éxito (ej. Venta ganada)">
        <textarea data-exito="${key}" data-exito-prop="descripcion" rows="2" placeholder="Descripción: qué ocurre al cerrar exitosamente">${escapeHtml(exito.descripcion || "")}</textarea>
      </div>
    </div>`;
}

function campoPaso(key, i, prop, label, value, placeholder, isTextarea) {
  const campo = isTextarea
    ? `<textarea data-paso="${key}" data-paso-idx="${i}" data-paso-prop="${prop}" rows="2" placeholder="${escapeAttr(placeholder)}">${escapeHtml(value || "")}</textarea>`
    : `<input type="text" data-paso="${key}" data-paso-idx="${i}" data-paso-prop="${prop}" value="${escapeAttr(value || "")}" placeholder="${escapeAttr(placeholder)}">`;
  return `<div class="paso-campo"><label class="paso-lbl">${label}</label>${campo}</div>`;
}

function renderPasoAPaso(key, pasos, label) {
  const nombre = (label || "Prospectos").toLowerCase();
  const rows = pasos.map((p, i) => `
    <div class="paso-item">
      <div class="paso-num">${i + 1}</div>
      <div class="paso-campos">
        ${campoPaso(key, i, "accion", "Siguiente paso", p.accion, "Describe el paso / acción a realizar", true)}
        <div class="paso-grid-2">
          ${campoPaso(key, i, "responsable", "Responsable", p.responsable, "Ej. Asesor comercial", false)}
          ${campoPaso(key, i, "herramienta", "Herramienta / Módulo", (p.herramienta !== undefined ? p.herramienta : "CRM / Prospecto"), "CRM / Prospecto", false)}
        </div>
        ${campoPaso(key, i, "condicion", "Condición o regla", p.condicion, "Opcional", false)}
      </div>
      <button class="icon-btn" data-paso-remove="${key}|${i}"><i class="ti ti-x"></i></button>
    </div>`).join("");
  return `
    <div class="field-block">
      <div class="pc-pasoapaso-head">
        <i class="ti ti-list-numbers"></i>
        <div>
          <div class="pc-pasoapaso-title">Ahora explica el paso a paso del proceso de ${nombre}</div>
          <div class="pc-pasoapaso-sub">Desde que inicia y su progreso hasta su fin (cierre exitoso o fallido).</div>
        </div>
      </div>
      ${rows}
      <button class="add-btn" data-paso-add="${key}"><i class="ti ti-plus" style="margin-right:4px"></i>Agregar paso</button>
    </div>`;
}

function renderAutomatizaciones(key, autos, tipo) {
  const esPipeline = tipo === "pipeline";
  const rows = autos.map((a, i) => `
    <div class="rep-card">
      <div class="auto-head">
        <span class="auto-num">${i + 1}</span>
        <button class="icon-btn" data-auto-remove="${key}|${i}" style="margin-left:auto"><i class="ti ti-x"></i></button>
      </div>
      ${esPipeline ? `<div class="paso-campo"><label class="paso-lbl">Título <span style="font-weight:400;color:var(--text-secondary)">— es lo que irá a la tabla de tiempos del iCINE</span></label>
        <input type="text" data-auto="${key}" data-auto-idx="${i}" data-auto-prop="parametro" value="${escapeAttr(a.parametro || "")}" placeholder='Ej. "Cambio de título y notificaciones"'></div>` : ""}
      <div class="paso-campo"><label class="paso-lbl">¿Qué hace?</label>
        <textarea data-auto="${key}" data-auto-idx="${i}" data-auto-prop="valor" rows="2" placeholder="Describe qué hace la automatización / proceso de negocio (sin el tiempo)">${escapeHtml(a.valor || "")}</textarea></div>
      ${esPipeline ? `<div class="paso-campo"><label class="paso-lbl">Etapa donde se ejecuta</label>
        <input type="text" data-auto="${key}" data-auto-idx="${i}" data-auto-prop="etapa" value="${escapeAttr(a.etapa || "")}" placeholder="Ej. Nuevo Prospecto"></div>` : ""}
      <div class="paso-campo"><label class="paso-lbl"><i class="ti ti-clock-bolt" style="color:#056AA1"></i> Tiempo de desarrollo <span style="font-weight:400;color:var(--text-secondary)">— se suma al iCINE</span></label>
        <input type="text" data-auto="${key}" data-auto-idx="${i}" data-auto-prop="tiempo" value="${escapeAttr(a.tiempo || "")}" placeholder="Ej. 2 h" style="max-width:200px"></div>
    </div>`).join("");

  const titulo = esPipeline
    ? `Automatizaciones <span style="font-weight:400;color:var(--text-secondary)">— título, qué hace, etapa y tiempo</span>`
    : `Procesos de negocio <span style="font-weight:400;color:var(--text-secondary)">— qué hace y tiempo</span>`;
  const ayuda = esPipeline
    ? `El <b>título</b> es lo que aparecerá como tarea en el iCINE, con su tiempo. En "¿Qué hace?" no pongas el tiempo.`
    : `El tiempo de cada proceso se suma a la tabla de tiempos del iCINE.`;
  return `
    <div class="field-block">
      <label class="field-label pc-sec">${titulo}</label>
      <p class="step-helper" style="margin-top:2px;font-size:12px">${ayuda}</p>
      ${rows}
      <button class="add-btn" data-auto-add="${key}"><i class="ti ti-plus" style="margin-right:4px"></i>Agregar ${esPipeline ? "automatización" : "proceso"}</button>
    </div>`;
}

export function renderRolesCRM(state) {
  const roles = state.roles || [];
  const rows = roles.map((r, i) => {
    const chips = PERMISOS_CRM.map((perm) => {
      const on = (r.permisos || []).includes(perm);
      return `<div class="canal-chip ${on ? "on" : ""}" data-rol-perm="${i}|${perm}">${perm}</div>`;
    }).join("");
    return `
      <div class="rep-card">
        <div class="rep-head">
          <input type="text" class="rep-nombre" data-rol-idx="${i}" data-rol-prop="rol" value="${escapeAttr(r.rol || "")}" placeholder="Nombre del rol (ej. Asesor Comercial)">
          <button class="icon-btn" data-rol-remove="${i}"><i class="ti ti-trash"></i></button>
        </div>
        <div class="rep-field"><label>Permisos</label><div class="canal-grid">${chips}</div></div>
        <div class="rep-field"><label>Observaciones</label>
          <input type="text" data-rol-idx="${i}" data-rol-prop="observaciones" value="${escapeAttr(r.observaciones || "")}" placeholder="Para quién es este rol / notas"></div>
      </div>`;
  }).join("");
  return `
    <div class="field-block" style="border:1px solid #e6e6e6;border-radius:12px;padding:12px;margin-bottom:16px;background:#fafafa">
      <p class="field-label" style="font-size:15px;display:flex;align-items:center;justify-content:space-between;cursor:pointer" data-rol-toggle>
        <span><i class="ti ti-users"></i> Roles y permisos en el CRM</span>
        <i class="ti ${rolesColapsado ? "ti-chevron-down" : "ti-chevron-up"}"></i>
      </p>
      ${rolesColapsado ? "" : `
      ${rows}
      <button class="add-btn" data-rol-add><i class="ti ti-plus" style="margin-right:4px"></i>Agregar rol</button>
      <div class="field-block pc-actividad" style="margin-top:12px;margin-bottom:0">
        <label class="field-label"><i class="ti ti-clock-bolt" style="color:#056AA1"></i> Actividad - Crear los roles y permisos <span style="font-weight:400;color:var(--text-secondary)">— se suma al iCINE</span></label>
        <input type="text" data-roles-tiempo value="${escapeAttr(state.rolesTiempo || "")}" placeholder="Tiempo total (ej. 2 h)" style="max-width:200px">
      </div>`}
    </div>`;
}

export function attachProcesoComercialListeners(container, state, onChange) {
  attachEntityMapListeners(container, state, (result) => {
    // Interruptor: activa/desactiva la pieza.
    if (result.toggleKey !== undefined) {
      const key = result.toggleKey;
      state.entidadesHabilitadas[key] = result.checked;
      if (result.checked) {
        activeEntityTab = key;          // al activar, pasa a ser la que se configura
        activeSection = null;
      } else if (activeEntityTab === key) {
        activeEntityTab = entidadesHabilitadasEnOrden(state)[0] || null;  // al apagar la activa, saltar a otra
        activeSection = null;
      }
      onChange({ rerender: true });
      return;
    }
    // Clic en la tarjeta: seleccionar para configurar (encendiéndola si estaba apagada).
    if (result.selectKey !== undefined) {
      const key = result.selectKey;
      if (!ENTIDADES[key].obligatorio && !state.entidadesHabilitadas[key]) {
        state.entidadesHabilitadas[key] = true;  // un clic en una apagada la enciende y la selecciona
      }
      activeEntityTab = key;
      activeSection = null;  // volver a la primera sección al cambiar de pieza
      onChange({ rerender: true });
      return;
    }
    onChange(result);
  });

  // Pestañas de sección dentro de la entidad
  container.querySelectorAll("[data-sec-tab]").forEach((el) => {
    el.addEventListener("click", () => { activeSection = el.getAttribute("data-sec-tab"); onChange({ rerender: true }); });
  });

  // Selector de pipelines (varios pipelines por entidad)
  container.querySelectorAll("[data-pipe-tab]").forEach((el) => el.addEventListener("click", () => {
    state.entidades[activeEntityTab].pipelineActivo = parseInt(el.getAttribute("data-pipe-tab"), 10);
    onChange({ rerender: true });
  }));
  const pipeAdd = container.querySelector("[data-pipe-add]");
  if (pipeAdd) pipeAdd.addEventListener("click", () => {
    const ent = state.entidades[activeEntityTab];
    if (!Array.isArray(ent.pipelines)) return;
    const copiar = window.confirm("¿Copiar la configuración del pipeline actual al nuevo?\n\nAceptar = copiar lo que ya tienes (flujo, etapas, paso a paso, campos y automatizaciones).\nCancelar = crear uno nuevo con los textos por defecto.");
    let nuevo;
    if (copiar) {
      nuevo = JSON.parse(JSON.stringify(ent.pipelines[ent.pipelineActivo || 0]));
      nuevo.nombre = ((nuevo.nombre || "Pipeline").trim()) + " (copia)";
    } else {
      nuevo = { nombre: "Nuevo pipeline", ...pipelineConfig(activeEntityTab) };
    }
    ent.pipelines.push(nuevo);
    ent.pipelineActivo = ent.pipelines.length - 1;
    onChange({ rerender: true });
  });
  const pipeNombre = container.querySelector("[data-pipe-nombre]");
  if (pipeNombre) pipeNombre.addEventListener("input", (e) => { pipeActivo(state, activeEntityTab).nombre = e.target.value; onChange({ rerender: false }); });
  const pipeRemove = container.querySelector("[data-pipe-remove]");
  if (pipeRemove) pipeRemove.addEventListener("click", () => {
    const ent = state.entidades[activeEntityTab];
    if (!Array.isArray(ent.pipelines) || ent.pipelines.length <= 1) return;
    if (!window.confirm("¿Quitar este pipeline? Se perderá su configuración.")) return;
    ent.pipelines.splice(ent.pipelineActivo || 0, 1);
    ent.pipelineActivo = 0;
    onChange({ rerender: true });
  });

  // Explicación global del proceso comercial
  const introEl = container.querySelector("[data-proceso-intro]");
  if (introEl) introEl.addEventListener("input", (e) => { state.procesoIntro = e.target.value; onChange({ rerender: false }); });

  // Capacitación (CIP) del proceso comercial — múltiple
  const cipProc = () => { if (!state.cip) state.cip = {}; if (!Array.isArray(state.cip.proceso)) state.cip.proceso = []; return state.cip.proceso; };
  container.querySelectorAll("[data-pc-cap-prop]").forEach((el) => {
    el.addEventListener("input", (e) => {
      const i = parseInt(el.getAttribute("data-pc-cap-idx"), 10);
      const arr = cipProc();
      if (!arr[i]) arr[i] = { titulo: "", tiempo: "" };
      arr[i][el.getAttribute("data-pc-cap-prop")] = e.target.value;
      onChange({ rerender: false });
    });
  });
  const capAdd = container.querySelector("[data-pc-cap-add]");
  if (capAdd) capAdd.addEventListener("click", () => { cipProc().push({ titulo: "", tiempo: "" }); onChange({ rerender: true }); });
  container.querySelectorAll("[data-pc-cap-remove]").forEach((el) => {
    el.addEventListener("click", () => { cipProc().splice(parseInt(el.getAttribute("data-pc-cap-remove"), 10), 1); onChange({ rerender: true }); });
  });

  // Actividades con tiempo (configurar etapas / crear campos)
  container.querySelectorAll("[data-act-prop]").forEach((el) => {
    el.addEventListener("input", (e) => {
      const key = el.getAttribute("data-act");
      const slot = el.getAttribute("data-act-slot");
      const prop = el.getAttribute("data-act-prop");
      const t = pipeActivo(state, key);
      if (!t[slot] || typeof t[slot] !== "object") t[slot] = { descripcion: "", tiempo: "" };
      t[slot][prop] = e.target.value;
      onChange({ rerender: false });
    });
  });

  // Toggle minimizar Roles y permisos
  const rolToggle = container.querySelector("[data-rol-toggle]");
  if (rolToggle) rolToggle.addEventListener("click", () => { rolesColapsado = !rolesColapsado; onChange({ rerender: true }); });

  // Tiempo de creación de todos los roles
  const rolesT = container.querySelector("[data-roles-tiempo]");
  if (rolesT) rolesT.addEventListener("input", (e) => { state.rolesTiempo = e.target.value; onChange({ rerender: false }); });

  // Toggle minimizar todo el proceso (form de la entidad)
  const formToggle = container.querySelector("[data-form-toggle]");
  if (formToggle) formToggle.addEventListener("click", () => { formColapsado = !formColapsado; onChange({ rerender: true }); });

  // Etapa de cierre exitoso (única por entidad)
  container.querySelectorAll("[data-exito-prop]").forEach((el) => {
    el.addEventListener("input", (e) => {
      const key = el.getAttribute("data-exito");
      const prop = el.getAttribute("data-exito-prop");
      const t = pipeActivo(state, key);
      if (!t.exito || typeof t.exito !== "object") t.exito = { titulo: "", descripcion: "" };
      t.exito[prop] = e.target.value;
      onChange({ rerender: false });
    });
  });

  container.querySelectorAll("textarea[data-entity-text]").forEach((el) => {
    el.addEventListener("input", (e) => {
      const entity = el.getAttribute("data-entity-text");
      const prop = el.getAttribute("data-entity-prop");
      pipeActivo(state, entity)[prop] = e.target.value;
      onChange({ rerender: false });
    });
  });

  container.querySelectorAll("[data-cot-bool]").forEach((el) => {
    el.addEventListener("change", (e) => {
      state.entidades.cotizaciones.origenExterno[el.getAttribute("data-cot-bool")] = e.target.checked;
      onChange({ rerender: true });
    });
  });
  container.querySelectorAll("[data-cot-text]").forEach((el) => {
    el.addEventListener("input", (e) => {
      state.entidades.cotizaciones.origenExterno[el.getAttribute("data-cot-text")] = e.target.value;
      onChange({ rerender: false });
    });
  });

  container.querySelectorAll("[data-postventa-bool]").forEach((el) => {
    el.addEventListener("change", (e) => {
      state.entidades.postventa[el.getAttribute("data-postventa-bool")] = e.target.checked;
      onChange({ rerender: true });
    });
  });
  container.querySelectorAll("[data-postventa-text]").forEach((el) => {
    el.addEventListener("input", (e) => {
      state.entidades.postventa[el.getAttribute("data-postventa-text")] = e.target.value;
      onChange({ rerender: false });
    });
  });

  attachStageListeners(container, state, onChange);
  attachFieldListeners(container, state, onChange);

  // Paso a paso
  container.querySelectorAll("[data-paso-prop]").forEach((el) => el.addEventListener("input", (e) => {
    const key = el.getAttribute("data-paso"); const i = parseInt(el.getAttribute("data-paso-idx"), 10);
    pipeActivo(state, key).flujoPasos[i][el.getAttribute("data-paso-prop")] = e.target.value; onChange({ rerender: false });
  }));
  container.querySelectorAll("[data-paso-add]").forEach((el) => el.addEventListener("click", () => {
    const key = el.getAttribute("data-paso-add");
    { const t = pipeActivo(state, key); (t.flujoPasos = t.flujoPasos || []).push({ accion: "", responsable: "", herramienta: "CRM / Prospecto", condicion: "" }); }
    onChange({ rerender: true });
  }));
  container.querySelectorAll("[data-paso-remove]").forEach((el) => el.addEventListener("click", () => {
    const [key, i] = el.getAttribute("data-paso-remove").split("|");
    pipeActivo(state, key).flujoPasos.splice(parseInt(i, 10), 1); onChange({ rerender: true });
  }));

  // Automatizaciones (tabla)
  container.querySelectorAll("[data-auto-prop]").forEach((el) => el.addEventListener("input", (e) => {
    const key = el.getAttribute("data-auto"); const i = parseInt(el.getAttribute("data-auto-idx"), 10);
    pipeActivo(state, key).automatizaciones[i][el.getAttribute("data-auto-prop")] = e.target.value; onChange({ rerender: false });
  }));
  container.querySelectorAll("[data-auto-add]").forEach((el) => el.addEventListener("click", () => {
    const key = el.getAttribute("data-auto-add");
    { const t = pipeActivo(state, key); (t.automatizaciones = t.automatizaciones || []).push({ parametro: "", valor: "", etapa: "", tiempo: "" }); }
    onChange({ rerender: true });
  }));
  container.querySelectorAll("[data-auto-remove]").forEach((el) => el.addEventListener("click", () => {
    const [key, i] = el.getAttribute("data-auto-remove").split("|");
    pipeActivo(state, key).automatizaciones.splice(parseInt(i, 10), 1); onChange({ rerender: true });
  }));

  // Roles y permisos
  if (!Array.isArray(state.roles)) state.roles = [];
  container.querySelectorAll("[data-rol-prop]").forEach((el) => el.addEventListener("input", (e) => {
    state.roles[parseInt(el.getAttribute("data-rol-idx"), 10)][el.getAttribute("data-rol-prop")] = e.target.value; onChange({ rerender: false });
  }));
  container.querySelectorAll("[data-rol-perm]").forEach((el) => el.addEventListener("click", () => {
    const [i, perm] = el.getAttribute("data-rol-perm").split("|"); const r = state.roles[parseInt(i, 10)];
    r.permisos = r.permisos || [];
    const idx = r.permisos.indexOf(perm);
    if (idx >= 0) r.permisos.splice(idx, 1); else r.permisos.push(perm);
    onChange({ rerender: true });
  }));
  container.querySelectorAll("[data-rol-add]").forEach((el) => el.addEventListener("click", () => {
    state.roles.push({ rol: "", permisos: [], observaciones: "" }); onChange({ rerender: true });
  }));
  container.querySelectorAll("[data-rol-remove]").forEach((el) => el.addEventListener("click", () => {
    state.roles.splice(parseInt(el.getAttribute("data-rol-remove"), 10), 1); onChange({ rerender: true });
  }));
}
