// Pantalla "Cuéntanos sobre ti" — versión CLIENTE (extranet) de "Detalles de la empresa".
// Tono conversacional, sin tecnicismos ni horas. Escribe en las mismas claves del state
// (cliente, empresa.*, meta.*) para que el iCINE del desarrollador lo lea tal cual.
import { MONEDAS } from "../data/config.js";
import { escapeHtml, escapeAttr } from "../utils.js";

export function renderClienteEmpresa(state) {
  const emp = state.empresa || {};
  const meta = state.meta || {};
  const mon = emp.monedas || {};
  const monedaChips = MONEDAS.map((m) => `
    <div class="canal-chip ${mon[m.key] ? "on" : ""}" data-cli-moneda="${m.key}">${m.label}</div>`).join("");
  const siNo = (v) => `
    <select data-cli-emp="productosEnBitrix">
      <option value="" ${!v ? "selected" : ""}>Selecciona…</option>
      <option value="si" ${v === "si" ? "selected" : ""}>Sí</option>
      <option value="no" ${v === "no" ? "selected" : ""}>No</option>
    </select>`;

  return `
    <p class="step-title">Cuéntanos sobre ti</p>
    <p class="step-helper">Solo unos datos básicos para arrancar tu proyecto. Puedes guardar un borrador y volver más tarde.</p>

    <div class="field-block">
      <label class="field-label">¿Cómo se llama tu empresa?</label>
      <input type="text" data-cli-cliente value="${escapeAttr(state.cliente || "")}" placeholder="Ej. Bicicentro">
    </div>

    <div class="field-block">
      <label class="field-label">¿A qué se dedica tu empresa?</label>
      <p class="step-helper" style="margin-top:2px">Contanos en pocas líneas qué hacen y qué te gustaría mejorar con Bitrix24.</p>
      <textarea data-cli-ne-desc rows="5" placeholder="Ej. Vendemos e instalamos equipos de climatización. Hoy llevamos los clientes en hojas de cálculo y queremos ordenar el proceso de ventas…">${escapeHtml((state.ne && state.ne.descripcion) || "")}</textarea>
    </div>

    <hr style="margin:18px 0;border:none;border-top:1px solid #eee">
    <p class="field-label">Datos de tu cuenta Bitrix24</p>

    <div class="field-block">
      <label class="field-label">URL de tu cuenta</label>
      <input type="text" data-cli-meta="url" value="${escapeAttr(meta.url || "")}" placeholder="Ej. https://tuempresa.bitrix24.es">
    </div>

    <div class="field-block">
      <label class="field-label">¿Qué licencia tienes?</label>
      <input type="text" data-cli-meta="licencia" value="${escapeAttr(meta.licencia || "")}" placeholder="Ej. Standard, Professional, Gratuita…">
    </div>`;
}

export function attachClienteEmpresa(container, state, onChange) {
  if (!state.empresa) state.empresa = {};
  if (!state.empresa.monedas) state.empresa.monedas = {};
  if (!state.meta) state.meta = {};
  if (!state.ne) state.ne = { descripcion: "" };

  const cli = container.querySelector("[data-cli-cliente]");
  if (cli) cli.addEventListener("input", (e) => { state.cliente = e.target.value; onChange({ rerender: false }); });

  const desc = container.querySelector("[data-cli-ne-desc]");
  if (desc) desc.addEventListener("input", (e) => { state.ne.descripcion = e.target.value; onChange({ rerender: false }); });

  container.querySelectorAll("[data-cli-emp]").forEach((el) => {
    const evt = el.tagName === "SELECT" ? "change" : "input";
    el.addEventListener(evt, (e) => { state.empresa[el.getAttribute("data-cli-emp")] = e.target.value; onChange({ rerender: false }); });
  });

  container.querySelectorAll("[data-cli-meta]").forEach((el) => {
    el.addEventListener("input", (e) => { state.meta[el.getAttribute("data-cli-meta")] = e.target.value; onChange({ rerender: false }); });
  });

  container.querySelectorAll("[data-cli-moneda]").forEach((el) => {
    el.addEventListener("click", () => {
      const k = el.getAttribute("data-cli-moneda");
      state.empresa.monedas[k] = !state.empresa.monedas[k];
      onChange({ rerender: true });
    });
  });
}
