// Lectura de contexto desde Bitrix24 (app embebida y REGISTRADA como app local).
// Devuelve: proyectoId (placement), usuario actual (desarrollador),
// proyectoNombre y jefeId (propietario del grupo) vía sonet_group.get.
export function enBitrix() {
  return typeof window !== "undefined" && typeof window.BX24 !== "undefined";
}
export function initBitrix() {
  return new Promise((resolve) => {
    if (!enBitrix()) return resolve(false);
    try { window.BX24.init(() => resolve(true)); } catch (e) { resolve(false); }
  });
}
function call(method, params) {
  return new Promise((resolve) => {
    try {
      window.BX24.callMethod(method, params, (r) => resolve((r && !r.error()) ? r.data() : null));
    } catch (e) { resolve(null); }
  });
}
// Igual que call(), pero devuelve también el error (para diagnóstico).
function callRaw(method, params) {
  return new Promise((resolve) => {
    try {
      window.BX24.callMethod(method, params, (r) => {
        let error = null;
        try { const e = r && r.error && r.error(); if (e) error = (e.error_description || e.ex && e.ex.error_description || e.getError && e.getError() || JSON.stringify(e)); } catch (x) { error = "error"; }
        resolve({ data: (r && r.data) ? r.data() : null, error });
      });
    } catch (e) { resolve({ data: null, error: String(e && e.message) }); }
  });
}
export async function obtenerContextoBX() {
  if (!enBitrix()) return { proyectoId: null, usuario: null, proyectoNombre: "", jefeId: "", esExtranet: false };
  let proyectoId = null;
  try {
    const info = window.BX24.placement.info() || {};
    const o = info.options || {};
    proyectoId = o.groupId || o.GROUP_ID || o.group_id || o.ID || o.id || null;
  } catch (e) { /* sin placement */ }

  // user.current con captura de error (en algunos portales falla por falta de scope).
  const uc = await callRaw("user.current", {});
  let u = uc.data;
  // Respaldo: 'profile' suele estar disponible aunque falle user.current.
  let prof = null; const profRaw = u ? { data: null, error: null } : await callRaw("profile", {});
  if (!u && profRaw.data) { prof = profRaw.data; u = prof; }
  // getAuth: trae member_id y, en algunas versiones, user_id.
  let auth = null; try { auth = window.BX24.getAuth ? window.BX24.getAuth() : null; } catch (e) { auth = null; }

  const usuario = u ? { id: u.ID, nombre: `${u.NAME || ""} ${u.LAST_NAME || ""}`.trim() } : null;

  // Extranet solo si lo confirmamos: USER_TYPE === "extranet" (o email). Si no se
  // puede determinar, se asume intranet (consultor) para no bloquear su trabajo.
  let esExtranet = false;
  let debug = {};
  try {
    let userType = u && u.USER_TYPE;
    let dept = u && u.UF_DEPARTMENT;   // los empleados pertenecen a un departamento; el extranet no
    let userGetEstado = "no consultado";
    let userGetError = null;
    if (userType === undefined && u && u.ID) {
      const ugr = await callRaw("user.get", { FILTER: { ID: u.ID } });
      const uu = Array.isArray(ugr.data) ? ugr.data[0] : (ugr.data && Object.values(ugr.data)[0]);
      userType = uu && uu.USER_TYPE;
      if (dept === undefined && uu) dept = uu.UF_DEPARTMENT;
      userGetEstado = uu ? "ok" : "null / sin acceso";
      userGetError = ugr.error;
    }
    const tipo = String(userType || "").toLowerCase();
    const tieneDepto = Array.isArray(dept) ? dept.filter(Boolean).length > 0 : !!dept;
    if (tipo === "employee") esExtranet = false;
    else if (tipo === "extranet" || tipo === "email") esExtranet = true;
    else esExtranet = !tieneDepto;   // sin USER_TYPE: decide el departamento (intranet tiene, extranet no)
    debug = {
      userTypeCurrent: (u && ("USER_TYPE" in u)) ? u.USER_TYPE : "(ausente)",
      userTypeResuelto: userType === undefined ? "(indefinido)" : userType,
      userCurrentError: uc.error || "(sin error)",
      profile: profRaw.data ? "ok" : (profRaw.error || "no consultado"),
      userGet: userGetEstado + (userGetError ? ` (${userGetError})` : ""),
      departamento: tieneDepto ? "sí (intranet)" : "no (extranet)",
      auth: auth ? `member_id=${auth.member_id || "-"} user_id=${auth.user_id || "(ausente)"}` : "(sin getAuth)",
      keys: u ? Object.keys(u).join(", ") : "(sin user)"
    };
  } catch (e) { esExtranet = false; debug = { error: String(e && e.message) }; }

  let proyectoNombre = "", jefeId = "", jefeNombre = "";
  if (proyectoId) {
    const g = await call("sonet_group.get", { FILTER: { ID: proyectoId } });
    const grupo = Array.isArray(g) ? g[0] : (g && Object.values(g)[0]);
    if (grupo) { proyectoNombre = grupo.NAME || ""; jefeId = grupo.OWNER_ID || ""; }
    if (jefeId) {
      const ju = await call("user.get", { ID: jefeId });
      const j = Array.isArray(ju) ? ju[0] : (ju && Object.values(ju)[0]);
      if (j) jefeNombre = `${j.NAME || ""} ${j.LAST_NAME || ""}`.trim();
    }
  }
  return { proyectoId, usuario, proyectoNombre, jefeId, jefeNombre, esExtranet, debug };
}
