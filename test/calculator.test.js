const test = require('node:test');
const assert = require('node:assert');
const { JSDOM } = require('jsdom');
const fs = require('fs');
const path = require('path');

test('Points vs Cash Advanced Calculator Tests (ZH)', async (t) => {
  const htmlPath = path.resolve(__dirname, '../_site/calculators/points-vs-cash/index.html');
  if (!fs.existsSync(htmlPath)) {
    assert.fail(`HTML file not found at ${htmlPath}. Run 'npm run build' first.`);
  }
  const html = fs.readFileSync(htmlPath, 'utf8');

  // Load into JSDOM
  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  const document = dom.window.document;
  const $ = (id) => document.getElementById(id);

  // Helper to trigger input event
  const input = (id, value) => {
    const el = $(id);
    if (!el) throw new Error(`Element ${id} not found`);
    el.value = value;
    el.dispatchEvent(new dom.window.Event('input'));
  };

  await t.test('1. Baseline correct scenario: 5000 / 40000 / 800 / 200 / 0% bonus', () => {
    input('cashPrice', '5000');
    input('pointsNeeded', '40000');
    input('awardTaxes', '800');
    input('forgoneValue', '200');
    input('transferBonus', '0');
    
    // Calculate expected CPP: (5000 - 800 - 200) / 40000 = 4000 / 40000 = 0.1
    assert.strictEqual($('cppResult').textContent, '¥0.1000 / 点');
  });

  await t.test('2. Include transfer bonus 20%', () => {
    input('transferBonus', '20');
    // Points used = 40000 / 1.2 = 33333.333
    // CPP = 4000 / 33333.333 = 0.1200
    assert.strictEqual($('cppResult').textContent, '¥0.1200 / 点');
  });

  await t.test('3. Points needed is 0 (State Clear)', () => {
    input('pointsNeeded', '0');
    assert.strictEqual($('cppResult').textContent, '-');
    assert.strictEqual($('verdictText').textContent, '—');
    assert.ok(!$('cppResult').classList.contains('win'), 'Should clear win class');
  });

  await t.test('4. Tax exceeds cash price', () => {
    input('pointsNeeded', '40000');
    input('awardTaxes', '6000');
    input('transferBonus', '0');
    assert.strictEqual($('verdictText').textContent, '不建议兑换');
    assert.strictEqual($('verdictCode').textContent, 'DIFF < 0');
  });
});

test('Points vs Cash Advanced Calculator Tests (EN)', async (t) => {
  const htmlPath = path.resolve(__dirname, '../_site/en/calculators/points-vs-cash/index.html');
  if (!fs.existsSync(htmlPath)) return;
  const html = fs.readFileSync(htmlPath, 'utf8');

  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  const document = dom.window.document;
  const $ = (id) => document.getElementById(id);
  const input = (id, value) => {
    const el = $(id);
    if (!el) throw new Error(`Element ${id} not found`);
    el.value = value;
    el.dispatchEvent(new dom.window.Event('input'));
  };

  await t.test('1. EN Baseline correct scenario', () => {
    input('cashPrice', '500');
    input('pointsNeeded', '40000');
    input('awardTaxes', '50');
    input('forgoneValue', '20');
    input('transferBonus', '0');
    
    // (500 - 50 - 20) = 430
    // (430 / 40000) * 100 = 1.075 cents
    assert.strictEqual($('cppResult').textContent, '1.07¢ / point');
  });

  await t.test('2. EN Include transfer bonus 20%', () => {
    input('transferBonus', '20');
    // Points = 40000 / 1.2 = 33333.333
    // CPP = 430 / 33333.333 * 100 = 1.29
    assert.strictEqual($('cppResult').textContent, '1.29¢ / point');
  });
  
  await t.test('3. EN Language correctness', () => {
    input('pointsNeeded', '40000');
    input('awardTaxes', '6000'); // extreme tax
    assert.strictEqual($('verdictText').textContent, 'Pay Cash');
  });
});

test('Bilingual Structure & Hreflang Validation', async (t) => {
  const siteDir = path.resolve(__dirname, '../_site');
  const htmlPath = path.resolve(__dirname, '../_site/en/calculators/points-vs-cash/index.html');
  if (!fs.existsSync(htmlPath)) return;
  const html = fs.readFileSync(htmlPath, 'utf8');
  const dom = new JSDOM(html);
  const doc = dom.window.document;

  await t.test('1. html lang attribute is correct', () => {
    assert.strictEqual(doc.documentElement.getAttribute('lang'), 'en');
  });

  await t.test('3. English pages have no Chinese template leakage', () => {
    const enIndex = fs.readFileSync(path.join(siteDir, 'index.html'), 'utf8');

    assert.strictEqual(enIndex.includes('首页'), false, 'Should not contain Chinese breadcrumbs');
    assert.strictEqual(enIndex.includes('undefined'), false, 'Should not contain undefined');
    assert.strictEqual(enIndex.includes('null'), false, 'Should not contain null');
    assert.strictEqual(enIndex.includes('\\n'), false, 'Should not contain literal \\n');
  });

  await t.test('4. Canonical URLs point to themselves', () => {
    // Root / is the English homepage; the Chinese homepage lives at /zh/
    const zhIndex = fs.readFileSync(path.join(siteDir, 'zh/index.html'), 'utf8');
    const enIndex = fs.readFileSync(path.join(siteDir, 'index.html'), 'utf8');
    assert.match(zhIndex, /<link rel="canonical" href="https:\/\/points-miles-calculator\.pages\.dev\/zh\/">/);
    assert.match(enIndex, /<link rel="canonical" href="https:\/\/points-miles-calculator\.pages\.dev\/">/);
  });

  await t.test('5. x-default points to English version', () => {
    const zhIndex = fs.readFileSync(path.join(siteDir, 'zh/index.html'), 'utf8');
    assert.match(zhIndex, /<link rel="alternate" hreflang="x-default" href="https:\/\/points-miles-calculator\.pages\.dev\/">/);
    assert.match(zhIndex, /<link rel="alternate" hreflang="en" href="https:\/\/points-miles-calculator\.pages\.dev\/">/);
  });

  await t.test('2. Hreflang links are present', () => {
    const zh = doc.querySelector('link[hreflang="zh-CN"]');
    const en = doc.querySelector('link[hreflang="en"]');
    const xDefault = doc.querySelector('link[hreflang="x-default"]');
    assert.ok(zh, 'Missing zh-CN hreflang');
    assert.ok(en, 'Missing en hreflang');
    assert.ok(xDefault, 'Missing x-default hreflang');
    assert.ok(zh.href.includes('/calculators/points-vs-cash/'));
    assert.ok(en.href.includes('/en/calculators/points-vs-cash/'));
  });
});

test('Currency Preference & URL Params Parsing', async (t) => {
  const htmlPath = path.resolve(__dirname, '../_site/calculators/points-vs-cash/index.html');
  if (!fs.existsSync(htmlPath)) return;
  const html = fs.readFileSync(htmlPath, 'utf8');

  await t.test('1. ?currency=USD changes currency to USD for ZH page', () => {
    const dom = new JSDOM(html, { 
      url: 'http://localhost/calculators/points-vs-cash/?currency=USD&cash=300',
      runScripts: 'dangerously' 
    });
    const doc = dom.window.document;
    assert.strictEqual(doc.getElementById('currency').value, 'USD');
    assert.strictEqual(doc.getElementById('cashPrice').value, '300');
  });

  await t.test('2. ?currency=INVALID defaults back to CNY for ZH page', () => {
    const dom = new JSDOM(html, { 
      url: 'http://localhost/calculators/points-vs-cash/?currency=EU',
      runScripts: 'dangerously' 
    });
    const doc = dom.window.document;
    assert.strictEqual(doc.getElementById('currency').value, 'CNY');
  });

  await t.test('3. Negative parameters are ignored and defaults kept', () => {
    const dom = new JSDOM(html, { 
      url: 'http://localhost/calculators/points-vs-cash/?cash=-500&points=-10',
      runScripts: 'dangerously' 
    });
    const doc = dom.window.document;
    assert.notStrictEqual(doc.getElementById('cashPrice').value, '-500');
    assert.notStrictEqual(doc.getElementById('pointsNeeded').value, '-10');
  });
});

test('USD/CNY currency toggling does not cause numerical drift', async (t) => {
  const htmlPath = path.resolve(__dirname, '../_site/calculators/points-vs-cash/index.html');
  if (!fs.existsSync(htmlPath)) return;
  const html = fs.readFileSync(htmlPath, 'utf8');

  // Load ZH page which defaults to CNY
  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  const document = dom.window.document;
  const $ = (id) => document.getElementById(id);
  const input = (id, value) => {
    const el = $(id);
    el.value = value;
    el.dispatchEvent(new dom.window.Event('input'));
  };

  await t.test('1. Initial CNY values set to 3500 cash, 0.105 valuation', () => {
    // Manually trigger the currency dropdown change to USD to test switching
    $('currency').value = 'USD';
    $('currency').dispatchEvent(new dom.window.Event('change'));
    
    input('cashPrice', '500');
    assert.strictEqual($('personalValuation').value, '1.50');
  });

  await t.test('2. Switch to CNY, values should convert with fx 7.0', () => {
    // Manually trigger the currency dropdown change
    $('currency').value = 'CNY';
    $('currency').dispatchEvent(new dom.window.Event('change'));
    
    // Cash should be 500 * 7.0 = 3500
    assert.strictEqual($('cashPrice').value, '3500');
    // Valuation should be (1.5 * 7) / 100 = 0.1050
    assert.strictEqual($('personalValuation').value, '0.1050');
  });

  await t.test('3. Switch back to USD, values should restore', () => {
    $('currency').value = 'USD';
    $('currency').dispatchEvent(new dom.window.Event('change'));
    
    // Cash should be 3500 / 7.0 = 500
    assert.strictEqual($('cashPrice').value, '500');
    // Valuation should be (0.105 / 7) * 100 = 1.50
    assert.strictEqual($('personalValuation').value, '1.50');
  });
});

test('USD/CNY currency toggling drift gatekeeper (non-divisible by 7)', async (t) => {
  const htmlPath = path.resolve(__dirname, '../_site/calculators/points-vs-cash/index.html');
  if (!fs.existsSync(htmlPath)) return;
  const html = fs.readFileSync(htmlPath, 'utf8');

  // Load ZH page which defaults to CNY
  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  const document = dom.window.document;
  const $ = (id) => document.getElementById(id);
  const input = (id, value) => {
    const el = $(id);
    el.value = value;
    el.dispatchEvent(new dom.window.Event('input'));
  };

  await t.test('1. Initial CNY values set to 5000 / 800 / 200', () => {
    input('cashPrice', '5000');
    input('awardTaxes', '800');
    input('forgoneValue', '200');
    assert.strictEqual($('cashPrice').value, '5000');
    assert.strictEqual($('awardTaxes').value, '800');
    assert.strictEqual($('forgoneValue').value, '200');
  });

  await t.test('2. Multiple currency swaps do not accumulate rounding drift', () => {
    for (let i = 0; i < 10; i++) {
      // CNY -> USD
      $('currency').value = 'USD';
      $('currency').dispatchEvent(new dom.window.Event('change'));
      
      // USD -> CNY
      $('currency').value = 'CNY';
      $('currency').dispatchEvent(new dom.window.Event('change'));
    }
    
    // Values should remain EXACTLY the same as original input, despite 5000 / 7 = 714.28...
    assert.strictEqual($('cashPrice').value, '5000');
    assert.strictEqual($('awardTaxes').value, '800');
    assert.strictEqual($('forgoneValue').value, '200');
  });
});

test('Points to Miles Converter Core Logic & UI Tests', async (t) => {
  const htmlPath = path.resolve(__dirname, '../_site/en/calculators/points-to-miles-converter/index.html');
  if (!fs.existsSync(htmlPath)) return;
  const html = fs.readFileSync(htmlPath, 'utf8');

  // Load EN page
  const dom = new JSDOM(html, { runScripts: 'dangerously' });
  const document = dom.window.document;
  const $ = (id) => document.getElementById(id);
  const input = (id, value) => {
    const el = $(id);
    el.value = value;
    el.dispatchEvent(new dom.window.Event('input'));
  };

  await t.test('1. Points to Miles 1:1 + 20%', () => {
    input('bankPoints', '50000');
    input('baseRatio', '1');
    input('bonusPercent', '20');
    input('increment', '1000');
    
    assert.strictEqual($('transferablePoints').textContent, '50,000');
    assert.strictEqual($('baseMiles').textContent, '50,000');
    assert.strictEqual($('bonusMiles').textContent, '10,000');
    assert.strictEqual($('totalMiles').textContent, '60,000 Miles');
  });

  await t.test('2. 非 1:1 (Non 1:1 ratio)', () => {
    input('bankPoints', '50000');
    input('baseRatio', '0.5');
    input('bonusPercent', '20');
    input('increment', '1000');
    
    assert.strictEqual($('transferablePoints').textContent, '50,000');
    assert.strictEqual($('baseMiles').textContent, '25,000');
    assert.strictEqual($('bonusMiles').textContent, '5,000');
    assert.strictEqual($('totalMiles').textContent, '30,000 Miles');
  });

  await t.test('3. 步长余数 (Increment remainder)', () => {
    input('bankPoints', '50500');
    input('baseRatio', '1');
    input('bonusPercent', '0');
    input('increment', '1000');
    
    assert.strictEqual($('transferablePoints').textContent, '50,000');
    assert.strictEqual($('remainingPoints').textContent, '500');
    assert.strictEqual($('totalMiles').textContent, '50,000 Miles');
  });

  await t.test('4. 步长大于余额 (Increment larger than balance)', () => {
    input('bankPoints', '500');
    input('baseRatio', '1');
    input('bonusPercent', '0');
    input('increment', '1000');
    
    assert.strictEqual($('totalMiles').textContent, '-');
    assert.match($('explain').textContent, /You need at least 1000 points to make a transfer/);
  });

  await t.test('5. 空值、0、负数和非法参数 (Invalid inputs)', () => {
    input('bankPoints', '0');
    assert.strictEqual($('totalMiles').textContent, '-');
    
    input('bankPoints', '-5000');
    assert.strictEqual($('totalMiles').textContent, '-');
    assert.match($('explain').textContent, /Inputs cannot be negative/);
  });
});

test('Hotel Points vs Cash Engine Unit Tests', async (t) => {
  const CalculatorCore = require('../src/assets/calculator-core.js');

  await t.test('1. Simple Mode: $1500 cash, 100k points, $50 award fees -> 1.45 CPP', () => {
    const res = CalculatorCore.calculateHotelPointsVsCash({
      inputMode: 'checkout-total',
      currency: 'USD',
      totalCashPrice: 1500,
      totalPointsRequired: 100000,
      awardCashFees: 50,
      personalValuation: 1.0,
      nights: 3
    });

    assert.strictEqual(res.grossCashCost, 1500);
    assert.strictEqual(res.awardCashCost, 50);
    assert.strictEqual(res.avoidedCashSpend, 1450);
    assert.strictEqual(res.actualPointsUsed, 100000);
    assert.strictEqual(res.cpp, 1.45);
    assert.strictEqual(res.recommendation, 'points');
    assert.strictEqual(res.personalValuationDifference, 45);
  });

  await t.test('2. Award fees exceed cash price: $300 cash, $350 award fees -> Warning & Cash recommendation', () => {
    const res = CalculatorCore.calculateHotelPointsVsCash({
      inputMode: 'checkout-total',
      currency: 'USD',
      totalCashPrice: 300,
      totalPointsRequired: 50000,
      awardCashFees: 350,
      personalValuation: 1.0,
      nights: 1
    });

    assert.ok(res.calculationWarnings.includes('award_cash_exceeds_cash_price'));
    assert.strictEqual(res.recommendation, 'cash');
  });

  await t.test('3. Advanced Mode: 5 nights, 20k pts/night, 5th night free -> 80k pts used', () => {
    const res = CalculatorCore.calculateHotelPointsVsCash({
      inputMode: 'nightly-breakdown',
      currency: 'USD',
      nightlyCashPrice: 200,
      pointsPerNight: 20000,
      nights: 5,
      freeNightRule: '5th',
      cashTaxes: 0,
      cashResortFees: 0,
      awardTaxes: 0,
      awardResortFees: 0,
      personalValuation: 1.0
    });

    assert.strictEqual(res.freeNights, 1);
    assert.strictEqual(res.pointsBeforeFreeNight, 100000);
    assert.strictEqual(res.actualPointsUsed, 80000);
    assert.strictEqual(res.grossCashCost, 1000);
    assert.strictEqual(res.cpp, 1.25);
  });

  await t.test('4. Simple mode preserves 80k pts without double-discounting 5th night', () => {
    const res = CalculatorCore.calculateHotelPointsVsCash({
      inputMode: 'checkout-total',
      currency: 'USD',
      totalCashPrice: 1000,
      totalPointsRequired: 80000,
      awardCashFees: 0,
      nights: 5,
      personalValuation: 1.0
    });

    assert.strictEqual(res.freeNights, 0); // Checkout points already factored discounts
    assert.strictEqual(res.actualPointsUsed, 80000);
    assert.strictEqual(res.cpp, 1.25);
  });

  await t.test('5. Missing personal valuation -> displays CPP with no verdict bias', () => {
    const res = CalculatorCore.calculateHotelPointsVsCash({
      inputMode: 'checkout-total',
      currency: 'USD',
      totalCashPrice: 1000,
      totalPointsRequired: 80000,
      awardCashFees: 0,
      nights: 5,
      personalValuation: null
    });

    assert.strictEqual(res.cpp, 1.25);
    assert.strictEqual(res.personalValuation, null);
    assert.strictEqual(res.recommendation, 'insufficient');
  });

  await t.test('6. 5 nights @ 20k pts: 5th night free (80k pts) vs standard without condition (100k pts)', () => {
    const withFreeNight = CalculatorCore.calculateHotelPointsVsCash({
      inputMode: 'nightly-breakdown',
      currency: 'USD',
      nightlyCashPrice: 300,
      pointsPerNight: 20000,
      nights: 5,
      freeNightRule: '5th'
    });
    const withoutFreeNight = CalculatorCore.calculateHotelPointsVsCash({
      inputMode: 'nightly-breakdown',
      currency: 'USD',
      nightlyCashPrice: 300,
      pointsPerNight: 20000,
      nights: 5,
      freeNightRule: 'none'
    });

    assert.strictEqual(withFreeNight.actualPointsUsed, 80000);
    assert.strictEqual(withFreeNight.freeNights, 1);
    assert.strictEqual(withoutFreeNight.actualPointsUsed, 100000);
    assert.strictEqual(withoutFreeNight.freeNights, 0);
  });

  await t.test('7. Resort Fee impact: Resort Fee > 0 reduces CPP and increases award cash cost', () => {
    const noFee = CalculatorCore.calculateHotelPointsVsCash({
      inputMode: 'checkout-total',
      currency: 'USD',
      totalCashPrice: 1500,
      totalPointsRequired: 100000,
      awardCashFees: 0
    });
    const withFee = CalculatorCore.calculateHotelPointsVsCash({
      inputMode: 'checkout-total',
      currency: 'USD',
      totalCashPrice: 1500,
      totalPointsRequired: 100000,
      awardCashFees: 250 // $50/night for 5 nights
    });

    assert.strictEqual(noFee.cpp, 1.50);
    assert.strictEqual(noFee.awardCashCost, 0);
    assert.strictEqual(withFee.cpp, 1.25);
    assert.strictEqual(withFee.awardCashCost, 250);
    assert.ok(withFee.cpp < noFee.cpp);
    assert.ok(withFee.awardCashCost > noFee.awardCashCost);
  });

  await t.test('8. Currency units: USD produces cents-per-point (cpp), CNY produces yuan-per-point (localPerPoint)', () => {
    const usdRes = CalculatorCore.calculateHotelPointsVsCash({
      inputMode: 'checkout-total',
      currency: 'USD',
      totalCashPrice: 1000,
      totalPointsRequired: 50000,
      awardCashFees: 0
    });
    const cnyRes = CalculatorCore.calculateHotelPointsVsCash({
      inputMode: 'checkout-total',
      currency: 'CNY',
      totalCashPrice: 7000,
      totalPointsRequired: 50000,
      awardCashFees: 0
    });

    // In USD, avoidedCashSpend is $1000, cpp is (1000/50000)*100 = 2.0 ¢/pt
    assert.strictEqual(usdRes.cpp, 2.0);
    assert.strictEqual(usdRes.currency, 'USD');

    // In CNY, avoidedCashSpend is ¥7000, localPerPoint is 7000/50000 = 0.14 ¥/点
    assert.strictEqual(cnyRes.localPerPoint, 0.14);
    assert.strictEqual(cnyRes.currency, 'CNY');
  });
});

