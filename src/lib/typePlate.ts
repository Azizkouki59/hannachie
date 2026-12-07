// Typenschild-Schnellhilfe: Marke + E-Nr. / Typ + FD sauber formatieren
// und als Nachricht für WhatsApp bzw. das Anfrageformular aufbereiten.
// Pure functions (no DOM), shared by the homepage helper and its tests.

export const TYPE_PLATE_BRANDS = [
  "Bosch",
  "Siemens",
  "Neff",
  "Constructa",
  "Gaggenau",
  "Miele",
  "AEG",
  "Bauknecht",
  "Liebherr",
  "Gorenje",
  "Beko",
  "Samsung",
] as const;

/** BSH-Marken drucken eine FD-Nummer aufs Typenschild. */
const FD_BRANDS = new Set(["bosch", "siemens", "neff", "constructa", "gaggenau"]);

export const E_NR_MAX = 32;

export function brandUsesFd(brand: string): boolean {
  return FD_BRANDS.has(brand.trim().toLowerCase());
}

/**
 * "  wan 28160 gb / 01 " → "WAN28160GB/01"
 * Großbuchstaben, keine Leerzeichen um "/", nur Zeichen, die auf Typenschildern vorkommen.
 */
export function normalizeENr(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9/.\-+ ]/g, "")
    .replace(/\s*\/\s*/g, "/")
    .replace(/\s+/g, " ")
    .trim()
    .replace(/(?<=[A-Z])\s+(?=\d)|(?<=\d)\s+(?=[A-Z])/g, "")
    .slice(0, E_NR_MAX);
}

/**
 * FD (Fertigungsdatum) – nur Ziffern, max. 4 + 5 Stellen.
 * "9910 00142" / "FD:991000142" → "9910 00142"; "9910" → "9910".
 */
export function normalizeFd(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 9);
  return digits.length > 4 ? `${digits.slice(0, 4)} ${digits.slice(4)}` : digits;
}

export function isPlausibleENr(eNr: string): boolean {
  const v = normalizeENr(eNr);
  return v.length >= 3 && /\d/.test(v);
}

export interface TypePlateInput {
  brand: string;
  eNr: string;
  fd?: string;
  /** Gesuchtes Teil, optional (z. B. „Laugenpumpe“). */
  part?: string;
}

/** Eine kompakte Zeile für das Anfrageformular. */
export function typePlateSummary({ brand, eNr, fd, part }: TypePlateInput): string {
  const cleanPart = (part ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  const parts = [
    brand.trim(),
    normalizeENr(eNr) && `E-Nr. ${normalizeENr(eNr)}`,
    fd && normalizeFd(fd) && `FD ${normalizeFd(fd)}`,
    cleanPart && `Teil: ${cleanPart}`,
  ].filter(Boolean);
  return parts.join(" · ");
}

/** Fertige WhatsApp-Nachricht im Ton des Hauses. */
export function buildTypePlateMessage(input: TypePlateInput): string {
  const eNr = normalizeENr(input.eNr);
  const fd = input.fd ? normalizeFd(input.fd) : "";
  const brand = input.brand.trim();
  const part = (input.part ?? "").replace(/\s+/g, " ").trim().slice(0, 80);
  return [
    "Hallo Herr Hannachi,",
    "",
    "ich suche ein Ersatzteil für mein Gerät.",
    ...(brand ? [`Marke: ${brand}`] : []),
    ...(eNr ? [`E-Nr. / Typ: ${eNr}`] : []),
    ...(fd ? [`FD: ${fd}`] : []),
    ...(part ? [`Gesuchtes Teil: ${part}`] : []),
    "",
    "Ein Foto vom Typenschild schicke ich gleich mit.",
  ].join("\n");
}
