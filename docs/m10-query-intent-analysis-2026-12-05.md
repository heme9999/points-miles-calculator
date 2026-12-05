# M10 查询意图与错配分析（2026-12-05）

数据：GSC「效果」导出，网页搜索、近 28 天（约 11/8–12/5），无页面筛选。全站 6 点击 / 8,140 展示。
完整分类表：`m10-query-classification-2026-12-05.csv`（同目录）。

**本文件只出草稿。所有 meta 描述改动须用户确认后才动手（有展示的页不擅自改 TDH）。中文 Title/H1 按 M9 一律不动。**

---

## 1. 先看口径：可见查询只占 35%

- 367 条查询合计 2,851 展示、1 点击；其余 5,289 展示（65%）和 5 次点击被 GSC 隐去（低频/隐私阈值）。
- 所以下面的分类只描述「看得见的 35%」。按页错配是推断，不是逐页查询明细（见 §5 需补数据）。

## 2. 查询分类（按规则分，规则见文末）

| 类别 | 查询数 | 展示 | 占可见展示 | 点击 | 加权平均排名 |
|---|---|---|---|---|---|
| A1 积分价值·中文 | 23 | 187 | 7% | 0 | 8.1 |
| A2 积分价值·英文/其他语种 | 204 | 529 | 19% | 1 | 55.4 |
| B 距离/里程数学（驾驶、往返、mpg、周里程、计费等） | 115 | 1,752 | 61% | 0 | 6.0 |
| C 泛「积分/点数」计算（意图不明，如积分折算、点数换算规则） | 13 | 213 | 7% | 0 | 5.3 |
| D 通用数学（家庭聚会住宿计算、分段累积计算等） | 12 | 170 | 6% | 0 | 6.1 |

### 结论

1. **B+C+D 占可见展示 74%，排名约第 6，点击为 0。** 这些人要的是距离/里程费用/通用应用题计算，不是积分价值。中文页标题里的「里程」「换算」「计算」让 Google 把站点匹配到这类查询。**不建议追这类流量**（写内容迎合会稀释主题）；它们拉低 CTR，但对排名无害。描述里明确写「航空里程 / 信用卡积分」能让意图更清楚，但不会把这些展示变成点击。
2. **A1（中文积分价值，24 条在前 10）是真正的 CTR 机会**：如「积分兑换计算」#2.3、「奖励积分兑换计算」#2.5、「积分兑换剩余数量」#2.0、「航空里程积分计算」#4.9、「积分兑换手续费计算」#6.2、「广义积分估值」#8.7——排名靠前却 0 点击。描述可以向「积分兑换计算 / 扣税费手续费 / 值多少钱」靠。
3. **A2（英文积分价值）是排名问题，不是摘要问题**：204 条、平均第 55 名（第 6 页）。「points value calculator」#58、「miles to dollars calculator」#72、「avios calculator」#57。在这个排名改 meta 描述不会带来点击；靠的是外链与收录（M1）。

## 3. 展示前列页面的错配清单

| 页面 | 28 天展示 / 排名 / 点击 | 可能拿展示的查询（推断） | 标题与描述是否对得上 | 建议 |
|---|---|---|---|---|
| `/` 中文首页 | 1,930 / 6.3 / 0 | B 类「里程成本计算」「往返里程计算」等 + A1「积分兑换计算」类 | 对积分价值意图对得上；对距离数学意图错配（属于对方意图问题） | 改描述（草稿 1），Title/H1 不动（M9） |
| `/calculators/points-to-miles-converter/` | 1,546 / 6.4 / 0 | B 类「多次往返里程计算」「英里里程计算」「里程与时间换算」 | 「里程换算器」字面撞上距离换算 | 改描述强调「信用卡积分→航空里程」（草稿 2） |
| `/calculators/points-to-dollars/` | 1,268 / 6.1 / 0 | B 类「里程成本计算」#1.2、「里程费用估算」「里程补贴计算」 | 「里程…价值计算器」撞上驾驶里程成本 | 改描述突出「积分值多少钱 / 人民币」（草稿 3） |
| `/en/calculators/points-to-dollars/` | 1,275 / 7.9 / 0 | 隐藏查询为主；可见的有「miles to dollars calculator」#72、「how much is 1000 air miles worth」 | 基本对得上 | 可选：描述加「how much are X miles worth」句式（草稿 4） |
| `/en/values/chase-ultimate-rewards/` | 986 / 11.2 / 0 | 隐藏查询为主 | 对得上（「Chase points value」） | 不改；属于排名问题（第 2 页顶部） |
| `/en/calculators/points-to-miles-converter/` | 293 / 7.2 / 2 | — | 对得上，CTR 0.68% 全站最好 | 不改 |
| **附：** `/en/compare/capital-one-vs-chase/` | 186 / 13.9 / 0 | 「capital one points vs chase points」48 展示 #16、「capital one miles vs chase points」#15 及变体 | **错配**：标题写「Capital One Miles vs Chase Ultimate Rewards」，用户搜「points vs points」 | 改标题+描述（草稿 5） |

