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

test('Points to dollars (EN): chart, program tables and calculator agree with valuations.js', () => {
  const url = '/en/calculators/points-to-dollars/';
  const { html } = page(url);
  const doc = new JSDOM(html).window.document;
  const num = (t) => Number(t.replace(/[^\d.]/g, ''));
  // Exactly how the page must print an amount: "$6", "$37.50", "$1,200".
  const usd = (points, cents) => {
    const cts = Math.round(points * cents);
    const whole = Math.floor(cts / 100).toString().replace(/\B(?=(\d{3})+$)/g, ',');
    return `$${whole}${cts % 100 ? `.${String(cts % 100).padStart(2, '0')}` : ''}`;
  };
  const tableAfter = (id) => {
    let el = doc.getElementById(id);
    while (el && !el.querySelector('table')) el = el.nextElementSibling;
    assert.ok(el, `no table after #${id}`);
    return {
      head: [...el.querySelectorAll('thead th')].map((c) => c.textContent.trim()),
      rows: [...el.querySelectorAll('tbody tr')].map((r) => [...r.children].map((c) => c.textContent.trim())),
    };
  };

  const chart = tableAfter('conversion-chart');
  assert.deepStrictEqual(chart.head.slice(1), ['@ 0.6¢', '@ 1.2¢', '@ 1.5¢', '@ 2.0¢']);
  assert.deepStrictEqual(chart.rows.map((r) => r[0]), ['1,000', '1,500', '2,000', '2,500', '5,000', '8,000', '10,000', '15,000',
    '20,000', '25,000', '30,000', '40,000', '50,000', '60,000', '80,000', '100,000']);
  for (const row of chart.rows) {
    assert.deepStrictEqual(row.slice(1), [0.6, 1.2, 1.5, 2].map((c) => usd(num(row[0]), c)), `${row[0]} miles`);
  }

  const byName = (name) => {
    const entry = valuations.find((v) => v.programName === name);
    assert.ok(entry, `no valuation called ${name}`);
    return entry;
  };
  const checkPrograms = (id, count) => {
    const { head, rows } = tableAfter(id);
    assert.deepStrictEqual(head.slice(2, 5).map(num), [1000, 10000, 50000]);
    assert.strictEqual(rows.length, count);
    assert.strictEqual(new Set(rows.map((r) => r[0])).size, count, `${id} has a duplicate row`);
    for (const row of rows) {
      const entry = byName(row[0]);
      assert.strictEqual(num(row[1]), entry.valueUsdCentsPerPoint, row[0]);
      assert.deepStrictEqual(row.slice(2, 5), [1000, 10000, 50000].map((n) => usd(n, entry.valueUsdCentsPerPoint)), row[0]);
    }
    return rows;
  };
  const airlines = checkPrograms('airline-mile-values', 10);
  checkPrograms('bank-hotel-point-values', 7);

  for (const row of airlines) {
    const { valueUsdCentsPerPoint: v, publishedRange: [lo, hi] } = byName(row[0]);
    assert.deepStrictEqual(row[5].split('–').map(num), [lo, hi], `${row[0]} range`);
    assert.ok(v >= lo && v <= hi, `${row[0]}: ${v} is outside ${lo}-${hi}`);
  }
  const cents = airlines.map((r) => num(r[1]));
  assert.ok(doc.querySelector('.direct-answer').textContent
    .includes(`10,000 airline miles are worth about ${usd(10000, Math.min(...cents))} to ${usd(10000, Math.max(...cents))} `));

  const { valueUsdCentsPerPoint: frontier } = valuations.find((v) => v.programId === 'frontier');
  const { valueUsdCentsPerPoint: atmos } = valuations.find((v) => v.programId === 'atmos');
  const text = mainText(html);
  assert.ok(text.includes(`15,000 Frontier miles is 15 × ${usd(1000, frontier)} = ${usd(15000, frontier)}.`));
  assert.ok(text.includes(`2,500 Atmos points, worth about ${usd(2500, atmos)} toward flights`));

  // Every airline in the table can be picked in the calculator and starts at the same value.
  const run = (query) => {
    const dom = new JSDOM(html, { runScripts: 'dangerously', url: `http://localhost${url}${query}` });
    const get = (id) => dom.window.document.getElementById(id);
    const out = { cpp: get('cppValue').value, total: get('dollarValue').textContent, selected: get('airlineProgram').value };
    dom.window.close();
    return out;
  };
  const options = [...doc.querySelectorAll('#airlineProgram option')].map((o) => o.value).filter((v) => v !== 'custom');
  const idOf = (option) => (option === 'asiamiles' ? 'asia_miles' : option);
  assert.deepStrictEqual(options.map(idOf), airlines.map((r) => byName(r[0]).programId), 'dropdown and table list the same airlines in the same order');
  for (const option of options) {
    const { valueUsdCentsPerPoint: v, valuationType } = valuations.find((e) => e.programId === idOf(option));
    const total = usd(Math.round(52000 * v / 100) * 100, 1);
    assert.deepStrictEqual(run(`?program=${option}&miles=52000`), { cpp: String(v), total, selected: option });

    // Same result when the reader picks it by hand, and the badge matches the kind of figure.
    const dom = new JSDOM(html, { runScripts: 'dangerously', url: `http://localhost${url}` });
    const get = (id) => dom.window.document.getElementById(id);
    get('totalPoints').value = '52000';
    get('airlineProgram').value = option;
    get('airlineProgram').dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(get('dollarValue').textContent, total, option);
    assert.ok(get('explain').textContent.includes(`Estimated travel value: ${total}.`), option);
    assert.strictEqual(get('metaValuationType').textContent, valuationType === 'published_estimate' ? 'Published Estimate' : 'Editorial Benchmark', option);
    dom.window.close();
  }
  assert.deepStrictEqual(run('?stateVersion=2&miles=2500&valuationSourceUnit=USD_CENTS_PER_MILE&valuationSourceValue=1.7&program=atmos'),
    { cpp: '1.7', total: '$42.50', selected: 'atmos' });
  assert.strictEqual(run('?miles=2500').total, '$37.50');
  assert.strictEqual(run('?miles=1000&cpp=1.4').total, '$14');
  assert.strictEqual(run('?miles=123456&cpp=1.35').total, '$1,667');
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
