import { MONEDAS, WEBSERVICES } from "../data/config.js";
import { escapeHtml, escapeAttr } from "../utils.js";

/* ============================================================
   DATOS DEL CLIENTE (global) — pantalla inicial mínima.
   Solo lo que aplica a CUALQUIER desarrollo, sin importar si
   el cliente luego elige comercial, chatbot, RRHH, etc.
   ============================================================ */
export function renderDatosCliente(state) {
  const emp = state.empresa;
  return `
    <p class="step-title">Datos del cliente</p>
    <p class="step-helper">Información básica de la empresa, común a cualquier desarrollo. Lo específico de cada proceso se pide dentro del proceso.</p>

    <div class="field-block">
      <label class="field-label">Nombre de la empresa / cliente</label>
      <input type="text" data-cliente value="${escapeAttr(state.cliente)}" placeholder="Ej. Bicicentro">
    </div>

    <div class="field-block">
      <label class="field-label">¿A qué se dedica la empresa? (antecedentes)</label>
      <p class="step-helper" style="margin-top:2px">Contexto general: a qué se dedica, cómo trabaja hoy, qué problemas tiene y qué busca lograr. Va en los Antecedentes del iCINE.</p>
      <textarea data-ne-descripcion rows="6" placeholder="Ej. SUR COMPANY es una empresa de ingeniería y venta de productos. Hoy gestiona sus oportunidades en hojas de cálculo, sin visibilidad del pipeline...">${escapeHtml(state.ne.descripcion)}</textarea>
    </div>

    <div class="field-block" style="display:flex;gap:12px;flex-wrap:wrap">
      <div style="flex:1;min-width:220px">
        <label class="field-label">URL del Bitrix24 del cliente</label>
        <input type="text" data-meta-url value="${escapeAttr(state.meta && state.meta.url || "")}" placeholder="https://cliente.bitrix24.es">
      </div>
      <div style="flex:1;min-width:220px">
        <label class="field-label">Licencia actual</label>
        <input type="text" data-meta-licencia value="${escapeAttr(state.meta && state.meta.licencia || "")}" placeholder="Ej. Professional, Standard, Gratuita…">
      </div>
    </div>

    <div class="field-block">
      <label class="field-label">¿La instancia/licencia actual alcanza o se recomienda upgrade?</label>
      <p class="step-helper" style="margin-top:2px">Se agrega en "Recomendaciones funcionales y de infraestructura" del iCINE.</p>
      <textarea data-empresa-recomendacion rows="2" placeholder="Ej. La licencia Standard alcanza para el alcance actual / Se recomienda upgrade a Professional...">${escapeHtml(emp.recomendacionInstancia || "")}</textarea>
    </div>

    <div class="field-block">
      <label class="field-label">Infraestructura / Web Services</label>
      <select data-empresa-webservice>
        <option value="">No aplica</option>
        ${WEBSERVICES.map((w) => `<option value="${escapeAttr(w)}" ${emp.webService === w ? "selected" : ""}>${w}</option>`).join("")}
      </select>
    </div>

    <div class="field-block">
      <label class="field-label">Fuera del alcance de este iCINE (Versión 2 / Fase 2)</label>
      <textarea data-empresa-fasedos rows="3" placeholder="Qué queda propuesto para una fase posterior (integraciones, reportería avanzada, etc.)">${escapeHtml(emp.faseDos || "")}</textarea>
    </div>`;
}

/* ============================================================
   CONFIGURACIÓN GENERAL — COMERCIAL (dentro del macroproceso).
   Datos propios del proceso comercial: no tienen sentido si el
   cliente no implementa lo comercial (monedas, impuestos, etc.).
   ============================================================ */
