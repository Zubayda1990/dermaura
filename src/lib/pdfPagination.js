/**
 * Page-break planning for the exported reports.
 *
 * A report is captured as one tall image and then sliced into pages, so with a
 * plain fixed-height cut any card sitting on the boundary is torn in half.
 * This keeps the page height and the design exactly as they are and only
 * decides WHERE each page starts: when the default cut would fall inside a
 * card, the break moves up to that card's top so the whole card travels to the
 * next page. A card taller than a full page cannot be kept together — it is
 * left to split as before rather than being clipped, repeated or hidden.
 *
 * Measurements are in the same unit as the captured image (PDF points).
 */
export function planPdfPageOffsets({ imageHeight, pageAdvance, blocks }) {
  const offsets = [0];
  if (!(pageAdvance > 0) || !(imageHeight > 0)) return offsets;

  const cards = (blocks || [])
    .filter((b) => b && b.bottom - b.top > 0)
    .sort((a, b) => a.top - b.top);

  let current = 0;
  // Guard: a pathological layout must never spin here.
  while (current + pageAdvance < imageHeight - 0.5 && offsets.length < 200) {
    let cut = current + pageAdvance;
    const torn = cards.find((c) => c.top < cut - 0.5 && c.bottom > cut + 0.5);
    // Only move the break when the card genuinely fits on the next page.
    if (torn && torn.top > current + 1 && torn.bottom - torn.top <= pageAdvance) {
      cut = torn.top;
    }
    if (cut <= current + 1) cut = current + pageAdvance;
    offsets.push(cut);
    current = cut;
  }
  return offsets;
}