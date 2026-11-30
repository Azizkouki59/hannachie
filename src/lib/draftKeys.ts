// Tiny shared constants so eager UI (side widget) can check for a saved
// inquiry draft without loading the full request module (zod etc.).
export const DRAFT_STORAGE_KEY = "hannachi_repair_draft_v1";
export const REPAIR_DRAFT_EVENT = "hannachi-repair-draft-change";

export function hasStoredDraft(): boolean {
  try {
    return typeof window !== "undefined" && Boolean(window.localStorage.getItem(DRAFT_STORAGE_KEY));
  } catch {
    return false;
  }
}
