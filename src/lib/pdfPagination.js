/**
 * Page plan for the exported PDF report.
 *
 * The report is captured as one tall image, so an exported page is a *window*
 * of that image: [offset, offset + height]. Each window is cut out of the
 * capture and drawn on its own page at a fixed margin, so the window is exactly
 * what the reader sees — which means a window must stay inside the printable
 * area (page height minus both margins). A window taller than the printable area
 * is content the reader gets twice: once at the bottom of the previous page and
 * again at the top of the next one.
 *
 * Windows are contiguous by construction (window n ends exactly where window
 * n+1 begins) and never overlap, so no content is ever duplicated or skipped.
 *
 * A card is never cut in half unless it is taller than one printable page: when
 * a window boundary would fall inside a card, the window ends at that card's top
 * so the card moves whole onto the following page.
 *
 * @param {object} params
 * @param {number} params.contentHeight - total height of the captured report, in points
 * @param {number} params.pageCapacity - printable height of one page, in points
 * @param {Array<{top: number, bottom: number}>} params.blocks - measured card rectangles, in points
 * @returns {Array<{offset: number, height: number}>} one entry per exported page
 */
export function planPdfPages({ contentHeight, pageCapacity, blocks }) {
  const total = Number(contentHeight);
  const capacity = Number(pageCapacity);
  if (!Number.isFinite(total) || total <= 0) return [];
  if (!Number.isFinite(capacity) || capacity <= 0) return [{ offset: 0, height: total }];

  const cards = (blocks || [])
    .filter((b) => b && Number.isFinite(b.top) && Number.isFinite(b.bottom) && b.bottom > b.top)
    .sort((a, b) => a.top - b.top);

  const pages = [];
  let offset = 0;
  while (offset + capacity < total - 0.5 && pages.length < 500) {
    const limit = offset + capacity;
    // The first card the page boundary would run through. When it starts at or
    // before this window's offset it already begins the page and is taller than
    // a page, so it has to split; otherwise it moves whole to the next page.
    const crossing = cards.find((c) => c.top > offset + 0.5 && c.bottom > limit + 0.5);
    const end = crossing && crossing.top < limit ? crossing.top : limit;
    pages.push({ offset, height: end - offset });
    offset = end;
  }
  if (total - offset > 0.5) pages.push({ offset, height: total - offset });
  return pages;
}