test('Phase 9.10: SEO, Hotel Table Enum & Step Numbering Verification', async (t) => {
  const hotelPrograms = require('../src/_data/hotelPrograms.js');
  const zhHotelHtml = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/hotel-points-vs-cash/index.html'), 'utf8');
  const enHotelHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/hotel-points-vs-cash/index.html'), 'utf8');
  const enCppHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/cents-per-point/index.html'), 'utf8');
  const zhCalcIndexHtml = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/index.html'), 'utf8');
  const enCalcIndexHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/index.html'), 'utf8');

  await t.test('1. Total hotel chains in table is exactly 8 (custom excluded from 8-chain comparison table)', () => {
    const zhDom = new JSDOM(zhHotelHtml);
    const enDom = new JSDOM(enHotelHtml);
    const zhRows = zhDom.window.document.querySelectorAll('.hotel-comparison-table tbody tr');
    const enRows = enDom.window.document.querySelectorAll('.hotel-comparison-table tbody tr');
    assert.strictEqual(zhRows.length, 8, 'ZH hotel table should have exactly 8 rows');
    assert.strictEqual(enRows.length, 8, 'EN hotel table should have exactly 8 rows');
  });

  await t.test('2. Resort fee status enum consistency and no false waived badges', () => {
    const zhDom = new JSDOM(zhHotelHtml);
    const enDom = new JSDOM(enHotelHtml);
    
    // Marriott must NOT be waived
    assert.ok(zhHotelHtml.includes('不免除'), 'ZH hotel table must contain 不免除');
    assert.ok(enHotelHtml.includes('Mandatory Cash'), 'EN hotel table must contain Mandatory Cash');
    
    const zhMarriottRow = Array.from(zhDom.window.document.querySelectorAll('.hotel-comparison-table tbody tr'))
      .find(r => r.textContent.includes('万豪'));
    assert.ok(zhMarriottRow, 'Marriott row must exist');
    assert.ok(!zhMarriottRow.querySelector('.policy-badge').textContent.includes('全积分免除'), 'Marriott must NOT have 全积分免除 badge');
    assert.ok(zhMarriottRow.querySelector('.policy-badge').textContent.includes('不免除'), 'Marriott must have 不免除 badge');

    const enMarriottRow = Array.from(enDom.window.document.querySelectorAll('.hotel-comparison-table tbody tr'))
      .find(r => r.textContent.includes('Marriott'));
    assert.ok(enMarriottRow, 'EN Marriott row must exist');
    assert.ok(!enMarriottRow.querySelector('.policy-badge').textContent.includes('Fully Waived'), 'EN Marriott must NOT have Fully Waived badge');
    assert.ok(enMarriottRow.querySelector('.policy-badge').textContent.includes('Mandatory Cash'), 'EN Marriott must have Mandatory Cash badge');

    // IHG and Best Western must be propertyDependent (视酒店而定 / Property Dependent), NOT waived
    const zhIhgRow = Array.from(zhDom.window.document.querySelectorAll('.hotel-comparison-table tbody tr'))
      .find(r => r.textContent.includes('洲际'));
    assert.ok(zhIhgRow.querySelector('.policy-badge').textContent.includes('视酒店而定'), 'IHG must be 视酒店而定');
    assert.ok(!zhIhgRow.querySelector('.policy-badge').textContent.includes('全积分免除'), 'IHG must NOT be 全积分免除');

    const zhBwRow = Array.from(zhDom.window.document.querySelectorAll('.hotel-comparison-table tbody tr'))
      .find(r => r.textContent.includes('最佳西方'));
    assert.ok(zhBwRow.querySelector('.policy-badge').textContent.includes('视酒店而定'), 'Best Western must be 视酒店而定');
    assert.ok(!zhBwRow.querySelector('.policy-badge').textContent.includes('全积分免除'), 'Best Western must NOT be 全积分免除');
  });

  await t.test('3. Step numbering continuity in all scenarios (no skipping numbers)', () => {
    const coreJs = fs.readFileSync(path.resolve(__dirname, '../src/assets/calculator-core.js'), 'utf8');
    const htmlWithCore = enHotelHtml.replace(/<script src="\/assets\/calculator-core\.js"[^>]*><\/script>/, () => `<script>${coreJs}</script>`);
    const dom = new JSDOM(htmlWithCore, { runScripts: 'dangerously', url: 'http://localhost/en/calculators/hotel-points-vs-cash/' });
    const doc = dom.window.document;

    const checkContinuousSteps = (scenarioName) => {
      const visibleSteps = Array.from(doc.querySelectorAll('.hotel-breakdown-step'))
        .filter(el => el.style.display !== 'none' && el.textContent.trim().length > 0)
        .map(el => {
          const m = el.textContent.match(/^(\d+)\./);
          return m ? parseInt(m[1], 10) : null;
        });

      assert.ok(visibleSteps.length >= 3, `${scenarioName}: Must have at least 3 visible steps`);
      for (let i = 0; i < visibleSteps.length; i++) {
        assert.strictEqual(visibleSteps[i], i + 1, `${scenarioName}: Step at index ${i} must be ${i+1}, got ${visibleSteps[i]}`);
      }
    };

    // Scenario 1: Forgone = 0 (Hilton example)
    doc.getElementById('exampleHilton').click();
    checkContinuousSteps('Hilton (Forgone=0)');

    // Scenario 2: Award fee > 0 (Marriott example)
    doc.getElementById('exampleMarriott').click();
    checkContinuousSteps('Marriott (All steps have value)');

    // Scenario 3: Award fee = 0 (Hyatt example)
    doc.getElementById('exampleHyatt').click();
    checkContinuousSteps('Hyatt (Award fee=0)');

    // Scenario 4: Both forgone = 0 and award fee = 0
    doc.getElementById('totalCashPrice').value = '1000';
    doc.getElementById('totalPointsRequired').value = '50000';
    doc.getElementById('hotelPointsEarnedValue').value = '0';
    doc.getElementById('creditCardRewardsValue').value = '0';
    doc.getElementById('awardCashFees').value = '0';
    doc.getElementById('totalCashPrice').dispatchEvent(new dom.window.Event('input'));
    checkContinuousSteps('Both forgone=0 and award fee=0');
  });

  await t.test('4. Build output contains 0 links to /点 or /%E7%82%B9', () => {
    const cp = require('child_process');
    const htmlFiles = cp.execSync('find _site -name "*.html"').toString().trim().split('\n');
    let badLinks = [];
    htmlFiles.forEach(f => {
      const html = fs.readFileSync(f, 'utf8');
      const matches = [...html.matchAll(/href=["']([^"']*点[^"']*)["']/g)].map(m => m[1]);
      const hexMatches = [...html.matchAll(/href=["']([^"']*%E7%82%B9[^"']*)["']/gi)].map(m => m[1]);
      if (matches.length > 0 || hexMatches.length > 0) {
        badLinks.push({ file: f, matches: [...matches, ...hexMatches] });
      }
    });
    assert.strictEqual(badLinks.length, 0, `Found illegal 点 hrefs in: ${JSON.stringify(badLinks)}`);
  });

  await t.test('5. English CPP page contains direct answer, formula, 2 worked examples, distinction, and mislead section', () => {
    assert.ok(enCppHtml.includes('What is cents per point and how do I calculate it?'), 'Direct answer question missing');
    assert.ok(enCppHtml.includes('Flight Redemption Example'), 'Flight example missing');
    assert.ok(enCppHtml.includes('Hotel Stay Example'), 'Hotel example missing');
    assert.ok(enCppHtml.includes('Actual Redemption CPP vs. Estimated Point Valuation'), 'Distinction section missing');
    assert.ok(enCppHtml.includes('When CPP Alone Can Mislead'), 'Misleading pitfalls section missing');
    assert.ok(enCppHtml.includes('(Cash Price − Award Taxes and Fees) ÷ Points Required × 100'), 'Formula missing');
  });

  await t.test('6. Directory and high-potential page titles have no duplicate brands', () => {
    const zhIndexDom = new JSDOM(zhCalcIndexHtml);
    const enIndexDom = new JSDOM(enCalcIndexHtml);
    
    const zhTitle = zhIndexDom.window.document.title;
    const enTitle = enIndexDom.window.document.title;
    
    assert.strictEqual(zhTitle, '积分与里程计算器大全 | 里程账');
    assert.strictEqual(enTitle, 'All Calculators | Points & Miles Calculator');
    
    // Check brand count
    const zhBrandOccurrences = (zhTitle.match(/里程账/g) || []).length;
    const enBrandOccurrences = (enTitle.match(/Points & Miles Calculator/g) || []).length;
    assert.strictEqual(zhBrandOccurrences, 1, 'ZH title must contain brand exactly once');
    assert.strictEqual(enBrandOccurrences, 1, 'EN title must contain brand exactly once');
  });
});

test('Phase 9.11: High-potential page CTR, United Miles Value Calculator, and Amex MR Interactive Tooling', async (t) => {
  const p2dHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/points-to-dollars/index.html'), 'utf8');
  const chaseHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/values/chase-ultimate-rewards/index.html'), 'utf8');
  const amexHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/values/amex-membership-rewards/index.html'), 'utf8');
  const enUnitedHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/united-miles-value-calculator/index.html'), 'utf8');
  const zhUnitedHtml = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/united-miles-value-calculator/index.html'), 'utf8');

  await t.test('1. Miles to Dollars Calculator: SEO title, meta description, direct answer, and United link', () => {
    const dom = new JSDOM(p2dHtml);
    const doc = dom.window.document;
    const title = doc.querySelector('title').textContent.trim();
    const desc = doc.querySelector('meta[name="description"]').getAttribute('content').trim();
    const h1 = doc.querySelector('h1').textContent.trim();
    const directAnswer = doc.querySelector('.direct-answer').textContent.trim();

    assert.strictEqual(title, 'Points & Miles to Dollars – Points Value Calculator');
    assert.ok(title.length <= 60, `Title too long: ${title.length}`);
    assert.strictEqual(h1, 'Points Value Calculator');
    assert.strictEqual(desc, 'Free points value calculator: how much are your points or miles worth? Enter a balance (e.g. 50,000 miles) to see low, typical and high dollar values.');
    assert.ok(doc.querySelector('h2').textContent.includes('Points Value Calculator') || Array.from(doc.querySelectorAll('h2')).some(h => h.textContent === 'How the Points Value Calculator Works'), 'Missing points value H2');
    assert.ok(desc.length >= 140 && desc.length <= 165, `Meta description length ${desc.length} out of bounds`);
    assert.ok(directAnswer.includes('Enter any mileage balance to instantly estimate its travel value—no signup required.'));
    assert.ok(!p2dHtml.includes('cash equivalent'), 'Should not contain misleading cash equivalent');

    // Contextual link to United calculator
    const unitedLink = Array.from(doc.querySelectorAll('a')).find(a => a.getAttribute('href') === '/en/calculators/united-miles-value-calculator/');
    assert.ok(unitedLink, 'Link to United calculator missing');
  });

  await t.test('2. Chase UR Page: SEO title, meta description, direct answer, and 4-row comparison table', () => {
    const dom = new JSDOM(chaseHtml);
    const doc = dom.window.document;
    const title = doc.querySelector('title').textContent.trim();
    const desc = doc.querySelector('meta[name="description"]').getAttribute('content').trim();
    const directAnswer = doc.querySelector('.direct-answer').textContent.trim();

    assert.strictEqual(title, 'Chase Points Value: How Much Are UR Points Worth?');
    assert.ok(title.length <= 60, `Title too long: ${title.length}`);
    assert.strictEqual(desc, 'Estimate Chase Ultimate Rewards points value by redemption method, including cash back, Chase Travel, Points Boost and transfer partners.');
    
    const wordCount = directAnswer.split(/\s+/).length;
    assert.ok(wordCount >= 45 && wordCount <= 75, `Direct answer word count is ${wordCount} (expected 45-70)`);

    const tableRows = doc.querySelectorAll('table tbody tr');
    assert.strictEqual(tableRows.length, 4, 'Expected exactly 4 comparison table rows');
    const tableText = doc.querySelector('table').textContent;
    assert.ok(tableText.includes('Cash Back'));
    assert.ok(tableText.includes('Chase Travel'));
    assert.ok(tableText.includes('Points Boost'));
    assert.ok(tableText.includes('Transfer Partners'));
    assert.ok(!chaseHtml.includes('fixed 1.5¢'), 'Must not claim fixed 1.5¢');
  });

  await t.test('3. Amex MR Page: SEO title, meta description, and interactive balance calculator', () => {
    const dom = new JSDOM(amexHtml, { runScripts: 'dangerously' });
    const doc = dom.window.document;
    const title = doc.querySelector('title').textContent.trim();
    const desc = doc.querySelector('meta[name="description"]').getAttribute('content').trim();

    assert.strictEqual(title, 'Amex Points Value Calculator & MR Guide');
    assert.ok(title.length <= 60, `Title too long: ${title.length}`);
    assert.strictEqual(desc, 'Estimate the value of Amex Membership Rewards points across cash, travel and transfer-partner scenarios, with examples for common point balances.');

    const balanceInput = doc.getElementById('amexBalance');
    const scenarioSelect = doc.getElementById('amexScenario');
    const resultVal = doc.getElementById('amexResultValue');
    assert.ok(balanceInput && scenarioSelect && resultVal, 'Amex calculator elements missing');

    // Test 50,000 MR @ 1.5¢ = $750
    balanceInput.value = '50000';
    scenarioSelect.value = '1.5';
    scenarioSelect.dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(resultVal.textContent.trim(), '$750');

    // Test 100,000 MR @ custom 1.2¢ = $1,200
    balanceInput.value = '100000';
    scenarioSelect.value = 'custom';
    scenarioSelect.dispatchEvent(new dom.window.Event('change'));
    const amexCppInput = doc.getElementById('amexCpp');
    amexCppInput.value = '1.2';
    amexCppInput.dispatchEvent(new dom.window.Event('input'));
    assert.strictEqual(resultVal.textContent.trim(), '$1,200');

    // Test invalid/negative balance resets cleanly
    balanceInput.value = '-5000';
    balanceInput.dispatchEvent(new dom.window.Event('input'));
    assert.strictEqual(resultVal.textContent.trim(), '-');
  });

  await t.test('4. United Miles Value Calculator EN: Functional calculation, quick balances, share params, and outbound links', () => {
    const dom = new JSDOM(enUnitedHtml, { runScripts: 'dangerously', url: 'http://localhost/en/calculators/united-miles-value-calculator/?miles=60000&cpp=1.2' });
    const doc = dom.window.document;
    const title = doc.querySelector('title').textContent.trim();
    assert.strictEqual(title, 'United Miles Value Calculator – MileagePlus Worth');
    assert.ok(title.length <= 60, `Title too long: ${title.length}`);

    const milesInput = doc.getElementById('unitedMiles');
    const scenarioSelect = doc.getElementById('presetValuation');
    const dollarVal = doc.getElementById('dollarValue');
    assert.ok(milesInput && scenarioSelect && dollarVal, 'United calculator elements missing');

    // Check pre-filled share params: 60,000 @ 1.2 = $720
    assert.strictEqual(milesInput.value, '60000');
    assert.strictEqual(scenarioSelect.value, '1.2');
    assert.strictEqual(dollarVal.textContent.trim(), '$720');

    // Test 50,000 @ 1.5 = $750
    milesInput.value = '50000';
    scenarioSelect.value = '1.5';
    scenarioSelect.dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(dollarVal.textContent.trim(), '$750');

    // Test negative handling
    milesInput.value = '-10000';
    milesInput.dispatchEvent(new dom.window.Event('input'));
    assert.strictEqual(dollarVal.textContent.trim(), '-');

    // Check outbound links
    const outboundHrefs = Array.from(doc.querySelectorAll('a')).map(a => a.getAttribute('href'));
    assert.ok(outboundHrefs.includes('/en/calculators/points-vs-cash/'), 'Points vs cash link missing');
    assert.ok(outboundHrefs.includes('/en/calculators/points-to-dollars/'), 'Points to dollars link missing');
    assert.ok(outboundHrefs.includes('/en/calculators/cents-per-point/'), 'CPP calculator link missing');
    assert.ok(outboundHrefs.includes('/en/guides/airline-miles-value/'), 'Airline miles guide link missing');
    assert.ok(outboundHrefs.some(h => h && h.includes('united.com')), 'Official United link missing');
  });

  await t.test('5. United Miles Value Calculator ZH: USD/CNY toggle, calculation, and outbound links', () => {
    const dom = new JSDOM(zhUnitedHtml, { runScripts: 'dangerously', url: 'http://localhost/calculators/united-miles-value-calculator/' });
    const doc = dom.window.document;
    const title = doc.querySelector('title').textContent.trim();
    assert.ok(title.includes('美联航里程价值计算器'));

    const milesInput = doc.getElementById('unitedMiles');
    const scenarioSelect = doc.getElementById('presetValuation');
    const dollarVal = doc.getElementById('dollarValue');
    const currSelect = doc.getElementById('currency');

    // 50,000 @ 1.5¢ USD = $750, CNY @ 7.0 FX = ¥5,250
    milesInput.value = '50000';
    scenarioSelect.value = '1.5';
    scenarioSelect.dispatchEvent(new dom.window.Event('change'));
    
    // In USD mode (default)
    assert.strictEqual(dollarVal.textContent.trim(), '$750');

    // Switch to CNY mode
    currSelect.value = 'CNY';
    currSelect.dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(dollarVal.textContent.trim(), '¥5,250');

    // Switch back to USD mode
    currSelect.value = 'USD';
    currSelect.dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(dollarVal.textContent.trim(), '$750');

    // Check outbound links
    const outboundHrefs = Array.from(doc.querySelectorAll('a')).map(a => a.getAttribute('href'));
    assert.ok(outboundHrefs.includes('/calculators/points-vs-cash/'), 'ZH Points vs cash link missing');
    assert.ok(outboundHrefs.includes('/calculators/points-to-dollars/'), 'ZH Points to dollars link missing');
    assert.ok(outboundHrefs.includes('/calculators/cents-per-point/'), 'ZH CPP calculator link missing');
    assert.ok(outboundHrefs.includes('/guides/airline-miles-value/'), 'ZH Airline miles guide link missing');
  });

  await t.test('6. Inbound contextual link counts for United Calculator (>= 5 EN, >= 5 ZH)', () => {
    const cp = require('child_process');
    const htmlFiles = cp.execSync('find _site -name "*.html"').toString().trim().split('\n');

    let enCount = 0;
    let zhCount = 0;

    htmlFiles.forEach(f => {
      const html = fs.readFileSync(f, 'utf8');
      const dom = new JSDOM(html);
      const doc = dom.window.document;
      const main = doc.querySelector('main') || doc.body;

      // Exclude nav, footer
      main.querySelectorAll('nav, footer, .nav, .footer, header').forEach(el => el.remove());

      const links = Array.from(main.querySelectorAll('a[href]')).map(a => a.getAttribute('href'));
      if (links.includes('/en/calculators/united-miles-value-calculator/')) {
        enCount++;
      }
      if (links.includes('/calculators/united-miles-value-calculator/')) {
        zhCount++;
      }
    });

    assert.ok(enCount >= 5, `Expected >= 5 EN inbound links, found ${enCount}`);
    assert.ok(zhCount >= 5, `Expected >= 5 ZH inbound links, found ${zhCount}`);
  });
});

test('Phase 9.11.1: United Factual Tightening and Chase Scope Expansion', async (t) => {
  const enUnitedHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/united-miles-value-calculator/index.html'), 'utf8');
  const zhUnitedHtml = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/united-miles-value-calculator/index.html'), 'utf8');
  const enChaseHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/values/chase-ultimate-rewards/index.html'), 'utf8');
  const zhChaseHtml = fs.readFileSync(path.resolve(__dirname, '../_site/values/chase-ultimate-rewards/index.html'), 'utf8');

  await t.test('1. United EN: Factual tightening and second example unification', () => {
    assert.ok(enUnitedHtml.includes('illustrative scenarios'), 'Must contain illustrative scenarios');
    assert.ok(enUnitedHtml.includes('not official United valuations'), 'Must contain not official United valuations');
    assert.ok(!enUnitedHtml.includes('1.6¢'), 'Must NOT contain 1.6¢');
    assert.ok(!enUnitedHtml.includes('$1,280'), 'Must NOT contain $1,280');
    assert.ok(enUnitedHtml.includes('80,000') && enUnitedHtml.includes('1.5¢') && enUnitedHtml.includes('$1,200'), 'Must contain 80k @ 1.5¢ = $1,200');
    assert.ok(enUnitedHtml.includes('The 1.5¢ figure is an illustrative user-selected assumption, not an official United redemption rate.'), 'Must contain explicit assumption disclaimer');
    assert.ok(!enUnitedHtml.includes('2x to 3x'), 'Must NOT contain 2x to 3x');
    assert.ok(!enUnitedHtml.includes('$150–$300'), 'Must NOT contain $150–$300');
    assert.ok(!enUnitedHtml.includes('1–2 weeks'), 'Must NOT contain 1–2 weeks');
    assert.ok(!enUnitedHtml.includes('$2,500+'), 'Must NOT contain $2,500+');
    assert.ok(!enUnitedHtml.includes('Saver awards offer the highest'), 'Must NOT contain Saver awards offer the highest');
    assert.ok(!enUnitedHtml.includes('travelers commonly model United miles between 1.0¢ and 1.5¢ each'), 'Must NOT contain old commonly model phrase');
  });

  await t.test('2. United ZH: Factual tightening and second example unification', () => {
    assert.ok(zhUnitedHtml.includes('估值示例'), 'Must contain 估值示例');
    assert.ok(zhUnitedHtml.includes('并非美联航官方'), 'Must contain 并非美联航官方');
    assert.ok(!zhUnitedHtml.includes('1.6¢') && !zhUnitedHtml.includes('1.6 美分'), 'Must NOT contain 1.6');
    assert.ok(!zhUnitedHtml.includes('1,280') && !zhUnitedHtml.includes('$1,280'), 'Must NOT contain 1,280');
    assert.ok(zhUnitedHtml.includes('80,000') && zhUnitedHtml.includes('1.5') && zhUnitedHtml.includes('1,200'), 'Must contain 80k @ 1.5¢ = $1,200');
    assert.ok(zhUnitedHtml.includes('每里 1.5 美分仅为用户选择的估值示例，并非美联航官方兑换比率。'), 'Must contain ZH assumption disclaimer');
    assert.ok(!zhUnitedHtml.includes('平季的数倍'), 'Must NOT contain 平季的数倍');
    assert.ok(!zhUnitedHtml.includes('$150 至 $300'), 'Must NOT contain $150 至 $300');
    assert.ok(!zhUnitedHtml.includes('在常规旅行规划中，美联航里程的参考兑换价值通常'), 'Must NOT contain old phrase');
  });

  await t.test('3. Chase Scope Expansion and Official Sources (EN & ZH)', () => {
    // EN assertions
    assert.ok(enChaseHtml.includes('Confirm the live transfer ratio in your rewards portal.'), 'EN table must contain live transfer ratio prompt');
    assert.ok(enChaseHtml.includes('Ratios may depend on the eligible Chase card, partner, account transition rules, and effective date; for example, some eligible cards use a 4:3 Hyatt ratio while many other partners remain 1:1.'), 'EN table must explain scope of ratios');
    assert.ok(!enChaseHtml.includes('all Chase cards use 4:3'), 'Must NOT claim uniform 4:3');
    assert.ok(!enChaseHtml.includes('all partners use 1:1'), 'Must NOT claim uniform 1:1');
    assert.ok(enChaseHtml.includes('creditcards.chase.com'), 'Must link official Chase source');

    // ZH assertions
    assert.ok(zhChaseHtml.includes('请以奖励后台实时显示的转点比例为准。'), 'ZH table must contain live transfer ratio prompt');
    assert.ok(zhChaseHtml.includes('比例可能因符合条件的 Chase 卡种、合作伙伴、账户过渡规则及生效日期而不同；例如，部分符合条件的卡种对 Hyatt 采用 4:3，而许多其他伙伴仍为 1:1。'), 'ZH table must explain scope of ratios');
    assert.ok(!zhChaseHtml.includes('所有 Chase 卡统一 4:3'), 'Must NOT claim uniform 4:3');
    assert.ok(!zhChaseHtml.includes('所有合作伙伴统一 1:1'), 'Must NOT claim uniform 1:1');
    assert.ok(zhChaseHtml.includes('creditcards.chase.com'), 'Must link official Chase source');
  });

  await t.test('4. Tone & Fact Scanning across 4 pages (no banned absolute claims)', () => {
    const pages = [
      { name: 'United EN', text: enUnitedHtml, lang: 'en' },
      { name: 'Chase EN', text: enChaseHtml, lang: 'en' },
      { name: 'United ZH', text: zhUnitedHtml, lang: 'zh' },
      { name: 'Chase ZH', text: zhChaseHtml, lang: 'zh' }
    ];

    const bannedEn = [
      'guaranteed value', 'always best', 'highest cpp', 'most lucrative',
      'commonly worth', 'industry standard', 'always transfer', 'strictly 1:1',
      'all chase cards', 'all partners', 'impossible to reverse', 'guaranteed availability'
    ];
    const bannedZh = [
      '保证价值', '最高价值', '一定最划算', '行业统一标准',
      '所有 chase 卡', '所有合作伙伴', '绝对不可撤销', '保证有票'
    ];

    pages.forEach(p => {
      const lower = p.text.toLowerCase();
      // Remove permissible disclaimers like "not guaranteed", "no guaranteed"
      const cleaned = lower.replace(/not guaranteed|no guarantee|not guaranteed cashout|neither guaranteed/g, '');
      if (p.lang === 'en') {
        bannedEn.forEach(phrase => {
          assert.ok(!cleaned.includes(phrase), `${p.name} contains banned phrase: "${phrase}"`);
        });
      } else {
        bannedZh.forEach(phrase => {
          assert.ok(!cleaned.includes(phrase), `${p.name} contains banned phrase: "${phrase}"`);
        });
      }
    });
  });

  await t.test('5. SEO Freeze and Metadata Invariance', () => {
    const enUDom = new JSDOM(enUnitedHtml);
    const zhUDom = new JSDOM(zhUnitedHtml);
    const enCDom = new JSDOM(enChaseHtml);
    const zhCDom = new JSDOM(zhChaseHtml);

    assert.strictEqual(enUDom.window.document.title, 'United Miles Value Calculator – MileagePlus Worth');
    assert.strictEqual(zhUDom.window.document.title, '美联航里程价值计算器 | 里程账');
    assert.strictEqual(enCDom.window.document.title, 'Chase Points Value: How Much Are UR Points Worth?');
    assert.strictEqual(zhCDom.window.document.title, 'Chase Ultimate Rewards (UR) 积分估值与使用攻略 | 里程账');

    assert.strictEqual(enUDom.window.document.querySelector('h1').textContent.trim(), 'United MileagePlus Miles Value Calculator');
    assert.strictEqual(zhUDom.window.document.querySelector('h1').textContent.trim(), '美联航 MileagePlus 里程价值计算器');
    assert.strictEqual(enCDom.window.document.querySelector('h1').textContent.trim(), 'Chase Ultimate Rewards (UR) Points Value Guide');
    assert.strictEqual(zhCDom.window.document.querySelector('h1').textContent.trim(), 'Chase Ultimate Rewards (UR) 积分估值与使用攻略');

    // JSON-LD parsing
    [enUDom, zhUDom, enCDom, zhCDom].forEach(d => {
      const jsonLd = d.window.document.querySelector('script[type="application/ld+json"]');
      if (jsonLd) {
        assert.doesNotThrow(() => JSON.parse(jsonLd.textContent), 'JSON-LD must be valid JSON');
      }
    });
  });
});

test('Phase 9.11.2: United CNY Initialization, Collapsible Help, Button Accessibility, Chase Mobile Cards & Homepage Verdicts', async (t) => {
  const zhUnitedHtml = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/united-miles-value-calculator/index.html'), 'utf8');
  const enUnitedHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/united-miles-value-calculator/index.html'), 'utf8');
  const zhChaseHtml = fs.readFileSync(path.resolve(__dirname, '../_site/values/chase-ultimate-rewards/index.html'), 'utf8');
  const enChaseHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/values/chase-ultimate-rewards/index.html'), 'utf8');
  const enHomeHtml = fs.readFileSync(path.resolve(__dirname, '../_site/index.html'), 'utf8');
  const zhHomeHtml = fs.readFileSync(path.resolve(__dirname, '../_site/zh/index.html'), 'utf8');
  const styleCss = fs.readFileSync(path.resolve(__dirname, '../_site/assets/style.css'), 'utf8');

  await t.test('A. CNY Initialization & Priority Scenarios', () => {
    // 1. localStorage = USD, no URL params -> $600
    const dom1 = new JSDOM(zhUnitedHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/united-miles-value-calculator/',
      beforeParse(window) {
        window.localStorage.setItem('preferredCurrency', 'USD');
      }
    });
    const doc1 = dom1.window.document;
    assert.strictEqual(doc1.getElementById('currency').value, 'USD', 'Scenario 1: Currency should be USD');
    assert.strictEqual(doc1.getElementById('cppValue').value, '1.2', 'Scenario 1: cppValue should be 1.2');
    assert.strictEqual(doc1.getElementById('dollarValue').textContent, '$600', 'Scenario 1: Result should be $600');

    // 2. localStorage = CNY, no URL params -> ¥4,200
    const dom2 = new JSDOM(zhUnitedHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/united-miles-value-calculator/',
      beforeParse(window) {
        window.localStorage.setItem('preferredCurrency', 'CNY');
      }
    });
    const doc2 = dom2.window.document;
    assert.strictEqual(doc2.getElementById('currency').value, 'CNY', 'Scenario 2: Currency should be CNY');
    assert.strictEqual(doc2.getElementById('cppValue').value, '0.084', 'Scenario 2: cppValue should be 0.084');
    assert.strictEqual(doc2.getElementById('dollarValue').textContent, '¥4,200', 'Scenario 2: Result should be ¥4,200');

    // 3. localStorage = CNY, but URL ?currency=USD&miles=50000&cpp=1.5 -> $750 (URL wins)
    const dom3 = new JSDOM(zhUnitedHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/united-miles-value-calculator/?currency=USD&miles=50000&cpp=1.5',
      beforeParse(window) {
        window.localStorage.setItem('preferredCurrency', 'CNY');
      }
    });
    const doc3 = dom3.window.document;
    assert.strictEqual(doc3.getElementById('currency').value, 'USD', 'Scenario 3: URL param USD must override localStorage CNY');
    assert.strictEqual(doc3.getElementById('cppValue').value, '1.5', 'Scenario 3: cppValue should be 1.5');
    assert.strictEqual(doc3.getElementById('dollarValue').textContent, '$750', 'Scenario 3: Result should be $750');

    // 4. localStorage = USD, but URL ?currency=CNY&miles=50000&cpp=0.105 -> ¥5,250 (URL wins)
    const dom4 = new JSDOM(zhUnitedHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/united-miles-value-calculator/?currency=CNY&miles=50000&cpp=0.105',
      beforeParse(window) {
        window.localStorage.setItem('preferredCurrency', 'USD');
      }
    });
    const doc4 = dom4.window.document;
    assert.strictEqual(doc4.getElementById('currency').value, 'CNY', 'Scenario 4: URL param CNY must override localStorage USD');
    assert.strictEqual(doc4.getElementById('cppValue').value, '0.105', 'Scenario 4: cppValue should be 0.105');
    assert.strictEqual(doc4.getElementById('dollarValue').textContent, '¥5,250', 'Scenario 4: Result should be ¥5,250');

    // 5. USD <-> CNY 10 Consecutive Switches without Drift
    const dom5 = new JSDOM(zhUnitedHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/united-miles-value-calculator/',
      beforeParse(window) {
        window.localStorage.setItem('preferredCurrency', 'USD');
      }
    });
    const doc5 = dom5.window.document;
    const currSelect = doc5.getElementById('currency');
    for (let i = 0; i < 10; i++) {
      currSelect.value = 'CNY';
      currSelect.dispatchEvent(new dom5.window.Event('change'));
      assert.strictEqual(doc5.getElementById('cppValue').value, '0.084', `Iteration ${i+1} CNY cppValue must be 0.084`);
      assert.strictEqual(doc5.getElementById('dollarValue').textContent, '¥4,200', `Iteration ${i+1} CNY result must be ¥4,200`);

      currSelect.value = 'USD';
      currSelect.dispatchEvent(new dom5.window.Event('change'));
      assert.strictEqual(doc5.getElementById('cppValue').value, '1.2', `Iteration ${i+1} USD cppValue must be 1.2`);
      assert.strictEqual(doc5.getElementById('dollarValue').textContent, '$600', `Iteration ${i+1} USD result must be $600`);
    }
  });

  await t.test('B. Collapsible Help Phrasing Verification', () => {
    const bannedHelp = [
      'reflects typical domestic routes',
      'frequently achieve',
      '1.5¢ to 2.0¢+',
      'when Saver award seats are open',
      '普遍兑换底线',
      '往往能兑出',
      '甚至更高价值',
      'Saver 奖励票仓位开放'
    ];

    bannedHelp.forEach(phrase => {
      assert.ok(!enUnitedHtml.includes(phrase), `EN United must not contain: ${phrase}`);
      assert.ok(!zhUnitedHtml.includes(phrase), `ZH United must not contain: ${phrase}`);
    });

    // Required replacements in EN
    assert.ok(enUnitedHtml.includes('Use the live cash fare, award taxes and miles required to calculate the actual CPP'), 'EN help step 1');
    assert.ok(enUnitedHtml.includes('Use a lower illustrative assumption when you want a conservative planning estimate'), 'EN help step 2');
    assert.ok(enUnitedHtml.includes('Use a higher illustrative assumption only when it reflects a redemption you would realistically book'), 'EN help step 3');

    // Required replacements in ZH
    assert.ok(zhUnitedHtml.includes('请使用实际现金票价、奖励票税费和所需里程计算该行程的真实 CPP'), 'ZH help step 1');
    assert.ok(zhUnitedHtml.includes('如果希望采用谨慎的旅行预算假设，可选择较低的估值示例'), 'ZH help step 2');
    assert.ok(zhUnitedHtml.includes('只有当较高估值与您确实会预订的兑换相符时才应采用'), 'ZH help step 3');
  });

  await t.test('C. Callout Link Contrast Verification (WCAG AA >= 4.5:1)', () => {
    function getLuminance(r, g, b) {
      const a = [r, g, b].map(v => {
        v /= 255;
        return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * a[0] + 0.7152 * a[1] + 0.0722 * a[2];
    }
    function getContrast(rgb1, rgb2) {
      const lum1 = getLuminance(rgb1[0], rgb1[1], rgb1[2]);
      const lum2 = getLuminance(rgb2[0], rgb2[1], rgb2[2]);
      const brightest = Math.max(lum1, lum2);
      const darkest = Math.min(lum1, lum2);
      return (brightest + 0.05) / (darkest + 0.05);
    }

    const bgRgb = [22, 39, 61]; // #16273D (--ink-2)
    const linkRgb = [125, 211, 252]; // #7DD3FC
    const hoverRgb = [186, 230, 253]; // #BAE6FD
    const outlineRgb = [244, 240, 230]; // #F4F0E6

    const linkContrast = getContrast(linkRgb, bgRgb);
    const hoverContrast = getContrast(hoverRgb, bgRgb);
    const outlineContrast = getContrast(outlineRgb, bgRgb);

    assert.ok(linkContrast >= 4.5, `Default link contrast ${linkContrast.toFixed(2)} must be >= 4.5:1`);
    assert.ok(hoverContrast >= 4.5, `Hover link contrast ${hoverContrast.toFixed(2)} must be >= 4.5:1`);
    assert.ok(outlineContrast >= 3.0, `Outline contrast ${outlineContrast.toFixed(2)} must be >= 3.0:1`);

    assert.ok(styleCss.includes('.callout a'), 'style.css must define .callout a');
    assert.ok(styleCss.includes('.callout a:visited'), 'style.css must define .callout a:visited');
    assert.ok(styleCss.includes('.callout a:focus-visible'), 'style.css must define .callout a:focus-visible');
  });

  await t.test('D. Quick Balance Buttons Accessibility & aria-pressed Sync', () => {
    // Assert CSS styling in style.css
    assert.ok(styleCss.includes('min-height: 44px;'), 'Must have min-height: 44px');
    assert.ok(styleCss.includes('min-width: 44px;'), 'Must have min-width: 44px');
    assert.ok(styleCss.includes('font-size: 14px;'), 'Must have font-size: 14px');
    assert.ok(styleCss.includes('aria-pressed="true"'), 'Must have styling for aria-pressed="true"');

    // Test JSDOM interactivity and aria-pressed sync on United ZH
    const dom = new JSDOM(zhUnitedHtml, { runScripts: 'dangerously', url: 'http://localhost/calculators/united-miles-value-calculator/' });
    const doc = dom.window.document;
    const btn50k = doc.querySelector('.btn-balance-preset[data-miles="50000"]');
    const btn25k = doc.querySelector('.btn-balance-preset[data-miles="25000"]');

    assert.strictEqual(btn50k.getAttribute('aria-pressed'), 'true', 'Initial 50k button must be aria-pressed=true');
    assert.strictEqual(btn25k.getAttribute('aria-pressed'), 'false', 'Initial 25k button must be aria-pressed=false');

    // Click 25,000
    btn25k.click();
    assert.strictEqual(doc.getElementById('unitedMiles').value, '25000', 'Input must update to 25000');
    assert.strictEqual(btn25k.getAttribute('aria-pressed'), 'true', '25k button must now be aria-pressed=true');
    assert.strictEqual(btn50k.getAttribute('aria-pressed'), 'false', '50k button must now be aria-pressed=false');
  });

  await t.test('E. Chase Mobile Cards & Shared Data Consistency', () => {
    const enDom = new JSDOM(enChaseHtml);
    const zhDom = new JSDOM(zhChaseHtml);

    // Desktop table exists
    assert.ok(enDom.window.document.querySelector('.chase-table-desktop'), 'EN must have .chase-table-desktop');
    assert.ok(zhDom.window.document.querySelector('.chase-table-desktop'), 'ZH must have .chase-table-desktop');

    // Mobile cards exist and count = 4
    const enCards = enDom.window.document.querySelectorAll('.chase-cards-mobile .chase-card');
    const zhCards = zhDom.window.document.querySelectorAll('.chase-cards-mobile .chase-card');
    assert.strictEqual(enCards.length, 4, 'EN must have 4 mobile cards');
    assert.strictEqual(zhCards.length, 4, 'ZH must have 4 mobile cards');

    // Verify card content matches table rows
    const enTableRows = Array.from(enDom.window.document.querySelectorAll('.chase-table-desktop tbody tr'));
    assert.strictEqual(enTableRows.length, 4, 'EN must have 4 table rows');
    for (let i = 0; i < 4; i++) {
      const rowMethod = enTableRows[i].children[0].textContent.trim();
      const cardTitle = enCards[i].querySelector('.chase-card-title').textContent.trim();
      assert.strictEqual(cardTitle, rowMethod, `Card ${i+1} title must match table method`);
    }

    // Verify CSS media queries in style.css
    assert.ok(styleCss.includes('@media (max-width: 640px)'), 'Must contain max-width: 640px media query');
    assert.ok(styleCss.includes('.chase-cards-mobile'), 'Must style .chase-cards-mobile');
    assert.ok(styleCss.includes('.chase-table-desktop'), 'Must style .chase-table-desktop');
    assert.ok(styleCss.includes('@media print'), 'Must include print media query');
  });

  await t.test('F. Homepage Task Card & Verdict Phrasing', () => {
    // EN homepage task card
    assert.ok(enHomeHtml.includes('Points Value Calculator →'), 'EN home task card must match the landing H1');
    assert.ok(!enHomeHtml.includes('Convert points to dollars →'), 'EN home must not have old task card title');
    assert.ok(enHomeHtml.includes('What are your points or miles worth?'), 'EN home task card must carry points-value intent copy');

    // EN homepage quick calculator verdict
    assert.ok(!enHomeHtml.includes('Transfer to Miles'), 'EN home must not have Transfer to Miles verdict');
    assert.ok(enHomeHtml.includes('Potentially Higher Modeled Value'), 'EN home must have Potentially Higher Modeled Value');
    assert.ok(enHomeHtml.includes('Cashout Shows Higher Modeled Value'), 'EN home must have Cashout Shows Higher Modeled Value');
    assert.ok(enHomeHtml.includes('Results Are Close'), 'EN home must have Results Are Close');

    // ZH homepage quick calculator verdict
    assert.ok(!zhHomeHtml.includes('转里程更划算'), 'ZH home must not have old verdict');
    assert.ok(zhHomeHtml.includes('模型测算转点价值较高'), 'ZH home must have updated verdict');
    assert.ok(zhHomeHtml.includes('模型测算直接抵现价值较高'), 'ZH home must have updated verdict');
    assert.ok(zhHomeHtml.includes('测算结果大致持平'), 'ZH home must have updated verdict');
  });
});

test('Miles to Dollars Calculator Targeted Regression: Chase-Hyatt 2-step formula, Search Presets, Units, and Disclaimers', async (t) => {
  const enP2DHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/points-to-dollars/index.html'), 'utf8');
  const zhP2DHtml = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/points-to-dollars/index.html'), 'utf8');

  await t.test('1. Chase UR to Hyatt Example: Strict 2-step transfer formula and separate valuation', () => {
    // EN verification
    assert.ok(enP2DHtml.includes('Do not conflate the valuation of a bank point with the valuation of a partner point'), 'Must clearly separate bank point and partner point');
    assert.ok(enP2DHtml.includes('Step 1 — Point Transfer:'), 'Must have Step 1 Point Transfer');
    assert.ok(enP2DHtml.includes('50,000 Chase points × 1.0 (illustrative example ratio) = 50,000 World of Hyatt points'), 'Step 1 calculation');
    assert.ok(enP2DHtml.includes('Step 2 — Valuation at Partner Rate:'), 'Must have Step 2 Valuation');
    assert.ok(enP2DHtml.includes('50,000 Hyatt points × (1.5¢ per Hyatt point ÷ 100) = $750'), 'Step 2 calculation');
    assert.ok(enP2DHtml.includes('37,500 × $0.015 = $562.50'), 'Alternative ratio check (4:3)');

    // ZH verification
    assert.ok(zhP2DHtml.includes('切勿将银行积分价值与合作伙伴积分价值混为一谈'), 'ZH must separate bank and partner point valuations');
    assert.ok(zhP2DHtml.includes('步骤一：积分转入兑换'), 'ZH Step 1');
    assert.ok(zhP2DHtml.includes('50,000 Chase 积分 × 1.0（示例比例）= 50,000 凯悦 Hyatt 积分'), 'ZH Step 1 formula');
    assert.ok(zhP2DHtml.includes('步骤二：按伙伴积分价值计算旅行价值'), 'ZH Step 2');
    assert.ok(zhP2DHtml.includes('50,000 凯悦积分 × (1.5¢ ÷ 100) = $750'), 'ZH Step 2 formula');
    assert.ok(zhP2DHtml.includes('37,500 × $0.015 = $562.50'), 'ZH alternative ratio check');
  });

  await t.test('2. Preset buttons cover search intent queries: 1,000, 5,000, 10,000, 25,000, 30,000, 50,000, 100,000', () => {
    const enDom = new JSDOM(enP2DHtml);
    const zhDom = new JSDOM(zhP2DHtml);
    const expectedPoints = ['1000', '5000', '10000', '25000', '30000', '50000', '100000'];

    const enPresetPts = Array.from(enDom.window.document.querySelectorAll('.btn-balance-preset')).map(b => b.getAttribute('data-points'));
    const zhPresetPts = Array.from(zhDom.window.document.querySelectorAll('.btn-balance-preset')).map(b => b.getAttribute('data-points'));

    assert.deepStrictEqual(enPresetPts, [...expectedPoints.slice(0, 3), '15000', ...expectedPoints.slice(3)], 'EN preset buttons must include the 7 target query points plus 15,000');
    assert.deepStrictEqual(zhPresetPts, expectedPoints, 'ZH preset buttons must include all 7 target query points');
  });

  await t.test('3. Balance reference table covers 1,000, 5,000, 25,000, 30,000, etc. with exact recalculable numbers', () => {
    const enDom = new JSDOM(enP2DHtml);
    const rows = Array.from(enDom.window.document.querySelectorAll('table.responsive-table tbody tr'));
    
    // Find rows
    const row1k = rows.find(r => r.children[0].textContent.includes('1,000'));
    const row5k = rows.find(r => r.children[0].textContent.includes('5,000'));
    const row25k = rows.find(r => r.children[0].textContent.includes('25,000'));
    const row30k = rows.find(r => r.children[0].textContent.includes('30,000'));

    assert.ok(row1k, '1,000 miles row must exist');
    assert.strictEqual(row1k.children[1].textContent.trim(), '$6');   // 1000 * 0.006
    assert.strictEqual(row1k.children[2].textContent.trim(), '$12');  // 1000 * 0.012
    assert.strictEqual(row1k.children[3].textContent.trim(), '$15');  // 1000 * 0.015
    assert.strictEqual(row1k.children[4].textContent.trim(), '$20');  // 1000 * 0.020

    assert.ok(row5k, '5,000 miles row must exist');
    assert.strictEqual(row5k.children[1].textContent.trim(), '$30');
    assert.strictEqual(row5k.children[2].textContent.trim(), '$60');
    assert.strictEqual(row5k.children[3].textContent.trim(), '$75');
    assert.strictEqual(row5k.children[4].textContent.trim(), '$100');

    assert.ok(row25k, '25,000 miles row must exist');
    assert.strictEqual(row25k.children[1].textContent.trim(), '$150');
    assert.strictEqual(row25k.children[2].textContent.trim(), '$300');
    assert.strictEqual(row25k.children[3].textContent.trim(), '$375');
    assert.strictEqual(row25k.children[4].textContent.trim(), '$500');

    assert.ok(row30k, '30,000 miles row must exist');
    assert.strictEqual(row30k.children[1].textContent.trim(), '$180');
    assert.strictEqual(row30k.children[2].textContent.trim(), '$360');
    assert.strictEqual(row30k.children[3].textContent.trim(), '$450');
    assert.strictEqual(row30k.children[4].textContent.trim(), '$600');
  });

  await t.test('4. Disclaimers and labels: Editable demo values and estimated travel value naming', () => {
    assert.ok(enP2DHtml.includes('Estimated Travel Value'), 'EN ticket key must be Estimated Travel Value');
    assert.ok(zhP2DHtml.includes('预估旅行折合价值'), 'ZH ticket key must be 预估旅行折合价值');
    assert.ok(enP2DHtml.includes('Custom value per mile (always editable)'), 'EN custom option text');
    assert.ok(zhP2DHtml.includes('自定义每里估值（随时可直接输入修改）'), 'ZH custom option text');
    assert.ok(enP2DHtml.includes('Default 150,000 miles is an editable example'), 'EN default input labeled as editable example');
    assert.ok(zhP2DHtml.includes('默认 150,000 为可修改的示例数值'), 'ZH default input labeled as editable example');
  });

  await t.test('5. Dynamic browser-like execution of preset buttons and edge inputs', () => {
    const dom = new JSDOM(enP2DHtml, { runScripts: 'dangerously', resources: 'usable' });
    const doc = dom.window.document;
    const $ = id => doc.getElementById(id);

    // Initial check (150,000 @ 1.5 = $2,250)
    assert.strictEqual($('dollarValue').textContent, '$2,250');

    // Click 1,000 button
    const btn1k = doc.querySelector('.btn-balance-preset[data-points="1000"]');
    btn1k.click();
    assert.strictEqual($('totalPoints').value, '1000');
    assert.strictEqual($('dollarValue').textContent, '$15');
    assert.strictEqual(btn1k.getAttribute('aria-pressed'), 'true');

    // Click 30,000 button
    const btn30k = doc.querySelector('.btn-balance-preset[data-points="30000"]');
    btn30k.click();
    assert.strictEqual($('totalPoints').value, '30000');
    assert.strictEqual($('dollarValue').textContent, '$450');
    assert.strictEqual(btn30k.getAttribute('aria-pressed'), 'true');
    assert.strictEqual(btn1k.getAttribute('aria-pressed'), 'false');

    // Test zero input
    $('totalPoints').value = '0';
    $('totalPoints').dispatchEvent(new dom.window.Event('input'));
    assert.strictEqual($('dollarValue').textContent, '-');

    // Test negative input
    $('totalPoints').value = '-500';
    $('totalPoints').dispatchEvent(new dom.window.Event('input'));
    assert.strictEqual($('dollarValue').textContent, '-');
    assert.ok($('explain').textContent.includes('cannot be negative'));

    // Test custom valuation 2.5
    $('totalPoints').value = '20000';
    $('cppValue').value = '2.5';
    $('cppValue').dispatchEvent(new dom.window.Event('input'));
    assert.strictEqual($('dollarValue').textContent, '$500');
    assert.strictEqual($('presetValuation').value, 'custom');
  });

  await t.test('6. Chinese airline miles unit consistency in component scopes', () => {
    const zhDom = new JSDOM(zhP2DHtml, { runScripts: 'dangerously' });
    const zhDoc = zhDom.window.document;

    // A. Valuation selector unit and label
    const hintValuation = zhDoc.getElementById('hintValuation');
    assert.ok(hintValuation, '#hintValuation element must exist');
    assert.strictEqual(hintValuation.textContent.trim(), '元/里');

    const cppLabel = zhDoc.querySelector('label[for="cppValue"]');
    assert.ok(cppLabel, 'label for cppValue must exist');
    assert.ok(cppLabel.textContent.includes('自定义每里估值'));

    // B. Presets options
    const presetValuation = zhDoc.getElementById('presetValuation');
    assert.ok(presetValuation, '#presetValuation element must exist');
    const optionsText = Array.from(presetValuation.options).map(o => o.text).join(' ');
    assert.ok(optionsText.includes('元/里') || optionsText.includes('美分/里'), 'Preset options should use 里 units');
    assert.ok(!optionsText.includes('元/点'), 'Preset options must not contain 元/点');
    assert.ok(!optionsText.includes('美分/点'), 'Preset options must not contain 美分/点');

    // C. Formula box
    const formulaExpr = zhDoc.querySelector('.formula-expression');
    assert.ok(formulaExpr, 'formula-expression must exist');
    assert.strictEqual(formulaExpr.textContent.trim(), '航空里程数量 × 每里估值（元/里 或 美元/里）');
    assert.ok(!formulaExpr.textContent.includes('总点数'), 'Formula must not mention 总点数');
    assert.ok(!formulaExpr.textContent.includes('单点价值'), 'Formula must not mention 单点价值');

    // D. Dynamic result card (initial CNY: 150,000 @ 0.105 = ¥15,750)
    const dollarValue = zhDoc.getElementById('dollarValue');
    const explain = zhDoc.getElementById('explain');
    assert.strictEqual(dollarValue.textContent.trim(), '¥15,750');
    assert.ok(explain.textContent.includes('航空里程余额：150,000 里'), 'Dynamic result must state 航空里程余额 with 里');
    assert.ok(explain.textContent.includes('0.105元/里'), 'Dynamic result must state 0.105元/里');
    assert.ok(!explain.textContent.includes('积分/里程余额'), 'Dynamic result must not state 积分/里程余额');
    assert.ok(!explain.textContent.includes('元/点'), 'Dynamic result must not state 元/点');

    // E. Reference table headers
    const refTableHeaders = Array.from(zhDoc.querySelectorAll('.responsive-table th')).map(th => th.textContent.trim());
    assert.ok(refTableHeaders.some(h => h === '航空里程数量'), 'Reference table must contain 航空里程数量 header');
    assert.ok(refTableHeaders.some(h => h.includes('元/里')), 'Reference table headers must contain 元/里');
    assert.ok(!refTableHeaders.some(h => h.includes('积分/里程数量')), 'Reference table headers must not contain 积分/里程数量');

    // F. Chase UR -> Hyatt example retains bank and hotel points terminology
    assert.ok(zhP2DHtml.includes('50,000 Chase 积分'), 'Chase example must retain Chase 积分');
    assert.ok(zhP2DHtml.includes('50,000 凯悦 Hyatt 积分'), 'Chase example must retain 凯悦 Hyatt 积分');
    assert.ok(zhP2DHtml.includes('每点 1.5 美分'), 'Chase example must retain 每点 1.5 美分');
    assert.ok(zhP2DHtml.includes('（约 0.105 元/点）'), 'Chase example must retain 元/点 for hotel point');
  });
});

test('Blog, Contact, About, and Fact-Check Regression Suite', async (t) => {
  const fs = require('fs');
  const path = require('path');
  const { JSDOM } = require('jsdom');

  await t.test('1. Blog reading links must not contain broken double slash or missing slug', () => {
    const blogFiles = [
      '../_site/blog/yazhouwanlitong-licheng-jiazhi/index.html',
      '../_site/blog/xinyongka-jifen-zhuan-yazhouwanlitong/index.html',
      '../_site/blog/zhaohang-jifen-huan-licheng/index.html',
      '../_site/en/blog/asia-miles-value/index.html',
      '../_site/en/blog/credit-cards-that-transfer-to-asia-miles/index.html'
    ];

    for (const relPath of blogFiles) {
      const fullPath = path.resolve(__dirname, relPath);
      assert.ok(fs.existsSync(fullPath), `File ${relPath} must exist`);
      const html = fs.readFileSync(fullPath, 'utf8');
      const dom = new JSDOM(html);
      const readsLinks = Array.from(dom.window.document.querySelectorAll('.reads a.item')).map(a => a.getAttribute('href'));
      
      assert.ok(readsLinks.length > 0, `File ${relPath} must have reading links`);
      for (const href of readsLinks) {
        assert.ok(!href.includes('//') || href.startsWith('http'), `Href in ${relPath} must not contain empty slug / double slash: ${href}`);
        assert.notStrictEqual(href, '/blog/', `Href in ${relPath} must point to a specific article, not index: ${href}`);
        assert.notStrictEqual(href, '/en/blog/', `Href in ${relPath} must point to a specific article, not index: ${href}`);
      }
    }
  });

  await t.test('2. /blog/ and /en/blog/ index pages exist and are included in sitemap.xml', () => {
    const zhBlogIndex = path.resolve(__dirname, '../_site/blog/index.html');
    const enBlogIndex = path.resolve(__dirname, '../_site/en/blog/index.html');
    assert.ok(fs.existsSync(zhBlogIndex), '/blog/index.html must exist');
    assert.ok(fs.existsSync(enBlogIndex), '/en/blog/index.html must exist');

    const sitemapXml = fs.readFileSync(path.resolve(__dirname, '../_site/sitemap.xml'), 'utf8');
    assert.ok(sitemapXml.includes('https://points-miles-calculator.pages.dev/blog/'), 'Sitemap must contain /blog/');
    assert.ok(sitemapXml.includes('https://points-miles-calculator.pages.dev/en/blog/'), 'Sitemap must contain /en/blog/');
  });

  await t.test('3. Blog articles contain valid datePublished and dateModified in Article JSON-LD', () => {
    const articleHtml = fs.readFileSync(path.resolve(__dirname, '../_site/blog/yazhouwanlitong-licheng-jiazhi/index.html'), 'utf8');
    const dom = new JSDOM(articleHtml);
    const jsonLdScripts = Array.from(dom.window.document.querySelectorAll('script[type="application/ld+json"]'));
    let articleData = null;
    for (const script of jsonLdScripts) {
      const json = JSON.parse(script.textContent);
      if (json['@graph']) {
        articleData = json['@graph'].find(x => x['@type'] === 'Article');
      }
    }
    assert.ok(articleData, 'Article JSON-LD must exist');
    assert.ok(articleData.datePublished, 'datePublished must exist');
    assert.ok(articleData.dateModified, 'dateModified must exist');
  });

  await t.test('4. Contact page provides valid email and About page <h2>品牌说明</h2> is inside .article-content', () => {
    const contactHtml = fs.readFileSync(path.resolve(__dirname, '../_site/contact/index.html'), 'utf8');
    assert.ok(contactHtml.includes('mayday0064@gmail.com'), 'Contact page must include real contact email');
    assert.ok(!contactHtml.includes('通过下方表单'), 'Contact page must not mention non-existent form');

    const aboutHtml = fs.readFileSync(path.resolve(__dirname, '../_site/about/index.html'), 'utf8');
    const dom = new JSDOM(aboutHtml);
    const brandH2 = Array.from(dom.window.document.querySelectorAll('.article-content h2')).find(h => h.textContent.includes('品牌说明'));
    assert.ok(brandH2, '品牌说明 <h2> must be inside .article-content container');
  });

  await t.test('5. Homepages render one fact-check date from _data/factCheck.js (zh + en in sync)', () => {
    const { lastFactChecked } = require('../src/_data/factCheck.js');
    const [y, m] = lastFactChecked.split('-').map(Number);
    const enMonth = ['January','February','March','April','May','June','July','August','September','October','November','December'][m - 1];
    const zhHomeHtml = fs.readFileSync(path.resolve(__dirname, '../_site/zh/index.html'), 'utf8');
    const enHomeHtml = fs.readFileSync(path.resolve(__dirname, '../_site/index.html'), 'utf8');
    assert.ok(zhHomeHtml.includes(`最后事实审核：${y}年${m}月`), 'Chinese home footer must use factCheck date');
    assert.ok(zhHomeHtml.includes(`基准估值表（${y}年${m}月审核）`), 'Chinese home valuation table must use factCheck date');
    assert.ok(enHomeHtml.includes(`Last Fact-Checked: ${enMonth} ${y}`), 'English home footer must use factCheck date');
    assert.ok(enHomeHtml.includes(`(Audited: ${enMonth} ${y})`), 'English home valuation table must use factCheck date');
    for (const html of [zhHomeHtml, enHomeHtml]) {
      const other = [...html.matchAll(/(最后事实审核：|审核）|Last Fact-Checked: |Audited: )/g)].length;
      assert.strictEqual(other, 2, 'Homepage must show exactly two fact-check mentions (table + footer)');
      assert.ok(html.includes(`"lastReviewed": "${lastFactChecked}"`), 'JSON-LD lastReviewed must equal factCheck date');
    }
  });

  await t.test('6. M6: pinyin EN blog slugs are 301-redirected, removed from build, and hreflang pairs point at real pages', () => {
    const redirects = fs.readFileSync(path.resolve(__dirname, '../_site/_redirects'), 'utf8');
    const expected = {
      '/en/blog/yazhouwanlitong-licheng-jiazhi/': '/en/blog/asia-miles-value/',
      '/en/blog/xinyongka-jifen-zhuan-yazhouwanlitong/': '/en/blog/credit-cards-that-transfer-to-asia-miles/',
      '/en/blog/zhaohang-jifen-huan-licheng/': '/blog/zhaohang-jifen-huan-licheng/',
      '/en/calculators/points-value/': '/en/calculators/points-to-dollars/',
      '/calculators/points-value/': '/calculators/points-to-dollars/'
    };
    const sitemapXml = fs.readFileSync(path.resolve(__dirname, '../_site/sitemap.xml'), 'utf8');
    for (const [from, to] of Object.entries(expected)) {
      assert.ok(redirects.includes(`${from} ${to} 301`), `_redirects must 301 ${from} -> ${to}`);
      assert.ok(!fs.existsSync(path.resolve(__dirname, `../_site${from}index.html`)), `${from} must no longer be built`);
      assert.ok(fs.existsSync(path.resolve(__dirname, `../_site${to}index.html`)), `${to} must exist`);
      assert.ok(!sitemapXml.includes(`<loc>https://points-miles-calculator.pages.dev${from}</loc>`), `Sitemap must not list ${from}`);
    }

    const base = 'https://points-miles-calculator.pages.dev';
    const pairs = [
      ['/blog/yazhouwanlitong-licheng-jiazhi/', '/en/blog/asia-miles-value/'],
      ['/blog/xinyongka-jifen-zhuan-yazhouwanlitong/', '/en/blog/credit-cards-that-transfer-to-asia-miles/']
    ];
    for (const [zh, en] of pairs) {
      for (const p of [zh, en]) {
        const html = fs.readFileSync(path.resolve(__dirname, `../_site${p}index.html`), 'utf8');
        assert.ok(html.includes(`hreflang="zh-CN" href="${base}${zh}"`), `${p} hreflang zh-CN must be ${zh}`);
        assert.ok(html.includes(`hreflang="en" href="${base}${en}"`), `${p} hreflang en must be ${en}`);
      }
    }
    const cmb = fs.readFileSync(path.resolve(__dirname, '../_site/blog/zhaohang-jifen-huan-licheng/index.html'), 'utf8');
    assert.ok(!cmb.includes('hreflang="en" href='), 'zh-only CMB post must not declare an English alternate');
  });

  await t.test('7. M5: every sitemap URL has a git-derived lastmod within repo history', () => {
    const sitemapXml = fs.readFileSync(path.resolve(__dirname, '../_site/sitemap.xml'), 'utf8');
    const locs = sitemapXml.match(/<loc>/g) || [];
    const lastmods = [...sitemapXml.matchAll(/<lastmod>(\d{4}-\d{2}-\d{2})<\/lastmod>/g)].map(m => m[1]);
    assert.strictEqual(lastmods.length, locs.length, 'Every <url> must carry a <lastmod>');
    // Upper bound = newest commit date as git records it (author's local TZ), not UTC today,
    // otherwise commits made after local midnight but before UTC midnight fail.
    const today = require('child_process').execSync('git log -1 --format=%as', { cwd: path.resolve(__dirname, '..') }).toString().trim();
    for (const d of lastmods) assert.ok(d >= '2026-08-08' && d <= today, `lastmod ${d} must lie within repo history`);
  });
});

test('Phase 9.12: Blog Conversion CTA, Beginner Points-to-Miles Converter, Presets & Navigation Suite', async (t) => {
  const fs = require('fs');
  const path = require('path');
  const { JSDOM } = require('jsdom');

  await t.test('1. Blog CTA buttons in CN & EN point to /calculators/points-to-miles-converter/ (never root / or /en/)', () => {
    const cnBlogs = [
      '../_site/blog/yazhouwanlitong-licheng-jiazhi/index.html',
      '../_site/blog/xinyongka-jifen-zhuan-yazhouwanlitong/index.html',
      '../_site/blog/zhaohang-jifen-huan-licheng/index.html'
    ];
    for (const rel of cnBlogs) {
      const html = fs.readFileSync(path.resolve(__dirname, rel), 'utf8');
      const dom = new JSDOM(html);
      const ctaLink = dom.window.document.querySelector('.cta > a');
      assert.ok(ctaLink, `CTA link must exist in ${rel}`);
      assert.strictEqual(ctaLink.getAttribute('href'), '/calculators/points-to-miles-converter/', `CN blog CTA in ${rel} must point to /calculators/points-to-miles-converter/`);
    }

    const enBlogs = [
      '../_site/en/blog/asia-miles-value/index.html',
      '../_site/en/blog/credit-cards-that-transfer-to-asia-miles/index.html'
    ];
    for (const rel of enBlogs) {
      const html = fs.readFileSync(path.resolve(__dirname, rel), 'utf8');
      const dom = new JSDOM(html);
      const ctaLink = dom.window.document.querySelector('.cta > a');
      assert.ok(ctaLink, `CTA link must exist in ${rel}`);
      assert.strictEqual(ctaLink.getAttribute('href'), '/en/calculators/points-to-miles-converter/', `EN blog CTA in ${rel} must point to /en/calculators/points-to-miles-converter/`);
    }
  });

  await t.test('2. Chinese & English Points to Miles Converter: intuitive X:Y ratio, 4:3, 15:1, presets, custom override, and URL params', () => {
    for (const [lang, relPath, expectedMilesSuffix] of [
      ['zh', '../_site/calculators/points-to-miles-converter/index.html', ' 里程'],
      ['en', '../_site/en/calculators/points-to-miles-converter/index.html', ' Miles']
    ]) {
      const fullPath = path.resolve(__dirname, relPath);
      const html = fs.readFileSync(fullPath, 'utf8');
      const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://points-miles-calculator.pages.dev/calculators/points-to-miles-converter/' });
      const doc = dom.window.document;
      const $ = id => doc.getElementById(id);
      const setVal = (id, val, evtName = 'input') => {
        const el = $(id);
        el.value = String(val);
        el.dispatchEvent(new dom.window.Event(evtName, { bubbles: true }));
      };

      // Realtime notice & Share button text
      assert.ok($('realtimeNotice'), `${lang}: #realtimeNotice must exist`);
      assert.ok($('btnShare').textContent.includes(lang === 'zh' ? '分享此计算' : 'Share this calculation'), `${lang}: Share button must clearly state share calculation`);

      // Case A: 50,000 points, 1:1, 20% bonus, 1,000 increment -> 60,000 miles
      setVal('bankPoints', 50000);
      setVal('ratioPoints', 1);
      setVal('ratioMiles', 1);
      setVal('bonusPercent', 20);
      setVal('increment', 1000);
      assert.strictEqual($('totalMiles').textContent, '60,000' + expectedMilesSuffix);

      // Case B: 50,500 points, 4:3 (0.75), 0% bonus, 1,000 increment -> 37,500 miles, 500 remaining
      setVal('bankPoints', 50500);
      setVal('ratioPoints', 4);
      setVal('ratioMiles', 3);
      setVal('bonusPercent', 0);
      setVal('increment', 1000);
      assert.strictEqual($('baseRatio').value, '0.75');
      assert.strictEqual($('transferablePoints').textContent, '50,000');
      assert.strictEqual($('remainingPoints').textContent, '500');
      assert.strictEqual($('totalMiles').textContent, '37,500' + expectedMilesSuffix);

      // Case C: 15,000 points, 15:1, 0% bonus, 1,000 increment -> 1,000 miles exact
      setVal('bankPoints', 15000);
      setVal('ratioPoints', 15);
      setVal('ratioMiles', 1);
      setVal('bonusPercent', 0);
      setVal('increment', 1000);
      assert.strictEqual($('transferablePoints').textContent, '15,000');
      assert.strictEqual($('baseMiles').textContent, '1,000');
      assert.strictEqual($('totalMiles').textContent, '1,000' + expectedMilesSuffix);

      // Case D: Preset selection auto-fills & manual edit reverts to custom
      setVal('transferPreset', 'amex-us-cathay', 'change');
      assert.strictEqual($('ratioPoints').value, '1000');
      assert.strictEqual($('ratioMiles').value, '800');
      assert.strictEqual($('baseRatio').value, '0.8');
      assert.strictEqual($('totalMiles').textContent, '12,000' + expectedMilesSuffix);
      assert.ok($('presetDetailContent').textContent.includes('2026-10-13'), `${lang}: Preset metadata must show lastVerified date`);

      // Manual edit of ratioPoints switches preset back to custom
      setVal('ratioPoints', 2000);
      assert.strictEqual($('transferPreset').value, 'custom');

      // Case E: Minimum transfer threshold vs increment (Capital One -> EVA Air preset defaults to conservative 1000 increment when unverified publicly; test explicit 100 increment)
      setVal('transferPreset', 'capone-us-eva', 'change');
      assert.strictEqual($('minTransfer').value, '1000');
      assert.strictEqual($('increment').value, '1000');
      setVal('increment', 100);
      setVal('bankPoints', 800);
      assert.strictEqual($('totalMiles').textContent, '-');
      assert.ok($('explain').textContent.includes('1000') && $('explain').textContent.includes('100'), `${lang}: Below minTransfer message must mention both minTransfer (1000) and increment (100)`);

      setVal('bankPoints', 1250);
      assert.strictEqual($('transferablePoints').textContent, '1,200');
      assert.strictEqual($('remainingPoints').textContent, '50');
      assert.strictEqual($('totalMiles').textContent, '900' + expectedMilesSuffix);

      // Case F: URL parameter restoration with explicit override immunity
      const domUrl = new JSDOM(html, {
        runScripts: 'dangerously',
        url: 'https://points-miles-calculator.pages.dev/calculators/points-to-miles-converter/?preset=amex-us-cathay&points=20000&ratioPoints=1000&ratioMiles=800&bonusPercent=10&increment=1000&minTransfer=1000'
      });
      assert.strictEqual(domUrl.window.document.getElementById('totalMiles').textContent, '17,600' + expectedMilesSuffix);
    }
  });

  await t.test('3. Global navigation contains /blog/ and /en/blog/, and Chinese homepage dynamically updates unitCashRatio by currency', () => {
    const zhHomeHtml = fs.readFileSync(path.resolve(__dirname, '../_site/zh/index.html'), 'utf8');
    const enHomeHtml = fs.readFileSync(path.resolve(__dirname, '../_site/index.html'), 'utf8');

    const zhDom = new JSDOM(zhHomeHtml, { runScripts: 'dangerously', url: 'https://points-miles-calculator.pages.dev/zh/' });
    const enDom = new JSDOM(enHomeHtml, { runScripts: 'dangerously', url: 'https://points-miles-calculator.pages.dev/' });

    const zhNavHrefs = Array.from(zhDom.window.document.querySelectorAll('.site-nav nav a')).map(a => a.getAttribute('href'));
    const enNavHrefs = Array.from(enDom.window.document.querySelectorAll('.site-nav nav a')).map(a => a.getAttribute('href'));
    assert.ok(zhNavHrefs.includes('/blog/'), 'Chinese top nav must include /blog/');
    assert.ok(enNavHrefs.includes('/en/blog/'), 'English top nav must include /en/blog/');

    // Verify CNY vs USD unitCashRatio on Chinese homepage
    const zhDoc = zhDom.window.document;
    assert.strictEqual(zhDoc.getElementById('unitCashRatio').textContent.trim(), '例如：若100积分可以抵扣1元，就填写100。');
    const currSelect = zhDoc.getElementById('currency');
    currSelect.value = 'USD';
    currSelect.dispatchEvent(new zhDom.window.Event('change', { bubbles: true }));
    assert.strictEqual(zhDoc.getElementById('unitCashRatio').textContent.trim(), '例如：若100积分可以抵扣1美元，就填写100。');
  });
});

test('Phase 9.12.1: HTML Injection Defense, MinTransfer Floor Step Validation, URL Preset Conflict Resolution, Sitemap Diagnostic Failure Modes & Preset Source Granularity', async (t) => {
  const fs = require('fs');
  const path = require('path');
  const { JSDOM } = require('jsdom');
  const transferPresets = require('../src/_data/transferPresets.js');
  const sitemapDiag = require('../sitemap_diagnostic.js');

  const converterPages = [
    ['zh', '../_site/calculators/points-to-miles-converter/index.html', ' 里程'],
    ['en', '../_site/en/calculators/points-to-miles-converter/index.html', ' Miles']
  ];

  await t.test('1. P1 HTML Injection Defense: #targetProgram input and URL param never inject DOM elements into #explain', () => {
    const payloads = [
      '<img src=x onerror=alert(1)>',
      '<b>Test</b>',
      '"&\'<><script>window.__xss=1</script>'
    ];

    for (const [lang, relPath] of converterPages) {
      const html = fs.readFileSync(path.resolve(__dirname, relPath), 'utf8');

      for (const payload of payloads) {
        // A. Via URL parameter ?targetProgram=
        const encoded = encodeURIComponent(payload);
        const domUrl = new JSDOM(html, {
          runScripts: 'dangerously',
          url: `https://points-miles-calculator.pages.dev/calculators/points-to-miles-converter/?points=50000&baseRatio=1&targetProgram=${encoded}`
        });
        const explainUrl = domUrl.window.document.getElementById('explain');
        assert.strictEqual(
          explainUrl.querySelectorAll('img,script,b').length,
          0,
          `${lang} URL param payload "${payload}" must produce 0 injected elements in #explain`
        );
        assert.strictEqual(domUrl.window.__xss, undefined, `${lang} URL param must not execute script`);
        assert.ok(explainUrl.textContent.includes(payload.slice(0, 60)), `${lang} URL param payload must be rendered as literal text`);

        // B. Via manual input into #targetProgram
        const domInput = new JSDOM(html, {
          runScripts: 'dangerously',
          url: 'https://points-miles-calculator.pages.dev/calculators/points-to-miles-converter/?points=50500&baseRatio=1&increment=1000'
        });
        const docInput = domInput.window.document;
        const targetInput = docInput.getElementById('targetProgram');
        targetInput.value = payload;
        targetInput.dispatchEvent(new domInput.window.Event('input', { bubbles: true }));

        const explainInput = docInput.getElementById('explain');
        assert.strictEqual(
          explainInput.querySelectorAll('img,script,b').length,
          0,
          `${lang} manual input payload "${payload}" must produce 0 injected elements in #explain`
        );
        assert.ok(explainInput.textContent.includes(payload), `${lang} manual input payload must be rendered as literal text`);
      }
    }
  });

  await t.test('2. P1 MinTransfer vs Increment Floor Validation (Cases A, B, C, D, E)', () => {
    for (const [lang, relPath, suffix] of converterPages) {
      const html = fs.readFileSync(path.resolve(__dirname, relPath), 'utf8');
      const dom = new JSDOM(html, {
        runScripts: 'dangerously',
        url: 'https://points-miles-calculator.pages.dev/calculators/points-to-miles-converter/'
      });
      const doc = dom.window.document;
      const $ = id => doc.getElementById(id);
      const setVal = (id, val) => {
        const el = $(id);
        el.value = String(val);
        el.dispatchEvent(new dom.window.Event('input', { bubbles: true }));
      };

      // Case A: points=1600, minTransfer=1500, increment=1000, ratio=1 -> transferablePoints=1000 < 1500 -> FAIL, must require at least 2000
      setVal('baseRatio', 1);
      setVal('bonusPercent', 0);
      setVal('minTransfer', 1500);
      setVal('increment', 1000);
      setVal('bankPoints', 1600);
      assert.strictEqual($('totalMiles').textContent, '-', `${lang} Case A: totalMiles must reset to '-'`);
      assert.strictEqual($('transferablePoints').textContent, '-', `${lang} Case A: transferablePoints must reset to '-'`);
      assert.strictEqual($('baseMiles').textContent, '-', `${lang} Case A: baseMiles must reset to '-'`);
      assert.ok($('explain').textContent.includes('2000'), `${lang} Case A: explain must state minimum valid transfer 2000, got: ${$('explain').textContent}`);
      assert.ok($('explain').textContent.includes('1500') && $('explain').textContent.includes('1000'), `${lang} Case A: explain must reference 1500 threshold and 1000 transferable/increment`);

      // Case B: points=2000, minTransfer=1500, increment=1000, ratio=1 -> transfers 2000, receives 2000 miles
      setVal('bankPoints', 2000);
      assert.strictEqual($('transferablePoints').textContent, '2,000', `${lang} Case B: transferablePoints must be 2,000`);
      assert.strictEqual($('totalMiles').textContent, '2,000' + suffix, `${lang} Case B: totalMiles must be 2,000`);

      // Case C: points=800, minTransfer=1000, increment=100, ratio=0.75 -> FAIL, requires 1000
      setVal('baseRatio', 0.75);
      setVal('minTransfer', 1000);
      setVal('increment', 100);
      setVal('bankPoints', 800);
      assert.strictEqual($('totalMiles').textContent, '-', `${lang} Case C: totalMiles must reset to '-'`);
      assert.ok($('explain').textContent.includes('1000') && $('explain').textContent.includes('100'), `${lang} Case C: explain must state 1000 minTransfer and 100 increment`);

      // Case D: points=1250, minTransfer=1000, increment=100, ratio=0.75 -> transfers 1200, receives 900 miles, remaining 50
      setVal('bankPoints', 1250);
      assert.strictEqual($('transferablePoints').textContent, '1,200', `${lang} Case D: transferablePoints must be 1,200`);
      assert.strictEqual($('remainingPoints').textContent, '50', `${lang} Case D: remainingPoints must be 50`);
      assert.strictEqual($('totalMiles').textContent, '900' + suffix, `${lang} Case D: totalMiles must be 900`);

      // Case E: Invalid #minTransfer values ("", 0, -100, "abc") must NOT fall back to increment and show success
      for (const badMin of ['', '0', '-100', 'abc']) {
        setVal('minTransfer', badMin);
        assert.strictEqual($('totalMiles').textContent, '-', `${lang} Case E: minTransfer="${badMin}" must reset totalMiles to '-'`);
        assert.strictEqual($('transferablePoints').textContent, '-', `${lang} Case E: minTransfer="${badMin}" must reset transferablePoints to '-'`);
      }
    }
  });

  await t.test('3. P1 URL Parameter Override Preset Identity Conflict Resolution', () => {
    for (const [lang, relPath, suffix] of converterPages) {
      const html = fs.readFileSync(path.resolve(__dirname, relPath), 'utf8');

      // A. Conflicting URL: preset=amex-us-cathay (5:4) but explicit baseRatio=1 -> must calculate 50,000 miles AND switch preset to custom
      const domConflict = new JSDOM(html, {
        runScripts: 'dangerously',
        url: 'https://points-miles-calculator.pages.dev/calculators/points-to-miles-converter/?preset=amex-us-cathay&points=50000&baseRatio=1&bonusPercent=0&increment=1000&minTransfer=1000'
      });
      const docC = domConflict.window.document;
      assert.strictEqual(docC.getElementById('totalMiles').textContent, '50,000' + suffix, `${lang}: Explicit baseRatio=1 must calculate 50,000 miles`);
      assert.strictEqual(docC.getElementById('transferPreset').value, 'custom', `${lang}: Conflicting baseRatio must switch #transferPreset to custom`);
      assert.strictEqual(docC.getElementById('targetProgram').value, '', `${lang}: Unspecified targetProgram must not retain Cathay preset name after conflict`);
      const statusTextC = docC.getElementById('presetModeStatus').textContent;
      assert.ok(!statusTextC.includes('已应用预设') && !statusTextC.includes('Preset Applied'), `${lang}: Status must NOT claim preset is applied when overridden: ${statusTextC}`);

      // B. Consistent URL with points + bonusPercent: preset=amex-us-cathay & ratioPoints=1000 & ratioMiles=800 & bonusPercent=10 -> keeps preset & labels bonus as promotional assumption
      const domMatch = new JSDOM(html, {
        runScripts: 'dangerously',
        url: 'https://points-miles-calculator.pages.dev/calculators/points-to-miles-converter/?preset=amex-us-cathay&points=20000&ratioPoints=1000&ratioMiles=800&bonusPercent=10&increment=1000&minTransfer=1000'
      });
      const docM = domMatch.window.document;
      assert.strictEqual(docM.getElementById('transferPreset').value, 'amex-us-cathay', `${lang}: Matching ratio/min/inc with bonusPercent must keep preset identity`);
      assert.strictEqual(docM.getElementById('totalMiles').textContent, '17,600' + suffix, `${lang}: 20,000 @ 5:4 + 10% = 17,600`);
      const statusTextM = docM.getElementById('presetModeStatus').textContent;
      assert.ok(
        statusTextM.includes('促销假设') || statusTextM.includes('promotional bonus assumption'),
        `${lang}: Status with bonus must label bonus as user-entered promotional assumption: ${statusTextM}`
      );

      // C. Exact fraction preservation in URL: ratioPoints=15&ratioMiles=1&baseRatio=0.066667&points=15000 -> exact 1,000 miles
      const domFrac = new JSDOM(html, {
        runScripts: 'dangerously',
        url: 'https://points-miles-calculator.pages.dev/calculators/points-to-miles-converter/?points=15000&ratioPoints=15&ratioMiles=1&baseRatio=0.066667&increment=1000&minTransfer=1000'
      });
      assert.strictEqual(domFrac.window.document.getElementById('totalMiles').textContent, '1,000' + suffix, `${lang}: 15:1 ratio with 15,000 points must equal exact 1,000 miles`);
    }
  });

  await t.test('4. P2 Sitemap Diagnostic Real Assertion & Failure Mode Suite', async () => {
    const validXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://points-miles-calculator.pages.dev/</loc></url>
  <url><loc>https://points-miles-calculator.pages.dev/en/</loc></url>
</urlset>`;

    // A. Valid sitemap + HTTP 200 -> PASS (when canonical is PASS or NOT TESTED without claiming 0 canonical errors)
    const evalPass = sitemapDiag.evaluateDiagnostic({
      robotsResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from('User-agent: *\nAllow: /') }],
      sitemapResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from(validXml) }],
      canonicalResult: { status: 'NOT TESTED', tested: false, errorCount: null, detail: 'NOT TESTED' }
    });
    assert.strictEqual(evalPass.technicalStatus, 'PASS');
    assert.strictEqual(evalPass.exitCode, 0);
    assert.strictEqual(evalPass.canonicalStatus, 'NOT TESTED');
    assert.ok(!evalPass.technicalEvidence.includes('0 canonical/hreflang errors'), 'Untested canonical must NOT claim 0 canonical/hreflang errors');
    assert.strictEqual(evalPass.gscStatus, 'UNAVAILABLE');
    assert.strictEqual(evalPass.cloudflareLogsStatus, 'UNAVAILABLE');

    // B. HTTP 403 / 404 -> FAIL
    const eval403 = sitemapDiag.evaluateDiagnostic({
      robotsResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from('OK') }],
      sitemapResponses: [{ name: 'Googlebot', statusCode: 403, data: Buffer.from('Forbidden') }]
    });
    assert.strictEqual(eval403.technicalStatus, 'FAIL');
    assert.strictEqual(eval403.exitCode, 1);

    const eval404 = sitemapDiag.evaluateDiagnostic({
      robotsResponses: [{ name: 'Chrome', statusCode: 404, data: Buffer.from('Not Found') }],
      sitemapResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from(validXml) }]
    });
    assert.strictEqual(eval404.technicalStatus, 'FAIL');
    assert.strictEqual(eval404.exitCode, 1);

    // C. Malformed XML -> FAIL
    const malformedXml = `<?xml version="1.0" encoding="UTF-8"?><urlset><url><loc>https://points-miles-calculator.pages.dev/</loc></urlset>`;
    const evalBadXml = sitemapDiag.evaluateDiagnostic({
      robotsResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from('OK') }],
      sitemapResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from(malformedXml) }]
    });
    assert.strictEqual(evalBadXml.technicalStatus, 'FAIL');
    assert.strictEqual(evalBadXml.exitCode, 1);

    // D. Wrong origin (startsWith bypass attempt: https://points-miles-calculator.pages.dev.evil.com/...) -> FAIL
    const evilOriginXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://points-miles-calculator.pages.dev.evil.com/calculators/</loc></url>
</urlset>`;
    const evalEvil = sitemapDiag.evaluateDiagnostic({
      robotsResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from('OK') }],
      sitemapResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from(evilOriginXml) }]
    });
    assert.strictEqual(evalEvil.technicalStatus, 'FAIL');
    assert.strictEqual(evalEvil.exitCode, 1);
    assert.ok(evalEvil.failures.some(f => f.includes('non-matching origin')));

    // E. Duplicate <loc> -> FAIL
    const dupXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://points-miles-calculator.pages.dev/</loc></url>
  <url><loc>https://points-miles-calculator.pages.dev/</loc></url>
</urlset>`;
    const evalDup = sitemapDiag.evaluateDiagnostic({
      robotsResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from('OK') }],
      sitemapResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from(dupXml) }]
    });
    assert.strictEqual(evalDup.technicalStatus, 'FAIL');
    assert.strictEqual(evalDup.exitCode, 1);
    assert.ok(evalDup.failures.some(f => f.includes('duplicate')));

    // F. Canonical / Hreflang failure -> FAIL (and never outputs "0 canonical/hreflang errors" + PASS)
    const nowIso = new Date().toISOString();
    const validSha = '9724daf15d1598a8be4ea65ce4d76b5119dad8f1';
    const expectedList = [
      'https://points-miles-calculator.pages.dev/',
      'https://points-miles-calculator.pages.dev/en/'
    ];
    const canonFailResult = sitemapDiag.verifyCanonicalAndHreflang({
      auditReportData: {
        schemaVersion: '1.0',
        scope: 'production',
        targetOrigin: 'https://points-miles-calculator.pages.dev',
        commitSha: validSha,
        generatedAt: nowIso,
        totalChecked: 2,
        checkedUrls: expectedList,
        canonicalErrors: ['https://points-miles-calculator.pages.dev/'],
        hreflangErrors: []
      },
      expectedUrls: expectedList,
      expectedCommitSha: validSha,
      expectedScope: 'production'
    });
    assert.strictEqual(canonFailResult.status, 'FAIL');
    const evalCanonFail = sitemapDiag.evaluateDiagnostic({
      robotsResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from('OK') }],
      sitemapResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from(validXml) }],
      canonicalResult: canonFailResult
    });
    assert.strictEqual(evalCanonFail.technicalStatus, 'FAIL');
    assert.strictEqual(evalCanonFail.exitCode, 1);
    assert.ok(!evalCanonFail.technicalEvidence.includes('0 canonical/hreflang errors'));
  });

  await t.test('5. P2 Preset Source Granularity: Specific rule URLs and Capital One -> EVA unverified increment handling', () => {
    for (const p of transferPresets) {
      assert.ok(p.sourceUrl, `Preset ${p.id} must have a primary sourceUrl`);
      assert.ok(p.fieldStatusZh && p.fieldStatusEn, `Preset ${p.id} must have field-level verification status strings`);
      // Must not use generic root homepage for sourceUrl
      const parsedSource = new URL(p.sourceUrl);
      assert.notStrictEqual(parsedSource.pathname, '/', `Preset ${p.id} sourceUrl must point to a specific rule/guide path, not generic root /`);
    }

    const capOneEva = transferPresets.find(p => p.id === 'capone-us-eva');
    assert.ok(capOneEva, 'capone-us-eva preset must exist');
    assert.strictEqual(capOneEva.incrementVerified, false, 'capone-us-eva incrementVerified must be false since public terms do not confirm step');
    assert.strictEqual(capOneEva.increment, 1000, 'capone-us-eva must not auto-apply unverified 100 increment as officially confirmed');
    assert.ok(capOneEva.fieldStatusZh.includes('未知/待核实') && capOneEva.fieldStatusZh.includes('示例假设'), 'capone-us-eva ZH fieldStatus must explicitly mark increment as 未知/待核实 and 示例假设');
    assert.ok(capOneEva.fieldStatusEn.includes('Unknown / Unverified') && capOneEva.fieldStatusEn.includes('illustrative assumption'), 'capone-us-eva EN fieldStatus must explicitly mark increment as Unknown / Unverified and illustrative assumption');
  });
});

