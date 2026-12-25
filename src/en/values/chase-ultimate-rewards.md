---
layout: base.njk
title: Chase Ultimate Rewards (UR) Points Value Guide
seoTitle: "Chase Points Value: How Much Are UR Points Worth?"
description: Estimate Chase Ultimate Rewards points value by redemption method, including cash back, Chase Travel, Points Boost and transfer partners.
schemaType: Article
datePublished: "2026-08-14"
eyebrow: Valuations
breadcrumbs:
  - name: Points Valuations
    url: /en/values/
  - name: Chase UR
---
<h1>Chase Ultimate Rewards (UR) Points Value Guide</h1>
<p class="lead">Chase Ultimate Rewards (UR) is one of the most versatile and valuable credit card point currencies. Its unique structure means that the value of your points is heavily dependent on which specific Chase credit card you hold and which redemption path you choose.</p>

<div class="direct-answer">
  Chase Ultimate Rewards points do not have a single fixed value. Your realized return varies by card product, redemption channel, eligible Points Boost promotion, live transfer partner ratio, and award seat availability. Baseline cash-back redemptions yield 1.0¢ each, while eligible travel bookings and partner transfers may unlock higher value. Cardholders should always verify current rates directly in their account before redeeming.
</div>

<p class="cta-banner">
  💡 <strong>Have an existing Chase points balance?</strong> Use our <a href="/en/calculators/points-to-dollars/">Miles to Dollars Calculator</a> to instantly convert your points into estimated dollar purchasing power.
</p>

{% set chaseRows = [
  {
    method: "Cash Back",
    valueType: "Cash-equivalent baseline (typically 1.0¢)",
    verify: "Check current account terms and eligible statement credit or direct deposit options."
  },
  {
    method: "Chase Travel",
    valueType: "Portal-based value (1.0¢ base)",
    verify: "Verify card tier, live portal pricing, and specific ticket or hotel rules."
  },
  {
    method: "Points Boost",
    valueType: "Conditional enhanced value (up to 1.5¢–2.0¢)",
    verify: "Confirm eligible rotating promotions in your portal; not all bookings or itineraries qualify."
  },
  {
    method: "Transfer Partners",
    valueType: "Redemption-dependent (variable)",
    verify: "Confirm the live transfer ratio in your rewards portal. Ratios may depend on the eligible Chase card, partner, account transition rules, and effective date; for example, some eligible cards use a 4:3 Hyatt ratio while many other partners remain 1:1."
  }
] %}

<div class="chase-table-desktop">
  <div class="responsive-table-wrapper" style="margin: 20px 0;">
    <table class="responsive-table">
      <thead>
        <tr>
          <th style="text-align: left;">Redemption Method</th>
          <th>Value Type</th>
          <th>What to Verify</th>
        </tr>
      </thead>
      <tbody>
        {% for row in chaseRows %}
        <tr>
          <td style="text-align: left; font-weight: 600;">{{ row.method }}</td>
          <td>{{ row.valueType }}</td>
          <td>{{ row.verify }}</td>
        </tr>
        {% endfor %}
      </tbody>
    </table>
  </div>
</div>

<div class="chase-cards-mobile">
  {% for row in chaseRows %}
  <div class="chase-card">
    <div class="chase-card-header">
      <span class="chase-card-title">{{ row.method }}</span>
    </div>
    <div class="chase-card-row">
      <span class="chase-card-label">Value Type:</span>
      <span class="chase-card-value">{{ row.valueType }}</span>
    </div>
    <div class="chase-card-row">
      <span class="chase-card-label">What to Verify:</span>
      <span class="chase-card-value">{{ row.verify }}</span>
    </div>
  </div>
  {% endfor %}
</div>

<h2>How Your Card Product Impacts Value (Updated for 2026)</h2>
<p>Historically, Chase offered flat multipliers across all travel booked in the portal. However, Chase's official rules have evolved. The base redemption value in Chase Travel is now typically <strong>1.0¢ per point</strong>, with dynamic <strong>Points Boost</strong> offers applying only to eligible, rotating hotel and flight bookings.</p>
<ul>
  <li><strong>Chase Sapphire Reserve®</strong>: Eligible Points Boost offers can increase the value of your points up to <strong>2.0¢</strong> each.</li>
  <li><strong>Chase Sapphire Preferred® & Ink Business Preferred®</strong>: Eligible Points Boost offers can increase value up to <strong>1.5¢</strong> each.</li>
  <li><strong>Grandfathered/Transition Accounts</strong>: Some older accounts or specific redemption categories may temporarily retain legacy 1.5¢/1.25¢ redemption rates, but this is no longer universal for all cardholders.</li>
  <li><strong>Chase Freedom® Family</strong>: On their own, these cards offer a base <strong>1.0¢</strong> per point (cash back). You can combine points with a premium Sapphire or Ink card to access Points Boosts and transfer partners.</li>
