// Single source of truth for the "last fact-checked" date shown on pages that
// set `showFactCheck: true` (visible text + JSON-LD WebPage.lastReviewed).
//
// Only change this when a real review of the baseline valuations / transfer
// ratios has been done, and record what was checked below. Never set it to
// "today" just to look fresh.
//
// History:
// - 2026-11-03: monthly valuation table + transfer-ratio change log published
//   and verified (commit 019087c, /en/values/ "Last updated and verified:
//   November 2026"). Last documented review as of 2026-12-05.
// - 2026-12-05: all 10 baseline valuations checked against TPG (Dec 2026)
//   and OMAAT (Nov 2026); Aeroplan 1.5->1.4, Hyatt 1.7->1.5, Marriott 0.8->0.7
//   (were above both sources). 5 transfer ratios re-verified online.
module.exports = {
  lastFactChecked: "2026-12-05"
};
