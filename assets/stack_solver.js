/* SPDX-License-Identifier: AGPL-3.0-only */
/*!
 * RX Stack Solver v10.0.0 — 纯前端 67 成分 MILP 最优解与智能体检评分引擎
 * 基于 MIT 开源 MILP 求解器 IanManske/YALPS v0.6.4
 * 兼容浏览器 <script defer> (window.RX_STACK_SOLVER) 与 Node CommonJS / vm 测试环境
 */
(function (root, factory) {
  var yalpsRef = null;
  if (typeof root !== "undefined" && root && root.YALPS) {
    yalpsRef = root.YALPS;
  } else if (typeof globalThis !== "undefined" && globalThis.YALPS) {
    yalpsRef = globalThis.YALPS;
  } else if (typeof window !== "undefined" && window.YALPS) {
    yalpsRef = window.YALPS;
  } else if (typeof require === "function") {
    try {
      yalpsRef = require("./yalps.min.js");
    } catch (_e) {
      yalpsRef = null;
    }
  }
  var api = factory(yalpsRef);
  if (typeof globalThis !== "undefined") globalThis.RX_STACK_SOLVER = api;
  if (typeof window !== "undefined") window.RX_STACK_SOLVER = api;
  if (typeof self !== "undefined") self.RX_STACK_SOLVER = api;
  if (typeof module === "object" && module && module.exports) {
    module.exports = api;
  }
})(typeof globalThis !== "undefined" ? globalThis : typeof window !== "undefined" ? window : this, function (initialYalps) {
  "use strict";

  var VERSION = "10.0.0";
  var _yalpsOverride = initialYalps || null;

  function getYalps(options) {
    if (options && options.yalps && typeof options.yalps.solve === "function") {
      return options.yalps;
    }
    if (_yalpsOverride && typeof _yalpsOverride.solve === "function") {
      return _yalpsOverride;
    }
    if (typeof globalThis !== "undefined" && globalThis.YALPS && typeof globalThis.YALPS.solve === "function") {
      return globalThis.YALPS;
    }
    if (typeof window !== "undefined" && window.YALPS && typeof window.YALPS.solve === "function") {
      return window.YALPS;
    }
    if (typeof self !== "undefined" && self.YALPS && typeof self.YALPS.solve === "function") {
      return self.YALPS;
    }
    return null;
  }

  function setYalps(yalpsInstance) {
    _yalpsOverride = yalpsInstance;
  }

  function resolveGlobalKb(kbArg, options) {
    if (kbArg && typeof kbArg === "object") return kbArg;
    if (options && options.kb && typeof options.kb === "object") return options.kb;
    if (typeof globalThis !== "undefined" && globalThis.RX_EVIDENCE_KB) return globalThis.RX_EVIDENCE_KB;
    if (typeof window !== "undefined" && window.RX_EVIDENCE_KB) return window.RX_EVIDENCE_KB;
    return null;
  }

  // =========================================================================
  // 常量、默认配置、67 成分元数据与形态专属安全上限表
  // =========================================================================

  var DEFAULTS = {
    objective: "monthly",         // "monthly" | "bottles" | "premium"
    bioMode: "label",             // "label" | "bioequiv"
    storageMode: "auto_ambient",  // "auto_ambient" | "auto_fridge" | "custom"
    bStrategy: "auto",            // "auto" | "split" | "combo"
    dkStrategy: "auto",           // "auto" | "combo" | "split"
    excludePiperine: true,
    excludeGummy: true,
    excludeCautionForms: true,
    peopleCount: 1,               // 支持任意正整数（不设 6 人上限）
    maxOpenDays: 150,             // storageMode === "custom" 时生效（0 表示不限制）
    allowAlternateDay: true,
    lockedSpIds: [],
    excludedSpIds: [],
    userProfiles: [],             // ["smoker","liver_caution","kidney_stone","thyroid_caution","avoid_iron","regular_alcohol"]
    maxDailyUnitsPerSku: 4,
    minCoverageRatio: 0.90,       // 覆盖下限阈值（默认 90%）
    milpTimeoutMs: 600,
    milpTolerance: 0.02,
    maxCandidates: 85
  };

  var VALID_RISK_PROFILES = new Set([
    "smoker",
    "liver_caution",
    "kidney_stone",
    "thyroid_caution",
    "avoid_iron",
    "regular_alcohol"
  ]);

  var PROFILE_FALLBACK_DOIS = {
    smoker: ["atbc_1994_nejm", "omenn_1996_caret_nejm", "klein_2011_select_jama"],
    liver_caution: ["mckenney_1994_niacin_jama", "mackay_2012_niacin_forms", "keenan_2013_ihn", "efsa_2018_egcg_liver"],
    kidney_stone: ["thomas_2013_vitc_stones", "jackson_2006_whi_cad_nejm", "palmer_2004_acei_k_nejm"],
    thyroid_caution: ["leung_2014_iodine_excess", "sharma_2018_ash_thyroid", "wiesner_2021_levo_supp", "li_2017_biotin_jama"],
    avoid_iron: ["moretti_2015_fe_hepcidin", "tolkien_2015_fe_sulfate_gi", "hurrell_2010_vitc_iron"],
    regular_alcohol: ["leo_1999_alcohol_vita", "mckenney_1994_niacin_jama", "efsa_2018_egcg_liver"]
  };

  var STORAGE_FALLBACK_DOIS = {
    refrigerate: ["albert_2015_fishoil_ox", "brousilova_2026_probiotic_temp"],
    cool_dry_no_fridge: [],
    cool_dark_oil: []
  };

  var B_NUTRIENTS = new Set(["b1", "b2", "b3", "b5", "b6", "b7", "b8", "b9", "b12"]);

  // 脂溶性 / 易蓄积 / 高风险营养素安全上限护栏（对齐 NIH ODS、EFSA 与中国 DRIs）
  var SAFETY_UL = {
    vit_a:     { ul: 10000, incidentalUl: 5000, unit: "IU",  incidentalGuard: true,  formSplit: "preformed_vit_a", note: "预成型维生素A(视黄醇)安全上限为10,000 IU (3,000 mcg RAE)/日，长期过量易蓄积" },
    d3:        { ul: 4000,  cnUl: 2000, incidentalUl: 2000, unit: "IU", incidentalGuard: true, note: "维生素D3常规UL为4000 IU/日（中国居民DRIs参考UL为2000 IU/日）" },
    vit_e:     { ul: 400,   incidentalUl: 200,  unit: "mg",  incidentalGuard: true,  note: "脂溶性维生素E常规上限约400 mg/日" },
    zn:        { ul: 40,    incidentalUl: 25,   unit: "mg",  incidentalGuard: true,  note: "元素锌长期高于40 mg/日易拮抗铜吸收" },
    cu:        { ul: 10,    incidentalUl: 3,    unit: "mg",  incidentalGuard: true,  note: "元素铜安全上限为10 mg/日" },
    se:        { ul: 400,   incidentalUl: 200,  unit: "mcg", incidentalGuard: true,  note: "元素硒安全上限为400 mcg/日" },
    b6:        { ul: 60,    cnUl: 60, nihUl: 100, efsaUl: 12, incidentalUl: 25, unit: "mg", incidentalGuard: true, note: "维生素B6中国DRIs 2023成人UL为60 mg/日（美国IOM 100 mg/日；欧盟EFSA 2023保守口径12 mg/日）；高剂量神经风险主要源于非活性盐酸吡哆醇，高于25 mg/日优先选用活性P-5-P" },
    melatonin: { ul: 10,    incidentalUl: 3,    unit: "mg",  incidentalGuard: true,  note: "褪黑素高剂量易引起日间倦怠" },
    k:         { ul: 3500,  incidentalUl: 3500, unit: "mg",  incidentalGuard: false, note: "钾补充剂需控制单日摄入" },
    b3:        { ul: 500,   flushUl: 35, incidentalUl: 500, unit: "mg", incidentalGuard: false, note: "游离烟酸高于35 mg/日常见皮肤潮红，烟酰胺无潮红但高剂量需关注甲基平衡" },
    mag:       { ul: 350,   incidentalUl: 350,  unit: "mg",  incidentalGuard: true,  note: "补充剂来源元素镁安全上限为350 mg/日（NIH/中国DRIs），过高易致胃肠不适" },
    trace_m:   { ul: 2,     incidentalUl: 2,    unit: "份",  incidentalGuard: false, note: "综合微量矿物质不宜重复叠加" },
    iron:      { ul: 45,    incidentalUl: 18,   unit: "mg",  incidentalGuard: true,  note: "元素铁成人安全上限为45 mg/日，铁不宜盲补" },
    calcium:   { ul: 2000,  incidentalUl: 1500, unit: "mg",  incidentalGuard: true,  note: "元素钙成人每日总上限为2000 mg/日（含Ca-AKG附带钙），单次补钙建议不超过500 mg" },
    iodine:    { ul: 1100,  cnUl: 600, incidentalUl: 300, unit: "mcg", incidentalGuard: true, note: "元素碘成人UL为1100 mcg/日（中国DRIs参考UL 600 mcg/日），甲状腺异常人群请遵医嘱" },
    boron:     { ul: 20,    incidentalUl: 10,   unit: "mg",  incidentalGuard: true,  note: "元素硼成人安全上限为20 mg/日" },
    vit_c:     { ul: 2000,  incidentalUl: 2000, unit: "mg",  incidentalGuard: false, note: "维生素C常规安全上限为2000 mg/日" },
    choline:   { ul: 3500,  incidentalUl: 3500, unit: "mg",  incidentalGuard: false, note: "元素胆碱成人安全上限为3500 mg/日" },
    manganese: { ul: 11,    incidentalUl: 11,   unit: "mg",  incidentalGuard: false, note: "元素锰成人安全上限为11 mg/日" },
    molybdenum:{ ul: 2000,  incidentalUl: 2000, unit: "mcg", incidentalGuard: false, note: "元素钼成人安全上限为2000 mcg/日" },
    egcg:      { ul: 800,   incidentalUl: 800,  unit: "mg",  incidentalGuard: false, note: "绿茶儿茶素EGCG高剂量(≥800 mg/日)需留意肝脏耐受（EFSA安全评估）" }
  };

  // 优化换购时超 UL 自动回落的安全目标上限
  var SAFE_OPTIMIZE_CAPS = {
    vit_a: 5000,
    d3: 4000,
    vit_e: 200,
    zn: 30,
    cu: 2,
    se: 200,
    b6: 25,
    melatonin: 3,
    k: 1000,
    b3: 100,
    mag: 350,
    trace_m: 1,
    iron: 25,
    calcium: 1000,
    iodine: 300,
    boron: 6,
    vit_c: 1000,
    choline: 1000
  };

  // 全量 67 项标准营养素中文名、单位与日常参考基线（用于体检打分与缺省元数据兜底）
  var DEFAULT_NUTRIENT_META = {
    // 原 42 项
    vit_a:       { name: "维生素A", unit: "IU", ref: 3000 },
    b1:          { name: "维生素B1", unit: "mg", ref: 50 },
    b2:          { name: "维生素B2", unit: "mg", ref: 25 },
    b3:          { name: "维生素B3", unit: "mg", ref: 50 },
    b5:          { name: "维生素B5", unit: "mg", ref: 100 },
    b6:          { name: "维生素B6", unit: "mg", ref: 10 },
    b7:          { name: "生物素B7", unit: "mcg", ref: 300 },
    b8:          { name: "肌醇B8", unit: "mg", ref: 500 },
    b9:          { name: "叶酸B9", unit: "mcg DFE", ref: 400 },
    b12:         { name: "维生素B12", unit: "mcg", ref: 500 },
    vit_c:       { name: "维生素C", unit: "mg", ref: 500 },
    d3:          { name: "维生素D3", unit: "IU", ref: 2000 },
    k2:          { name: "维生素K2", unit: "mcg", ref: 100 },
    vit_e:       { name: "维生素E", unit: "mg", ref: 100 },
    mag:         { name: "镁(元素)", unit: "mg", ref: 300 },
    zn:          { name: "锌(元素)", unit: "mg", ref: 15 },
    cu:          { name: "铜(元素)", unit: "mg", ref: 1.5 },
    se:          { name: "硒(元素)", unit: "mcg", ref: 100 },
    k:           { name: "钾(元素)", unit: "mg", ref: 200 },
    trace_m:     { name: "综合微量矿物质", unit: "份", ref: 1 },
    nac:         { name: "NAC", unit: "mg", ref: 1200 },
    glycine:     { name: "甘氨酸", unit: "mg", ref: 3000 },
    taurine:     { name: "牛磺酸", unit: "mg", ref: 1000 },
    coq10:       { name: "辅酶Q10", unit: "mg", ref: 100 },
    ergo:        { name: "麦角硫因", unit: "mg", ref: 5 },
    epa:         { name: "EPA", unit: "mg", ref: 1000 },
    dha:         { name: "DHA", unit: "mg", ref: 500 },
    lutein:      { name: "叶黄素", unit: "mg", ref: 10 },
    zeax:        { name: "玉米黄质", unit: "mg", ref: 2 },
    tryptophan:  { name: "L-色氨酸", unit: "mg", ref: 500 },
    melatonin:   { name: "褪黑素", unit: "mg", ref: 1 },
    tmg:         { name: "甜菜碱TMG", unit: "mg", ref: 1000 },
    akg:         { name: "AKG", unit: "mg", ref: 1000 },
    curcumin:    { name: "姜黄素", unit: "mg", ref: 500 },
    alcar:       { name: "乙酰左旋肉碱", unit: "mg", ref: 500 },
    creatine:    { name: "肌酸", unit: "g", ref: 5 },
    ala:         { name: "硫辛酸", unit: "mg", ref: 200 },
    tudca:       { name: "TUDCA", unit: "mg", ref: 250 },
    forskolin:   { name: "毛喉素", unit: "mg", ref: 25 },
    luteolin:    { name: "木犀草素", unit: "mg", ref: 100 },
    rutin:       { name: "芦丁", unit: "mg", ref: 250 },
    lactoferrin: { name: "乳铁蛋白", unit: "mg", ref: 250 },
    // v10.0 新增 25 项
    calcium:     { name: "钙(元素)", unit: "mg", ref: 500 },
    iron:        { name: "铁(元素)", unit: "mg", ref: 18 },
    iodine:      { name: "碘(元素)", unit: "mcg", ref: 150 },
    boron:       { name: "硼(元素)", unit: "mg", ref: 3 },
    chromium:    { name: "铬(元素)", unit: "mcg", ref: 200 },
    theanine:    { name: "L-茶氨酸", unit: "mg", ref: 200 },
    choline:     { name: "胆碱", unit: "mg", ref: 300 },
    ps:          { name: "磷脂酰丝氨酸", unit: "mg", ref: 100 },
    gaba:        { name: "γ-氨基丁酸", unit: "mg", ref: 200 },
    ashwagandha: { name: "南非醉茄", unit: "mg", ref: 300 },
    rhodiola:    { name: "红景天", unit: "mg", ref: 250 },
    bacopa:      { name: "假马齿苋", unit: "mg", ref: 300 },
    lions_mane:  { name: "猴头菇", unit: "mg", ref: 500 },
    astaxanthin: { name: "虾青素", unit: "mg", ref: 4 },
    quercetin:   { name: "槲皮素", unit: "mg", ref: 500 },
    berberine:   { name: "小檗碱", unit: "mg", ref: 500 },
    resveratrol: { name: "白藜芦醇/紫檀芪", unit: "mg", ref: 150 },
    silymarin:   { name: "水飞蓟素", unit: "mg", ref: 200 },
    pqq:         { name: "PQQ", unit: "mg", ref: 20 },
    collagen:    { name: "胶原蛋白肽", unit: "g", ref: 5 },
    hyaluronic:  { name: "透明质酸", unit: "mg", ref: 120 },
    msm:         { name: "二甲基砜MSM", unit: "mg", ref: 1500 },
    boswellia:   { name: "乳香提取物", unit: "mg", ref: 100 },
    citrulline:  { name: "L-瓜氨酸", unit: "mg", ref: 3000 },
    garlic:      { name: "大蒜提取物", unit: "mg", ref: 600 }
  };

  // 跨配体来源元数据
  var LIGAND_SOURCES = {
    glycine: { sourceNut: "mag", sourceLabel: "甘氨酸镁", targetLabel: "甘氨酸", unit: "mg" },
    taurine: { sourceNut: "mag", sourceLabel: "牛磺酸镁", targetLabel: "牛磺酸", unit: "mg" },
    calcium: { sourceNut: "akg", sourceLabel: "Ca-AKG", targetLabel: "元素钙", unit: "mg" }
  };

  // 默认高吸收形态等效倍率参考
  var DEFAULT_BIO_MULT = {
    ala: 2.0,
    coq10: 1.8,
    curcumin: 5.0,
    quercetin: 5.0,
    berberine: 3.0,
    silymarin: 3.0
  };

  // 需跨靶点重点拦截的高风险劣质形态（即使出现在复配瓶非主成分中也拦截；b3 跨靶点仅拦伤肝缓释/无潮红烟酸，不误杀常规烟酰胺）
  var GLOBAL_CAUTION_NUTRIENTS = new Set(["b6", "b12", "mag", "b3"]);

  // 形态分级内置兜底正则（nutrientDb.nutrients[].forms 的 tier 永远优先）
  var CAUTION_FORM_PATTERNS = {
    b6:    /盐酸吡哆醇|普通吡哆醇|pyridoxine\s*(hcl|hydrochloride)?/i,
    b12:   /氰钴胺|cyanocobalamin/i,
    mag:   /氧化镁|缓冲.*甘氨酸镁|buffered|magnesium\s*oxide|mag_oxide/i,
    b3:    /缓释烟酸|sustained[\s-]*release|extended[\s-]*release|time[d]?[\s-]*release|slo-?niacin|肌醇六烟酸|无潮红|flush-?free|no-?flush|inositol\s*hexanicotinate/i,
    b9:    /合成叶酸|普通叶酸|folic\s*acid/i,
    vit_e: /dl-?[αa]|合成维/i,
    se:    /亚硒酸钠|无机硒|sodium\s*selenite/i,
    zn:    /氧化锌|硫酸锌|zinc\s*(oxide|sulfate)/i,
    cu:    /氧化铜|硫酸铜|cupric\s*oxide|copper\s*(oxide|sulfate)/i,
    d3:    /\bD2\b|麦角钙化醇|ergocalciferol/i,
    iron:  /^fe_sulfate$|硫酸亚铁|ferrous\s*sulfate/i
  };

  var PREFERRED_FORM_PATTERNS = {
    b1:          /苯磷硫胺|benfotiamine|ttfd|allithiamine/i,
    b2:          /游离核黄素|纯核黄素|^核黄素$|^riboflavin$/i,
    b3:          /^烟酸$|烟酸\(niacin\)|普通烟酸|nicotinic\s*acid|^niacin$/i,
    b6:          /p-?5-?p|磷酸吡哆醛|pyridoxal/i,
    b9:          /l-?5-?mthf|5-?mthf|甲基叶酸|quatrefolic|metafolin|magnafolate/i,
    b12:         /甲钴胺|甲基钴胺|腺苷钴胺|methylcobalamin|adenosylcobalamin/i,
    d3:          /油溶|软胶囊|滴剂|液体|mct|橄榄油/i,
    k2:          /mk-?7|menaq7|全反式/i,
    mag:         /甘氨酸镁|双甘氨酸镁|苹果酸镁|牛磺酸镁|乙酰牛磺酸镁|苏糖酸镁|magtein|glycinate|bisglycinate|malate|threonate|taurate/i,
    zn:          /吡啶甲酸锌|甘氨酸锌|双甘氨酸锌|甘氨酸螯合锌|柠檬酸锌|肌肽锌|optizinc|picolinate|glycinate/i,
    cu:          /甘氨酸铜|双甘氨酸铜|甘氨酸螯合铜|癸二酸铜|螯合铜|glycinate|bisglycinate|sebacate/i,
    se:          /甲基硒代半胱氨酸|硒甲基硒代半胱氨酸|semsc|methylselenocysteine/i,
    ala:         /na-?r-?ala|稳定化r|r-?硫辛酸|r-?ala|^ala_r$|^na_rala$/i,
    coq10:       /泛醇|还原型|ubiquinol|kaneka|^coq10_ubiquinol$/i,
    epa:         /rtg|高纯|磷脂/i,
    dha:         /rtg|高纯|微藻|磷脂/i,
    lutein:      /lutemax|floraglo|游离/i,
    zeax:        /消旋|meso|lutemax|optisharp|zeaone/i,
    vit_a:       /视黄醇|棕榈酸视黄酯|retinyl/i,
    vit_c:       /脂质体|ester-?c|缓冲|抗坏血酸/i,
    curcumin:    /curcuwin|longvida|meriva|theracurmin|hydrocurc|bcm-?95|curcugreen|phytosome|植物体|磷脂复合物|^curc_(phytosome|longvida|curcuwin|theracurmin|bcm95)$/i,
    creatine:    /creapure|一水肌酸|微粉/i,
    // v10.0 新增 25 项优先形态
    calcium:     /^ca_(citrate|malate|mcha|glycinate)$|柠檬酸钙|苹果酸.*钙|羟基磷灰石|mcha|甘氨酸.*钙|螯合钙/i,
    iron:        /^fe_(bisglycinate|heme)$|双甘氨酸亚铁|ferrochel|血红素铁/i,
    iodine:      /^i_kelp$|海带天然碘/i,
    boron:       /^b_(glycinate|fructoborate)$|甘氨酸.*硼|螯合硼|果糖硼酸钙|fruitex/i,
    chromium:    /^cr_(picolinate|nicotinate)$|吡啶甲酸铬|烟酸.*铬|螯合铬/i,
    theanine:    /^theanine_sun$|suntheanine/i,
    choline:     /^ch_(cdp|agpc)$|胞磷胆碱|cdp-?choline|cognizin|alpha-?gpc/i,
    ps:          /^ps_sunflower$|向日葵源|sharp-?ps/i,
    gaba:        /^gaba_pharma$|pharmagaba/i,
    ashwagandha: /^ash_(ksm66|sensoril|shoden)$|ksm-?66|sensoril|shoden/i,
    rhodiola:    /^rhod_std$|标准化红景天/i,
    bacopa:      /^bac_branded$|bacognize|synapsa/i,
    lions_mane:  /^lm_fruiting$|子实体/i,
    astaxanthin: /^asta_branded$|astareal|bioastin/i,
    quercetin:   /^q_phytosome$|植物体|phytosome|emiq/i,
    berberine:   /^berb_dhb$|二氢小檗碱|dihydroberberine|植物体/i,
    resveratrol: /^resv_(ptero|trans)$|紫檀芪|pterostilbene|反式白藜芦醇/i,
    silymarin:   /^sil_phytosome$|水飞蓟植物体|siliphos|phytosome/i,
    pqq:         /^pqq_branded$|biopqq|mgcpqq/i,
    collagen:    /^col_(uc2|marine|bovine)$|uc-?ii|海洋鱼胶原|水解牛源/i,
    msm:         /^msm_opti$|optimsm/i,
    boswellia:   /^bos_branded$|5-?loxin|apr[eè]sflex/i,
    citrulline:  /^cit_(pure|malate)$|纯\s*l-?瓜氨酸|瓜氨酸苹果酸/i,
    garlic:      /^gar_aged$|陈年大蒜|kyolic/i
  };

  var GOOD_FORM_PATTERNS = {
    b1:          /硫胺素|盐酸硫胺|硝酸硫胺|thiamine/i,
    b2:          /r-?5-?p|磷酸核黄素|核黄素-?5/i,
    b9:          /亚叶酸|folinic/i,
    b12:         /羟钴胺|hydroxocobalamin/i,
    k2:          /mk-?4/i,
    mag:         /柠檬酸镁|氯化镁|海洋离子|citrate|chloride/i,
    se:          /硒代蛋氨酸|甘氨酸硒|高硒酵母|selenomethionine|selenoexcell/i,
    coq10:       /泛醌|ubiquinone/i,
    zn:          /葡萄糖酸锌|蛋氨酸锌|gluconate/i,
    // v10.0 新增 25 项良好形态
    calcium:     /^ca_algae$|海藻钙/i,
    iron:        /^fe_polysaccharide$|多糖铁|羰基铁/i,
    iodine:      /^i_iodide$|碘化物/i,
    boron:       /^b_citrate$|柠檬酸硼/i,
    chromium:    /^cr_gtf$|gtf|酵母铬/i,
    theanine:    /^theanine_std$|l-?茶氨酸/i,
    choline:     /^ch_pc$|磷脂酰胆碱/i,
    ps:          /^ps_soy$|大豆源/i,
    ashwagandha: /^ash_std$|标准化南非醉茄/i,
    bacopa:      /^bac_std$|标准化假马齿苋/i,
    astaxanthin: /^asta_natural$|雨生红球藻/i,
    berberine:   /^berb_hcl$|盐酸小檗碱/i,
    silymarin:   /^sil_std$|标准化水飞蓟/i,
    pqq:         /^pqq_std$|普通\s*pqq/i,
    hyaluronic:  /^ha_std$|透明质酸/i,
    msm:         /^msm_std$/i,
    boswellia:   /^bos_std$|标准化乳香/i,
    garlic:      /^gar_allicin$|标准化蒜素|肠溶/i
  };

  // 配体识别正则
  var MAG_GLYCINATE_RE = /甘氨酸镁|双甘氨酸镁|magnesium\s*(bis)?glycinate|mag_(bis)?glycinate/i;
  var MAG_LYSINATE_RE = /赖[氨胺]酸|lysinate/i;
  var MAG_TAURATE_RE = /牛磺酸镁|magnesium\s*taurat|mag_taurate/i;
  var MAG_ACETYL_TAURATE_RE = /乙酰牛磺酸镁|acetyl\s*taurinate|mag_acetyl_taurate/i;
  var CA_AKG_RE = /ca-?akg|α-酮戊二酸钙|钙|calcium/i;

  // 维 A / B3 形态分流与肝负荷避坑识别正则
  var BETA_CAROTENE_ONLY_RE = /^(?:β|beta)[-\s]?胡萝卜素$|^beta[_\s-]?carotene(?:_only)?$/i;
  var BETA_CAROTENE_PRESENT_RE = /(?:β|beta)[-\s_]?胡萝卜素|beta[_\s-]?carotene/i;
  var PREFORMED_VITA_RE = /视黄醇|视黄酯|鱼肝油|retinyl|retinol|palmitate|acetate|preformed/i;
  var NIACIN_FLUSH_RE = /^烟酸$|^烟酸\(niacin\)$|普通烟酸|nicotinic\s*acid|^niacin$/i;
  var NIACIN_NOFLUSH_RE = /烟酰胺|niacinamide|nicotinamide|肌醇六烟酸|无潮红|flush-?free|no-?flush|inositol\s*hexanicotinate/i;
  var NIACIN_HEPATOTOX_RE = /缓释烟酸|sustained[\s-]*release|extended[\s-]*release|time[d]?[\s-]*release|slo-?niacin|肌醇六烟酸|无潮红|flush-?free|no-?flush|inositol\s*hexanicotinate/i;

  // 生物利用度等效倍率推断正则（当 SKU 未显式给出 bio 字段且 kb.formLadders 未命中非 1 倍率时兜底；含 >1.0 增效与 <1.0 低吸收折减）
  var BIO_FALLBACK_RULES = {
    ala:         [{ re: /na-?r-?ala|稳定化r|r-?硫辛酸|r-?ala|^ala_r$|^na_rala$/i, mult: 2.0 }],
    coq10:       [
      { re: /泛醇|还原型|ubiquinol|kaneka|^coq10_ubiquinol$/i, mult: 1.8 },
      { re: /脂质体|胶束|liposomal|micell/i, mult: 1.5 }
    ],
    curcumin:    [{ re: /meriva|curcuwin|longvida|theracurmin|hydrocurc|bcm-?95|curcugreen|phytosome|植物体|磷脂复合物|固体脂质|胶束|^curc_(phytosome|longvida|curcuwin|theracurmin|bcm95)$/i, mult: 5.0 }],
    quercetin:   [{ re: /phytosome|emiq|植物体|磷脂|^q_phytosome$/i, mult: 5.0 }],
    berberine:   [{ re: /二氢小檗碱|dihydroberberine|\bdhb\b|phytosome|植物体|^berb_dhb$/i, mult: 3.0 }],
    silymarin:   [{ re: /siliphos|phytosome|植物体|磷脂|^sil_phytosome$/i, mult: 3.0 }],
    mag:         [
      { re: /^氧化镁$|^magnesium\s*oxide$/i, mult: 0.5 },
      { re: /缓冲.*甘氨酸镁|buffered/i, mult: 0.7 },
      { re: /复合镁.*氧化镁|含氧化镁|mag_oxide/i, mult: 0.6 },
      { re: /氧化镁|magnesium\s*oxide/i, mult: 0.5 },
      { re: /碳酸镁|常规镁盐|magnesium\s*carbonate/i, mult: 0.8 }
    ],
    vit_e:       [{ re: /合成.*dl-?[αa]|dl-?[αa]-?tocoph|dl-?[αa].*生育酚/i, mult: 0.5 }],
    b3:          [
      { re: /肌醇六烟酸|无潮红|flush-?free|no-?flush|inositol\s*hexanicotinate/i, mult: 0.4 },
      { re: /缓释烟酸|sustained[\s-]*release|extended[\s-]*release|time[d]?[\s-]*release|slo-?niacin/i, mult: 0.5 }
    ],
    zn:          [{ re: /无机锌|氧化锌|硫酸锌|zinc\s*(oxide|sulfate)/i, mult: 0.7 }],
    cu:          [{ re: /无机铜|氧化铜|硫酸铜|cupric\s*oxide|copper\s*(oxide|sulfate)/i, mult: 0.7 }],
    ashwagandha: [{ re: /^ash_root$|普通根粉/i, mult: 0.3 }]
  };

  // 离线兜底药物交互规则（当调用方未传入 kb 对象时确保核心高危交互仍可检出）
  var FALLBACK_DRUG_RULES = [
    {
      id: "warfarin",
      className: "维生素K拮抗剂类抗凝药（华法林等）",
      aliases: ["warfarin", "华法林", "抗凝药", "抗凝"],
      interactions: [
        { severity: "high", nutrientIds: ["k2"], title: "维生素K2可能拮抗华法林抗凝效果", action: "正在服抗凝药请勿自行增减维生素K2，调整前务必咨询主治医生并监测INR" },
        { severity: "high", nutrientIds: ["st_johns_wort"], flags: ["cyp3a4_strong"], title: "圣约翰草为强CYP3A4诱导剂，会大幅降低华法林抗凝活性", action: "正在服抗凝药严禁联用圣约翰草，请立即停用并咨询主治医生" },
        { severity: "medium", nutrientIds: ["epa", "dha", "vit_e", "garlic", "curcumin", "ginkgo"], flags: ["bleeding_caution"], title: "鱼油/维E/大蒜/姜黄素/银杏叶等成分可能增加出血倾向", action: "合并使用抗凝药时需医生评估剂量并留意瘀斑/出血迹象" }
      ]
    },
    {
      id: "levothyroxine",
      className: "甲状腺激素替代药（左甲状腺素等）",
      aliases: ["levothyroxine", "优甲乐", "左甲状腺素", "雷替斯", "加衡"],
      interactions: [
        { severity: "high", nutrientIds: ["mag", "calcium", "iron", "zn", "cu", "trace_m"], title: "二价/三价矿物质会显著螯合并降低左甲状腺素吸收", action: "钙、铁、镁、锌等矿物质必须与左甲状腺素至少间隔 4 小时服用" },
        { severity: "medium", nutrientIds: ["iodine", "ashwagandha"], title: "碘或南非醉茄可能影响甲状腺激素稳态", action: "甲状腺人群补充含碘或南非醉茄补剂前请咨询内分泌科医生" }
      ]
    },
    {
      id: "bisphosphonates",
      className: "双膦酸盐类抗骨质疏松药",
      aliases: ["bisphosphonates", "双膦酸盐", "阿仑膦酸钠", "福善美"],
      interactions: [
        { severity: "high", nutrientIds: ["calcium", "mag", "iron", "zn"], title: "钙镁铁锌会阻断双膦酸盐肠道吸收", action: "空腹服双膦酸盐后须与钙/镁/铁/锌至少间隔 2~4 小时" }
      ]
    },
    {
      id: "ssri_snri",
      className: "抗抑郁药（SSRI / SNRI / MAOI 等）",
      aliases: ["ssri", "snri", "maoi", "抗抑郁", "舍曲林", "氟西汀", "帕罗西汀", "文拉法辛", "度洛西汀"],
      interactions: [
        { severity: "high", nutrientIds: ["tryptophan", "five_htp", "st_johns_wort"], flags: ["serotonin_risk"], title: "L-色氨酸/5-HTP/圣约翰草与血清素能抗抑郁药联用存在血清素综合征风险", action: "正在服抗抑郁药人群请移除血清素通路成分并咨询精神科医生" }
      ]
    },
    {
      id: "antidiabetics",
      className: "降糖类药物（二甲双胍/磺脲类/胰岛素等）",
      aliases: ["antidiabetics", "降糖", "二甲双胍", "胰岛素", "格列", "司美格鲁肽", "metformin", "insulin"],
      interactions: [
        { severity: "medium", nutrientIds: ["berberine", "ala", "chromium"], title: "小檗碱/硫辛酸/铬叠加降糖药可能增加低血糖风险", action: "膳食营养素不能代替药物；联用期间请加强血糖监测并咨询医生" }
      ]
    },
    {
      id: "quinolones_tetracyclines",
      className: "喹诺酮/四环素类抗菌药物",
      aliases: ["quinolones", "tetracyclines", "喹诺酮", "四环素", "左氧氟沙星", "莫西沙星", "多西环素", "米诺环素"],
      interactions: [
        { severity: "high", nutrientIds: ["calcium", "mag", "iron", "zn", "cu"], title: "钙铁镁锌与喹诺酮/四环素形成难溶螯合物大幅降低药效", action: "服药前后至少间隔 2~4 小时再服用矿物质补剂" }
      ]
    },
    {
      id: "cyp3a4_narrow",
      className: "经 CYP3A4 / P-gp 代谢的处方药（他汀/免疫抑制剂/口服避孕药等）",
      aliases: ["cyp3a4", "他汀", "环孢素", "他克莫司", "地高辛", "阿托伐他汀", "辛伐他汀", "statin", "避孕药", "口服避孕药", "oral_contraceptives"],
      interactions: [
        { severity: "high", flags: ["pip"], title: "黑胡椒碱抑制 CYP3A4 与 P-gp，可能引起处方药血药浓度波动", action: "请避免含黑胡椒碱(Piperine/BioPerine)的配方并咨询临床药师" },
        { severity: "high", nutrientIds: ["st_johns_wort"], flags: ["cyp3a4_strong"], title: "圣约翰草为强 CYP3A4/P-gp 诱导剂，可大幅加速处方药代谢导致失效", action: "合用他汀、免疫抑制剂、口服避孕药等处方药时严禁联用圣约翰草，请咨询临床药师" }
      ]
    },
    {
      id: "antithyroid",
      className: "抗甲状腺药物（甲巯咪唑/丙硫氧嘧啶等）",
      aliases: ["antithyroid", "抗甲状腺", "甲巯咪唑", "赛治", "丙硫氧嘧啶", "胺碘酮"],
      interactions: [
        { severity: "high", nutrientIds: ["iodine"], title: "额外补碘可能干扰抗甲状腺药物控制方案", action: "甲亢或服抗甲状腺药人群请避开含碘补剂并遵医嘱" }
      ]
    },
    {
      id: "sedatives",
      className: "镇静安眠及中枢抑制类药物",
      aliases: ["sedatives", "安眠药", "镇静", "唑吡坦", "思诺思", "阿普唑仑", "劳拉西泮", "苯二氮"],
      interactions: [
        { severity: "medium", nutrientIds: ["melatonin", "gaba", "ashwagandha", "tryptophan"], title: "褪黑素/GABA/南非醉茄叠加镇静药可能增强嗜睡反应", action: "合并使用前请咨询医生，避免驾车或高空作业前叠加服用" }
      ]
    }
  ];

  // =========================================================================
  // 基础工具函数
  // =========================================================================

  function nowMs() {
    if (typeof performance !== "undefined" && typeof performance.now === "function") {
      return performance.now();
    }
    return Date.now();
  }

  function isPosNum(v) {
    return typeof v === "number" && Number.isFinite(v) && v > 0;
  }

  function round1(v) {
    if (!Number.isFinite(v)) return 0;
    return Math.round(v * 10) / 10;
  }

  function round2(v) {
    if (!Number.isFinite(v)) return 0;
    return Math.round(v * 100) / 100;
  }

  function round4(v) {
    if (!Number.isFinite(v)) return 0;
    return Math.round(v * 10000) / 10000;
  }

  function fmtComma(v) {
    if (!Number.isFinite(v)) return "0";
    var r = round2(v);
    var parts = String(r).split(".");
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    return parts.join(".");
  }

  function toFormString(raw) {
    if (raw == null) return "";
    if (Array.isArray(raw)) return raw.filter(Boolean).join("/");
    return String(raw).trim();
  }

  function normalizeOptions(rawOpts) {
    var src = rawOpts && typeof rawOpts === "object" ? rawOpts : {};
    var o = Object.assign({}, DEFAULTS, src);
    if (o.objective !== "monthly" && o.objective !== "bottles" && o.objective !== "premium") {
      o.objective = "monthly";
    }
    if (o.bioMode !== "label" && o.bioMode !== "bioequiv") {
      o.bioMode = "label";
    }
    if (src.storageMode === "auto_ambient" || src.storageMode === "auto_fridge" || src.storageMode === "custom") {
      o.storageMode = src.storageMode;
    } else if (Object.prototype.hasOwnProperty.call(src, "maxOpenDays") && src.maxOpenDays !== undefined && src.maxOpenDays !== null) {
      // 向后兼容：显式传 maxOpenDays 而未指定 storageMode 时走 custom 覆盖
      o.storageMode = "custom";
    } else {
      o.storageMode = "auto_ambient";
    }
    if (o.bStrategy !== "auto" && o.bStrategy !== "split" && o.bStrategy !== "combo") {
      o.bStrategy = "auto";
    }
    if (o.dkStrategy !== "auto" && o.dkStrategy !== "combo" && o.dkStrategy !== "split") {
      o.dkStrategy = "auto";
    }
    // 取消 6 人上限，支持任意正整数人数
    var rawPeople = Number(o.peopleCount);
    o.peopleCount = Number.isFinite(rawPeople) && rawPeople >= 1 ? Math.floor(rawPeople) : 1;
    o.maxOpenDays = Number(o.maxOpenDays);
    if (!Number.isFinite(o.maxOpenDays) || o.maxOpenDays < 0) o.maxOpenDays = DEFAULTS.maxOpenDays;
    o.maxDailyUnitsPerSku = Math.max(1, Math.min(12, Number(o.maxDailyUnitsPerSku) || DEFAULTS.maxDailyUnitsPerSku));
    o.allowAlternateDay = o.allowAlternateDay !== false;
    o.excludePiperine = o.excludePiperine !== false;
    o.excludeGummy = o.excludeGummy !== false;
    o.excludeCautionForms = o.excludeCautionForms !== false;
    o.lockedSpIds = Array.isArray(o.lockedSpIds) ? o.lockedSpIds.filter(Boolean).map(String) : [];
    o.excludedSpIds = Array.isArray(o.excludedSpIds) ? o.excludedSpIds.filter(Boolean).map(String) : [];
    o.minCoverageRatio = isPosNum(o.minCoverageRatio) ? Math.min(1.0, Math.max(0.5, o.minCoverageRatio)) : 0.90;
    o.milpTimeoutMs = isPosNum(o.milpTimeoutMs) ? o.milpTimeoutMs : DEFAULTS.milpTimeoutMs;
    o.milpTolerance = typeof o.milpTolerance === "number" && o.milpTolerance >= 0 ? o.milpTolerance : DEFAULTS.milpTolerance;
    o.maxCandidates = isPosNum(o.maxCandidates) ? Math.round(o.maxCandidates) : DEFAULTS.maxCandidates;
    o.userDrugs = Array.isArray(o.userDrugs) ? o.userDrugs.filter(Boolean).map(String) : [];
    var rawProf = Array.isArray(o.userProfiles) ? o.userProfiles : [];
    var seenProf = new Set();
    var cleanProf = [];
    for (var pi = 0; pi < rawProf.length; pi++) {
      var pid = String(rawProf[pi] || "").trim();
      if (VALID_RISK_PROFILES.has(pid) && !seenProf.has(pid)) {
        seenProf.add(pid);
        cleanProf.push(pid);
      }
    }
    o.userProfiles = cleanProf;
    return o;
  }

  function buildNutrientMeta(nutrientDb, kb) {
    var metaMap = {};
    var formTierMap = {};
    var formLabelToId = {};
    var formIdToLabel = {};
    var formBioMap = {};

    // 0) 若传入 kb.formLadders / kb.FORM_LADDERS，载入循证形态生物利用度倍率映射（含 >1.0 增效与 <1.0 折减）
    var kbLadders = kb && (kb.formLadders || kb.FORM_LADDERS);
    if (kbLadders && typeof kbLadders === "object") {
      for (var lnid in kbLadders) {
        if (!Object.prototype.hasOwnProperty.call(kbLadders, lnid)) continue;
        var lArr = kbLadders[lnid];
        if (!Array.isArray(lArr)) continue;
        formBioMap[lnid] = formBioMap[lnid] || {};
        for (var li = 0; li < lArr.length; li++) {
          var lItem = lArr[li];
          if (!lItem || !isPosNum(Number(lItem.bioMult))) continue;
          var bmVal = round2(Math.max(0.1, Math.min(20, Number(lItem.bioMult))));
          if (lItem.formId) formBioMap[lnid][String(lItem.formId).trim()] = bmVal;
          if (lItem.name) formBioMap[lnid][String(lItem.name).trim()] = bmVal;
        }
      }
    }

    // 1) 载入全量 67 项内置默认表
    for (var id in DEFAULT_NUTRIENT_META) {
      if (Object.prototype.hasOwnProperty.call(DEFAULT_NUTRIENT_META, id)) {
        metaMap[id] = {
          id: id,
          name: DEFAULT_NUTRIENT_META[id].name,
          unit: DEFAULT_NUTRIENT_META[id].unit,
          ref: DEFAULT_NUTRIENT_META[id].ref || 100,
          forms: []
        };
      }
    }

    // 2) 若传入 kb，合并其中的 ref/defaultTarget/name/unit 信息
    var kbNuts = kb && (kb.nutrients || kb.NUTRIENTS);
    if (kbNuts && typeof kbNuts === "object" && !Array.isArray(kbNuts)) {
      for (var knid in kbNuts) {
        if (!Object.prototype.hasOwnProperty.call(kbNuts, knid)) continue;
        var kn = kbNuts[knid];
        if (!kn || typeof kn !== "object") continue;
        var curM = metaMap[knid] || { id: knid, name: knid, unit: "", ref: 100, forms: [] };
        if (kn.name && !metaMap[knid]) curM.name = kn.name;
        if (kn.unit && !curM.unit) curM.unit = kn.unit;
        if (isPosNum(Number(kn.defaultTarget))) curM.ref = Number(kn.defaultTarget);
        metaMap[knid] = curM;
      }
    }

    // 3) 载入 catalog_nutrients.json 的 nutrients[]（权威形式分级与 label）
    var rawNuts = nutrientDb && nutrientDb.nutrients;
    var list = [];
    if (Array.isArray(rawNuts)) {
      list = rawNuts;
    } else if (rawNuts && typeof rawNuts === "object") {
      for (var k in rawNuts) {
        if (Object.prototype.hasOwnProperty.call(rawNuts, k)) {
          var item = rawNuts[k];
          if (item && typeof item === "object") {
            list.push(Object.assign({ id: k }, item));
          }
        }
      }
    }

    for (var i = 0; i < list.length; i++) {
      var n = list[i];
      if (!n || !n.id) continue;
      var nid = String(n.id);
      var prev = metaMap[nid];
      // 支持 155+ 动态成分自动继承 matrix.nutrients 的 defaultDose / unit / name / en / cat / forms
      var dynRef = isPosNum(Number(n.defaultDose))
        ? Number(n.defaultDose)
        : isPosNum(Number(n.defaultTarget))
          ? Number(n.defaultTarget)
          : ((prev && prev.ref) || 100);
      metaMap[nid] = {
        id: nid,
        name: n.name || (prev && prev.name) || nid,
        en: n.en || (prev && prev.en) || "",
        unit: n.unit != null && String(n.unit).trim() !== "" ? String(n.unit).trim() : ((prev && prev.unit) || ""),
        cat: n.cat || (prev && prev.cat) || "",
        aliases: Array.isArray(n.aliases) ? n.aliases : ((prev && prev.aliases) || []),
        defaultDose: isPosNum(Number(n.defaultDose)) ? Number(n.defaultDose) : dynRef,
        step: isPosNum(Number(n.step)) ? Number(n.step) : undefined,
        minDose: isPosNum(Number(n.minDose)) ? Number(n.minDose) : undefined,
        maxDose: isPosNum(Number(n.maxDose)) ? Number(n.maxDose) : undefined,
        popular: Boolean(n.popular),
        ref: dynRef,
        forms: Array.isArray(n.forms) ? n.forms : []
      };
      if (Array.isArray(n.forms)) {
        formTierMap[nid] = formTierMap[nid] || {};
        formLabelToId[nid] = formLabelToId[nid] || {};
        formIdToLabel[nid] = formIdToLabel[nid] || {};
        for (var j = 0; j < n.forms.length; j++) {
          var fm = n.forms[j];
          if (!fm || !fm.id) continue;
          var fid = String(fm.id);
          if (fm.tier) formTierMap[nid][fid] = String(fm.tier);
          if (fm.label) {
            var flab = String(fm.label).trim();
            formIdToLabel[nid][fid] = flab;
            formLabelToId[nid][flab.toLowerCase()] = fid.toLowerCase();
            if (fm.tier) formTierMap[nid][flab] = String(fm.tier);
          }
        }
      }
    }

    return {
      metaMap: metaMap,
      formTierMap: formTierMap,
      formLabelToId: formLabelToId,
      formIdToLabel: formIdToLabel,
      formBioMap: formBioMap
    };
  }

  // 统一解析 SKU 的基础结构（兼容标准 catalog_nutrients.json 与紧凑 schema）
  function extractSkuBase(sku) {
    var flagsObj = Object.assign({}, (sku && sku.flags) || {});
    var flArr = [];
    if (Array.isArray(sku && sku.fl)) {
      flArr = sku.fl.map(String);
    } else if (Array.isArray(flagsObj.fl)) {
      flArr = flagsObj.fl.map(String);
    }
    var flSet = new Set(flArr);

    // 同步顶层布尔/数值标记到 flagsObj
    if (sku && sku.pip && !flagsObj.pip) flagsObj.pip = 1;
    if (sku && sku.gummy && !flagsObj.gummy) flagsObj.gummy = 1;
    if (sku && sku.gfm != null && flagsObj.gfm == null) flagsObj.gfm = sku.gfm;
    if (flSet.has("mag_oxide_blend")) flagsObj.mag_oxide_blend = 1;
    if (flSet.has("preformed_vit_a")) flagsObj.preformed_vit_a = 1;
    if (flSet.has("beta_carotene_only")) flagsObj.beta_carotene_only = 1;
    if (flSet.has("niacin_flush")) flagsObj.niacin_flush = 1;
    if (flSet.has("has_iron")) flagsObj.has_iron = 1;
    if (flSet.has("malate_ligand")) flagsObj.malate_ligand = 1;
    if (flSet.has("serotonin_risk")) flagsObj.serotonin_risk = 1;
    if (flSet.has("cyp3a4_strong")) flagsObj.cyp3a4_strong = 1;
    if (flSet.has("bleeding_caution")) flagsObj.bleeding_caution = 1;
    if (flSet.has("niacin_hepatotox_watch")) flagsObj.niacin_hepatotox_watch = 1;
    if (flSet.has("beta_carotene_present")) flagsObj.beta_carotene_present = 1;
    if (flSet.has("liver_watch_herb")) flagsObj.liver_watch_herb = 1;

    var sn = isPosNum(Number(sku && sku.sn))
      ? Number(sku.sn)
      : isPosNum(Number(sku && sku.ss))
        ? Number(sku.ss)
        : 1;
    var dy = isPosNum(Number(sku && sku.dy))
      ? Number(sku.dy)
      : isPosNum(Number(sku && sku.sv))
        ? Number(sku.sv)
        : 0;
    var cnt = isPosNum(Number(sku && sku.cnt))
      ? Number(sku.cnt)
      : dy > 0
        ? dy * sn
        : 0;

    var rawU = {};
    var rawF = Object.assign({}, (sku && sku.f) || {});
    var fromCompactN = false;

    if (sku && sku.u && typeof sku.u === "object") {
      for (var uk in sku.u) {
        if (!Object.prototype.hasOwnProperty.call(sku.u, uk)) continue;
        var uv = Number(sku.u[uk]);
        if (isPosNum(uv)) rawU[uk] = uv;
      }
    } else if (sku && sku.n && typeof sku.n === "object") {
      // 紧凑 schema（n 通常为每份量，除以 ss/sn 折算为单单位量）
      fromCompactN = true;
      for (var nk in sku.n) {
        if (!Object.prototype.hasOwnProperty.call(sku.n, nk)) continue;
        var nv = sku.n[nk];
        if (nv && typeof nv === "object") {
          var amt = Number(nv.a != null ? nv.a : nv.amt != null ? nv.amt : nv.v);
          if (isPosNum(amt)) rawU[nk] = amt / sn;
          if (nv.f || nv.form) rawF[nk] = String(nv.f || nv.form);
        } else {
          var nNum = Number(nv);
          if (isPosNum(nNum)) rawU[nk] = nNum / sn;
        }
      }
    }

    // 针对 5-HTP / 圣约翰草 / 银杏叶，即使旧测试未手写 fl 数组也自动兜底补齐安全标记
    if (isPosNum(rawU.five_htp) || isPosNum(rawU.st_johns_wort)) {
      flagsObj.serotonin_risk = 1;
      if (!flSet.has("serotonin_risk")) {
        flSet.add("serotonin_risk");
        flArr.push("serotonin_risk");
      }
    }
    if (isPosNum(rawU.st_johns_wort)) {
      flagsObj.cyp3a4_strong = 1;
      if (!flSet.has("cyp3a4_strong")) {
        flSet.add("cyp3a4_strong");
        flArr.push("cyp3a4_strong");
      }
    }
    if (isPosNum(rawU.ginkgo)) {
      flagsObj.bleeding_caution = 1;
      if (!flSet.has("bleeding_caution")) {
        flSet.add("bleeding_caution");
        flArr.push("bleeding_caution");
      }
    }
    // 补齐缓释/无潮红烟酸、β-胡萝卜素存在标记、肝脏留意草本兜底标记
    if (isPosNum(rawU.b3) && NIACIN_HEPATOTOX_RE.test(toFormString(rawF.b3))) {
      flagsObj.niacin_hepatotox_watch = 1;
      if (!flSet.has("niacin_hepatotox_watch")) {
        flSet.add("niacin_hepatotox_watch");
        flArr.push("niacin_hepatotox_watch");
      }
    }
    if (flSet.has("beta_carotene_only") || (isPosNum(rawU.vit_a) && BETA_CAROTENE_PRESENT_RE.test(toFormString(rawF.vit_a)))) {
      flagsObj.beta_carotene_present = 1;
      if (!flSet.has("beta_carotene_present")) {
        flSet.add("beta_carotene_present");
        flArr.push("beta_carotene_present");
      }
    }
    if (flagsObj.niacin_hepatotox_watch || isPosNum(rawU.black_cohosh) || (isPosNum(rawU.egcg) && rawU.egcg * sn >= 400)) {
      flagsObj.liver_watch_herb = 1;
      if (!flSet.has("liver_watch_herb")) {
        flSet.add("liver_watch_herb");
        flArr.push("liver_watch_herb");
      }
    }

    var rawLig = (sku && sku.lig && typeof sku.lig === "object")
      ? sku.lig
      : (flagsObj.lig && typeof flagsObj.lig === "object")
        ? flagsObj.lig
        : null;
    var rawBio = (sku && sku.bio && typeof sku.bio === "object")
      ? sku.bio
      : (flagsObj.bio && typeof flagsObj.bio === "object")
        ? flagsObj.bio
        : null;

    return {
      sn: sn,
      dy: dy,
      cnt: cnt,
      rawU: rawU,
      rawF: rawF,
      flags: flagsObj,
      fl: flArr,
      flSet: flSet,
      rawLig: rawLig,
      rawBio: rawBio,
      fromCompactN: fromCompactN
    };
  }

  function getFormTier(formTierMap, nutId, formName, sku, flSet) {
    var f = toFormString(formName);
    var mapForNut = formTierMap && formTierMap[nutId];
    var flags = (sku && sku.flags) || {};
    var flS = flSet || (Array.isArray(sku && sku.fl) ? new Set(sku.fl) : null);

    // 显式安全标记优先（氧化镁与缓释/无潮红伤肝烟酸必标 caution）
    if (nutId === "mag" && ((flS && flS.has("mag_oxide_blend")) || flags.mag_oxide_blend)) {
      return "caution";
    }
    if (nutId === "b3" && ((flS && flS.has("niacin_hepatotox_watch")) || flags.niacin_hepatotox_watch || (f && NIACIN_HEPATOTOX_RE.test(f)))) {
      return "caution";
    }
    if (mapForNut && f && mapForNut[f]) {
      return mapForNut[f];
    }
    if (nutId === "b3" && flags.niacinamide) {
      return "good";
    }
    if (f) {
      if (nutId === "mag" && CAUTION_FORM_PATTERNS.mag.test(f)) return "caution";
      if (nutId === "b6" && PREFERRED_FORM_PATTERNS.b6.test(f)) return "preferred";
      if (nutId === "b9" && PREFERRED_FORM_PATTERNS.b9.test(f)) return "preferred";
      if (nutId === "b12" && PREFERRED_FORM_PATTERNS.b12.test(f)) return "preferred";
      if (nutId === "mag" && PREFERRED_FORM_PATTERNS.mag.test(f)) return "preferred";
      if (CAUTION_FORM_PATTERNS[nutId] && CAUTION_FORM_PATTERNS[nutId].test(f)) {
        return "caution";
      }
      if (PREFERRED_FORM_PATTERNS[nutId] && PREFERRED_FORM_PATTERNS[nutId].test(f)) {
        return "preferred";
      }
      if (GOOD_FORM_PATTERNS[nutId] && GOOD_FORM_PATTERNS[nutId].test(f)) {
        return "good";
      }
    }
    if (nutId === "d3" && flags.oil) {
      return "preferred";
    }
    if ((nutId === "epa" || nutId === "dha") && Number(flags.o3_purity) >= 75) {
      return "preferred";
    }
    return "standard";
  }

  // 获取某 SKU 针对某成分的生物利用度等效倍率（支持 >1.0 增效与 <1.0 低吸收折减；UL 始终按物理标示量核算）
  function getBioMultiplier(nutId, formName, rawBio, flags, flSet, formBioMap) {
    if (rawBio && isPosNum(Number(rawBio[nutId]))) {
      var explicit = Number(rawBio[nutId]);
      return round2(Math.max(0.1, Math.min(20, explicit)));
    }
    var f = toFormString(formName);
    var mapForNut = formBioMap && formBioMap[nutId];
    if (mapForNut && f && isPosNum(mapForNut[f]) && Math.abs(mapForNut[f] - 1.0) > 1e-6) {
      return mapForNut[f];
    }
    var rules = BIO_FALLBACK_RULES[nutId];
    if (rules && f) {
      for (var i = 0; i < rules.length; i++) {
        if (rules[i].re.test(f)) return rules[i].mult;
      }
    }
    if (nutId === "mag" && ((flSet && flSet.has("mag_oxide_blend")) || (flags && flags.mag_oxide_blend))) {
      return 0.6;
    }
    if (nutId === "b3" && ((flSet && flSet.has("niacin_hepatotox_watch")) || (flags && flags.niacin_hepatotox_watch))) {
      return 0.4;
    }
    if (nutId === "curcumin" && flags && flags.pip) {
      return 2.5;
    }
    return 1.0;
  }

  // 判定某 SKU 的维生素 A 是否为纯 β-胡萝卜素（豁免视黄醇 10,000 IU 肝毒上限）
  function isPureBetaCarotene(formName, flSet) {
    if (flSet && flSet.has("preformed_vit_a")) return false;
    if (flSet && flSet.has("beta_carotene_only")) return true;
    var f = toFormString(formName);
    if (!f) return false;
    if (PREFORMED_VITA_RE.test(f)) return false;
    return BETA_CAROTENE_ONLY_RE.test(f);
  }

  // 判定某 SKU 的维生素 B3 是否为可致潮红的游离烟酸
  function isFlushNiacin(formName, flSet, flags) {
    if (flSet && flSet.has("niacin_flush")) return true;
    if (flags && flags.niacinamide) return false;
    var f = toFormString(formName);
    if (!f) return false;
    if (NIACIN_NOFLUSH_RE.test(f)) return false;
    return NIACIN_FLUSH_RE.test(f);
  }

  // 形态筛选：精确相等匹配优先（支持英文 formId 与中文 label 互认）；仅当当前库内完全无任何 SKU 精确等于 pat 时才回退子串匹配
  function formMatchesList(formName, allowedList, exactFormSet, labelToIdMap) {
    if (!Array.isArray(allowedList) || allowedList.length === 0) return true;
    var f = toFormString(formName).toLowerCase();
    if (!f) return false;
    for (var i = 0; i < allowedList.length; i++) {
      var pat = String(allowedList[i] || "").trim().toLowerCase();
      if (!pat) continue;
      if (f === pat) return true;
      var mappedPat = labelToIdMap && labelToIdMap[pat] ? labelToIdMap[pat] : "";
      if (mappedPat && f === mappedPat) return true;
      var hasExactInCatalog = Boolean(
        exactFormSet && (exactFormSet.has(pat) || (mappedPat && exactFormSet.has(mappedPat)))
      );
      if (!hasExactInCatalog && (f.indexOf(pat) !== -1 || pat.indexOf(f) !== -1)) {
        return true;
      }
    }
    return false;
  }

  // 按 minQty 与 qtyStep（BOGO 偶数步进）规整购买瓶数
  function alignPurchaseQty(rawQty, minQty, qtyStep) {
    var step = qtyStep > 1 ? Math.trunc(qtyStep) : 1;
    var minQ = Math.max(1, Math.trunc(Number(minQty) || 1));
    var need = Math.max(minQ, Math.ceil(rawQty - 1e-9));
    if (step > 1) {
      need = Math.ceil(need / step) * step;
    }
    return need;
  }

  // 按成分与剂型自动计算循证储存与单瓶开盖保鲜建议（常温/冷藏/严禁进冰箱防结露）
  function getStorageDoiIds(code, kb) {
    var sg = kb && (kb.storageGuide || kb.STORAGE_GUIDE);
    var cat = sg && sg.categories && sg.categories[code] ? sg.categories[code] : (sg && sg[code] ? sg[code] : null);
    if (cat && Array.isArray(cat.doiIds)) {
      return cat.doiIds.slice();
    }
    return (STORAGE_FALLBACK_DOIS[code] || []).slice();
  }

  function computeStorageAdvice(skuBase, title, spec, storageMode, maxOpenDays, kb) {
    var rawU = (skuBase && skuBase.rawU) || {};
    var rawF = (skuBase && skuBase.rawF) || {};
    var flags = (skuBase && skuBase.flags) || {};
    var textBlob = String(title || "") + " " + String(spec || "");

    var probForm = toFormString(rawF.probiotic);
    var isNonSporeProbiotic = isPosNum(rawU.probiotic) && !/prob_spore|芽孢/i.test(probForm);
    var isPufaOil = isPosNum(rawU.epa) || isPosNum(rawU.dha) || isPosNum(rawU.gla) ||
      isPosNum(rawU.flax_ala) || isPosNum(rawU.black_seed) || isPosNum(rawU.sea_buckthorn);
    var isLiquidLiposomalOrOil = /液体鱼油|滴剂鱼油|液态脂质体|液体脂质体|liquid\s*(fish|omega|liposomal)/i.test(textBlob);

    var code = "cool_dry_no_fridge";
    var ambientDays = 240;
    var fridgeDays = 240;
    var fridgeRecommended = false;
    var doNotRefrigerate = true;
    var badge = "";
    var reason = "";

    if (isNonSporeProbiotic) {
      code = "refrigerate";
      ambientDays = 60;
      fridgeDays = 90;
      fridgeRecommended = true;
      doNotRefrigerate = false;
      reason = "非芽孢活菌益生菌常温易衰减，开盖后建议 2–8℃ 密封冷藏（≤90天，常温≤60天）；取用快取快放、拧紧瓶盖防结露";
    } else if (isPufaOil || isLiquidLiposomalOrOil) {
      code = "refrigerate";
      ambientDays = 60;
      fridgeDays = 120;
      fridgeRecommended = true;
      doNotRefrigerate = false;
      reason = "多不饱和脂肪酸（鱼油/磷虾油/亚麻籽/月见草等）及液态脂质体开盖易氧化，建议 2–8℃ 密封冷藏（≤120天，常温≤60天）；软胶囊须快取快放防冷凝结露";
    } else {
      var isHygroscopic = isPosNum(rawU.nac) || isPosNum(rawU.ala) || isPosNum(rawU.same) ||
        isPosNum(rawU.creatine) || isPosNum(rawU.glycine) || isPosNum(rawU.glutamine) ||
        isPosNum(rawU.collagen) || isPosNum(rawU.inulin_prebiotic) || isPosNum(rawU.psyllium) ||
        /粉|powder|勺|scoop/i.test(textBlob);
      var isFatSolubleOil = !isHygroscopic && (
        Boolean(flags.oil) ||
        (
          (isPosNum(rawU.d3) || isPosNum(rawU.k2) || isPosNum(rawU.vit_e) || isPosNum(rawU.coq10) ||
            isPosNum(rawU.lutein) || isPosNum(rawU.zeax) || isPosNum(rawU.astaxanthin) ||
            isPosNum(rawU.lycopene) || isPosNum(rawU.vit_a)) &&
          !flags.b_complex && !flags.multi
        )
      );

      if (isFatSolubleOil) {
        code = "cool_dark_oil";
        ambientDays = 180;
        fridgeDays = 180;
        fridgeRecommended = false;
        doNotRefrigerate = false;
        reason = "D3/K2/E/辅酶Q10/叶黄素/虾青素等脂溶性软胶囊常温避光阴凉（<25℃）保存即可（≤180天），避免高温粘连；仅夏季无空调 >30℃ 可短期密封冷藏";
      } else if (isHygroscopic) {
        code = "cool_dry_no_fridge";
        ambientDays = isPosNum(rawU.nac) ? 120 : 150;
        fridgeDays = ambientDays;
        fridgeRecommended = false;
        doNotRefrigerate = true;
        reason = "切勿放冰箱！NAC、纯粉剂与 R-ALA 极易吸潮结块或发味，家用冰箱开合温差会在瓶内壁产生冷凝结露反而加速潮解与失活；常温 15–25℃ 留干燥剂避光拧紧即可";
      } else {
        code = "cool_dry_no_fridge";
        ambientDays = 240;
        fridgeDays = 240;
        fridgeRecommended = false;
        doNotRefrigerate = true;
        reason = "切勿放冰箱！B族、维C、矿物质片与常规硬胶囊放入冰箱易因温差冷凝结露导致吸潮、斑点氧化与降解；常温 15–25℃ 阴凉干燥留干燥剂保存即可";
      }
    }

    var isCustomUnlimited = storageMode === "custom" && Number(maxOpenDays) === 0;
    var recDays = storageMode === "auto_fridge"
      ? fridgeDays
      : storageMode === "custom"
        ? (isCustomUnlimited ? 0 : (isPosNum(maxOpenDays) ? maxOpenDays : ambientDays))
        : ambientDays;

    if (code === "refrigerate") {
      badge = isCustomUnlimited
        ? "🧊 建议冷藏 · 开盖天数不限"
        : storageMode === "auto_fridge"
          ? ("🧊 开盖建议冷藏 · ≤" + fridgeDays + "天")
          : ("🧊 建议冷藏(常温≤" + ambientDays + "天/冷藏≤" + fridgeDays + "天)");
    } else if (code === "cool_dark_oil") {
      badge = isCustomUnlimited
        ? "🌤️ 避光阴凉 · 开盖天数不限"
        : ("🌤️ 避光阴凉 · ≤" + recDays + "天");
    } else {
      badge = isCustomUnlimited
        ? "🚫 切勿进冰箱防结露 · 开盖天数不限"
        : ("🚫 切勿进冰箱防结露 · ≤" + recDays + "天");
    }

    return {
      code: code,
      badge: badge,
      recommendedDays: recDays,
      ambientDays: ambientDays,
      fridgeDays: fridgeDays,
      fridgeRecommended: fridgeRecommended,
      doNotRefrigerate: doNotRefrigerate,
      reason: reason,
      doiIds: getStorageDoiIds(code, kb)
    };
  }

  function formatDoseSchedule(dailyUnits) {
    var d = round2(dailyUnits);
    if (Math.abs(d - 0.5) < 1e-6) return "隔日 1 单位";
    if (Math.abs(d - Math.round(d)) < 1e-6) return "每日 " + Math.round(d) + " 单位";
    return "每日 " + d + " 单位";
  }

  // =========================================================================
  // Step 1: 扣除自备补剂，计算净缺口
  // =========================================================================

  function computeNetTargets(rawTargets, selfItems, metaMap) {
    var selfTotals = {};
    var selfBreakdown = {};
    var selfMeta = { preformedVitA: 0, betaCaroteneIU: 0, flushNiacin: 0 };
    var items = Array.isArray(selfItems) ? selfItems : [];

    for (var i = 0; i < items.length; i++) {
      var si = items[i];
      if (!si || typeof si !== "object") continue;
      var sName = String(si.name || si.title || ("自备补剂#" + (i + 1)));
      var nuts = si.nutrients || si.u || {};
      if (!nuts || typeof nuts !== "object") continue;
      for (var nid in nuts) {
        if (!Object.prototype.hasOwnProperty.call(nuts, nid)) continue;
        var amt = Number(nuts[nid]);
        if (!isPosNum(amt)) continue;
        selfTotals[nid] = (selfTotals[nid] || 0) + amt;
        if (nid === "vit_a") {
          if (si.betaCaroteneOnly || /β|beta.*胡萝卜素|carotene/i.test(sName)) {
            selfMeta.betaCaroteneIU += amt;
          } else {
            selfMeta.preformedVitA += amt;
          }
        }
        if (nid === "b3" && (si.niacinFlush || (/烟酸/.test(sName) && !/烟酰胺|无潮红/.test(sName)))) {
          selfMeta.flushNiacin += amt;
        }
        if (!selfBreakdown[nid]) selfBreakdown[nid] = [];
        selfBreakdown[nid].push({ type: "self", name: sName, amount: round2(amt) });
      }
    }

    // 合并同 ID 目标（防止重复传入）
    var targetList = [];
    var targetMap = {};
    var tArr = Array.isArray(rawTargets) ? rawTargets : [];
    for (var j = 0; j < tArr.length; j++) {
      var t = tArr[j];
      if (!t || !t.id) continue;
      var id = String(t.id);
      var amtTarget = Number(t.target);
      if (!isPosNum(amtTarget)) continue;

      if (targetMap[id]) {
        targetMap[id].target += amtTarget;
        continue;
      }
      var selfAmt = selfTotals[id] || 0;
      var netAmt = Math.max(0, amtTarget - selfAmt);
      var coveredBySelf = selfAmt >= amtTarget * 0.9999;
      if (coveredBySelf) netAmt = 0;

      var allowForms = Array.isArray(t.allowForms) && t.allowForms.length > 0 ? t.allowForms.slice() : null;
      var forms = Array.isArray(t.forms) && t.forms.length > 0 ? t.forms.slice() : null;
      var formPref = null;
      if (Array.isArray(t.formPref) && t.formPref.length > 0) {
        formPref = t.formPref.slice();
      } else if (typeof t.formPref === "string" && t.formPref.trim()) {
        formPref = [t.formPref.trim()];
      }

      var mode = t.mode === "single" || t.mode === "combo" ? t.mode : "auto";
      var meta = (metaMap && metaMap[id]) || DEFAULT_NUTRIENT_META[id] || { name: id, unit: "" };

      var entry = {
        id: id,
        name: meta.name || id,
        unit: meta.unit || "",
        target: amtTarget,
        selfAmount: selfAmt,
        netTarget: netAmt,
        coveredBySelf: coveredBySelf,
        allowForms: allowForms,
        forms: forms,
        formPref: formPref,
        mode: mode,
        selfSources: selfBreakdown[id] || []
      };
      targetList.push(entry);
      targetMap[id] = entry;
    }

    // 重算合并后的 netTarget
    for (var k = 0; k < targetList.length; k++) {
      var te = targetList[k];
      te.netTarget = Math.max(0, te.target - te.selfAmount);
      te.coveredBySelf = te.selfAmount >= te.target * 0.9999;
      if (te.coveredBySelf) te.netTarget = 0;
    }

    return {
      targets: targetList,
      targetMap: targetMap,
      activeTargets: targetList.filter(function (x) { return x.netTarget > 0; }),
      selfTotals: selfTotals,
      selfBreakdown: selfBreakdown,
      selfMeta: selfMeta
    };
  }

  // =========================================================================
  // Step 2: 全量跨配体解析 + 生物利用度等效计算 + 候选池构建
  // =========================================================================

  function computeEffectiveNutrients(skuBase, bioMode, formBioMap) {
    var rawU = skuBase.rawU;
    var rawF = skuBase.rawF;
    var flags = skuBase.flags;
    var flSet = skuBase.flSet;
    var rawLig = skuBase.rawLig;
    var rawBio = skuBase.rawBio;
    var snDiv = skuBase.fromCompactN ? skuBase.sn : 1;

    var directU = {};
    var labelU = {};   // 直接 + 跨配体增量（物理标示量，用于 UL 护栏与真实总量）
    var solveU = {};   // MILP 覆盖量（bioequiv 模式下直含成分乘 bioMult，label 模式与 labelU 相同）
    var bioMults = {};
    var ligPerUnit = {};     // 每个附带配体净增量（per-unit）
    var ligMetaPerUnit = {}; // { [targetNut]: { sourceNut, sourceLabel, amount } }

    for (var k in rawU) {
      if (!Object.prototype.hasOwnProperty.call(rawU, k)) continue;
      var v = Number(rawU[k]);
      if (!isPosNum(v)) continue;
      directU[k] = v;
      labelU[k] = v;
      var bm = getBioMultiplier(k, rawF[k], rawBio, flags, flSet, formBioMap);
      bioMults[k] = bm;
      solveU[k] = bioMode === "bioequiv" ? v * bm : v;
    }

    // 收集该 SKU 的全部跨配体贡献（优先读 sku.lig，向后兼容 flags.gfm 与形态自动推导）
    var candLig = {};
    if (rawLig) {
      for (var lk in rawLig) {
        if (!Object.prototype.hasOwnProperty.call(rawLig, lk)) continue;
        var lv = Number(rawLig[lk]);
        if (isPosNum(lv)) {
          candLig[lk] = lv / snDiv;
        }
      }
    }

    var magFormStr = toFormString(rawF.mag);
    var magIsOxide = (flSet && flSet.has("mag_oxide_blend")) || Boolean(flags.mag_oxide_blend) || CAUTION_FORM_PATTERNS.mag.test(magFormStr);

    // 1) 甘氨酸镁 -> 甘氨酸（向后兼容旧 gfm 字段：同时支持直接 mg 与 mag * gfm 倍率）
    if (!isPosNum(candLig.glycine)) {
      var gfmRaw = Number(flags.gfm);
      if (isPosNum(gfmRaw)) {
        if (isPosNum(directU.mag) && gfmRaw <= 12 && directU.mag >= 25 && gfmRaw < directU.mag) {
          candLig.glycine = Math.round(directU.mag * gfmRaw);
        } else {
          candLig.glycine = gfmRaw / snDiv;
        }
      } else if (isPosNum(directU.mag) && !magIsOxide && MAG_GLYCINATE_RE.test(magFormStr)) {
        var gRatio = MAG_LYSINATE_RE.test(magFormStr) ? 3.0 : 6.0;
        candLig.glycine = Math.round(directU.mag * gRatio);
      }
    }

    // 2) 牛磺酸镁 / 乙酰牛磺酸镁 -> 牛磺酸
    if (!isPosNum(candLig.taurine) && isPosNum(directU.mag) && !magIsOxide) {
      if (MAG_ACETYL_TAURATE_RE.test(magFormStr)) {
        candLig.taurine = Math.round(directU.mag * 11.5);
      } else if (MAG_TAURATE_RE.test(magFormStr)) {
        candLig.taurine = Math.round(directU.mag * 10.0);
      }
    }

    // 3) Ca-AKG -> 元素钙
    var akgFormStr = toFormString(rawF.akg);
    if (!isPosNum(candLig.calcium) && isPosNum(directU.akg) && CA_AKG_RE.test(akgFormStr) && !/aakg|精氨酸|arginine/i.test(akgFormStr)) {
      candLig.calcium = Math.round(directU.akg * 0.18);
    }

    // 合并跨配体增量到 labelU / solveU（避免与成分表直标量重复累加）
    for (var targetNut in candLig) {
      if (!Object.prototype.hasOwnProperty.call(candLig, targetNut)) continue;
      var ligAmt = candLig[targetNut];
      if (!isPosNum(ligAmt)) continue;

      var directAmt = directU[targetNut] || 0;
      var netLigDelta = 0;
      if (directAmt > 0) {
        if (ligAmt > directAmt + 1e-6) {
          netLigDelta = ligAmt - directAmt;
          labelU[targetNut] = ligAmt;
          solveU[targetNut] = (bioMode === "bioequiv" ? directAmt * (bioMults[targetNut] || 1) : directAmt) + netLigDelta;
        } else {
          // 成分表已直标更高量，不重复累加
          netLigDelta = 0;
        }
      } else {
        netLigDelta = ligAmt;
        labelU[targetNut] = ligAmt;
        solveU[targetNut] = ligAmt;
        if (!bioMults[targetNut]) bioMults[targetNut] = 1.0;
      }

      if (netLigDelta > 0) {
        ligPerUnit[targetNut] = netLigDelta;
        var lDef = LIGAND_SOURCES[targetNut];
        var srcNut = lDef ? lDef.sourceNut : (Object.keys(directU)[0] || "combo");
        var srcLabel = lDef ? lDef.sourceLabel : ((DEFAULT_NUTRIENT_META[srcNut] && DEFAULT_NUTRIENT_META[srcNut].name) || srcNut);
        if (targetNut === "taurine" && MAG_ACETYL_TAURATE_RE.test(magFormStr)) {
          srcLabel = "乙酰牛磺酸镁";
        }
        ligMetaPerUnit[targetNut] = {
          sourceNut: srcNut,
          sourceLabel: srcLabel,
          amount: netLigDelta
        };
      }
    }

    // 形态分流单粒量（用于维 A 视黄醇独立 UL 与 B3 游离烟酸潮红阈值）
    var vitADose = labelU.vit_a || 0;
    var pureBeta = vitADose > 0 && isPureBetaCarotene(rawF.vit_a, flSet);
    var preformedVitAPerUnit = pureBeta ? 0 : vitADose;
    var betaCarotenePerUnit = pureBeta ? vitADose : 0;

    var b3Dose = labelU.b3 || 0;
    var flushNiacinPerUnit = (b3Dose > 0 && isFlushNiacin(rawF.b3, flSet, flags)) ? b3Dose : 0;

    return {
      directU: directU,
      labelU: labelU,
      solveU: solveU,
      bioMults: bioMults,
      ligPerUnit: ligPerUnit,
      ligMetaPerUnit: ligMetaPerUnit,
      magGlyPerUnit: ligPerUnit.glycine || 0,
      preformedVitAPerUnit: preformedVitAPerUnit,
      betaCarotenePerUnit: betaCarotenePerUnit,
      flushNiacinPerUnit: flushNiacinPerUnit
    };
  }

  // 快速预筛：判断 SKU 是否有可能覆盖 activeSet 中的任意目标（零正则、零对象分配，将 5379 SKU 扫描提速 4x）
  function skuMayTouchActive(sku, activeSet, hasGlyTarget, hasTauTarget, hasCaTarget) {
    var uObj = sku.u || sku.n;
    if (!uObj || typeof uObj !== "object") return false;
    for (var k in uObj) {
      if (!Object.prototype.hasOwnProperty.call(uObj, k)) continue;
      if (activeSet.has(k)) return true;
    }
    if (sku.lig && typeof sku.lig === "object") {
      for (var lk in sku.lig) {
        if (Object.prototype.hasOwnProperty.call(sku.lig, lk) && activeSet.has(lk)) return true;
      }
    }
    if (hasGlyTarget && uObj.mag != null) return true;
    if (hasTauTarget && uObj.mag != null) return true;
    if (hasCaTarget && uObj.akg != null) return true;
    return false;
  }

  function buildPoolFromEligible(eligible, totalSkus, targetState, options, ulCaps, stepSize) {
    var activeTargets = targetState.activeTargets;
    var activeIds = activeTargets.map(function (t) { return t.id; });
    var targetMap = targetState.targetMap;

    var selectedMap = {};
    var pool = [];
    function addToPool(cand) {
      if (!selectedMap[cand.spId]) {
        selectedMap[cand.spId] = true;
        pool.push(cand);
        return true;
      }
      return false;
    }

    if (eligible.length <= options.maxCandidates) {
      pool = eligible.slice();
    } else {
      for (var li = 0; li < eligible.length; li++) {
        if (eligible[li].isLocked) addToPool(eligible[li]);
      }

      var combos = eligible.filter(function (c) {
        if (c.coveredActive.length < 2) return false;
        if (c.isBCombo || c.isDKCombo) return true;
        var realHits = 0;
        for (var rhi = 0; rhi < c.coveredActive.length; rhi++) {
          var rhId = c.coveredActive[rhi];
          if (c.effU[rhId] * c.maxSteps * stepSize >= targetMap[rhId].netTarget * 0.15) {
            realHits++;
          }
        }
        return realHits >= 2;
      });
      combos.sort(function (a, b) {
        return scoreComboCandidate(a, targetMap, options) - scoreComboCandidate(b, targetMap, options);
      });
      var comboCap = activeIds.length >= 6
        ? Math.min(10, Math.floor(options.maxCandidates * 0.22))
        : Math.min(14, Math.max(8, Math.floor(options.maxCandidates * 0.25)));
      var comboSigCounts = {};
      var perSigLimit = activeIds.length >= 6 ? 2 : 3;
      function addComboWithSigCap(cand) {
        var sig = cand.coveredActive.slice().sort().join(",");
        var used = comboSigCounts[sig] || 0;
        if (used >= perSigLimit) return false;
        if (addToPool(cand)) {
          comboSigCounts[sig] = used + 1;
          return true;
        }
        return false;
      }
      var bCombos = combos.filter(function (c) { return c.isBCombo; });
      var dkCombos = combos.filter(function (c) { return c.isDKCombo; });
      for (var bi = 0; bi < bCombos.length && bi < 6; bi++) {
        if (pool.length >= comboCap + options.lockedSpIds.length) break;
        addComboWithSigCap(bCombos[bi]);
      }
      for (var di = 0; di < dkCombos.length && di < 6; di++) {
        if (pool.length >= comboCap + options.lockedSpIds.length) break;
        addComboWithSigCap(dkCombos[di]);
      }
      for (var ci2 = 0; ci2 < combos.length && pool.length < comboCap + options.lockedSpIds.length; ci2++) {
        addComboWithSigCap(combos[ci2]);
      }

      var targetPoolCap = activeIds.length >= 7
        ? Math.min(options.maxCandidates, 36)
        : activeIds.length >= 5
          ? Math.min(options.maxCandidates, 42)
          : Math.min(options.maxCandidates, 46);
      var perTargetMax = activeIds.length >= 7 ? 3 : activeIds.length >= 5 ? 4 : 6;
      var perTargetQueues = [];
      for (var ai = 0; ai < activeIds.length; ai++) {
        var nid = activeIds[ai];
        var need = targetMap[nid].netTarget;
        var nutAll = eligible.filter(function (c) { return isPosNum(c.effU[nid]); });
        var nutSingles = nutAll.filter(function (c) { return c.coveredActive.length === 1; });
        var nutCands = nutSingles.length >= 2 ? nutSingles : nutAll;

        var byMonthly = nutCands.slice().sort(function (a, b) {
          var ca = (a.unitPrice * 30 * need) / a.effU[nid];
          var cb = (b.unitPrice * 30 * need) / b.effU[nid];
          return ca - cb;
        });
        var byPremium = nutCands
          .filter(function (c) { return c.tiers[nid] === "preferred" || c.tiers[nid] === "good"; })
          .sort(function (a, b) {
            var wa = a.tiers[nid] === "preferred" ? 0.6 : 1.0;
            var wb = b.tiers[nid] === "preferred" ? 0.6 : 1.0;
            return (wa * a.unitPrice * need) / a.effU[nid] - (wb * b.unitPrice * need) / b.effU[nid];
          });
        var byFirstBuy = nutCands.slice().sort(function (a, b) {
          return a.firstBuyCost - b.firstBuyCost;
        });

        var q = [];
        var seenQ = {};
        function pushQ(item) {
          if (item && !seenQ[item.spId]) {
            seenQ[item.spId] = true;
            q.push(item);
          }
        }
        var maxLen = Math.min(perTargetMax, Math.max(byMonthly.length, byPremium.length, byFirstBuy.length));
        for (var r = 0; r < maxLen && q.length < perTargetMax; r++) {
          if (r < byMonthly.length) pushQ(byMonthly[r]);
          if (r < 2 && r < byPremium.length) pushQ(byPremium[r]);
          if (r < 1 && r < byFirstBuy.length) pushQ(byFirstBuy[r]);
        }
        perTargetQueues.push({ q: q, cursor: 0 });
      }

      var progressed = true;
      while (pool.length < targetPoolCap && progressed) {
        progressed = false;
        for (var qi = 0; qi < perTargetQueues.length && pool.length < targetPoolCap; qi++) {
          var pq = perTargetQueues[qi];
          while (pq.cursor < pq.q.length) {
            var nextCand = pq.q[pq.cursor++];
            if (addToPool(nextCand)) {
              progressed = true;
              break;
            }
          }
        }
      }
    }

    return {
      totalSkus: totalSkus,
      eligible: eligible,
      pool: pool,
      ulCaps: ulCaps,
      stepSize: stepSize
    };
  }

  function buildCandidatePool(nutrientDb, priceLookup, targetState, metaInfo, options, warnings, kb) {
    var skusObj = (nutrientDb && nutrientDb.skus) || {};
    var activeTargets = targetState.activeTargets;
    var activeIds = activeTargets.map(function (t) { return t.id; });
    var activeSet = new Set(activeIds);
    var targetMap = targetState.targetMap;
    var hasGlyTarget = activeSet.has("glycine");
    var hasTauTarget = activeSet.has("taurine");
    var hasCaTarget = activeSet.has("calcium");
    var hasD3AndK2 = activeSet.has("d3") && activeSet.has("k2");

    var profileSet = new Set(options.userProfiles || []);
    var hasIronTarget = Boolean(targetMap.iron);
    var userLockedHepatotoxB3 = Boolean(
      targetMap.b3 && (
        (targetMap.b3.allowForms && targetMap.b3.allowForms.some(function (x) { return NIACIN_HEPATOTOX_RE.test(String(x)); })) ||
        (targetMap.b3.forms && targetMap.b3.forms.some(function (x) { return NIACIN_HEPATOTOX_RE.test(String(x)); }))
      )
    );

    var lockedSet = new Set(options.lockedSpIds);
    var excludedSet = new Set(options.excludedSpIds);
    var stepSize = options.allowAlternateDay ? 0.5 : 1.0;
    var maxSteps = Math.max(1, Math.round(options.maxDailyUnitsPerSku / stepSize));

    // 构建安全上限表（目标营养素按正式 UL，非目标附带成分按更保守的 incidentalUl）
    var ulCaps = {};
    for (var ulId in SAFETY_UL) {
      if (!Object.prototype.hasOwnProperty.call(SAFETY_UL, ulId)) continue;
      var ulDef = SAFETY_UL[ulId];
      var isTargetedUl = Boolean(targetMap[ulId]);
      var baseUl = isTargetedUl ? ulDef.ul : (ulDef.incidentalUl || ulDef.ul);
      var reqT = isTargetedUl ? targetMap[ulId].target : 0;
      var selfA = ulId === "vit_a"
        ? (targetState.selfMeta ? targetState.selfMeta.preformedVitA : (targetState.selfTotals.vit_a || 0))
        : (targetState.selfTotals[ulId] || 0);
      var softUl = ulId === "vit_a"
        ? baseUl
        : Math.max(baseUl, reqT * 1.15);
      if (isTargetedUl && targetMap[ulId].coveredBySelf) {
        softUl = Math.min(softUl, Math.max(reqT * 1.15, selfA * 1.05));
      }
      var headroom = Math.max(0, softUl - selfA);
      ulCaps[ulId] = {
        softUl: softUl,
        headroom: headroom,
        hardPerSku: Math.max(ulDef.ul * 1.5, reqT * 1.6)
      };
    }

    for (var ti = 0; ti < targetState.targets.length; ti++) {
      var tg = targetState.targets[ti];
      if (tg.coveredBySelf && !ulCaps[tg.id]) {
        ulCaps[tg.id] = {
          softUl: Math.max(tg.target * 1.15, tg.selfAmount * 1.05),
          headroom: Math.max(0, tg.target * 1.15 - tg.selfAmount),
          hardPerSku: Infinity
        };
      }
    }

    // 仅为需要形态筛选/偏好的活跃营养素预索引精确形态集合（大幅减少 5379 SKU 全库冷扫描耗时）
    var needFormIndexIds = [];
    for (var fi = 0; fi < activeTargets.length; fi++) {
      var ftg = activeTargets[fi];
      if (ftg.forms || ftg.allowForms || ftg.formPref) {
        needFormIndexIds.push(ftg.id);
      }
    }
    var exactFormsByNut = {};
    if (needFormIndexIds.length > 0) {
      for (var nf = 0; nf < needFormIndexIds.length; nf++) {
        var nfId = needFormIndexIds[nf];
        exactFormsByNut[nfId] = new Set();
        var mf = metaInfo.formTierMap[nfId];
        if (mf) {
          for (var fk in mf) {
            if (Object.prototype.hasOwnProperty.call(mf, fk) && fk) {
              exactFormsByNut[nfId].add(String(fk).trim().toLowerCase());
            }
          }
        }
      }
      for (var scanId in skusObj) {
        if (!Object.prototype.hasOwnProperty.call(skusObj, scanId)) continue;
        var scanSku = skusObj[scanId];
        var scanF = scanSku && scanSku.f;
        if (!scanF || typeof scanF !== "object") continue;
        for (var nf2 = 0; nf2 < needFormIndexIds.length; nf2++) {
          var nfKey = needFormIndexIds[nf2];
          if (scanF[nfKey]) {
            var fs = toFormString(scanF[nfKey]).toLowerCase();
            if (fs) exactFormsByNut[nfKey].add(fs);
          }
        }
      }
    }

    function scanEligible(relaxedFormsSet) {
      var list = [];
      var totalSkus = 0;

      for (var spId in skusObj) {
        if (!Object.prototype.hasOwnProperty.call(skusObj, spId)) continue;
        totalSkus++;
        var sku = skusObj[spId];
        if (!sku || typeof sku !== "object") continue;

        var isLocked = lockedSet.has(spId);
        if (excludedSet.has(spId) && !isLocked) continue;

        // 极速预筛：若与活跃目标完全无交集（含跨配体）且非锁定，立刻跳过
        if (!isLocked && !skuMayTouchActive(sku, activeSet, hasGlyTarget, hasTauTarget, hasCaTarget)) {
          continue;
        }

        var pInfo = typeof priceLookup === "function" ? priceLookup(spId) : null;
        if (!pInfo && isPosNum(Number(sku.p))) {
          pInfo = {
            available: true,
            bottlePrice: Number(sku.p),
            activePrice: Number(sku.p),
            brand: String(sku.b || ""),
            title: String(sku.t || spId),
            spec: String(sku.sp || ""),
            spot: Boolean(sku.spot),
            bogo: Boolean(sku.bg)
          };
        }
        if (!pInfo || pInfo.available === false) continue;

        var activePrice = isPosNum(pInfo.activePrice)
          ? pInfo.activePrice
          : isPosNum(pInfo.bottlePrice)
            ? pInfo.bottlePrice
            : NaN;
        if (!isPosNum(activePrice)) continue;
        var bottlePrice = isPosNum(pInfo.bottlePrice) ? pInfo.bottlePrice : activePrice;

        var isBogo = Boolean(pInfo.bogo);
        var rawMinQty = Math.trunc(Number(pInfo.minQty) || 0);
        var qtyStep = isBogo ? 2 : 1;
        var minQty = rawMinQty >= 1 ? rawMinQty : (isBogo ? 2 : 1);
        if (isBogo && minQty < 2) minQty = 2;
        var firstBuyQty = alignPurchaseQty(1, minQty, qtyStep);
        var firstBuyCost = activePrice * firstBuyQty;

        var skuBase = extractSkuBase(sku);
        var sn = skuBase.sn;
        var dy = skuBase.dy;
        var cnt = skuBase.cnt;
        if (!isPosNum(cnt)) continue;

        var flags = skuBase.flags;
        var flSet = skuBase.flSet;
        if (!isLocked) {
          if (options.excludeGummy && flags.gummy) continue;
          if (options.excludePiperine && flags.pip) continue;
        }

        var eff = computeEffectiveNutrients(skuBase, options.bioMode, metaInfo.formBioMap);
        var directU = eff.directU;
        var labelU = eff.labelU;
        var solveU = eff.solveU;
        var rawF = skuBase.rawF;

        // 计算命中的活跃目标营养素
        var coveredActive = [];
        var directCoveredActive = [];
        var bAllCount = 0;
        var bTargetCount = 0;
        for (var nk in solveU) {
          if (!Object.prototype.hasOwnProperty.call(solveU, nk)) continue;
          if (B_NUTRIENTS.has(nk)) bAllCount++;
          if (activeSet.has(nk)) {
            coveredActive.push(nk);
            if (isPosNum(directU[nk])) directCoveredActive.push(nk);
            if (B_NUTRIENTS.has(nk)) bTargetCount++;
          }
        }
        if (coveredActive.length === 0 && !isLocked) continue;

        var isBCombo = bAllCount >= 2 || Boolean(flags.b_complex) || (Boolean(flags.multi) && bAllCount >= 2);
        var isDKCombo = isPosNum(labelU.d3) && isPosNum(labelU.k2);
        var isMultiCombo = coveredActive.length >= 2 || isBCombo || Boolean(flags.multi);

        // 劣质形态排除 + 6 大风险档案硬过滤 + 目标形态过滤 + 单方/复配策略过滤
        var reject = false;
        if (!isLocked) {
          // 0) 6 大个人风险档案硬拦截（按成分/标记全量硬过滤，彻底杜绝多粒击穿与告警自相矛盾）
          if (profileSet.size > 0) {
            if (profileSet.has("smoker")) {
              if (flSet.has("beta_carotene_present") || flSet.has("beta_carotene_only") || isPosNum(labelU.vit_a)) {
                reject = true;
              }
            }
            if (!reject && profileSet.has("liver_caution")) {
              if (
                flSet.has("niacin_hepatotox_watch") ||
                flSet.has("liver_watch_herb") ||
                isPosNum(labelU.black_cohosh) ||
                isPosNum(labelU.egcg) ||
                isPosNum(labelU.ashwagandha) ||
                isPosNum(eff.preformedVitAPerUnit)
              ) {
                reject = true;
              }
            }
            if (!reject && profileSet.has("thyroid_caution")) {
              if (isPosNum(labelU.iodine) || isPosNum(labelU.ashwagandha)) {
                reject = true;
              }
            }
            if (!reject && profileSet.has("avoid_iron") && !hasIronTarget) {
              if (flSet.has("has_iron") || isPosNum(labelU.iron)) {
                reject = true;
              }
            }
            if (!reject && profileSet.has("regular_alcohol")) {
              if (
                flSet.has("niacin_hepatotox_watch") ||
                flSet.has("liver_watch_herb") ||
                flSet.has("beta_carotene_present") ||
                flSet.has("beta_carotene_only") ||
                isPosNum(labelU.vit_a) ||
                isPosNum(labelU.egcg)
              ) {
                reject = true;
              }
            }
          }

          if (!reject && options.bStrategy === "split" && bTargetCount > 0 && isBCombo) {
            reject = true;
          }
          if (!reject && options.dkStrategy === "split" && hasD3AndK2 && isDKCombo) {
            reject = true;
          }
          if (!reject) {
            for (var ci = 0; ci < coveredActive.length; ci++) {
              var cid = coveredActive[ci];
              var tCfg = targetMap[cid];
              // 单方锁定仅按直接复配数判定，不误杀甘氨酸镁/牛磺酸镁/Ca-AKG这类单方带配体的瓶子
              if (tCfg.mode === "single" && (directCoveredActive.length >= 2 || isBCombo || Boolean(flags.multi))) {
                reject = true;
                break;
              }
            }
          }

          if (!reject && options.excludeCautionForms) {
            for (var c2 = 0; c2 < coveredActive.length; c2++) {
              var cid2 = coveredActive[c2];
              // 若用户显式点名锁该形态，允许通过（仅重度告警，不死锁）
              if (cid2 === "b3" && userLockedHepatotoxB3 && flSet.has("niacin_hepatotox_watch")) continue;
              var tier2 = getFormTier(metaInfo.formTierMap, cid2, rawF[cid2], sku, flSet);
              if (tier2 === "caution") {
                reject = true;
                break;
              }
            }
            if (!reject) {
              for (var unk in labelU) {
                if (!Object.prototype.hasOwnProperty.call(labelU, unk)) continue;
                if (GLOBAL_CAUTION_NUTRIENTS.has(unk)) {
                  if (unk === "b3") {
                    if (userLockedHepatotoxB3 && flSet.has("niacin_hepatotox_watch")) continue;
                    if (flSet.has("niacin_hepatotox_watch") || flags.niacin_hepatotox_watch || (rawF.b3 && NIACIN_HEPATOTOX_RE.test(toFormString(rawF.b3)))) {
                      reject = true;
                      break;
                    }
                    continue;
                  }
                  var tierG = getFormTier(metaInfo.formTierMap, unk, rawF[unk], sku, flSet);
                  if (tierG === "caution") {
                    reject = true;
                    break;
                  }
                }
              }
            }
          }

          if (!reject) {
            for (var c3 = 0; c3 < coveredActive.length; c3++) {
              var cid3 = coveredActive[c3];
              var tCfg3 = targetMap[cid3];
              var fStr3 = toFormString(rawF[cid3]);
              var exactSet3 = exactFormsByNut[cid3];
              var l2i3 = metaInfo.formLabelToId[cid3];
              if (tCfg3.allowForms && !formMatchesList(fStr3, tCfg3.allowForms, exactSet3, l2i3)) {
                reject = true;
                break;
              }
              if (tCfg3.forms && !relaxedFormsSet.has(cid3) && !formMatchesList(fStr3, tCfg3.forms, exactSet3, l2i3)) {
                reject = true;
                break;
              }
            }
          }
        }
        if (reject) continue;

        var storageAdvice = computeStorageAdvice(skuBase, pInfo.title || spId, pInfo.spec || "", options.storageMode, options.maxOpenDays, kb);
        var skuMaxOpenDays = options.storageMode === "custom" ? options.maxOpenDays : storageAdvice.recommendedDays;

        var minDailyForFreshness = 0;
        var minSteps = 1;
        if (skuMaxOpenDays > 0) {
          minDailyForFreshness = cnt / (options.peopleCount * skuMaxOpenDays);
          minSteps = Math.max(1, Math.ceil(minDailyForFreshness / stepSize - 1e-9));
        }

        var upperSteps = maxSteps;
        if (!isLocked) {
          if (minSteps > maxSteps) continue;

          // 检查最低保鲜日服量下是否严重超标 UL（维 A 仅按预成型视黄醇计，其余按物理标示量+跨配体总量计）
          var minDailyActual = minSteps * stepSize;
          var ulOver = false;
          for (var ulKey in ulCaps) {
            if (!Object.prototype.hasOwnProperty.call(ulCaps, ulKey)) continue;
            var dAmt = ulKey === "vit_a" ? eff.preformedVitAPerUnit : labelU[ulKey];
            if (!isPosNum(dAmt)) continue;
            if (dAmt * minDailyActual > ulCaps[ulKey].hardPerSku) {
              ulOver = true;
              break;
            }
          }
          if (ulOver) continue;

          // 按 solveU（bioequiv 模式下含等效吸收倍率）精准收紧上界 M_i
          var exactNeedSteps = 1;
          for (var idc = 0; idc < coveredActive.length; idc++) {
            var idKey = coveredActive[idc];
            var needSteps = Math.max(1, Math.ceil(targetMap[idKey].netTarget / (solveU[idKey] * stepSize) - 1e-9));
            if (needSteps > exactNeedSteps) exactNeedSteps = needSteps;
          }
          var idealDaily = Math.min(options.maxDailyUnitsPerSku, exactNeedSteps * stepSize);

          if (skuMaxOpenDays > 0 && minDailyForFreshness > idealDaily * 1.15 + 1e-9) {
            continue;
          }

          upperSteps = Math.min(upperSteps, Math.max(minSteps, exactNeedSteps));
        } else {
          minSteps = 1;
          upperSteps = maxSteps;
        }

        var tiers = {};
        var forms = {};
        var prefCount = 0;
        var goodCount = 0;
        var stdCount = 0;
        var cautCount = 0;
        var matchedFormPref = false;

        for (var c4 = 0; c4 < coveredActive.length; c4++) {
          var cid4 = coveredActive[c4];
          var f4 = toFormString(rawF[cid4]);
          var tr4 = getFormTier(metaInfo.formTierMap, cid4, f4, sku, flSet);
          if (eff.ligPerUnit[cid4] > 0 && !f4) {
            var lm4 = eff.ligMetaPerUnit[cid4];
            f4 = lm4 ? (lm4.sourceLabel + "附带" + ((LIGAND_SOURCES[cid4] && LIGAND_SOURCES[cid4].targetLabel) || cid4)) : "配体附带";
            tr4 = "preferred";
          }
          forms[cid4] = f4;
          tiers[cid4] = tr4;
          if (targetMap[cid4].formPref && formMatchesList(f4, targetMap[cid4].formPref, exactFormsByNut[cid4], metaInfo.formLabelToId[cid4])) {
            matchedFormPref = true;
          }
          if (tr4 === "preferred") prefCount++;
          else if (tr4 === "good") goodCount++;
          else if (tr4 === "caution") cautCount++;
          else stdCount++;
        }

        var unitPrice = activePrice / cnt;
        var monthlyPerStep = unitPrice * stepSize * 30 * options.peopleCount;

        list.push({
          spId: spId,
          sku: sku,
          priceInfo: pInfo,
          brand: String(pInfo.brand || ""),
          title: String(pInfo.title || spId),
          spec: String(pInfo.spec || ""),
          spot: Boolean(pInfo.spot),
          bogo: isBogo,
          minQty: minQty,
          qtyStep: qtyStep,
          firstBuyQty: firstBuyQty,
          firstBuyCost: firstBuyCost,
          bottlePrice: bottlePrice,
          activePrice: activePrice,
          sn: sn,
          dy: dy,
          cnt: cnt,
          unitPrice: unitPrice,
          monthlyPerStep: monthlyPerStep,
          directU: directU,
          labelU: labelU,
          effU: solveU,          // MILP 覆盖量（label 模式 = labelU；bioequiv 模式 = 有效吸收等效量）
          bioMults: eff.bioMults,
          ligPerUnit: eff.ligPerUnit,
          ligMetaPerUnit: eff.ligMetaPerUnit,
          magGlyPerUnit: eff.magGlyPerUnit,
          preformedVitAPerUnit: eff.preformedVitAPerUnit,
          betaCarotenePerUnit: eff.betaCarotenePerUnit,
          flushNiacinPerUnit: eff.flushNiacinPerUnit,
          rawF: rawF,
          forms: forms,
          tiers: tiers,
          flags: flags,
          fl: skuBase.fl,
          flSet: flSet,
          storageAdvice: storageAdvice,
          skuMaxOpenDays: skuMaxOpenDays,
          userLockedHepatotoxB3: userLockedHepatotoxB3,
          coveredActive: coveredActive,
          bAllCount: bAllCount,
          bTargetCount: bTargetCount,
          isBCombo: isBCombo,
          isDKCombo: isDKCombo,
          isMultiCombo: isMultiCombo,
          isLocked: isLocked,
          minSteps: minSteps,
          maxSteps: Math.max(minSteps, upperSteps),
          prefCount: prefCount,
          goodCount: goodCount,
          stdCount: stdCount,
          cautCount: cautCount,
          matchedFormPref: matchedFormPref
        });
      }

      return { list: list, totalSkus: totalSkus };
    }

    var relaxedFormsSet = new Set();
    var scan = scanEligible(relaxedFormsSet);

    var needRescan = false;
    for (var ti2 = 0; ti2 < activeTargets.length; ti2++) {
      var tg2 = activeTargets[ti2];
      if (tg2.forms && !tg2.allowForms) {
        var anyCover = scan.list.some(function (c) { return isPosNum(c.effU[tg2.id]); });
        if (!anyCover) {
          relaxedFormsSet.add(tg2.id);
          needRescan = true;
          warnings.push("营养素「" + tg2.name + "」按指定形态(" + tg2.forms.join("/") + ")暂无可售候选，已自动放宽形态匹配");
        }
      }
    }
    if (needRescan) {
      scan = scanEligible(relaxedFormsSet);
    }

    var eligible = scan.list;
    return buildPoolFromEligible(eligible, scan.totalSkus, targetState, options, ulCaps, stepSize);
  }

  function scoreComboCandidate(cand, targetMap, options) {
    var totalFracPerUnit = 0;
    for (var i = 0; i < cand.coveredActive.length; i++) {
      var id = cand.coveredActive[i];
      var frac = Math.min(1.5, cand.effU[id] / targetMap[id].netTarget);
      totalFracPerUnit += frac;
    }
    var effCost = (cand.unitPrice * 30) / Math.max(0.05, totalFracPerUnit);
    var qualityMult = 1.0;
    if (options.objective === "premium") {
      qualityMult = cand.prefCount >= cand.coveredActive.length * 0.6 ? 0.6 : cand.cautCount > 0 ? 1.8 : 1.0;
    }
    var bottleBonus = 1 / (1 + 0.15 * (cand.coveredActive.length - 1));
    return effCost * qualityMult * bottleBonus;
  }

  // 获取某候选 SKU 计入某 UL 约束的单单位物理量（维 A 仅计预成型视黄醇，其余计物理标示+跨配体总量）
  function ulAmountPerUnit(cand, ulId) {
    if (ulId === "vit_a") return cand.preformedVitAPerUnit || 0;
    return cand.labelU[ulId] || 0;
  }

  // =========================================================================
  // Step 3: 构造与求解 YALPS MILP 模型（块对角分解 + 确定性贪心回退）
  // =========================================================================

  function computeObjectiveWeights(cand, options) {
    var totalCov = Math.max(1, cand.coveredActive.length);
    var prefRatio = cand.prefCount / totalCov;
    var goodRatio = cand.goodCount / totalCov;
    var stdRatio = cand.stdCount / totalCov;
    var cautRatio = cand.cautCount / totalCov;

    var formMult = 1.0;
    var bottlePenalty = 1.5;
    var stepCost = cand.monthlyPerStep;

    if (options.objective === "monthly") {
      formMult = prefRatio * 0.97 + goodRatio * 0.99 + stdRatio * 1.00 + cautRatio * 1.15;
      if (cand.matchedFormPref) formMult *= 0.96;
      bottlePenalty = 1.5;
      stepCost = cand.monthlyPerStep * formMult;
    } else if (options.objective === "bottles") {
      formMult = prefRatio * 0.98 + goodRatio * 0.99 + stdRatio * 1.00 + cautRatio * 1.10;
      bottlePenalty = 35.0 + 0.35 * cand.firstBuyCost;
      stepCost = cand.monthlyPerStep * 0.60 * formMult;
    } else {
      formMult = prefRatio * 0.50 + goodRatio * 0.95 + stdRatio * 1.50 + cautRatio * 3.00;
      if (cand.matchedFormPref) formMult *= 0.85;
      if (cand.flags.oil && cand.labelU.d3 > 0) formMult *= 0.92;
      if (Number(cand.flags.o3_purity) >= 75 && (cand.labelU.epa > 0 || cand.labelU.dha > 0)) formMult *= 0.92;
      bottlePenalty = prefRatio * 0.8 + goodRatio * 2.0 + stdRatio * 5.0 + cautRatio * 20.0;
      stepCost = cand.monthlyPerStep * formMult;
    }

    if (cand.flags.se_in_nac && cand.labelU.nac > 0) {
      stepCost *= 1.06;
    }

    // 无条件常态避坑：含缓释/无潮红伤肝烟酸的 SKU 在 MILP 中重度降权（仅用户显式强锁该形态时才允许常规权）
    if ((cand.flags.niacin_hepatotox_watch || (cand.flSet && cand.flSet.has("niacin_hepatotox_watch"))) && !cand.isLocked && !cand.userLockedHepatotoxB3) {
      bottlePenalty += 500.0;
      stepCost *= 10.0;
    }

    if (options._preferComboTargets && options._preferComboTargets.size > 0) {
      var hitsPrefCombo = false;
      for (var i = 0; i < cand.coveredActive.length; i++) {
        if (options._preferComboTargets.has(cand.coveredActive[i])) {
          hitsPrefCombo = true;
          break;
        }
      }
      if (hitsPrefCombo && cand.coveredActive.length < 2 && !cand.isBCombo) {
        bottlePenalty += 28.0;
      }
    }

    if (options.bStrategy === "combo" && cand.bTargetCount > 0 && !cand.isBCombo) {
      bottlePenalty += 30.0;
    }
    if (options.dkStrategy === "combo" && options._hasDKCombo && !cand.isDKCombo && (cand.labelU.d3 > 0 || cand.labelU.k2 > 0)) {
      bottlePenalty += 30.0;
    }

    return {
      yCost: Math.max(0.01, round4(bottlePenalty)),
      qCost: Math.max(0.0001, round4(stepCost))
    };
  }

  function solveComponentMilp(compPool, compTargets, compUlIds, targetState, localOpts, stepSize, ulCaps, yalps, requireBCombo, requireDKCombo) {
    var constraints = {};
    var variables = {};
    var integers = [];
    var binaries = [];

    var minCov = localOpts.minCoverageRatio;
    for (var k = 0; k < compTargets.length; k++) {
      var t = compTargets[k];
      var c90 = "cov90_" + t.id;
      var c100 = "cov100_" + t.id;
      constraints[c90] = { min: minCov };
      constraints[c100] = { min: 1.0 };

      var s90 = "s90_" + t.id;
      var s100 = "s100_" + t.id;
      var v90 = { obj: 5000 };
      v90[c90] = 1;
      variables[s90] = v90;

      var v100 = { obj: 400 };
      v100[c100] = 1;
      variables[s100] = v100;
    }

    for (var uIdx = 0; uIdx < compUlIds.length; uIdx++) {
      var ulId = compUlIds[uIdx];
      var ulCon = "ul_" + ulId;
      var normRhs = ulCaps[ulId].headroom / Math.max(1e-6, ulCaps[ulId].softUl);
      constraints[ulCon] = { max: normRhs };
      var overVar = "ov_" + ulId;
      var ulTargetObj = targetState.targetMap[ulId];
      // 维 A 若为用户显式目标，给预成型视黄醇超 10,000 IU 施加 350 温和惩罚（< s100=400 仍不阻断纯视黄醇单目标，但有纯 β-胡萝卜素时必自动择优避开肝毒风险）
      var overPenalty = (!ulTargetObj || ulTargetObj.coveredBySelf)
        ? 8000
        : (ulId === "vit_a" ? 350 : 2000);
      var vOver = { obj: overPenalty };
      vOver[ulCon] = -1;
      variables[overVar] = vOver;
    }

    if (requireBCombo) constraints.req_b_combo = { min: 1 };
    if (requireDKCombo) constraints.req_dk_combo = { min: 1 };

    var compTargetSet = new Set(compTargets.map(function (x) { return x.id; }));

    for (var i = 0; i < compPool.length; i++) {
      var cand = compPool[i];
      var w = computeObjectiveWeights(cand, localOpts);
      // 极微确定性破对称扰动（对真实金额无影响，但可将同价位 SKU 的分支定界对称树压降 5~10x）
      var tieEps = (i + 1) * 1e-5;
      var isSingleStep = cand.minSteps === 1 && cand.maxSteps === 1;

      if (isSingleStep) {
        var sName = "q_" + i;
        var sCoeffs = { obj: round4(w.yCost + w.qCost) + tieEps };
        if (cand.isLocked) {
          var lkCon = "lk_" + i;
          constraints[lkCon] = { equal: 1 };
          sCoeffs[lkCon] = 1;
        }
        if (requireBCombo && cand.isBCombo && cand.bTargetCount >= 2) sCoeffs.req_b_combo = 1;
        if (requireDKCombo && cand.isDKCombo) sCoeffs.req_dk_combo = 1;
        for (var ck0 = 0; ck0 < cand.coveredActive.length; ck0++) {
          var nid0 = cand.coveredActive[ck0];
          if (!compTargetSet.has(nid0)) continue;
          var norm0 = (cand.effU[nid0] * stepSize) / targetState.targetMap[nid0].netTarget;
          sCoeffs["cov90_" + nid0] = norm0;
          sCoeffs["cov100_" + nid0] = norm0;
        }
        for (var ui0 = 0; ui0 < compUlIds.length; ui0++) {
          var uId0 = compUlIds[ui0];
          var uAmt0 = ulAmountPerUnit(cand, uId0);
          if (isPosNum(uAmt0)) {
            sCoeffs["ul_" + uId0] = (uAmt0 * stepSize) / Math.max(1e-6, ulCaps[uId0].softUl);
          }
        }
        variables[sName] = sCoeffs;
        binaries.push(sName);
        continue;
      }

      var yName = "y_" + i;
      var qName = "q_" + i;
      var upCon = "lu_" + i;
      constraints[upCon] = { max: 0 };

      var yCoeffs = { obj: w.yCost + tieEps };
      yCoeffs[upCon] = -cand.maxSteps;

      var qCoeffs = { obj: w.qCost };
      qCoeffs[upCon] = 1;

      if (cand.minSteps > 1 || cand.isLocked) {
        var loCon = "ll_" + i;
        constraints[loCon] = { max: 0 };
        yCoeffs[loCon] = cand.minSteps;
        qCoeffs[loCon] = -1;
      }
      if (cand.isLocked) {
        var lockCon = "lk_" + i;
        constraints[lockCon] = { equal: 1 };
        yCoeffs[lockCon] = 1;
      }
      if (requireBCombo && cand.isBCombo && cand.bTargetCount >= 2) yCoeffs.req_b_combo = 1;
      if (requireDKCombo && cand.isDKCombo) yCoeffs.req_dk_combo = 1;

      for (var ck = 0; ck < cand.coveredActive.length; ck++) {
        var nid = cand.coveredActive[ck];
        if (!compTargetSet.has(nid)) continue;
        var normCoeff = (cand.effU[nid] * stepSize) / targetState.targetMap[nid].netTarget;
        qCoeffs["cov90_" + nid] = normCoeff;
        qCoeffs["cov100_" + nid] = normCoeff;
      }
      for (var ui = 0; ui < compUlIds.length; ui++) {
        var uId = compUlIds[ui];
        var uAmt = ulAmountPerUnit(cand, uId);
        if (isPosNum(uAmt)) {
          qCoeffs["ul_" + uId] = (uAmt * stepSize) / Math.max(1e-6, ulCaps[uId].softUl);
        }
      }

      variables[yName] = yCoeffs;
      variables[qName] = qCoeffs;
      binaries.push(yName);
      integers.push(qName);
    }

    var model = {
      direction: "minimize",
      objective: "obj",
      constraints: constraints,
      variables: variables,
      binaries: binaries,
      integers: integers
    };

    var varCount = Object.keys(variables).length;
    var conCount = Object.keys(constraints).length;

    var sol = null;
    try {
      sol = yalps.solve(model, {
        timeout: localOpts.milpTimeoutMs,
        tolerance: localOpts.milpTolerance,
        maxIterations: 32768
      });
    } catch (_err) {
      sol = null;
    }

    var usable = sol && (sol.status === "optimal" || (sol.status === "timedout" && Number.isFinite(sol.result) && Array.isArray(sol.variables) && sol.variables.length > 0));
    if (!usable) {
      var subState = {
        targets: compTargets,
        targetMap: targetState.targetMap,
        activeTargets: compTargets,
        selfTotals: targetState.selfTotals
      };
      return {
        status: "greedy_fallback",
        selected: greedyFallback(compPool, subState, localOpts, stepSize, ulCaps),
        milpVars: varCount,
        milpConstraints: conCount
      };
    }

    var qMap = {};
    for (var vi = 0; vi < sol.variables.length; vi++) {
      var pair = sol.variables[vi];
      var vKey = pair[0];
      var vVal = Math.round(pair[1]);
      if (vVal > 0 && vKey.indexOf("q_") === 0) {
        qMap[Number(vKey.slice(2))] = vVal;
      }
    }

    var selected = [];
    for (var si = 0; si < compPool.length; si++) {
      var steps = qMap[si] || 0;
      if (steps <= 0 && compPool[si].isLocked) steps = compPool[si].minSteps;
      if (steps > 0) {
        selected.push({ cand: compPool[si], steps: steps, dailyUnits: round2(steps * stepSize) });
      }
    }

    if (selected.length === 0 && compTargets.length > 0) {
      var subState2 = {
        targets: compTargets,
        targetMap: targetState.targetMap,
        activeTargets: compTargets,
        selfTotals: targetState.selfTotals
      };
      return {
        status: "greedy_fallback",
        selected: greedyFallback(compPool, subState2, localOpts, stepSize, ulCaps),
        milpVars: varCount,
        milpConstraints: conCount
      };
    }

    return {
      status: sol.status === "optimal" ? "optimal" : "timedout_incumbent",
      selected: selected,
      milpVars: varCount,
      milpConstraints: conCount
    };
  }

  function buildAndSolveMilp(poolData, targetState, options) {
    var yalps = getYalps(options);
    var pool = poolData.pool;
    var activeTargets = targetState.activeTargets;
    var stepSize = poolData.stepSize;
    var ulCaps = poolData.ulCaps;

    var activeBTargets = activeTargets.filter(function (t) { return B_NUTRIENTS.has(t.id); });
    var bComboCount = 0;
    var dkComboCount = 0;
    var preferComboTargets = new Set();

    for (var ti = 0; ti < activeTargets.length; ti++) {
      if (activeTargets[ti].mode === "combo") preferComboTargets.add(activeTargets[ti].id);
    }
    for (var idx = 0; idx < pool.length; idx++) {
      if (pool[idx].isBCombo && pool[idx].bTargetCount >= 2) bComboCount++;
      if (pool[idx].isDKCombo) dkComboCount++;
    }

    var hasDKCombo = dkComboCount > 0 && Boolean(targetState.targetMap.d3 && targetState.targetMap.k2 && targetState.targetMap.d3.netTarget > 0 && targetState.targetMap.k2.netTarget > 0);
    var localOpts = Object.assign({}, options, {
      _preferComboTargets: preferComboTargets,
      _hasDKCombo: hasDKCombo
    });

    if (!yalps || pool.length === 0) {
      return {
        status: pool.length === 0 ? "no_candidates" : "no_yalps",
        selected: greedyFallback(pool, targetState, localOpts, stepSize, ulCaps),
        milpVars: 0,
        milpConstraints: 0
      };
    }

    // 仅激活在候选池内“理论上可能触及 headroom”的 UL 护栏（无损裁剪永不触发的冗余约束，防止无关多维把独立分量粘成巨型耦合图）
    var activeUlIds = [];
    for (var ulId in ulCaps) {
      if (!Object.prototype.hasOwnProperty.call(ulCaps, ulId)) continue;
      var isTargeted = Boolean(targetState.targetMap[ulId]);
      var isIncidental = Boolean(SAFETY_UL[ulId] && SAFETY_UL[ulId].incidentalGuard);
      if (!isTargeted && !isIncidental) continue;
      var maxPossibleUl = 0;
      var presentInPool = false;
      for (var pi = 0; pi < pool.length; pi++) {
        var uPerU = ulAmountPerUnit(pool[pi], ulId);
        if (isPosNum(uPerU)) {
          presentInPool = true;
          maxPossibleUl += uPerU * pool[pi].maxSteps * stepSize;
        }
      }
      if (!presentInPool) continue;
      if (maxPossibleUl <= ulCaps[ulId].headroom + 1e-9) continue;
      activeUlIds.push(ulId);
    }

    var requireBCombo = options.bStrategy === "combo" && activeBTargets.length >= 2 && bComboCount > 0;
    var requireDKCombo = options.dkStrategy === "combo" && hasDKCombo;

    // 并查集将相互耦合的 SKU、目标营养素、共享 UL 约束无损划分为独立连通分量
    var parent = {};
    function findRoot(x) {
      if (!(x in parent)) parent[x] = x;
      while (parent[x] !== x) {
        parent[x] = parent[parent[x]];
        x = parent[x];
      }
      return x;
    }
    function unionNodes(a, b) {
      var ra = findRoot(a);
      var rb = findRoot(b);
      if (ra !== rb) parent[ra] = rb;
    }

    for (var t0 = 0; t0 < activeTargets.length; t0++) findRoot("T:" + activeTargets[t0].id);
    for (var u0 = 0; u0 < activeUlIds.length; u0++) findRoot("U:" + activeUlIds[u0]);

    var skuNodeKeys = [];
    for (var s0 = 0; s0 < pool.length; s0++) {
      var c0 = pool[s0];
      var sKey = "S:" + s0;
      findRoot(sKey);
      skuNodeKeys.push(sKey);
      for (var ck = 0; ck < c0.coveredActive.length; ck++) {
        unionNodes(sKey, "T:" + c0.coveredActive[ck]);
      }
      for (var uk = 0; uk < activeUlIds.length; uk++) {
        if (isPosNum(ulAmountPerUnit(c0, activeUlIds[uk]))) {
          unionNodes(sKey, "U:" + activeUlIds[uk]);
        }
      }
      if (requireBCombo && c0.isBCombo && c0.bTargetCount >= 2) unionNodes(sKey, "STRAT:B");
      if (requireDKCombo && c0.isDKCombo) unionNodes(sKey, "STRAT:DK");
    }

    var compMap = {};
    function getComp(root) {
      if (!compMap[root]) {
        compMap[root] = { pool: [], targets: [], ulIds: [], reqB: false, reqDK: false };
      }
      return compMap[root];
    }
    for (var s1 = 0; s1 < pool.length; s1++) {
      getComp(findRoot(skuNodeKeys[s1])).pool.push(pool[s1]);
    }
    for (var t1 = 0; t1 < activeTargets.length; t1++) {
      getComp(findRoot("T:" + activeTargets[t1].id)).targets.push(activeTargets[t1]);
    }
    for (var u1 = 0; u1 < activeUlIds.length; u1++) {
      getComp(findRoot("U:" + activeUlIds[u1])).ulIds.push(activeUlIds[u1]);
    }
    if (requireBCombo) getComp(findRoot("STRAT:B")).reqB = true;
    if (requireDKCombo) getComp(findRoot("STRAT:DK")).reqDK = true;

    var allSelected = [];
    var totalVars = 0;
    var totalCons = 0;
    var worstStatus = "optimal";
    var statusRank = { optimal: 0, timedout_incumbent: 1, greedy_fallback: 2 };

    for (var rootKey in compMap) {
      if (!Object.prototype.hasOwnProperty.call(compMap, rootKey)) continue;
      var comp = compMap[rootKey];
      if (comp.pool.length === 0) continue;
      if (comp.targets.length === 0 && !comp.pool.some(function (x) { return x.isLocked; })) continue;

      var subRes = solveComponentMilp(
        comp.pool,
        comp.targets,
        comp.ulIds,
        targetState,
        localOpts,
        stepSize,
        ulCaps,
        yalps,
        comp.reqB,
        comp.reqDK
      );
      totalVars += subRes.milpVars;
      totalCons += subRes.milpConstraints;
      if ((statusRank[subRes.status] || 0) > (statusRank[worstStatus] || 0)) {
        worstStatus = subRes.status;
      }
      for (var si = 0; si < subRes.selected.length; si++) {
        allSelected.push(subRes.selected[si]);
      }
    }

    return {
      status: worstStatus,
      selected: allSelected,
      milpVars: totalVars,
      milpConstraints: totalCons
    };
  }

  function greedyFallback(pool, targetState, options, stepSize, ulCaps) {
    if (!pool || pool.length === 0) return [];
    var activeTargets = targetState.activeTargets;
    var minCov = options.minCoverageRatio;
    var chosenMap = {};
    var supplied = {};
    var suppliedUl = {};

    function addSupply(cand, deltaSteps) {
      for (var k in cand.effU) {
        if (!Object.prototype.hasOwnProperty.call(cand.effU, k)) continue;
        supplied[k] = (supplied[k] || 0) + cand.effU[k] * deltaSteps * stepSize;
      }
      for (var uk in ulCaps) {
        if (!Object.prototype.hasOwnProperty.call(ulCaps, uk)) continue;
        var ua = ulAmountPerUnit(cand, uk);
        if (isPosNum(ua)) {
          suppliedUl[uk] = (suppliedUl[uk] || 0) + ua * deltaSteps * stepSize;
        }
      }
    }

    for (var i = 0; i < pool.length; i++) {
      if (pool[i].isLocked) {
        chosenMap[i] = pool[i].minSteps;
        addSupply(pool[i], pool[i].minSteps);
      }
    }

    for (var iter = 0; iter < 32; iter++) {
      var unmet = [];
      for (var t = 0; t < activeTargets.length; t++) {
        var tg = activeTargets[t];
        var cur = supplied[tg.id] || 0;
        if (cur < tg.netTarget * minCov - 1e-6) {
          unmet.push(tg);
        }
      }
      if (unmet.length === 0) break;

      var bestIdx = -1;
      var bestSteps = 0;
      var bestScore = Infinity;

      for (var ci = 0; ci < pool.length; ci++) {
        var cand = pool[ci];
        var already = chosenMap[ci] || 0;
        if (already >= cand.maxSteps) continue;
        var w = computeObjectiveWeights(cand, options);

        var startS = already > 0 ? already + 1 : cand.minSteps;
        for (var s = startS; s <= cand.maxSteps; s++) {
          var addS = s - already;
          var gain = 0;
          for (var u = 0; u < unmet.length; u++) {
            var ut = unmet[u];
            var dose = cand.effU[ut.id];
            if (!isPosNum(dose)) continue;
            var rem = Math.max(0, ut.netTarget - (supplied[ut.id] || 0));
            var contrib = Math.min(rem, dose * addS * stepSize);
            gain += contrib / ut.netTarget;
          }
          if (gain <= 1e-6) continue;

          var ulPen = 0;
          for (var uk in ulCaps) {
            if (!Object.prototype.hasOwnProperty.call(ulCaps, uk)) continue;
            var ud = ulAmountPerUnit(cand, uk);
            if (!isPosNum(ud)) continue;
            var nextTot = (suppliedUl[uk] || 0) + ud * addS * stepSize;
            if (nextTot > ulCaps[uk].headroom) {
              var ukTarget = targetState.targetMap[uk];
              var ukWeight = (!ukTarget || ukTarget.coveredBySelf)
                ? 8000
                : (uk === "vit_a" ? 350 : 2000);
              ulPen += ukWeight * ((nextTot - ulCaps[uk].headroom) / Math.max(1e-6, ulCaps[uk].softUl));
            }
          }

          var cost = (already > 0 ? 0 : w.yCost) + w.qCost * addS + ulPen;
          var score = cost / gain;
          if (score < bestScore) {
            bestScore = score;
            bestIdx = ci;
            bestSteps = s;
          }
        }
      }

      if (bestIdx < 0) break;
      var delta = bestSteps - (chosenMap[bestIdx] || 0);
      chosenMap[bestIdx] = bestSteps;
      addSupply(pool[bestIdx], delta);
    }

    var indices = Object.keys(chosenMap).map(Number);
    for (var ri = 0; ri < indices.length; ri++) {
      var idx = indices[ri];
      var c = pool[idx];
      if (c.isLocked) continue;
      var st = chosenMap[idx];
      var stillOk = true;
      for (var k2 = 0; k2 < activeTargets.length; k2++) {
        var tg2 = activeTargets[k2];
        var after = (supplied[tg2.id] || 0) - (c.effU[tg2.id] || 0) * st * stepSize;
        if (after < tg2.netTarget * minCov - 1e-6) {
          stillOk = false;
          break;
        }
      }
      if (stillOk) {
        addSupply(c, -st);
        delete chosenMap[idx];
      }
    }

    var res = [];
    for (var fk in chosenMap) {
      if (!Object.prototype.hasOwnProperty.call(chosenMap, fk)) continue;
      var cIdx = Number(fk);
      var steps = chosenMap[fk];
      res.push({
        cand: pool[cIdx],
        steps: steps,
        dailyUnits: round2(steps * stepSize)
      });
    }
    return res;
  }

  // =========================================================================
  // Step 4: 临床安全上限分流、比例雷达、检验/术前提醒（求解器与体检共享核心）
  // =========================================================================

  function runClinicalRadar(ctx) {
    // ctx: { allTotals, preformedVitA, betaCaroteneIU, flushNiacin, hasIronFlag, hasPiperine, singleBottleMaxCa, options, targetMap, metaMap }
    var totals = ctx.allTotals || {};
    var opts = ctx.options || {};
    var metaMap = ctx.metaMap || DEFAULT_NUTRIENT_META;
    var ratioAlerts = [];
    var ulBreaches = [];
    var labAndPreopNotices = [];
    var extraWarnings = [];

    var totalCa = round2(totals.calcium || 0);
    var totalMag = round2(totals.mag || 0);
    var totalZn = round2(totals.zn || 0);
    var totalCu = round2(totals.cu || 0);
    var totalIron = round2(totals.iron || 0);
    var totalLutein = round2(totals.lutein || 0);
    var totalZeax = round2(totals.zeax || 0);
    var totalEpa = round2(totals.epa || 0);
    var totalDha = round2(totals.dha || 0);
    var totalB7 = round2(totals.b7 || 0);
    var totalVitE = round2(totals.vit_e || 0);
    var totalGarlic = round2(totals.garlic || 0);
    var totalCurcumin = round2(totals.curcumin || 0);

    var preformedVitA = round2(ctx.preformedVitA || 0);
    var betaCaroteneIU = round2(ctx.betaCaroteneIU || 0);
    var betaCaroteneMg = round1(betaCaroteneIU * 0.0006);
    var flushNiacin = round2(ctx.flushNiacin || 0);

    // 1) 维 A 分流检测：仅预成型视黄醇计入 10,000 IU (3,000 mcg RAE) 肝毒上限；纯 β-胡萝卜素豁免但 >=20mg/高剂量发吸烟人群提醒
    if (preformedVitA > 10000 + 1e-6) {
      var raeMcg = round1(preformedVitA * 0.3);
      var msgVa = "预成型维生素A(视黄醇)合计 " + fmtComma(preformedVitA) + " IU（约 " + fmtComma(raeMcg) + " mcg RAE），已超出 10,000 IU (3,000 mcg RAE)/日安全上限";
      ulBreaches.push({
        nutId: "vit_a",
        name: (metaMap.vit_a && metaMap.vit_a.name) || "维生素A",
        unit: "IU",
        totalAmount: preformedVitA,
        effectiveUl: 10000,
        ulType: "preformed_retinol_ul",
        severity: "high",
        message: msgVa
      });
    }
    if (betaCaroteneIU > 0 && (betaCaroteneMg >= 20 || betaCaroteneIU >= 25000)) {
      var bcMsg = "纯β-胡萝卜素合计约 " + fmtComma(betaCaroteneIU) + " IU（约 " + betaCaroteneMg + " mg），不计入视黄醇 10,000 IU 肝毒上限；但吸烟或石棉接触人群不宜长期补充高剂量 β-胡萝卜素（≥ 20 mg）";
      ratioAlerts.push({
        id: "beta_carotene_smoker_caution",
        severity: betaCaroteneMg >= 20 ? "medium" : "info",
        title: "高剂量β-胡萝卜素吸烟风险提示",
        value: betaCaroteneMg,
        unit: "mg",
        message: bcMsg
      });
      if (betaCaroteneMg >= 20) {
        extraWarnings.push(bcMsg);
      }
    }

    // 2) B3 分流：仅游离烟酸 (niacin_flush) 按 35mg 潮红阈值提醒，烟酰胺绝不误报
    if (flushNiacin > 35 + 1e-6) {
      var b3Msg = "游离烟酸合计 " + fmtComma(flushNiacin) + " mg，超过 35 mg 血管潮红阈值，可能出现短暂皮肤温热潮红（可随餐或分次缓解；烟酰胺无此反应）";
      ratioAlerts.push({
        id: "niacin_flush_threshold",
        severity: flushNiacin >= 100 ? "medium" : "info",
        title: "游离烟酸潮红阈值提醒",
        value: flushNiacin,
        threshold: 35,
        unit: "mg",
        message: b3Msg
      });
      extraWarnings.push(b3Msg);
    }

    // 3) 铁安全护栏：总铁 > 45mg 报 UL；成年男性/非缺铁人群出现铁发血清铁蛋白温和提示
    if (totalIron > 45 + 1e-6) {
      var feUlMsg = "元素铁每日合计 " + fmtComma(totalIron) + " mg，已超出成人安全上限 45 mg/日，请核对剂量避免铁过载与胃肠刺激";
      ulBreaches.push({
        nutId: "iron",
        name: (metaMap.iron && metaMap.iron.name) || "铁(元素)",
        unit: "mg",
        totalAmount: totalIron,
        effectiveUl: 45,
        ulType: "ul",
        severity: "high",
        message: feUlMsg
      });
    }
    var ironDeficient = Boolean(opts.ironDeficiencyConfirmed || (opts.userProfile && opts.userProfile.ironDeficient));
    if ((totalIron > 0 || ctx.hasIronFlag) && !ironDeficient) {
      var feCheckMsg = "配方含元素铁" + (totalIron > 0 ? " " + fmtComma(totalIron) + " mg" : "") + "：成年男性及非缺铁人群铁不宜盲补，建议结合血清铁蛋白检验并在专业人士指导下评估";
      ratioAlerts.push({
        id: "iron_ferritin_check",
        severity: "info",
        title: "铁元素不宜盲补提示",
        value: totalIron,
        unit: "mg",
        message: feCheckMsg
      });
    }

    // 4) 钙护栏与钙镁比（含 Ca-AKG 隐性钙）
    if (totalCa > 2000 + 1e-6) {
      var caUlMsg = "每日元素钙总额（含Ca-AKG附带钙）达 " + fmtComma(totalCa) + " mg，已超出成人安全上限 2,000 mg/日";
      ulBreaches.push({
        nutId: "calcium",
        name: (metaMap.calcium && metaMap.calcium.name) || "钙(元素)",
        unit: "mg",
        totalAmount: totalCa,
        effectiveUl: 2000,
        ulType: "ul",
        severity: "high",
        message: caUlMsg
      });
    }
    if (totalCa > 500 + 1e-6) {
      ratioAlerts.push({
        id: "calcium_split_dose",
        severity: "info",
        title: "补钙建议分次随餐（单次 ≤ 500 mg）",
        value: totalCa,
        threshold: 500,
        unit: "mg",
        message: "每日补充元素钙合计 " + fmtComma(totalCa) + " mg（高于单次 500 mg 肠道吸收饱和阈值），建议拆分为每次 ≤ 500 mg 分次随餐服用"
      });
    }
    var caMgRatio = (totalCa > 0 && totalMag > 0) ? round2(totalCa / totalMag) : null;
    if (caMgRatio !== null) {
      if (caMgRatio > 2.5) {
        var caHighMsg = "当前钙镁比约 " + caMgRatio + ":1（元素钙 " + fmtComma(totalCa) + " mg : 元素镁 " + fmtComma(totalMag) + " mg），高于 1:1~2.5:1 常见平衡区间，建议适当增加有机镁或控制补钙量";
        ratioAlerts.push({
          id: "ca_mg_imbalance",
          severity: "medium",
          title: "钙镁比例偏高",
          ratio: caMgRatio,
          idealRange: "1:1 ~ 2.5:1",
          message: caHighMsg
        });
        extraWarnings.push(caHighMsg);
      } else if (caMgRatio < 1.0) {
        ratioAlerts.push({
          id: "ca_mg_imbalance",
          severity: "info",
          title: "钙镁比例偏低",
          ratio: caMgRatio,
          idealRange: "1:1 ~ 2.5:1",
          message: "当前钙镁比约 " + caMgRatio + ":1（元素钙 " + fmtComma(totalCa) + " mg : 元素镁 " + fmtComma(totalMag) + " mg），低于 1:1~2.5:1 常规参考区间（若日常奶制品/膳食钙充足则属正常）"
        });
      }
    }

    // 5) 锌铜平衡：总锌 >= 25mg 且铜=0 或 Zn:Cu > 15:1 -> zn_cu_imbalance
    var znCuRatio = (totalZn > 0 && totalCu > 0) ? round2(totalZn / totalCu) : null;
    if (totalZn >= 25 - 1e-6 && (totalCu <= 1e-6 || (znCuRatio !== null && znCuRatio > 15))) {
      var zcMsg = totalCu <= 1e-6
        ? "当前每日元素锌达 " + fmtComma(totalZn) + " mg 且未搭配元素铜，长期高锌易拮抗铜吸收，建议按 8:1~15:1 配比补充 1~2 mg 螯合铜并与锌错开时段服用"
        : "当前锌铜比达 " + znCuRatio + ":1（元素锌 " + fmtComma(totalZn) + " mg : 元素铜 " + fmtComma(totalCu) + " mg），超出 8:1~15:1 推荐配比，建议适当补铜或下调锌剂量";
      ratioAlerts.push({
        id: "zn_cu_imbalance",
        severity: totalZn >= 40 ? "high" : "medium",
        title: "锌铜失衡提醒",
        ratio: znCuRatio,
        idealRange: "8:1 ~ 15:1",
        message: zcMsg
      });
      extraWarnings.push(zcMsg);
    }

    // 6) 叶黄素 : 玉米黄质 5:1 比例追踪 & EPA : DHA 比例显示
    var luteinZeaxRatio = (totalLutein > 0 && totalZeax > 0) ? round2(totalLutein / totalZeax) : null;
    if (totalLutein > 0 || totalZeax > 0) {
      if (totalLutein >= 10 && totalZeax <= 1e-6) {
        ratioAlerts.push({
          id: "lutein_zeax_ratio",
          severity: "info",
          title: "叶黄素与玉米黄质 5:1 搭配参考",
          ratio: null,
          idealRange: "5:1",
          message: "当前叶黄素 " + fmtComma(totalLutein) + " mg 未搭配玉米黄质，可参考 AREDS2 常见 5:1 配比（例如 10 mg : 2 mg）"
        });
      } else if (luteinZeaxRatio !== null && (luteinZeaxRatio < 3 || luteinZeaxRatio > 8)) {
        ratioAlerts.push({
          id: "lutein_zeax_ratio",
          severity: "info",
          title: "叶黄素:玉米黄质比例追踪",
          ratio: luteinZeaxRatio,
          idealRange: "5:1",
          message: "当前叶黄素:玉米黄质比例为 " + luteinZeaxRatio + ":1（叶黄素 " + fmtComma(totalLutein) + " mg : 玉米黄质 " + fmtComma(totalZeax) + " mg），常规参考比例为 5:1"
        });
      }
    }

    var epaDhaRatio = (totalEpa > 0 && totalDha > 0) ? round2(totalEpa / totalDha) : null;
    var omega3Total = round2(totalEpa + totalDha);

    // 7) 其余通用 UL 护栏检测（d3 / mag / b6 / zn / cu / se / vit_e / melatonin / iodine / boron / vit_c / choline / b3 / k / trace_m）
    for (var uid in SAFETY_UL) {
      if (!Object.prototype.hasOwnProperty.call(SAFETY_UL, uid)) continue;
      if (uid === "vit_a" || uid === "iron" || uid === "calcium") continue; // 已在上面专属分流处理
      var val = round2(totals[uid] || 0);
      if (val <= 1e-6) continue;
      var uDef = SAFETY_UL[uid];
      var uName = (metaMap[uid] && metaMap[uid].name) || uid;
      var uUnit = (metaMap[uid] && metaMap[uid].unit) || uDef.unit;
      if (val > uDef.ul + 1e-6) {
        var cnPart = isPosNum(uDef.cnUl) ? "（中国DRIs参考UL " + uDef.cnUl + " " + uDef.unit + "）" : "";
        ulBreaches.push({
          nutId: uid,
          name: uName,
          unit: uUnit,
          totalAmount: val,
          effectiveUl: uDef.ul,
          cnUl: uDef.cnUl || null,
          ulType: "ul",
          severity: "high",
          message: "「" + uName + "」总摄入 " + fmtComma(val) + " " + uUnit + " 超出安全上限 " + fmtComma(uDef.ul) + " " + uDef.unit + cnPart
        });
      } else if (isPosNum(uDef.cnUl) && val > uDef.cnUl + 1e-6) {
        ulBreaches.push({
          nutId: uid,
          name: uName,
          unit: uUnit,
          totalAmount: val,
          effectiveUl: uDef.cnUl,
          standardUl: uDef.ul,
          ulType: "cn_ul",
          severity: "medium",
          message: "「" + uName + "」总摄入 " + fmtComma(val) + " " + uUnit + " 高于中国DRIs参考上限 " + fmtComma(uDef.cnUl) + " " + uDef.unit + "（常规UL为 " + fmtComma(uDef.ul) + " " + uDef.unit + "）"
        });
      }
    }

    // 8) 临床检验、术前停用与高危草本/神经通路安全标记提醒（生物素、鱼油/银杏叶出血留意、5-HTP/圣约翰草血清素与强CYP3A4诱导）
    if (totalB7 >= 300) {
      labAndPreopNotices.push({
        id: "biotin_lab_interference",
        severity: totalB7 >= 5000 ? "medium" : "info",
        title: "生物素(B7)抽血化验干扰提醒",
        message: "当前含生物素 " + fmtComma(totalB7) + " mcg，进行甲状腺功能、心肌肌钙蛋白等免疫化学抽血检验前建议暂停 48~72 小时"
      });
    }

    var hasSerotoninRisk = Boolean(ctx.hasSerotoninRisk || totals.five_htp > 0 || totals.st_johns_wort > 0);
    var hasCyp3a4Strong = Boolean(ctx.hasCyp3a4Strong || totals.st_johns_wort > 0);
    var hasBleedingCaution = Boolean(ctx.hasBleedingCaution || totals.ginkgo > 0);

    if (hasSerotoninRisk) {
      var seroMsg = "配方含 5-HTP 或圣约翰草等血清素通路成分，请勿与抗抑郁药（SSRI / SNRI / MAOI 等）同服，以免诱发血清素综合征";
      ratioAlerts.push({
        id: "serotonin_risk_caution",
        severity: "medium",
        title: "血清素通路成分用药禁忌提醒",
        message: seroMsg
      });
      extraWarnings.push(seroMsg);
    }

    if (hasCyp3a4Strong) {
      var cypMsg = "配方含圣约翰草等强 CYP3A4 / P-gp 酶诱导成分，与抗凝药、免疫抑制剂、他汀、口服避孕药、抗抑郁药等多种处方药存在强交互风险，合用任何处方药前务必咨询医生或药师";
      ratioAlerts.push({
        id: "cyp3a4_strong_inducer",
        severity: "high",
        title: "强 CYP3A4 肝酶诱导高危交互提醒",
        message: cypMsg
      });
      labAndPreopNotices.push({
        id: "cyp3a4_strong_inducer",
        severity: "high",
        title: "强 CYP3A4 肝酶诱导剂提醒",
        message: cypMsg
      });
      extraWarnings.push(cypMsg);
    }

    if (hasBleedingCaution) {
      var bleedMsg = "配方含银杏叶提取物等出血留意成分，合并抗凝/抗血小板药物或择期手术前 1~2 周请咨询医生评估是否暂停";
      ratioAlerts.push({
        id: "bleeding_caution",
        severity: "info",
        title: "抗凝与术前出血留意提醒",
        message: bleedMsg
      });
    }

    // 9) 无条件常态避坑：缓释烟酸 / 肌醇六烟酸酯(无潮红烟酸)肝负荷与转氨酶风险提醒（即使未勾任何风险档案也提醒！）
    var hepatotoxNiacinMg = round2(ctx.hepatotoxNiacinMg || 0);
    if (hepatotoxNiacinMg > 0 || ctx.hasNiacinHepatotoxWatch) {
      var hepSev = hepatotoxNiacinMg >= 500 ? "high" : (hepatotoxNiacinMg >= 100 ? "medium" : "info");
      var hepMsg = "检测到缓释烟酸或肌醇六烟酸酯(无潮红烟酸)" + (hepatotoxNiacinMg > 0 ? "（日均 B3 " + fmtComma(hepatotoxNiacinMg) + " mg）" : "") + "：缓释烟酸肝转氨酶升高风险显著高于速释，无潮红肌醇六烟酸酯释放率有限且高剂量亦见肝损伤文献报告；日常补 B3 建议优先选用温和烟酰胺";
      ratioAlerts.push({
        id: "niacin_hepatotox_watch",
        severity: hepSev,
        title: "缓释/无潮红烟酸肝负荷避坑提醒",
        value: hepatotoxNiacinMg,
        unit: "mg",
        message: hepMsg
      });
      extraWarnings.push(hepMsg);
    }

    var preopHits = [];
    if (omega3Total >= 2000) preopHits.push("鱼油Omega-3(" + fmtComma(omega3Total) + "mg)");
    if (totalVitE >= 200) preopHits.push("维生素E(" + fmtComma(totalVitE) + "mg)");
    if (totalGarlic >= 300) preopHits.push("大蒜提取物(" + fmtComma(totalGarlic) + "mg)");
    if (totalCurcumin >= 500) preopHits.push("姜黄素(" + fmtComma(totalCurcumin) + "mg)");
    if (totals.ginkgo > 0) preopHits.push("银杏叶提取物(" + fmtComma(totals.ginkgo) + "mg)");
    else if (hasBleedingCaution && preopHits.length === 0) preopHits.push("出血留意草本/脂类成分");
    if (preopHits.length > 0) {
      labAndPreopNotices.push({
        id: "preop_bleeding_caution",
        severity: "info",
        title: "择期手术前停用观察清单",
        message: "方案含 " + preopHits.join("、") + "，如近期拟接受手术或有创操作，请提前 1~2 周告知主治医生评估是否暂停"
      });
    }

    return {
      ratios: {
        caMgRatio: caMgRatio,
        znCuRatio: znCuRatio,
        luteinZeaxRatio: luteinZeaxRatio,
        epaDhaRatio: epaDhaRatio,
        omega3Total: omega3Total > 0 ? omega3Total : null,
        preformedVitA: preformedVitA > 0 ? preformedVitA : 0,
        betaCaroteneIU: betaCaroteneIU > 0 ? betaCaroteneIU : 0,
        betaCaroteneMg: betaCaroteneMg > 0 ? betaCaroteneMg : 0,
        flushNiacin: flushNiacin > 0 ? flushNiacin : 0
      },
      caMgRatio: caMgRatio,
      ratioAlerts: ratioAlerts,
      ulBreaches: ulBreaches,
      labAndPreopNotices: labAndPreopNotices,
      extraWarnings: extraWarnings
    };
  }

  // 6 大个人风险档案临床红警评估（求解器与在吃体检共享）
  function getProfileDoiIds(profileId, kb) {
    var rp = kb && (kb.riskProfiles || kb.RISK_PROFILES);
    if (rp) {
      if (Array.isArray(rp)) {
        for (var i = 0; i < rp.length; i++) {
          if (rp[i] && rp[i].id === profileId && Array.isArray(rp[i].doiIds)) return rp[i].doiIds.slice();
        }
      } else if (rp[profileId] && Array.isArray(rp[profileId].doiIds)) {
        return rp[profileId].doiIds.slice();
      }
    }
    return (PROFILE_FALLBACK_DOIS[profileId] || []).slice();
  }

  function evaluateProfileAlerts(ctx, kb) {
    // ctx: { userProfiles, items, allTotals, preformedVitA, betaCaroteneIU, targetMap, isAudit }
    var profiles = Array.isArray(ctx.userProfiles) ? ctx.userProfiles : [];
    if (profiles.length === 0) return [];
    var pSet = new Set(profiles);
    var items = Array.isArray(ctx.items) ? ctx.items : [];
    var totals = ctx.allTotals || {};
    var targetMap = ctx.targetMap || {};
    var preformedVitA = round2(ctx.preformedVitA || 0);
    var betaCaroteneIU = round2(ctx.betaCaroteneIU || 0);
    var alerts = [];

    function findSpIds(pred) {
      var out = [];
      for (var i = 0; i < items.length; i++) {
        if (pred(items[i])) out.push(items[i].spId);
      }
      return out;
    }

    var skusObj = ctx.skusObj || {};

    function itemHasFlag(it, flName) {
      return Boolean((it.flags && it.flags[flName]) || (Array.isArray(it.fl) && it.fl.indexOf(flName) !== -1));
    }

    function itemHasNut(it, nutId) {
      var list = it.coveredNutrients || it.nutrients || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].id === nutId) return true;
      }
      var rawSku = it && it.spId ? skusObj[it.spId] : null;
      if (rawSku) {
        if (rawSku.u && isPosNum(Number(rawSku.u[nutId]))) return true;
        if (rawSku.lig && isPosNum(Number(rawSku.lig[nutId]))) return true;
        if (rawSku.n && rawSku.n[nutId] != null) {
          var nv = rawSku.n[nutId];
          var na = typeof nv === "object" ? Number(nv.a != null ? nv.a : nv.amt != null ? nv.amt : nv.v) : Number(nv);
          if (isPosNum(na)) return true;
        }
      }
      return false;
    }

    // 1) smoker（吸烟 / 近期戒烟人群）
    if (pSet.has("smoker")) {
      var smokerDois = getProfileDoiIds("smoker", kb);
      var bcSpIds = findSpIds(function (it) {
        return itemHasFlag(it, "beta_carotene_present") || itemHasFlag(it, "beta_carotene_only") || itemHasNut(it, "vit_a");
      });
      var hasVitATarget = Boolean(targetMap.vit_a);
      if (hasVitATarget || bcSpIds.length > 0 || betaCaroteneIU > 0 || (totals.vit_a || 0) > 0) {
        alerts.push({
          profileId: "smoker",
          severity: "high",
          title: "吸烟人群应避免 β-胡萝卜素与维生素 A 补剂",
          message: "ATBC 与 CARET 两项 NEJM 里程碑临床试验证实，吸烟及近期戒烟人群额外补充 β-胡萝卜素或维生素 A 补剂与肺癌风险上升相关；建议立即停用/移除相关补剂并改为日常深色蔬果膳食摄取",
          spIds: bcSpIds,
          doiIds: smokerDois
        });
      }
      // 400 IU 天然 d-α 维 E ≈ 268 mg
      if ((totals.vit_e || 0) >= 268) {
        alerts.push({
          profileId: "smoker",
          severity: "medium",
          title: "高剂量维生素 E 留意（SELECT 试验参考）",
          message: "当前维生素 E 合计 " + fmtComma(totals.vit_e) + " mg（≥400 IU 等效量），SELECT (JAMA 2011) 随访提示高剂量单一 α-生育酚需权衡风险，建议控制在常规日常剂量",
          spIds: findSpIds(function (it) { return itemHasNut(it, "vit_e"); }),
          doiIds: smokerDois
        });
      }
    }

    // 2) liver_caution（肝功能偏弱 / 脂肪肝 / 转氨酶留意）
    if (pSet.has("liver_caution")) {
      var liverDois = getProfileDoiIds("liver_caution", kb);
      var hepNiacinSpIds = findSpIds(function (it) { return itemHasFlag(it, "niacin_hepatotox_watch"); });
      if (hepNiacinSpIds.length > 0) {
        alerts.push({
          profileId: "liver_caution",
          severity: "high",
          title: "肝功留意：严禁缓释烟酸与无潮红肌醇六烟酸酯",
          message: "缓释烟酸（JAMA 1994）与高剂量肌醇六烟酸酯均有显著肝转氨酶升高报告，肝功能偏弱或脂肪肝人群请立即停用并改用低剂量常规烟酰胺",
          spIds: hepNiacinSpIds,
          doiIds: liverDois
        });
      }
      var liverHerbSpIds = findSpIds(function (it) {
        return (itemHasFlag(it, "liver_watch_herb") && !itemHasFlag(it, "niacin_hepatotox_watch")) || itemHasNut(it, "black_cohosh") || itemHasNut(it, "egcg");
      });
      var hasHighEgcg = (totals.egcg || 0) >= 400 || Boolean(targetMap.egcg);
      var hasAnyEgcg = (totals.egcg || 0) > 0;
      var hasBlackCohosh = (totals.black_cohosh || 0) > 0 || Boolean(targetMap.black_cohosh);
      if (liverHerbSpIds.length > 0 || hasHighEgcg || hasBlackCohosh) {
        alerts.push({
          profileId: "liver_caution",
          severity: (hasBlackCohosh || hasHighEgcg || findSpIds(function (it) { return itemHasFlag(it, "liver_watch_herb") && !itemHasFlag(it, "niacin_hepatotox_watch"); }).length > 0) ? "high" : "medium",
          title: "肝功留意：避开黑升麻与绿茶儿茶素 EGCG",
          message: "检出黑升麻或绿茶儿茶素 EGCG（EFSA 2018 评估提示高剂量 EGCG 具肝损伤风险，肝功偏弱人群应全程避开 EGCG 与黑升麻补剂），建议停用或换用温和替代方案",
          spIds: liverHerbSpIds,
          doiIds: liverDois
        });
      } else if (hasAnyEgcg) {
        alerts.push({
          profileId: "liver_caution",
          severity: "medium",
          title: "肝功留意：避开绿茶儿茶素 EGCG 补剂",
          message: "当前含绿茶儿茶素 EGCG " + fmtComma(totals.egcg) + " mg，肝功偏弱人群建议避免服用 EGCG 浓缩提取物补剂",
          spIds: findSpIds(function (it) { return itemHasNut(it, "egcg"); }),
          doiIds: liverDois
        });
      }
      var liverVitASpIds = findSpIds(function (it) { return itemHasFlag(it, "preformed_vit_a") || (itemHasNut(it, "vit_a") && !itemHasFlag(it, "beta_carotene_only")); });
      if (preformedVitA > 0 || liverVitASpIds.length > 0 || (Boolean(targetMap.vit_a) && betaCaroteneIU <= 0)) {
        alerts.push({
          profileId: "liver_caution",
          severity: (preformedVitA >= 3000 || Boolean(targetMap.vit_a)) ? "high" : "medium",
          title: "肝功留意：严控预成型维生素 A（视黄醇）蓄积",
          message: "预成型维生素 A（视黄醇）主要在肝脏星状细胞蓄积" + (preformedVitA > 0 ? "（当前合计 " + fmtComma(preformedVitA) + " IU）" : "") + "，肝功偏弱人群建议避免预成型视黄醇补剂",
          spIds: liverVitASpIds,
          doiIds: liverDois
        });
      }
      var liverAshSpIds = findSpIds(function (it) { return itemHasNut(it, "ashwagandha"); });
      if ((totals.ashwagandha || 0) > 0 || liverAshSpIds.length > 0 || Boolean(targetMap.ashwagandha)) {
        alerts.push({
          profileId: "liver_caution",
          severity: "medium",
          title: "肝功留意：南非醉茄个案肝酶监测提示",
          message: "文献有少数南非醉茄特异质肝损伤个案报告" + ((totals.ashwagandha || 0) > 0 ? "（当前 " + fmtComma(totals.ashwagandha) + " mg）" : "") + "，肝功偏弱人群已建议避开或在医师指导下留意转氨酶与黄疸症状",
          spIds: liverAshSpIds,
          doiIds: liverDois
        });
      }
    }

    // 3) kidney_stone（肾功能留意 / 肾结石史）
    if (pSet.has("kidney_stone")) {
      var kidDois = getProfileDoiIds("kidney_stone", kb);
      if ((totals.vit_c || 0) >= 1000) {
        alerts.push({
          profileId: "kidney_stone",
          severity: "medium",
          title: "肾结石留意：高剂量维生素 C 增加草酸钙结石风险",
          message: "当前维生素 C 合计 " + fmtComma(totals.vit_c) + " mg（≥1,000 mg/日），体内代谢草酸排泄升高可能增加草酸钙结石复发风险，建议控制在 500 mg 以内并足量饮水",
          spIds: findSpIds(function (it) { return itemHasNut(it, "vit_c"); }),
          doiIds: kidDois
        });
      }
      if ((totals.k || 0) >= 500) {
        alerts.push({
          profileId: "kidney_stone",
          severity: "high",
          title: "肾功能留意：高剂量钾补充剂存在高钾风险",
          message: "当前补充剂元素钾合计 " + fmtComma(totals.k) + " mg，肾功能下降人群排钾受限，补钾前务必咨询肾内科医生",
          spIds: findSpIds(function (it) { return itemHasNut(it, "k"); }),
          doiIds: kidDois
        });
      }
      if ((totals.mag || 0) >= 350) {
        alerts.push({
          profileId: "kidney_stone",
          severity: "medium",
          title: "肾功能留意：高剂量元素镁需遵医嘱控制",
          message: "当前补充剂元素镁合计 " + fmtComma(totals.mag) + " mg（≥350 mg），肾功能受损时镁经肾排泄能力下降，请注意监测剂量",
          spIds: findSpIds(function (it) { return itemHasNut(it, "mag"); }),
          doiIds: kidDois
        });
      }
      if ((totals.calcium || 0) >= 500) {
        alerts.push({
          profileId: "kidney_stone",
          severity: "medium",
          title: "肾结石留意：补钙务必随正餐分次服用",
          message: "当前元素钙合计 " + fmtComma(totals.calcium) + " mg，肾结石史人群补钙应优先选择柠檬酸钙、单次 ≤500 mg 且必须随餐同服以在肠道结合膳食草酸，切勿空腹大剂量单补",
          spIds: findSpIds(function (it) { return itemHasNut(it, "calcium"); }),
          doiIds: kidDois
        });
      }
    }

    // 4) thyroid_caution（甲状腺留意 · 甲亢/甲减/桥本）
    if (pSet.has("thyroid_caution")) {
      var thyDois = getProfileDoiIds("thyroid_caution", kb);
      var iodineSpIds = findSpIds(function (it) { return itemHasNut(it, "iodine"); });
      if ((totals.iodine || 0) > 0 || iodineSpIds.length > 0 || Boolean(targetMap.iodine)) {
        alerts.push({
          profileId: "thyroid_caution",
          severity: "high",
          title: "甲状腺留意：避开海带碘/碘化物补剂",
          message: "检出元素碘（" + fmtComma(totals.iodine || (targetMap.iodine && targetMap.iodine.target) || 0) + " mcg），甲亢、桥本或服甲状腺药人群额外补碘可能诱发甲状腺功能波动，建议移除并遵内分泌科医嘱",
          spIds: iodineSpIds,
          doiIds: thyDois
        });
      }
      var ashSpIds = findSpIds(function (it) { return itemHasNut(it, "ashwagandha"); });
      if ((totals.ashwagandha || 0) > 0 || ashSpIds.length > 0 || Boolean(targetMap.ashwagandha)) {
        alerts.push({
          profileId: "thyroid_caution",
          severity: "high",
          title: "甲状腺留意：避开南非醉茄",
          message: "南非醉茄可能刺激甲状腺激素分泌升高，甲亢、桥本波动期或服用左甲状腺素人群建议避免使用",
          spIds: ashSpIds,
          doiIds: thyDois
        });
      }
      alerts.push({
        profileId: "thyroid_caution",
        severity: "info",
        title: "甲状腺复查检验与用药间隔提醒",
        message: "抽血复查甲功（TSH / FT3 / FT4）前 72 小时请暂停含生物素(B7)补剂防检验假性偏差；若服用左甲状腺素，含钙/铁/镁/锌矿物质须至少间隔 4 小时",
        spIds: findSpIds(function (it) { return itemHasNut(it, "b7"); }),
        doiIds: thyDois
      });
    }

    // 5) avoid_iron（非缺铁人群 · 成年男性 / 绝经后女性）
    if (pSet.has("avoid_iron")) {
      var ironDois = getProfileDoiIds("avoid_iron", kb);
      var ironSpIds = findSpIds(function (it) { return itemHasFlag(it, "has_iron") || itemHasNut(it, "iron"); });
      if (ironSpIds.length > 0 || (totals.iron || 0) > 0) {
        alerts.push({
          profileId: "avoid_iron",
          severity: targetMap.iron ? "medium" : "high",
          title: "非缺铁人群检出隐藏含铁配方",
          message: "当前方案含元素铁 " + fmtComma(totals.iron || 0) + " mg，成年男性与绝经后非缺铁人群盲目补铁易增加铁过载氧化负担，建议更换为无铁配方（Iron-Free）并结合血清铁蛋白评估",
          spIds: ironSpIds,
          doiIds: ironDois
        });
      }
    }

    // 6) regular_alcohol（经常饮酒）
    if (pSet.has("regular_alcohol")) {
      var alcDois = getProfileDoiIds("regular_alcohol", kb);
      var alcNiacinSpIds = findSpIds(function (it) { return itemHasFlag(it, "niacin_hepatotox_watch"); });
      if (alcNiacinSpIds.length > 0) {
        alerts.push({
          profileId: "regular_alcohol",
          severity: "high",
          title: "常饮酒肝负荷预警：停用缓释/无潮红烟酸",
          message: "缓释烟酸或无潮红肌醇六烟酸酯叠加日常饮酒显著增加肝转氨酶升高风险，请立即停用并改用低剂量温和烟酰胺",
          spIds: alcNiacinSpIds,
          doiIds: alcDois
        });
      }
      var alcVitASpIds = findSpIds(function (it) {
        return itemHasFlag(it, "preformed_vit_a") || itemHasFlag(it, "beta_carotene_present") || itemHasFlag(it, "beta_carotene_only") || itemHasNut(it, "vit_a");
      });
      if (preformedVitA > 0 || betaCaroteneIU > 0 || alcVitASpIds.length > 0 || Boolean(targetMap.vit_a)) {
        var alcVaSev = (preformedVitA >= 3000 || betaCaroteneIU >= 5000 || Boolean(targetMap.vit_a)) ? "high" : "medium";
        alerts.push({
          profileId: "regular_alcohol",
          severity: alcVaSev,
          title: "常饮酒肝负荷预警：严控预成型维生素 A（视黄醇）与 β-胡萝卜素",
          message: "乙醇与维生素 A 共用肝脏代谢通路（Am J Clin Nutr 1999），经常饮酒会明显降低预成型视黄醇的肝毒阈值并与高剂量 β-胡萝卜素协同增加肝损伤风险" + ((totals.vit_a || 0) > 0 ? "（当前维A/β-胡萝卜素合计 " + fmtComma(totals.vit_a) + " IU）" : "") + "，建议避免维生素 A 与 β-胡萝卜素补剂",
          spIds: alcVitASpIds,
          doiIds: alcDois
        });
      }
      var alcEgcgSpIds = findSpIds(function (it) { return itemHasNut(it, "egcg"); });
      if ((totals.egcg || 0) > 0 || alcEgcgSpIds.length > 0 || Boolean(targetMap.egcg)) {
        alerts.push({
          profileId: "regular_alcohol",
          severity: ((totals.egcg || 0) >= 400 || (targetMap.egcg && targetMap.egcg.target >= 400)) ? "high" : "medium",
          title: "常饮酒留意：绿茶儿茶素 EGCG 肝代谢负担",
          message: "绿茶儿茶素 EGCG 叠加酒精会增加肝脏代谢负担" + ((totals.egcg || 0) > 0 ? "（当前合计 " + fmtComma(totals.egcg) + " mg）" : "") + "，经常饮酒人群建议避免服用浓缩 EGCG 补剂",
          spIds: alcEgcgSpIds,
          doiIds: alcDois
        });
      }
    }

    return alerts;
  }

  // 离线药物交互检测（优先走 kb.checkDrugInteractions，并补齐 155+ 动态草本/fl 标记兜底合并防盲区）
  function evaluateDrugAlerts(userDrugs, totalsFlat, activeFlags, kb) {
    var drugs = Array.isArray(userDrugs) ? userDrugs.filter(Boolean).map(String) : [];
    if (drugs.length === 0) return [];

    var kbFindings = [];
    var usedKb = false;
    if (kb && typeof kb.checkDrugInteractions === "function") {
      try {
        var res = kb.checkDrugInteractions(drugs, totalsFlat || {}, activeFlags || {});
        if (Array.isArray(res)) {
          kbFindings = res.slice();
          usedKb = true;
        }
      } catch (_e) {
        usedKb = false;
      }
    }

    var activeNuts = new Set();
    for (var nk in totalsFlat) {
      if (Object.prototype.hasOwnProperty.call(totalsFlat, nk) && isPosNum(Number(totalsFlat[nk]))) {
        activeNuts.add(nk);
      }
    }
    var flags = activeFlags || {};
    var matchedDrugs = [];
    var seenDrug = new Set();

    for (var i = 0; i < drugs.length; i++) {
      var q = drugs[i].trim().toLowerCase();
      if (!q) continue;
      for (var d = 0; d < FALLBACK_DRUG_RULES.length; d++) {
        var dr = FALLBACK_DRUG_RULES[d];
        if (seenDrug.has(dr.id)) continue;
        var hit = dr.id === q || dr.className.toLowerCase().indexOf(q) !== -1;
        if (!hit) {
          for (var a = 0; a < dr.aliases.length; a++) {
            var al = dr.aliases[a].toLowerCase();
            if (al.indexOf(q) !== -1 || q.indexOf(al) !== -1) {
              hit = true;
              break;
            }
          }
        }
        if (hit) {
          seenDrug.add(dr.id);
          matchedDrugs.push(dr);
        }
      }
    }

    var findings = kbFindings.slice();
    var sevRank = { high: 0, medium: 1, info: 2 };
    // 当已走 kb 时，仅补入 kb 未覆盖的新增 fl 标记/动态草本交互（serotonin_risk / cyp3a4_strong / bleeding_caution）
    var dynamicFlagSet = new Set(["serotonin_risk", "cyp3a4_strong", "bleeding_caution"]);
    var dynamicNutSet = new Set(["five_htp", "st_johns_wort", "ginkgo"]);

    for (var m = 0; m < matchedDrugs.length; m++) {
      var drug = matchedDrugs[m];
      for (var ix = 0; ix < drug.interactions.length; ix++) {
        var rule = drug.interactions[ix];
        var hitNuts = (rule.nutrientIds || []).filter(function (id) { return activeNuts.has(id); });
        var hitFlags = (rule.flags || []).filter(function (f) { return Boolean(flags[f]); });
        if (hitNuts.length === 0 && hitFlags.length === 0) continue;

        if (usedKb) {
          var isDynamicHit = hitFlags.some(function (f) { return dynamicFlagSet.has(f); }) ||
            hitNuts.some(function (n) { return dynamicNutSet.has(n); });
          if (!isDynamicHit) continue;
          // 检查 kbFindings 是否已经报告了同药/同类+同新标记/新成分，避免重复告警
          var alreadyCovered = kbFindings.some(function (kf) {
            var kfNuts = Array.isArray(kf.matchedNutrients) ? kf.matchedNutrients : [];
            var kfFlags = Array.isArray(kf.matchedFlags) ? kf.matchedFlags : [];
            var sameN = hitNuts.some(function (n) { return dynamicNutSet.has(n) && kfNuts.indexOf(n) !== -1; });
            var sameF = hitFlags.some(function (f) { return dynamicFlagSet.has(f) && kfFlags.indexOf(f) !== -1; });
            if (!sameN && !sameF) return false;
            var kfId = String(kf.drugId || "");
            if (kfId === drug.id || kfId.indexOf(drug.id) === 0 || drug.id.indexOf(kfId) === 0) return true;
            if (drug.id === "cyp3a4_narrow" && (kfId === "statins" || kfId === "immunosuppressants" || kfId === "cyp3a4_narrow_window")) return true;
            return Boolean(kf.drugClass && kf.drugClass.indexOf(drug.className.slice(0, 4)) !== -1);
          });
          if (alreadyCovered) continue;
        }

        findings.push({
          drugId: drug.id,
          drugClass: drug.className,
          severity: rule.severity,
          matchedNutrients: hitNuts,
          matchedFlags: hitFlags,
          title: rule.title,
          detail: rule.title,
          action: rule.action
        });
      }
    }
    findings.sort(function (a, b) { return (sevRank[a.severity] || 9) - (sevRank[b.severity] || 9); });
    return findings;
  }

  // =========================================================================
  // Step 5: 5 维 Stack Score 智能体检评分器（scoreStack）
  // =========================================================================

  function scoreStack(planOrAudit, matrix, kb, options) {
    var resolvedKb = resolveGlobalKb(kb, options);
    var opts = options || {};
    var metaInfo = buildNutrientMeta(matrix || {}, resolvedKb);

    if (!planOrAudit || typeof planOrAudit !== "object") {
      return {
        total: 0,
        grade: "D",
        dimensions: [
          { id: "coverage", label: "成分覆盖达标度", score: 0, max: 25, summary: "暂无有效方案或补剂数据", fixes: [] },
          { id: "bioavailability", label: "化学形态与吸收力", score: 0, max: 20, summary: "暂无形态数据", fixes: [] },
          { id: "synergy", label: "协同与比例平衡", score: 0, max: 20, summary: "暂无协同数据", fixes: [] },
          { id: "safety", label: "剂量安全与药物护栏", score: 0, max: 20, summary: "暂无安全数据", fixes: [] },
          { id: "efficiency", label: "成本与瓶数精简度", score: 0, max: 15, summary: "暂无成本数据", fixes: [] }
        ],
        labAndPreopNotices: []
      };
    }

    var isAudit = !Array.isArray(planOrAudit.nutrientSummary) && Boolean(planOrAudit.totals);
    var items = Array.isArray(planOrAudit.items) ? planOrAudit.items : [];
    var ligandBreakdown = Array.isArray(planOrAudit.ligandBreakdown) ? planOrAudit.ligandBreakdown : [];
    var ratioAlerts = Array.isArray(planOrAudit.ratioAlerts) ? planOrAudit.ratioAlerts : [];
    var ulBreaches = Array.isArray(planOrAudit.ulBreaches) ? planOrAudit.ulBreaches : [];
    var labAndPreopNotices = Array.isArray(planOrAudit.labAndPreopNotices) ? planOrAudit.labAndPreopNotices : [];
    var duplicateAlerts = Array.isArray(planOrAudit.duplicateAlerts) ? planOrAudit.duplicateAlerts : [];

    // 汇总扁平营养素总量
    var totalsFlat = {};
    if (planOrAudit.allTotals && typeof planOrAudit.allTotals === "object") {
      totalsFlat = Object.assign({}, planOrAudit.allTotals);
    } else if (planOrAudit.totalsFlat && typeof planOrAudit.totalsFlat === "object") {
      totalsFlat = Object.assign({}, planOrAudit.totalsFlat);
    } else if (planOrAudit.totals && typeof planOrAudit.totals === "object") {
      for (var tk in planOrAudit.totals) {
        if (!Object.prototype.hasOwnProperty.call(planOrAudit.totals, tk)) continue;
        var tv = planOrAudit.totals[tk];
        totalsFlat[tk] = typeof tv === "number" ? tv : Number(tv && tv.totalAmount) || 0;
      }
    } else if (Array.isArray(planOrAudit.nutrientSummary)) {
      for (var nsi = 0; nsi < planOrAudit.nutrientSummary.length; nsi++) {
        var ns = planOrAudit.nutrientSummary[nsi];
        totalsFlat[ns.id] = ns.labelAmount != null ? ns.labelAmount : ns.totalAmount;
      }
    }

    var hasAnyNutrient = Object.keys(totalsFlat).some(function (k) { return isPosNum(totalsFlat[k]); });
    if (items.length === 0 && !hasAnyNutrient) {
      return {
        total: 0,
        grade: "D",
        dimensions: [
          { id: "coverage", label: "成分覆盖达标度", score: 0, max: 25, summary: "暂无有效方案或补剂数据", fixes: [] },
          { id: "bioavailability", label: "化学形态与吸收力", score: 0, max: 20, summary: "暂无形态数据", fixes: [] },
          { id: "synergy", label: "协同与比例平衡", score: 0, max: 20, summary: "暂无协同数据", fixes: [] },
          { id: "safety", label: "剂量安全与药物护栏", score: 0, max: 20, summary: "暂无安全数据", fixes: [] },
          { id: "efficiency", label: "成本与瓶数精简度", score: 0, max: 15, summary: "暂无成本数据", fixes: [] }
        ],
        labAndPreopNotices: []
      };
    }

    // 活跃标记位（含黑胡椒、血清素通路、强CYP3A4诱导、出血留意）
    var activeFlags = {};
    for (var fi = 0; fi < items.length; fi++) {
      var itFlags = items[fi].flags || {};
      var itFl = Array.isArray(items[fi].fl) ? items[fi].fl : [];
      if (itFlags.pip) activeFlags.pip = true;
      if (itFlags.se_in_nac) activeFlags.se_in_nac = true;
      if (itFlags.serotonin_risk || itFl.indexOf("serotonin_risk") !== -1) activeFlags.serotonin_risk = true;
      if (itFlags.cyp3a4_strong || itFl.indexOf("cyp3a4_strong") !== -1) activeFlags.cyp3a4_strong = true;
      if (itFlags.bleeding_caution || itFl.indexOf("bleeding_caution") !== -1) activeFlags.bleeding_caution = true;
    }

    var drugAlerts = Array.isArray(planOrAudit.drugAlerts)
      ? planOrAudit.drugAlerts
      : evaluateDrugAlerts(opts.userDrugs || [], totalsFlat, activeFlags, resolvedKb);

    // -----------------------------------------------------------------------
    // 维度 1: coverage（成分覆盖达标度，满分 25）
    // -----------------------------------------------------------------------
    var covScore = 0;
    var covFixes = [];
    var covSummary = "";
    var activeNutrientCount = 0;

    if (!isAudit && Array.isArray(planOrAudit.nutrientSummary) && planOrAudit.nutrientSummary.length > 0) {
      var nSum = planOrAudit.nutrientSummary;
      activeNutrientCount = nSum.length;
      var sumAttain = 0;
      var metCnt = 0;
      for (var i = 0; i < nSum.length; i++) {
        var s = nSum[i];
        if (s.coveredBySelf || s.coveragePct >= 97) {
          sumAttain += 1.0;
          metCnt++;
        } else if (s.coveragePct >= 88) {
          sumAttain += 0.86;
          covFixes.push("「" + s.name + "」当前达成率 " + s.coveragePct + "%（略低于 97% 满额线），可微调粒数或换高规格款");
        } else if (s.coveragePct > 0) {
          sumAttain += Math.max(0, s.coveragePct / 100);
          covFixes.push("「" + s.name + "」仅覆盖 " + s.coveragePct + "%，存在明显缺口");
        } else {
          covFixes.push("「" + s.name + "」当前未找到满足约束的可售候选");
        }
      }
      covScore = Math.round((sumAttain / nSum.length) * 25);
      covSummary = metCnt === nSum.length
        ? "全部 " + nSum.length + " 项目标营养素均达到或超过 97% 目标线"
        : metCnt + "/" + nSum.length + " 项完全达标，其余存在小幅欠覆或约束缺口";
    } else if (isAudit) {
      var auditKeys = Object.keys(totalsFlat).filter(function (k) { return isPosNum(totalsFlat[k]); });
      activeNutrientCount = auditKeys.length;
      if (auditKeys.length === 0) {
        covScore = 0;
        covSummary = "尚未导入任何有效在吃补剂";
      } else {
        var adequate = 0;
        var dust = 0;
        for (var ak = 0; ak < auditKeys.length; ak++) {
          var kId = auditKeys[ak];
          var refVal = (metaInfo.metaMap[kId] && metaInfo.metaMap[kId].ref) || 100;
          var rRatio = totalsFlat[kId] / Math.max(1e-6, refVal);
          if (rRatio >= 0.4) adequate++;
          else if (rRatio < 0.1) dust++;
        }
        var dupPenalty = Math.min(8, duplicateAlerts.length * 2);
        var baseCov = 15 + Math.min(10, Math.round((adequate / Math.max(1, auditKeys.length)) * 8) + Math.min(2, Math.floor(adequate / 3)));
        if (dust >= 3) baseCov -= 2;
        covScore = Math.max(4, Math.min(25, baseCov - dupPenalty));
        if (duplicateAlerts.length > 0) {
          for (var di = 0; di < Math.min(3, duplicateAlerts.length); di++) {
            covFixes.push(duplicateAlerts[di].message);
          }
        }
        covSummary = "当前组合覆盖 " + auditKeys.length + " 种营养素（" + adequate + " 种达有效参考量）" + (duplicateAlerts.length > 0 ? "，检出 " + duplicateAlerts.length + " 项跨瓶重复" : "");
      }
    } else {
      covScore = 0;
      covSummary = "未设定目标营养素";
    }

    // -----------------------------------------------------------------------
    // 维度 2: bioavailability（化学形态与吸收力，满分 20）
    // -----------------------------------------------------------------------
    var bioScore = 16;
    var bioFixes = [];
    var bioSummary = "";
    var tierPoints = 0;
    var tierEntries = 0;
    var bonusBio = 0;
    var penaltyBio = 0;
    var seenBioFix = new Set();

    function pushBioFix(key, msg) {
      if (!seenBioFix.has(key)) {
        seenBioFix.add(key);
        bioFixes.push(msg);
      }
    }

    var skusMap = (matrix && matrix.skus) || {};
    for (var bi = 0; bi < items.length; bi++) {
      var item = items[bi];
      var skuRef = skusMap[item.spId] || null;
      var skuBase = skuRef ? extractSkuBase(skuRef) : null;
      var flSetItem = skuBase ? skuBase.flSet : (Array.isArray(item.fl) ? new Set(item.fl) : new Set());
      var nutEntries = Array.isArray(item.coveredNutrients) ? item.coveredNutrients : (Array.isArray(item.nutrients) ? item.nutrients : []);

      // 如果 item.nutrients / coveredNutrients 为空但有 skuRef，从 skuRef 补查
      if (nutEntries.length === 0 && skuBase) {
        for (var sk in skuBase.rawU) {
          if (!Object.prototype.hasOwnProperty.call(skuBase.rawU, sk)) continue;
          var dailyA = round2(skuBase.rawU[sk] * (item.dailyUnits || 1));
          var fmStr = toFormString(skuBase.rawF[sk]);
          nutEntries.push({
            id: sk,
            dailyAmount: dailyA,
            form: fmStr,
            tier: getFormTier(metaInfo.formTierMap, sk, fmStr, skuRef, flSetItem),
            bioMultiplier: getBioMultiplier(sk, fmStr, skuBase.rawBio, skuBase.flags, flSetItem, metaInfo.formBioMap)
          });
        }
      }

      // 氧化镁标记与缓释/无潮红烟酸直接重扣
      if (flSetItem.has("mag_oxide_blend") || (item.flags && item.flags.mag_oxide_blend)) {
        penaltyBio += 5;
        pushBioFix("mag_oxide", "检测到含氧化镁/缓冲镁配方，吸收率低且易胃肠不适，建议换纯双甘氨酸镁或苹果酸镁");
      }
      if (flSetItem.has("niacin_hepatotox_watch") || (item.flags && item.flags.niacin_hepatotox_watch)) {
        penaltyBio += 4;
        pushBioFix("niacin_hep", "检测到缓释烟酸或肌醇六烟酸酯(无潮红烟酸)，释放率低且具肝负荷风险，建议换为温和烟酰胺");
      }

      for (var ne = 0; ne < nutEntries.length; ne++) {
        var entry = nutEntries[ne];
        var nid = entry.id;
        var formStr = toFormString(entry.form);
        var tier = entry.tier || getFormTier(metaInfo.formTierMap, nid, formStr, skuRef, flSetItem);
        var bMult = isPosNum(Number(entry.bioMultiplier)) ? Number(entry.bioMultiplier) : (skuBase ? getBioMultiplier(nid, formStr, skuBase.rawBio, skuBase.flags, flSetItem, metaInfo.formBioMap) : 1.0);
        var dAmt = Number(entry.dailyAmount != null ? entry.dailyAmount : entry.labelAmount) || 0;

        tierEntries++;
        if (tier === "preferred") {
          tierPoints += 19.5;
          if (bMult >= 1.8) bonusBio += 1.0;
        } else if (tier === "good") {
          tierPoints += 16.5;
        } else if (tier === "caution") {
          tierPoints += 6.0;
          if (nid === "mag") {
            penaltyBio += 4;
            pushBioFix("mag_oxide", "「" + item.title + "」含氧化镁/缓冲镁，建议换为双甘氨酸镁/苹果酸镁/苏糖酸镁");
          } else if (nid === "b6") {
            penaltyBio += dAmt >= 10 ? 5 : 3;
            pushBioFix("b6_pyr", "「" + item.title + "」使用非活性盐酸吡哆醇（" + round1(dAmt) + " mg），建议换为活性 P-5-P(磷酸吡哆醛)");
          } else if (nid === "b12") {
            penaltyBio += 3;
            pushBioFix("b12_cyano", "「" + item.title + "」使用合成氰钴胺，建议换为甲钴胺或双活性 B12（含辅酶 B12）");
          } else if (nid === "b9") {
            penaltyBio += 3;
            pushBioFix("b9_folic", "「" + item.title + "」含合成叶酸，建议换为活性 L-5-MTHF 甲基叶酸");
          } else if (nid === "iron") {
            penaltyBio += 3;
            pushBioFix("fe_sulfate", "「" + item.title + "」含硫酸亚铁胃肠刺激较大，建议换为双甘氨酸亚铁(Ferrochel)");
          } else {
            penaltyBio += 2.5;
            pushBioFix("caut_" + nid, "「" + ((metaInfo.metaMap[nid] && metaInfo.metaMap[nid].name) || nid) + "」使用了慎选低阶形态（" + (formStr || "待升级") + "），建议换高吸收形态");
          }
        } else {
          // standard 形态：检查是否属于有高倍吸收植物体/活性替代的成分（姜黄素/槲皮素/硫辛酸/小檗碱/水飞蓟/碳酸钙）
          tierPoints += 13.5;
          if ((nid === "curcumin" || nid === "quercetin" || nid === "berberine" || nid === "silymarin") && bMult <= 1.05) {
            penaltyBio += 1.5;
            pushBioFix("lowbio_" + nid, "「" + ((metaInfo.metaMap[nid] && metaInfo.metaMap[nid].name) || nid) + "」为常规干粉低吸收形态，可升级为植物体/高吸收形态（等效 3~5× 吸收）");
          } else if (nid === "ala" && bMult <= 1.05) {
            penaltyBio += 1.0;
            pushBioFix("lowbio_ala", "外消旋 α-硫辛酸可升级为稳定化 R-ALA（2× 生物利用度等效）");
          } else if (nid === "calcium" && /carbonate|碳酸钙/i.test(formStr)) {
            penaltyBio += 1.0;
            pushBioFix("ca_carb", "碳酸钙依赖胃酸吸收，胃酸偏弱或空腹服用建议换为柠檬酸钙/苹果酸钙");
          }
        }
      }
    }

    if (tierEntries > 0) {
      var avgBio = tierPoints / tierEntries;
      bioScore = Math.round(Math.max(0, Math.min(20, avgBio + Math.min(2, bonusBio) - Math.min(14, penaltyBio))));
      bioSummary = bioScore >= 18
        ? "全方案以高生物利用度活性/螯合/植物体形态为主，吸收力优异"
        : bioScore >= 14
          ? "整体化学形态良好，部分常规形态仍有升级高吸收版本的空间"
          : "存在低吸收或慎选劣质形态（如氧化镁/盐酸吡哆醇/普通干粉），建议优先替换";
    } else if (planOrAudit.solverStatus === "covered_by_self") {
      bioScore = 18;
      bioSummary = "目标已由自备补剂覆盖，请核查自备瓶标签化学形态";
    } else {
      bioScore = 0;
      bioSummary = "暂无可评估的形态条目";
    }

    // -----------------------------------------------------------------------
    // 维度 3: synergy（协同与比例平衡，满分 20）
    // -----------------------------------------------------------------------
    var synScore = 16;
    var synFixes = [];
    var synHighlights = [];

    var d3V = totalsFlat.d3 || 0;
    var k2V = totalsFlat.k2 || 0;
    var magV = totalsFlat.mag || 0;
    var znV = totalsFlat.zn || 0;
    var cuV = totalsFlat.cu || 0;
    var caV = totalsFlat.calcium || 0;
    var feV = totalsFlat.iron || 0;
    var vcV = totalsFlat.vit_c || 0;
    var nacV = totalsFlat.nac || 0;
    var glyV = totalsFlat.glycine || 0;
    var q10V = totalsFlat.coq10 || 0;
    var pqqV = totalsFlat.pqq || 0;
    var lutV = totalsFlat.lutein || 0;
    var zeaxV = totalsFlat.zeax || 0;
    var colV = totalsFlat.collagen || 0;

    if (d3V >= 1000) {
      if (k2V >= 45) {
        synScore += 2;
        synHighlights.push("D3+K2 协同闭环");
      } else if (d3V >= 2000 && k2V <= 0) {
        synScore -= 2;
        synFixes.push("补充较高剂量维生素 D3 时建议搭配 45~100 mcg 维生素 K2 (MK-7)");
      }
      if (magV >= 100) {
        synScore += 2;
        synHighlights.push("D3+镁活化辅因子完备");
      } else if (d3V >= 2000 && magV <= 0) {
        synScore -= 2;
        synFixes.push("维生素 D 羟化激活依赖镁辅因子，建议配套 200~350 mg 有机镁");
      }
    }

    if (znV >= 25) {
      var zcR = cuV > 0 ? znV / cuV : Infinity;
      if (cuV <= 0 || zcR > 15) {
        synScore -= 4;
        synFixes.push("元素锌 ≥ 25 mg 存在铜拮抗风险，建议按 8:1~15:1 搭配 1~2 mg 螯合铜并错时服用");
      } else if (zcR >= 8 && zcR <= 15) {
        synScore += 1;
        synHighlights.push("锌铜比例平衡");
      }
    } else if (znV >= 15 && cuV > 0 && znV / cuV >= 8 && znV / cuV <= 15) {
      synScore += 1;
      synHighlights.push("锌铜比例平衡");
    }

    if (caV > 0 && magV > 0) {
      var cmR = caV / magV;
      if (cmR >= 1.0 && cmR <= 2.5) {
        synScore += 2;
        synHighlights.push("钙镁比处于 1:1~2.5:1 理想区间");
      } else if (cmR > 2.5) {
        synScore -= 3;
        synFixes.push("当前钙镁比 " + round2(cmR) + ":1 偏高，建议增加有机镁或调低补钙量至 1:1~2.5:1");
      } else {
        synScore -= 1;
      }
    } else if (caV >= 500 && magV <= 0) {
      synScore -= 2;
      synFixes.push("每日补钙 ≥ 500 mg 建议同步搭配适量有机镁以维持钙镁平衡");
    }

    if (feV > 0) {
      if (vcV >= 50) {
        synScore += 1;
        synHighlights.push("铁+维C促吸收搭档");
      } else if (feV >= 15) {
        synScore -= 1;
        synFixes.push("补铁时搭配适量维生素 C 可提升吸收效率，并与钙/镁/茶错开时段");
      }
    }

    if (ligandBreakdown.length > 0) {
      var offsetAny = ligandBreakdown.some(function (lb) { return lb.isTargeted; });
      synScore += offsetAny ? 2 : 1;
      synHighlights.push(offsetAny ? "已自动利用跨配体抵扣目标缺口" : "已透明核算跨配体附带贡献");
    }

    if (nacV >= 600 && glyV >= 1500) {
      synScore += 1;
      synHighlights.push("GlyNAC 谷胱甘肽双前体协同");
    }
    if (q10V >= 50 && pqqV >= 5) {
      synScore += 1;
      synHighlights.push("CoQ10+PQQ 线粒体搭档");
    }
    if (lutV >= 10 && zeaxV >= 1.5 && lutV / zeaxV >= 3.5 && lutV / zeaxV <= 7) {
      synScore += 1;
      synHighlights.push("叶黄素:玉米黄质 5:1 经典比例");
    }
    if (colV >= 2 && vcV >= 50) {
      synScore += 1;
      synHighlights.push("胶原蛋白+维C合成协同");
    }

    synScore = Math.max(0, Math.min(20, Math.round(synScore)));
    var synSummary = synFixes.length === 0
      ? (synHighlights.length > 0 ? "营养协同与比例均衡：" + synHighlights.slice(0, 3).join("、") : "未发现营养素比例失衡或拮抗问题")
      : "存在 " + synFixes.length + " 处比例或协同优化空间";

    // -----------------------------------------------------------------------
    // 维度 4: safety（剂量安全与药物/检验护栏，满分 20）
    // -----------------------------------------------------------------------
    var safScore = 20;
    var safFixes = [];
    var highUlCount = 0;
    var medUlCount = 0;

    for (var ui = 0; ui < ulBreaches.length; ui++) {
      var ub = ulBreaches[ui];
      if (ub.severity === "high" || ub.ulType === "ul" || ub.ulType === "preformed_retinol_ul") {
        highUlCount++;
        safFixes.push(ub.message);
      } else {
        medUlCount++;
        safFixes.push(ub.message);
      }
    }
    safScore -= Math.min(16, highUlCount * 5 + medUlCount * 2);

    // 比例/分流/高危草本标记风险扣分
    for (var ri = 0; ri < ratioAlerts.length; ri++) {
      var ra = ratioAlerts[ri];
      if (ra.id === "beta_carotene_smoker_caution" && ra.severity === "medium") {
        safScore -= 2;
        safFixes.push(ra.message);
      } else if (ra.id === "niacin_flush_threshold" && ra.severity === "medium") {
        safScore -= 1;
        safFixes.push(ra.message);
      } else if (ra.id === "cyp3a4_strong_inducer") {
        safScore -= 2;
        safFixes.push(ra.message);
      } else if (ra.id === "serotonin_risk_caution") {
        safScore -= 1;
        safFixes.push(ra.message);
      } else if (ra.id === "niacin_hepatotox_watch") {
        safScore -= ra.severity === "high" ? 5 : (ra.severity === "medium" ? 3 : 1);
        safFixes.push(ra.message);
      } else if (ra.id === "iron_ferritin_check" || ra.id === "bleeding_caution") {
        safFixes.push(ra.message);
      }
    }

    // 个人风险档案红警扣分（未化解的高危风险档案冲突扣 safety 分并给出明确换购建议）
    var profileAlerts = Array.isArray(planOrAudit.profileAlerts) ? planOrAudit.profileAlerts : [];
    var highProfCnt = 0;
    var medProfCnt = 0;
    for (var paIdx = 0; paIdx < profileAlerts.length; paIdx++) {
      var pa = profileAlerts[paIdx];
      if (pa.severity === "high") {
        highProfCnt++;
        safScore -= 6;
        safFixes.push("【风险档案红警】" + pa.title + "：" + pa.message);
      } else if (pa.severity === "medium") {
        medProfCnt++;
        safScore -= 3;
        safFixes.push("【风险档案留意】" + pa.title + "：" + pa.message);
      } else {
        safFixes.push(pa.message);
      }
    }

    // 药物冲突扣分
    var highDrugCnt = 0;
    var medDrugCnt = 0;
    for (var dr = 0; dr < drugAlerts.length; dr++) {
      var da = drugAlerts[dr];
      if (da.severity === "high") {
        highDrugCnt++;
        safScore -= 6;
        safFixes.push("【高危药物交互】" + da.drugClass + "：" + da.title + "（" + da.action + "）");
      } else if (da.severity === "medium") {
        medDrugCnt++;
        safScore -= 3;
        safFixes.push("【药物交互注意】" + da.drugClass + "：" + da.title);
      }
    }

    // 若检测出盐酸吡哆醇且总 B6 > 12 mg（EFSA 2023 成人参考上限），补充安全提醒并轻扣 2 分
    if ((totalsFlat.b6 || 0) > 12 + 1e-6 && seenBioFix.has("b6_pyr") && !ulBreaches.some(function (u) { return u.nutId === "b6" && u.severity === "high"; })) {
      safScore -= 2;
      safFixes.push("维生素B6（含非活性盐酸吡哆醇）合计 " + round1(totalsFlat.b6) + " mg，高于 EFSA 2023 参考上限 12 mg/日，建议降量或换活性 P-5-P");
    }

    // 检验与术前提醒附入 safFixes 提示（不无理扣分）
    for (var li = 0; li < labAndPreopNotices.length; li++) {
      safFixes.push(labAndPreopNotices[li].message);
    }

    safScore = Math.max(0, Math.min(20, Math.round(safScore)));
    var safSummary = (highUlCount === 0 && highDrugCnt === 0 && medDrugCnt === 0 && highProfCnt === 0)
      ? (medUlCount === 0 && medProfCnt === 0 ? "全项剂量处于安全上限内，零高危药物与个人档案冲突" : "无硬性超标，含 " + (medUlCount + medProfCnt) + " 项参考阈值或个人档案提醒")
      : "检出 " + highUlCount + " 项超安全上限" + (highProfCnt > 0 ? "、" + highProfCnt + " 项个人风险档案红警" : "") + (highDrugCnt + medDrugCnt > 0 ? " 及 " + (highDrugCnt + medDrugCnt) + " 项在吃药物交互风险" : "") + "，请优先调整";

    // -----------------------------------------------------------------------
    // 维度 5: efficiency（单位吸收成本与瓶数精简度，满分 15）
    // -----------------------------------------------------------------------
    var effScore = 15;
    var effFixes = [];
    var bottleCount = items.length;
    var pplForEff = isPosNum(Number(planOrAudit.peopleCount))
      ? Math.max(1, Math.round(Number(planOrAudit.peopleCount)))
      : (isPosNum(Number(opts.peopleCount)) ? Math.max(1, Math.round(Number(opts.peopleCount))) : 1);
    var monthlyCost = planOrAudit.perPersonMonthly != null && Number.isFinite(Number(planOrAudit.perPersonMonthly))
      ? Number(planOrAudit.perPersonMonthly)
      : round2((Number(planOrAudit.monthlyCost != null ? planOrAudit.monthlyCost : planOrAudit.totalMonthly) || 0) / pplForEff);
    var dailyCapsules = Number(planOrAudit.dailyCapsules) || 0;
    if (dailyCapsules <= 0 && items.length > 0) {
      for (var dc = 0; dc < items.length; dc++) {
        dailyCapsules += Number(items[dc].dailyUnits) || 0;
      }
      dailyCapsules = round2(dailyCapsules);
    }

    if (bottleCount > 0 && activeNutrientCount > 0 && bottleCount > activeNutrientCount) {
      effScore -= 3;
      effFixes.push("当前共 " + bottleCount + " 瓶覆盖 " + activeNutrientCount + " 项成分，存在拆瓶冗余，可通过复配或换购精简");
    }
    if (bottleCount > 12) {
      effScore -= 4;
      effFixes.push("总瓶数达 " + bottleCount + " 瓶偏多，长期依从性易下降");
    } else if (bottleCount > 8) {
      effScore -= 2;
      effFixes.push("总瓶数 " + bottleCount + " 瓶略多，可考虑合并复配减少管理负担");
    }
    if (dailyCapsules > 18) {
      effScore -= 4;
      effFixes.push("每日吞服约 " + dailyCapsules + " 单位偏高，建议通过高浓缩或粉剂精简吞咽负担");
    } else if (dailyCapsules > 12) {
      effScore -= 2;
      effFixes.push("每日吞服约 " + dailyCapsules + " 单位，可留意优化单粒浓度");
    }

    var denom = Math.max(1, activeNutrientCount || bottleCount);
    var costPerNut = monthlyCost / denom;
    if (monthlyCost > 0) {
      if (costPerNut > 80) {
        effScore -= 3;
        effFixes.push("单项月均花费偏高（约 ¥" + round1(costPerNut) + "/项/月），建议运行一键换购对比平替");
      } else if (costPerNut > 50) {
        effScore -= 1;
      }
    }
    if (duplicateAlerts.length > 0) {
      effScore -= Math.min(4, duplicateAlerts.length * 2);
      effFixes.push("检测到 " + duplicateAlerts.length + " 项跨瓶重复购买成分，存在预算浪费");
    }

    effScore = Math.max(0, Math.min(15, Math.round(effScore)));
    var effSummary = effScore >= 13
      ? "瓶数精简、日服负担合理且单位吸收性价比优秀"
      : effScore >= 9
        ? "整体效率尚可，可通过合瓶或换购进一步降本减瓶"
        : "存在明显冗余瓶数、高吞服负担或重复购买浪费，强烈建议优化";

    var totalScore = Math.max(0, Math.min(100, covScore + bioScore + synScore + safScore + effScore));
    var grade = totalScore >= 90 ? "S" : totalScore >= 80 ? "A" : totalScore >= 68 ? "B" : totalScore >= 55 ? "C" : "D";

    return {
      total: totalScore,
      grade: grade,
      dimensions: [
        { id: "coverage",        label: "成分覆盖达标度",   score: covScore, max: 25, summary: covSummary, fixes: covFixes },
        { id: "bioavailability", label: "化学形态与吸收力", score: bioScore, max: 20, summary: bioSummary, fixes: bioFixes },
        { id: "synergy",         label: "协同与比例平衡",   score: synScore, max: 20, summary: synSummary, fixes: synFixes },
        { id: "safety",          label: "剂量安全与药物护栏", score: safScore, max: 20, summary: safSummary, fixes: safFixes },
        { id: "efficiency",      label: "成本与瓶数精简度", score: effScore, max: 15, summary: effSummary, fixes: effFixes }
      ],
      labAndPreopNotices: labAndPreopNotices
    };
  }

  // =========================================================================
  // Step 6: 结果组装、备选换款推荐与账单核算
  // =========================================================================

  function buildAlternatives(selectedEntry, selectedSpIds, eligible, targetState, options, stepSize) {
    var cand = selectedEntry.cand;
    var activeSet = new Set(targetState.activeTargets.map(function (t) { return t.id; }));

    var primaryId = null;
    var bestShare = -1;
    for (var i = 0; i < cand.coveredActive.length; i++) {
      var nid = cand.coveredActive[i];
      var share = (cand.effU[nid] * selectedEntry.dailyUnits) / targetState.targetMap[nid].netTarget;
      if (share > bestShare) {
        bestShare = share;
        primaryId = nid;
      }
    }
    if (!primaryId) return [];

    var currentContribution = cand.effU[primaryId] * selectedEntry.dailyUnits;
    var curMonthly = cand.unitPrice * selectedEntry.dailyUnits * 30 * options.peopleCount;
    var needed = Math.min(targetState.targetMap[primaryId].netTarget, currentContribution);
    var globalMaxSteps = Math.max(1, Math.round(options.maxDailyUnitsPerSku / stepSize));
    var isCurrentMulti = cand.coveredActive.length >= 2;

    var alts = [];
    for (var j = 0; j < eligible.length; j++) {
      var alt = eligible[j];
      if (alt.spId === cand.spId) continue;
      if (selectedSpIds.has(alt.spId)) continue;
      var altDose = alt.effU[primaryId];
      if (!isPosNum(altDose)) continue;

      var sharedTargets = 0;
      var missingTargets = [];
      for (var c = 0; c < cand.coveredActive.length; c++) {
        var cNutId = cand.coveredActive[c];
        if (isPosNum(alt.effU[cNutId])) {
          sharedTargets++;
        } else {
          missingTargets.push(cNutId);
        }
      }

      var rawSteps = Math.ceil(needed / (altDose * stepSize) - 1e-9);
      var capSteps = Math.max(alt.minSteps, Math.max(alt.maxSteps, globalMaxSteps));
      var sugSteps = Math.max(alt.minSteps, Math.min(capSteps, Math.max(1, rawSteps)));
      var sugDaily = round2(sugSteps * stepSize);
      var perPersonMo = round2(alt.unitPrice * sugDaily * 30);
      var houseMo = round2(perPersonMo * options.peopleCount);
      var openDays = round1(alt.cnt / (sugDaily * options.peopleCount));

      var sortScore = houseMo;
      if (options.objective === "bottles") {
        sortScore = houseMo * 0.6 + alt.firstBuyCost * 0.35;
      } else if (options.objective === "premium") {
        var tr = alt.tiers[primaryId];
        var pm = tr === "preferred" ? 0.55 : tr === "good" ? 0.90 : tr === "caution" ? 2.5 : 1.4;
        sortScore = houseMo * pm;
      }
      if ((alt.flags && alt.flags.niacin_hepatotox_watch) || (alt.flSet && alt.flSet.has("niacin_hepatotox_watch"))) {
        sortScore = sortScore * 10 + 500;
      }

      alts.push({
        spId: alt.spId,
        brand: alt.brand,
        title: alt.title,
        spec: alt.spec,
        activePrice: round2(alt.activePrice),
        bottlePrice: round2(alt.bottlePrice),
        firstBuyCost: round2(alt.firstBuyCost),
        minQty: alt.minQty,
        qtyStep: alt.qtyStep,
        totalUnits: alt.cnt,
        suggestedDailyUnits: sugDaily,
        doseScheduleText: formatDoseSchedule(sugDaily),
        perPersonMonthlyCost: perPersonMo,
        monthlyCost: houseMo,
        monthlyDiff: round2(houseMo - curMonthly),
        openDays: openDays,
        form: alt.forms[primaryId] || "",
        tier: alt.tiers[primaryId] || "standard",
        bioMultiplier: alt.bioMults[primaryId] || 1.0,
        spot: alt.spot,
        bogo: alt.bogo,
        isCombo: alt.coveredActive.length >= 2 && activeSet.size >= 2,
        sharedTargets: sharedTargets,
        missingTargets: missingTargets,
        _score: sortScore
      });
    }

    alts.sort(function (a, b) {
      if (isCurrentMulti && b.sharedTargets !== a.sharedTargets) {
        return b.sharedTargets - a.sharedTargets;
      }
      if (a._score !== b._score) return a._score - b._score;
      return a.monthlyCost - b.monthlyCost;
    });

    return alts.slice(0, 6).map(function (a) {
      delete a._score;
      return a;
    });
  }

  function assembleResult(selectedEntries, poolData, targetState, metaInfo, options, solverStatus, warnings, startTimeMs, nutrientDb, kb) {
    var selectedSpIds = new Set(selectedEntries.map(function (e) { return e.cand.spId; }));
    var items = [];
    var totalMonthly = 0;
    var totalFirstBuy = 0;
    var totalPacks90d = 0;
    var totalCost90d = 0;
    var dailyCapsules = 0;
    var threeMonthItems = [];

    var ordered = selectedEntries.slice().sort(function (a, b) {
      if (b.cand.coveredActive.length !== a.cand.coveredActive.length) {
        return b.cand.coveredActive.length - a.cand.coveredActive.length;
      }
      return b.cand.monthlyPerStep * b.steps - a.cand.monthlyPerStep * a.steps;
    });

    // 全成分累计器（支持全部 67 项直接 + 跨配体 + 生物利用度等效 + 形态分流）
    var siteLabelTotals = {};
    var siteBioTotals = {};
    var siteSources = {};
    var ligandTotalsByNut = {};
    var ligandBreakdown = [];
    var allTotals = Object.assign({}, targetState.selfTotals);
    var preformedVitATotal = targetState.selfMeta ? targetState.selfMeta.preformedVitA : (targetState.selfTotals.vit_a || 0);
    var betaCaroteneTotal = targetState.selfMeta ? targetState.selfMeta.betaCaroteneIU : 0;
    var flushNiacinTotal = targetState.selfMeta ? targetState.selfMeta.flushNiacin : 0;
    var hasIronFlag = Boolean(targetState.selfTotals.iron > 0);
    var hasPiperine = false;
    var hasSerotoninRisk = Boolean(targetState.selfTotals.five_htp > 0 || targetState.selfTotals.st_johns_wort > 0);
    var hasCyp3a4Strong = Boolean(targetState.selfTotals.st_johns_wort > 0);
    var hasBleedingCaution = Boolean(targetState.selfTotals.ginkgo > 0);
    var hasNiacinHepatotoxWatch = false;
    var hepatotoxNiacinMg = 0;

    for (var i = 0; i < ordered.length; i++) {
      var entry = ordered[i];
      var c = entry.cand;
      var dailyUnits = entry.dailyUnits;
      dailyCapsules += dailyUnits;
      var houseDaily = round2(dailyUnits * options.peopleCount);
      var perPersonMo = round2(c.unitPrice * dailyUnits * 30);
      var houseMo = round2(perPersonMo * options.peopleCount);
      var unitActivePrice = round2(c.activePrice);
      var firstBuyQty = c.firstBuyQty || alignPurchaseQty(1, c.minQty, c.qtyStep);
      var firstBuy = round2(c.activePrice * firstBuyQty);
      var openDays = round1(c.cnt / houseDaily);
      var packs90d = alignPurchaseQty((houseDaily * 90) / c.cnt, c.minQty, c.qtyStep);
      var cost90d = round2(packs90d * c.activePrice);

      totalMonthly += houseMo;
      totalFirstBuy += firstBuy;
      totalPacks90d += packs90d;
      totalCost90d += cost90d;

      if (c.flags.pip) hasPiperine = true;
      if ((c.flSet && c.flSet.has("has_iron")) || c.labelU.iron > 0) hasIronFlag = true;
      if ((c.flSet && c.flSet.has("serotonin_risk")) || c.flags.serotonin_risk) hasSerotoninRisk = true;
      if ((c.flSet && c.flSet.has("cyp3a4_strong")) || c.flags.cyp3a4_strong) hasCyp3a4Strong = true;
      if ((c.flSet && c.flSet.has("bleeding_caution")) || c.flags.bleeding_caution) hasBleedingCaution = true;
      if ((c.flSet && c.flSet.has("niacin_hepatotox_watch")) || c.flags.niacin_hepatotox_watch) {
        hasNiacinHepatotoxWatch = true;
        hepatotoxNiacinMg += (c.labelU.b3 || 0) * dailyUnits;
      }
      if (c.preformedVitAPerUnit > 0) preformedVitATotal += c.preformedVitAPerUnit * dailyUnits;
      if (c.betaCarotenePerUnit > 0) betaCaroteneTotal += c.betaCarotenePerUnit * dailyUnits;
      if (c.flushNiacinPerUnit > 0) flushNiacinTotal += c.flushNiacinPerUnit * dailyUnits;

      // 累加该瓶的全部物理标示+跨配体营养素到 allTotals（覆盖目标与非目标全部 67 成分）
      for (var allK in c.labelU) {
        if (!Object.prototype.hasOwnProperty.call(c.labelU, allK)) continue;
        allTotals[allK] = round2((allTotals[allK] || 0) + c.labelU[allK] * dailyUnits);
      }

      var itemNotes = [];
      if (Math.abs(dailyUnits - 0.5) < 1e-6) {
        itemNotes.push("按隔日 1 单位服用折算日均剂量");
      }
      var effMaxOpen = c.skuMaxOpenDays != null ? c.skuMaxOpenDays : (options.storageMode === "custom" ? options.maxOpenDays : (c.storageAdvice ? c.storageAdvice.recommendedDays : 0));
      if (effMaxOpen > 0 && openDays > effMaxOpen + 0.5) {
        itemNotes.push("单瓶预计开盖 " + openDays + " 天，超过设定保鲜上限(" + effMaxOpen + " 天)");
        if (c.isLocked) {
          warnings.push("已锁定款「" + c.title + "」预计开盖 " + openDays + " 天，超过设定保鲜上限");
        }
      }
      if (c.flags.se_in_nac && c.labelU.nac > 0) {
        itemNotes.push("该 NAC 配方附带硒元素，多瓶叠吃时请注意总硒摄入");
      }

      // 始终记录该瓶的每一笔跨配体贡献（无论目标里是否勾选该成分！）
      for (var ligNut in c.ligPerUnit) {
        if (!Object.prototype.hasOwnProperty.call(c.ligPerUnit, ligNut)) continue;
        var ligUnitAmt = c.ligPerUnit[ligNut];
        if (!isPosNum(ligUnitAmt)) continue;
        var ligDailyAmt = round2(ligUnitAmt * dailyUnits);
        var lm = c.ligMetaPerUnit[ligNut] || { sourceNut: "mag", sourceLabel: "配体" };
        var isTargetedLig = Boolean(targetState.targetMap[ligNut]);
        var lInfo = LIGAND_SOURCES[ligNut] || { targetLabel: (metaInfo.metaMap[ligNut] && metaInfo.metaMap[ligNut].name) || ligNut, unit: (metaInfo.metaMap[ligNut] && metaInfo.metaMap[ligNut].unit) || "mg" };
        var ligNote = isTargetedLig
          ? (ligNut === "calcium"
            ? lm.sourceLabel + "每日附带" + lInfo.targetLabel + " " + fmtComma(ligDailyAmt) + " " + lInfo.unit + "，已自动抵扣目标缺口并计入每日钙总额"
            : lm.sourceLabel + "每日附带贡献" + lInfo.targetLabel + " " + fmtComma(ligDailyAmt) + " " + lInfo.unit + "，已自动抵扣目标缺口")
          : (lm.sourceLabel + "每日附带" + lInfo.targetLabel + " " + fmtComma(ligDailyAmt) + " " + lInfo.unit + "，已计入每日" + (ligNut === "calcium" ? "钙" : lInfo.targetLabel) + "总额");

        ligandTotalsByNut[ligNut] = round2((ligandTotalsByNut[ligNut] || 0) + ligDailyAmt);
        ligandBreakdown.push({
          targetNut: ligNut,
          sourceNut: lm.sourceNut,
          spId: c.spId,
          sourceTitle: c.title,
          amountPerDay: ligDailyAmt,
          isTargeted: isTargetedLig,
          note: ligNote
        });
        itemNotes.push(ligNote);
      }

      var coveredList = [];
      for (var k = 0; k < targetState.targets.length; k++) {
        var tg = targetState.targets[k];
        var perUnitLabel = c.labelU[tg.id];
        if (!isPosNum(perUnitLabel)) continue;

        var directUnit = c.directU[tg.id] || 0;
        var ligUnit = c.ligPerUnit[tg.id] || 0;
        var bioMult = c.bioMults[tg.id] || 1.0;
        var dailyLabelAmt = round2(perUnitLabel * dailyUnits);
        var dailyBioAmt = round2((directUnit * bioMult + ligUnit) * dailyUnits);
        var ligAmtDay = round2(ligUnit * dailyUnits);
        var isMagGly = tg.id === "glycine" && ligAmtDay > 0 && (c.ligMetaPerUnit.glycine && c.ligMetaPerUnit.glycine.sourceNut === "mag");

        if (isMagGly) {
          itemNotes.push("其中 " + ligAmtDay + " mg 甘氨酸来自甘氨酸镁");
        }

        siteLabelTotals[tg.id] = (siteLabelTotals[tg.id] || 0) + dailyLabelAmt;
        siteBioTotals[tg.id] = (siteBioTotals[tg.id] || 0) + dailyBioAmt;
        if (!siteSources[tg.id]) siteSources[tg.id] = [];
        siteSources[tg.id].push({
          type: "site",
          spId: c.spId,
          brand: c.brand,
          title: c.title,
          dailyUnits: dailyUnits,
          amount: options.bioMode === "bioequiv" ? dailyBioAmt : dailyLabelAmt,
          labelAmount: dailyLabelAmt,
          effectiveBioAmount: dailyBioAmt,
          bioMultiplier: bioMult,
          form: c.forms[tg.id] || toFormString(c.rawF[tg.id]),
          tier: c.tiers[tg.id] || getFormTier(metaInfo.formTierMap, tg.id, c.rawF[tg.id], c.sku, c.flSet),
          fromMagGlycinate: Boolean(isMagGly),
          magGlycinateAmount: isMagGly ? ligAmtDay : 0,
          fromLigand: ligAmtDay > 0,
          ligandSourceNut: ligAmtDay > 0 && c.ligMetaPerUnit[tg.id] ? c.ligMetaPerUnit[tg.id].sourceNut : null,
          ligandAmount: ligAmtDay
        });

        var bioNote = bioMult > 1.01
          ? ("瓶身标示 " + dailyLabelAmt + " " + tg.unit + " ≈ " + dailyBioAmt + " " + tg.unit + " 普通形态等效吸收（" + bioMult + "×）")
          : bioMult < 0.99
            ? ("瓶身标示 " + dailyLabelAmt + " " + tg.unit + " 折算等效吸收仅约 " + dailyBioAmt + " " + tg.unit + "（低吸收折减 " + bioMult + "×；安全上限仍按物理标示量核算）")
            : "";
        if (bioNote) itemNotes.push(bioNote);

        coveredList.push({
          id: tg.id,
          name: tg.name,
          unit: tg.unit,
          perUnit: perUnitLabel,
          dailyAmount: dailyLabelAmt,
          labelAmount: dailyLabelAmt,
          effectiveBioAmount: dailyBioAmt,
          bioMultiplier: bioMult,
          bioNote: bioNote,
          form: c.forms[tg.id] || toFormString(c.rawF[tg.id]),
          tier: c.tiers[tg.id] || getFormTier(metaInfo.formTierMap, tg.id, c.rawF[tg.id], c.sku, c.flSet),
          fromMagGlycinate: Boolean(isMagGly),
          fromLigand: ligAmtDay > 0,
          ligandAmount: ligAmtDay
        });
      }

      var alts = options._skipAlternatives
        ? []
        : buildAlternatives(entry, selectedSpIds, poolData.eligible, targetState, options, poolData.stepSize);

      items.push({
        spId: c.spId,
        brand: c.brand,
        title: c.title,
        spec: c.spec,
        spot: c.spot,
        bogo: c.bogo,
        minQty: c.minQty,
        qtyStep: c.qtyStep,
        firstBuyQty: firstBuyQty,
        locked: c.isLocked,
        bottlePrice: round2(c.bottlePrice),
        activePrice: unitActivePrice,
        totalUnits: c.cnt,
        servingUnits: c.sn,
        servingsPerBottle: c.dy,
        dailyUnits: dailyUnits,
        doseScheduleText: formatDoseSchedule(dailyUnits),
        householdDailyUnits: houseDaily,
        unitPrice: round4(c.unitPrice),
        perPersonMonthlyCost: perPersonMo,
        monthlyCost: houseMo,
        firstBuyCost: firstBuy,
        openDays: openDays,
        storageAdvice: c.storageAdvice || computeStorageAdvice(extractSkuBase(c.sku), c.title, c.spec, options.storageMode, options.maxOpenDays, kb),
        packs90d: packs90d,
        cost90d: cost90d,
        coveredNutrients: coveredList,
        flags: Object.assign({}, c.flags),
        fl: c.fl.slice(),
        isCombo: c.coveredActive.length >= 2 || c.isBCombo || c.isDKCombo,
        notes: itemNotes,
        alternatives: alts
      });

      threeMonthItems.push({
        spId: c.spId,
        brand: c.brand,
        title: c.title,
        bogo: c.bogo,
        minQty: c.minQty,
        qtyStep: c.qtyStep,
        packs: packs90d,
        unitBottlePrice: unitActivePrice,
        subtotal: cost90d,
        coverDays: round1((packs90d * c.cnt) / houseDaily)
      });
    }

    // 汇总每个目标营养素的达成情况
    var nutrientSummary = [];
    var nutrientSummaryMap = {};
    for (var s = 0; s < targetState.targets.length; s++) {
      var tObj = targetState.targets[s];
      var selfAmt = round2(tObj.selfAmount);
      var siteLabelAmt = round2(siteLabelTotals[tObj.id] || 0);
      var siteBioAmt = round2(siteBioTotals[tObj.id] || 0);
      var totLabelAmt = round2(selfAmt + siteLabelAmt);
      var totBioAmt = round2(selfAmt + siteBioAmt);
      var effectiveMeasured = options.bioMode === "bioequiv" ? totBioAmt : totLabelAmt;
      var ratio = effectiveMeasured / tObj.target;
      var pct = round1(ratio * 100);

      var ulInfo = SAFETY_UL[tObj.id] || null;
      var ulLimit = ulInfo ? ulInfo.ul : null;
      var cnUlLimit = ulInfo && isPosNum(ulInfo.cnUl) ? ulInfo.cnUl : null;
      // 维 A 仅预成型视黄醇触发 10,000 IU UL；纯 β-胡萝卜素豁免
      var ulCheckVal = tObj.id === "vit_a" ? round2(preformedVitATotal) : totLabelAmt;
      var isOverUl = Boolean(ulLimit && ulCheckVal > ulLimit + 1e-6);
      var isOverCnUl = Boolean(cnUlLimit && ulCheckVal > cnUlLimit + 1e-6);
      var isHigh = isOverUl;
      var isLow = !tObj.coveredBySelf && ratio < 0.88 - 1e-6;
      var isNear = !tObj.coveredBySelf && !isLow && ratio < 0.97 - 1e-6;

      var status = "met";
      if (effectiveMeasured <= 1e-6) status = "unmet";
      else if (isOverUl) status = "over_ul";
      else if (tObj.coveredBySelf) status = "covered_by_self";
      else if (isLow) status = "low";
      else if (isNear) status = "near";
      else status = "met";

      var ligAmtForNut = round2(ligandTotalsByNut[tObj.id] || 0);
      var glyFromMag = tObj.id === "glycine" ? ligAmtForNut : 0;
      var tauFromMag = tObj.id === "taurine" ? ligAmtForNut : 0;
      var caFromAkg = tObj.id === "calcium" ? ligAmtForNut : 0;

      var noteParts = [];
      if (tObj.coveredBySelf) {
        noteParts.push("已由自备满足，无需重复购买");
      }
      if (glyFromMag > 0) {
        noteParts.push("其中 " + glyFromMag + " mg 来自甘氨酸镁");
      }
      if (tauFromMag > 0) {
        noteParts.push("其中 " + tauFromMag + " mg 来自牛磺酸镁");
      }
      if (caFromAkg > 0) {
        noteParts.push("其中 " + caFromAkg + " mg 来自Ca-AKG");
      }
      if (totBioAmt > totLabelAmt + 1e-6) {
        noteParts.push("瓶身标示 " + totLabelAmt + " " + tObj.unit + " ≈ " + totBioAmt + " " + tObj.unit + " 等效吸收");
      } else if (totBioAmt < totLabelAmt - 1e-6) {
        noteParts.push("瓶身标示 " + totLabelAmt + " " + tObj.unit + " 折算等效吸收仅约 " + totBioAmt + " " + tObj.unit + "（安全上限仍按物理标示量核算）");
      }
      if (tObj.id === "vit_a" && betaCaroteneTotal > 0 && preformedVitATotal <= 1e-6) {
        noteParts.push("纯β-胡萝卜素不计入视黄醇 10,000 IU 肝毒上限");
      }
      if (isLow) {
        noteParts.push("当前达成率 " + pct + "%，低于目标 88% 下限");
      } else if (isNear && !isOverUl) {
        noteParts.push("接近目标（达成率 " + pct + "%，未达到 97% 完全达标线）");
      }
      if (isOverUl && ulInfo) {
        var ulSuffix = cnUlLimit ? "，中国DRIs参考UL " + cnUlLimit + " " + ulInfo.unit : "";
        if (tObj.id === "vit_a") {
          noteParts.push("预成型维生素A(视黄醇)超出安全上限（10,000 IU / 3,000 mcg RAE）");
          warnings.push("预成型「" + tObj.name + "」(视黄醇)总摄入 " + ulCheckVal + " IU（约 " + round1(ulCheckVal * 0.3) + " mcg RAE）已超出安全上限 10,000 IU (3,000 mcg RAE)，请核对剂量或咨询专业人士");
        } else {
          noteParts.push("总摄入超出安全上限（UL " + ulLimit + " " + ulInfo.unit + ulSuffix + "）");
          warnings.push("「" + tObj.name + "」总摄入 " + totLabelAmt + " " + tObj.unit + " 已超出安全上限 " + ulLimit + " " + ulInfo.unit + (cnUlLimit ? "（中国DRIs参考UL " + cnUlLimit + " " + ulInfo.unit + "）" : "") + "，请核对剂量或咨询专业人士");
        }
      } else if (isOverCnUl && ulInfo) {
        noteParts.push("高于中国DRIs参考上限（" + cnUlLimit + " " + ulInfo.unit + "），低于常规UL（" + ulLimit + " " + ulInfo.unit + "）");
        warnings.push("「" + tObj.name + "」总摄入 " + totLabelAmt + " " + tObj.unit + " 高于中国DRIs参考上限 " + cnUlLimit + " " + ulInfo.unit + "（常规UL为 " + ulLimit + " " + ulInfo.unit + "）");
      }

      var sources = (tObj.selfSources || []).concat(siteSources[tObj.id] || []);
      var effMult = totLabelAmt > 0 ? round2(totBioAmt / totLabelAmt) : 1.0;
      var sumEntry = {
        id: tObj.id,
        name: tObj.name,
        unit: tObj.unit,
        target: round2(tObj.target),
        selfAmount: selfAmt,
        netTarget: round2(tObj.netTarget),
        siteAmount: options.bioMode === "bioequiv" ? siteBioAmt : siteLabelAmt,
        siteLabelAmount: siteLabelAmt,
        siteBioAmount: siteBioAmt,
        totalAmount: effectiveMeasured,
        labelAmount: totLabelAmt,
        effectiveBioAmount: totBioAmt,
        bioMode: options.bioMode,
        bioMultiplier: effMult,
        coveragePct: pct,
        status: status,
        coveredBySelf: tObj.coveredBySelf,
        isLow: isLow,
        isNear: isNear,
        isHigh: isHigh,
        overUl: isOverUl,
        overCnUl: isOverCnUl,
        ulLimit: ulLimit,
        cnUlLimit: cnUlLimit,
        ligandAmount: ligAmtForNut,
        glycineFromMag: glyFromMag,
        taurineFromMag: tauFromMag,
        calciumFromAkg: caFromAkg,
        preformedVitA: tObj.id === "vit_a" ? round2(preformedVitATotal) : undefined,
        betaCaroteneIU: tObj.id === "vit_a" ? round2(betaCaroteneTotal) : undefined,
        note: noteParts.join("；"),
        sources: sources
      };
      nutrientSummary.push(sumEntry);
      nutrientSummaryMap[tObj.id] = sumEntry;
    }

    // 汇总所有非目标附带成分（incl. Ca-AKG 隐性钙、甘氨酸镁甘氨酸、牛磺酸镁牛磺酸、附带镁/硒等）
    var incidentalTotals = {};
    for (var itKey in allTotals) {
      if (!Object.prototype.hasOwnProperty.call(allTotals, itKey)) continue;
      if (!nutrientSummaryMap[itKey] && isPosNum(allTotals[itKey])) {
        incidentalTotals[itKey] = round2(allTotals[itKey]);
      }
    }

    // 非目标附带成分超 UL / cnUl 告警（含 mag 350mg、calcium 2000mg、iron 45mg、se 400mcg、preformed vit_a 10000IU 等）
    for (var incId in SAFETY_UL) {
      if (!Object.prototype.hasOwnProperty.call(SAFETY_UL, incId)) continue;
      if (!SAFETY_UL[incId].incidentalGuard || nutrientSummaryMap[incId]) continue;
      var incTot = incId === "vit_a" ? round2(preformedVitATotal) : round2(allTotals[incId] || 0);
      if (incTot <= 1e-6) continue;
      var incDef = SAFETY_UL[incId];
      var metaInc = metaInfo.metaMap[incId] || { name: incId, unit: incDef.unit };
      if (incTot > incDef.ul + 1e-6) {
        warnings.push("配方附带摄入「" + metaInc.name + "」达 " + round1(incTot) + " " + metaInc.unit + "，已超出安全上限 " + incDef.ul + " " + incDef.unit + (incDef.cnUl ? "（中国DRIs参考UL " + incDef.cnUl + " " + incDef.unit + "）" : ""));
      } else if (isPosNum(incDef.cnUl) && incTot > incDef.cnUl + 1e-6) {
        warnings.push("配方附带摄入「" + metaInc.name + "」达 " + round1(incTot) + " " + metaInc.unit + "，高于中国DRIs参考上限 " + incDef.cnUl + " " + incDef.unit);
      }
    }

    // 运行临床比例雷达与形态分流安全评估
    var radar = runClinicalRadar({
      allTotals: allTotals,
      preformedVitA: preformedVitATotal,
      betaCaroteneIU: betaCaroteneTotal,
      flushNiacin: flushNiacinTotal,
      hepatotoxNiacinMg: hepatotoxNiacinMg,
      hasNiacinHepatotoxWatch: hasNiacinHepatotoxWatch,
      hasIronFlag: hasIronFlag,
      hasPiperine: hasPiperine,
      hasSerotoninRisk: hasSerotoninRisk,
      hasCyp3a4Strong: hasCyp3a4Strong,
      hasBleedingCaution: hasBleedingCaution,
      options: options,
      targetMap: targetState.targetMap,
      metaMap: metaInfo.metaMap
    });
    for (var ew = 0; ew < radar.extraWarnings.length; ew++) {
      if (warnings.indexOf(radar.extraWarnings[ew]) === -1) {
        warnings.push(radar.extraWarnings[ew]);
      }
    }

    var profileAlerts = evaluateProfileAlerts({
      userProfiles: options.userProfiles,
      items: items,
      skusObj: (nutrientDb && nutrientDb.skus) || {},
      allTotals: allTotals,
      preformedVitA: preformedVitATotal,
      betaCaroteneIU: betaCaroteneTotal,
      targetMap: targetState.targetMap,
      isAudit: false
    }, kb);
    for (var paW = 0; paW < profileAlerts.length; paW++) {
      if (profileAlerts[paW].severity === "high" && warnings.indexOf(profileAlerts[paW].message) === -1) {
        warnings.push(profileAlerts[paW].message);
      }
    }

    var drugAlerts = evaluateDrugAlerts(
      options.userDrugs,
      allTotals,
      { pip: hasPiperine, serotonin_risk: hasSerotoninRisk, cyp3a4_strong: hasCyp3a4Strong, bleeding_caution: hasBleedingCaution },
      kb
    );

    totalMonthly = round2(totalMonthly);
    totalFirstBuy = round2(totalFirstBuy);
    totalCost90d = round2(totalCost90d);
    dailyCapsules = round2(dailyCapsules);

    var resultObj = {
      solverStatus: solverStatus,
      solveMs: round2(nowMs() - startTimeMs),
      peopleCount: options.peopleCount,
      objective: options.objective,
      bioMode: options.bioMode,
      storageMode: options.storageMode,
      userProfiles: options.userProfiles.slice(),
      bStrategy: options.bStrategy,
      dkStrategy: options.dkStrategy,
      totalMonthly: totalMonthly,
      perPersonMonthly: round2(totalMonthly / options.peopleCount),
      totalFirstBuy: totalFirstBuy,
      bottleCount: items.length,
      dailyCapsules: dailyCapsules,
      threeMonthPacks: {
        days: 90,
        totalBottles: totalPacks90d,
        totalCost: totalCost90d,
        items: threeMonthItems
      },
      items: items,
      nutrientSummary: nutrientSummary,
      nutrientSummaryMap: nutrientSummaryMap,
      coverage: nutrientSummaryMap,
      allTotals: allTotals,
      incidentalTotals: incidentalTotals,
      ligandBreakdown: ligandBreakdown,
      ratios: radar.ratios,
      caMgRatio: radar.caMgRatio,
      ratioAlerts: radar.ratioAlerts,
      profileAlerts: profileAlerts,
      ulBreaches: radar.ulBreaches,
      drugAlerts: drugAlerts,
      labAndPreopNotices: radar.labAndPreopNotices,
      stackScore: null,
      bComparison: null,
      dkComparison: null,
      warnings: warnings,
      candidateStats: {
        totalSkus: poolData.totalSkus,
        eligibleSkus: poolData.eligible.length,
        poolSkus: poolData.pool.length,
        milpVars: 0,
        milpConstraints: 0
      }
    };

    if (!options._skipScore) {
      resultObj.stackScore = scoreStack(resultObj, nutrientDb, kb, options);
    }

    return resultObj;
  }

  // =========================================================================
  // 对照求解辅助：B 族合吃 vs 拆吃，D3+K2 复配 vs 拆买
  // =========================================================================

  function runCoreSolve(nutrientDb, priceLookup, targetState, metaInfo, options, startTimeMs, kb, reusePoolData) {
    var warnings = [];
    var poolData = null;
    if (reusePoolData && Array.isArray(reusePoolData.eligible)) {
      var subActiveSet = new Set(targetState.activeTargets.map(function (t) { return t.id; }));
      var hasDK = subActiveSet.has("d3") && subActiveSet.has("k2");
      var filtered = [];
      for (var ri = 0; ri < reusePoolData.eligible.length; ri++) {
        var c = reusePoolData.eligible[ri];
        var subCov = [];
        var bTCnt = 0;
        for (var ci = 0; ci < c.coveredActive.length; ci++) {
          var nid = c.coveredActive[ci];
          if (subActiveSet.has(nid)) {
            subCov.push(nid);
            if (B_NUTRIENTS.has(nid)) bTCnt++;
          }
        }
        if (subCov.length === 0 && !c.isLocked) continue;
        if (!c.isLocked) {
          if (options.bStrategy === "split" && bTCnt > 0 && c.isBCombo) continue;
          if (options.dkStrategy === "split" && hasDK && c.isDKCombo) continue;
        }
        if (subCov.length === c.coveredActive.length && bTCnt === c.bTargetCount) {
          filtered.push(c);
        } else {
          filtered.push(Object.assign({}, c, { coveredActive: subCov, bTargetCount: bTCnt }));
        }
      }
      poolData = buildPoolFromEligible(filtered, reusePoolData.totalSkus, targetState, options, reusePoolData.ulCaps, reusePoolData.stepSize);
    } else {
      poolData = buildCandidatePool(nutrientDb, priceLookup, targetState, metaInfo, options, warnings, kb);
    }
    if (poolData.pool.length === 0) {
      var emptyOut = assembleResult([], poolData, targetState, metaInfo, options, "no_candidates", warnings, startTimeMs, nutrientDb, kb);
      emptyOut._poolData = poolData;
      return emptyOut;
    }
    var solved = buildAndSolveMilp(poolData, targetState, options);
    var res = assembleResult(solved.selected, poolData, targetState, metaInfo, options, solved.status, warnings, startTimeMs, nutrientDb, kb);
    res.candidateStats.milpVars = solved.milpVars;
    res.candidateStats.milpConstraints = solved.milpConstraints;
    res._poolData = poolData;
    return res;
  }

  function isFeasibleForIds(res, ids) {
    if (!res || res.bottleCount === 0) return false;
    for (var i = 0; i < ids.length; i++) {
      var s = res.nutrientSummaryMap[ids[i]];
      if (!s || s.isLow || s.status === "unmet") return false;
    }
    return true;
  }

  // 仅切出局部对比所需的子 targetState（并把主解中未耦合的其余瓶子账单固定累加，避免为 B/DK 对照重复求解全部 10+ 成分）
  function sliceSubTargetState(targetState, mainResult, focusIdSet) {
    // 找出 mainResult 中覆盖 focusIdSet 的瓶子，以及它们顺带耦合的其他目标
    var coupledSet = new Set(focusIdSet);
    var uncoupledItems = [];
    for (var i = 0; i < mainResult.items.length; i++) {
      var it = mainResult.items[i];
      var touchesFocus = it.coveredNutrients.some(function (cn) { return focusIdSet.has(cn.id); });
      if (touchesFocus) {
        for (var j = 0; j < it.coveredNutrients.length; j++) {
          coupledSet.add(it.coveredNutrients[j].id);
        }
      } else {
        uncoupledItems.push(it);
      }
    }
    var subTargets = targetState.targets.filter(function (t) { return coupledSet.has(t.id); });
    var subMap = {};
    for (var k = 0; k < subTargets.length; k++) subMap[subTargets[k].id] = subTargets[k];
    var subState = {
      targets: subTargets,
      targetMap: subMap,
      activeTargets: subTargets.filter(function (x) { return x.netTarget > 0; }),
      selfTotals: targetState.selfTotals,
      selfBreakdown: targetState.selfBreakdown,
      selfMeta: targetState.selfMeta
    };
    var fixedMonthly = 0;
    var fixedFirstBuy = 0;
    var fixedBottles = uncoupledItems.length;
    for (var u = 0; u < uncoupledItems.length; u++) {
      fixedMonthly += uncoupledItems[u].monthlyCost;
      fixedFirstBuy += uncoupledItems[u].firstBuyCost;
    }
    return {
      subState: subState,
      fixedMonthly: round2(fixedMonthly),
      fixedFirstBuy: round2(fixedFirstBuy),
      fixedBottles: fixedBottles
    };
  }

  function computeBComparison(nutrientDb, priceLookup, targetState, metaInfo, options, mainResult, kb) {
    var targetedBIds = targetState.activeTargets
      .filter(function (t) { return B_NUTRIENTS.has(t.id); })
      .map(function (t) { return t.id; });
    if (targetedBIds.length < 2) return null;

    var cmpBaseOpts = Object.assign({}, options, {
      maxCandidates: Math.min(36, options.maxCandidates),
      milpTimeoutMs: Math.min(80, options.milpTimeoutMs),
      _skipAlternatives: true,
      _skipComparisons: true,
      _skipScore: true
    });

    var bItemsInMain = mainResult.items.filter(function (it) {
      return it.coveredNutrients.some(function (cn) { return B_NUTRIENTS.has(cn.id); });
    });
    var mainUsesBCombo = bItemsInMain.some(function (it) {
      var bCov = it.coveredNutrients.filter(function (cn) { return B_NUTRIENTS.has(cn.id); }).length;
      return bCov >= 2 || Boolean(it.flags && it.flags.b_complex);
    });
    var mainHasSingleB = bItemsInMain.some(function (it) {
      var bCov = it.coveredNutrients.filter(function (cn) { return B_NUTRIENTS.has(cn.id); }).length;
      return bCov === 1 && !(it.flags && it.flags.b_complex);
    });
    var mainIsPureCombo = mainUsesBCombo && !mainHasSingleB;
    var mainIsPureSplit = bItemsInMain.length > 0 && !mainUsesBCombo;

    var sliced = sliceSubTargetState(targetState, mainResult, new Set(targetedBIds));
    var reusePool = mainResult._poolData || null;
    var comboRes = mainIsPureCombo
      ? mainResult
      : runCoreSolve(nutrientDb, priceLookup, sliced.subState, metaInfo, Object.assign({}, cmpBaseOpts, { bStrategy: "combo" }), nowMs(), kb, reusePool);
    var splitRes = mainIsPureSplit
      ? mainResult
      : runCoreSolve(nutrientDb, priceLookup, sliced.subState, metaInfo, Object.assign({}, cmpBaseOpts, { bStrategy: "split" }), nowMs(), kb, reusePool);

    var comboAddMo = mainIsPureCombo ? 0 : sliced.fixedMonthly;
    var comboAddFb = mainIsPureCombo ? 0 : sliced.fixedFirstBuy;
    var comboAddBt = mainIsPureCombo ? 0 : sliced.fixedBottles;
    var splitAddMo = mainIsPureSplit ? 0 : sliced.fixedMonthly;
    var splitAddFb = mainIsPureSplit ? 0 : sliced.fixedFirstBuy;
    var splitAddBt = mainIsPureSplit ? 0 : sliced.fixedBottles;

    var comboMonthly = round2(comboRes.totalMonthly + comboAddMo);
    var splitMonthly = round2(splitRes.totalMonthly + splitAddMo);
    var comboFirstBuy = round2(comboRes.totalFirstBuy + comboAddFb);
    var splitFirstBuy = round2(splitRes.totalFirstBuy + splitAddFb);
    var comboBottles = comboRes.bottleCount + comboAddBt;
    var splitBottles = splitRes.bottleCount + splitAddBt;

    var comboUsedBComplex = comboRes.items.some(function (it) {
      var bCov = it.coveredNutrients.filter(function (cn) { return B_NUTRIENTS.has(cn.id); }).length;
      return bCov >= 2 || Boolean(it.flags && it.flags.b_complex);
    });
    var comboFeasible = isFeasibleForIds(comboRes, targetedBIds) && comboUsedBComplex;
    var splitFeasible = isFeasibleForIds(splitRes, targetedBIds);
    var diff = round2(splitMonthly - comboMonthly);

    var winner = "combo";
    if (comboFeasible && !splitFeasible) winner = "combo";
    else if (!comboFeasible && splitFeasible) winner = "split";
    else if (comboMonthly < splitMonthly - 0.01) winner = "combo";
    else if (splitMonthly < comboMonthly - 0.01) winner = "split";
    else winner = comboBottles <= splitBottles ? "combo" : "split";

    var summary = "";
    if (comboFeasible && splitFeasible) {
      if (diff > 0.01) {
        summary = "复合B族合吃月均省 ¥" + diff + "（" + comboBottles + "瓶 vs 拆吃" + splitBottles + "瓶）";
      } else if (diff < -0.01) {
        summary = "单方B族分时拆吃月均省 ¥" + Math.abs(diff) + "（" + splitBottles + "瓶 vs 合吃" + comboBottles + "瓶）";
      } else {
        summary = "复合B族合吃与单方拆吃月均基本持平（" + comboBottles + "瓶 vs " + splitBottles + "瓶）";
      }
    } else if (comboFeasible) {
      summary = "当前仅复合B族方案可完整覆盖全部目标B族";
    } else if (splitFeasible) {
      summary = "当前仅单方分时拆吃方案可完整覆盖全部目标B族";
    } else {
      summary = "合吃与拆吃均存在部分B族缺口，请检查形态或开盖天数限制";
    }

    return {
      targetedBIds: targetedBIds,
      comboMonthly: comboMonthly,
      splitMonthly: splitMonthly,
      comboPerPersonMonthly: round2(comboMonthly / options.peopleCount),
      splitPerPersonMonthly: round2(splitMonthly / options.peopleCount),
      comboFirstBuy: comboFirstBuy,
      splitFirstBuy: splitFirstBuy,
      comboBottles: comboBottles,
      splitBottles: splitBottles,
      monthlyDiff: diff,
      winner: winner,
      comboFeasible: comboFeasible,
      splitFeasible: splitFeasible,
      summary: summary
    };
  }

  function computeDKComparison(nutrientDb, priceLookup, targetState, metaInfo, options, mainResult, kb) {
    var d3T = targetState.targetMap.d3;
    var k2T = targetState.targetMap.k2;
    if (!d3T || !k2T || d3T.netTarget <= 0 || k2T.netTarget <= 0) return null;

    var cmpBaseOpts = Object.assign({}, options, {
      maxCandidates: Math.min(36, options.maxCandidates),
      milpTimeoutMs: Math.min(80, options.milpTimeoutMs),
      _skipAlternatives: true,
      _skipComparisons: true,
      _skipScore: true
    });

    var mainUsesDKCombo = mainResult.items.some(function (it) {
      var hasD = it.coveredNutrients.some(function (cn) { return cn.id === "d3"; });
      var hasK = it.coveredNutrients.some(function (cn) { return cn.id === "k2"; });
      return hasD && hasK;
    });

    var sliced = sliceSubTargetState(targetState, mainResult, new Set(["d3", "k2"]));
    var reusePool = mainResult._poolData || null;
    var comboRes = mainUsesDKCombo
      ? mainResult
      : runCoreSolve(nutrientDb, priceLookup, sliced.subState, metaInfo, Object.assign({}, cmpBaseOpts, { dkStrategy: "combo" }), nowMs(), kb, reusePool);
    var splitRes = !mainUsesDKCombo
      ? mainResult
      : runCoreSolve(nutrientDb, priceLookup, sliced.subState, metaInfo, Object.assign({}, cmpBaseOpts, { dkStrategy: "split" }), nowMs(), kb, reusePool);

    var comboAddMo = mainUsesDKCombo ? 0 : sliced.fixedMonthly;
    var comboAddFb = mainUsesDKCombo ? 0 : sliced.fixedFirstBuy;
    var comboAddBt = mainUsesDKCombo ? 0 : sliced.fixedBottles;
    var splitAddMo = !mainUsesDKCombo ? 0 : sliced.fixedMonthly;
    var splitAddFb = !mainUsesDKCombo ? 0 : sliced.fixedFirstBuy;
    var splitAddBt = !mainUsesDKCombo ? 0 : sliced.fixedBottles;

    var comboMonthly = round2(comboRes.totalMonthly + comboAddMo);
    var splitMonthly = round2(splitRes.totalMonthly + splitAddMo);
    var comboFirstBuy = round2(comboRes.totalFirstBuy + comboAddFb);
    var splitFirstBuy = round2(splitRes.totalFirstBuy + splitAddFb);
    var comboBottles = comboRes.bottleCount + comboAddBt;
    var splitBottles = splitRes.bottleCount + splitAddBt;

    var dkIds = ["d3", "k2"];
    var comboUsedDK = comboRes.items.some(function (it) {
      var hasD = it.coveredNutrients.some(function (cn) { return cn.id === "d3"; });
      var hasK = it.coveredNutrients.some(function (cn) { return cn.id === "k2"; });
      return hasD && hasK;
    });
    var comboFeasible = isFeasibleForIds(comboRes, dkIds) && comboUsedDK;
    var splitFeasible = isFeasibleForIds(splitRes, dkIds);
    var diff = round2(splitMonthly - comboMonthly);

    var winner = "combo";
    if (comboFeasible && !splitFeasible) winner = "combo";
    else if (!comboFeasible && splitFeasible) winner = "split";
    else if (comboMonthly < splitMonthly - 0.01) winner = "combo";
    else if (splitMonthly < comboMonthly - 0.01) winner = "split";
    else winner = comboBottles <= splitBottles ? "combo" : "split";

    var summary = "";
    if (comboFeasible && splitFeasible) {
      if (diff > 0.01) {
        summary = "D3+K2 复配比单买月均省 ¥" + diff + "，少买 " + Math.max(0, splitBottles - comboBottles) + " 瓶";
      } else if (diff < -0.01) {
        summary = "D3 与 K2 拆买比复配月均省 ¥" + Math.abs(diff);
      } else {
        summary = "D3+K2 复配与拆买月均持平，复配可少 1 瓶";
      }
    } else if (comboFeasible) {
      summary = "当前仅 D3+K2 复配满足全部约束";
    } else if (splitFeasible) {
      summary = "当前仅 D3 与 K2 拆买满足全部约束";
    } else {
      summary = "复配与拆买均未完整满足 D3/K2 约束";
    }

    return {
      comboMonthly: comboMonthly,
      splitMonthly: splitMonthly,
      comboPerPersonMonthly: round2(comboMonthly / options.peopleCount),
      splitPerPersonMonthly: round2(splitMonthly / options.peopleCount),
      comboFirstBuy: comboFirstBuy,
      splitFirstBuy: splitFirstBuy,
      comboBottles: comboBottles,
      splitBottles: splitBottles,
      monthlyDiff: diff,
      winner: winner,
      comboFeasible: comboFeasible,
      splitFeasible: splitFeasible,
      summary: summary
    };
  }

  // =========================================================================
  // Step 7: 导入在吃补剂体检引擎（auditExistingStack）与一键换购省钱（optimizeAuditStack）
  // =========================================================================

  function resolvePriceForAudit(spId, itemEntry, sku, priceLookup) {
    var pInfo = typeof priceLookup === "function" ? priceLookup(spId) : null;
    if (pInfo && pInfo.available !== false) {
      var ap = isPosNum(pInfo.activePrice) ? pInfo.activePrice : (isPosNum(pInfo.bottlePrice) ? pInfo.bottlePrice : 0);
      return {
        activePrice: ap,
        bottlePrice: isPosNum(pInfo.bottlePrice) ? pInfo.bottlePrice : ap,
        brand: String(pInfo.brand || (itemEntry && itemEntry.brand) || (sku && sku.b) || ""),
        title: String(pInfo.title || (itemEntry && itemEntry.title) || (sku && sku.t) || spId),
        spec: String(pInfo.spec || (itemEntry && itemEntry.spec) || (sku && sku.sp) || "")
      };
    }
    var itemP = isPosNum(Number(itemEntry && itemEntry.activePrice))
      ? Number(itemEntry.activePrice)
      : isPosNum(Number(itemEntry && itemEntry.bottlePrice))
        ? Number(itemEntry.bottlePrice)
        : isPosNum(Number(itemEntry && itemEntry.price))
          ? Number(itemEntry.price)
          : isPosNum(Number(sku && sku.p))
            ? Number(sku.p)
            : 0;
    return {
      activePrice: itemP,
      bottlePrice: itemP,
      brand: String((itemEntry && itemEntry.brand) || (sku && sku.b) || ""),
      title: String((itemEntry && itemEntry.title) || (sku && sku.t) || spId),
      spec: String((itemEntry && itemEntry.spec) || (sku && sku.sp) || "")
    };
  }

  function auditExistingStack(currentItems, selfItems, userDrugs, matrix, kb, options) {
    var opts = normalizeOptions(options);
    var resolvedKb = resolveGlobalKb(kb, opts);
    var metaInfo = buildNutrientMeta(matrix || {}, resolvedKb);
    var skusObj = (matrix && matrix.skus) || {};
    var priceLookup = opts.priceLookup || null;

    var itemsIn = Array.isArray(currentItems) ? currentItems : [];
    var selfIn = Array.isArray(selfItems) ? selfItems : [];
    var drugsIn = Array.isArray(userDrugs) ? userDrugs.filter(Boolean).map(String) : opts.userDrugs;

    var totals = {};          // { [nutId]: rich summary }
    var totalsFlat = {};      // { [nutId]: numeric totalAmount }
    var ligandBreakdown = [];
    var formIssues = [];
    var auditedItems = [];
    var warnings = [];

    var monthlyCost = 0;
    var selfMonthlyCost = 0;
    var dailyCapsules = 0;
    var preformedVitATotal = 0;
    var betaCaroteneTotal = 0;
    var flushNiacinTotal = 0;
    var hasIronFlag = false;
    var hasPiperine = false;
    var hasSerotoninRisk = false;
    var hasCyp3a4Strong = false;
    var hasBleedingCaution = false;
    var hasNiacinHepatotoxWatch = false;
    var hepatotoxNiacinMg = 0;

    function ensureNutTotal(nid) {
      if (!totals[nid]) {
        var meta = metaInfo.metaMap[nid] || DEFAULT_NUTRIENT_META[nid] || { name: nid, unit: "", ref: 100 };
        var ulDef = SAFETY_UL[nid] || null;
        totals[nid] = {
          id: nid,
          name: meta.name || nid,
          unit: meta.unit || "",
          directAmount: 0,
          ligandAmount: 0,
          selfAmount: 0,
          totalAmount: 0,
          labelAmount: 0,
          effectiveBioAmount: 0,
          ulLimit: ulDef ? ulDef.ul : null,
          cnUlLimit: ulDef && isPosNum(ulDef.cnUl) ? ulDef.cnUl : null,
          overUl: false,
          overCnUl: false,
          sources: [],
          forms: [],
          tiers: []
        };
      }
      return totals[nid];
    }

    // 1) 汇总自备补剂
    for (var s = 0; s < selfIn.length; s++) {
      var si = selfIn[s];
      if (!si || typeof si !== "object") continue;
      var sName = String(si.name || si.title || ("自备补剂#" + (s + 1)));
      if (isPosNum(Number(si.monthlyCost))) {
        var sHouseMo = Number(si.monthlyCost) * opts.peopleCount;
        selfMonthlyCost += sHouseMo;
        monthlyCost += sHouseMo;
      }
      var sNuts = si.nutrients || si.u || {};
      for (var snid in sNuts) {
        if (!Object.prototype.hasOwnProperty.call(sNuts, snid)) continue;
        var samt = Number(sNuts[snid]);
        if (!isPosNum(samt)) continue;
        var ntS = ensureNutTotal(snid);
        ntS.selfAmount = round2(ntS.selfAmount + samt);
        ntS.totalAmount = round2(ntS.totalAmount + samt);
        ntS.labelAmount = round2(ntS.labelAmount + samt);
        ntS.effectiveBioAmount = round2(ntS.effectiveBioAmount + samt);
        ntS.sources.push({ type: "self", name: sName, amount: round2(samt) });
        if (snid === "vit_a") {
          if (si.betaCaroteneOnly || /β|beta.*胡萝卜素|carotene/i.test(sName)) {
            betaCaroteneTotal += samt;
          } else {
            preformedVitATotal += samt;
          }
        }
        if (snid === "b3" && (si.niacinFlush || (/烟酸/.test(sName) && !/烟酰胺|无潮红/.test(sName)))) {
          flushNiacinTotal += samt;
        }
        if (snid === "iron") hasIronFlag = true;
      }
    }

    // 2) 汇总用户在吃的库内瓶子（直接量 + 跨配体隐性量 + 形态体检）
    for (var i = 0; i < itemsIn.length; i++) {
      var cur = itemsIn[i];
      if (!cur || !cur.spId) continue;
      if (cur.servingsPerDay === 0 || cur.dailyUnits === 0) continue;
      var spId = String(cur.spId);
      var sku = skusObj[spId];
      if (!sku) {
        warnings.push("未在成分库中匹配到编号「" + spId + "」，已跳过该瓶");
        continue;
      }

      var skuBase = extractSkuBase(sku);
      var sn = skuBase.sn;
      var cnt = skuBase.cnt || (skuBase.dy > 0 ? skuBase.dy * sn : 60);
      var dailyUnits = isPosNum(Number(cur.dailyUnits))
        ? Number(cur.dailyUnits)
        : (isPosNum(Number(cur.servingsPerDay)) ? Number(cur.servingsPerDay) * sn : sn);
      var servingsPerDay = round2(dailyUnits / sn);

      var pInfo = resolvePriceForAudit(spId, cur, sku, priceLookup);
      var unitPrice = cnt > 0 ? pInfo.activePrice / cnt : 0;
      var itemMonthly = round2(unitPrice * dailyUnits * 30 * opts.peopleCount);
      monthlyCost += itemMonthly;
      dailyCapsules += dailyUnits;

      var eff = computeEffectiveNutrients(skuBase, "label", metaInfo.formBioMap);
      if (skuBase.flags.pip) hasPiperine = true;
      if ((skuBase.flSet && skuBase.flSet.has("has_iron")) || eff.labelU.iron > 0) hasIronFlag = true;
      if ((skuBase.flSet && skuBase.flSet.has("serotonin_risk")) || skuBase.flags.serotonin_risk) hasSerotoninRisk = true;
      if ((skuBase.flSet && skuBase.flSet.has("cyp3a4_strong")) || skuBase.flags.cyp3a4_strong) hasCyp3a4Strong = true;
      if ((skuBase.flSet && skuBase.flSet.has("bleeding_caution")) || skuBase.flags.bleeding_caution) hasBleedingCaution = true;
      if ((skuBase.flSet && skuBase.flSet.has("niacin_hepatotox_watch")) || skuBase.flags.niacin_hepatotox_watch) {
        hasNiacinHepatotoxWatch = true;
        hepatotoxNiacinMg += (eff.labelU.b3 || 0) * dailyUnits;
      }
      if (eff.preformedVitAPerUnit > 0) preformedVitATotal += eff.preformedVitAPerUnit * dailyUnits;
      if (eff.betaCarotenePerUnit > 0) betaCaroteneTotal += eff.betaCarotenePerUnit * dailyUnits;
      if (eff.flushNiacinPerUnit > 0) flushNiacinTotal += eff.flushNiacinPerUnit * dailyUnits;

      var itemNutrients = [];
      for (var dnid in eff.directU) {
        if (!Object.prototype.hasOwnProperty.call(eff.directU, dnid)) continue;
        var dPerU = eff.directU[dnid];
        if (!isPosNum(dPerU)) continue;
        var dAmt = round2(dPerU * dailyUnits);
        var bMult = eff.bioMults[dnid] || 1.0;
        var bAmt = round2(dAmt * bMult);
        var fStr = toFormString(skuBase.rawF[dnid]);
        var tier = getFormTier(metaInfo.formTierMap, dnid, fStr, sku, skuBase.flSet);

        var nt = ensureNutTotal(dnid);
        nt.directAmount = round2(nt.directAmount + dAmt);
        nt.totalAmount = round2(nt.totalAmount + dAmt);
        nt.labelAmount = round2(nt.labelAmount + dAmt);
        nt.effectiveBioAmount = round2(nt.effectiveBioAmount + bAmt);
        if (fStr && nt.forms.indexOf(fStr) === -1) nt.forms.push(fStr);
        if (nt.tiers.indexOf(tier) === -1) nt.tiers.push(tier);
        nt.sources.push({
          type: "bottle",
          spId: spId,
          brand: pInfo.brand,
          title: pInfo.title,
          servingsPerDay: servingsPerDay,
          dailyUnits: round2(dailyUnits),
          amount: dAmt,
          effectiveBioAmount: bAmt,
          bioMultiplier: bMult,
          form: fStr,
          tier: tier,
          fromLigand: false
        });

        itemNutrients.push({
          id: dnid,
          name: nt.name,
          unit: nt.unit,
          dailyAmount: dAmt,
          labelAmount: dAmt,
          effectiveBioAmount: bAmt,
          bioMultiplier: bMult,
          form: fStr,
          tier: tier
        });

        if (tier === "caution") {
          formIssues.push({
            spId: spId,
            title: pInfo.title,
            nutId: dnid,
            name: nt.name,
            form: fStr || "慎选形态",
            tier: "caution",
            message: "「" + pInfo.title + "」中的" + nt.name + "使用了慎选形态（" + (fStr || "低吸收/易蓄积形态") + "），建议换用活性/螯合形态"
          });
        }
      }

      // 累加跨配体附带量（甘氨酸镁->甘氨酸、牛磺酸镁->牛磺酸、Ca-AKG->元素钙）
      for (var lnid in eff.ligPerUnit) {
        if (!Object.prototype.hasOwnProperty.call(eff.ligPerUnit, lnid)) continue;
        var lPerU = eff.ligPerUnit[lnid];
        if (!isPosNum(lPerU)) continue;
        var lAmt = round2(lPerU * dailyUnits);
        var lm = eff.ligMetaPerUnit[lnid] || { sourceNut: "mag", sourceLabel: "配体" };
        var lInfo = LIGAND_SOURCES[lnid] || { targetLabel: (metaInfo.metaMap[lnid] && metaInfo.metaMap[lnid].name) || lnid, unit: (metaInfo.metaMap[lnid] && metaInfo.metaMap[lnid].unit) || "mg" };
        var lNote = lm.sourceLabel + "每日附带" + lInfo.targetLabel + " " + fmtComma(lAmt) + " " + lInfo.unit + "，已计入每日" + (lnid === "calcium" ? "钙" : lInfo.targetLabel) + "总额";

        var ntL = ensureNutTotal(lnid);
        ntL.ligandAmount = round2(ntL.ligandAmount + lAmt);
        ntL.totalAmount = round2(ntL.totalAmount + lAmt);
        ntL.labelAmount = round2(ntL.labelAmount + lAmt);
        ntL.effectiveBioAmount = round2(ntL.effectiveBioAmount + lAmt);
        ntL.sources.push({
          type: "ligand",
          spId: spId,
          brand: pInfo.brand,
          title: pInfo.title,
          dailyUnits: round2(dailyUnits),
          amount: lAmt,
          effectiveBioAmount: lAmt,
          bioMultiplier: 1.0,
          form: lm.sourceLabel + "附带",
          tier: "preferred",
          fromLigand: true,
          ligandSourceNut: lm.sourceNut
        });

        ligandBreakdown.push({
          targetNut: lnid,
          sourceNut: lm.sourceNut,
          spId: spId,
          sourceTitle: pInfo.title,
          amountPerDay: lAmt,
          isTargeted: ntL.directAmount > 0,
          note: lNote
        });
      }

      var itemStorageAdvice = computeStorageAdvice(skuBase, pInfo.title, pInfo.spec, opts.storageMode, opts.maxOpenDays, resolvedKb);
      auditedItems.push({
        spId: spId,
        brand: pInfo.brand,
        title: pInfo.title,
        spec: pInfo.spec,
        servingsPerDay: servingsPerDay,
        dailyUnits: round2(dailyUnits),
        servingUnits: sn,
        totalUnits: cnt,
        openDays: round1(cnt / Math.max(1e-6, dailyUnits * opts.peopleCount)),
        storageAdvice: itemStorageAdvice,
        activePrice: round2(pInfo.activePrice),
        monthlyCost: itemMonthly,
        flags: Object.assign({}, skuBase.flags),
        fl: skuBase.fl.slice(),
        nutrients: itemNutrients
      });
    }

    // 3) 汇总 totalsFlat、检测重复买同成分浪费、更新 UL 状态
    var duplicateAlerts = [];
    for (var tid in totals) {
      if (!Object.prototype.hasOwnProperty.call(totals, tid)) continue;
      var tRec = totals[tid];
      totalsFlat[tid] = tRec.totalAmount;

      var ulCheck = tid === "vit_a" ? round2(preformedVitATotal) : tRec.totalAmount;
      if (tRec.ulLimit && ulCheck > tRec.ulLimit + 1e-6) tRec.overUl = true;
      if (tRec.cnUlLimit && ulCheck > tRec.cnUlLimit + 1e-6) tRec.overCnUl = true;
      if (tid === "vit_a") {
        tRec.preformedVitA = round2(preformedVitATotal);
        tRec.betaCaroteneIU = round2(betaCaroteneTotal);
      }

      // 重复购买检测：>=2 瓶各自都含同一成分，且至少 2 瓶贡献 >= 25% 日常参考量（或合计超 150% 参考量）
      var bottleSrcs = tRec.sources.filter(function (s) { return s.type === "bottle"; });
      if (bottleSrcs.length >= 2) {
        var refAmt = (metaInfo.metaMap[tid] && metaInfo.metaMap[tid].ref) || 100;
        var sigBottles = bottleSrcs.filter(function (s) { return s.amount >= refAmt * 0.25; });
        if (sigBottles.length >= 2 || (bottleSrcs.length >= 2 && tRec.totalAmount >= refAmt * 1.5)) {
          duplicateAlerts.push({
            nutId: tid,
            name: tRec.name,
            bottleCount: bottleSrcs.length,
            spIds: bottleSrcs.map(function (s) { return s.spId; }),
            totalAmount: tRec.totalAmount,
            unit: tRec.unit,
            message: "「" + tRec.name + "」在 " + bottleSrcs.length + " 瓶补剂中重复出现（合计 " + fmtComma(tRec.totalAmount) + " " + tRec.unit + "），可能存在重复花钱或叠加过量风险"
          });
        }
      }
    }

    // 4) 运行临床雷达（UL 分流 + 比例失衡 + 检验/术前提示）与离线药物交互检测
    var radar = runClinicalRadar({
      allTotals: totalsFlat,
      preformedVitA: preformedVitATotal,
      betaCaroteneIU: betaCaroteneTotal,
      flushNiacin: flushNiacinTotal,
      hepatotoxNiacinMg: hepatotoxNiacinMg,
      hasNiacinHepatotoxWatch: hasNiacinHepatotoxWatch,
      hasIronFlag: hasIronFlag,
      hasPiperine: hasPiperine,
      hasSerotoninRisk: hasSerotoninRisk,
      hasCyp3a4Strong: hasCyp3a4Strong,
      hasBleedingCaution: hasBleedingCaution,
      options: opts,
      targetMap: {},
      metaMap: metaInfo.metaMap
    });

    // 为每条 UL 超标附带涉事瓶子列表
    for (var u = 0; u < radar.ulBreaches.length; u++) {
      var ub = radar.ulBreaches[u];
      var trU = totals[ub.nutId];
      ub.sources = trU ? trU.sources.slice() : [];
      warnings.push(ub.message);
    }
    for (var ew = 0; ew < radar.extraWarnings.length; ew++) {
      if (warnings.indexOf(radar.extraWarnings[ew]) === -1) warnings.push(radar.extraWarnings[ew]);
    }

    var profileAlerts = evaluateProfileAlerts({
      userProfiles: opts.userProfiles,
      items: auditedItems,
      skusObj: skusObj,
      allTotals: totalsFlat,
      preformedVitA: preformedVitATotal,
      betaCaroteneIU: betaCaroteneTotal,
      targetMap: {},
      isAudit: true
    }, resolvedKb);
    for (var paA = 0; paA < profileAlerts.length; paA++) {
      if (profileAlerts[paA].severity === "high" && warnings.indexOf(profileAlerts[paA].message) === -1) {
        warnings.push(profileAlerts[paA].message);
      }
    }

    var drugAlerts = evaluateDrugAlerts(
      drugsIn,
      totalsFlat,
      { pip: hasPiperine, serotonin_risk: hasSerotoninRisk, cyp3a4_strong: hasCyp3a4Strong, bleeding_caution: hasBleedingCaution },
      resolvedKb
    );

    var auditResult = {
      totals: totals,
      totalsFlat: totalsFlat,
      ligandBreakdown: ligandBreakdown,
      ulBreaches: radar.ulBreaches,
      duplicateAlerts: duplicateAlerts,
      formIssues: formIssues,
      ratioAlerts: radar.ratioAlerts,
      profileAlerts: profileAlerts,
      userProfiles: opts.userProfiles.slice(),
      peopleCount: opts.peopleCount,
      storageMode: opts.storageMode,
      ratios: radar.ratios,
      caMgRatio: radar.caMgRatio,
      drugAlerts: drugAlerts,
      labAndPreopNotices: radar.labAndPreopNotices,
      warnings: warnings,
      items: auditedItems,
      bottleCount: auditedItems.length,
      monthlyCost: round2(monthlyCost),
      perPersonMonthly: round2(monthlyCost / opts.peopleCount),
      selfMonthlyCost: round2(selfMonthlyCost),
      bottleMonthlyCost: round2(monthlyCost - selfMonthlyCost),
      dailyCapsules: round2(dailyCapsules),
      stackScore: null,
      _input: {
        selfItems: selfIn,
        userDrugs: drugsIn,
        priceLookup: priceLookup,
        options: opts
      }
    };

    auditResult.stackScore = scoreStack(auditResult, matrix, resolvedKb, Object.assign({}, opts, { userDrugs: drugsIn }));
    return auditResult;
  }

  function optimizeAuditStack(auditResult, matrix, kb, options) {
    var opts = normalizeOptions(options);
    var resolvedKb = resolveGlobalKb(kb, opts);
    var metaInfo = buildNutrientMeta(matrix || {}, resolvedKb);
    var prevInput = (auditResult && auditResult._input) || {};
    var prevOpts = prevInput.options || {};
    var selfItems = Array.isArray(opts.selfItems) ? opts.selfItems : (prevInput.selfItems || []);
    var userDrugs = opts.userDrugs.length > 0 ? opts.userDrugs : (prevInput.userDrugs || []);
    var userProfiles = opts.userProfiles.length > 0
      ? opts.userProfiles
      : (Array.isArray(prevOpts.userProfiles) ? prevOpts.userProfiles.slice() : (Array.isArray(auditResult && auditResult.userProfiles) ? auditResult.userProfiles.slice() : []));
    var optProfileSet = new Set(userProfiles);
    var optPeopleCount = (options && options.peopleCount != null) ? opts.peopleCount : (prevOpts.peopleCount || opts.peopleCount);
    var optStorageMode = (options && (options.storageMode || options.maxOpenDays !== undefined))
      ? opts.storageMode
      : (prevOpts.storageMode || opts.storageMode);
    var optMaxOpenDays = (options && options.maxOpenDays !== undefined)
      ? opts.maxOpenDays
      : (prevOpts.maxOpenDays !== undefined ? prevOpts.maxOpenDays : opts.maxOpenDays);

    // 解析价格查询器（支持外部传入 priceLookup、audit 阶段保留的 priceLookup，或 matrix SKU 内嵌 p 字段）
    var extLookup = opts.priceLookup || prevInput.priceLookup || null;
    var auditPriceFallback = {};
    if (auditResult && Array.isArray(auditResult.items)) {
      for (var ai = 0; ai < auditResult.items.length; ai++) {
        var itA = auditResult.items[ai];
        if (itA && itA.spId && isPosNum(itA.activePrice)) {
          auditPriceFallback[itA.spId] = {
            available: true,
            bottlePrice: itA.activePrice,
            activePrice: itA.activePrice,
            brand: itA.brand || "",
            title: itA.title || itA.spId,
            spec: itA.spec || ""
          };
        }
      }
    }

    var resolvedPriceLookup = function (spId) {
      if (typeof extLookup === "function") {
        var p = extLookup(spId);
        if (p) return p;
      }
      var sku = matrix && matrix.skus && matrix.skus[spId];
      if (sku && isPosNum(Number(sku.p))) {
        return {
          available: true,
          bottlePrice: Number(sku.p),
          activePrice: Number(sku.p),
          brand: String(sku.b || ""),
          title: String(sku.t || spId),
          spec: String(sku.sp || ""),
          spot: Boolean(sku.spot),
          bogo: Boolean(sku.bg)
        };
      }
      return auditPriceFallback[spId] || null;
    };

    var bioMode = (options && options.bioMode) ? opts.bioMode : "bioequiv";
    var totalsObj = (auditResult && auditResult.totals) || {};
    var skusObj = (matrix && matrix.skus) || {};

    // 检查库内哪些营养素确实有可售 SKU
    var availableNuts = new Set();
    for (var sp in skusObj) {
      if (!Object.prototype.hasOwnProperty.call(skusObj, sp)) continue;
      var sObj = skusObj[sp];
      var uMap = sObj && (sObj.u || sObj.n);
      if (uMap) {
        for (var uk in uMap) {
          if (Object.prototype.hasOwnProperty.call(uMap, uk) && isPosNum(Number(uMap[uk]))) availableNuts.add(uk);
        }
      }
      if (sObj && sObj.lig) {
        for (var lk in sObj.lig) {
          if (Object.prototype.hasOwnProperty.call(sObj.lig, lk) && isPosNum(Number(sObj.lig[lk]))) availableNuts.add(lk);
        }
      }
    }

    // 把用户正在吃的核心营养素总量（剔除个人风险档案禁止项与超 UL 过量部分、回落至安全目标上限）转为 MILP 目标
    var candidateTargets = [];
    var cappedNutrients = [];

    for (var nid in totalsObj) {
      if (!Object.prototype.hasOwnProperty.call(totalsObj, nid)) continue;
      var rec = totalsObj[nid];
      if (!rec) continue;
      var rawLabel = Number(rec.totalAmount) || 0;
      var rawBio = Number(rec.effectiveBioAmount) || rawLabel;
      if (rawLabel <= 1e-6) continue;
      if (!availableNuts.has(nid)) continue;

      // 风险档案自动剔除高危成分目标，实现一键换购彻底清除吸烟维A/隐藏铁/高碘/黑升麻等雷区
      if (optProfileSet.has("smoker") && nid === "vit_a") {
        cappedNutrients.push({ nutId: nid, name: rec.name || nid, unit: rec.unit || "IU", fromAmount: round2(rawLabel), toTarget: 0, reason: "吸烟风险档案已自动剔除维生素A/β-胡萝卜素" });
        continue;
      }
      if (optProfileSet.has("avoid_iron") && nid === "iron") {
        cappedNutrients.push({ nutId: nid, name: rec.name || nid, unit: rec.unit || "mg", fromAmount: round2(rawLabel), toTarget: 0, reason: "非缺铁人群档案已自动剔除隐藏铁元素" });
        continue;
      }
      if (optProfileSet.has("thyroid_caution") && (nid === "iodine" || nid === "ashwagandha")) {
        cappedNutrients.push({ nutId: nid, name: rec.name || nid, unit: rec.unit || "", fromAmount: round2(rawLabel), toTarget: 0, reason: "甲状腺留意档案已自动剔除" + (rec.name || nid) });
        continue;
      }
      if (optProfileSet.has("liver_caution") && (nid === "black_cohosh" || nid === "egcg" || nid === "ashwagandha")) {
        cappedNutrients.push({ nutId: nid, name: rec.name || nid, unit: rec.unit || "mg", fromAmount: round2(rawLabel), toTarget: 0, reason: "肝功留意档案已自动剔除高肝负荷草本" });
        continue;
      }
      if (optProfileSet.has("liver_caution") && nid === "vit_a" && (rec.preformedVitA || 0) > 0) {
        cappedNutrients.push({ nutId: nid, name: rec.name || nid, unit: rec.unit || "IU", fromAmount: round2(rawLabel), toTarget: 0, reason: "肝功留意档案已自动剔除预成型维生素A" });
        continue;
      }
      if (optProfileSet.has("regular_alcohol") && (nid === "vit_a" || nid === "egcg")) {
        cappedNutrients.push({ nutId: nid, name: rec.name || nid, unit: rec.unit || "", fromAmount: round2(rawLabel), toTarget: 0, reason: "常饮酒风险档案已自动剔除" + (rec.name || nid) });
        continue;
      }

      // 跳过由非目标跨配体附带而用户从未单独买过的痕量项（仅当纯 ligand 来源且非明确主动补充时略过？
      // 保留所有 direct 或 self 来源成分；仅若纯 ligand 来源且量 < ref*0.25 则略过避免强行配置额外瓶）
      var refVal = (metaInfo.metaMap[nid] && metaInfo.metaMap[nid].ref) || 100;
      if (rec.directAmount <= 0 && rec.selfAmount <= 0 && rec.ligandAmount < refVal * 0.25) {
        continue;
      }

      var baseGoal = bioMode === "bioequiv" ? rawBio : rawLabel;
      var ulDef = SAFETY_UL[nid] || null;
      var safeCap = SAFE_OPTIMIZE_CAPS[nid] || (ulDef ? round2(ulDef.ul * 0.85) : Infinity);
      var finalGoal = baseGoal;

      if (ulDef) {
        var checkVal = nid === "vit_a" ? (rec.preformedVitA != null ? rec.preformedVitA : rawLabel) : rawLabel;
        if (checkVal > ulDef.ul + 1e-6) {
          finalGoal = Math.min(baseGoal, safeCap);
          cappedNutrients.push({
            nutId: nid,
            name: rec.name || nid,
            unit: rec.unit || ulDef.unit,
            fromAmount: round2(rawLabel),
            toTarget: round2(finalGoal),
            reason: "原组合超出安全上限 " + ulDef.ul + " " + ulDef.unit + "，优化时已自动回落至安全目标 " + round2(finalGoal) + " " + ulDef.unit
          });
        } else if (opts.strictCnUl && isPosNum(ulDef.cnUl) && checkVal > ulDef.cnUl + 1e-6) {
          finalGoal = Math.min(baseGoal, ulDef.cnUl);
          cappedNutrients.push({
            nutId: nid,
            name: rec.name || nid,
            unit: rec.unit || ulDef.unit,
            fromAmount: round2(rawLabel),
            toTarget: round2(finalGoal),
            reason: "已按中国DRIs参考上限回落至 " + round2(finalGoal) + " " + ulDef.unit
          });
        }
      }

      if (finalGoal <= 1e-6) continue;

      // 计算重要性权重（优先保留用户高占比主成分，防止超大型多维引入 20+ 痕量成分拖慢 MILP）
      var relWeight = rawLabel / Math.max(1e-6, refVal);
      candidateTargets.push({
        id: nid,
        target: round2(finalGoal),
        _relWeight: relWeight,
        _isDirect: rec.directAmount > 0
      });
    }

    // 若超过 14 项核心营养素，保留相对剂量最有意义的 Top 14 项，确保 MILP < 80ms 极速求解
    var maxOptTargets = isPosNum(Number(opts.maxOptimizeTargets)) ? Math.round(Number(opts.maxOptimizeTargets)) : 14;
    if (candidateTargets.length > maxOptTargets) {
      candidateTargets.sort(function (a, b) {
        if (a._isDirect !== b._isDirect) return a._isDirect ? -1 : 1;
        return b._relWeight - a._relWeight;
      });
      candidateTargets = candidateTargets.slice(0, maxOptTargets);
    }

    var targets = candidateTargets.map(function (t) {
      return { id: t.id, target: t.target };
    });

    var solveOpts = Object.assign({}, opts, {
      bioMode: bioMode,
      peopleCount: optPeopleCount,
      storageMode: optStorageMode,
      maxOpenDays: optMaxOpenDays,
      userProfiles: userProfiles,
      excludeCautionForms: opts.excludeCautionForms !== false,
      excludePiperine: opts.excludePiperine !== false,
      excludeGummy: opts.excludeGummy !== false,
      milpTimeoutMs: Math.min(opts.milpTimeoutMs, 200),
      _skipComparisons: opts._skipComparisons !== false,
      userDrugs: userDrugs,
      kb: resolvedKb
    });

    var optimizedPlan = solveStack(matrix, resolvedPriceLookup, {
      targets: targets,
      selfItems: selfItems,
      userDrugs: userDrugs,
      userProfiles: userProfiles,
      options: solveOpts
    });

    var prevPpl = isPosNum(Number(auditResult && auditResult.peopleCount)) ? Number(auditResult.peopleCount) : (isPosNum(Number(prevOpts.peopleCount)) ? Number(prevOpts.peopleCount) : 1);
    var selfMo = round2((((auditResult && auditResult.selfMonthlyCost) || 0) / prevPpl) * optPeopleCount);
    var currentMonthlyCost = round2((auditResult && auditResult.monthlyCost) || 0);
    var optimizedMonthlyCost = round2(((optimizedPlan && optimizedPlan.totalMonthly) || 0) + selfMo);
    var monthlySavings = round2(currentMonthlyCost - optimizedMonthlyCost);
    var annualSavings = round2(monthlySavings * 12);
    var currentCapsules = round2((auditResult && auditResult.dailyCapsules) || 0);
    var optimizedCapsules = round2((optimizedPlan && optimizedPlan.dailyCapsules) || 0);
    var capsuleDelta = round2(optimizedCapsules - currentCapsules);
    var currentBottles = (auditResult && auditResult.bottleCount) || 0;
    var optimizedBottles = (optimizedPlan && optimizedPlan.bottleCount) || 0;
    var bottleDelta = optimizedBottles - currentBottles;
    var currentScore = auditResult && auditResult.stackScore ? auditResult.stackScore.total : null;
    var optimizedScore = optimizedPlan && optimizedPlan.stackScore ? optimizedPlan.stackScore.total : null;
    var scoreDelta = (currentScore != null && optimizedScore != null) ? (optimizedScore - currentScore) : null;

    return {
      currentMonthlyCost: currentMonthlyCost,
      optimizedMonthlyCost: optimizedMonthlyCost,
      monthlySavings: monthlySavings,
      annualSavings: annualSavings,
      currentCapsules: currentCapsules,
      optimizedCapsules: optimizedCapsules,
      capsuleDelta: capsuleDelta,
      currentBottles: currentBottles,
      optimizedBottles: optimizedBottles,
      bottleDelta: bottleDelta,
      currentScore: currentScore,
      optimizedScore: optimizedScore,
      scoreDelta: scoreDelta,
      cappedNutrients: cappedNutrients,
      generatedTargets: targets,
      optimizedPlan: optimizedPlan
    };
  }

  // =========================================================================
  // 公开主入口：solveStack(nutrientDb, priceLookup, request) & evaluatePlan(...)
  // =========================================================================

  function solveStack(nutrientDb, priceLookup, request) {
    var startTimeMs = nowMs();
    var req = request && typeof request === "object" ? request : {};
    var rawOpts = Object.assign({}, req.options || {});
    if (Array.isArray(req.userDrugs) && (!rawOpts.userDrugs || rawOpts.userDrugs.length === 0)) {
      rawOpts.userDrugs = req.userDrugs;
    }
    if (Array.isArray(req.userProfiles) && (!rawOpts.userProfiles || rawOpts.userProfiles.length === 0)) {
      rawOpts.userProfiles = req.userProfiles;
    }
    var options = normalizeOptions(rawOpts);
    var kb = resolveGlobalKb(req.kb, options);
    var metaInfo = buildNutrientMeta(nutrientDb, kb);
    var targetState = computeNetTargets(req.targets, req.selfItems, metaInfo.metaMap);

    // 边界 1：无有效目标
    if (targetState.targets.length === 0) {
      var emptyPool = { totalSkus: 0, eligible: [], pool: [], ulCaps: {}, stepSize: options.allowAlternateDay ? 0.5 : 1.0 };
      return assembleResult([], emptyPool, targetState, metaInfo, options, "empty_targets", [], startTimeMs, nutrientDb, kb);
    }

    // 边界 2：全部目标已由自备完全覆盖且无手动锁定款
    if (targetState.activeTargets.length === 0 && options.lockedSpIds.length === 0) {
      var selfPool = {
        totalSkus: nutrientDb && nutrientDb.skus ? Object.keys(nutrientDb.skus).length : 0,
        eligible: [],
        pool: [],
        ulCaps: {},
        stepSize: options.allowAlternateDay ? 0.5 : 1.0
      };
      return assembleResult([], selfPool, targetState, metaInfo, options, "covered_by_self", [], startTimeMs, nutrientDb, kb);
    }

    var mainResult = runCoreSolve(nutrientDb, priceLookup, targetState, metaInfo, options, startTimeMs, kb);

    if (!options._skipComparisons && mainResult.solverStatus !== "no_candidates") {
      if (options.bStrategy === "auto") {
        mainResult.bComparison = computeBComparison(nutrientDb, priceLookup, targetState, metaInfo, options, mainResult, kb);
      }
      if (options.dkStrategy === "auto") {
        mainResult.dkComparison = computeDKComparison(nutrientDb, priceLookup, targetState, metaInfo, options, mainResult, kb);
      }
      mainResult.solveMs = round2(nowMs() - startTimeMs);
    }
    delete mainResult._poolData;

    return mainResult;
  }

  function evaluatePlan(nutrientDb, priceLookup, request, manualSelections) {
    var startTimeMs = nowMs();
    var req = request && typeof request === "object" ? request : {};
    var rawOpts = Object.assign({}, req.options || {});
    if (Array.isArray(req.userDrugs) && (!rawOpts.userDrugs || rawOpts.userDrugs.length === 0)) {
      rawOpts.userDrugs = req.userDrugs;
    }
    if (Array.isArray(req.userProfiles) && (!rawOpts.userProfiles || rawOpts.userProfiles.length === 0)) {
      rawOpts.userProfiles = req.userProfiles;
    }
    var options = normalizeOptions(rawOpts);
    var kb = resolveGlobalKb(req.kb, options);
    var metaInfo = buildNutrientMeta(nutrientDb, kb);
    var targetState = computeNetTargets(req.targets, req.selfItems, metaInfo.metaMap);
    var warnings = [];
    var poolData = buildCandidatePool(nutrientDb, priceLookup, targetState, metaInfo, options, warnings, kb);

    var eligibleById = {};
    for (var i = 0; i < poolData.eligible.length; i++) {
      eligibleById[poolData.eligible[i].spId] = poolData.eligible[i];
    }

    var entries = [];
    var list = Array.isArray(manualSelections) ? manualSelections : [];
    for (var j = 0; j < list.length; j++) {
      var sel = list[j];
      if (!sel || !sel.spId) continue;
      var cand = eligibleById[String(sel.spId)];
      if (!cand) continue;
      var daily = isPosNum(sel.dailyUnits) ? sel.dailyUnits : cand.minSteps * poolData.stepSize;
      entries.push({
        cand: cand,
        steps: Math.max(1, Math.round(daily / poolData.stepSize)),
        dailyUnits: round2(daily)
      });
    }

    return assembleResult(entries, poolData, targetState, metaInfo, options, "manual_eval", warnings, startTimeMs, nutrientDb, kb);
  }

  return {
    VERSION: VERSION,
    DEFAULTS: DEFAULTS,
    SAFETY_UL: SAFETY_UL,
    B_NUTRIENTS: Array.from(B_NUTRIENTS),
    DEFAULT_NUTRIENT_META: DEFAULT_NUTRIENT_META,
    LIGAND_SOURCES: LIGAND_SOURCES,
    DEFAULT_BIO_MULT: DEFAULT_BIO_MULT,
    solveStack: solveStack,
    solve: solveStack,
    evaluatePlan: evaluatePlan,
    computeNetTargets: computeNetTargets,
    computeStorageAdvice: computeStorageAdvice,
    scoreStack: scoreStack,
    auditExistingStack: auditExistingStack,
    optimizeAuditStack: optimizeAuditStack,
    setYalps: setYalps
  };
});
