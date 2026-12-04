// Árbol del wizard — jerarquía del documento de rediseño.
// Nivel 1: los 6 macroprocesos (desarrollos a elegir). Solo Comercial está
// documentado a fondo; los demás son marcadores ("Próximamente").
// Al entrar a un macroproceso se despliega: a) Configuración general,
// b) Equipo y estructura, c) Macro Procesos (los subprocesos). Cada subproceso
// abre su propio bloque. Navegación por clave; las pestañas se acceden con un clic.
import { ENTIDADES, ORDEN_ENTIDADES, PERIFERICOS, PERI_LABEL, PERI_ICON } from "../data/config.js";
import { escapeHtml } from "../utils.js";

const PROC_LABEL = {
  prospectos: "Prospección",
  negociaciones: "Negociación",
  contactos: "Gestión de Contacto",
  companias: "Gestión de Compañías",
  cotizaciones: "Cotización",
  facturas: "Facturación",
  postventa: "Post-venta"
};

// Áreas de primer nivel. El árbol solo muestra las que tienen nodos activos
// (es decir, los macroprocesos marcados en "Selección de desarrollos"); no hay
// marcadores "Próximamente" en el árbol. El número mapea con la Selección.
const AREAS = [
  { key: "cliente",   label: "Datos del cliente",          icon: "ti-building",        header: true },
  { key: "comercial", label: "2 · Marketing / Comercial",  icon: "ti-businessplan",    header: true },
  { key: "rrhh",      label: "3 · Recursos Humanos",       icon: "ti-users-group",     header: true },
  { key: "reporteria", label: "6 · Reportería",            icon: "ti-chart-bar",       header: true },
  { key: "otros",     label: "7 · Otros procesos",         icon: "ti-puzzle",          header: true },
  { key: "cierre",    label: "Cierre",                     icon: "ti-clipboard-check", header: false }
];

function entidadHabilitada(state, key) {
  return ENTIDADES[key].obligatorio || !!(state.entidadesHabilitadas && state.entidadesHabilitadas[key]);
}

// Lista plana de nodos, en orden, según lo elegido. Navegación por `key`.
export function getArbol(state, opts = {}) {
  const modoCliente = !!opts.modoCliente;
  const d = (state && state.desarrollos) || {};
  const nodes = [];

  // --- Datos del cliente (global, mínimo) ---
  nodes.push({ key: "cliente-datos", label: "Datos del cliente", icon: "ti-building", area: "cliente" });
  // El cliente (extranet) también elige qué necesita.
  nodes.push({ key: "seleccion", label: modoCliente ? "¿Qué necesitas?" : "Selección de desarrollos", icon: "ti-checklist", area: "cliente" });

  // --- Macroproceso 2: Marketing / Comercial (si está marcado) ---
  const comercialOn = d.captacion || d.proceso;
  if (comercialOn) {
    // a) Configuración general (cliente y desarrollador) · b) Equipo (solo desarrollador)
    if (modoCliente) {
      nodes.push({ key: "com-config", label: "Configuración general", icon: "ti-adjustments", area: "comercial", child: true });
      nodes.push({ key: "equipo", label: "Equipo y roles", icon: "ti-users", area: "comercial", child: true });
    } else {
      nodes.push({ key: "com-config", label: "a) Configuración general", icon: "ti-adjustments", area: "comercial", child: true });
      nodes.push({ key: "equipo", label: "b) Equipo y estructura", icon: "ti-users", area: "comercial", child: true });
    }
    // c) Macro Procesos (subprocesos)
    if (d.captacion) nodes.push({ key: "captacion", label: "Marketing (captación)", icon: "ti-antenna", area: "comercial", child: true });
    if (d.proceso) {
      nodes.push({ key: "proc-sel", label: modoCliente ? "Mi proceso comercial" : "Procesos comerciales", icon: "ti-sitemap", area: "comercial", child: true });
      ORDEN_ENTIDADES.forEach((k) => {
        if (entidadHabilitada(state, k)) {
          nodes.push({ key: "proc:" + k, label: PROC_LABEL[k] || ENTIDADES[k].label, icon: ENTIDADES[k].icon, area: "comercial", proc: k, child: true, sub: true });
        }
      });
      // Procesos periféricos — solo en el formulario del cliente.
      if (modoCliente) {
        const peri = (state && state.perifericos) || {};
        PERIFERICOS.forEach((p) => {
          if (peri[p.key] && peri[p.key].on) {
            nodes.push({ key: "peri:" + p.key, label: PERI_LABEL[p.key], icon: PERI_ICON[p.key], area: "comercial", peri: p.key, child: true, sub: true });
          }
        });
      }
    }
  }

  // --- Macroproceso 3: Recursos Humanos ---
  if (d.rrhh) nodes.push({ key: "rrhh", label: "Gestión de RRHH", icon: "ti-users-group", area: "rrhh", child: true });

  // --- Macroproceso 6: Reportería (propio; también vive en el árbol) ---
  if (d.reportes) nodes.push({ key: "reporteria", label: "Reportes y tableros", icon: "ti-chart-bar", area: "reporteria", child: true });

  // --- Macroproceso 7: Otros procesos ---
  if (d.chatbot) nodes.push({ key: "chatbot", label: "Chatbot", icon: "ti-message-chatbot", area: "otros", child: true });
  if (d.api) nodes.push({ key: "api", label: "API / Integración", icon: "ti-plug-connected", area: "otros", child: true });
  if (d.app) nodes.push({ key: "app", label: "Aplicación", icon: "ti-app-window", area: "otros", child: true });

  // --- Cierre ---
  if (!modoCliente) nodes.push({ key: "confirmacion", label: "Generar iCINE", icon: "ti-clipboard-check", area: "cierre" });
  else nodes.push({ key: "cli-finish", label: "Revisar y enviar", icon: "ti-send", area: "cierre" });

  return nodes;
}

