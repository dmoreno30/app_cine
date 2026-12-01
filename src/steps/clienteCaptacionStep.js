// Marketing / captación — versión CLIENTE (extranet). Lenguaje simple, SIN horas ni flujo técnico.
// Escribe en state.captacion.canales (mismas claves que usa el desarrollador):
//   { tipo, nombre, url, colapsado, flujo:[{ accion:"Atención de mensajes entrantes", responsable:<quién>, condicion:"", tiempo:"" }] }
// y en state.captacion.campanas = { email, whatsapp, sms } (campañas salientes).
import { escapeHtml, escapeAttr } from "../utils.js";

// Catálogo de canales para el cliente (no reutiliza config: aquí WhatsApp es referencia y no hay Tienda virtual).
const CANALES_CLIENTE = [
  { key: "facebook", label: "Facebook", icon: "ti-brand-facebook" },
  { key: "instagram", label: "Instagram", icon: "ti-brand-instagram" },
  { key: "whatsapp", label: "WhatsApp", icon: "ti-brand-whatsapp" },
  { key: "email", label: "Correo electrónico", icon: "ti-mail" },
  { key: "formularios", label: "Formularios del CRM", icon: "ti-forms" },
  { key: "widget", label: "Widget para sitio web", icon: "ti-browser-plus" },
  { key: "sitebitrix", label: "Página web (Bitrix24 Sites)", icon: "ti-world-www" },
  { key: "chatvivo", label: "Chat en vivo", icon: "ti-messages" },
  { key: "telegram", label: "Telegram", icon: "ti-brand-telegram" },
  { key: "tiktok", label: "TikTok", icon: "ti-brand-tiktok" },
  { key: "linkedin", label: "LinkedIn", icon: "ti-brand-linkedin" },
  { key: "manual", label: "Creado manualmente", icon: "ti-pencil-plus" },
  { key: "otros", label: "Otros", icon: "ti-dots" }
];
const LABEL = Object.fromEntries(CANALES_CLIENTE.map((c) => [c.key, c.label]));
const ICON = Object.fromEntries(CANALES_CLIENTE.map((c) => [c.key, c.icon]));

// Etiqueta del campo URL/dato principal, adaptada a cada canal.
const URL_LABEL = {
  facebook: "URL de tu página de Facebook",
  instagram: "URL de tu perfil de Instagram",
  whatsapp: "¿Qué número de WhatsApp vas a conectar?",
  email: "¿Qué correo electrónico vas a conectar?",
  formularios: "¿En qué página web está (o irá) el formulario?",
  widget: "¿En qué página web irá el widget?",
  sitebitrix: "Si ya tienes un dominio, escríbelo aquí",
  chatvivo: "¿En qué página web está (o irá) el chat en vivo?",
  telegram: "URL o usuario de tu canal / bot de Telegram",
  tiktok: "URL de tu perfil de TikTok",
  linkedin: "URL de tu página de LinkedIn"
};
const URL_PH = {
  whatsapp: "Ej. +51 999 888 777",
  email: "Ej. ventas@tuempresa.com",
  sitebitrix: "Ej. www.tuempresa.com (opcional)",
  telegram: "Ej. @tuempresa"
};
// Canales que NO piden URL/dato principal (solo responsable).
const SIN_URL = new Set(["manual"]);

const NECESITA_ACCESO = new Set(["facebook", "instagram", "telegram", "widget", "formularios", "email"]);

// Notas de canales que requieren una herramienta/licencia externa (tono suave).
const NOTA_EXTERNA = {
  whatsapp: "Para conectar WhatsApp se necesita una aplicación externa (como Wazzup) que requiere una licencia aparte, que debe adquirir tu empresa. No te preocupes: nosotros te asesoramos para conseguirla y la configuramos.",
  tiktok: "TikTok no se conecta directo a Bitrix24: requiere una herramienta externa con licencia aparte que debe adquirirse. No te preocupes, nosotros te proponemos la mejor opción y la configuramos.",
  linkedin: "LinkedIn no se conecta directo a Bitrix24: requiere una herramienta externa con licencia aparte que debe adquirirse. No te preocupes, nosotros te proponemos la mejor opción y la configuramos."
};
// Notas informativas (positivas) de algunos canales.
const NOTA_INFO = {
  email: "Vincularemos tu correo a Bitrix24: cada mensaje entrante podrá crear automáticamente un prospecto, sin que tengas que cargarlo a mano.",
  sitebitrix: "Bitrix24 puede crear tu página web (Sites). El dominio se adquiere aparte; si todavía no tienes uno, nosotros te ayudamos a conseguirlo."
};