test('Phase 9.12.2: Official Preset Sources Fix, Audit Report False-PASS Elimination & Missing Partner Source Rendering', async (t) => {
  const fs = require('fs');
  const path = require('path');
  const { JSDOM } = require('jsdom');
  const transferPresets = require('../src/_data/transferPresets.js');
  const sitemapDiag = require('../sitemap_diagnostic.js');

  const converterPages = [
    ['zh', '../_site/calculators/points-to-miles-converter/index.html'],
    ['en', '../_site/en/calculators/points-to-miles-converter/index.html']
  ];

  await t.test('1. Broken Official Source URLs Replaced/Removed and Template Renders Cleanly Without partnerSourceUrl', () => {
    const bannedBrokenUrls = [
      'https://www.chase.com/personal/credit-cards/education/rewards-benefits/how-to-transfer-chase-ultimate-rewards-points',
      'https://www.capitalone.com/learn-grow/money-management/capital-one-miles-transfer-partners/',
      'https://www.cathaypacific.com/cx/en_US/cathay-club/earn-miles/finance-and-insurance/points-conversion.html',
      'https://www.evaair.com/en-global/infinity-mileagelands/earning-miles/points-conversion/'
    ];

    const chasePreset = transferPresets.find(p => p.id === 'chase-us-united');
    const capOnePreset = transferPresets.find(p => p.id === 'capone-us-eva');
    const cathayPreset = transferPresets.find(p => p.id === 'amex-us-cathay');
    const aeroplanPreset = transferPresets.find(p => p.id === 'amex-us-aeroplan');

    assert.strictEqual(
      chasePreset.sourceUrl,
      'https://www.chase.com/personal/credit-cards/education/basics/how-to-transfer-chase-ultimate-rewards-points'
    );
    assert.strictEqual(
      capOnePreset.sourceUrl,
      'https://www.capitalone.com/learn-grow/money-management/venture-miles-transfer-partnerships/'
    );
    assert.strictEqual(cathayPreset.sourceUrl, 'https://global.americanexpress.com/rewards/transfer');
    assert.strictEqual(cathayPreset.partnerSourceUrl, null);
    assert.strictEqual(aeroplanPreset.sourceUrl, 'https://global.americanexpress.com/rewards/transfer');

    // Verify field-by-field honest disclosures
    assert.strictEqual(chasePreset.ratioVerified, false, 'Chase public article does not print numeric 1:1 ratio table');
    assert.strictEqual(chasePreset.minTransferVerified, true);
    assert.strictEqual(chasePreset.incrementVerified, true);
    assert.strictEqual(capOnePreset.ratioVerified, true);
    assert.strictEqual(capOnePreset.minTransferVerified, true);
    assert.strictEqual(capOnePreset.incrementVerified, false);

    for (const [lang, relPath] of converterPages) {
      const html = fs.readFileSync(path.resolve(__dirname, relPath), 'utf8');
      for (const badUrl of bannedBrokenUrls) {
        assert.ok(!html.includes(badUrl), `${lang} converter HTML must NOT contain broken URL: ${badUrl}`);
      }

      const dom = new JSDOM(html, {
        runScripts: 'dangerously',
        url: 'https://points-miles-calculator.pages.dev/calculators/points-to-miles-converter/'
      });
      const doc = dom.window.document;
      const sel = doc.getElementById('transferPreset');
      const detailEl = doc.getElementById('presetDetailContent');

      for (const preset of transferPresets) {
        sel.value = preset.id;
        sel.dispatchEvent(new dom.window.Event('change', { bubbles: true }));

        const detailHtml = detailEl.innerHTML;
        const detailText = detailEl.textContent;
        assert.ok(!detailHtml.includes('undefined'), `${lang} ${preset.id}: detailHTML must not contain undefined`);
        assert.ok(!detailHtml.includes('href="null"'), `${lang} ${preset.id}: detailHTML must not contain href="null"`);
        assert.ok(!detailHtml.includes('href=""'), `${lang} ${preset.id}: detailHTML must not contain empty href=""`);
        assert.ok(!detailText.includes('undefined') && !detailText.includes('null'), `${lang} ${preset.id}: detailText must not contain undefined/null`);

        const links = Array.from(detailEl.querySelectorAll('a'));
        assert.ok(links.length >= 1, `${lang} ${preset.id}: must render at least 1 valid source link`);
        for (const a of links) {
          const href = a.getAttribute('href');
          const parsed = new URL(href);
          assert.notStrictEqual(parsed.pathname, '/', `${lang} ${preset.id}: source link must not be a generic root homepage: ${href}`);
          assert.ok(a.textContent.trim().length > 0, `${lang} ${preset.id}: source link text must not be empty`);
        }
      }
    }
  });

  await t.test('2. Audit Report Import Validation: All 9 Negative Scenarios Rejected (Never PASS or 0 canonical/hreflang errors)', () => {
    const nowMs = Date.parse('2026-10-13T06:50:00.000Z');
    const nowIso = '2026-10-13T06:45:00.000Z';
    const validSha = '9724daf15d1598a8be4ea65ce4d76b5119dad8f1';
    const expectedUrls = [
      'https://points-miles-calculator.pages.dev/',
      'https://points-miles-calculator.pages.dev/en/',
      'https://points-miles-calculator.pages.dev/calculators/points-to-miles-converter/'
    ];
    const validXml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>https://points-miles-calculator.pages.dev/</loc></url>
  <url><loc>https://points-miles-calculator.pages.dev/en/</loc></url>
  <url><loc>https://points-miles-calculator.pages.dev/calculators/points-to-miles-converter/</loc></url>
</urlset>`;

    const makeValidReport = (overrides = {}) => ({
      schemaVersion: '1.0',
      scope: 'production',
      targetOrigin: 'https://points-miles-calculator.pages.dev',
      commitSha: validSha,
      generatedAt: nowIso,
      totalChecked: 3,
      checkedUrls: [...expectedUrls],
      canonicalErrors: [],
      hreflangErrors: [],
      ...overrides
    });

    const assertRejected = (label, callArgs) => {
      const res = sitemapDiag.verifyCanonicalAndHreflang({
        expectedUrls,
        expectedCommitSha: validSha,
        expectedScope: 'production',
        nowMs,
        ...callArgs
      });
      assert.notStrictEqual(res.status, 'PASS', `${label}: status must NEVER be PASS (got ${res.status}: ${res.detail})`);
      assert.strictEqual(res.exitCode, 1, `${label}: exitCode must be 1`);
      assert.ok(!res.detail.includes('Verified 0 canonical/hreflang errors'), `${label}: must never claim 0 errors`);

      const diag = sitemapDiag.evaluateDiagnostic({
        robotsResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from('User-agent: *\nAllow: /') }],
        sitemapResponses: [{ name: 'Chrome', statusCode: 200, data: Buffer.from(validXml) }],
        canonicalResult: res,
        requireCanonicalPass: true
      });
      assert.strictEqual(diag.technicalStatus, 'FAIL', `${label}: evaluateDiagnostic must be FAIL`);
      assert.strictEqual(diag.exitCode, 1, `${label}: evaluateDiagnostic exitCode must be 1`);
      assert.ok(!diag.technicalEvidence.includes('0 canonical/hreflang errors'), `${label}: technicalEvidence must not claim 0 errors`);
    };

    // Negative 1: Only passing { totalChecked: 110 } (the exact bug reproduced from prior round)
    assertRejected('1. { totalChecked: 110 } only', {
      auditReportData: { totalChecked: 110 }
    });

    // Negative 2: Missing any required inspection result field
    for (const field of ['schemaVersion', 'scope', 'targetOrigin', 'commitSha', 'generatedAt', 'totalChecked', 'checkedUrls', 'canonicalErrors', 'hreflangErrors']) {
      const r = makeValidReport();
      delete r[field];
      assertRejected(`2. Missing field "${field}"`, { auditReportData: r });
    }

    // Negative 3: Wrong field types, null, NaN, Infinity, negative numbers
    const badTypePayloads = [
      { totalChecked: NaN },
      { totalChecked: Infinity },
      { totalChecked: -10 },
      { totalChecked: 0 },
      { totalChecked: '3' },
      { canonicalErrors: null },
      { canonicalErrors: 0 },
      { canonicalErrors: false },
      { canonicalErrors: '0' },
      { hreflangErrors: undefined },
      { hreflangErrors: null },
      { hreflangErrors: NaN },
      { checkedUrls: null },
      { checkedUrls: 'https://points-miles-calculator.pages.dev/' }
    ];
    badTypePayloads.forEach((override, idx) => {
      assertRejected(`3. Bad type payload #${idx + 1} (${JSON.stringify(override)})`, {
        auditReportData: makeValidReport(override)
      });
    });

    // Negative 4: Wrong target domain (either in targetOrigin or inside checkedUrls)
    assertRejected('4a. Wrong report targetOrigin', {
      auditReportData: makeValidReport({ targetOrigin: 'https://points-miles-calculator.pages.dev.evil.com' })
    });
    assertRejected('4b. Wrong origin inside checkedUrls', {
      auditReportData: makeValidReport({
        checkedUrls: [
          'https://points-miles-calculator.pages.dev/',
          'https://points-miles-calculator.pages.dev/en/',
          'https://points-miles-calculator.pages.dev.evil.com/calculators/points-to-miles-converter/'
        ]
      })
    });

    // Negative 5: Stale report, future report, mismatched commitSha, or local_build scope passed as production
    assertRejected('5a. Stale report (> 1h old)', {
      auditReportData: makeValidReport({ generatedAt: '2026-10-12T00:00:00.000Z' })
    });
    assertRejected('5b. Future report (> 60s ahead)', {
      auditReportData: makeValidReport({ generatedAt: '2026-10-13T08:00:00.000Z' })
    });
    assertRejected('5c. Mismatched commitSha', {
      auditReportData: makeValidReport({ commitSha: 'eef8ce515d1598a8be4ea65ce4d76b5119dad8f1' })
    });
    assertRejected('5d. Missing expectedCommitSha from caller', {
      auditReportData: makeValidReport(),
      expectedCommitSha: null
    });
    assertRejected('5e. Scope mismatch (local_build report used for production)', {
      auditReportData: makeValidReport({ scope: 'local_build' }),
      expectedScope: 'production'
    });
    assertRejected('5f. Direct local _site check attempted when expectedScope is production', {
      siteDir: path.resolve(__dirname, '../_site'),
      expectedScope: 'production'
    });

    // Negative 6: Mismatch between totalChecked and checkedUrls.length
    assertRejected('6. totalChecked (110) !== checkedUrls.length (3)', {
      auditReportData: makeValidReport({ totalChecked: 110 })
    });

    // Negative 7: Duplicate URLs, missing URLs, or wrong URL coverage set
    assertRejected('7a. Duplicate URL in checkedUrls', {
      auditReportData: makeValidReport({
        checkedUrls: [
          'https://points-miles-calculator.pages.dev/',
          'https://points-miles-calculator.pages.dev/',
          'https://points-miles-calculator.pages.dev/en/'
        ]
      })
    });
    assertRejected('7b. Omitted URL from expectedUrls', {
      auditReportData: makeValidReport({
        totalChecked: 2,
        checkedUrls: [
          'https://points-miles-calculator.pages.dev/',
          'https://points-miles-calculator.pages.dev/en/'
        ]
      })
    });
    assertRejected('7c. Different URL substituted in checkedUrls', {
      auditReportData: makeValidReport({
        checkedUrls: [
          'https://points-miles-calculator.pages.dev/',
          'https://points-miles-calculator.pages.dev/en/',
          'https://points-miles-calculator.pages.dev/about/'
        ]
      })
    });

    // Negative 8: Real canonical or hreflang error present
    const realCanonErr = sitemapDiag.verifyCanonicalAndHreflang({
      auditReportData: makeValidReport({
        canonicalErrors: ['Canonical mismatch on /calculators/points-to-miles-converter/']
      }),
      expectedUrls,
      expectedCommitSha: validSha,
      expectedScope: 'production',
      nowMs
    });
    assert.strictEqual(realCanonErr.status, 'FAIL');
    assert.strictEqual(realCanonErr.exitCode, 1);

    const realHreflangErr = sitemapDiag.verifyCanonicalAndHreflang({
      auditReportData: makeValidReport({
        hreflangErrors: ['Missing en alternate on /']
      }),
      expectedUrls,
      expectedCommitSha: validSha,
      expectedScope: 'production',
      nowMs
    });
    assert.strictEqual(realHreflangErr.status, 'FAIL');
    assert.strictEqual(realHreflangErr.exitCode, 1);

    // Negative 9: No check executed ({})
    assertRejected('9. No check executed ({})', {});

    // Positive control: Complete, fresh, matching commit + matching URL set + 0 errors -> PASS
    const validRes = sitemapDiag.verifyCanonicalAndHreflang({
      auditReportData: makeValidReport(),
      expectedUrls,
      expectedCommitSha: validSha,
      expectedScope: 'production',
      nowMs
    });
    assert.strictEqual(validRes.status, 'PASS');
    assert.strictEqual(validRes.exitCode, 0);
    assert.strictEqual(validRes.scope, 'production');
  });
});