/* ============================================================
   RIEL DE PROGRESO — versión CLIENTE (extranet).
   Reemplaza el árbol técnico del desarrollador por un riel en lenguaje
   sencillo, agrupado por necesidad, con estado "completado / actual /
   pendiente", para que la persona sepa dónde está y qué le falta.
   ============================================================ */
const CLI_AREA = {
  cliente: "Tu empresa",
  comercial: "Marketing y ventas",
  rrhh: "Recursos Humanos",
  reporteria: "Reportes",
  otros: "Otros",
  cierre: "Para terminar"
};
// Reetiquetado a lenguaje de cliente (sin numeración ni "a)/b)").
const CLI_LABEL = {
  "cliente-datos": "Tu empresa",
  "seleccion": "¿Qué necesitas?",
  "com-config": "Datos de tu operación",
  "equipo": "Equipo y roles",
  "captacion": "Marketing",
  "proc-sel": "Tu proceso comercial",
  "reporteria": "Reportes y tableros",
  "cli-finish": "Revisar y enviar"
};

const _lleno = (v) => v != null && String(v).trim() !== "";

// ¿La sección tiene contenido cargado por el cliente? (indicador de progreso)
export function nodeCompleto(state, node) {
  const s = state || {};
  const k = node.key;
  try {
    if (k === "cliente-datos") return _lleno(s.cliente) || _lleno(s.ne && s.ne.descripcion) || _lleno(s.meta && s.meta.url);
    if (k === "seleccion") { const d = s.desarrollos || {}; return Object.values(d).some(Boolean); }
    if (k === "com-config") { const e = s.empresa || {}; return [e.razonSocial, e.idFiscal, e.industria, e.tipoProductos, e.direccion].some(_lleno) || (Array.isArray(e.impuestos) && e.impuestos.length > 0) || (Array.isArray(e.origenes) && e.origenes.length > 0) || (Array.isArray(e.tiposContacto) && e.tiposContacto.length > 0); }
    if (k === "equipo") return Array.isArray(s.roles) && s.roles.some((r) => _lleno(r.rol) || _lleno(r.observaciones));
    if (k === "captacion") { const c = s.captacion || {}; return _lleno(c.intro) || (Array.isArray(c.canales) && c.canales.length > 0) || (c.campanas && Object.values(c.campanas).some(Boolean)); }
    if (k === "proc-sel") { const p = s.perifericos || {}; const pas = s.pasarelas || {}; return Object.values(p).some((x) => x && x.on) || ["stripe", "paypal", "mercadopago"].some((v) => pas[v]) || _lleno(pas.otros); }
    if (node.proc) { const ent = (s.entidades || {})[node.proc] || {}; const pipe = (Array.isArray(ent.pipelines) && ent.pipelines[ent.pipelineActivo || 0]) || ent; return _lleno(pipe.flujo) || (Array.isArray(ent.camposPersonalizados) && ent.camposPersonalizados.length > 0) || (Array.isArray(pipe.etapasProgreso) && pipe.etapasProgreso.length > 0) || _lleno(ent.comunicacion); }
    if (node.peri) { const p = (s.perifericos || {})[node.peri] || {}; return _lleno(p.objetivo) || _lleno(p.flujo) || _lleno(p.modo) || _lleno(p.detalle) || _lleno(p.comunicacion) || (Array.isArray(p.etapas) && p.etapas.length > 0); }
    if (k === "reporteria" || k === "chatbot" || k === "api") return _lleno((s.notaCliente || {})[k]);
    if (k === "app") { const a = s.app || {}; return _lleno(a.descripcion) || _lleno(a.tipo); }
  } catch (e) { /* noop */ }
  return false;
}

