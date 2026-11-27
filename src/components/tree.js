// Árbol del wizard — jerarquía del documento de rediseño.
// Nivel 1: los 6 macroprocesos (desarrollos a elegir). Solo Comercial está
// documentado a fondo; los demás son marcadores ("Próximamente").
// Al entrar a un macroproceso se despliega: a) Configuración general,
// b) Equipo y estructura, c) Macro Procesos (los subprocesos). Cada subproceso
// abre su propio bloque. Navegación por clave; las pestañas se acceden con un clic.
import { ENTIDADES, ORDEN_ENTIDADES } from "../data/config.js";

const PROC_LABEL = {
  prospectos: "Prospección",
  negociaciones: "Negociación",
  contactos: "Gestión de Contacto",
  companias: "Gestión de Compañías",
  cotizaciones: "Cotización",
  facturas: "Facturación",
  postventa: "Post-venta"
};

// Áreas de primer nivel. `soon`: marcador siempre; `soonIfEmpty`: marcador solo
// si no tiene nodos activos. El número refleja el orden de los macroprocesos del documento.
const AREAS = [
  { key: "cliente",   label: "Datos del cliente",                 icon: "ti-building",       header: true },
  { key: "gcd",       label: "1 · Gestión Colaborativa digital",  icon: "ti-layout-grid",    header: true, soon: true },
  { key: "comercial", label: "2 · Marketing / Comercial",         icon: "ti-businessplan",   header: true },
  { key: "rrhh",      label: "3 · Recursos Humanos",              icon: "ti-users-group",    header: true, soonIfEmpty: true },
  { key: "omnicanal", label: "4 · Comunicación Omnicanal",        icon: "ti-messages",       header: true, soon: true },
  { key: "proyectos", label: "5 · Gestión de Proyectos",          icon: "ti-subtask",        header: true, soon: true },
  { key: "otros",     label: "6 · Otros procesos",                icon: "ti-puzzle",         header: true, soonIfEmpty: true },
  { key: "cierre",    label: "Cierre",                            icon: "ti-clipboard-check", header: false }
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
  if (!modoCliente) nodes.push({ key: "seleccion", label: "Selección de desarrollos", icon: "ti-checklist", area: "cliente" });

  // --- Macroproceso 2: Marketing / Comercial ---
  // a) Configuración general · b) Equipo y estructura (solo desarrollador)
  if (!modoCliente) {
    nodes.push({ key: "com-config", label: "a) Configuración general", icon: "ti-adjustments", area: "comercial", child: true });
    nodes.push({ key: "equipo", label: "b) Equipo y estructura", icon: "ti-users", area: "comercial", child: true });
  }
  // c) Macro Procesos (subprocesos)
  if (d.captacion) nodes.push({ key: "captacion", label: "Marketing (captación)", icon: "ti-antenna", area: "comercial", child: true });
  if (d.proceso) {
    nodes.push({ key: "proc-sel", label: "Procesos comerciales", icon: "ti-sitemap", area: "comercial", child: true });
    ORDEN_ENTIDADES.forEach((k) => {
      if (entidadHabilitada(state, k)) {
        nodes.push({ key: "proc:" + k, label: PROC_LABEL[k] || ENTIDADES[k].label, icon: ENTIDADES[k].icon, area: "comercial", proc: k, child: true, sub: true });
      }
    });
  }
  if (d.reportes) nodes.push({ key: "reporteria", label: "Reportería", icon: "ti-chart-bar", area: "comercial", child: true });

  // --- Macroproceso 3: Recursos Humanos ---
  if (d.rrhh) nodes.push({ key: "rrhh", label: "Gestión de RRHH", icon: "ti-users-group", area: "rrhh", child: true });

  // --- Macroproceso 6: Otros procesos (módulos en reubicación) ---
  if (d.chatbot) nodes.push({ key: "chatbot", label: "Chatbot", icon: "ti-message-chatbot", area: "otros", child: true });
  if (d.api) nodes.push({ key: "api", label: "API / Integración", icon: "ti-plug-connected", area: "otros", child: true });
  if (d.app) nodes.push({ key: "app", label: "Aplicación", icon: "ti-app-window", area: "otros", child: true });

  // --- Cierre ---
  if (!modoCliente) nodes.push({ key: "confirmacion", label: "Generar iCINE", icon: "ti-clipboard-check", area: "cierre" });

  return nodes;
}

function placeholder() {
  return `<div class="wz-leaf wz-soon"><i class="ti ti-dots"></i><span>Próximamente</span></div>`;
}

export function renderArbol(currentKey, nodes) {
  const curIdx = nodes.findIndex((n) => n.key === currentKey);
  const bloques = AREAS.map((area) => {
    const hojas = nodes.filter((n) => n.area === area.key);
    if (!hojas.length) {
      if (area.soon || area.soonIfEmpty) {
        return `<div class="wz-area"><div class="wz-area-h"><i class="ti ${area.icon}"></i>${area.label}</div>${placeholder()}</div>`;
      }
      return "";
    }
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
