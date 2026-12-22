import React from "react";
import { navigateTo, preloadRoute } from "./next-navigation";
import { isSafeInternalHref } from "@/utils/sanitize";

export interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  children?: React.ReactNode;
}

export default function Link({
  href,
  onClick,
  onPointerEnter,
  onFocus,
  onTouchStart,
  children,
  ...rest
}: LinkProps) {
  // Zielseite vorladen, sobald sich ein Klick abzeichnet: der Seitenwechsel
  // startet dann ohne Wartezeit.
  const warm = () => {
    if (isSafeInternalHref(href)) preloadRoute(href);
  };
  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) onClick(e);
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.shiftKey ||
      e.altKey ||
      rest.target === "_blank"
    ) {
      return;
    }

    if (isSafeInternalHref(href)) {
      e.preventDefault();
      navigateTo(href);
    }
  };

  return (
    <a
      href={href}
      onClick={handleClick}
      onPointerEnter={(e) => {
        onPointerEnter?.(e);
        warm();
      }}
      onFocus={(e) => {
        onFocus?.(e);
        warm();
      }}
      onTouchStart={(e) => {
        onTouchStart?.(e);
        warm();
      }}
      {...rest}
    >
      {children}
    </a>
  );
}
