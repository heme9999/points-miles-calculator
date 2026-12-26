/**
 * Canonical Loyalty Program Valuations & Benchmark Scenarios
 * 
 * RULE: All point valuations are canonically stored in `valueUsdCentsPerPoint` (USD Cents / Point).
 * For example: 1.5 means 1.5¢ = $0.015 USD per point.
 * 
 * To convert to CNY / point: `(valueUsdCentsPerPoint / 100) * fxRate` (default fxRate = 7.0).
 *
 * `publishedRange` (airline programs) is the lowest and highest figure among the four published
 * lists checked on the date below: The Points Guy (Dec 2026), Upgraded Points (Dec 2026),
 * NerdWallet (Nov 2026) and One Mile at a Time (Sep 2026).
 * Entries with valuationType "published_estimate" are not site baselines: their value is the
 * median of those lists rounded to 0.1 cent, and they have no page under /values/.
 */

const valuations = [
  {
    programId: "chase_ur",
    programName: "Chase Ultimate Rewards (UR)",
    valueUsdCentsPerPoint: 1.5,
    valuationType: "flexible_bank_points",
    sourceName: "Editorial Benchmark (TPG/OMAAT)",
    sourceUrl: "https://thepointsguy.com/loyalty-programs/monthly-valuations/",
    lastVerified: "2026-12-05",
    notes: "High versatility: 1:1 transfers to United and British Airways; Hyatt is 1:1 on Sapphire Reserve and 4:3 on Sapphire Preferred / Ink Preferred (since 2026-10-01).",
    isIllustrative: true
  },
  {
    programId: "amex_mr",
    programName: "American Express Membership Rewards (MR)",
    valueUsdCentsPerPoint: 1.5,
    valuationType: "flexible_bank_points",
    sourceName: "Editorial Benchmark (TPG/OMAAT)",
    sourceUrl: "https://onemileatatime.com/guides/value-frequent-flyer-miles/",
    lastVerified: "2026-12-05",
    notes: "Strong international airline transfer partners (ANA, Aeroplan, Flying Blue).",
    isIllustrative: true
  },
  {
    programId: "capital_one",
    programName: "Capital One Miles",
    valueUsdCentsPerPoint: 1.5,
    valuationType: "flexible_bank_points",
    sourceName: "Editorial Benchmark",
    sourceUrl: "https://thepointsguy.com/loyalty-programs/monthly-valuations/",
    lastVerified: "2026-12-05",
    notes: "Mostly 1:1 transfer partners (EVA Air and Emirates 2:1.5, Accor 2:1) plus a 1.0¢ travel purchase eraser.",
    isIllustrative: true
  },
  {
    programId: "citi_typ",
    programName: "Citi ThankYou Points (TYP)",
    valueUsdCentsPerPoint: 1.4,
    valuationType: "flexible_bank_points",
    sourceName: "Editorial Benchmark",
    sourceUrl: "https://thepointsguy.com/loyalty-programs/monthly-valuations/",
    lastVerified: "2026-12-05",
    notes: "Valuable airline partners including Avianca LifeMiles and Turkish Miles&Smiles.",
    isIllustrative: true
  },
  {
    programId: "hyatt",
    programName: "World of Hyatt",
    valueUsdCentsPerPoint: 1.5,
    valuationType: "hotel_points",
    sourceName: "Editorial Benchmark",
    sourceUrl: "https://thepointsguy.com/loyalty-programs/monthly-valuations/",
    lastVerified: "2026-12-05",
    notes: "Fixed award chart with no resort fees on award nights.",
    isIllustrative: true
  },
  {
    programId: "marriott",
    programName: "Marriott Bonvoy",
    valueUsdCentsPerPoint: 0.7,
    valuationType: "hotel_points",
    sourceName: "Editorial Benchmark",
    sourceUrl: "https://thepointsguy.com/loyalty-programs/monthly-valuations/",
    lastVerified: "2026-12-05",
    notes: "Dynamic pricing with 5th night free benefit on award stays.",
    isIllustrative: true
  },
  {
    programId: "hilton",
    programName: "Hilton Honors",
    valueUsdCentsPerPoint: 0.5,
    valuationType: "hotel_points",
    sourceName: "Editorial Benchmark",
    sourceUrl: "https://thepointsguy.com/loyalty-programs/monthly-valuations/",
    lastVerified: "2026-12-05",
    notes: "Dynamic pricing; 5th night free for Silver, Gold and Diamond members; resort fees waived on standard room rewards.",
    isIllustrative: true
  },
  {
    programId: "aeroplan",
    programName: "Air Canada Aeroplan",
    valueUsdCentsPerPoint: 1.4,
    valuationType: "airline_miles",
    sourceName: "Editorial Benchmark",
    sourceUrl: "https://onemileatatime.com/guides/value-frequent-flyer-miles/",
    publishedRange: [1.1, 1.5],
    lastVerified: "2026-12-05",
    notes: "No carrier fuel surcharges on partner awards; stopovers for 5,000 points.",
    isIllustrative: true
  },
  {
    programId: "avios",
    programName: "British Airways / Qatar Avios",
    valueUsdCentsPerPoint: 1.3,
    valuationType: "airline_miles",
    sourceName: "Editorial Benchmark",
    sourceUrl: "https://thepointsguy.com/loyalty-programs/monthly-valuations/",
    publishedRange: [1.2, 1.35],
    lastVerified: "2026-12-05",
    notes: "Distance-based chart best for direct short-haul flights.",
    isIllustrative: true
  },
  {
    programId: "united",
    programName: "United MileagePlus",
    valueUsdCentsPerPoint: 1.2,
    valuationType: "airline_miles",
    sourceName: "Editorial Benchmark",
    sourceUrl: "https://thepointsguy.com/loyalty-programs/monthly-valuations/",
    publishedRange: [1.2, 1.3],
    lastVerified: "2026-12-05",
    notes: "Dynamic pricing on United flights; 1:1 transfers from Chase Ultimate Rewards.",
    isIllustrative: true
  },
  // Airline programs without a valuation page of their own
  {
    programId: "asia_miles",
    programName: "Cathay Pacific Asia Miles",
    valueUsdCentsPerPoint: 1.3,
    valuationType: "published_estimate",
    sourceName: "Median of published lists",
    sourceUrl: "/en/calculators/points-to-dollars/#airline-mile-values",
    publishedRange: [1.2, 1.3],
    lastVerified: "2026-12-26",
    notes: "TPG 1.3, Upgraded Points 1.3, One Mile at a Time 1.2; not covered by NerdWallet.",
    isIllustrative: true
  },
  {
    programId: "delta",
    programName: "Delta SkyMiles",
    valueUsdCentsPerPoint: 1.2,
    valuationType: "published_estimate",
    sourceName: "Median of published lists",
    sourceUrl: "/en/calculators/points-to-dollars/#airline-mile-values",
    publishedRange: [1.0, 1.2],
    lastVerified: "2026-12-26",
    notes: "TPG 1.2, Upgraded Points 1.2, One Mile at a Time 1.1, NerdWallet 1.0.",
    isIllustrative: true
  },
  {
    programId: "american",
    programName: "American Airlines AAdvantage",
    valueUsdCentsPerPoint: 1.5,
    valuationType: "published_estimate",
    sourceName: "Median of published lists",
    sourceUrl: "/en/calculators/points-to-dollars/#airline-mile-values",
    publishedRange: [1.4, 1.9],
    lastVerified: "2026-12-26",
    notes: "TPG 1.45, Upgraded Points 1.4, One Mile at a Time 1.5, NerdWallet 1.9.",
    isIllustrative: true
  },
  {
    programId: "atmos",
    programName: "Alaska / Hawaiian Atmos Rewards",
    valueUsdCentsPerPoint: 1.6,
    valuationType: "published_estimate",
    sourceName: "Median of published lists",
    sourceUrl: "/en/calculators/points-to-dollars/#airline-mile-values",
    publishedRange: [1.5, 1.8],
    lastVerified: "2026-12-26",
    notes: "TPG 1.6, Upgraded Points 1.6, One Mile at a Time 1.5, NerdWallet 1.8. HawaiianMiles and Mileage Plan merged into Atmos Rewards on 2025-10-01.",
    isIllustrative: true
  },
  {
    programId: "southwest",
    programName: "Southwest Rapid Rewards",
    valueUsdCentsPerPoint: 1.3,
    valuationType: "published_estimate",
    sourceName: "Median of published lists",
    sourceUrl: "/en/calculators/points-to-dollars/#airline-mile-values",
    publishedRange: [1.2, 1.4],
    lastVerified: "2026-12-26",
    notes: "TPG 1.25, Upgraded Points 1.3, One Mile at a Time 1.2, NerdWallet 1.4.",
    isIllustrative: true
  },
  {
    programId: "jetblue",
    programName: "JetBlue TrueBlue",
    valueUsdCentsPerPoint: 1.3,
    valuationType: "published_estimate",
    sourceName: "Median of published lists",
    sourceUrl: "/en/calculators/points-to-dollars/#airline-mile-values",
    publishedRange: [1.3, 1.4],
    lastVerified: "2026-12-26",
    notes: "TPG 1.35, Upgraded Points 1.3, One Mile at a Time 1.3, NerdWallet 1.4.",
    isIllustrative: true
  },
  {
    programId: "frontier",
    programName: "Frontier Miles",
    valueUsdCentsPerPoint: 1.2,
    valuationType: "published_estimate",
    sourceName: "Median of published lists",
    sourceUrl: "/en/calculators/points-to-dollars/#airline-mile-values",
    publishedRange: [1.1, 1.3],
    lastVerified: "2026-12-26",
    notes: "TPG 1.3, Upgraded Points 1.1; not covered by NerdWallet or One Mile at a Time.",
    isIllustrative: true
  },
  // Benchmark scenarios for general calculators
  {
    programId: "scenario_low_value",
    programName: "Low-value points scenario (低面值积分情景)",
    valueUsdCentsPerPoint: 0.6,
    valuationType: "benchmark_scenario",
    sourceName: "Calculation Benchmark",
    sourceUrl: "/methodology/",
    lastVerified: "2026-08-23",
    notes: "Illustrative scenario for hotel points or lower-value redemptions.",
    isIllustrative: true
  },
  {
    programId: "scenario_conservative",
    programName: "Conservative baseline scenario (保守估值情景)",
    valueUsdCentsPerPoint: 1.2,
    valuationType: "benchmark_scenario",
    sourceName: "Calculation Benchmark",
    sourceUrl: "/methodology/",
    lastVerified: "2026-08-23",
    notes: "Conservative estimate when no historical data exists.",
    isIllustrative: true
  },
  {
    programId: "scenario_typical_airline",
    programName: "Typical airline-mile scenario (中性航空里程情景)",
    valueUsdCentsPerPoint: 1.5,
    valuationType: "benchmark_scenario",
    sourceName: "Calculation Benchmark",
    sourceUrl: "/methodology/",
    lastVerified: "2026-08-23",
    notes: "Standard illustrative benchmark for airline miles.",
    isIllustrative: true
  },
  {
    programId: "scenario_high_value",
    programName: "Higher-value redemption scenario (较高价值兑换情景)",
    valueUsdCentsPerPoint: 2.0,
    valuationType: "benchmark_scenario",
    sourceName: "Calculation Benchmark",
    sourceUrl: "/methodology/",
    lastVerified: "2026-08-23",
    notes: "Favorable sweet spots or premium cabin award bookings.",
    isIllustrative: true
  }
];

module.exports = valuations;
