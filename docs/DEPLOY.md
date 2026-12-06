# hannachi.de online stellen – Schritt für Schritt

Ziel: Die Website läuft auf **https://hannachi.de**. Bei jeder neuen Anfrage
bekommst du eine **E-Mail**, und der Kunde bekommt eine **Eingangsbestätigung**
(wenn er eine E-Mail-Adresse angegeben hat).

Alles läuft auf Cloudflare (kostenlos). E-Mails gehen über Resend (kostenlos bis 3.000 Mails/Monat).

---

## Schritt 1 – Domain zu Cloudflare (einmalig)

1. Konto anlegen auf <https://dash.cloudflare.com>.
2. **Add a domain** → `hannachi.de` eingeben → Plan **Free**.
3. Cloudflare zeigt dir **2 Nameserver** (z. B. `xxx.ns.cloudflare.com`).
4. Beim Domain-Anbieter (Strato, IONOS, …) einloggen → Domain `hannachi.de` →
   **Nameserver ändern** → die 2 Cloudflare-Nameserver eintragen.
5. Warten, bis Cloudflare „**Active**“ zeigt (meist 1–24 Stunden, du bekommst eine Mail).

> ⚠️ Wenn `contact@hannachi.de` heute schon beim Anbieter läuft: Cloudflare übernimmt
> beim Import die MX-Einträge. Vor dem Umstellen prüfen, dass die MX-Einträge in
> Cloudflare unter **DNS** stehen, sonst kommen keine Mails mehr an.

## Schritt 2 – Website hochladen

Auf deinem Rechner im Projektordner:

```bash
npm install
```

```bash
npx wrangler login
```

```bash
npx wrangler kv namespace create HANNACHI_KV
```

Die angezeigte `id` in `wrangler.jsonc` bei `kv_namespaces` eintragen
(nur nötig, wenn es dein eigenes Cloudflare-Konto ist und die id noch nicht passt).

```bash
npx wrangler secret put ADMIN_PASSWORD
```

```bash
npm run deploy:cf
```

Danach läuft die Seite unter `https://hannachie.<dein-name>.workers.dev`. Kurz testen.

## Schritt 3 – hannachi.de verbinden

1. Cloudflare → **Workers & Pages** → `hannachie` → **Settings** → **Domains & Routes** → **Add** → **Custom domain**.
2. `hannachi.de` eintragen → **Add**. Noch einmal für `www.hannachi.de`.
3. Cloudflare erstellt DNS und SSL selbst. Nach ein paar Minuten ist **https://hannachi.de** live.

## Schritt 4 – E-Mail-Postfach (falls `contact@hannachi.de` noch nicht existiert)

Kostenlos über Cloudflare an dein Gmail weiterleiten:

1. Cloudflare → `hannachi.de` → **Email** → **Email Routing** → **Get started**.
2. Custom address: `contact` → Destination: deine Gmail-Adresse.
3. Bestätigungs-Mail in Gmail anklicken. Fertig – Mails an `contact@hannachi.de` landen in Gmail.

## Schritt 5 – Automatische E-Mails einschalten (Resend)

1. Konto anlegen auf <https://resend.com>.
2. **Domains** → **Add Domain** → `hannachi.de`, Region **EU (Ireland)**.
3. Resend zeigt DNS-Einträge → Button **„Sign in to Cloudflare“** (Auto-Configure) klicken,
   oder die Einträge per Hand in Cloudflare → **DNS** eintragen.
4. Warten bis die Domain **Verified** ist (ein paar Minuten).
5. **API Keys** → **Create API Key** (Permission: *Sending access*) → Key kopieren (`re_…`).
6. Im Projektordner:

```bash
npx wrangler secret put RESEND_API_KEY
```

(Key einfügen, Enter.) Optional, wenn die Benachrichtigung an eine andere Adresse gehen soll:

```bash
npx wrangler secret put NOTIFY_EMAIL
```

7. Noch einmal hochladen:

```bash
npm run deploy:cf
```

## Schritt 6 – Testen

1. Auf https://hannachi.de eine Anfrage mit **deiner eigenen E-Mail** absenden.
2. Du bekommst **2 Mails**: „Neue Anfrage HN-…“ (an `contact@hannachi.de`) und
   „Ihre Anfrage bei Hannachi“ (Bestätigung an den Kunden).
3. Die Anfrage steht außerdem unter https://hannachi.de/admin.

Kommt keine Mail: Resend → **Emails / Logs** ansehen, und in Cloudflare →
Worker `hannachie` → **Logs** nach „Resend error“ suchen.

---

### Wie es funktioniert

- Neue Anfrage → wird gespeichert (Admin) → `src/server/inquiryMail.ts` schickt die Mails.
- Ohne `RESEND_API_KEY` werden keine Mails verschickt; die Website funktioniert trotzdem.
- Antwortet der Kunde auf die Bestätigung, landet die Antwort bei `contact@hannachi.de`.
  Antwortest du auf die Benachrichtigung, geht die Antwort direkt an den Kunden.
