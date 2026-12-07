import { useState } from "react";
import { ImageOff } from "lucide-react";

/**
 * Kartenbild mit fester Proportion (object-fit: cover).
 * Fällt ein Bild aus, bleibt eine ruhige Fläche statt eines kaputten Icons.
 */
export default function CardPhoto({
  src,
  srcSet,
  sizes = "(min-width: 1024px) 380px, (min-width: 768px) 33vw, 100vw",
  alt,
  aspect = "aspect-[3/2]",
  position = "50% 50%",
  className = "",
  imgClassName = "",
  width,
  height,
}: {
  src: string;
  srcSet?: string;
  sizes?: string;
  alt: string;
  aspect?: string;
  position?: string;
  className?: string;
  imgClassName?: string;
  width?: number;
  height?: number;
}) {
  const [failed, setFailed] = useState(false);
  return (
    <div className={`media-frame ${aspect} ${className}`}>
      {failed ? (
        <div className="absolute inset-0 flex items-center justify-center text-ink-faint" role="img" aria-label={alt}>
          <ImageOff size={28} aria-hidden="true" />
        </div>
      ) : (
        <img
          src={src}
          srcSet={srcSet}
          sizes={srcSet ? sizes : undefined}
          alt={alt}
          width={width}
          height={height}
          loading="lazy"
          decoding="async"
          onError={() => setFailed(true)}
          style={{ objectPosition: position }}
          className={imgClassName}
        />
      )}
    </div>
  );
}
