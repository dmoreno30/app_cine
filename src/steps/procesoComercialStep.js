import { ENTIDADES, ORDEN_ENTIDADES, PERMISOS_CRM, ROL_SUPERVISOR } from "../data/config.js";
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
   Al cliente NO se le pide: paso a paso, automatizaciones, actividades,
   tiempos, capacitación ni consideraciones. Sí: qué procesos usa y,
   por proceso, el flujo, las etapas, los campos que necesita, si se
   integra con otro software y si necesita reportería.
   ============================================================ */

// Nombres amables de cada proceso para el cliente.
const CLI_PROC_LABEL = {
  prospectos: "Prospección", negociaciones: "Negociación", contactos: "Gestión de Contacto",
  companias: "Gestión de Compañías", cotizaciones: "Cotización", facturas: "Facturación", postventa: "Post-venta"
};

// Ejemplo de reporte adaptado a cada proceso (placeholder del campo de reportería).
const CLI_REP_EJ = {
  prospectos: "Ej. Cuántos prospectos entran por mes y cuántos se califican",
  negociaciones: "Ej. Oportunidades ganadas vs. perdidas y monto en el pipeline",
  contactos: "Ej. Contactos nuevos por origen o por responsable",
  companias: "Ej. Compañías por industria, tamaño o ubicación",
  cotizaciones: "Ej. Cotizaciones enviadas vs. aceptadas y monto promedio",
  facturas: "Ej. Facturación por mes y facturas pendientes de cobro",
  postventa: "Ej. Tickets de soporte por mes y tiempo de resolución"
};

// "Procesos comerciales" (cliente): selección simple y clara de qué usa.
export function renderClienteProcSel(state) {
  if (!state.entidadesHabilitadas) state.entidadesHabilitadas = {};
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
  return `
    <p class="step-title">Tu proceso comercial</p>
    <p class="step-helper">Tocá las partes de tu proceso de ventas que usás hoy. Cada una que marques aparece en el menú de la izquierda para que nos cuentes cómo funciona. Contacto, Compañías y Negociación son la base y van siempre.</p>
    <div class="cli-cards">${cards}</div>`;
}

export function attachClienteProcSel(container, state, onChange) {
  if (!state.entidadesHabilitadas) state.entidadesHabilitadas = {};
  container.querySelectorAll("[data-cli-entidad]").forEach((el) => el.addEventListener("click", () => {
    const k = el.getAttribute("data-cli-entidad");
    state.entidadesHabilitadas[k] = !state.entidadesHabilitadas[k];
    onChange({ rerender: true });
  }));
}

// Un subproceso (prospección, negociación, etc.) para el cliente: flujo, etapas,
// campos que necesita, integración con otro software y reportería. Sin tiempos.
export function renderClienteEntidad(state, key) {
  const cfg = ENTIDADES[key];
  if (cfg.type === "postventa") return renderPostventaForm(state.entidades[key]);
  const esPipeline = cfg.type === "pipeline";
  const ent = state.entidades[key];
  const pipe = esPipeline ? pipeActivo(state, key) : ent;
  if (!Array.isArray(ent.camposPersonalizados)) ent.camposPersonalizados = [];
  const integ = ent.integracion || { activo: false, detalle: "" };
  const repObj = ent.reporteria || {};
  const repActivo = !!repObj.activo;
  const repItems = Array.isArray(repObj.items) ? repObj.items : (repObj.detalle ? [repObj.detalle] : [""]);

  const flujo = `
    <div class="field-block">
      <label class="field-label">¿Cómo funciona este proceso?</label>
      <p class="step-helper">Contanos con tus palabras cómo se maneja hoy, de principio a fin.</p>
      <textarea data-entity-text="${key}" data-entity-prop="flujo" rows="5" placeholder="Ej. Llega un interesado, lo registramos, lo contactamos y le hacemos seguimiento hasta cerrar o descartar…">${escapeHtml(pipe.flujo || "")}</textarea>
    </div>`;

  const etapas = esPipeline ? `
    <div class="field-block cli-sec">
      <label class="field-label">¿Qué etapas tiene este proceso?</label>
      <p class="step-helper">Las fases por las que pasa (ej. Nuevo → Contactado → Propuesta → Ganado). Agregá las que correspondan.</p>
      ${renderStageList(key, "etapasProgreso", "Etapas de avance", pipe.etapasProgreso, "et-progreso")}
      ${renderStageList(key, "etapasFallo", "Etapas de descarte (cuando no se concreta)", pipe.etapasFallo, "et-descarte")}
    </div>` : "";

  const campos = `
    <div class="field-block cli-sec">
      <label class="field-label">¿Necesitás guardar algún dato especial?</label>
      <p class="step-helper">Los datos básicos ya vienen en Bitrix24. Agregá acá solo los campos propios de tu negocio que quieras registrar (podés sumar varios).</p>
      ${renderFieldList(key, ent.camposPersonalizados)}
    </div>`;

  const integracion = `
    <div class="field-block cli-sec">
      <label class="chk-line"><input type="checkbox" data-cli-ent-integ="${key}" ${integ.activo ? "checked" : ""}> Este proceso necesita conectarse con otro software</label>
      ${integ.activo ? `
        <div class="rep-field" style="margin-top:8px">
          <label>¿Con cuál y para qué?</label>
          <input type="text" data-cli-ent-integ-det="${key}" value="${escapeAttr(integ.detalle || "")}" placeholder="Ej. Con nuestro sistema de facturación, para traer las facturas…">
        </div>` : `<p class="step-helper" style="margin-top:2px;font-size:12px">Marcalo solo si este proceso debe leer o enviar datos a otro sistema que ya usás.</p>`}
    </div>`;

  const ej = CLI_REP_EJ[key] || "Ej. Qué querés medir y cómo verlo";
  const repRows = repItems.map((v, i) => `
    <div class="row-flex">
      <input type="text" data-cli-rep-item="${key}" data-cli-rep-idx="${i}" value="${escapeAttr(v)}" placeholder="${ej}">
      <button class="icon-btn" data-cli-rep-del="${key}|${i}"><i class="ti ti-x"></i></button>
    </div>`).join("");
  const reporteria = `
    <div class="field-block cli-sec">
      <label class="chk-line"><input type="checkbox" data-cli-ent-rep="${key}" ${repActivo ? "checked" : ""}> Necesito reportes o indicadores sobre este proceso</label>
      ${repActivo ? `
        <p class="step-helper" style="margin-top:6px">¿Qué querés que muestre el reporte y de qué manera? Podés agregar varios.</p>
        ${repRows}
        <button class="add-btn" data-cli-rep-add="${key}"><i class="ti ti-plus" style="margin-right:4px"></i>Agregar reporte</button>`
      : `<p class="step-helper" style="margin-top:2px;font-size:12px">Marcalo si querés tableros o reportes de este proceso.</p>`}
    </div>`;

  return `
    <p class="step-title">${CLI_PROC_LABEL[key] || cfg.label}</p>
    ${flujo}
    ${etapas}
    ${campos}
    ${integracion}
    ${reporteria}`;
}

