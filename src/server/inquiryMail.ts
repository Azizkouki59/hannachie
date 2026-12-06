// E-Mails bei neuen Anfragen über Resend (https://resend.com, EU-Region).
// Ist RESEND_API_KEY nicht gesetzt, wird nichts gesendet – die Anfrage wird
// trotzdem gespeichert und erscheint im Admin.

export interface InquiryMailEnv {
  RESEND_API_KEY?: string;
  /** Absender, z. B. "Hannachi <anfrage@hannachi.de>" (Domain muss bei Resend verifiziert sein). */
  MAIL_FROM?: string;
  /** Empfänger der Benachrichtigung über neue Anfragen. */
  NOTIFY_EMAIL?: string;
}

export interface InquiryMailData {
  referenceId: string;
  name: string;
  phone: string;
  email: string;
  problem: string;
  device: string;
  brand: string;
  visitType: string;
  zip: string;
  streetAddress: string;
  callbackTime: string;
  marketplaceItemTitle?: string;
}

const DEFAULT_FROM = "Hannachi <anfrage@hannachi.de>";
const DEFAULT_NOTIFY = "contact@hannachi.de";
const RESEND_ENDPOINT = "https://api.resend.com/emails";
const SEND_TIMEOUT_MS = 8000;

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function row(label: string, value: string): string {
  if (!value) return "";
  return `<tr><td style="padding:4px 12px 4px 0;color:#64748b;vertical-align:top">${escapeHtml(label)}</td><td style="padding:4px 0;white-space:pre-wrap">${escapeHtml(value)}</td></tr>`;
}

async function sendMail(
  apiKey: string,
  payload: Record<string, unknown>
): Promise<boolean> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), SEND_TIMEOUT_MS);
  try {
    const res = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    if (!res.ok) {
      console.error("Resend error", res.status, await res.text().catch(() => ""));
      return false;
    }
    return true;
  } catch (err) {
    console.error("Resend request failed", err);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export function buildOwnerMail(data: InquiryMailData) {
  const subject = `Neue Anfrage ${data.referenceId} – ${data.name}`;
  const location =
    data.visitType === "home_visit"
      ? [data.streetAddress, data.zip].filter(Boolean).join(", ")
      : "Kommt ins Geschäft";
  const phoneDigits = data.phone.replace(/[^\d+]/g, "");
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#0f172a">
<h2 style="margin:0 0 12px">Neue Anfrage ${escapeHtml(data.referenceId)}</h2>
<table style="border-collapse:collapse">
${row("Name", data.name)}
${row("Telefon", data.phone)}
${row("E-Mail", data.email)}
${row("Gerät", [data.device, data.brand].filter(Boolean).join(" · "))}
${row("Ersatzteil", data.marketplaceItemTitle || "")}
${row("Anliegen", data.problem)}
${row("Ort", location)}
${row("Erreichbar", data.callbackTime)}
</table>
<p style="margin-top:16px">
<a href="tel:${escapeHtml(phoneDigits)}">Anrufen</a> ·
<a href="https://hannachi.de/admin">Im Admin öffnen</a>
</p></div>`;
  return { subject, html };
}

export function buildCustomerMail(data: InquiryMailData) {
  const subject = `Ihre Anfrage bei Hannachi (${data.referenceId})`;
  const html = `<div style="font-family:system-ui,sans-serif;font-size:15px;color:#0f172a;line-height:1.5">
<p>Guten Tag ${escapeHtml(data.name)},</p>
<p>vielen Dank für Ihre Anfrage. Sie ist bei uns angekommen. Wir melden uns so schnell wie möglich telefonisch bei Ihnen.</p>
<p><strong>Ihre Vorgangsnummer:</strong> ${escapeHtml(data.referenceId)}</p>
<p style="white-space:pre-wrap;color:#475569;border-left:3px solid #cbd5e1;padding-left:12px">${escapeHtml(data.problem)}</p>
<p>Bei Fragen erreichen Sie uns telefonisch oder per Antwort auf diese E-Mail.</p>
<p>Freundliche Grüße<br>Hannachi Elektrohaushaltsgeräte &amp; Ersatzteile<br>Iburger Straße 5, 49082 Osnabrück<br><a href="https://hannachi.de">hannachi.de</a></p>
</div>`;
  return { subject, html };
}

/**
 * Sendet die Benachrichtigung an den Inhaber und – falls der Kunde eine
 * E-Mail angegeben hat – eine Eingangsbestätigung an den Kunden.
 * Wirft nie; Fehler werden nur geloggt.
 */
export async function sendInquiryMails(
  env: InquiryMailEnv,
  data: InquiryMailData
): Promise<void> {
  const apiKey = env.RESEND_API_KEY?.trim();
  if (!apiKey) return;
  const from = env.MAIL_FROM?.trim() || DEFAULT_FROM;
  const notify = env.NOTIFY_EMAIL?.trim() || DEFAULT_NOTIFY;

  const owner = buildOwnerMail(data);
  const jobs: Promise<boolean>[] = [
    sendMail(apiKey, {
      from,
      to: [notify],
      subject: owner.subject,
      html: owner.html,
      ...(data.email ? { reply_to: data.email } : {}),
    }),
  ];

  if (data.email) {
    const customer = buildCustomerMail(data);
    jobs.push(
      sendMail(apiKey, {
        from,
        to: [data.email],
        subject: customer.subject,
        html: customer.html,
        reply_to: notify,
      })
    );
  }

  await Promise.allSettled(jobs);
}