test('Phase 9.14: Miles to Dollars Program Selection, Zero-Drift Currency Toggle, and Transfer Pair Multiplier Breakdown', async (t) => {
  const enP2dHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/points-to-dollars/index.html'), 'utf8');
  const zhP2dHtml = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/points-to-dollars/index.html'), 'utf8');

  await t.test('1. EN Points to Dollars: Program selector defaults and meta box', () => {
    const dom = new JSDOM(enP2dHtml, { runScripts: 'dangerously' });
    const doc = dom.window.document;

    const select = doc.getElementById('airlineProgram');
    assert.ok(select, 'airlineProgram select must exist');
    const options = Array.from(select.options).map(o => o.value);
    assert.ok(options.includes('united'));
    assert.ok(options.includes('aeroplan'));
    assert.ok(options.includes('asiamiles'));
    assert.ok(options.includes('avios'));
    assert.ok(options.includes('custom'));

    const cppInput = doc.getElementById('cppValue');
    const programMetaBox = doc.getElementById('programMetaBox');
    assert.ok(programMetaBox, 'programMetaBox container must exist');

    // Default is custom (1.5¢) to preserve existing landing balance calculation
    assert.strictEqual(select.value, 'custom');
    assert.strictEqual(cppInput.value, '1.5');

    // Switch to United -> 1.2¢
    select.value = 'united';
    select.dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(cppInput.value, '1.2');
    assert.ok(programMetaBox.textContent.includes('MileagePlus'));
    assert.ok(programMetaBox.textContent.includes('United'));

    // Switch to Aeroplan -> 1.4¢
    select.value = 'aeroplan';
    select.dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(cppInput.value, '1.4');
    assert.ok(programMetaBox.textContent.includes('Aeroplan'));

    // Switch to Asia Miles -> 1.3¢
    select.value = 'asiamiles';
    select.dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(cppInput.value, '1.3');
    assert.ok(programMetaBox.textContent.includes('Asia Miles') || programMetaBox.textContent.includes('Cathay'));

    // Switch to Avios -> 1.3¢
    select.value = 'avios';
    select.dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(cppInput.value, '1.3');
    assert.ok(programMetaBox.textContent.includes('Avios') || programMetaBox.textContent.includes('British Airways'));

    // Next step links check
    const nextSteps = doc.querySelector('.next-step-box');
    assert.ok(nextSteps, 'next-step-box must exist');
    assert.ok(nextSteps.innerHTML.includes('/en/calculators/cents-per-point/'));
    assert.ok(nextSteps.innerHTML.includes('/en/calculators/points-vs-cash/'));
    assert.ok(nextSteps.innerHTML.includes('/en/calculators/points-to-miles-converter/'));
  });

  await t.test('2. EN Points to Dollars: URL param priority (cpp overrides program default)', () => {
    const dom = new JSDOM(enP2dHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/en/calculators/points-to-dollars/?program=united&cpp=1.8&miles=50000'
    });
    const doc = dom.window.document;
    const cppInput = doc.getElementById('cppValue');
    const dollarVal = doc.getElementById('dollarValue');

    // 50,000 miles @ 1.8¢ = $900 (custom cpp takes priority over United 1.2 default)
    assert.strictEqual(cppInput.value, '1.8');
    assert.strictEqual(dollarVal.textContent, '$900');
  });

  await t.test('3. ZH Points to Dollars: 10 consecutive currency toggles maintain zero drift', () => {
    const dom = new JSDOM(zhP2dHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/points-to-dollars/?miles=50000&cpp=1.2&currency=USD'
    });
    const doc = dom.window.document;
    const currencySelect = doc.getElementById('currency');
    const dollarVal = doc.getElementById('dollarValue');

    // In USD mode: 50,000 @ 1.2¢ = $600
    assert.strictEqual(dollarVal.textContent, '$600');

    // Toggle back and forth 10 times
    for (let i = 0; i < 10; i++) {
      currencySelect.value = 'CNY';
      currencySelect.dispatchEvent(new dom.window.Event('change'));
      // 50,000 @ 1.2¢ * 7.0 = ¥4,200
      assert.strictEqual(dollarVal.textContent, '¥4,200', `CNY drift on iteration ${i}`);

      currencySelect.value = 'USD';
      currencySelect.dispatchEvent(new dom.window.Event('change'));
      assert.strictEqual(dollarVal.textContent, '$600', `USD drift on iteration ${i}`);
    }
  });

  await t.test('4. Standard regression test cases for Points to Dollars', () => {
    // Test 60,000 miles @ 1.2¢ = $720; at FX 7.0 = ¥5,040
    const domEn = new JSDOM(enP2dHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/en/calculators/points-to-dollars/?miles=60000&cpp=1.2'
    });
    assert.strictEqual(domEn.window.document.getElementById('dollarValue').textContent, '$720');

    // In Chinese CNY mode: 1.2¢ is 0.084 元/里 (0.012 * 7.0 = 0.084) -> 60,000 * 0.084 = ¥5,040
    const domZh = new JSDOM(zhP2dHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/points-to-dollars/?miles=60000&cpp=0.084&currency=CNY'
    });
    assert.strictEqual(domZh.window.document.getElementById('dollarValue').textContent, '¥5,040');
  });

  await t.test('5. Transfer Pairs: Multiplier breakdown and calculations in DOM', () => {
    const pairs = [
      { file: 'src/en/transfer/chase-to-united.njk', baseRatio: '1:1', bonus: '0%', mult: '1.00' },
      { file: 'src/transfer/chase-to-united.njk', baseRatio: '1:1', bonus: '0%', mult: '1.00' },
      { file: 'src/en/transfer/amex-to-aeroplan.njk', baseRatio: '1:1', bonus: '0%', mult: '1.00' },
      { file: 'src/transfer/amex-to-aeroplan.njk', baseRatio: '1:1', bonus: '0%', mult: '1.00' },
      { file: 'src/en/transfer/amex-to-cathay-asia-miles.njk', baseRatio: '5:4 (0.80x)', bonus: '0%', mult: '0.80' },
      { file: 'src/transfer/amex-to-cathay-asia-miles.njk', baseRatio: '5:4 (0.80x)', bonus: '0%', mult: '0.80' },
      { file: 'src/en/transfer/capital-one-to-eva-air.njk', baseRatio: '4:3 (0.75x)', bonus: '0%', mult: '0.75' },
      { file: 'src/transfer/capital-one-to-eva-air.njk', baseRatio: '4:3 (0.75x)', bonus: '0%', mult: '0.75' }
    ];

    for (const p of pairs) {
      const htmlPath = path.resolve(__dirname, '../_site', p.file.replace(/^src\//, '').replace(/\.njk$/, '/index.html'));
      const html = fs.readFileSync(htmlPath, 'utf8');
      const dom = new JSDOM(html, { runScripts: 'dangerously' });
      const doc = dom.window.document;

      assert.ok(doc.getElementById('outBaseRatio'), `${p.file} missing outBaseRatio`);
      assert.ok(doc.getElementById('outBonus'), `${p.file} missing outBonus`);
      assert.ok(doc.getElementById('outMultiplier'), `${p.file} missing outMultiplier`);
      assert.ok(doc.querySelector('.next-step-box'), `${p.file} missing next-step-box`);

      assert.strictEqual(doc.getElementById('outBaseRatio').textContent, p.baseRatio);
      assert.strictEqual(doc.getElementById('outBonus').textContent, p.bonus);
      assert.strictEqual(doc.getElementById('outMultiplier').textContent, p.mult);
    }
  });

  await t.test('6. Transfer Pairs: Amex to Aeroplan regression (60,800 + 15% bonus = 69,000 miles)', () => {
    const enAeroplanHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/transfer/amex-to-aeroplan/index.html'), 'utf8');
    const dom = new JSDOM(enAeroplanHtml, { runScripts: 'dangerously' });
    const doc = dom.window.document;

    const ptsInput = doc.getElementById('amexPoints');
    const bonusInput = doc.getElementById('promotionalBonus');

    ptsInput.value = '60800';
    bonusInput.value = '15';
    ptsInput.dispatchEvent(new dom.window.Event('input'));
    bonusInput.dispatchEvent(new dom.window.Event('input'));

    assert.strictEqual(doc.getElementById('outTransferable').textContent, '60,000');
    assert.strictEqual(doc.getElementById('outMiles').textContent, '69,000');
    assert.strictEqual(doc.getElementById('outMultiplier').textContent, '1.15');
    assert.strictEqual(doc.getElementById('outValue').textContent, '$966');
  });

  await t.test('7. Transfer Pairs: Capital One to EVA Air calculation (50,000 pts -> 37,500 miles)', () => {
    const zhEvaHtml = fs.readFileSync(path.resolve(__dirname, '../_site/transfer/capital-one-to-eva-air/index.html'), 'utf8');
    const dom = new JSDOM(zhEvaHtml, { runScripts: 'dangerously' });
    const doc = dom.window.document;

    const ptsInput = doc.getElementById('caponePoints');
    const bonusInput = doc.getElementById('promotionalBonus');

    ptsInput.value = '50000';
    bonusInput.value = '0';
    ptsInput.dispatchEvent(new dom.window.Event('input'));

    assert.strictEqual(doc.getElementById('outTransferable').textContent, '50,000');
    assert.strictEqual(doc.getElementById('outMiles').textContent, '37,500');
    assert.strictEqual(doc.getElementById('outMultiplier').textContent, '0.75');
    assert.strictEqual(doc.getElementById('outValue').textContent, '¥3,675');
  });
});

