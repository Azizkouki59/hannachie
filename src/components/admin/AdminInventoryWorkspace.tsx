"use client";
import { useState } from "react";
import { Package, Refrigerator } from "lucide-react";
import AdminSpareParts from "@/components/AdminSpareParts";
import AdminAppliances from "@/components/admin/AdminAppliances";

interface Props {
  token: string | null;
  onToast: (message: string, kind?: "success" | "error" | "info") => void;
}

export default function AdminInventoryWorkspace({ token, onToast }: Props) {
  const [section, setSection] = useState<"appliances" | "parts">("appliances");

  return (
    <div className="space-y-4">
      <div className="inline-grid grid-cols-2 gap-1 rounded-full border border-primary/[0.08] dark:border-white/10 bg-white dark:bg-slate-900 p-1 shadow-[0_2px_10px_rgba(11,28,61,0.03)]">
        <button
          type="button"
          onClick={() => setSection("appliances")}
          data-testid="inventory-tab-appliances"
          className={`min-h-[40px] rounded-full px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            section === "appliances"
              ? "bg-accent text-white shadow-xs"
              : "text-ink-muted hover:text-primary dark:hover:text-white"
          }`}
        >
          <Refrigerator size={15} aria-hidden="true" />
          <span>Markengeräte</span>
        </button>
        <button
          type="button"
          onClick={() => setSection("parts")}
          data-testid="inventory-tab-parts"
          className={`min-h-[40px] rounded-full px-4 text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
            section === "parts"
              ? "bg-accent text-white shadow-xs"
              : "text-ink-muted hover:text-primary dark:hover:text-white"
          }`}
        >
          <Package size={15} aria-hidden="true" />
          <span>Ersatzteile</span>
        </button>
      </div>

      {section === "appliances" ? (
        <AdminAppliances token={token} onToast={onToast} />
      ) : (
        <AdminSpareParts token={token} onToast={onToast} />
      )}
    </div>
  );
}