</ul>
<p>Our baseline value for Chase Ultimate Rewards is <strong>1.5¢ per point</strong>. Third-party editorial valuations (OMAAT 1.7¢, TPG 2.1¢ as of December 2026) assume strong transfer redemptions; your actual baseline depends on current Points Boost offers and transfer opportunities.</p>

<h2>The Chase Redemption Decision Flow</h2>
<p>To maximize your Chase Ultimate Rewards, you have three distinct redemption paths. You should always compare them before booking:</p>
<ol>
  <li><strong>The Cash Equivalent (1.0¢)</strong>: Redeeming for statement credits or direct deposit cash back provides a floor value of 1.0¢ per point. This establishes a baseline against which all other redemptions must be measured.</li>
  <li><strong>The Chase Travel Portal &amp; Points Boost (1.0¢–2.0¢)</strong>: Before transferring points to an airline or hotel partner, check the cash price in the Chase Travel portal. If your card has an active Points Boost promotion (such as 1.5¢ or 2.0¢ per point on selected premium hotels or flights), booking directly through the portal can cost fewer points than partner award charts without requiring award seat availability. Use our <a href="/en/calculators/points-vs-cash/">Points vs Cash Calculator</a> to test whether portal booking beats partner transfer.</li>
  <li><strong>Airline &amp; Hotel Transfer Partners (Two-Step Valuation)</strong>: Transferring to partners like <a href="/en/transfer/chase-to-united/">United MileagePlus (Chase to United Calculator)</a>, Air France/KLM Flying Blue, or <a href="/en/values/hyatt-points/">World of Hyatt</a> can unlock substantial upside for premium cabin awards or luxury stays. Evaluating a transfer involves two steps:
    <ul>
      <li><strong>Step 1 (Transfer Ratio)</strong>: Check how many partner miles/points your Chase points yield. Confirm the live transfer ratio in your rewards portal. Ratios may depend on the eligible Chase card, partner, account transition rules, and effective date; for example, some eligible cards use a 4:3 Hyatt ratio while many other partners remain 1:1. Use our <a href="/en/calculators/points-to-miles-converter/">Points to Miles Converter</a> to model conversions.</li>
      <li><strong>Step 2 (Partner Redemption CPP)</strong>: Determine the true value per partner point by dividing cash savings by required miles with our <a href="/en/calculators/cents-per-point/">Cents Per Point (CPP) Calculator</a>. Your effective Chase point value equals: <code>(Transfer Ratio) × (Partner CPP)</code>. If this exceeds your portal or cash baseline, transferring delivers superior value.</li>
    </ul>
  </li>
</ol>

<div class="next-step-box" style="margin-top: 20px; padding: 14px 16px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 6px; font-size: 0.9rem; line-height: 1.5;">
  <strong style="color: #0f172a; display: block; margin-bottom: 6px;">Next Steps for Chase UR Cardholders:</strong>
  <ul style="margin: 0; padding-left: 20px; color: #475569;">
    <li><strong>Model Chase to Hyatt transfers:</strong> <a href="/en/transfer/chase-to-hyatt/">Use Chase to Hyatt Transfer Calculator (1:1 Reserve vs. 4:3 Preferred) →</a></li>
    <li><strong>Model Chase to United transfers:</strong> <a href="/en/transfer/chase-to-united/">Use Chase to United Transfer Calculator →</a></li>
    <li><strong>Compare cash tickets vs points booking:</strong> <a href="/en/calculators/points-vs-cash/">Use Points vs Cash Calculator →</a></li>
    <li><strong>Verify award seat CPP value:</strong> <a href="/en/calculators/cents-per-point/">Use Cents Per Point (CPP) Calculator →</a></li>
    <li><strong>Estimate points dollar balance:</strong> <a href="/en/calculators/points-to-dollars/">Use Miles to Dollars Calculator →</a></li>
  </ul>