test('Phase 9.14.1: Precision Roundtrip, State Normalization, Contrast, and Mobile Layout Gatekeeper', async (t) => {
  const zhP2dHtml = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/points-to-dollars/index.html'), 'utf8');
  const enP2dHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/points-to-dollars/index.html'), 'utf8');
  const styleCss = fs.readFileSync(path.resolve(__dirname, '../_site/assets/style.css'), 'utf8');

  await t.test('1. P1: Currency Round-trip Precision (1.234¢ @ fx 7.0 & fx 7.13)', () => {
    const dom = new JSDOM(zhP2dHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/points-to-dollars/?currency=USD&miles=50000&cpp=1.234&fx=7.0'
    });
    const doc = dom.window.document;
    const currSelect = doc.getElementById('currency');
    const cppInput = doc.getElementById('cppValue');
    const dollarVal = doc.getElementById('dollarValue');
    const fxInput = doc.getElementById('fxRate');

    // Initial USD state: 50,000 miles @ 1.234¢ = $617
    assert.strictEqual(currSelect.value, 'USD');
    assert.strictEqual(cppInput.value, '1.234');
    assert.strictEqual(dollarVal.textContent, '$617');

    // Switch to CNY at fx 7.0: 1.234 / 100 * 7.0 = 0.08638元/里; 50,000 * 0.08638 = ¥4,319
    currSelect.value = 'CNY';
    currSelect.dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(cppInput.value, '0.08638', 'CNY cppValue should be exact 0.08638 without truncation');
    assert.strictEqual(dollarVal.textContent, '¥4,319', 'CNY total should be ¥4,319');

    // 10 consecutive toggles between USD and CNY must preserve exact 1.234 and 0.08638
    for (let i = 0; i < 10; i++) {
      currSelect.value = 'USD';
      currSelect.dispatchEvent(new dom.window.Event('change'));
      assert.strictEqual(cppInput.value, '1.234', `Iteration ${i} USD cppValue drift`);
      assert.strictEqual(dollarVal.textContent, '$617', `Iteration ${i} USD dollarValue drift`);

      currSelect.value = 'CNY';
      currSelect.dispatchEvent(new dom.window.Event('change'));
      assert.strictEqual(cppInput.value, '0.08638', `Iteration ${i} CNY cppValue drift`);
      assert.strictEqual(dollarVal.textContent, '¥4,319', `Iteration ${i} CNY dollarValue drift`);
    }

    // Test with fx 7.13: 50,000 @ 1.234¢ * 7.13 = 4399.21 -> ¥4,399
    fxInput.value = '7.13';
    fxInput.dispatchEvent(new dom.window.Event('input'));
    assert.strictEqual(dollarVal.textContent, '¥4,399', 'CNY total at fx 7.13 should be ¥4,399');

    // Switch back to USD must still restore 1.234 and $617
    currSelect.value = 'USD';
    currSelect.dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(cppInput.value, '1.234');
    assert.strictEqual(dollarVal.textContent, '$617');

    // Manual CNY input: user types 0.08638 in CNY mode
    currSelect.value = 'CNY';
    currSelect.dispatchEvent(new dom.window.Event('change'));
    cppInput.value = '0.08638';
    cppInput.dispatchEvent(new dom.window.Event('input'));
    // Switch to USD then back to CNY
    currSelect.value = 'USD';
    currSelect.dispatchEvent(new dom.window.Event('change'));
    currSelect.value = 'CNY';
    currSelect.dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(cppInput.value, '0.08638', 'Manual CNY input must restore exact value');
  });

  await t.test('2. P1: State Normalization & Dropdown Synchronization (United + cpp 1.8)', () => {
    // ZH test
    const domZh = new JSDOM(zhP2dHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/points-to-dollars/?program=united&currency=USD&miles=50000&cpp=1.8'
    });
    const docZh = domZh.window.document;
    assert.strictEqual(docZh.getElementById('airlineProgram').value, 'united');
    assert.strictEqual(docZh.getElementById('cppValue').value, '1.8');
    assert.strictEqual(docZh.getElementById('presetValuation').value, 'custom', 'ZH presetValuation must be custom when cpp=1.8 overrides United default 1.2');
    assert.strictEqual(docZh.getElementById('dollarValue').textContent, '$900');
    assert.strictEqual(docZh.getElementById('metaValuationType').textContent, '用户自定义');

    // EN test
    const domEn = new JSDOM(enP2dHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/en/calculators/points-to-dollars/?program=united&cpp=1.8&miles=50000'
    });
    const docEn = domEn.window.document;
    assert.strictEqual(docEn.getElementById('airlineProgram').value, 'united');
    assert.strictEqual(docEn.getElementById('cppValue').value, '1.8');
    assert.strictEqual(docEn.getElementById('presetValuation').value, 'custom', 'EN presetValuation must be custom when cpp=1.8 overrides United default 1.2');
    assert.strictEqual(docEn.getElementById('dollarValue').textContent, '$900');
    assert.strictEqual(docEn.getElementById('metaValuationType').textContent, 'User Custom');
  });

  await t.test('3. P1: .next-step-box Accessible Link Contrast (>= 4.5:1)', () => {
    assert.ok(styleCss.includes('.next-step-box a'), 'style.css must have explicit rules for .next-step-box a');
    assert.ok(styleCss.includes('#1e3a8a') || styleCss.includes('rgb(30, 58, 138)'), 'Must use accessible deep blue for links');
  });

  await t.test('4. P2: Mobile First-Screen Flow & DOM Ordering', () => {
    // Both ZH and EN DOMs: totalPoints is placed ahead of ticket, and details is collapsible
    const domZh = new JSDOM(zhP2dHtml);
    const docZh = domZh.window.document;
    const detailsZh = docZh.getElementById('programMetaDetails');
    const totalPointsZh = docZh.getElementById('totalPoints');
    const ticketZh = docZh.querySelector('.ticket');

    assert.ok(detailsZh, 'ZH has collapsible programMetaDetails');
    assert.ok(!detailsZh.hasAttribute('open'), 'ZH programMetaDetails is closed by default to save mobile viewport space');
    assert.ok(totalPointsZh, 'ZH has totalPoints input');
    assert.ok(ticketZh, 'ZH has ticket');

    // DOM order check: totalPoints precedes ticket
    const zhNodes = Array.from(docZh.querySelectorAll('#airlineProgram, #programMetaDetails, #totalPoints, .ticket'));
    const zhIdxProg = zhNodes.findIndex(el => el.id === 'airlineProgram');
    const zhIdxMeta = zhNodes.findIndex(el => el.id === 'programMetaDetails');
    const zhIdxPts = zhNodes.findIndex(el => el.id === 'totalPoints');
    const zhIdxTkt = zhNodes.findIndex(el => el.classList.contains('ticket'));

    assert.ok(zhIdxProg < zhIdxMeta && zhIdxMeta < zhIdxPts && zhIdxPts < zhIdxTkt, 'ZH element order: airlineProgram -> details -> totalPoints -> ticket');

    // EN check
    const domEn = new JSDOM(enP2dHtml);
    const docEn = domEn.window.document;
    const detailsEn = docEn.getElementById('programMetaDetails');
    const totalPointsEn = docEn.getElementById('totalPoints');
    const ticketEn = docEn.querySelector('.ticket');

    assert.ok(detailsEn, 'EN has collapsible programMetaDetails');
    assert.ok(!detailsEn.hasAttribute('open'), 'EN programMetaDetails is closed by default');
    assert.ok(totalPointsEn, 'EN has totalPoints input');

    const enNodes = Array.from(docEn.querySelectorAll('#airlineProgram, #programMetaDetails, #totalPoints, .ticket'));
    const enIdxProg = enNodes.findIndex(el => el.id === 'airlineProgram');
    const enIdxMeta = enNodes.findIndex(el => el.id === 'programMetaDetails');
    const enIdxPts = enNodes.findIndex(el => el.id === 'totalPoints');
    const enIdxTkt = enNodes.findIndex(el => el.classList.contains('ticket'));

    assert.ok(enIdxProg < enIdxMeta && enIdxMeta < enIdxPts && enIdxPts < enIdxTkt, 'EN element order: airlineProgram -> details -> totalPoints -> ticket');

    // CSS check for iOS auto-zoom prevention (>= 16px)
    assert.ok(styleCss.includes('font-size: 16px') || styleCss.includes('font-size:16px'), 'Mobile styles must include font-size: 16px for input/select');
  });
});