// Listeners del subproceso cliente: reusa flujo/etapas/campos del dev (defensivo)
// y agrega integración y reportería.
export function attachClienteEntidad(container, state, onChange) {
  attachProcesoComercialListeners(container, state, onChange);
  const setEnt = (key, prop, val) => {
    const e = state.entidades[key];
    if (!e[prop] || typeof e[prop] !== "object") e[prop] = { activo: false, detalle: "" };
    e[prop][val.k] = val.v;
  };
  container.querySelectorAll("[data-cli-ent-integ]").forEach((el) => el.addEventListener("change", (e) => {
    setEnt(el.getAttribute("data-cli-ent-integ"), "integracion", { k: "activo", v: e.target.checked }); onChange({ rerender: true });
  }));
  container.querySelectorAll("[data-cli-ent-integ-det]").forEach((el) => el.addEventListener("input", (e) => {
    setEnt(el.getAttribute("data-cli-ent-integ-det"), "integracion", { k: "detalle", v: e.target.value }); onChange({ rerender: false });
  }));
  // Reportería: activación + lista múltiple de reportes.
  const repEnsure = (key) => {
    const e = state.entidades[key];
    if (!e.reporteria || typeof e.reporteria !== "object") e.reporteria = { activo: false, items: [] };
    if (!Array.isArray(e.reporteria.items)) e.reporteria.items = e.reporteria.detalle ? [e.reporteria.detalle] : [];
    return e.reporteria;
  };
  container.querySelectorAll("[data-cli-ent-rep]").forEach((el) => el.addEventListener("change", (e) => {
    const r = repEnsure(el.getAttribute("data-cli-ent-rep")); r.activo = e.target.checked;
    if (r.activo && r.items.length === 0) r.items = [""];
    onChange({ rerender: true });
  }));
  container.querySelectorAll("[data-cli-rep-item]").forEach((el) => el.addEventListener("input", (e) => {
    const r = repEnsure(el.getAttribute("data-cli-rep-item")); r.items[parseInt(el.getAttribute("data-cli-rep-idx"), 10)] = e.target.value; onChange({ rerender: false });
  }));
  container.querySelectorAll("[data-cli-rep-add]").forEach((el) => el.addEventListener("click", () => {
    repEnsure(el.getAttribute("data-cli-rep-add")).items.push(""); onChange({ rerender: true });
  }));
  container.querySelectorAll("[data-cli-rep-del]").forEach((el) => el.addEventListener("click", () => {
    const [k, i] = el.getAttribute("data-cli-rep-del").split("|"); repEnsure(k).items.splice(parseInt(i, 10), 1); onChange({ rerender: true });
  }));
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