export function cliLabel(node) { return CLI_LABEL[node.key] || node.label; }

export function renderArbolCliente(currentKey, nodes, state) {
  const bloques = AREAS.map((area) => {
    const hojas = nodes.filter((n) => n.area === area.key);
    if (!hojas.length) return "";
    const items = hojas.map((n) => {
      const cur = n.key === currentKey;
      const done = !cur && nodeCompleto(state, n);
      const mark = cur
        ? '<span class="cq-dot cur"></span>'
        : done ? '<span class="cq-dot done"><i class="ti ti-check"></i></span>' : '<span class="cq-dot"></span>';
      const cls = ["cq-leaf"];
      if (cur) cls.push("active");
      if (done) cls.push("done");
      if (n.sub) cls.push("sub");
      return `<button class="${cls.join(" ")}" data-goto-key="${n.key}">${mark}<span class="cq-label">${escapeHtml(cliLabel(n))}</span></button>`;
    }).join("");
    return `<div class="cq-group"><div class="cq-group-h">${escapeHtml(CLI_AREA[area.key] || area.label)}</div>${items}</div>`;
  }).join("");
  return `<nav class="cli-rail" aria-label="Progreso del formulario">${bloques}</nav>`;
}

export function renderArbol(currentKey, nodes) {
  const curIdx = nodes.findIndex((n) => n.key === currentKey);
  const bloques = AREAS.map((area) => {
    const hojas = nodes.filter((n) => n.area === area.key);
    if (!hojas.length) return "";
    const items = hojas.map((n) => {
      const idx = nodes.indexOf(n);
      const cls = ["wz-leaf"];
      if (n.key === currentKey) cls.push("active");
      else if (idx < curIdx) cls.push("done");
      if (n.child) cls.push("child");
      if (n.sub) cls.push("sub");
      return `<div class="${cls.join(" ")}" data-goto-key="${n.key}"><i class="ti ${n.icon}"></i><span>${n.label}</span></div>`;
    }).join("");
    const header = area.header ? `<div class="wz-area-h"><i class="ti ${area.icon}"></i>${area.label}</div>` : "";
    return `<div class="wz-area">${header}${items}</div>`;
  }).join("");
  return `<nav class="wizard-tree" aria-label="Navegación del desarrollo">${bloques}</nav>`;
}

export { AREAS, PROC_LABEL };