export function renderConfigComercial(state) {
  const emp = state.empresa;

  const monedaChips = MONEDAS.map((m) => {
    const on = emp.monedas[m.key];
    return `<div class="canal-chip ${on ? "on" : ""}" data-toggle-moneda="${m.key}">${m.label}</div>`;
  }).join("");

  const impuestoRows = (emp.impuestos || []).map((t, i) => `
    <div class="row-flex">
      <input type="text" data-imp-idx="${i}" data-imp-prop="nombre" value="${escapeAttr(t.nombre)}" placeholder="Nombre (ej. IVA, IGV)">
      <input type="text" data-imp-idx="${i}" data-imp-prop="porcentaje" value="${escapeAttr(t.porcentaje)}" placeholder="%" style="max-width:90px">
      <button class="icon-btn" data-remove-imp="${i}"><i class="ti ti-x"></i></button>
    </div>`).join("");

  const bloqueImpuestos = emp.usaImpuestos ? `
    <div class="field-block">
      <label class="field-label">País de los impuestos</label>
      <input type="text" data-empresa-paisimp value="${escapeAttr(emp.paisImpuestos)}" placeholder="Ej. México, Perú, Colombia…">
    </div>
    <div class="field-block">
      <label class="field-label">Impuestos que aplica <span style="font-weight:400;color:var(--text-secondary)">— nombre y porcentaje</span></label>
      ${impuestoRows}
      <button class="add-btn" data-add-imp><i class="ti ti-plus" style="margin-right:4px"></i>Agregar impuesto</button>
    </div>` : "";

  return `
    <p class="step-title">Configuración general — Comercial</p>
    <p class="step-helper">Datos propios del proceso comercial. Se usan en cotizaciones, facturas y catálogo; no aplican a otros desarrollos.</p>

    <div class="field-block">
      <label class="field-label">¿Qué tipo de productos o servicios vende?</label>
      <textarea data-empresa-productos rows="3" placeholder="Ej. Repuestos, accesorios y servicio técnico...">${escapeHtml(emp.tipoProductos)}</textarea>
    </div>

    <div class="field-block">
      <label class="field-label">Dirección de la compañía</label>
      <input type="text" data-empresa-direccion value="${escapeAttr(emp.direccion)}" placeholder="Dirección del cliente">
    </div>

    <div class="field-block">
      <label class="field-label">Cantidad de empleados <span style="font-weight:400;color:var(--text-secondary)">— tamaño</span></label>
      <input type="text" data-empresa-empleados value="${escapeAttr(emp.cantidadEmpleados)}" placeholder="Ej. 25">
    </div>

    <div class="field-block">
      <label class="field-label">¿Con qué moneda(s) opera? <span style="font-weight:400;color:var(--text-secondary)">— podés marcar varias</span></label>
      <div class="canal-grid">${monedaChips}</div>
    </div>
    <div class="field-block">
      <label class="field-label">Otras monedas no listadas</label>
      <input type="text" data-empresa-otras-monedas value="${escapeAttr(emp.otrasMonedas)}" placeholder="Ej. Real (BRL), Guaraní (PYG)…">
    </div>

    <div class="field-block">
      <label class="field-label">Unidades de medida que maneja</label>
      <input type="text" data-empresa-unidades value="${escapeAttr(emp.unidadesMedida)}" placeholder="Ej. unidad, caja, kg, metro, litro…">
    </div>

    <div class="field-block">
      <label class="chk-line"><input type="checkbox" data-empresa-usaimp ${emp.usaImpuestos ? "checked" : ""}> La empresa aplica impuestos</label>
    </div>
    ${bloqueImpuestos}`;
}

/* Listeners compartidos: son defensivos (cada querySelector puede no existir),
   así que sirven tanto para "Datos del cliente" como para "Config. comercial". */
export function attachNEListeners(container, state, onChange) {
  const emp = state.empresa;
  const bind = (sel, setter) => { const el = container.querySelector(sel); if (el) el.addEventListener("input", (e) => { setter(e.target.value); onChange({ rerender: false }); }); };

  if (!state.meta) state.meta = {};
  bind("[data-meta-url]", (v) => state.meta.url = v);
  bind("[data-meta-licencia]", (v) => state.meta.licencia = v);
  bind("[data-cliente]", (v) => state.cliente = v);
  bind("[data-ne-descripcion]", (v) => state.ne.descripcion = v);
  bind("[data-empresa-productos]", (v) => emp.tipoProductos = v);
  bind("[data-empresa-direccion]", (v) => emp.direccion = v);
  bind("[data-empresa-empleados]", (v) => emp.cantidadEmpleados = v);
  bind("[data-empresa-otras-monedas]", (v) => emp.otrasMonedas = v);
  bind("[data-empresa-unidades]", (v) => emp.unidadesMedida = v);
  bind("[data-empresa-paisimp]", (v) => emp.paisImpuestos = v);
  bind("[data-empresa-recomendacion]", (v) => emp.recomendacionInstancia = v);
  bind("[data-empresa-fasedos]", (v) => emp.faseDos = v);
  const ws = container.querySelector("[data-empresa-webservice]");
  if (ws) ws.addEventListener("change", (e) => { emp.webService = e.target.value; onChange({ rerender: false }); });

  container.querySelectorAll("[data-toggle-moneda]").forEach((el) => el.addEventListener("click", () => {
    const k = el.getAttribute("data-toggle-moneda"); emp.monedas[k] = !emp.monedas[k]; onChange({ rerender: true });
  }));

  const usa = container.querySelector("[data-empresa-usaimp]");
  if (usa) usa.addEventListener("change", (e) => {
    emp.usaImpuestos = e.target.checked;
    if (emp.usaImpuestos && (!emp.impuestos || emp.impuestos.length === 0)) emp.impuestos = [{ nombre: "", porcentaje: "" }];
    onChange({ rerender: true });
  });

  container.querySelectorAll("[data-imp-idx]").forEach((el) => el.addEventListener("input", (e) => {
    const i = parseInt(el.getAttribute("data-imp-idx"), 10); emp.impuestos[i][el.getAttribute("data-imp-prop")] = e.target.value; onChange({ rerender: false });
  }));
  const addImp = container.querySelector("[data-add-imp]");
  if (addImp) addImp.addEventListener("click", () => { emp.impuestos.push({ nombre: "", porcentaje: "" }); onChange({ rerender: true }); });
  container.querySelectorAll("[data-remove-imp]").forEach((el) => el.addEventListener("click", () => {
    emp.impuestos.splice(parseInt(el.getAttribute("data-remove-imp"), 10), 1); onChange({ rerender: true });
  }));
}

