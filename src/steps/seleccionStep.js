// "Selección de desarrollos" = selector de MACROPROCESOS (jerarquía del documento).
// Solo los marcados aparecen en el árbol. Los no documentados quedan como
// "Próximamente" (no se pueden marcar aún).
//
import { helpBtn } from "../components/help.js";

// Mapeo con los flags internos que lee el generador del iCINE:
//  - "Marketing / Comercial"  -> activa captacion + proceso juntos
//  - "Recursos Humanos"       -> rrhh
//  - "Reportería" (#6)        -> reportes  (macroproceso propio; también se ve en el árbol)
//  - "Otros procesos" (#7)    -> chatbot / api / app (cada uno por separado)

// Macroprocesos de primer nivel, en el orden del documento.
const MACROS = [
  { n: 1, key: "gcd",       icon: "ti-layout-grid",  label: "Gestión Colaborativa digital", soon: true },
  { n: 2, key: "comercial", icon: "ti-businessplan", label: "Marketing / Comercial", desc: "Marketing, prospección, negociación, cotización…" },
  { n: 3, key: "rrhh",      icon: "ti-users-group",  label: "Recursos Humanos", desc: "Procesos de gestión de RRHH" },
  { n: 4, key: "omnicanal", icon: "ti-messages",     label: "Comunicación Omnicanal", soon: true },
  { n: 5, key: "proyectos", icon: "ti-subtask",      label: "Gestión de Proyectos", soon: true },
  { n: 6, key: "reportes",  icon: "ti-chart-bar",    label: "Reportería", desc: "Tableros e indicadores (de tareas u otros procesos)" }
];

// Macroproceso 7 — Otros procesos: módulos sueltos que siguen disponibles.
const OTROS = [
  { key: "chatbot", icon: "ti-message-chatbot", label: "Chatbot", desc: "Bot sobre plataforma vinculada a Bitrix24" },
  { key: "api",     icon: "ti-plug-connected",  label: "API / Integración", desc: "Integración entre Bitrix24 y otro software" },
  { key: "app",     icon: "ti-app-window",      label: "Aplicación", desc: "Aplicación a medida" }
];

function ensureDesarrollos(state) {
  if (!state.desarrollos) state.desarrollos = {};
  const d = state.desarrollos;
  ["captacion", "proceso", "reportes", "chatbot", "api", "app", "rrhh"].forEach((k) => { if (d[k] === undefined) d[k] = false; });
  return d;
}

// ¿Está activo el macroproceso? Comercial = captacion || proceso.
function activo(d, key) {
  if (key === "comercial") return !!(d.captacion || d.proceso);
  return !!d[key];
}

function card(m, on, num, ayuda) {
  const badge = num ? `<span class="sel-num">${num}</span>` : "";
  const help = ayuda ? helpBtn(m.help || m.key) : "";
  return `
    <div class="sel-card ${on ? "on" : ""}" data-toggle-des="${m.key}">
      <div class="sel-check">${on ? '<i class="ti ti-check"></i>' : ""}</div>
      <div class="sel-body">
        <div class="sel-title">${badge}<i class="ti ${m.icon}"></i> ${m.label} ${help}</div>
        <div class="sel-desc">${m.desc}</div>
      </div>
    </div>`;
}
function cardProx(m, ayuda) {
  const help = ayuda ? helpBtn(m.key) : "";
  return `
    <div class="sel-card locked" style="opacity:.6">
      <div class="sel-check"></div>
      <div class="sel-body">
        <div class="sel-title"><span class="sel-num">${m.n}</span><i class="ti ${m.icon}"></i> ${m.label} ${help}</div>
        <div class="sel-lock"><i class="ti ti-clock"></i> Próximamente</div>
      </div>
    </div>`;
}

