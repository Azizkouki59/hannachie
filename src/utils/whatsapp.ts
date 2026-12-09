import { sanitizeSingleLine, sanitizeText } from "@/utils/sanitize";

export type WhatsAppInquiryMode = "repair" | "question";
export type WhatsAppVisitType = "home_visit" | "workshop";
export type WhatsAppUrgencyLevel = "normal" | "express" | "notfall";

export interface WhatsAppCoordinates {
  lat: number;
  lng: number;
  accuracy?: number;
}

export interface WhatsAppMessageInput {
  mode?: WhatsAppInquiryMode;
  visitType?: WhatsAppVisitType;
  name: string;
  device: string;
  customDevice?: string;
  brand: string;
  phone: string;
  symptom: string;
  model?: string;
  urgency?: WhatsAppUrgencyLevel;
  location?: string;
  streetAddress?: string;
  mapsLocationUrl?: string;
  locationVerified?: boolean;
  coordinates?: WhatsAppCoordinates | null;
  callbackTime?: string;
  email?: string;
  photoName?: string | null;
  hasTypeplatePhoto?: boolean;
  referenceId?: string;
}

export type WhatsAppValidationField =
  | "name"
  | "device"
  | "customDevice"
  | "brand"
  | "phone"
  | "symptom";

export type WhatsAppValidationErrors = Partial<Record<WhatsAppValidationField, string>>;

export type WhatsAppBuildResult =
  | {
      valid: true;
      mode: WhatsAppInquiryMode;
      message: string;
      whatsappUrl: string;
      errors: WhatsAppValidationErrors;
    }
  | {
      valid: false;
      mode: WhatsAppInquiryMode;
      message: "";
      whatsappUrl: "";
      errors: WhatsAppValidationErrors;
    };

export const HANNACHI_WHATSAPP_PHONE = "491703493494";

export const DEFAULT_WHATSAPP_GREETING = [
  "Hallo Herr Hannachi,",
  "ich habe eine kurze Anfrage zu einem Hausgerät.",
].join("\n");

export interface QuickWhatsAppOptions {
  title?: string;
  device?: string;
  brand?: string;
  part?: string;
  symptom?: string;
  detail?: string;
  photoHint?: boolean;
  region?: string;
  closingLine?: string;
}

/**
 * Maps common 4-byte astral-plane emojis (UTF-16 surrogate pairs, U+10000+)
 * to 100% BMP color emojis (<= U+FFFF, max 3-byte UTF-8) so WhatsApp click-to-chat
 * links (api.whatsapp.com / WhatsApp Desktop / WhatsApp Web) NEVER render U+FFFD.
 */
const ASTRAL_TO_BMP_EMOJI_MAP: Record<string, string> = {
  "👋": "✨",
  "🔧": "⚙️",
  "🛠️": "⚙️",
  "🛠": "⚙️",
  "📍": "➡️",
  "🗺️": "➡️",
  "🗺": "➡️",
  "📞": "☎️",
  "📱": "☎️",
  "📧": "✉️",
  "📩": "✉️",
  "🚨": "❗",
  "📅": "⏰",
  "🕒": "⏰",
  "🔥": "☀️",
  "🧊": "❄️",
  "🔹": "▪️",
  "🔸": "▪️",
  "📷": "ℹ️",
  "📸": "ℹ️",
  "📦": "⭐",
  "🏷️": "ℹ️",
  "🏷": "ℹ️",
  "📋": "✅",
  "💶": "⭐",
  "👤": "☑️",
  "🧺": "⚙️",
  "🍽️": "⚙️",
  "🍽": "⚙️",
  "💨": "⚙️",
  "📡": "⚡",
  "🔌": "⚡",
};

/**
 * Ensures outgoing WhatsApp click-to-chat text contains ONLY BMP characters
 * (zero UTF-16 surrogate pairs U+D800-U+DFFF and zero U+FFFD replacement chars),
 * guaranteeing crisp native color emojis across WhatsApp iOS, Android, Web & Desktop.
 */
function sanitizeWhatsAppUrlText(text: string): string {
  let normalized = text;
  for (const [astral, bmp] of Object.entries(ASTRAL_TO_BMP_EMOJI_MAP)) {
    if (normalized.includes(astral)) {
      normalized = normalized.split(astral).join(bmp);
    }
  }
  return normalized
    .replace(/[\uD800-\uDFFF]|\uFFFD/g, "")
    .split("\n")
    .map((line) => line.replace(/[ \t]{2,}/g, " ").trimEnd())
    .join("\n")
    .trim();
}

/**
 * Returns a BMP-safe native color emoji (<= U+FFFF, zero surrogate pairs)
 * matching the appliance category so it never breaks into U+FFFD in WhatsApp.
 */
