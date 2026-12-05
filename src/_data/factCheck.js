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
module.exports = {
  lastFactChecked: "2026-11-03"
};
