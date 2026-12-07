import { useId, useState } from "react";
import { ArrowDown, MessageCircle } from "lucide-react";
import {
  E_NR_MAX,
  TYPE_PLATE_BRANDS,
  brandUsesFd,
  buildTypePlateMessage,
  isPlausibleENr,
  normalizeENr,
  normalizeFd,
  typePlateSummary,
} from "@/lib/typePlate";
import { buildWhatsAppDirectUrl } from "@/utils/whatsapp";
import { triggerHapticFeedback } from "@/lib/haptics";

/**
 * Typenschild-Schnellhilfe: Marke, E-Nr. und FD eintippen,
 * sauber formatiert per WhatsApp senden oder ins Anfrageformular übernehmen.
 */
export default function TypePlateHelper({
  onTransfer,
}: {
  onTransfer: (opts: { brand: string; topic: string }) => void;
}) {
  const uid = useId();
  const [brand, setBrand] = useState("");
  const [eNr, setENr] = useState("");
  const [fd, setFd] = useState("");
  const [part, setPart] = useState("");
  const [showError, setShowError] = useState(false);

  const plausible = isPlausibleENr(eNr);
  const fdRelevant = brandUsesFd(brand) || fd.length > 0;
  const input = { brand, eNr, fd, part };
  const waHref = buildWhatsAppDirectUrl(buildTypePlateMessage(input));
  const errorId = `${uid}-err`;

  const guard = (e: React.MouseEvent) => {
    if (plausible) return true;
    e.preventDefault();
    setShowError(true);
    document.getElementById(`${uid}-enr`)?.focus();
    return false;
  };

  const field =
    "block w-full min-h-[48px] rounded-[8px] border border-rule bg-white px-3.5 text-[16px] text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 dark:border-white/15 dark:bg-slate-950 dark:text-white";
  const label = "mb-1.5 block text-[14px] font-medium text-ink dark:text-slate-200";

  return (
    <form
      className="panel text-ink dark:text-white"
      aria-labelledby={`${uid}-title`}
      onSubmit={(e) => e.preventDefault()}
      noValidate
    >
      <h3 id={`${uid}-title`} className="type-h3">
        Typenschild-Schnellhilfe
      </h3>
      <p className="type-meta mt-1 text-ink-muted dark:text-slate-400">
        Nummer eintippen, wir formatieren sie so, wie sie auf dem Schild steht.
      </p>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor={`${uid}-brand`} className={label}>
            Marke
          </label>
          <input
            id={`${uid}-brand`}
            list={`${uid}-brands`}
            value={brand}
            onChange={(e) => setBrand(e.target.value.slice(0, 30))}
            placeholder="z. B. Bosch"
            autoComplete="off"
            className={field}
          />
          <datalist id={`${uid}-brands`}>
            {TYPE_PLATE_BRANDS.map((b) => (
              <option key={b} value={b} />
            ))}
          </datalist>
        </div>
        <div>
          <label htmlFor={`${uid}-enr`} className={label}>
            E-Nr. / Typ <span className="text-accent dark:text-accent-light">*</span>
          </label>
          <input
            id={`${uid}-enr`}
            value={eNr}
            onChange={(e) => {
              setENr(normalizeENr(e.target.value));
              setShowError(false);
            }}
            placeholder="z. B. WAN28160GB/01"
            maxLength={E_NR_MAX}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck={false}
            aria-invalid={showError && !plausible}
            aria-describedby={showError && !plausible ? errorId : undefined}
            className={`${field} type-plate tracking-[0.04em]`}
          />
        </div>
        {fdRelevant && (
          <div>
            <label htmlFor={`${uid}-fd`} className={label}>
              FD-Nummer <span className="font-normal text-ink-muted dark:text-slate-400">(falls vorhanden)</span>
            </label>
            <input
              id={`${uid}-fd`}
              value={fd}
              onChange={(e) => setFd(normalizeFd(e.target.value))}
              placeholder="z. B. 9910 00142"
              inputMode="numeric"
              autoComplete="off"
              className={`${field} type-plate tracking-[0.04em]`}
            />
          </div>
        )}
        <div className={fdRelevant ? "" : "sm:col-span-2"}>
          <label htmlFor={`${uid}-part`} className={label}>
            Gesuchtes Teil <span className="font-normal text-ink-muted dark:text-slate-400">(optional)</span>
          </label>
          <input
            id={`${uid}-part`}
            value={part}
            onChange={(e) => setPart(e.target.value.slice(0, 80))}
            placeholder="z. B. Laugenpumpe"
            autoComplete="off"
            className={field}
          />
        </div>
      </div>

      {showError && !plausible && (
        <p id={errorId} role="alert" className="type-meta mt-3 text-red-700 dark:text-red-400">
          Bitte die E-Nr. bzw. Typnummer eintragen (mind. 3 Zeichen mit einer Ziffer).
        </p>
      )}

      <div className="mt-5 flex flex-col gap-2.5 sm:flex-row [&>*]:whitespace-nowrap">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (guard(e)) triggerHapticFeedback(35);
          }}
          className="btn-primary flex-1"
        >
          <MessageCircle size={17} aria-hidden="true" />
          <span>
            Per <span translate="no" className="notranslate">WhatsApp</span> senden
          </span>
        </a>
        <button
          type="button"
          onClick={(e) => {
            if (!guard(e)) return;
            onTransfer({ brand: brand.trim(), topic: `Ersatzteil gesucht: ${typePlateSummary(input)}` });
          }}
          className="btn-ghost flex-1 cursor-pointer"
        >
          <ArrowDown size={17} aria-hidden="true" />
          In Anfrage übernehmen
        </button>
      </div>
    </form>
  );
}