/* ============================================================
   CONFIGURACIÓN GENERAL — COMERCIAL, versión CLIENTE (extranet).
   Reducida y amable: productos, si cargará productos, dirección,
   empleados, monedas, unidades y, en múltiple, orígenes y tipos de
   contacto/compañía. Sin impuestos ni datos fiscales.
   ============================================================ */
export function renderClienteConfigComercial(state) {
  const emp = state.empresa;
  if (!Array.isArray(emp.origenes)) emp.origenes = [];
  if (!Array.isArray(emp.tiposContacto)) emp.tiposContacto = [];
  if (!Array.isArray(emp.tiposCompania)) emp.tiposCompania = [];

  const monedaChips = MONEDAS.map((m) => `<div class="canal-chip ${emp.monedas[m.key] ? "on" : ""}" data-toggle-moneda="${m.key}">${m.label}</div>`).join("");
  const lista = (attr, arr, ph) => {
    const rows = (arr || []).map((v, i) => `
      <div class="row-flex">
        <input type="text" data-lista="${attr}" data-lista-idx="${i}" value="${escapeAttr(v)}" placeholder="${ph}">
        <button class="icon-btn" data-lista-del="${attr}|${i}"><i class="ti ti-x"></i></button>
      </div>`).join("");
    return `${rows}<button class="add-btn" data-lista-add="${attr}"><i class="ti ti-plus" style="margin-right:4px"></i>Agregar</button>`;
  };
  const pb = emp.productosEnBitrix || "";

  const impuestoRows = (emp.impuestos || []).map((t, i) => `
    <div class="row-flex">
      <input type="text" data-imp-idx="${i}" data-imp-prop="nombre" value="${escapeAttr(t.nombre)}" placeholder="Nombre (ej. IVA, IGV)">
      <input type="text" data-imp-idx="${i}" data-imp-prop="porcentaje" value="${escapeAttr(t.porcentaje)}" placeholder="%" style="max-width:90px">
      <button class="icon-btn" data-remove-imp="${i}"><i class="ti ti-x"></i></button>
    </div>`).join("");
  const bloqueImpuestos = emp.usaImpuestos ? `
    <div class="field-block">
      <label class="field-label">¿En qué país pagás esos impuestos?</label>
      <input type="text" data-empresa-paisimp value="${escapeAttr(emp.paisImpuestos || "")}" placeholder="Ej. México, Perú, Colombia…">
    </div>
    <div class="field-block">
      <label class="field-label">¿Qué impuestos aplicás? <span style="font-weight:400;color:var(--text-secondary)">— nombre y porcentaje</span></label>
      ${impuestoRows}
      <button class="add-btn" data-add-imp><i class="ti ti-plus" style="margin-right:4px"></i>Agregar impuesto</button>
    </div>` : "";

  return `
    <p class="step-title">Configuración general</p>
    <p class="step-helper">Unos datos de tu operación comercial para dejar Bitrix24 a tu medida.</p>

    <div class="field-block">
      <label class="field-label">Razón social</label>
      <p class="step-helper" style="margin-top:2px">El nombre legal con el que factura tu empresa.</p>
      <input type="text" data-empresa-razonsocial value="${escapeAttr(emp.razonSocial || "")}" placeholder="Ej. Comercial del Sur S.A.">
    </div>
    <div class="field-block">
      <label class="field-label">¿Usás RUC / RFC u otra identificación fiscal?</label>
      <p class="step-helper" style="margin-top:2px">El número con el que tu empresa está registrada ante el fisco (RUC, RFC, NIT, CUIT…).</p>
      <input type="text" data-empresa-idfiscal value="${escapeAttr(emp.idFiscal || "")}" placeholder="Ej. RUC 20123456789">
    </div>
    <div class="field-block">
      <label class="field-label">¿A qué industria pertenece tu empresa?</label>
      <p class="step-helper" style="margin-top:2px">El sector o rubro principal de tu negocio.</p>
      <input type="text" data-empresa-industria value="${escapeAttr(emp.industria || "")}" placeholder="Ej. Retail, construcción, salud, servicios…">
    </div>

    <div class="field-block">
      <label class="field-label">¿Qué tipo de productos o servicios vendés?</label>
      <textarea data-empresa-productos rows="3" placeholder="Ej. Repuestos, accesorios y servicio técnico…">${escapeHtml(emp.tipoProductos || "")}</textarea>
    </div>
    <div class="field-block">
      <label class="field-label">¿Vas a cargar tus productos en Bitrix24?</label>
      <select data-empresa-productosbitrix>
        <option value="" ${!pb ? "selected" : ""}>Seleccioná…</option>
        <option value="si" ${pb === "si" ? "selected" : ""}>Sí</option>
        <option value="no" ${pb === "no" ? "selected" : ""}>No</option>
      </select>
    </div>
    <div class="field-block">
      <label class="field-label">Dirección de la empresa</label>
      <input type="text" data-empresa-direccion value="${escapeAttr(emp.direccion || "")}" placeholder="Dirección">
    </div>
    <div class="field-block">
      <label class="field-label">¿Cuántos empleados tiene?</label>
      <input type="text" data-empresa-empleados value="${escapeAttr(emp.cantidadEmpleados || "")}" placeholder="Ej. 25">
    </div>
    <div class="field-block">
      <label class="field-label">¿Con qué monedas trabajás?</label>
      <div class="canal-grid">${monedaChips}</div>
      <input type="text" data-empresa-otras-monedas value="${escapeAttr(emp.otrasMonedas || "")}" placeholder="¿Otra moneda? escribila acá" style="margin-top:8px">
    </div>
    <div class="field-block">
      <label class="field-label">¿Qué unidades de medida manejás?</label>
      <input type="text" data-empresa-unidades value="${escapeAttr(emp.unidadesMedida || "")}" placeholder="Ej. unidad, caja, kg, metro…">
    </div>
    <div class="field-block cli-sec">
      <label class="field-label">¿Por qué canales te llegan los clientes? <span style="font-weight:400;color:var(--text-secondary)">— orígenes</span></label>
      <p class="step-helper">Ej. Facebook, Instagram, referidos, página web… Podés agregar varios.</p>
      ${lista("origenes", emp.origenes, "Ej. Instagram")}
    </div>
    <div class="field-block cli-sec">
      <label class="field-label">¿Qué tipos de contacto manejás?</label>
      <p class="step-helper">Ej. Cliente, proveedor, distribuidor… Podés agregar varios.</p>
      ${lista("tiposContacto", emp.tiposContacto, "Ej. Cliente")}
    </div>
    <div class="field-block cli-sec">
      <label class="field-label">¿Qué tipos de compañía manejás?</label>
      <p class="step-helper">Ej. Empresa, pyme, institución… Podés agregar varios.</p>
      ${lista("tiposCompania", emp.tiposCompania, "Ej. Pyme")}
    </div>

    <div class="field-block">
      <label class="chk-line"><input type="checkbox" data-empresa-usaimp ${emp.usaImpuestos ? "checked" : ""}> Mi empresa cobra impuestos (IVA, IGV, etc.)</label>
    </div>
    ${bloqueImpuestos}`;
}

