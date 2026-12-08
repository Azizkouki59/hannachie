"use client";

import { ChevronRight, Sparkles } from "lucide-react";
import {
  CoffeeMachine,
  ControlModule,
  Cooktop,
  Dishwasher,
  Dryer,
  Freezer,
  Fridge,
  MicrowaveIcon,
  Oven,
  RangeHood,
  WashingMachine,
} from "@/components/Illustrations";
import {
  mainServiceCategories,
  electronicsWorkshopCategory,
  type DeviceItem,
} from "@/data/servicesCatalog";
import { useQuickRequest } from "@/components/QuickRequestSheet";
import { triggerHapticFeedback } from "@/lib/haptics";

/** Devices already shown as the four big cards above on /leistungen. */
const CORE_DEVICES = new Set(["Waschmaschinen", "Geschirrspüler", "Kühlschränke", "Backöfen & Herde"]);

function DeviceIcon({
  iconName,
  className = "h-6 w-6",
}: {
  iconName: DeviceItem["iconName"];
  className?: string;
}) {
  switch (iconName) {
    case "WashingMachine":
      return <WashingMachine className={className} />;
    case "Wind":
    case "Layers":
      return <Dryer className={className} />;
    case "UtensilsCrossed":
      return <Dishwasher className={className} />;
    case "Zap":
      return <Cooktop className={className} />;
    case "Refrigerator":
      return <Fridge className={className} />;
    case "Snowflake":
      return <Freezer className={className} />;
    case "Flame":
      return <Oven className={className} />;
    case "Fan":
      return <RangeHood className={className} />;
    case "Microwave":
      return <MicrowaveIcon className={className} />;
    case "Coffee":
      return <CoffeeMachine className={className} />;
    case "Sparkles":
      return <Sparkles className={className} aria-hidden />;
    case "Cpu":
      return <ControlModule className={className} />;
    default:
      return <WashingMachine className={className} />;
  }
}

/**
 * Compact list of all further appliances. One tap opens the request sheet
 * with the device pre-filled, so customers never have to read a parts list.
 */
export default function ServicesDirectory() {
  const { openQuickRequest } = useQuickRequest();
  const devices = [...mainServiceCategories, electronicsWorkshopCategory]
    .flatMap((category) => category.devices)
    .filter((device) => !CORE_DEVICES.has(device.name));

  return (
    <section aria-labelledby="more-devices-heading" className="section">
      <div className="container-page">
        <div className="text-center max-w-2xl mx-auto">
          <h2
            id="more-devices-heading"
            className="type-heading type-h2 text-primary dark:text-slate-100"
          >
            Weitere Geräte
          </h2>
          <p className="type-lead mt-3 text-ink-muted dark:text-slate-300">
            Gerät antippen und kurz beschreiben, was fehlt. Wir melden uns.
          </p>
        </div>

        <ul className="mt-10 sm:mt-12 grid grid-cols-1 min-[480px]:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {devices.map((device) => (
            <li key={device.name}>
              <button
                type="button"
                onClick={() => {
                  triggerHapticFeedback(35);
                  openQuickRequest(device.name, "", "", "repair");
                }}
                className="group flex min-h-[64px] w-full items-center gap-3.5 rounded-[14px] border border-rule dark:border-white/10 bg-surface dark:bg-slate-900 px-4 py-3 text-left transition-colors hover:border-accent/40 cursor-pointer"
              >
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-accent/10 dark:bg-accent/20 text-accent dark:text-accent-light">
                  <DeviceIcon iconName={device.iconName} className="h-5 w-5" />
                </span>
                <span className="min-w-0 flex-1 text-[16px] sm:text-[17px] font-semibold leading-snug text-primary dark:text-slate-100">
                  {device.name}
                </span>
                <ChevronRight
                  size={18}
                  aria-hidden="true"
                  className="shrink-0 text-ink-faint transition-transform group-hover:translate-x-0.5 group-hover:text-accent"
                />
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
