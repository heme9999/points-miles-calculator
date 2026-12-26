const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

// ---------------------------------------------------------------------------
// Real last-modified dates (sitemap <lastmod> + JSON-LD dateModified).
//
// Source of truth = git history of the page's source file, plus any _data file
// the template reads (a valuation change alters the rendered page).
// Commits listed in .lastmod-ignore-revs (pure metadata / mechanical churn)
// are skipped. If git has no answer the date is OMITTED — it never falls back
// to build time or file mtime (that would be a fake freshness signal).
// Deploy only from a committed tree, otherwise edited pages keep their old date.
// ---------------------------------------------------------------------------
const DATA_DEPS = ["valuations", "transferPresets", "hotelPrograms"];
const ignoreRevs = (() => {
  try {
    return new Set(
      fs.readFileSync(path.join(__dirname, ".lastmod-ignore-revs"), "utf8")
        .split("\n").map(l => l.replace(/#.*/, "").trim()).filter(Boolean)
    );
  } catch (e) {
    return new Set();
  }
})();
const gitDateCache = new Map();
function gitLastCommitDate(file) {
  if (gitDateCache.has(file)) return gitDateCache.get(file);
  let date = null;
  try {
    const out = execFileSync("git", ["log", "--format=%H %as", "--", file], {
      cwd: __dirname, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"]
    });
    for (const line of out.split("\n")) {
      const [hash, d] = line.trim().split(" ");
      if (hash && d && ![...ignoreRevs].some(r => hash.startsWith(r))) { date = d; break; }
    }
  } catch (e) {
    date = null;
  }
  gitDateCache.set(file, date);
  return date;
}
function pageLastmod(inputPath) {
  if (!inputPath) return null;
  const rel = path.relative(__dirname, path.resolve(__dirname, inputPath));
  const dates = [gitLastCommitDate(rel)];
  let src = "";
  try { src = fs.readFileSync(rel, "utf8"); } catch (e) { /* ignore */ }
  for (const dep of DATA_DEPS) {
    // Only a real Nunjucks reference ({{ dep… }} / {% … dep … %}) makes the page depend on
    // the data file; a plain-English mention (e.g. "valuations" in prose) must not.
    if (new RegExp(`(\\{\\{|\\{%)[^}]*\\b${dep}\\b`).test(src)) dates.push(gitLastCommitDate(`src/_data/${dep}.js`));
  }
  const valid = dates.filter(Boolean).sort();
  return valid.length ? valid[valid.length - 1] : null;
}

const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July",
  "August", "September", "October", "November", "December"];

module.exports = function(eleventyConfig) {
  eleventyConfig.addFilter("gitLastmod", pageLastmod);

  // "2026-11-03" -> "November 2026" (en) / "2026年11月" (zh)
  eleventyConfig.addFilter("monthYear", function(isoDate, lang) {
    const m = /^(\d{4})-(\d{2})/.exec(isoDate || "");
    if (!m) return "";
    return lang === "zh" ? `${m[1]}年${Number(m[2])}月` : `${MONTHS_EN[Number(m[2]) - 1]} ${m[1]}`;
  });

  // {{ valuations | valuation("united") }} -> the entry; a typo fails the build instead of printing nothing.
  eleventyConfig.addFilter("valuation", function(list, programId) {
    const entry = list.find((v) => v.programId === programId);
    if (!entry) throw new Error(`valuations.js has no entry ${programId}`);
    return entry;
  });

  // Points balance at a cents-per-point value: 2500, 1.5 -> "$37.50"; 10000, 1.2 -> "$120"
  eleventyConfig.addFilter("pointsToUsd", function(points, cents) {
    const usd = Math.round(points * cents) / 100;
    const digits = Number.isInteger(usd) ? 0 : 2;
    return "$" + usd.toLocaleString("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits });
  });
  // 1 -> "1.0¢", 1.35 -> "1.35¢"
  eleventyConfig.addFilter("centsText", (n) => (Number.isInteger(n) ? n.toFixed(1) : String(n)) + "¢");
  eleventyConfig.addFilter("thousands", (n) => Number(n).toLocaleString("en-US"));

  // Pass through files
  eleventyConfig.addPassthroughCopy("src/assets");
  eleventyConfig.addPassthroughCopy({
    "src/favicon.svg": "favicon.svg",
    "src/favicon.ico": "favicon.ico",
    "src/apple-touch-icon.png": "apple-touch-icon.png",
    "src/_redirects": "_redirects"
  });

  return {
    dir: {
      input: "src",
      output: "_site",
      includes: "_includes",
      data: "_data"
    },
    templateFormats: ["njk", "md", "html"],
    markdownTemplateEngine: "njk",
    htmlTemplateEngine: "njk"
  };
};
