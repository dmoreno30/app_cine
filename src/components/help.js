// Ayuda con textos fijos para el FORMULARIO DEL CLIENTE (extranet).
// Diccionario central: editar acá los textos. Se muestran en un popover al clic
// (funciona también en celular). Solo se usan en modo cliente.

export const HELP = {
  // Macroprocesos
  comercial: "El proceso comercial es todo el recorrido de una venta: desde que aparece un posible cliente hasta que se cierra el trato. Incluye captar interesados, hacerles seguimiento, enviar cotizaciones y concretar la venta.",
  rrhh: "Recursos Humanos reúne los procesos de personal: selección, ingreso de empleados, vacaciones, permisos y aprobaciones internas.",
  reportes: "La reportería son los tableros e informes que muestran cómo va todo (ventas, tareas, indicadores) para tomar mejores decisiones.",
  gcd: "Gestión Colaborativa digital reúne las herramientas de trabajo en equipo: proyectos, tareas y comunicación interna.",
  omnicanal: "Comunicación Omnicanal junta todos los canales de atención (WhatsApp, email, redes, teléfono) en un solo lugar.",
  proyectos: "Gestión de Proyectos organiza el trabajo en tareas, plazos y responsables.",
  chatbot: "Un chatbot es un asistente automático que responde y atiende a tus clientes por chat, sin que una persona tenga que estar siempre disponible.",
  api: "Una integración (API) conecta Bitrix24 con otro sistema que ya usás, para que compartan información automáticamente y no tengas que cargar datos dos veces.",
  app: "Una aplicación a medida es una herramienta hecha especialmente para tu empresa dentro de Bitrix24.",
  roles: "Un rol define cómo usa Bitrix24 cada persona de tu equipo: por ejemplo un vendedor carga y hace seguimiento de sus oportunidades, y un supervisor revisa el trabajo del equipo y los reportes. Contanos qué roles tenés y qué hace cada uno; nosotros definimos los permisos.",

  // Subprocesos comerciales (módulos)
  marketing: "Marketing (captación) es cómo llegan los posibles clientes a tu empresa: redes sociales, página web, WhatsApp, etc. Acá se ordena por dónde entra la gente interesada.",
  prospectos: "Un prospecto es un posible cliente que mostró interés pero todavía no te compró. La prospección es el trabajo de buscar y contactar a esas personas para convertirlas en clientes.",
  contactos: "Un contacto es una persona con la que tu empresa se relaciona (un cliente o posible cliente). Acá se ordena su información y su seguimiento.",
  companias: "Una compañía es una empresa con la que trabajás (cliente o proveedor). Sirve para agrupar a sus contactos y todo su historial.",
  negociaciones: "Una negociación (u oportunidad) es una venta en curso: un trato concreto que avanza por etapas hasta ganarse o perderse.",
  cotizaciones: "Una cotización es el documento con precios que le enviás al cliente con el detalle de lo que va a comprar.",
  facturas: "La facturación es la emisión de las facturas de las ventas ya realizadas.",
  postventa: "La post-venta es la atención al cliente después de la compra: soporte, garantías, reclamos y seguimiento."
};

// Botón de ayuda (ⓘ). Devuelve "" si no hay texto para esa clave.
export function helpBtn(key) {
  if (!HELP[key]) return "";
  return `<button type="button" class="help-btn" data-help="${key}" aria-label="¿Qué es esto?"><i class="ti ti-help-circle-filled"></i></button>`;
}

// Barra de ayuda para la parte superior de un módulo (en modo cliente).
export function helpBar(key) {
  if (!HELP[key]) return "";
  return `<div class="help-bar"><i class="ti ti-info-circle"></i><span>¿No sabés qué es?</span><button type="button" class="help-link" data-help="${key}">Ver explicación</button></div>`;
}

// Inicializa (una sola vez) el popover delegado: al clic en [data-help] muestra el texto.
export function initHelp() {
  if (window.__helpInit) return;
  window.__helpInit = true;
  document.addEventListener("click", (e) => {
    const btn = e.target.closest("[data-help]");
    const abierto = document.querySelector(".help-pop");
    const keyAbierto = abierto ? abierto.getAttribute("data-key") : null;
    if (abierto) abierto.remove();
    if (!btn) return;                      // clic fuera: solo cierra
    const key = btn.getAttribute("data-help");
    if (key === keyAbierto) return;        // mismo botón: toggle (ya se cerró)
    const txt = HELP[key];
    if (!txt) return;
    const pop = document.createElement("div");
    pop.className = "help-pop";
    pop.setAttribute("data-key", key);
    pop.textContent = txt;
    document.body.appendChild(pop);
    const r = btn.getBoundingClientRect();
    const w = Math.min(320, window.innerWidth - 24);
    pop.style.width = w + "px";
    let left = window.scrollX + r.left;
    if (left + w > window.scrollX + window.innerWidth - 12) left = window.scrollX + window.innerWidth - w - 12;
    pop.style.left = Math.max(window.scrollX + 12, left) + "px";
    pop.style.top = (window.scrollY + r.bottom + 8) + "px";
  });
}
