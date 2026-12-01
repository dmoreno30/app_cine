// Versión CLIENTE (extranet) simplificada para módulos técnicos (reportería,
// chatbot, API). Una sola pregunta en lenguaje simple, sin tiempos ni detalle
// técnico. La nota del cliente se guarda en state.notaCliente[key] para que el
// desarrollador la lea y la traduzca luego en la vista completa.
import { escapeHtml } from "../utils.js";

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
