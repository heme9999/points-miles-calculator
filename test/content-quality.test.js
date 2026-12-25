// Content-quality guardrails over the built site. Run after `npm run build`.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('fs');
const { JSDOM } = require('jsdom');
const path = require('path');

const ROOT = path.join(__dirname, '..', '_site');
const valuations = require('../src/_data/valuations.js');

const pages = [];
(function walk(dir) {
  for (const f of fs.readdirSync(dir)) {
    const p = path.join(dir, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (f === 'index.html') {
      pages.push({ url: '/' + path.relative(ROOT, p).replace(/index\.html$/, ''), html: fs.readFileSync(p, 'utf8') });
    }
  }
})(ROOT);
const byUrl = new Map(pages.map((p) => [p.url, p]));
const page = (url) => {
  assert.ok(byUrl.has(url), `${url} was not built`);
  return byUrl.get(url);
};

const mainHtml = (html) => {
  const m = html.match(/<main[^>]*>([\s\S]*?)<\/main>/);
  assert.ok(m, 'page has no <main>');
  return m[1]
    .replace(/<(script|style|nav)[\s\S]*?<\/\1>/g, ' ')
    .replace(/<(p|div)[^>]*class="[^"]*(?:breadcrumb|eyebrow)[^"]*"[\s\S]*?<\/\1>/g, ' ');
};
const mainText = (html) => mainHtml(html).replace(/<[^>]+>/g, ' ').replace(/&[a-z#0-9]+;/gi, ' ').replace(/\s+/g, ' ').trim();
const words = (html) => mainText(html).split(' ').length;

const shingles = (tokens, n) => {
  const s = new Set();
  for (let i = 0; i + n <= tokens.length; i++) s.add(tokens.slice(i, i + n).join('\u0001'));
  return s;
};
const similarity = (a, b) => {
  let inter = 0;
  for (const s of a) if (b.has(s)) inter++;
  return { jaccard: inter / (a.size + b.size - inter), overlap: inter / Math.min(a.size, b.size) };
};

const PROGRAMS = {
  'chase-ultimate-rewards': 'chase_ur',
  'amex-membership-rewards': 'amex_mr',
  'capital-one-miles': 'capital_one',
  'citi-thankyou-points': 'citi_typ',
  'aeroplan-points': 'aeroplan',
  avios: 'avios',
  'hyatt-points': 'hyatt',
  'marriott-points': 'marriott',
  'hilton-points': 'hilton',
};
const SLUGS = Object.keys(PROGRAMS);
const HOTELS = ['hyatt-points', 'marriott-points', 'hilton-points'];

const assertUnique = (prefix, tokenize, n, maxJaccard, maxOverlap) => {
  const sets = SLUGS.map((s) => shingles(tokenize(mainText(page(`${prefix}${s}/`).html)), n));
  for (let i = 0; i < SLUGS.length; i++) {
    for (let j = i + 1; j < SLUGS.length; j++) {
      const { jaccard, overlap } = similarity(sets[i], sets[j]);
      const label = `${prefix}${SLUGS[i]} vs ${SLUGS[j]}: jaccard ${jaccard.toFixed(2)}, overlap ${overlap.toFixed(2)}`;
      assert.ok(jaccard <= maxJaccard && overlap <= maxOverlap, label);
    }
  }
};

test('EN valuation pages are not templated copies of each other', () => {
  assertUnique('/en/values/', (t) => t.toLowerCase().split(' '), 5, 0.15, 0.25);
});

test('ZH valuation pages are not templated copies of each other', () => {
  assertUnique('/values/', (t) => [...t.replace(/\s/g, '')], 8, 0.2, 0.35);
});

test('Valuation pages carry no leaked template copy', () => {
  for (const s of SLUGS) {
    for (const prefix of ['/en/values/', '/values/']) {
      const { html, url } = page(`${prefix}${s}/`);
      const lead = (html.match(/<p class="lead">([\s\S]*?)<\/p>/) || [])[1];
      assert.ok(lead, `${url} has no lead`);
      assert.strictEqual(html.split(lead).length - 1, 1, `${url} repeats its lead paragraph`);
      if (HOTELS.includes(s)) assert.ok(!/Seeing an award seat|查到有票/.test(html), `${url} has airline copy`);
      if (!/rewards|thankyou|capital/.test(s)) {
        assert.ok(!/If these are credit card points|如果这是信用卡积分/.test(html), `${url} has bank-points copy`);
      }
    }
  }
});

// The figure a page declares as its own baseline: the baseline heading if there is one,
// otherwise the "Our baseline value for ..." / "...基准估值为" sentence.
const statedBaseline = (html) => {
  const m = html.match(/<h2>Our [^<]*Baseline: ([\d.]+)¢/)
    || html.match(/<h2>本站[^<]*基准：([\d.]+) 美分/)
    || html.match(/Our baseline value for [^<]*<strong>([\d.]+)¢/)
    || html.match(/基准估值为 <strong>([\d.]+) 美分/);
  return m ? Number(m[1]) : null;
};

test('Stated baselines and directory tables match src/_data/valuations.js in both languages', () => {
  const cppOf = (id) => {
    const entry = valuations.find((v) => v.programId === id);
    assert.ok(entry, `valuations.js has no entry ${id}`);
    return entry.valueUsdCentsPerPoint;
  };
  const links = { ...Object.fromEntries(SLUGS.map((s) => [`values/${s}/`, PROGRAMS[s]])), 'calculators/united-miles-value-calculator/': 'united' };
  for (const prefix of ['/en/', '/']) {
    for (const s of SLUGS) {
      assert.strictEqual(statedBaseline(page(`${prefix}values/${s}/`).html), cppOf(PROGRAMS[s]), `${prefix}values/${s}/ baseline`);
    }
    const table = page(`${prefix}values/`).html.match(/<table class="responsive-table">[\s\S]*?<\/table>/)[0];
    for (const [target, id] of Object.entries(links)) {
      const row = table.split('<tr>').find((r) => r.includes(`href="${prefix}${target}"`));
      assert.ok(row, `${prefix}values/ has no row for ${id}`);
      const cell = row.match(/<td>([\d.]+)¢/);
      assert.ok(cell, `${prefix}values/ row for ${id} has no baseline cell`);
      assert.strictEqual(Number(cell[1]), cppOf(id), `${prefix}values/ table baseline for ${id}`);
    }
  }
});

test('Prefilled calculator links that carry a cash amount also state the currency', () => {
  for (const { url, html } of pages) {
    for (const [, href] of mainHtml(html).matchAll(/href="([^"]*\/calculators\/[^"]*\?[^"]*)"/g)) {
      if (/[?&;](?:cash|price)=/.test(href)) assert.ok(/currency=(?:USD|CNY)/.test(href), `${url} -> ${href}`);
    }
  }
});

test('Points vs Cash prefilled links compute exactly the numbers in the link', () => {
  const run = (prefix, query) => {
    const url = `${prefix}calculators/points-vs-cash/`;
    const dom = new JSDOM(page(url).html, { runScripts: 'dangerously', url: `http://localhost${url}${query}` });
    const get = (id) => dom.window.document.getElementById(id);
    const out = { forgone: get('forgoneValue').value, cpp: get('cppResult').textContent };
    dom.window.close();
    return out;
  };
  for (const prefix of ['/en/', '/']) {
    const linked = run(prefix, '?cash=3000&points=70000&taxes=120&currency=USD');
    assert.strictEqual(linked.forgone, '0');
    assert.ok(linked.cpp.startsWith('4.11'), `${prefix} computed ${linked.cpp}`);
    assert.strictEqual(run(prefix, '?cash=3000&points=70000&taxes=120&forgone=50&currency=USD').forgone, '50');
    assert.strictEqual(run(prefix, '?currency=USD').forgone, '20');
    assert.strictEqual(run(prefix, '?currency=CNY').forgone, '200');
  }
});

test('EN valuation pages contain at least two illustrative worked examples', () => {
  for (const s of SLUGS) {
    const { html, url } = page(`/en/values/${s}/`);
    const n = (html.match(/<h[234][^>]*>[^<]*Example[^<]*<\/h[234]>/g) || []).length;
    assert.ok(n >= 2, `${url} has ${n} worked example(s)`);
  }
});

test('Content depth minimums', () => {
  const short = [];
  const check = (url, min) => {
    const n = words(page(url).html);
    if (n < min) short.push(`${url} ${n} < ${min}`);
  };
  for (const s of SLUGS) check(`/en/values/${s}/`, 700);
  for (const h of ['/en/guides/', '/en/examples/', '/en/blog/']) check(h, 250);
  for (const { url } of pages) {
    if (/^\/en\/(guides|examples)\/.+/.test(url)) check(url, 400);
    if (/^\/en\/calculators\/.+/.test(url)) check(url, 500);
  }
  for (const h of ['/guides/', '/examples/']) {
    const n = mainText(page(h).html).replace(/\s/g, '').length;
    if (n < 400) short.push(`${h} ${n} chars < 400`);
  }
  assert.deepStrictEqual(short, []);
});

test('EN valuation pages link to at least two calculators', () => {
  for (const s of SLUGS) {
    const { html, url } = page(`/en/values/${s}/`);
    const links = new Set([...mainHtml(html).matchAll(/href="(\/en\/(?:calculators|transfer)\/[^"]+)"/g)].map((m) => m[1].split('?')[0]));
    assert.ok(links.size >= 2, `${url} links to ${links.size} calculator(s)`);
  }
});

test('Every page has exactly one <main> and one <h1>', () => {
  for (const { url, html } of pages) {
    assert.strictEqual((html.match(/<main[\s>]/g) || []).length, 1, `${url} <main> count`);
    assert.strictEqual((html.match(/<h1[\s>]/g) || []).length, 1, `${url} <h1> count`);
  }
});

test('Hubs are reachable from page bodies or the footer, and guides hub lists every guide', () => {
  for (const hub of ['guides', 'examples', 'compare', 'values', 'blog', 'calculators']) {
    for (const prefix of ['/en/', '/']) {
      const url = `${prefix}${hub}/`;
      page(url);
      const linked = pages.some((p) => p.url !== url
        && p.html.replace(/<nav[^>]*breadcrumb[\s\S]*?<\/nav>/g, '').includes(`href="${url}"`));
      assert.ok(linked, `${url} has no non-breadcrumb inbound link`);
    }
  }
  for (const prefix of ['/en/guides/', '/guides/']) {
    const hub = mainHtml(page(prefix).html);
    for (const { url } of pages) {
      if (url.startsWith(prefix) && url !== prefix) assert.ok(hub.includes(`href="${url}"`), `${prefix} does not list ${url}`);
    }
  }
});

test('Internal links resolve to built pages', () => {
  const redirects = fs.readFileSync(path.join(ROOT, '_redirects'), 'utf8');
  const broken = new Set();
  for (const { url, html } of pages) {
    for (const [, href] of html.matchAll(/href="(\/[^"#?]*)/g)) {
      if (href.startsWith('//')) continue;
      const file = path.join(ROOT, decodeURIComponent(href));
      const ok = byUrl.has(href) || (fs.existsSync(file) && fs.statSync(file).isFile());
      if (!ok && !redirects.split('\n').some((l) => l.split(/\s+/)[0] === href)) broken.add(`${url} -> ${href}`);
    }
  }
  assert.deepStrictEqual([...broken], []);
});

test('No obsolete ad wording or stray quotes in page bodies', () => {
  for (const { url, html } of pages) {
    assert.ok(!/DoubleClick|DART cookie|ad-free/i.test(html), `${url} has obsolete ad wording`);
    assert.ok(!/(?:<p>|\n)\s*(?:"|&quot;)\s*(?:<\/p>|\n)/.test(mainHtml(html)), `${url} has a stray quote`);
  }
});

test('Markdown tables render as tables', () => {
  for (const { url, html } of pages) {
    assert.ok(!/\|\s*:?-{3,}/.test(mainHtml(html)), `${url} has an unrendered Markdown table`);
  }
});

test('Tables inside the light scroll wrapper use a class that sets dark text', () => {
  for (const { url, html } of pages) {
    for (const [tag] of html.matchAll(/(?<=responsive-table-wrapper"[^>]*>\s*)<table[^>]*>/g)) {
      assert.ok(/class="[^"]*(?:responsive-table|waterfall-table)/.test(tag), `${url} has an unstyled wrapped table`);
    }
  }
});

test('All JSON-LD blocks parse', () => {
  for (const { url, html } of pages) {
    for (const [, json] of html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) {
      assert.doesNotThrow(() => JSON.parse(json), `${url} has invalid JSON-LD`);
    }
  }
});
