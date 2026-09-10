import React from "react";

const ASSET_B =
  "https://media.base44.com/images/public/6a4d6b6799f917a5e0c8e6ac/9fea16759_ChatGPTImage10202607_24_461.png";

/**
 * Zabella Global wide logo with "SKIN HEALTH WITHOUT BORDERS" tagline (ASSET B).
 * For larger brand presentation areas (e.g. landing/hero). Transparent PNG,
 * object-contain, height-fixed + width-auto.
 */
export default function BrandLogoWide({
  className = "h-16 sm:h-20",
  alt = "Zabella Global — Skin Health Without Borders",
}) {
  return (
    <img
      src={ASSET_B}
      alt={alt}
      className={`w-auto object-contain ${className}`}
      style={{ maxWidth: "100%" }}
    />
  );
}