test('Phase 9.14.2: Program Meta Component Contrast & Canonical Unit Share State Gatekeeper', async (t) => {
  const zhP2dHtml = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/points-to-dollars/index.html'), 'utf8');
  const enP2dHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/points-to-dollars/index.html'), 'utf8');
  const styleCss = fs.readFileSync(path.resolve(__dirname, '../_site/assets/style.css'), 'utf8');

  await t.test('1. P1: Component-level contrast rules in CSS and DOM attributes', () => {
    // 1. Program summary strip & summary text on dark bg (#0E1A2B)
    assert.ok(
      styleCss.includes('#programSummaryStrip') || styleCss.includes('.program-summary-strip'),
      'style.css must have dedicated component rule for #programSummaryStrip'
    );
    assert.ok(
      styleCss.includes('#programMetaDetails summary') || styleCss.includes('.program-meta-details summary') || styleCss.includes('#programMetaDetails > summary'),
      'style.css must style summary trigger for dark background'
    );

    // 2. Meta source link on light bg (#F8FAFC) must use accessible deep blue
    assert.ok(
      styleCss.includes('#metaSourceLink') || styleCss.includes('.program-meta-box a'),
      'style.css must override link color for #metaSourceLink inside light meta box'
    );

    // 3. Disclaimer inside light meta box must not use light slate (#94A3B8)
    assert.ok(
      styleCss.includes('.program-meta-disclaimer') || styleCss.includes('#programMetaBox .disclaimer'),
      'style.css must define readable disclaimer color for light meta box'
    );
  });

  await t.test('2. P2: Case A - USD-based Valuation Share State Roundtrip across Fx Changes', () => {
    // 1. Start original page: 50,000 miles, USD 1.234 cpp, fx 7.13, then switch to CNY
    const origDom = new JSDOM(zhP2dHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/points-to-dollars/?currency=USD&miles=50000&cpp=1.234&fx=7.13'
    });
    const origDoc = origDom.window.document;
    const origCurr = origDoc.getElementById('currency');
    const origFx = origDoc.getElementById('fxRate');
    const origCpp = origDoc.getElementById('cppValue');
    const origVal = origDoc.getElementById('dollarValue');

    // Switch display currency to CNY
    origCurr.value = 'CNY';
    origCurr.dispatchEvent(new origDom.window.Event('change'));
    assert.strictEqual(origVal.textContent, '¥4,399');

    // Trigger share button to get share URL
    let generatedShareUrl = null;
    origDom.window.navigator.clipboard = {
      writeText: async (text) => { generatedShareUrl = text; }
    };
    origDoc.getElementById('btnShare').click();
    assert.ok(generatedShareUrl, 'Share button must generate URL');

    const shareUrlObj = new URL(generatedShareUrl);
    assert.strictEqual(shareUrlObj.searchParams.get('stateVersion'), '2', 'Share URL must use stateVersion=2');
    assert.strictEqual(shareUrlObj.searchParams.get('valuationSourceUnit'), 'USD_CENTS_PER_MILE', 'Must preserve USD_CENTS_PER_MILE');
    assert.strictEqual(shareUrlObj.searchParams.get('valuationSourceValue'), '1.234', 'Must preserve original 1.234 valuation');
    assert.strictEqual(shareUrlObj.searchParams.get('currency'), 'CNY', 'Display currency must be CNY');
    assert.strictEqual(shareUrlObj.searchParams.get('fx'), '7.13');

    // 2. Open share URL in a completely fresh JSDOM instance
    const shareDom = new JSDOM(zhP2dHtml, {
      runScripts: 'dangerously',
      url: generatedShareUrl
    });
    const shareDoc = shareDom.window.document;
    const shareCurr = shareDoc.getElementById('currency');
    const shareFx = shareDoc.getElementById('fxRate');
    const shareCpp = shareDoc.getElementById('cppValue');
    const shareVal = shareDoc.getElementById('dollarValue');

    // Both pages initially identical in CNY mode
    assert.strictEqual(shareCurr.value, 'CNY');
    assert.strictEqual(shareCpp.value, origCpp.value);
    assert.strictEqual(shareVal.textContent, '¥4,399');

    // 3. Change fx to 7.0 on BOTH pages
    origFx.value = '7.0';
    origFx.dispatchEvent(new origDom.window.Event('input'));
    shareFx.value = '7.0';
    shareFx.dispatchEvent(new shareDom.window.Event('input'));

    // Both pages must update CNY to 0.08638 and ¥4,319
    assert.strictEqual(origCpp.value, '0.08638');
    assert.strictEqual(origVal.textContent, '¥4,319');
    assert.strictEqual(shareCpp.value, '0.08638', 'Share page must recalculate CNY cpp to 0.08638 when fx changes to 7');
    assert.strictEqual(shareVal.textContent, '¥4,319', 'Share page must recalculate total to ¥4,319 when fx changes to 7');

    // 4. Switch BOTH pages to USD
    origCurr.value = 'USD';
    origCurr.dispatchEvent(new origDom.window.Event('change'));
    shareCurr.value = 'USD';
    shareCurr.dispatchEvent(new shareDom.window.Event('change'));

    assert.strictEqual(origCpp.value, '1.234');
    assert.strictEqual(origVal.textContent, '$617');
    assert.strictEqual(shareCpp.value, '1.234', 'Share page must restore exact 1.234 in USD');
    assert.strictEqual(shareVal.textContent, '$617', 'Share page must restore exact $617 in USD');
  });

  await t.test('3. P2: Case B - CNY-based Manual Valuation Share State Roundtrip across Fx Changes', () => {
    // 1. Start page in CNY mode: user types 0.123元/里, 50,000 miles, fx 7.0
    const origDom = new JSDOM(zhP2dHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/points-to-dollars/?currency=CNY&miles=50000&fx=7.0'
    });
    const origDoc = origDom.window.document;
    const origCurr = origDoc.getElementById('currency');
    const origFx = origDoc.getElementById('fxRate');
    const origCpp = origDoc.getElementById('cppValue');
    const origVal = origDoc.getElementById('dollarValue');

    // User types 0.123 in CNY mode
    origCpp.value = '0.123';
    origCpp.dispatchEvent(new origDom.window.Event('input'));
    assert.strictEqual(origVal.textContent, '¥6,150');

    // User switches to USD
    origCurr.value = 'USD';
    origCurr.dispatchEvent(new origDom.window.Event('change'));
    // In USD mode: 0.123 / 7 * 100 = 1.7571428... -> total: 50,000 * 0.123 / 7 = $879
    assert.strictEqual(origVal.textContent, '$879');

    // Share link from USD view
    let generatedShareUrl = null;
    origDom.window.navigator.clipboard = {
      writeText: async (text) => { generatedShareUrl = text; }
    };
    origDoc.getElementById('btnShare').click();

    const shareUrlObj = new URL(generatedShareUrl);
    assert.strictEqual(shareUrlObj.searchParams.get('stateVersion'), '2');
    assert.strictEqual(shareUrlObj.searchParams.get('valuationSourceUnit'), 'CNY_PER_MILE');
    assert.strictEqual(shareUrlObj.searchParams.get('valuationSourceValue'), '0.123');
    assert.strictEqual(shareUrlObj.searchParams.get('currency'), 'USD');

    // Open in fresh JSDOM
    const shareDom = new JSDOM(zhP2dHtml, {
      runScripts: 'dangerously',
      url: generatedShareUrl
    });
    const shareDoc = shareDom.window.document;
    const shareCurr = shareDoc.getElementById('currency');
    const shareFx = shareDoc.getElementById('fxRate');
    const shareCpp = shareDoc.getElementById('cppValue');
    const shareVal = shareDoc.getElementById('dollarValue');

    assert.strictEqual(shareCurr.value, 'USD');
    assert.strictEqual(shareVal.textContent, '$879');

    // Switch both pages back to CNY
    origCurr.value = 'CNY';
    origCurr.dispatchEvent(new origDom.window.Event('change'));
    shareCurr.value = 'CNY';
    shareCurr.dispatchEvent(new shareDom.window.Event('change'));

    assert.strictEqual(origCpp.value, '0.123');
    assert.strictEqual(origVal.textContent, '¥6,150');
    assert.strictEqual(shareCpp.value, '0.123', 'CNY original valuation must restore exact 0.123');
    assert.strictEqual(shareVal.textContent, '¥6,150');

    // Modify fx to 7.2 while in CNY mode: the CNY valuation must stay 0.123!
    origFx.value = '7.2';
    origFx.dispatchEvent(new origDom.window.Event('input'));
    shareFx.value = '7.2';
    shareFx.dispatchEvent(new shareDom.window.Event('input'));

    assert.strictEqual(origCpp.value, '0.123');
    assert.strictEqual(origVal.textContent, '¥6,150');
    assert.strictEqual(shareCpp.value, '0.123', 'CNY-based original valuation must not change when fx changes');
    assert.strictEqual(shareVal.textContent, '¥6,150');
  });

  await t.test('4. P2: Backward compatibility with legacy URLs & safety', () => {
    // Legacy USD URL without stateVersion
    const legacyDom1 = new JSDOM(zhP2dHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/points-to-dollars/?currency=USD&miles=50000&cpp=1.234'
    });
    assert.strictEqual(legacyDom1.window.document.getElementById('dollarValue').textContent, '$617');

    // Legacy EN URL with program override
    const legacyDom2 = new JSDOM(enP2dHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/en/calculators/points-to-dollars/?program=united&miles=50000&cpp=1.8'
    });
    assert.strictEqual(legacyDom2.window.document.getElementById('presetValuation').value, 'custom');
    assert.strictEqual(legacyDom2.window.document.getElementById('dollarValue').textContent, '$900');

    // Corrupted params
    const corruptDom = new JSDOM(zhP2dHtml, {
      runScripts: 'dangerously',
      url: 'http://localhost/calculators/points-to-dollars/?stateVersion=999&valuationSourceUnit=UNKNOWN&valuationSourceValue=INVALID&miles=-500'
    });
    const corruptVal = corruptDom.window.document.getElementById('dollarValue').textContent;
    assert.ok(!corruptVal.includes('NaN') && !corruptVal.includes('Infinity'), 'Corrupt params must not display NaN/Infinity');
  });
});

