export interface StaticImageData {
  src: string;
  avifSrc: string;
  avifSrcSet: string;
  webpSrc: string;
  webpSrcSet: string;
  width: number;
  height: number;
  defaultSizes?: string;
  blurDataURL: string;
}

function createImageAsset(
  name: string,
  width: number,
  height: number,
  defaultSizes = "(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 800px",
  blurDataURL: string,
  version?: string
): StaticImageData {
  const qs = version ? `?v=${version}` : "";
  return {
    src: `/images/${name}.jpg${qs}`,
    avifSrc: `/images/${name}.avif${qs}`,
    avifSrcSet: `/images/${name}-480w.avif${qs} 480w, /images/${name}-960w.avif${qs} 960w, /images/${name}-1600w.avif${qs} 1600w`,
    webpSrc: `/images/${name}.webp${qs}`,
    webpSrcSet: `/images/${name}-480w.webp${qs} 480w, /images/${name}-960w.webp${qs} 960w, /images/${name}-1600w.webp${qs} 1600w`,
    width,
    height,
    defaultSizes,
    blurDataURL,
  };
}

export const herrHannachiImage = createImageAsset(
  "herr-hannachi",
  896,
  1200,
  "(max-width: 640px) 96px, 480px",
  "data:image/webp;base64,UklGRkQAAABXRUJQVlA4IDgAAAAQAgCdASoMABAAA8BgJQBOgBu2zLa+L8rAAP7EYQc/PGCW+QQ+aIz/AKq8nSAW5trQc6CaUAAAAA==",
  "pro2"
);

// Real photo of the former Hannachi shop front in Osnabrück (archive image,
// owner's own photo with shop window sign and company van).
export const ladenArchivImage = createImageAsset(
  "laden-osnabrueck",
  1016,
  753,
  "(min-width: 1024px) 46vw, 96vw",
  "data:image/webp;base64,UklGRlwAAABXRUJQVlA4IFAAAAAQAgCdASoQAAwAA4BaJZwCw7YtVjA4MbgAAP7YVlNRr0h49NdHPO3ETHKi9FQKHtNhjvRUzyIFb7nid6Y91lorgbW/1WAnnuNo0p1CYHuAAA==",
  "2"
);

export const washerModernImage = createImageAsset(
  "washer-modern",
  1264,
  848,
  "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 480px",
  "data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAADwAQCdASoQAAsAAwBSJZwAAtpBCdPJilAA/vZ7Ftv06l/1jFlGyxxx30mbwrvkNvozROsNa/xlFGB53gOpKtfxrJQdEN2XlBMgAA==",
  "pro3"
);

export const dishwasherImage = createImageAsset(
  "dishwasher",
  1264,
  848,
  "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 480px",
  "data:image/webp;base64,UklGRlYAAABXRUJQVlA4IEoAAADQAQCdASoQAAsAAwBSJQAAYpcA2FyqwAD+9SRZ+9OW83/dAzVI2ixs7kzAgcNO9ZJbIGi0Srh75KsmxtCtTWPIY8b8oannrT+AAA==",
  "pro3"
);

export const fridgeModernImage = createImageAsset(
  "fridge-modern",
  1264,
  848,
  "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 480px",
  "data:image/webp;base64,UklGRloAAABXRUJQVlA4IE4AAADQAQCdASoQAAsAAwBSJZwAAh4gZJLxAAD+4MVFlKffH5uf3C1PTZLapiFUwha0pa1Vgo5QMM8qBt3ffMvKQMi5me+P1QGjJEkgvAvXZAA=",
  "pro3"
);

export const ovenKitchenImage = createImageAsset(
  "oven-kitchen",
  1264,
  848,
  "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 480px",
  "data:image/webp;base64,UklGRlAAAABXRUJQVlA4IEQAAADQAQCdASoQAAsAAwBSJZwAAhZ9QIJ8AAD+9DhxWO7sbHA+kF+SOVkxRbo8DERTlNCGwpQhzbxSZheSocFCramlzKAAAA==",
  "pro3"
);

export const IMAGE_ASSETS_BY_PATH: Record<string, StaticImageData> = {
  "/images/herr-hannachi.jpg": herrHannachiImage,
  "/images/washer-modern.jpg": washerModernImage,
  "/images/dishwasher.jpg": dishwasherImage,
  "/images/fridge-modern.jpg": fridgeModernImage,
  "/images/oven-kitchen.jpg": ovenKitchenImage,
};

export const serviceImagesBySlug: Record<string, StaticImageData> = {
  waschmaschinen: washerModernImage,
  geschirrspueler: dishwasherImage,
  kuehlschraenke: fridgeModernImage,
  backoefen: ovenKitchenImage,
  "waschmaschinen-reparatur": washerModernImage,
  "geschirrspueler-reparatur": dishwasherImage,
  "kuehlgeraete-reparatur": fridgeModernImage,
  "backofen-reparatur": ovenKitchenImage,
};
