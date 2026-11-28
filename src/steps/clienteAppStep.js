// Pantalla "Tu aplicación" — versión CLIENTE (extranet).
// Preguntas lógicas y simples para una persona no técnica. Escribe en las mismas
// claves de state.app que usa el desarrollador, para que el iCINE lo lea igual.
// NO se le pregunta al cliente: endpoints, permisos/alcances, actividades ni
// restricción de usuarios (eso lo completa el desarrollador).
import { APP_WIDGET_ZONAS, APP_CRM_ENTIDADES, APP_CRM_UBICACION } from "../data/config.js";
import { escapeHtml, escapeAttr } from "../utils.js";

export function renderClienteApp(state) {
  const a = state.app || {};
  const esWidget = a.tipo === "widget";
  const esCRM = esWidget && a.widgetZona === "crm";

  // Tarjetas de "¿cómo querés que se vea?" con su explicación visible.
  const tipoCards = `
    <div class="opt-card ${a.tipo === "general" ? "on" : ""}" data-cliapp-tipo="general">
      <div class="opt-head"><i class="ti ti-layout-navbar"></i> Una sección aparte</div>
      <div class="opt-desc">Una pantalla propia dentro de Bitrix24, como un módulo nuevo al que entrás desde el menú.</div>
    </div>
    <div class="opt-card ${a.tipo === "widget" ? "on" : ""}" data-cliapp-tipo="widget">
      <div class="opt-head"><i class="ti ti-layout-sidebar-right"></i> Un panel dentro de una pantalla (widget)</div>
      <div class="opt-desc">Un recuadro que aparece embebido dentro de una pantalla que ya usás, por ejemplo dentro de la ficha de un cliente.</div>
    </div>`;

  const zonas = APP_WIDGET_ZONAS.map((z) =>
    `<div class="canal-chip ${a.widgetZona === z.key ? "on" : ""}" data-cliapp-zona="${z.key}">${escapeHtml(z.label)}</div>`
  ).join("");

  const entidades = APP_CRM_ENTIDADES.map((e) =>
    `<label class="chk-line"><input type="checkbox" data-cliapp-ent="${e.key}" ${(a.crmEntidades || []).includes(e.key) ? "checked" : ""}> ${escapeHtml(e.label)}</label>`
  ).join("");

  const ubic = APP_CRM_UBICACION.map((u) =>
    `<option value="${u.key}" ${a.crmUbicacion === u.key ? "selected" : ""}>${escapeHtml(u.label)}</option>`
  ).join("");

  return `
    <p class="step-title">Tu aplicación</p>
    <p class="step-helper">Contanos qué necesitás con tus palabras. Con esto nuestro equipo la diseña; no hace falta que sepas nada técnico.</p>

    <div class="field-block">
      <label class="field-label">¿Qué querés que haga la aplicación?</label>
      <textarea data-cliapp-desc rows="4" placeholder="Ej. Que los técnicos puedan registrar desde el celular las visitas a clientes y queden guardadas junto a la venta…">${escapeHtml(a.descripcion || "")}</textarea>
    </div>

    <div class="field-block">
      <label class="field-label">¿Cómo querés que se vea dentro de Bitrix24?</label>
      <div class="opt-grid">${tipoCards}</div>
    </div>

    ${esWidget ? `
    <div class="field-block">
      <label class="field-label">¿Dónde querés que aparezca?</label>
      <div class="canal-grid">${zonas}</div>
    </div>` : ""}

    ${esCRM ? `
    <div class="field-block">
      <label class="field-label">¿En qué fichas querés verla? <span style="font-weight:400;color:var(--text-secondary)">— podés marcar varias</span></label>
      ${entidades}
    </div>
    <div class="field-block">
      <label class="field-label">¿En qué parte de la ficha?</label>
      <select data-cliapp-ubic>${ubic}</select>
    </div>` : ""}

    <div class="field-block" style="border-top:1px solid #eee;margin-top:16px;padding-top:14px">
      <label class="chk-line"><input type="checkbox" data-cliapp-integ ${a.requiereIntegracion ? "checked" : ""}> La aplicación necesita conectarse con otro software (leer o enviar datos a otro sistema que ya usás)</label>
      ${a.requiereIntegracion ? `
        <div class="rep-field" style="margin-top:8px">
          <label>¿Con cuál y para qué?</label>
          <input type="text" data-cliapp-integ-detalle value="${escapeAttr(a.integracionDetalle || "")}" placeholder="Ej. Con nuestro sistema de facturación, para traer las facturas…">
        </div>` : `<p class="step-helper" style="margin-top:2px;font-size:12px">Marcalo solo si la app tiene que compartir información con otro programa.</p>`}
    </div>`;
}

export function attachClienteApp(container, state, onChange) {
  if (!state.app) state.app = {};
  const a = state.app;
  if (!Array.isArray(a.crmEntidades)) a.crmEntidades = [];

  const desc = container.querySelector("[data-cliapp-desc]");
  if (desc) desc.addEventListener("input", (e) => { a.descripcion = e.target.value; onChange({ rerender: false }); });

  container.querySelectorAll("[data-cliapp-tipo]").forEach((el) => el.addEventListener("click", () => {
    a.tipo = el.getAttribute("data-cliapp-tipo"); onChange({ rerender: true });
  }));

  container.querySelectorAll("[data-cliapp-zona]").forEach((el) => el.addEventListener("click", () => {
    a.widgetZona = el.getAttribute("data-cliapp-zona"); onChange({ rerender: true });
  }));

  container.querySelectorAll("[data-cliapp-ent]").forEach((el) => el.addEventListener("change", (e) => {
    const key = el.getAttribute("data-cliapp-ent");
    if (e.target.checked) { if (!a.crmEntidades.includes(key)) a.crmEntidades.push(key); }
    else { a.crmEntidades = a.crmEntidades.filter((k) => k !== key); }
    onChange({ rerender: false });
  }));

  const ubic = container.querySelector("[data-cliapp-ubic]");
  if (ubic) ubic.addEventListener("change", (e) => { a.crmUbicacion = e.target.value; onChange({ rerender: false }); });

  const integ = container.querySelector("[data-cliapp-integ]");
  if (integ) integ.addEventListener("change", (e) => { a.requiereIntegracion = e.target.checked; onChange({ rerender: true }); });

  const integD = container.querySelector("[data-cliapp-integ-detalle]");
  if (integD) integD.addEventListener("input", (e) => { a.integracionDetalle = e.target.value; onChange({ rerender: false }); });
}