test('Audit Follow-up Gatekeeper: CPP Guide Rounding & Formula Alignment, Non-Sticky Nav, Bio Sync & CN Parity', async (t) => {
  const fs = require('fs');
  const path = require('path');
  const { JSDOM } = require('jsdom');

  await t.test('1. U1 & U2: EN/ZH CPP guides use 7.67 rounding and align formulas with calculators', () => {
    const enGuide = fs.readFileSync(path.resolve(__dirname, '../_site/en/guides/how-to-calculate-point-value/index.html'), 'utf8');
    const zhGuide = fs.readFileSync(path.resolve(__dirname, '../_site/guides/how-to-calculate-point-value/index.html'), 'utf8');

    assert.ok(enGuide.includes('7.67¢'), 'EN guide must use 7.67¢');
    assert.ok(!enGuide.includes('7.66¢'), 'EN guide must not contain 7.66¢');
    assert.ok(enGuide.includes('7.83¢'), 'EN guide must show Standard Net CPP (7.83¢)');
    assert.ok(enGuide.includes('/en/calculators/cents-per-point/'), 'EN guide must link to CPP Calculator');
    assert.ok(enGuide.includes('/en/calculators/points-vs-cash/'), 'EN guide must link to Points vs Cash Calculator');

    assert.ok(zhGuide.includes('7.67'), 'ZH guide must use 7.67');
    assert.ok(!zhGuide.includes('7.6 Cents'), 'ZH guide must not contain truncated 7.6 Cents');
    assert.ok(zhGuide.includes('7.83'), 'ZH guide must show Standard Net CPP (7.83)');
    assert.ok(zhGuide.includes('/calculators/cents-per-point/'), 'ZH guide must link to CPP Calculator');
    assert.ok(zhGuide.includes('/calculators/points-vs-cash/'), 'ZH guide must link to Points vs Cash Calculator');
  });

  await t.test('2. U3: .site-nav in style.css does not use sticky/fixed positioning', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../src/assets/style.css'), 'utf8');
    const match = css.match(/\.site-nav\s*\{[\s\S]*?\}/);
    assert.ok(match, '.site-nav block must exist in style.css');
    assert.ok(!/position\s*:\s*(sticky|fixed)/.test(match[0]), '.site-nav must not be sticky or fixed');
  });

  await t.test('3. Bio alignment, monthly cadence, and expanded CN blog/methodology/CPP/Amex parity', () => {
    const zhAbout = fs.readFileSync(path.resolve(__dirname, '../_site/about/index.html'), 'utf8');
    const zhContact = fs.readFileSync(path.resolve(__dirname, '../_site/contact/index.html'), 'utf8');
    const enAbout = fs.readFileSync(path.resolve(__dirname, '../_site/en/about/index.html'), 'utf8');
    const zhBlog = fs.readFileSync(path.resolve(__dirname, '../_site/blog/index.html'), 'utf8');
    const zhMeth = fs.readFileSync(path.resolve(__dirname, '../_site/methodology/index.html'), 'utf8');
    const zhCpp = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/cents-per-point/index.html'), 'utf8');
    const zhAmex = fs.readFileSync(path.resolve(__dirname, '../_site/values/amex-membership-rewards/index.html'), 'utf8');

    assert.ok(zhAbout.includes('软件工程师') && zhAbout.includes('独立软件开发者'), 'ZH About must include matching developer bio');
    assert.ok(zhAbout.includes('按月'), 'ZH About must mention monthly update cadence');
    assert.ok(enAbout.includes('monthly basis'), 'EN About must mention monthly update cadence');
    assert.ok(zhContact.includes('软件开发者') && zhContact.includes('mayday0064@gmail.com'), 'ZH Contact must include matching bio and email');

    const blogDom = new JSDOM(zhBlog);
    assert.ok(blogDom.window.document.querySelector('.callout'), 'ZH Blog index must include intro callout');
    assert.ok(blogDom.window.document.querySelectorAll('.reads .item p').length >= 3, 'ZH Blog index items must have summary paragraphs');

    assert.ok(zhMeth.includes('/calculators/cents-per-point/') && zhMeth.includes('Points Boost'), 'ZH Methodology must include calculators and aligned Chase Points Boost policy');
    assert.ok(!zhMeth.includes('1.5 美分/点保底'), 'ZH Methodology must not reintroduce legacy 1.5c Chase portal floor');
    assert.ok(zhCpp.includes('worked-examples-grid') && zhCpp.includes('实际兑换 CPP vs. 个人预估估值'), 'ZH CPP page must include worked examples and distinction section');
    assert.ok(zhAmex.includes('常见 Amex MR 积分余额估值对照表') && zhAmex.includes('Amex 积分兑换四步决策流程'), 'ZH Amex page must include balance table and 4-step decision flow');
  });

  await t.test('4. N1: .perf::after uses top/bottom notches and .stub rounds outer edges (no center overlay bar)', () => {
    const css = fs.readFileSync(path.resolve(__dirname, '../src/assets/style.css'), 'utf8');
    const stubMatch = css.match(/\.stub\s*\{[\s\S]*?\}/);
    const perfAfterMatch = css.match(/\.perf::after\s*\{[\s\S]*?\}/);
    assert.ok(stubMatch && stubMatch[0].includes('border-radius: 0 7px 7px 0;'), '.stub must round outer right corners on desktop');
    assert.ok(perfAfterMatch, '.perf::after rule must exist');
    assert.ok(!perfAfterMatch[0].includes('radial-gradient(circle at center, transparent'), '.perf::after must not render broken center-hole bar');
    assert.ok(perfAfterMatch[0].includes('calc(100% - 8px)'), '.perf::after must render top and bottom semicircular notches');
  });

  await t.test('5. Phase 1.4: Tightened Chinese calculator titles/H1s use airline/credit-card loyalty terms and no TW/HK terms', () => {
    const p2dZh = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/points-to-dollars/index.html'), 'utf8');
    const pvcZh = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/points-vs-cash/index.html'), 'utf8');
    const tripZh = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/trip-cost-after-points/index.html'), 'utf8');
    const capOneEn = fs.readFileSync(path.resolve(__dirname, '../_site/en/values/capital-one-miles/index.html'), 'utf8');

    const p2dDom = new JSDOM(p2dZh);
    assert.strictEqual(p2dDom.window.document.title, '航空里程与信用卡积分价值计算器 | 积分值多少钱 | 里程账');
    assert.strictEqual(p2dDom.window.document.querySelector('h1').textContent.trim(), '航空里程与信用卡积分价值计算器');

    const pvcDom = new JSDOM(pvcZh);
    assert.strictEqual(pvcDom.window.document.title, '航空里程与现金决策计算器 | 该用航空里程换机票还是直接买票？ | 里程账');
    assert.strictEqual(pvcDom.window.document.querySelector('h1').textContent.trim(), '航空里程与现金兑换决策计算器');

    const tripDom = new JSDOM(tripZh);
    assert.strictEqual(tripDom.window.document.title, '航空里程与积分旅行预算计算器｜用航空里程和酒店积分后还要花多少钱？ | 里程账');
    assert.strictEqual(tripDom.window.document.querySelector('h1').textContent.trim(), '航空里程与积分抵扣后的旅行成本计算器');

    for (const html of [p2dZh, pvcZh, tripZh]) {
      assert.ok(!/哩程|里數/.test(html), 'Simplified Chinese pages must not contain TW/HK terms (哩程/里數)');
    }
    assert.ok(!capOneEn.includes('<p class="lead">Capital One Miles is the flexible rewards currency earned on Venture cards.'), 'Capital One EN page must not duplicate opening paragraph');
    assert.ok(capOneEn.includes('75,000-mile EVA award requires <strong>100,000 Capital One miles</strong>'), 'Capital One EN page must include concrete 4:3 EVA transfer example');
  });
});