// --- Tarjeta amable para el cliente (grid, sin numeración técnica) ---
function needCard(m, on) {
  return `
    <button type="button" class="cli-need ${on ? "on" : ""}" data-toggle-des="${m.key}">
      <span class="cli-need-ic"><i class="ti ${m.icon}"></i></span>
      <span class="cli-need-body">
        <span class="cli-need-tit">${m.label}</span>
        <span class="cli-need-desc">${m.desc || ""}</span>
      </span>
      <span class="cli-need-tick">${on ? '<i class="ti ti-check"></i>' : ""}</span>
    </button>`;
}
function needSoon(m) {
  return `
    <div class="cli-need soon">
      <span class="cli-need-ic"><i class="ti ${m.icon}"></i></span>
      <span class="cli-need-body">
        <span class="cli-need-tit">${m.label}</span>
        <span class="cli-need-desc"><i class="ti ti-clock"></i> Próximamente</span>
      </span>
    </div>`;
}

export function renderSeleccionStep(state, modoCliente) {
  const d = ensureDesarrollos(state);

  // ---- Versión CLIENTE: grid de tarjetas claras y acogedoras ----
  if (modoCliente) {
    const macrosCli = MACROS.map((m) => m.soon ? needSoon(m) : needCard(m, activo(d, m.key))).join("");
    const otrosCli = OTROS.map((m) => needCard(m, d[m.key])).join("");
    const algo = Object.values(d).some(Boolean);
    return `
      <p class="step-title">¿Qué necesitas?</p>
      <p class="step-helper">Elige todo lo que tu empresa quiere resolver con Bitrix24. Según lo que marques, te haremos unas pocas preguntas sencillas. Puedes cambiar tu elección cuando quieras.</p>
      <div class="cli-need-grid">${macrosCli}</div>
      <p class="field-label" style="margin-top:20px">Otros procesos</p>
      <div class="cli-need-grid">${otrosCli}</div>
      <div class="cli-nota" style="margin-top:18px"><i class="ti ${algo ? "ti-arrow-down" : "ti-hand-click"}"></i> ${algo ? "Listo. Avanza con <b>Siguiente</b> y te preguntaremos lo necesario para cada punto." : "Toca una o varias opciones para empezar."}</div>`;
  }

  const macros = MACROS.map((m) => m.soon ? cardProx(m, modoCliente) : card(m, activo(d, m.key), m.n, modoCliente)).join("");
  const otros = OTROS.map((m) => card(m, d[m.key], null, modoCliente)).join("");

  const titulo = modoCliente ? "¿Qué necesitas implementar?" : "Selección de desarrollos";
  const ayuda = modoCliente
    ? "Elige lo que tu empresa necesita. Según lo que marques, te haremos unas pocas preguntas."
    : "Marcá los macroprocesos que este cliente necesita. Solo los marcados aparecen en el árbol de la izquierda, y el iCINE incluirá solo esas secciones.";
  const fijos = modoCliente ? "" : `<div class="sel-fixed"><i class="ti ti-lock"></i> Siempre presentes: <b>Datos del cliente</b> al inicio y <b>Generar iCINE</b> al final.</div>`;

  return `
    <p class="step-title">${titulo}</p>
    <p class="step-helper">${ayuda}</p>
    ${fijos}

    <p class="field-label" style="margin-top:6px">Macroprocesos</p>
    <div class="sel-grid">${macros}</div>

    <p class="field-label" style="margin-top:16px"><span class="sel-num">7</span> Otros procesos <span style="font-weight:400;color:var(--text-secondary)">— módulos sueltos</span></p>
    <div class="sel-grid">${otros}</div>`;
}

export function attachSeleccionListeners(container, state, onChange) {
  ensureDesarrollos(state);
  container.querySelectorAll("[data-toggle-des]").forEach((el) => {
    el.addEventListener("click", (e) => {
      if (e.target.closest("[data-help]")) return;   // clic en ayuda: no togglea la tarjeta
      const key = el.getAttribute("data-toggle-des");
      if (key === "comercial") {
        // Marketing / Comercial activa o desactiva todo el macroproceso (captación + proceso).
        const on = state.desarrollos.captacion || state.desarrollos.proceso;
        state.desarrollos.captacion = !on;
        state.desarrollos.proceso = !on;
      } else {
        state.desarrollos[key] = !state.desarrollos[key];
      }
      onChange({ rerender: true });
    });
  });
}