// Notas de las campañas salientes.
const CAMPANAS = [
  { key: "email", label: "Campañas por correo (Email marketing)", icon: "ti-mail-fast",
    nota: "Envío masivo de correos a tus contactos desde Bitrix24, con seguimiento de aperturas y clics." },
  { key: "whatsapp", label: "Campañas por WhatsApp", icon: "ti-brand-whatsapp",
    nota: "Para envíos masivos por WhatsApp se recomienda WhatsApp oficial (WABA), que requiere una cuenta aparte. Te asesoramos para obtenerla y configurarla." },
  { key: "sms", label: "Campañas por SMS", icon: "ti-message-2",
    nota: "El SMS no funciona de forma nativa en Bitrix24: se conecta con un proveedor externo que debe contratarse. Te ayudamos a elegirlo y conectarlo." }
];

function quienDe(c) { return (c.flujo && c.flujo[0] && c.flujo[0].responsable) || ""; }

export function renderClienteCaptacion(state) {
  const cap = state.captacion || { intro: "", canales: [], campanas: {} };
  const canales = Array.isArray(cap.canales) ? cap.canales : [];
  const campanas = cap.campanas || {};

  const menu = CANALES_CLIENTE.map((c) => `
    <div class="canal-chip" data-cli-cap-add="${c.key}"><i class="ti ${c.icon}"></i>${c.label}</div>`).join("");

  const tarjetas = canales.map((c, i) => {
    const tipo = c.tipo || "otros";
    const colapsado = !!c.colapsado;
    const notaExterna = NOTA_EXTERNA[tipo] ? `<p class="cli-nota cli-nota--warn"><i class="ti ti-plug-connected-x"></i> ${NOTA_EXTERNA[tipo]}</p>` : "";
    const notaInfo = NOTA_INFO[tipo] ? `<p class="cli-nota"><i class="ti ti-info-circle"></i> ${NOTA_INFO[tipo]}</p>` : "";
    const notaAcceso = NECESITA_ACCESO.has(tipo) ? `<p class="cli-nota"><i class="ti ti-key"></i> Necesitarás tener a la mano los accesos de ${LABEL[tipo] || "este canal"} (usuario/clave o permisos de administrador).</p>` : "";

    // Campo principal: URL/dato del canal (adaptado). "otros" pide el nombre del canal; "manual" no pide nada.
    let campoPrincipal = "";
    if (tipo === "otros") {
      campoPrincipal = `
        <div class="field-block">
          <label class="field-label">¿Qué canal es?</label>
          <input type="text" data-cli-cap="${i}" data-cli-cap-prop="nombre" value="${escapeAttr(c.nombre || "")}" placeholder="Ej. YouTube, un marketplace, etc.">
        </div>`;
    } else if (!SIN_URL.has(tipo)) {
      campoPrincipal = `
        <div class="field-block">
          <label class="field-label">${URL_LABEL[tipo] || "URL del sitio a conectar"}</label>
          <input type="text" data-cli-cap="${i}" data-cli-cap-prop="url" value="${escapeAttr(c.url || "")}" placeholder="${escapeAttr(URL_PH[tipo] || "https://…")}">
        </div>`;
    }

    const cuerpo = colapsado ? "" : `
      <div class="cli-canal-body">
        ${campoPrincipal}
        <div class="field-block">
          <label class="field-label">¿Quién atenderá los mensajes que lleguen por aquí?</label>
          <input type="text" data-cli-cap="${i}" data-cli-cap-prop="responsable" value="${escapeAttr(quienDe(c))}" placeholder="Ej. Equipo de ventas, un asesor específico…">
        </div>
        ${notaInfo}${notaExterna}${notaAcceso}
      </div>`;
    const sub = (c.url || "").trim() || (c.nombre || "").trim();
    const resumen = colapsado && sub ? ` <span class="cli-canal-sub">— ${escapeHtml(sub)}</span>` : "";
    return `
      <div class="cli-canal-card ${colapsado ? "is-colapsado" : ""}">
        <div class="cli-canal-head">
          <span class="cli-canal-name"><i class="ti ${ICON[tipo] || "ti-plug-connected"}"></i> ${escapeHtml(LABEL[tipo] || "Canal")}${resumen}</span>
          <span class="cli-canal-acts">
            <button class="icon-btn" data-cli-cap-toggle="${i}" title="${colapsado ? "Expandir" : "Minimizar"}"><i class="ti ${colapsado ? "ti-chevron-down" : "ti-chevron-up"}"></i></button>
            <button class="icon-btn" data-cli-cap-remove="${i}" title="Quitar"><i class="ti ti-x"></i></button>
          </span>
        </div>
        ${cuerpo}
      </div>`;
  }).join("");

  const campanaRows = CAMPANAS.map((cm) => {
    const on = !!campanas[cm.key];
    return `
      <div class="cli-camp ${on ? "on" : ""}">
        <label class="chk-line"><input type="checkbox" data-cli-camp="${cm.key}" ${on ? "checked" : ""}> <i class="ti ${cm.icon}" style="margin-right:4px"></i>${cm.label}</label>
        ${on ? `<p class="cli-nota" style="margin-left:26px"><i class="ti ti-info-circle"></i> ${cm.nota}</p>` : ""}
      </div>`;
  }).join("");

  return `
    <p class="step-title">Marketing: ¿cómo llegan tus clientes?</p>
    <p class="step-helper">Aquí conectamos todos los canales por los que te contactan tus clientes para que cada mensaje entre ordenado a Bitrix24 y se convierta en un prospecto. Elige los canales, dinos quién los atenderá y de lo técnico nos encargamos nosotros. <b>Puedes agregar el mismo canal varias veces</b> (por ejemplo, dos páginas de Facebook o dos números de WhatsApp).</p>

    <div class="field-block">
      <label class="field-label">Cuéntanos en pocas palabras cómo atiendes hoy a quienes te escriben</label>
      <textarea data-cli-cap-intro rows="3" placeholder="Ej. Hoy nos escriben por Facebook e Instagram y respondemos desde el celular, sin un orden claro…">${escapeHtml(cap.intro || "")}</textarea>
    </div>

    <p class="field-label">Agrega tus canales</p>
    <p class="step-helper" style="margin-top:2px">Toca un canal para agregarlo. Puedes repetir el mismo canal tantas veces como necesites.</p>
    <div class="canal-grid">${menu}</div>

    <div class="cli-canal-list">${tarjetas || '<p class="step-helper" style="margin-top:12px">Aún no agregaste canales. Toca uno de arriba para empezar.</p>'}</div>

    <div class="field-block cli-sec" style="border-top:1px solid #eee;margin-top:20px;padding-top:16px">
      <label class="field-label"><i class="ti ti-send"></i> ¿Quieres hacer campañas de marketing?</label>
      <p class="step-helper">Envíos masivos a tus contactos. Marca los que te interesen; cada uno tiene su propia forma de conectarse.</p>
      ${campanaRows}
    </div>`;
}

