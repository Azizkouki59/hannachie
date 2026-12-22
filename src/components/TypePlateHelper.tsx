import { useEffect, useId, useRef, useState } from "react";
import { ArrowDown, ExternalLink, MessageCircle, ShoppingCart } from "lucide-react";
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
import { business } from "@/data/site";
import { buildWhatsAppDirectUrl } from "@/utils/whatsapp";
import { triggerHapticFeedback } from "@/lib/haptics";
import { usePartsShop } from "@/lib/usePartners";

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
  const [copiedToShop, setCopiedToShop] = useState(false);
  const copyTimerRef = useRef<number | null>(null);
  const partsShop = usePartsShop();
  const shopUrl = partsShop.url || business.partsShopUrl;
  const shopPartner = partsShop.name || business.partsShopPartner;

  useEffect(() => {
    return () => {
      if (copyTimerRef.current !== null) {
        window.clearTimeout(copyTimerRef.current);
      }
    };
  }, []);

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
    "block w-full min-h-[48px] rounded-[8px] border border-field bg-white px-3.5 text-[16px] text-ink placeholder:text-ink-faint focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/25 dark:border-white/30 dark:bg-slate-950 dark:text-white";
  const label = "mb-1.5 block text-[14px] font-medium text-ink dark:text-slate-200";

  return (
    <form
      className="panel p-5 sm:p-6 text-ink dark:text-white"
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

      <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <a
          href={waHref}
          target="_blank"
          rel="noopener noreferrer"
          onClick={(e) => {
            if (guard(e)) triggerHapticFeedback(35);
          }}
          className="btn-whatsapp w-full px-3.5 text-[14.5px] xl:text-[15px]"
        >
          <MessageCircle size={16} className="shrink-0" aria-hidden="true" />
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
          className="btn-ghost w-full px-3.5 text-[14.5px] xl:text-[15px] cursor-pointer"
        >
          <ArrowDown size={16} className="shrink-0" aria-hidden="true" />
          <span>In Anfrage übernehmen</span>
        </button>
      </div>

      {partsShop.enabled && (
        <div className="mt-4 pt-4 border-t border-rule dark:border-white/10">
          <a
            href={shopUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              triggerHapticFeedback(35);
              const cleanENr = normalizeENr(eNr);
              if (plausible && cleanENr && typeof navigator !== "undefined" && navigator.clipboard?.writeText) {
                navigator.clipboard.writeText(cleanENr).then(
                  () => {
                    setCopiedToShop(true);
                    if (copyTimerRef.current !== null) window.clearTimeout(copyTimerRef.current);
                    copyTimerRef.current = window.setTimeout(() => setCopiedToShop(false), 4000);
                  },
                  () => undefined
                );
              }
            }}
            data-testid="typeplate-parts-shop-link"
            aria-label={`Selbst im Ersatzteil-Shop von Partner ${shopPartner} suchen (öffnet in neuem Tab)`}
            className="btn-ghost w-full text-[15px]"
          >
            <ShoppingCart size={16} className="text-accent dark:text-accent-light shrink-0" aria-hidden="true" />
            <span className="truncate">
              {copiedToShop
                ? "E-Nr. kopiert – im Shop einfügen"
                : plausible
                  ? `Mit E-Nr. ${normalizeENr(eNr)} zum Shop`
                  : "Selbst im Ersatzteil-Shop suchen"}
            </span>
            <ExternalLink size={14} className="opacity-70 shrink-0" aria-hidden="true" />
          </a>
          <p className="mt-2 text-center text-[12px] leading-snug text-ink-muted dark:text-slate-400">
            Partner-Shop <span translate="no" className="notranslate">{shopPartner}</span> · Preise inkl. MwSt., zzgl. Versand.
          </p>
        </div>
      )}
    </form>
  );
}