export function attachClienteConfigComercial(container, state, onChange) {
  attachNEListeners(container, state, onChange); // productos, dirección, empleados, monedas, otras monedas, unidades
  const emp = state.empresa;
  const pb = container.querySelector("[data-empresa-productosbitrix]");
  if (pb) pb.addEventListener("change", (e) => { emp.productosEnBitrix = e.target.value; onChange({ rerender: false }); });
  const bindI = (sel, setter) => { const el = container.querySelector(sel); if (el) el.addEventListener("input", (e) => { setter(e.target.value); onChange({ rerender: false }); }); };
  bindI("[data-empresa-razonsocial]", (v) => emp.razonSocial = v);
  bindI("[data-empresa-idfiscal]", (v) => emp.idFiscal = v);
  bindI("[data-empresa-industria]", (v) => emp.industria = v);
  const ensure = (a) => { if (!Array.isArray(emp[a])) emp[a] = []; return emp[a]; };
  container.querySelectorAll("[data-lista]").forEach((el) => el.addEventListener("input", (e) => {
    const a = el.getAttribute("data-lista"); const i = parseInt(el.getAttribute("data-lista-idx"), 10); ensure(a)[i] = e.target.value; onChange({ rerender: false });
  }));
  container.querySelectorAll("[data-lista-add]").forEach((el) => el.addEventListener("click", () => { ensure(el.getAttribute("data-lista-add")).push(""); onChange({ rerender: true }); }));
  container.querySelectorAll("[data-lista-del]").forEach((el) => el.addEventListener("click", () => { const [a, i] = el.getAttribute("data-lista-del").split("|"); ensure(a).splice(parseInt(i, 10), 1); onChange({ rerender: true }); }));
}