export function getDeviceEmoji(deviceDisplay: string): string {
  const normalized = deviceDisplay.toLowerCase();
  if (normalized.includes("kühl") || normalized.includes("kuehl") || normalized.includes("gefrier")) {
    return "❄️";
  }
  if (
    normalized.includes("ofen") ||
    normalized.includes("herd") ||
    normalized.includes("ceran") ||
    normalized.includes("induktion") ||
    normalized.includes("kochfeld")
  ) {
    return "☀️";
  }
  if (normalized.includes("kaffee") || normalized.includes("siebträger")) {
    return "☕";
  }
  if (
    normalized.includes("mikrowelle") ||
    normalized.includes("platine") ||
    normalized.includes("elektronik")
  ) {
    return "⚡";
  }
  return "⚙️";
}

function isPlaceholderDevice(value: string): boolean {
  const normalized = value.trim().toLowerCase();
  return (
    !normalized ||
    normalized === "sonstiges" ||
    normalized === "anderes gerät" ||
    normalized === "anderes gerät (sonstiges)"
  );
}

/**
 * Builds a clean, complete plain-text WhatsApp message without emojis or markdown clutter
 * containing strictly the fields the user actually selected or entered.
 */
export function formatQuickWhatsAppMessage({
  device,
  brand,
  part,
  symptom,
  detail,
  closingLine,
}: QuickWhatsAppOptions): string {
  const rawDevice = device ? sanitizeSingleLine(device, 120) : "";
  const cleanDevice = isPlaceholderDevice(rawDevice) ? "" : rawDevice;
  const cleanBrand = brand ? sanitizeSingleLine(brand, 80) : "";
  const cleanPart = part ? sanitizeSingleLine(part, 140) : "";
  const cleanSymptom = symptom ? sanitizeSingleLine(symptom, 180) : "";
  const cleanDetail = detail ? sanitizeSingleLine(detail, 260) : "";
  const cleanClosing = closingLine ? sanitizeSingleLine(closingLine, 220) : "";

  const deviceValue =
    cleanDevice && cleanBrand && !cleanDevice.toLowerCase().includes(cleanBrand.toLowerCase())
      ? `${cleanDevice} (${cleanBrand})`
      : cleanDevice || cleanBrand;

  const bodyLines: string[] = [
    ...(deviceValue ? [`Gerät: ${deviceValue}`] : []),
    ...(cleanPart ? [`Bauteil: ${cleanPart}`] : []),
    ...(cleanSymptom ? [`Anliegen / Fehlerbeschreibung: ${cleanSymptom}`] : []),
    ...(cleanDetail ? [`Anliegen: ${cleanDetail}`] : []),
  ];

  if (bodyLines.length === 0 && !cleanClosing) {
    return DEFAULT_WHATSAPP_GREETING;
  }

  const lines: string[] = [
    "Hallo Herr Hannachi,",
    "",
    ...bodyLines,
    ...(cleanClosing ? [cleanClosing] : []),
  ];

  return lines.join("\n").trim();
}

export function buildWhatsAppDirectUrl(
  message: string = DEFAULT_WHATSAPP_GREETING,
  targetPhone: string = HANNACHI_WHATSAPP_PHONE
): string {
  const cleanTarget = targetPhone.replace(/\D/g, "") || HANNACHI_WHATSAPP_PHONE;
  const trimmed = sanitizeWhatsAppUrlText(message);
  if (!trimmed) {
    return `https://api.whatsapp.com/send?phone=${cleanTarget}`;
  }
  return `https://api.whatsapp.com/send?phone=${cleanTarget}&text=${encodeURIComponent(trimmed)}`;
}

export function buildWhatsAppWebUrl(
  message: string = DEFAULT_WHATSAPP_GREETING,
  targetPhone: string = HANNACHI_WHATSAPP_PHONE
): string {
  const cleanTarget = targetPhone.replace(/\D/g, "") || HANNACHI_WHATSAPP_PHONE;
  const trimmed = sanitizeWhatsAppUrlText(message);
  const base = `https://web.whatsapp.com/send?phone=${cleanTarget}`;
  return trimmed ? `${base}&text=${encodeURIComponent(trimmed)}` : base;
}


function sanitizeLine(value?: string | null, multiline = false): string {
  return multiline
    ? sanitizeText(value, 1500, true)
    : sanitizeSingleLine(value, 300);
}

function resolveDeviceDisplay(device: string, customDevice?: string): string {
  const cleanDevice = sanitizeLine(device);
  const cleanCustom = sanitizeLine(customDevice);
  const isOther = isPlaceholderDevice(cleanDevice);

  if (isOther) {
    return cleanCustom || cleanDevice;
  }
  return cleanDevice;
}


/**
 * Validates client fields before building a WhatsApp message.
 * Phone is optional because WhatsApp automatically identifies the sender's number;
 * if entered, it must be a valid phone number.
 */
