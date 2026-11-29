import heroAtelierBrandImg from "@/assets/images/hannachi_atelier_brand_hero_1795826014274.jpg";
import pillarConsultationImg from "@/assets/images/hannachi_visual_beratung.jpg";
import pillarPartsBrandImg from "@/assets/images/hannachi_visual_ersatzteile.jpg";
import pillarShowroomBrandImg from "@/assets/images/hannachi_visual_markengeraete.jpg";

export interface GeneratedPhotoAsset {
  src: string;
  alt: string;
  aspectClass: string;
  fallbackGradient: string;
}

export const generatedPhotos = {
  heroAtelierStage: {
    src: heroAtelierBrandImg,
    alt: "Hannachi Fachhandel in Osnabrück mit Edelstahl-Waschtrommel, Qualitätskontrolle und Hannachi-Siegel seit 1990",
    aspectClass: "aspect-[16/9]",
    fallbackGradient: "from-slate-900 via-sky-950 to-slate-950",
  },
  pillarConsultation: {
    src: pillarConsultationImg,
    alt: "Grafik: Persönliche Beratung beim Inhaber – Checkliste Gerät, E-Nr., Teil und Termin nach Vereinbarung",
    aspectClass: "aspect-[4/3]",
    fallbackGradient: "from-slate-800 via-slate-900 to-sky-950",
  },
  pillarSpareParts: {
    src: pillarPartsBrandImg,
    alt: "Grafik: Typenschild mit E-Nr. sowie Ersatzteile wie Kugellager, Türmanschette, Laugenpumpe, Heizstab und Motorkohlen",
    aspectClass: "aspect-[4/3]",
    fallbackGradient: "from-slate-900 via-slate-800 to-cyan-950",
  },
  pillarAppliances: {
    src: pillarShowroomBrandImg,
    alt: "Grafik: Geprüfte Markengeräte – Waschmaschine, Trockner und Geschirrspüler im An- und Verkauf",
    aspectClass: "aspect-[16/10]",
    fallbackGradient: "from-slate-800 via-slate-900 to-slate-950",
  },
} as const satisfies Record<string, GeneratedPhotoAsset>;