test('Phase 2026-11-25 Gatekeeper: Rewritten EN Calculator Titles/Descriptions, Chase-to-Hyatt EN Page & Contextual Transfer Links', async (t) => {
  const fs = require('fs');
  const path = require('path');
  const { JSDOM } = require('jsdom');

  await t.test('1. Item 2: Transfer Bonus & Points to Miles Converter EN titles (<60 chars) & descriptions match 2026-11-25 spec', () => {
    const tbHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/transfer-bonus/index.html'), 'utf8');
    const convHtml = fs.readFileSync(path.resolve(__dirname, '../_site/en/calculators/points-to-miles-converter/index.html'), 'utf8');
    const tbDoc = new JSDOM(tbHtml).window.document;
    const convDoc = new JSDOM(convHtml).window.document;

    assert.strictEqual(tbDoc.title, 'Transfer Bonus Calculator 2026 — Points for Target Miles');
    assert.ok(tbDoc.title.length < 60, `transfer-bonus title length ${tbDoc.title.length} must be < 60`);
    assert.strictEqual(
      tbDoc.querySelector('meta[name="description"]').content,
      'See exactly how many points you need to reach your target airline miles with a 15%, 20% or 30% transfer bonus. Instant, free, no sign-up.'
    );

    assert.strictEqual(convDoc.title, "Points to Miles Converter 2026 — Exact Miles You'll Get");
    assert.ok(convDoc.title.length < 60, `converter title length ${convDoc.title.length} must be < 60`);
    assert.strictEqual(
      convDoc.querySelector('meta[name="description"]').content,
      "Convert bank points to airline miles with official transfer ratios and increments. See the exact miles you'll receive before you transfer."
    );
  });

  await t.test('2. Item 5: English-only /en/transfer/chase-to-hyatt/ tags, sitemap, 2026 card ratios & JS math verification', () => {
    const hyattTransferPath = path.resolve(__dirname, '../_site/en/transfer/chase-to-hyatt/index.html');
    assert.ok(fs.existsSync(hyattTransferPath), '/en/transfer/chase-to-hyatt/ must be built');
    assert.ok(!fs.existsSync(path.resolve(__dirname, '../_site/transfer/chase-to-hyatt/index.html')), 'ZH chase-to-hyatt must NOT exist per plan');

    const html = fs.readFileSync(hyattTransferPath, 'utf8');
    const dom = new JSDOM(html, { runScripts: 'dangerously', url: 'https://points-miles-calculator.pages.dev/en/transfer/chase-to-hyatt/' });
    const doc = dom.window.document;

    assert.strictEqual(doc.title, 'Chase to Hyatt Transfer: Ratio, Value & Calculator');
    assert.strictEqual(doc.documentElement.getAttribute('lang'), 'en');
    assert.strictEqual(doc.querySelector('link[rel="canonical"]').getAttribute('href'), 'https://points-miles-calculator.pages.dev/en/transfer/chase-to-hyatt/');
    assert.strictEqual(doc.querySelector('link[hreflang="zh-CN"]'), null, 'englishOnly page must not emit 404 zh-CN hreflang');
    assert.ok(doc.querySelector('link[hreflang="en"]'), 'Missing en hreflang');
    assert.ok(doc.querySelector('link[hreflang="x-default"]'), 'Missing x-default hreflang');
    assert.ok(html.includes('November 25, 2026'), 'Must include fact-check date');

    // Default: Reserve 1:1 with 50,000 Chase pts -> 50,000 Hyatt pts ($750 @ 1.5¢)
    assert.strictEqual(doc.getElementById('outTransferable').textContent, '50,000');
    assert.strictEqual(doc.getElementById('outHyattPoints').textContent, '50,000');
    assert.strictEqual(doc.getElementById('outValue').textContent, '$750');
    assert.strictEqual(doc.getElementById('outBaseRatio').textContent, '1:1');

    // Switch to Sapphire Preferred 4:3 with 50,000 pts -> 37,500 Hyatt pts ($563)
    const tier = doc.getElementById('chaseCardTier');
    tier.value = '0.75';
    tier.dispatchEvent(new dom.window.Event('change'));
    assert.strictEqual(doc.getElementById('outHyattPoints').textContent, '37,500');
    assert.strictEqual(doc.getElementById('outValue').textContent, '$563');
    assert.strictEqual(doc.getElementById('outBaseRatio').textContent, '4:3');

    // 52,400 Chase pts on Preferred 4:3 -> 52,000 transferable, 400 remainder, 39,000 Hyatt pts
    const pts = doc.getElementById('chasePoints');
    pts.value = '52400';
    pts.dispatchEvent(new dom.window.Event('input'));
    assert.strictEqual(doc.getElementById('outTransferable').textContent, '52,000');
    assert.strictEqual(doc.getElementById('outHyattPoints').textContent, '39,000');
    assert.ok(doc.getElementById('outNote').textContent.includes('400 points remain'));

    const sitemap = fs.readFileSync(path.resolve(__dirname, '../_site/sitemap.xml'), 'utf8');
    const urls = Array.from(sitemap.matchAll(/<loc>(.*?)<\/loc>/g)).map(m => m[1]);
    assert.strictEqual(urls.length, 119, 'Sitemap must have 119 URLs (118 + EN avios-calculator added 2026-12-12)');
    assert.ok(urls.includes('https://points-miles-calculator.pages.dev/en/transfer/chase-to-hyatt/'));
  });

  await t.test('3. Item 3 & 5: Indexed & clicked pages include contextual links to transfer pages and chase-to-hyatt', () => {
    const indexedEnPages = [
      '../_site/index.html',
      '../_site/en/calculators/hotel-points-vs-cash/index.html',
      '../_site/en/calculators/cents-per-point/index.html',
      '../_site/en/calculators/transfer-bonus/index.html',
      '../_site/en/calculators/points-to-miles-converter/index.html',
      '../_site/en/values/chase-ultimate-rewards/index.html',
      '../_site/en/values/hyatt-points/index.html',
      '../_site/en/guides/how-to-calculate-point-value/index.html'
    ];
    for (const rel of indexedEnPages) {
      const content = fs.readFileSync(path.resolve(__dirname, rel), 'utf8');
      assert.ok(content.includes('/en/transfer/chase-to-hyatt/'), `${rel} must link to /en/transfer/chase-to-hyatt/`);
    }
    const zhHotel = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/hotel-points-vs-cash/index.html'), 'utf8');
    const zhCpp = fs.readFileSync(path.resolve(__dirname, '../_site/calculators/cents-per-point/index.html'), 'utf8');
    assert.ok(zhHotel.includes('/transfer/chase-to-united/'), 'ZH hotel calculator must link to transfer page');
    assert.ok(zhCpp.includes('/transfer/chase-to-united/') && zhCpp.includes('/transfer/amex-to-aeroplan/'), 'ZH CPP calculator must link to transfer pages');
  });
});