export function validateWhatsAppFields(
  input: WhatsAppMessageInput
): WhatsAppValidationErrors {
  const errors: WhatsAppValidationErrors = {};

  const device = sanitizeLine(input.device);
  const customDevice = sanitizeLine(input.customDevice);
  const phone = sanitizeLine(input.phone);
  const symptom = sanitizeLine(input.symptom);

  // Device is optional: the short form only asks for name, phone, e-mail and problem.
  if ((device.includes("Anderes") || device === "Sonstiges") && customDevice.length < 2) {
    errors.customDevice = "Bitte Gerät kurz nennen (z. B. Trockner).";
  }

  if (phone.length > 0) {
    const digitCount = phone.replace(/\D/g, "").length;
    if (phone.length < 6 || !/^[+()\d\s/-]{6,30}$/.test(phone) || digitCount < 6) {
      errors.phone = "Bitte gültige Nummer eingeben (mind. 6 Ziffern).";
    }
  }

  if (symptom.length < 3) {
    errors.symptom = "Bitte Anliegen antippen oder kurz eingeben.";
  }

  return errors;
}

function splitRequestTag(rawSymptom: string): { tag: string; body: string } {
  const match = rawSymptom.match(/^\[([^\]]+)\]\s*(.*)$/s);
  if (!match) {
    return { tag: "", body: rawSymptom };
  }
  return {
    tag: match[1].trim(),
    body: match[2].trim() || rawSymptom,
  };
}

function isPlaceholderName(name: string): boolean {
  const normalized = name.trim().toLowerCase();
  return !normalized || normalized === "interessent (osnabrück)" || normalized === "interessent";
}

/**
 * Formats validated fields into a clean, complete plain-text WhatsApp message for Herr Hannachi
 * containing strictly the fields actually entered by the customer (zero fabricated defaults).
 */
export function formatHannachiWhatsAppMessage(input: WhatsAppMessageInput): string {
  const rawName = sanitizeLine(input.name);
  const customerName = isPlaceholderName(rawName) ? "" : rawName;
  const deviceDisplay = resolveDeviceDisplay(input.device, input.customDevice);
  const brand = sanitizeLine(input.brand);
  const model = sanitizeLine(input.model);
  const phone = sanitizeLine(input.phone);
  const rawSymptom = sanitizeLine(input.symptom, true);
  const { body: cleanSymptom } = splitRequestTag(rawSymptom);
  const email = sanitizeLine(input.email);
  const streetAddress = sanitizeLine(input.streetAddress);
  const location = sanitizeLine(input.location);
  const mapsLocationUrl = sanitizeLine(input.mapsLocationUrl);

  const locationParts = [streetAddress, location].filter(Boolean);
  const locationDisplay =
    locationParts.length === 2 &&
    locationParts[0].toLowerCase().includes(locationParts[1].toLowerCase())
      ? locationParts[0]
      : locationParts.join(", ");

  const deviceLine =
    deviceDisplay && brand && !deviceDisplay.toLowerCase().includes(brand.toLowerCase())
      ? `${deviceDisplay} (${brand})`
      : deviceDisplay || brand;

  const lines: string[] = [
    "Hallo Herr Hannachi,",
    "",
    ...(customerName ? [`Name: ${customerName}`] : []),
    ...(deviceLine ? [`Gerät: ${deviceLine}`] : []),
    ...(model ? [`Modell / E-Nr.: ${model}`] : []),
    ...(cleanSymptom ? [`Anliegen / Fehlerbeschreibung: ${cleanSymptom}`] : []),
    ...(locationDisplay ? [`Standort: ${locationDisplay}`] : []),
    ...(locationDisplay && mapsLocationUrl ? [`Google Maps: ${mapsLocationUrl}`] : []),
    ...(email ? [`E-Mail: ${email}`] : []),
    ...(phone ? [`Telefon: ${phone}`] : []),
  ];

  return lines.join("\n").trim();
}

/**
 * Validates fields and returns a ready-to-send WhatsApp message + wa.me URL.
 */
export function createHannachiWhatsAppPayload(
  input: WhatsAppMessageInput,
  targetPhone: string = HANNACHI_WHATSAPP_PHONE
): WhatsAppBuildResult {
  const mode: WhatsAppInquiryMode = input.mode === "question" ? "question" : "repair";
  const errors = validateWhatsAppFields(input);

  if (Object.keys(errors).length > 0) {
    return {
      valid: false,
      mode,
      message: "",
      whatsappUrl: "",
      errors,
    };
  }

  const message = formatHannachiWhatsAppMessage(input);
  const whatsappUrl = buildWhatsAppDirectUrl(message, targetPhone);

  return {
    valid: true,
    mode,
    message,
    whatsappUrl,
    errors: {},
  };
}
