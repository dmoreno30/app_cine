// Versión CLIENTE (extranet) simplificada para módulos técnicos (reportería,
// chatbot, API). Una sola pregunta en lenguaje simple, sin tiempos ni detalle
// técnico. La nota del cliente se guarda en state.notaCliente[key] para que el
// desarrollador la lea y la traduzca luego en la vista completa.
import { escapeHtml, escapeAttr } from "../utils.js";
import { helpBtn } from "../components/help.js";

const CFG = {
  reporteria: {
    titulo: "Reportería",
    pregunta: "¿Qué reportes, tableros o indicadores te gustaría tener?",
    ph: "Ej. Ventas por mes y por vendedor, embudo de oportunidades, cobranzas pendientes…"
  },
  chatbot: {
    titulo: "Chatbot",
    pregunta: "¿Qué te gustaría que haga el chatbot?",
    ph: "Ej. Responder preguntas frecuentes y derivar al vendedor cuando haga falta…"
  },
  api: {
    titulo: "Integración con otro software",
    pregunta: "¿Con qué software necesitás integrarte y para qué?",
    ph: "Ej. Con nuestro sistema de facturación, para traer las facturas a Bitrix24…"
  }
};

export function renderClienteModulo(state, key) {
  const c = CFG[key];
  if (!c) return "";
  const nota = (state.notaCliente && state.notaCliente[key]) || "";
  return `
    <p class="step-title">${c.titulo}</p>
    <p class="step-helper">Contanos lo que necesites con tus palabras; nuestro equipo lo traduce a la solución.</p>
    <div class="field-block">
      <label class="field-label">${c.pregunta}</label>
      <textarea data-cli-nota="${key}" rows="6" placeholder="${escapeHtml(c.ph)}">${escapeHtml(nota)}</textarea>
    </div>`;
}

export function attachClienteModulo(container, state, onChange) {
  if (!state.notaCliente) state.notaCliente = {};
  const el = container.querySelector("[data-cli-nota]");
  if (el) el.addEventListener("input", (e) => { state.notaCliente[el.getAttribute("data-cli-nota")] = e.target.value; onChange({ rerender: false }); });
}

/* ============================================================
   EQUIPO Y ROLES — versión CLIENTE (extranet).
   Paralela a los roles del CRM, pero el cliente solo indica el
   TÍTULO del rol y una DESCRIPCIÓN (múltiple). Los permisos y el
   detalle técnico los define el desarrollador después. Se guarda
   en state.roles[{rol, permisos:[], observaciones}].
   ============================================================ */
function rolesEnsure(state) {
  if (!Array.isArray(state.roles)) state.roles = [];
  if (state.roles.length === 0) state.roles.push({ rol: "", permisos: [], observaciones: "" });
  return state.roles;
}

export function renderClienteRoles(state) {
  const roles = rolesEnsure(state);
  const rows = roles.map((r, i) => `
    <div class="cli-card" style="margin-bottom:12px">
      <div class="row-flex" style="align-items:flex-start">
        <div style="flex:1">
          <label class="field-label">Título del rol</label>
          <input type="text" data-rol-idx="${i}" data-rol-prop="rol" value="${escapeAttr(r.rol || "")}" placeholder="Ej. Vendedor, Supervisor, Administrador…">
          <label class="field-label" style="margin-top:10px">¿Qué hace esta persona?</label>
          <textarea data-rol-idx="${i}" data-rol-prop="observaciones" rows="3" placeholder="Ej. Carga sus oportunidades y hace seguimiento de sus clientes…">${escapeHtml(r.observaciones || "")}</textarea>
        </div>
        ${roles.length > 1 ? `<button class="icon-btn" data-rol-del="${i}" title="Quitar rol"><i class="ti ti-x"></i></button>` : ""}
      </div>
    </div>`).join("");

  return `
    <p class="step-title">Equipo y roles ${helpBtn("roles")}</p>
    <p class="step-helper">Contanos cómo van a interactuar tus vendedores, supervisores u otras personas con el CRM. Para cada rol, indicá un título y qué hace; nosotros definimos los permisos.</p>
    ${rows}
    <button class="add-btn" data-rol-add><i class="ti ti-plus" style="margin-right:4px"></i>Agregar otro rol</button>`;
}

export function attachClienteRoles(container, state, onChange) {
  rolesEnsure(state);
  container.querySelectorAll("[data-rol-idx]").forEach((el) => el.addEventListener("input", (e) => {
    const i = parseInt(el.getAttribute("data-rol-idx"), 10);
    state.roles[i][el.getAttribute("data-rol-prop")] = e.target.value;
    onChange({ rerender: false });
  }));
  const add = container.querySelector("[data-rol-add]");
  if (add) add.addEventListener("click", () => { state.roles.push({ rol: "", permisos: [], observaciones: "" }); onChange({ rerender: true }); });
  container.querySelectorAll("[data-rol-del]").forEach((el) => el.addEventListener("click", () => {
    state.roles.splice(parseInt(el.getAttribute("data-rol-del"), 10), 1); onChange({ rerender: true });
  }));
}