</div>

<p style="margin-top: 1.5rem;">For a detailed breakdown of how this ecosystem compares to its main competitor, read our guide on <a href="/en/compare/capital-one-vs-chase/">Capital One Miles vs Chase Ultimate Rewards</a>.</p>

<h2>Worked Example 1: One Hyatt Night, Two Chase Cards</h2>
<p><em>Illustrative numbers, not a live quote.</em> A Category 5 Hyatt night is at the Low level, <strong>20,000 points</strong>, and the cash rate is <strong>$390 including tax</strong>. Each Hyatt point is worth $390 ÷ 20,000 × 100 = <strong>1.95¢</strong>. With a Sapphire Reserve the transfer is 1:1, so you use 20,000 Chase points and each one also returns 1.95¢. With a Sapphire Preferred the ratio is 4:3: you need 26,667 points, rounded up to 27,000, and each one returns $390 ÷ 27,000 × 100 = <strong>1.44¢</strong>, slightly below our 1.5¢ baseline. The same room is a good transfer on one card and a marginal one on the other.</p>
<p><a href="/en/calculators/hotel-points-vs-cash/?prog=hyatt&nights=1&cash=390&points=20000&fees=0&currency=USD">Open this night in the Hotel Points vs Cash Calculator →</a></p>

<h2>Worked Example 2: United Transfer or Points Boost?</h2>
<p><em>Illustrative.</em> A domestic economy ticket costs <strong>$330</strong>, or <strong>22,000 United miles plus $5.60</strong>. Transferring at 1:1 returns ($330 − $5.60) ÷ 22,000 × 100 = <strong>1.47¢</strong> per Chase point. In Chase Travel at the 1.0¢ base value the same ticket costs 33,000 points, so the transfer is clearly better. If that flight happens to have a 1.5¢ Points Boost offer, the portal needs only 22,000 points, with no separate taxes and no award seat to find. Check the portal price before you transfer.</p>
<p><a href="/en/calculators/points-vs-cash/?cash=330&points=22000&taxes=5.6&currency=USD">Check this ticket in the Points vs Cash Calculator →</a></p>

<h2>Important Guidelines Before Transferring</h2>
<p>When you decide that transferring to a partner offers the best value, keep these rules in mind:</p>
<ul>
  <li><strong>Confirm Inventory Prior to Transfer</strong>: Do not move your UR points without a concrete plan. Make certain that the exact award space you want is open for booking on the partner airline or hotel portal.</li>
  <li><strong>Transfers Are Final</strong>: Moving Ultimate Rewards to a partner program is a one-way street. Transfers are generally final and normally cannot be reversed, so proceed with caution.</li>
  <li><strong>Verify the Required Amount</strong>: When taking advantage of promotional transfer bonuses, run the numbers through our <a href="/en/calculators/transfer-bonus/">Transfer Bonus Calculator</a> to precisely determine how many UR points to send.</li>
</ul>

<h2>Reference Data and Fact-Checking</h2>
<ul>
  <li><strong>Official Chase Sapphire Preferred Benefits</strong>: <a href="https://creditcards.chase.com/rewards-credit-cards/sapphire/preferred" target="_blank" rel="noopener">Chase Sapphire Preferred Card Details</a></li>
  <li><strong>Official Chase Sapphire Reserve Benefits</strong>: <a href="https://creditcards.chase.com/rewards-credit-cards/sapphire/reserve" target="_blank" rel="noopener">Chase Sapphire Reserve Card Details</a></li>
  <li><strong>Official Chase Ultimate Rewards Portal</strong>: <a href="https://ultimaterewardspoints.chase.com/" target="_blank" rel="noopener">Direct from Chase</a></li>
  <li><strong>Editorial Estimates (e.g. TPG)</strong>: <a href="https://thepointsguy.com/loyalty-programs/monthly-valuations/" target="_blank" rel="noopener">2.1¢ per point (December 2026)</a></li>
</ul>
<p class="disclaimer"><em>Last Fact-Checked: December 2026. Editorial Disclaimer: Valuations are estimates for educational purposes and do not constitute financial advice. Third-party valuations are not real-time or guaranteed.</em></p>
