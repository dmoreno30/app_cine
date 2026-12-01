export function escapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}
export function escapeAttr(str) {
  return escapeHtml(str).replace(/"/g, "&quot;");
}

// Devuelve el pipeline activo de una entidad de tipo pipeline (varios pipelines por entidad).
export function pipeActivo(state, key) {
  const e = state && state.entidades ? state.entidades[key] : null;
  if (!e || !Array.isArray(e.pipelines) || e.pipelines.length === 0) return e || {};
  let idx = e.pipelineActivo || 0;
  if (idx < 0 || idx >= e.pipelines.length) idx = 0;
  return e.pipelines[idx];
}
