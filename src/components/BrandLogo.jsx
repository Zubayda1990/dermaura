import React from "react";
import { Link } from "react-router-dom";

const ASSET_A =
  "https://media.base44.com/images/public/6a4d6b6799f917a5e0c8e6ac/9fb9c172a_ChatGPTImage10202607_24_462.png";

/**
 * Zabella Global primary horizontal logo (ASSET A — no tagline).
 * Transparent PNG, object-contain, height-fixed + width-auto so the
 * aspect ratio is never stretched or cropped.
 */
/**
 * @param {{to?: string, className?: string, alt?: string}} props
 */
export default function BrandLogo({ to, className = "h-9 sm:h-11", alt = "Zabella Global" }) {
  const img = (
    <img
      src={ASSET_A}
      alt={alt}
      className={`w-auto object-contain ${className}`}
      style={{ maxWidth: "100%" }}
    />
  );
  if (to) {
    return (
      <Link to={to} className="inline-flex items-center" aria-label="Zabella Global">
        {img}
      </Link>
    );
  }
  return img;
}