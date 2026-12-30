// Defensive localStorage wrapper for persisting the active DDL draft

const STORAGE_KEY = "ddl_schema_forge_draft_v1";

export function saveDraft(sqlText) {
  try {
    if (typeof localStorage === "undefined") return false;
    const safeText = typeof sqlText === "string" ? sqlText : "";
    localStorage.setItem(STORAGE_KEY, safeText);
    return true;
  } catch {
    return false;
  }
}

export function loadDraft() {
  try {
    if (typeof localStorage === "undefined") return "";
    const stored = localStorage.getItem(STORAGE_KEY);
    return typeof stored === "string" ? stored : "";
  } catch {
    return "";
  }
}

export function clearDraft() {
  try {
    if (typeof localStorage === "undefined") return false;
    localStorage.removeItem(STORAGE_KEY);
    return true;
  } catch {
    return false;
  }
}