## 4. 描述草稿（待确认）

> 每条都只写页面实际具备的功能。英文描述 ≤155 字符，中文 ≤80 字左右。

**草稿 1 — `/`（中文首页，只改 description）**
- 现：帮助常旅客完成积分价值计算、银行与航司里程换算、以及用分还是付现的科学决策。覆盖主流信用卡、航空与酒店常客计划。
- 拟：信用卡积分与航空里程兑换计算器：算积分值多少钱、积分转里程能到账多少、扣除税费手续费后每点价值（CPP），判断用积分还是付现金更划算。

**草稿 2 — `/calculators/points-to-miles-converter/`（只改 description）**
- 现：准确计算信用卡积分转入航空里程的最终结果。自动处理转点比例、加赠活动和转点步长限制，帮助您精确规划积分兑换。
- 拟：信用卡积分转航空里程计算：输入银行积分，按官方转点比例、加赠活动与最低转点步长，算出实际到账的常旅客里程，转点前先核对。

**草稿 3 — `/calculators/points-to-dollars/`（只改 description）**
- 现：将航空里程和信用卡积分换算为现金价值（美元或人民币）。基于0.6、1.2、1.5、2.0 CPP估值情景测算资产规模与兑现参考。
- 拟：航空里程和信用卡积分值多少钱？输入余额，按 0.6–2.0 美分/点（CPP）估值情景换算成人民币或美元，评估兑换与转点是否划算。

**草稿 4 — `/en/calculators/points-to-dollars/`（可选，只改 description）**
- 现：Estimate the travel value of airline miles in seconds. Enter your mileage balance and value per mile to compare low, typical, and high redemption scenarios.
- 拟：How much are your miles worth? Enter a balance (e.g. 50,000 miles) to see low, typical and high dollar values for United, Aeroplan, Avios and Asia Miles.

**草稿 5 — `/en/compare/capital-one-vs-chase/`（改 Title + description；不在 M10 原列的 5 页内，属附加发现）**
- 现 Title：Capital One Miles vs Chase Ultimate Rewards | Points & Miles Calculator
- 拟 Title：Capital One vs Chase Points: Which Are Worth More?（50 字符）
- 描述需先读页面正文再定稿，确认后补写。

## 5. 需补的数据（可选，能把推断变成实证）

GSC → 效果 → 按网页筛选 → 导出「查询」，对以下 4 页各导一份：
`/`、`/calculators/points-to-miles-converter/`、`/calculators/points-to-dollars/`、`/en/compare/capital-one-vs-chase/`。
有了逐页查询，§3 的「可能拿展示的查询」就能换成实际数据。

## 附：分类规则

- B：含 距离/往返/英里/mpg/mph/速度/行程/驾驶/步行/配送/计费/计价/每周/每日/月度/时间/マイル/单位换算/里程/路程 等，且不含 航空/航司/兑换/万里通/哩/里數/飛行/积分估/积分兑。
- A：含航司/银行/计划名、points/miles/award/reward/airline、兑换/转点/估值/信用卡 等；按是否含汉字分 A1/A2。
- C：剩余含「积分/点数」的。D：其余。
- 规则会有少量误分（例如「广义积分估值」归 A1、「总路程积分计算」归 B），不影响量级结论。