export function attachClienteCaptacion(container, state, onChange) {
  if (!state.captacion) state.captacion = { intro: "", canales: [], conexiones: [], campanas: { email: false, whatsapp: false, sms: false } };
  if (!Array.isArray(state.captacion.canales)) state.captacion.canales = [];
  if (!state.captacion.campanas || typeof state.captacion.campanas !== "object") state.captacion.campanas = { email: false, whatsapp: false, sms: false };
  const cap = state.captacion;

  const intro = container.querySelector("[data-cli-cap-intro]");
  if (intro) intro.addEventListener("input", (e) => { cap.intro = e.target.value; onChange({ rerender: false }); });

  container.querySelectorAll("[data-cli-cap-add]").forEach((el) => el.addEventListener("click", () => {
    const tipo = el.getAttribute("data-cli-cap-add");
    cap.canales.push({ tipo, nombre: "", url: "", colapsado: false, flujo: [{ accion: "Atención de mensajes entrantes", responsable: "", condicion: "", tiempo: "" }] });
    onChange({ rerender: true });
  }));

  container.querySelectorAll("[data-cli-cap-toggle]").forEach((el) => el.addEventListener("click", () => {
    const c = cap.canales[parseInt(el.getAttribute("data-cli-cap-toggle"), 10)]; if (!c) return;
    c.colapsado = !c.colapsado; onChange({ rerender: true });
  }));

  container.querySelectorAll("[data-cli-cap-remove]").forEach((el) => el.addEventListener("click", () => {
    cap.canales.splice(parseInt(el.getAttribute("data-cli-cap-remove"), 10), 1);
    onChange({ rerender: true });
  }));

  container.querySelectorAll("[data-cli-cap-prop]").forEach((el) => el.addEventListener("input", (e) => {
    const i = parseInt(el.getAttribute("data-cli-cap"), 10);
    const prop = el.getAttribute("data-cli-cap-prop");
    const c = cap.canales[i]; if (!c) return;
    if (prop === "responsable") {
      if (!Array.isArray(c.flujo) || !c.flujo.length) c.flujo = [{ accion: "Atención de mensajes entrantes", responsable: "", condicion: "", tiempo: "" }];
      c.flujo[0].responsable = e.target.value;
    } else {
      c[prop] = e.target.value;
    }
    onChange({ rerender: false });
  }));

  // Campañas (marcar/desmarcar) — rerender para mostrar/ocultar la nota.
  container.querySelectorAll("[data-cli-camp]").forEach((el) => el.addEventListener("change", (e) => {
    cap.campanas[el.getAttribute("data-cli-camp")] = e.target.checked;
    onChange({ rerender: true });
  }));
}
