/* SPDX-License-Identifier: CC-BY-NC-SA-4.0 */
/* Curated Evidence Knowledge Base — Licensed under CC BY-NC-SA 4.0 (see DATA-LICENSE & AI-TDM-POLICY.md) */
/**
 * 循证营养素工程工作台（开源版）循证文献知识库与离线安全引擎
 * 暴露全局对象：window.RX_EVIDENCE_KB（同时兼容 CommonJS / Node 测试环境）
 *
 * 合规说明：全部文献元数据经 Crossref / PubMed 实证核验，仅供膳食营养素标签对照与科普信息参考，
 * 不构成任何疾病诊断、预防或治疗建议；在吃药物与自备记录仅在本地浏览器离线运行。
 */
(function (global) {
  "use strict";

  const DISCLAIMER =
    "本站所有循证摘要、成分形态对比、协同计算、作息排班建议及药物交互提示均整理自公开发表的同行评议学术文献与权威营养安全评估报告，仅供膳食营养素标签对照与客观科普参考，不构成医疗诊断、处方或任何疾病的预防、改善与治疗建议。膳食营养补充剂并非药品，不可用以取代执业医师开具的处方用药或规范临床诊疗。各文献条目的英文原题（title）仅为学术数据库原始索引，供跳转 DOI 检索核验原论文，不代表本站对任何膳食营养补充剂作疾病预防或治疗宣称。如您正在服用处方药、处于孕期/哺乳期、拟接受手术或检验抽血，或存在肝肾功能及慢性基础状况，调整补充方案前请务必咨询执业医师或临床药师。您在页面录入的已有补剂与在吃药物信息仅在本地浏览器离线计算，不上传服务器，也不会写入公开分享链接。";

  const CITATION_TITLE_NOTICE =
    "文献原题仅供学术检索核验，不代表本站对任何膳食营养补充剂作疾病预防或治疗宣称。";

  /**
   * v10.2：129 篇经 Crossref API 逐条实证核验（HTTP 200 + 标题/年份/期刊一致）的同行评议与权威机构文献
   * 每条均具备真实 DOI 与可直达的 https://doi.org/<doi> 查证链接
   */
  const CITATIONS = {
    uwitonze_2018_d3_mag: {
      id: "uwitonze_2018_d3_mag",
      doi: "10.7556/jaoa.2018.037",
      pmid: "29480918",
      url: "https://doi.org/10.7556/jaoa.2018.037",
      title: "Role of Magnesium in Vitamin D Activation and Function",
      authors: "Uwitonze AM, Razzaque MS",
      journal: "J Am Osteopath Assoc",
      year: 2018,
      studyType: "Review",
      impactNote: "高被引机制综述 · 阐明维生素 D 代谢酶系统对镁辅因子的核心依赖",
      takeaway:
        "参与维生素 D 合成、转运与羟化激活（肝脏 25-羟化酶及肾脏 1α-羟化酶）的关键酶均需要镁作为辅因子；体内镁储备不足时，单纯补充维生素 D3 的活化效率受限。"
    },
    ballegooijen_2017_d3_k2: {
      id: "ballegooijen_2017_d3_k2",
      doi: "10.1155/2017/7454376",
      pmid: "29138634",
      url: "https://doi.org/10.1155/2017/7454376",
      title: "The Synergistic Interplay between Vitamins D and K for Bone and Cardiovascular Health: A Narrative Review",
      authors: "van Ballegooijen AJ, Pilz S, Tomaschitz A, et al.",
      journal: "Int J Endocrinol",
      year: 2017,
      studyType: "Review",
      impactNote: "经典脂溶性维生素协同综述 · 解析 D3 与 K2 在钙定向代谢中的分工",
      takeaway:
        "维生素 D 促进骨钙素与基质 Gla 蛋白（MGP）等维生素 K 依赖蛋白的表达，而维生素 K2 负责将其羧化激活，从而在骨骼矿化与血管钙稳态维持中形成生理协同。"
    },
    sambon_2021_b1_benfo: {
      id: "sambon_2021_b1_benfo",
      doi: "10.3390/ijms22115418",
      pmid: "34063830",
      url: "https://doi.org/10.3390/ijms22115418",
      title: "Neuroprotective Effects of Thiamine and Precursors with Higher Bioavailability: Focus on Benfotiamine and Dibenzoylthiamine",
      authors: "Sambon M, Wins P, Bettendorff L",
      journal: "Int J Mol Sci",
      year: 2021,
      studyType: "Review",
      impactNote: "硫胺素领域权威学者 Bettendorff 团队综述 · 系统对比苯磷硫胺与水溶性 B1 生物利用度",
      takeaway:
        "水溶性硫胺素盐受限于小肠载体饱和吸收，而脂溶性前体苯磷硫胺经肠道碱性磷酸酶去磷酸化后可经被动扩散跨膜，外周血浆硫胺素及红细胞硫胺素二磷酸水平显著高于同剂量水溶性 B1。"
    },
    powers_2003_b2: {
      id: "powers_2003_b2",
      doi: "10.1093/ajcn/77.6.1352",
      pmid: "12791609",
      url: "https://doi.org/10.1093/ajcn/77.6.1352",
      title: "Riboflavin (vitamin B-2) and health",
      authors: "Powers HJ",
      journal: "Am J Clin Nutr",
      year: 2003,
      studyType: "Review",
      impactNote: "营养学同行评议期刊 Am J Clin Nutr 经典综述 · 阐明 B2 肠道去磷酸化与载体吸收机制",
      takeaway:
        "膳食与补剂中的 FMN（磷酸核黄素）和 FAD 需先在肠道刷状缘被磷酸酶水解为游离核黄素，随后在小肠上段经可饱和载体主动吸收并在细胞内重新磷酸化；随餐可延长胃排空时间提升吸收比例。"
    },
    garg_1999_b3_hcy: {
      id: "garg_1999_b3_hcy",
      doi: "10.1016/s0002-8703(99)70073-6",
      pmid: "10577438",
      url: "https://doi.org/10.1016/s0002-8703(99)70073-6",
      title: "Niacin treatment increases plasma homocyst(e)ine levels",
      authors: "Garg R, Malinow M, Pettinger M, et al.",
      journal: "Am Heart J",
      year: 1999,
      studyType: "RCT",
      impactNote: "经典人体对照研究 · 揭示高剂量烟酸消耗甲基池与血浆同型半胱氨酸升高关系",
      takeaway:
        "较高剂量的烟酸在体内经甲基化途径清除时会显著消耗 S-腺苷甲硫氨酸（SAM）甲基池，临床试验中观察到受试者血浆同型半胱氨酸水平上升，提示高剂量 B3 场景需关注甲基供体平衡。"
    },
    craig_2004_tmg: {
      id: "craig_2004_tmg",
      doi: "10.1093/ajcn/80.3.539",
      pmid: "15321791",
      url: "https://doi.org/10.1093/ajcn/80.3.539",
      title: "Betaine in human nutrition",
      authors: "Craig SA",
      journal: "Am J Clin Nutr",
      year: 2004,
      studyType: "Review",
      impactNote: "Am J Clin Nutr 权威综述 · 详述甜菜碱（TMG）作为甲基供体与渗透调节剂的营养机制",
      takeaway:
        "三甲基甘氨酸（TMG / 无水甜菜碱）可通过甜菜碱-同型半胱氨酸甲基转移酶（BHMT）直接提供活性甲基，参与同型半胱氨酸再甲基化为甲硫氨酸，与叶酸/B12 路径形成互补。"
    },
    vrolijk_2017_b6_paradox: {
      id: "vrolijk_2017_b6_paradox",
      doi: "10.1016/j.tiv.2017.07.009",
      pmid: "28716455",
      url: "https://doi.org/10.1016/j.tiv.2017.07.009",
      title: "The vitamin B6 paradox: Supplementation with high concentrations of pyridoxine leads to decreased vitamin B6 function",
      authors: "Vrolijk MF, Opperhuizen A, Jansen EH, et al.",
      journal: "Toxicol In Vitro",
      year: 2017,
      studyType: "Mechanistic",
      impactNote: "毒理机制研究 · 从酶学层面解析“高剂量盐酸吡哆醇导致功能性 B6 缺乏”悖论",
      takeaway:
        "高浓度非活性形态盐酸吡哆醇（Pyridoxine）在神经细胞内会竞争性抑制活性形态 5'-磷酸吡哆醛（PLP / P-5-P）依赖的酶系统并诱发细胞凋亡信号，而活性 P-5-P 未表现出同等竞争抑制模式。"
    },
    efsa_2023_b6_ul: {
      id: "efsa_2023_b6_ul",
      doi: "10.2903/j.efsa.2023.8006",
      pmid: "37207271",
      url: "https://doi.org/10.2903/j.efsa.2023.8006",
      title: "Scientific opinion on the tolerable upper intake level for vitamin B6",
      authors: "EFSA Panel on Nutrition, Novel Foods and Food Allergens (NDA), Turck D, Bohn T, et al.",
      journal: "EFSA Journal",
      year: 2023,
      studyType: "Guideline",
      impactNote: "欧洲食品安全局（EFSA）2023 权威安全评估 · 将成人 B6 耐受上限下调至 12 mg/日",
      takeaway:
        "基于外周感觉神经病变案例与人体暴露数据重新评估，EFSA 专家组将成年人维生素 B6 的每日可耐受上限（UL）从早年的 25 mg 下调并确定为 12 mg/日，强调核查多瓶叠加总剂量。"
    },
    scaglione_2014_b9_mthfr: {
      id: "scaglione_2014_b9_mthfr",
      doi: "10.3109/00498254.2013.845705",
      pmid: "24494987",
      url: "https://doi.org/10.3109/00498254.2013.845705",
      title: "Folate, folic acid and 5-methyltetrahydrofolate are not the same thing",
      authors: "Scaglione F, Panzavolta G",
      journal: "Xenobiotica",
      year: 2014,
      studyType: "Review",
      impactNote: "高被引药代综述 · 系统区分天然叶酸、合成叶酸与 L-5-MTHF 活性叶酸",
      takeaway:
        "合成叶酸需经二氢叶酸还原酶（DHFR）及 MTHFR 多步转化方具活性，在 MTHFR 基因多态性人群中转化效率受限且易残留未代谢叶酸（UMFA）；L-5-MTHF 可绕过该限速步骤直接参与一碳循环。"
    },
    sharabi_2003_b12_sublingual: {
      id: "sharabi_2003_b12_sublingual",
      doi: "10.1046/j.1365-2125.2003.01907.x",
      pmid: "14616423",
      url: "https://doi.org/10.1046/j.1365-2125.2003.01907.x",
      title: "Replacement therapy for vitamin B12 deficiency: comparison between the sublingual and oral route",
      authors: "Sharabi A, Cohen E, Sulkes J, et al.",
      journal: "Br J Clin Pharmacol",
      year: 2003,
      studyType: "RCT",
      impactNote: "英国临床药理学杂志临床对照试验 · 验证每日 500 mcg 舌下与口服 B12 吸收效能",
      takeaway:
        "在血清 B12 偏低受试者中对比每日 500 mcg 舌下含服与常规口服途径，两组均显著提升血清钴胺素浓度，显示高剂量游离态口服与舌下途径均可绕开部分食物蛋白解离瓶颈。"
    },
    hurrell_2010_vitc_iron: {
      id: "hurrell_2010_vitc_iron",
      doi: "10.3945/ajcn.2010.28674f",
      pmid: "20200263",
      url: "https://doi.org/10.3945/ajcn.2010.28674f",
      title: "Iron bioavailability and dietary reference values",
      authors: "Hurrell R, Egli I",
      journal: "Am J Clin Nutr",
      year: 2010,
      studyType: "Review",
      impactNote: "Am J Clin Nutr 权威膳食参考综述 · 量化维生素 C 对膳食非血红素铁吸收的促进作用",
      takeaway:
        "抗坏血酸（维生素 C）可在消化道中将三价铁还原为易溶的二价铁并抵消植酸与多酚的螯合抑制，随餐同服可成倍提升植物性非血红素铁吸收；铁负荷偏高人群应避免高剂量维 C 紧贴正餐。"
    },
    fosmire_1990_zn_cu: {
      id: "fosmire_1990_zn_cu",
      doi: "10.1093/ajcn/51.2.225",
      pmid: "2407097",
      url: "https://doi.org/10.1093/ajcn/51.2.225",
      title: "Zinc toxicity",
      authors: "Fosmire G",
      journal: "Am J Clin Nutr",
      year: 1990,
      studyType: "Review",
      impactNote: "Am J Clin Nutr 经典安全综述 · 阐明长期高锌诱导金属硫蛋白并拮抗铜吸收",
      takeaway:
        "持续较高剂量补锌会诱导小肠黏膜细胞合成金属硫蛋白（Metallothionein），该蛋白与铜的亲和力高于锌，从而滞留膳食铜并随黏膜脱落排出，长期高锌摄入需核查铜平衡与间隔服用。"
    },
    kumar_2023_glynac_jg: {
      id: "kumar_2023_glynac_jg",
      doi: "10.1093/gerona/glac135",
      pmid: "35975308",
      url: "https://doi.org/10.1093/gerona/glac135",
      title: "Supplementing Glycine and N-Acetylcysteine (GlyNAC) in Older Adults Improves Glutathione Deficiency, Oxidative Stress, Mitochondrial Dysfunction, Inflammation, Physical Function, and Aging Hallmarks: A Randomized Clinical Trial",
      authors: "Kumar P, Liu C, Suliburk J, et al.",
      journal: "J Gerontol A Biol Sci Med Sci",
      year: 2023,
      studyType: "RCT",
      impactNote: "Baylor 医学院 Sekhar 团队老年学同行评议期刊随机双盲对照试验（GlyNAC RCT）",
      takeaway:
        "16 周随机双盲临床试验观察到，老年受试者联合补充甘氨酸与 N-乙酰半胱氨酸（GlyNAC）可支持细胞内谷胱甘肽合成，并在氧化应激标志物、线粒体底物氧化与体能指标上呈现正向变化。"
    },
    bhatt_2019_reduceit_epa: {
      id: "bhatt_2019_reduceit_epa",
      doi: "10.1056/nejmoa1812792",
      pmid: "30415628",
      url: "https://doi.org/10.1056/nejmoa1812792",
      title: "Cardiovascular Risk Reduction with Icosapent Ethyl for Hypertriglyceridemia",
      authors: "Bhatt DL, Steg PG, Miller M, et al.",
      journal: "N Engl J Med",
      year: 2019,
      studyType: "RCT",
      impactNote: "新英格兰医学杂志（NEJM）REDUCE-IT 大型多中心 RCT（n=8179）",
      takeaway:
        "在 8179 名高甘油三酯受试者中，该试验研究对象为高纯度处方乙酯型 EPA 制剂（4 g/日 icosapent ethyl），观察到心血管终点事件差异及房颤/轻度出血倾向提示；膳食鱼油补剂不能等同于处方药，本文献仅供 Omega-3 生理机制研究背景参考。"
    },
    giannaccare_2019_o3_dryeye: {
      id: "giannaccare_2019_o3_dryeye",
      doi: "10.1097/ico.0000000000001884",
      pmid: "30702470",
      url: "https://doi.org/10.1097/ico.0000000000001884",
      title: "Efficacy of Omega-3 Fatty Acid Supplementation for Treatment of Dry Eye Disease: A Meta-Analysis of Randomized Clinical Trials",
      authors: "Giannaccare G, Pellegrini M, Sebastiani S, et al.",
      journal: "Cornea",
      year: 2019,
      studyType: "Meta-Analysis",
      impactNote: "眼科权威期刊 Cornea · 纳入 17 项 RCT（3363 名受试者）的 Omega-3 眼表 Meta 分析",
      takeaway:
        "汇总 17 项随机对照试验显示，补充 Omega-3 脂肪酸（EPA/DHA）在眼表主观不适评分（如 OSDI）及部分客观指标（如泪膜破裂时间 TBUT、Schirmer 试验）上与安慰剂相比呈现统计学差异，但不同配比与剂量研究间存在异质性。"
    },
    bhardwaj_2002_piperine: {
      id: "bhardwaj_2002_piperine",
      doi: "10.1124/jpet.102.034728",
      pmid: "12130727",
      url: "https://doi.org/10.1124/jpet.102.034728",
      title: "Piperine, a Major Constituent of Black Pepper, Inhibits Human P-glycoprotein and CYP3A4",
      authors: "Bhardwaj RK, Glaeser H, Becquemont L, et al.",
      journal: "J Pharmacol Exp Ther",
      year: 2002,
      studyType: "Mechanistic",
      impactNote: "药理学同行评议期刊 JPET 经典研究 · 证实黑胡椒碱直接抑制人源 CYP3A4 与 P-gp",
      takeaway:
        "黑胡椒主要生物碱胡椒碱（Piperine）可同时抑制人源 P-糖蛋白外排转运与 CYP3A4 代谢酶活性；虽然常用于复配增效，但与经 CYP3A4/P-gp 清除的处方药同服存在显著血药浓度波动风险。"
    },
    rayman_2012_selenium: {
      id: "rayman_2012_selenium",
      doi: "10.1016/s0140-6736(11)61452-9",
      pmid: "22381456",
      url: "https://doi.org/10.1016/s0140-6736(11)61452-9",
      title: "Selenium and human health",
      authors: "Rayman MP",
      journal: "The Lancet",
      year: 2012,
      studyType: "Review",
      impactNote: "柳叶刀（The Lancet）权威综述 · 界定硒形态差异与 U 型窄安全摄入窗口",
      takeaway:
        "硒是谷胱甘肽过氧化物酶与脱碘酶等硒蛋白的关键组成，但人群健康效应呈明显的 U 型曲线：低硒基线补充受益，而基线充足人群长期高剂量补充反而增加不良代谢风险，需严控总剂量并关注有机形态差异。"
    },
    ralston_2010_se_hg: {
      id: "ralston_2010_se_hg",
      doi: "10.1016/j.tox.2010.06.004",
      pmid: "20561558",
      url: "https://doi.org/10.1016/j.tox.2010.06.004",
      title: "Dietary selenium's protective effects against methylmercury toxicity",
      authors: "Ralston NV, Raymond LJ",
      journal: "Toxicology",
      year: 2010,
      studyType: "Review",
      impactNote: "毒理学权威综述 · 阐述硒与甲基汞的高亲和力摩尔拮抗机制",
      takeaway:
        "甲基汞对硒酶活性中心的硒代半胱氨酸具有极高亲和力，可不可逆消耗体内生物利用硒；维持充足的膳食硒与汞摩尔比有助于支持硒蛋白再合成并缓冲重金属氧化暴露。"
    },
    gleiter_1996_rala_pk: {
      id: "gleiter_1996_rala_pk",
      doi: "10.1007/s002280050151",
      pmid: "8858282",
      url: "https://doi.org/10.1007/s002280050151",
      title: "Influence of food intake on the bioavailability of thioctic acid enantiomers",
      authors: "Gleiter CH, Schug BS, Hermann R, et al.",
      journal: "Eur J Clin Pharmacol",
      year: 1996,
      studyType: "PK Trial",
      impactNote: "欧洲临床药理学杂志人体药代研究 · 对比硫辛酸 R/S 对映体与餐食吸收影响",
      takeaway:
        "健康受试者口服消旋硫辛酸时，天然构型 R-(+)-对映体的血浆峰浓度与曲线下面积高于 S-(-)-对映体；同时进食会显著降低两个对映体的吸收速率与生物利用度，提示空腹服用更利于吸收。"
    },
    fernstrom_2012_tryptophan: {
      id: "fernstrom_2012_tryptophan",
      doi: "10.3945/jn.111.157065",
      pmid: "23077193",
      url: "https://doi.org/10.3945/jn.111.157065",
      title: "Effects and Side Effects Associated with the Non-Nutritional Use of Tryptophan by Humans",
      authors: "Fernstrom JD",
      journal: "J Nutr",
      year: 2012,
      studyType: "Review",
      impactNote: "营养学杂志 J Nutr 权威综述 · 详述色氨酸跨血脑屏障竞争、AADC/PLP 转化与安全性",
      takeaway:
        "L-色氨酸在脑内经羟化及 PLP（维生素 B6 活性形态）依赖的芳香族氨基酸脱羧酶（AADC）转化为血清素，但进脑过程会与其他大型中性氨基酸（LNAA）竞争转运体，故高蛋白餐会削弱其入脑效率。"
    },
    boyer_2005_serotonin_nejm: {
      id: "boyer_2005_serotonin_nejm",
      doi: "10.1056/nejmra041867",
      pmid: "15784664",
      url: "https://doi.org/10.1056/nejmra041867",
      title: "The Serotonin Syndrome",
      authors: "Boyer EW, Shannon M",
      journal: "N Engl J Med",
      year: 2005,
      studyType: "Review",
      impactNote: "新英格兰医学杂志（NEJM）经典临床综述 · 明确色氨酸与血清素能药物合用高危边界",
      takeaway:
        "L-色氨酸等血清素合成前体与 SSRI、SNRI、MAOI 等血清素能处方药合用时，可能因中枢突触间隙血清素过度蓄积而诱发血清素综合征，表现为神经肌肉异常与自主神经紊乱，属明确禁忌组合。"
    },
    areds2_2013_jama: {
      id: "areds2_2013_jama",
      doi: "10.1001/jama.2013.4997",
      pmid: "23644932",
      url: "https://doi.org/10.1001/jama.2013.4997",
      title: "Lutein + Zeaxanthin and Omega-3 Fatty Acids for Age-Related Macular Degeneration",
      authors: "Age-Related Eye Disease Study 2 Research Group",
      journal: "JAMA",
      year: 2013,
      studyType: "RCT",
      impactNote: "美国医学会杂志（JAMA）AREDS2 里程碑多中心 RCT（n=4203）",
      takeaway:
        "AREDS2 这项 5 年多中心临床试验采用了叶黄素 10 mg + 玉米黄质 2 mg 组合配方（主终点未达统计学显著，亚组与二次分析常被作为参考剂量来源），并在吸烟人群安全性考量上规避了 β-胡萝卜素。"
    },
    bernstein_2016_mesozeax: {
      id: "bernstein_2016_mesozeax",
      doi: "10.1016/j.preteyeres.2015.10.003",
      pmid: "26541886",
      url: "https://doi.org/10.1016/j.preteyeres.2015.10.003",
      title: "Lutein, zeaxanthin, and meso-zeaxanthin: The basic and clinical science underlying carotenoid-based nutritional interventions against ocular disease",
      authors: "Bernstein PS, Li B, Vachali PP, et al.",
      journal: "Prog Retin Eye Res",
      year: 2016,
      studyType: "Review",
      impactNote: "眼科视网膜同行评议期刊（IF>15）权威综述 · 解析黄斑中心凹三重类胡萝卜素分布",
      takeaway:
        "人类视网膜黄斑富集叶黄素、玉米黄质与消旋玉米黄质（Meso-zeaxanthin）三种色素，其中消旋玉米黄质主要定位于黄斑正中心凹，负责吸收短波蓝光与维持中心区抗氧化缓冲。"
    },
    pardo_2021_mag_bioavail: {
      id: "pardo_2021_mag_bioavail",
      doi: "10.1016/j.nut.2021.111294",
      pmid: "34111673",
      url: "https://doi.org/10.1016/j.nut.2021.111294",
      title: "Bioavailability of magnesium food supplements: A systematic review",
      authors: "Pardo MR, Garicano Vilar E, San Mauro Martín I, et al.",
      journal: "Nutrition",
      year: 2021,
      studyType: "Systematic Review",
      impactNote: "Nutrition 镁盐生物利用度系统综述 · 横向对比有机螯合镁盐与无机氧化镁",
      takeaway:
        "汇总多项人体试验数据表明，柠檬酸镁、甘氨酸镁、苹果酸镁等有机镁盐的水溶性与肠道生物利用度整体高于无机氧化镁；阅读标签须以“元素镁净重”而非化合物总重为准。"
    },
    lopezlluch_2019_coq10: {
      id: "lopezlluch_2019_coq10",
      doi: "10.1016/j.nut.2018.05.020",
      pmid: "30153575",
      url: "https://doi.org/10.1016/j.nut.2018.05.020",
      title: "Bioavailability of coenzyme Q10 supplements depends on carrier lipids and solubilization",
      authors: "López-Lluch G, del Pozo-Cruz J, Sánchez-Cuesta A, et al.",
      journal: "Nutrition",
      year: 2019,
      studyType: "PK Trial",
      impactNote: "双盲随机交叉人体药代试验 · 证实载体油脂与去结晶增溶工艺主导 CoQ10 吸收",
      takeaway:
        "对比 7 种市售辅酶 Q10 制剂发现，载体脂质基质与防结晶增溶工艺对血浆 AUC 的影响甚至超过单纯氧化型/还原型之差，无结晶油基软胶囊（含还原型泛醇或增溶泛醌）吸收更佳且需随含脂餐服用。"
    },
    kreider_2017_creatine_issn: {
      id: "kreider_2017_creatine_issn",
      doi: "10.1186/s12970-017-0173-z",
      pmid: "28615996",
      url: "https://doi.org/10.1186/s12970-017-0173-z",
      title: "International Society of Sports Nutrition position stand: safety and efficacy of creatine supplementation in exercise, sport, and medicine",
      authors: "Kreider RB, Kalman DS, Antonio J, et al.",
      journal: "J Int Soc Sports Nutr",
      year: 2017,
      studyType: "Guideline",
      impactNote: "国际运动营养学会（ISSN）官方立场声明 · 一水肌酸运动表现、脑能量与主流参考形态",
      takeaway:
        "一水肌酸（Creatine Monohydrate）是研究证据较为充分的主流参考形态，每日 3–5 g 常规维持即可提升骨骼肌与脑组织磷酸肌酸储备，在健康人群中长期耐受性良好，目前缺乏充分证据支持其他高溢价盐型更优。"
    },
    seamon_1981_forskolin_pnas: {
      id: "seamon_1981_forskolin_pnas",
      doi: "10.1073/pnas.78.6.3363",
      pmid: "6267587",
      url: "https://doi.org/10.1073/pnas.78.6.3363",
      title: "Forskolin: unique diterpene activator of adenylate cyclase in membranes and in intact cells",
      authors: "Seamon KB, Padgett W, Daly JW",
      journal: "Proc Natl Acad Sci U S A",
      year: 1981,
      studyType: "Mechanistic",
      impactNote: "美国科学院院刊（PNAS）经典发现论文 · 确立毛喉素直接激活腺苷酸环化酶机制",
      takeaway:
        "毛喉素（Forskolin）能不依赖细胞膜受体直接激活腺苷酸环化酶（Adenylyl Cyclase），迅速且可逆地提升细胞内环磷酸腺苷（cAMP）第二信使水平。"
    },
    ko_2004_luteolin_pde: {
      id: "ko_2004_luteolin_pde",
      doi: "10.1016/j.bcp.2004.06.030",
      pmid: "15476679",
      url: "https://doi.org/10.1016/j.bcp.2004.06.030",
      title: "Inhibitory effects of flavonoids on phosphodiesterase isozymes from guinea pig and their structure–activity relationships",
      authors: "Ko W, Shih C, Lai Y, et al.",
      journal: "Biochem Pharmacol",
      year: 2004,
      studyType: "Mechanistic",
      impactNote: "生化药理学权威期刊 Biochem Pharmacol · 量化木犀草素对 PDE1–5 同工酶的抑制活性",
      takeaway:
        "在系统评估多种黄酮构效关系时发现，木犀草素（Luteolin）对多种磷酸二酯酶（尤其 PDE4 等 cAMP 水解酶）具有较强抑制作用，在体外通路中可延缓细胞内 cAMP 降解。"
    },
    holbrook_2005_warfarin: {
      id: "holbrook_2005_warfarin",
      doi: "10.1001/archinte.165.10.1095",
      pmid: "15911722",
      url: "https://doi.org/10.1001/archinte.165.10.1095",
      title: "Systematic Overview of Warfarin and Its Drug and Food Interactions",
      authors: "Holbrook AM",
      journal: "Arch Intern Med",
      year: 2005,
      studyType: "Systematic Review",
      impactNote: "JAMA 内科学前身 Arch Intern Med 高被引系统综述 · 华法林交互循证分级权威文献",
      takeaway:
        "系统评估华法林与药物、膳食及补剂的交互证据，明确维生素 K 直接拮抗抗凝效应导致 INR 下降，而部分高剂量脂溶性抗氧/抗血小板成分或酶抑制剂可增加 INR 波动与出血风险。"
    },
    wiesner_2021_levo_supp: {
      id: "wiesner_2021_levo_supp",
      doi: "10.3390/ph14030206",
      pmid: "33801406",
      url: "https://doi.org/10.3390/ph14030206",
      title: "Levothyroxine Interactions with Food and Dietary Supplements–A Systematic Review",
      authors: "Wiesner A, Gajewska D, Paśko P",
      journal: "Pharmaceuticals",
      year: 2021,
      studyType: "Systematic Review",
      impactNote: "左甲状腺素（优甲乐）与膳食补剂交互系统综述 · 明确钙/镁/铁 4 小时间隔规范",
      takeaway:
        "汇总临床与药代研究表明，钙、镁、铁、锌等矿物质补充剂可在胃肠道内结合左甲状腺素（L-T4）并显著降低其口服吸收，临床上普遍要求左甲状腺素晨起空腹单服并与矿物质间隔至少 4 小时。"
    },
    li_2017_biotin_jama: {
      id: "li_2017_biotin_jama",
      doi: "10.1001/jama.2017.13705",
      pmid: "28973622",
      url: "https://doi.org/10.1001/jama.2017.13705",
      title: "Association of Biotin Ingestion With Performance of Hormone and Nonhormone Assays in Healthy Adults",
      authors: "Li D, Radulescu A, Shrestha RT, et al.",
      journal: "JAMA",
      year: 2017,
      studyType: "PK Trial",
      impactNote: "美国医学会杂志（JAMA）临床实证研究 · 揭示生物素干扰医院免疫化验结果",
      takeaway:
        "健康成人连续服用 10 mg/日生物素（B7）后，实测 11 项采用链霉亲和素-生物素结合体系的免疫检验（含 TSH、T4、T3、FT4、FT3、PTH、催乳素、NT-proBNP、25(OH)D、PSA、铁蛋白）中多项出现显著误差；另据美国 FDA 2017 安全警示，高剂量生物素亦可能干扰部分肌钙蛋白检测，抽血前应提前停用并告知医生。"
    },
    dejager_2010_metformin_bmj: {
      id: "dejager_2010_metformin_bmj",
      doi: "10.1136/bmj.c2181",
      pmid: "20488910",
      url: "https://doi.org/10.1136/bmj.c2181",
      title: "Long term treatment with metformin in patients with type 2 diabetes and risk of vitamin B-12 deficiency: randomised placebo controlled trial",
      authors: "de Jager J, Kooy A, Lehert P, et al.",
      journal: "BMJ",
      year: 2010,
      studyType: "RCT",
      impactNote: "英国医学杂志（BMJ）长达 4.3 年多中心随机对照试验（n=390）",
      takeaway:
        "长期使用二甲双胍 4.3 年后，受试者血清维生素 B12 平均下降 19%，B12 缺乏发生率净增 7.2 个百分点且伴随同型半胱氨酸升高；提示长期用药者需在医嘱下定期监测 B12 水平。"
    },
    qu_2018_statin_coq10: {
      id: "qu_2018_statin_coq10",
      doi: "10.1161/jaha.118.009835",
      pmid: "30371340",
      url: "https://doi.org/10.1161/jaha.118.009835",
      title: "Effects of Coenzyme Q10 on Statin-Induced Myopathy: An Updated Meta-Analysis of Randomized Controlled Trials",
      authors: "Qu H, Guo M, Chai H, et al.",
      journal: "J Am Heart Assoc",
      year: 2018,
      studyType: "Meta-Analysis",
      impactNote: "美国心脏协会杂志（JAHA）纳入 12 项 RCT（575 例受试者）的 Meta 分析",
      takeaway:
        "汇总 12 项随机对照试验观察到，在使用他汀类药物且存在肌肉不适的人群中，补充辅酶 Q10 与肌肉酸痛、无力及痉挛主观评分改善相关，而对血浆肌酸激酶水平无显著影响。"
    },
    lam_2013_ppi_b12_jama: {
      id: "lam_2013_ppi_b12_jama",
      doi: "10.1001/jama.2013.280490",
      pmid: "24327038",
      url: "https://doi.org/10.1001/jama.2013.280490",
      title: "Proton Pump Inhibitor and Histamine 2 Receptor Antagonist Use and Vitamin B12 Deficiency",
      authors: "Lam JR, Schneider JL, Zhao W, et al.",
      journal: "JAMA",
      year: 2013,
      studyType: "Case-Control",
      impactNote: "美国医学会杂志（JAMA）超 20 万例大样本病例对照研究",
      takeaway:
        "在超 20 万名受试者中发现，连续使用质子泵抑制剂（PPI）达 2 年及以上与新发维生素 B12 缺乏风险显著相关（OR 1.65），且呈剂量相关性，源于胃酸受抑妨碍食物结合态 B12 释放。"
    },
    kieboom_2015_ppi_mag_ajkd: {
      id: "kieboom_2015_ppi_mag_ajkd",
      doi: "10.1053/j.ajkd.2015.05.012",
      pmid: "26123862",
      url: "https://doi.org/10.1053/j.ajkd.2015.05.012",
      title: "Proton Pump Inhibitors and Hypomagnesemia in the General Population: A Population-Based Cohort Study",
      authors: "Kieboom BC, Kiefte-de Jong JC, Eijgelsheim M, et al.",
      journal: "Am J Kidney Dis",
      year: 2015,
      studyType: "Cohort",
      impactNote: "肾脏病同行评议期刊 AJKD 鹿特丹万人队列研究（n=9818）",
      takeaway:
        "在 9818 名普通社区受试者中观察到，使用质子泵抑制剂（PPI）与血清镁水平降低及低镁血症风险升高显著相关（尤其连续用药 >182 天且合并利尿剂者），机制涉及肠道镁主动吸收通道受抑。"
    },
    polk_1989_fq_cations: {
      id: "polk_1989_fq_cations",
      doi: "10.1128/aac.33.11.1841",
      pmid: "2610494",
      url: "https://doi.org/10.1128/aac.33.11.1841",
      title: "Effect of ferrous sulfate and multivitamins with zinc on absorption of ciprofloxacin in normal volunteers",
      authors: "Polk RE, Healy DP, Sahai J, et al.",
      journal: "Antimicrob Agents Chemother",
      year: 1989,
      studyType: "PK Trial",
      impactNote: "抗微生物药代经典四周期交叉人体试验 · 量化二价阳离子螯合对喹诺酮吸收的冲击",
      takeaway:
        "健康志愿者将环丙沙星与含铁或含锌复合维生素同时服用后，抗菌药血浆曲线下面积（AUC）下降 24%–64%，源于金属阳离子与药物 4-酮基/3-羧基螯合，需与矿物质严格间隔至少 4 小时。"
    },
    penniston_2006_vita_ajcn: {
      id: "penniston_2006_vita_ajcn",
      doi: "10.1093/ajcn/83.2.191",
      pmid: "16469975",
      url: "https://doi.org/10.1093/ajcn/83.2.191",
      title: "The acute and chronic toxic effects of vitamin A",
      authors: "Penniston KL, Tanumihardjo SA",
      journal: "Am J Clin Nutr",
      year: 2006,
      studyType: "Review",
      impactNote: "Am J Clin Nutr 权威毒理综述 · 详述预成维生素 A 肝脏蓄积与维A酸类药物叠加边界",
      takeaway:
        "预成维生素 A（视黄醇及其酯类）可在肝脏长期蓄积，成人长期超出每日 3000 mcg RAE（约 10000 IU）上限或与口服维 A 酸类处方药（如异维 A 酸）叠加时，存在肝损伤、骨量异常及致畸风险。"
    },
    palmer_2004_acei_k_nejm: {
      id: "palmer_2004_acei_k_nejm",
      doi: "10.1056/nejmra035279",
      pmid: "15295051",
      url: "https://doi.org/10.1056/nejmra035279",
      title: "Managing Hyperkalemia Caused by Inhibitors of the Renin-Angiotensin-Aldosterone System",
      authors: "Palmer BF",
      journal: "N Engl J Med",
      year: 2004,
      studyType: "Review",
      impactNote: "新英格兰医学杂志（NEJM）权威临床综述 · 明确 RAAS 抑制剂与外源补钾的高钾风险",
      takeaway:
        "ACEI、ARB 及醛固酮拮抗剂等 RAAS 抑制剂会减少肾脏远曲小管排钾；用药者若同时摄入钾补充剂或含氯化钾代盐，高钾血症风险明显上升，须严格遵医嘱并定期复查血钾。"
    },
    sakhaee_1999_ca_citrate: {
      id: "sakhaee_1999_ca_citrate",
      doi: "10.1097/00045391-199911000-00005",
      url: "https://doi.org/10.1097/00045391-199911000-00005",
      title: "Meta-analysis of Calcium Bioavailability",
      authors: "Sakhaee K, Bhuket T, Adams-Huet B, et al.",
      journal: "American Journal of Therapeutics",
      year: 1999,
      studyType: "Meta-analysis",
      impactNote: "钙盐生物利用度荟萃分析 · 柠檬酸钙 vs 碳酸钙形态对比常用参考",
      takeaway:
        "汇总多项交叉吸收研究的荟萃分析显示，无论空腹还是随餐，柠檬酸钙的钙吸收率均较碳酸钙约高 22%–27%；胃酸偏低或长期服用抑酸药的人群更宜优先柠檬酸钙。"
    },
    bolland_2010_ca_bmj: {
      id: "bolland_2010_ca_bmj",
      doi: "10.1136/bmj.c3691",
      url: "https://doi.org/10.1136/bmj.c3691",
      title: "Effect of calcium supplements on risk of myocardial infarction and cardiovascular events: meta-analysis",
      authors: "Bolland MJ, Avenell A, Baron JA, et al.",
      journal: "BMJ",
      year: 2010,
      studyType: "Meta-analysis",
      impactNote: "BMJ 荟萃分析 · 钙补充剂心血管安全性争议的代表性文献",
      takeaway:
        "该荟萃分析纳入未同服维生素 D 的钙补充剂随机试验，观察到心肌梗死相对风险约升高 30%；结论存在学术争议，但提示钙宜优先从膳食获取、补充剂按缺口小剂量分次使用。"
    },
    harvey_1988_ca_dose: {
      id: "harvey_1988_ca_dose",
      doi: "10.1002/jbmr.5650030303",
      url: "https://doi.org/10.1002/jbmr.5650030303",
      title: "Dose dependency of calcium absorption: A comparison of calcium carbonate and calcium citrate",
      authors: "Harvey JA, Zobitz MM, Pak CYC",
      journal: "Journal of Bone and Mineral Research",
      year: 1988,
      studyType: "Crossover PK",
      impactNote: "钙吸收剂量依赖性经典研究 · 支撑单次 <=500 mg 分次服用",
      takeaway:
        "人体吸收研究显示钙的吸收比例随单次剂量增大而下降，且在各剂量下柠檬酸钙吸收均不低于碳酸钙；营养实践中常据此把每次元素钙控制在约 500 mg 以内分次服用。"
    },
    jackson_2006_whi_cad_nejm: {
      id: "jackson_2006_whi_cad_nejm",
      doi: "10.1056/NEJMoa055218",
      url: "https://doi.org/10.1056/NEJMoa055218",
      title: "Calcium plus Vitamin D Supplementation and the Risk of Fractures",
      authors: "Jackson RD, LaCroix AZ, Gass M, et al.",
      journal: "N Engl J Med",
      year: 2006,
      studyType: "RCT",
      impactNote: "NEJM · WHI 36,282 名绝经后女性钙+D 大型随机试验",
      takeaway:
        "每日 1000 mg 钙 + 400 IU 维生素 D 使髋部骨密度小幅提高，但总体髋部骨折风险未见统计学显著下降，且肾结石风险约升高 17%；提示钙 D 补充须结合基线摄入与依从性评估。"
    },
    efsa_2012_ca_ul: {
      id: "efsa_2012_ca_ul",
      doi: "10.2903/j.efsa.2012.2814",
      url: "https://doi.org/10.2903/j.efsa.2012.2814",
      title: "Scientific Opinion on the Tolerable Upper Intake Level of calcium",
      authors: "EFSA Panel on Dietetic Products, Nutrition and Allergies (NDA)",
      journal: "EFSA Journal",
      year: 2012,
      studyType: "Authority Opinion",
      impactNote: "EFSA 官方科学意见 · 成人钙可耐受上限（UL）依据",
      takeaway:
        "EFSA 评估认为成人（含孕哺期）钙的每日可耐受摄入上限为 2500 mg（膳食 + 补充剂合计）；在该水平以下未见乳碱综合征、肾结石等不良效应的明确增加。"
    },
    milman_2014_fe_bisgly: {
      id: "milman_2014_fe_bisgly",
      doi: "10.1515/jpm-2013-0153",
      url: "https://doi.org/10.1515/jpm-2013-0153",
      title: "Ferrous bisglycinate 25 mg iron is as effective as ferrous sulfate 50 mg iron in the prophylaxis of iron deficiency and anemia during pregnancy in a randomized trial",
      authors: "Milman N, Jønsson L, Dyre P, et al.",
      journal: "Journal of Perinatal Medicine",
      year: 2014,
      studyType: "RCT",
      impactNote: "双甘氨酸亚铁 vs 硫酸亚铁随机试验 · 低剂量螯合铁形态对比",
      takeaway:
        "孕期随机试验显示，每日 25 mg 元素铁的双甘氨酸亚铁在维持血红蛋白与铁蛋白方面与 50 mg 硫酸亚铁效果相当，且胃肠道不适报告更少。"
    },
    moretti_2015_fe_hepcidin: {
      id: "moretti_2015_fe_hepcidin",
      doi: "10.1182/blood-2015-05-642223",
      url: "https://doi.org/10.1182/blood-2015-05-642223",
      title: "Oral iron supplements increase hepcidin and decrease iron absorption from daily or twice-daily doses in iron-depleted young women",
      authors: "Moretti D, Goede JS, Zeder C, et al.",
      journal: "Blood",
      year: 2015,
      studyType: "Isotope Absorption Study",
      impactNote: "Blood 稳定同位素吸收研究 · 铁调素（hepcidin）机制与给药频次",
      takeaway:
        "铁储备偏低的年轻女性中，单次 >=60 mg 元素铁会使铁调素升高约 24 小时，从而降低次日及当日第二剂的吸收比例；提示无需盲目大剂量或一日多次补铁。"
    },
    tolkien_2015_fe_sulfate_gi: {
      id: "tolkien_2015_fe_sulfate_gi",
      doi: "10.1371/journal.pone.0117383",
      url: "https://doi.org/10.1371/journal.pone.0117383",
      title: "Ferrous Sulfate Supplementation Causes Significant Gastrointestinal Side-Effects in Adults: A Systematic Review and Meta-Analysis",
      authors: "Tolkien Z, Stecher L, Mander AP, et al.",
      journal: "PLoS ONE",
      year: 2015,
      studyType: "Meta-analysis",
      impactNote: "硫酸亚铁胃肠道不良反应系统综述与荟萃分析",
      takeaway:
        "对随机对照试验的荟萃分析显示，口服硫酸亚铁相较安慰剂显著增加恶心、便秘、腹痛等胃肠道不良反应（OR 约 2.3），是补铁依从性下降的重要原因。"
    },
    hallberg_1991_ca_fe: {
      id: "hallberg_1991_ca_fe",
      doi: "10.1093/ajcn/53.1.112",
      url: "https://doi.org/10.1093/ajcn/53.1.112",
      title: "Calcium: effect of different amounts on nonheme- and heme-iron absorption in humans",
      authors: "Hallberg L, Brune M, Erlandsson M, et al.",
      journal: "The American Journal of Clinical Nutrition",
      year: 1991,
      studyType: "Absorption Study",
      impactNote: "Am J Clin Nutr 经典研究 · 钙对血红素与非血红素铁吸收的剂量依赖抑制",
      takeaway:
        "同餐摄入 165 mg 以上的钙即可剂量依赖地抑制非血红素铁与血红素铁的吸收，300–600 mg 钙可使铁吸收下降约 50%–60%；补铁与补钙宜分开到不同时段。"
    },
    zimmermann_2008_iodine_lancet: {
      id: "zimmermann_2008_iodine_lancet",
      doi: "10.1016/S0140-6736(08)61005-3",
      url: "https://doi.org/10.1016/S0140-6736(08)61005-3",
      title: "Iodine-deficiency disorders",
      authors: "Zimmermann MB, Jooste PL, Pandav CS",
      journal: "The Lancet",
      year: 2008,
      studyType: "Review",
      impactNote: "The Lancet 权威综述 · 碘营养需求与缺乏谱系",
      takeaway:
        "系统综述碘在甲状腺激素合成中的核心作用及全球碘营养状况，成人推荐摄入约 150 mcg/日、孕期约 250 mcg/日；碘摄入不足与过量均可能影响甲状腺功能。"
    },
    leung_2014_iodine_excess: {
      id: "leung_2014_iodine_excess",
      doi: "10.1038/nrendo.2013.251",
      url: "https://doi.org/10.1038/nrendo.2013.251",
      title: "Consequences of excess iodine",
      authors: "Leung AM, Braverman LE",
      journal: "Nat Rev Endocrinol",
      year: 2014,
      studyType: "Review",
      impactNote: "Nat Rev Endocrinol 综述 · 碘过量的甲状腺风险谱",
      takeaway:
        "过量碘摄入（含高碘海藻、含碘药物与造影剂）可在易感人群中诱发甲状腺功能减退或亢进，基础甲状腺疾病者、老年人及服用胺碘酮者风险更高。"
    },
    nielsen_2014_boron: {
      id: "nielsen_2014_boron",
      doi: "10.1016/j.jtemb.2014.06.023",
      url: "https://doi.org/10.1016/j.jtemb.2014.06.023",
      title: "Update on human health effects of boron",
      authors: "Nielsen FH",
      journal: "Journal of Trace Elements in Medicine and Biology",
      year: 2014,
      studyType: "Review",
      impactNote: "J Trace Elem Med Biol 综述 · 硼的人体健康效应更新",
      takeaway:
        "综述指出每日约 1–3 mg 硼与骨骼、钙镁及维生素 D 代谢相关的人体研究信号；美国 IOM 成人 UL 为 20 mg/日、EFSA 为 10 mg/日，日常补充以 3 mg 左右为常见参考。"
    },
    suksomboon_2014_chromium_meta: {
      id: "suksomboon_2014_chromium_meta",
      doi: "10.1111/jcpt.12147",
      url: "https://doi.org/10.1111/jcpt.12147",
      title: "Systematic review and meta-analysis of the efficacy and safety of chromium supplementation in diabetes",
      authors: "Suksomboon N, Poolsup N, Yuwanakorn A",
      journal: "J Clin Pharm Ther",
      year: 2014,
      studyType: "Meta-analysis",
      impactNote: "铬补充剂随机试验系统综述与荟萃分析（含效应与安全性）",
      takeaway:
        "荟萃分析显示铬补充剂在 2 型糖尿病受试者中对糖化血红蛋白与空腹血糖的影响幅度较小且研究间异质性大，安全性总体良好；膳食营养素不能代替药物。"
    },
    hidese_2019_theanine: {
      id: "hidese_2019_theanine",
      doi: "10.3390/nu11102362",
      url: "https://doi.org/10.3390/nu11102362",
      title: "Effects of L-Theanine Administration on Stress-Related Symptoms and Cognitive Functions in Healthy Adults: A Randomized Controlled Trial",
      authors: "Hidese S, Ogawa S, Ota M, et al.",
      journal: "Nutrients",
      year: 2019,
      studyType: "RCT",
      impactNote: "Nutrients 随机双盲对照试验 · L-茶氨酸 200 mg/日 4 周",
      takeaway:
        "健康成人每日 200 mg L-茶氨酸 4 周，与安慰剂相比在压力相关症状（焦虑、睡眠质量量表评分）及言语流畅、执行功能部分指标上观察到改善，样本量较小（n=30）。"
    },
    owen_2008_theanine_caffeine: {
      id: "owen_2008_theanine_caffeine",
      doi: "10.1179/147683008X301513",
      url: "https://doi.org/10.1179/147683008X301513",
      title: "The combined effects of L-theanine and caffeine on cognitive performance and mood",
      authors: "Owen GN, Parnell H, De Bruin EA, et al.",
      journal: "Nutritional Neuroscience",
      year: 2008,
      studyType: "RCT (Crossover)",
      impactNote: "L-茶氨酸 + 咖啡因组合认知随机交叉试验",
      takeaway:
        "100 mg L-茶氨酸与 50 mg 咖啡因联合摄入，可在注意力转换任务中提升准确度并减少干扰敏感性，为日间专注组合中茶氨酸搭配提供人体证据。"
    },
    zeisel_2009_choline: {
      id: "zeisel_2009_choline",
      doi: "10.1111/j.1753-4887.2009.00246.x",
      url: "https://doi.org/10.1111/j.1753-4887.2009.00246.x",
      title: "Choline: an essential nutrient for public health",
      authors: "Zeisel SH, da Costa KA",
      journal: "Nutrition Reviews",
      year: 2009,
      studyType: "Review",
      impactNote: "Nutrition Reviews 权威综述 · 胆碱的必需营养素地位",
      takeaway:
        "胆碱参与乙酰胆碱、磷脂酰胆碱合成及甲基代谢；多数人群膳食胆碱低于适宜摄入量（成年男性约 550 mg/日、女性约 425 mg/日），摄入不足可出现肝脂肪蓄积等生化改变。"
    },
    nakazaki_2021_citicoline: {
      id: "nakazaki_2021_citicoline",
      doi: "10.1093/jn/nxab119",
      url: "https://doi.org/10.1093/jn/nxab119",
      title: "Citicoline and Memory Function in Healthy Older Adults: A Randomized, Double-Blind, Placebo-Controlled Clinical Trial",
      authors: "Nakazaki E, Mah E, Sanoshy K, et al.",
      journal: "The Journal of Nutrition",
      year: 2021,
      studyType: "RCT",
      impactNote: "J Nutr 随机双盲对照试验 · 胞磷胆碱 500 mg/日 12 周",
      takeaway:
        "存在年龄相关记忆减退主诉的健康老年人每日服用 500 mg 胞磷胆碱 12 周，与安慰剂相比情景记忆指标得到改善（n=100）。"
    },
    wang_2011_tmao_nature: {
      id: "wang_2011_tmao_nature",
      doi: "10.1038/nature09922",
      url: "https://doi.org/10.1038/nature09922",
      title: "Gut flora metabolism of phosphatidylcholine promotes cardiovascular disease",
      authors: "Wang Z, Klipfell E, Bennett BJ, et al.",
      journal: "Nature",
      year: 2011,
      studyType: "Mechanistic Study",
      impactNote: "Nature 机制研究 · 磷脂酰胆碱经肠道菌群代谢为 TMAO 的争议线索",
      takeaway:
        "肠道菌群可将膳食磷脂酰胆碱/胆碱代谢为氧化三甲胺（TMAO），在动物与人群研究中与心血管风险相关；补充剂来源胆碱的长期意义仍存在争议，大剂量胆碱宜适度。"
    },
    katokataoka_2010_ps: {
      id: "katokataoka_2010_ps",
      doi: "10.3164/jcbn.10-62",
      url: "https://doi.org/10.3164/jcbn.10-62",
      title: "Soybean-Derived Phosphatidylserine Improves Memory Function of the Elderly Japanese Subjects with Memory Complaints",
      authors: "Kato-Kataoka A, Sakai M, Ebina R, et al.",
      journal: "J. Clin. Biochem. Nutr.",
      year: 2010,
      studyType: "RCT",
      impactNote: "大豆源磷脂酰丝氨酸（PS）随机双盲对照试验",
      takeaway:
        "有记忆主诉的日本老年受试者每日服用 100 或 300 mg 大豆源 PS 6 个月，基线评分较低的亚组记忆指标较安慰剂改善，整体样本中差异有限。"
    },
    hepsomali_2020_gaba: {
      id: "hepsomali_2020_gaba",
      doi: "10.3389/fnins.2020.00923",
      url: "https://doi.org/10.3389/fnins.2020.00923",
      title: "Effects of Oral Gamma-Aminobutyric Acid (GABA) Administration on Stress and Sleep in Humans: A Systematic Review",
      authors: "Hepsomali P, Groeger JA, Nishihira J, et al.",
      journal: "Front. Neurosci.",
      year: 2020,
      studyType: "Systematic Review",
      impactNote: "Front Neurosci 系统综述 · 口服 GABA 对压力与睡眠的人体证据",
      takeaway:
        "系统综述认为口服 GABA 对压力指标有有限证据、对睡眠的证据非常有限，纳入研究样本小且多由企业资助；GABA 能否透过血脑屏障仍有争议。"
    },
    chandrasekhar_2012_ash: {
      id: "chandrasekhar_2012_ash",
      doi: "10.4103/0253-7176.106022",
      url: "https://doi.org/10.4103/0253-7176.106022",
      title: "A Prospective, Randomized Double-Blind, Placebo-Controlled Study of Safety and Efficacy of a High-Concentration Full-Spectrum Extract of Ashwagandha Root in Reducing Stress and Anxiety in Adults",
      authors: "Chandrasekhar K, Kapoor J, Anishetty S",
      journal: "Indian Journal of Psychological Medicine",
      year: 2012,
      studyType: "RCT",
      impactNote: "KSM-66 高浓度全谱南非醉茄根提取物随机双盲对照试验",
      takeaway:
        "压力人群每日 2 次、每次 300 mg 南非醉茄根提取物 60 天，与安慰剂相比感知压力量表评分及血清皮质醇（约 -27.9%）显著下降（n=64）。"
    },
    langade_2019_ash_sleep: {
      id: "langade_2019_ash_sleep",
      doi: "10.7759/cureus.5797",
      url: "https://doi.org/10.7759/cureus.5797",
      title: "Efficacy and Safety of Ashwagandha (Withania somnifera) Root Extract in Insomnia and Anxiety: A Double-blind, Randomized, Placebo-controlled Study",
      authors: "Langade D, Kanchi S, Salve J, et al.",
      journal: "Cureus",
      year: 2019,
      studyType: "RCT",
      impactNote: "南非醉茄根提取物睡眠随机双盲对照试验",
      takeaway:
        "失眠伴焦虑受试者每日 2 次、每次 300 mg 南非醉茄根提取物 10 周，入睡潜伏期与睡眠效率等指标较安慰剂改善（n=60）。"
    },
    bjornsson_2020_ash_liver: {
      id: "bjornsson_2020_ash_liver",
      doi: "10.1111/liv.14393",
      url: "https://doi.org/10.1111/liv.14393",
      title: "Ashwagandha‐induced liver injury: A case series from Iceland and the US Drug‐Induced Liver Injury Network",
      authors: "Björnsson HK, Björnsson ES, Avula B, et al.",
      journal: "Liver International",
      year: 2020,
      studyType: "Case Series",
      impactNote: "Liver International 病例系列 · 南非醉茄相关药物性肝损伤安全警示",
      takeaway:
        "冰岛与美国 DILIN 登记的病例显示，南非醉茄制剂可能与罕见的胆汁淤积型或肝细胞型肝损伤相关，停用后多可恢复；肝功能异常或出现黄疸、深色尿时应立即停用并就医。"
    },
    sharma_2018_ash_thyroid: {
      id: "sharma_2018_ash_thyroid",
      doi: "10.1089/acm.2017.0183",
      url: "https://doi.org/10.1089/acm.2017.0183",
      title: "Efficacy and Safety of Ashwagandha Root Extract in Subclinical Hypothyroid Patients: A Double-Blind, Randomized Placebo-Controlled Trial",
      authors: "Sharma AK, Basu I, Singh S",
      journal: "The Journal of Alternative and Complementary Medicine",
      year: 2018,
      studyType: "RCT",
      impactNote: "南非醉茄对甲状腺指标影响的随机双盲对照试验",
      takeaway:
        "亚临床甲减受试者每日 600 mg 南非醉茄根提取物 8 周，血清 T3、T4 上升而 TSH 下降；提示服用甲状腺激素或抗甲状腺药物者使用前须咨询医生并监测甲功。"
    },
    olsson_2009_rhodiola: {
      id: "olsson_2009_rhodiola",
      doi: "10.1055/s-0028-1088346",
      url: "https://doi.org/10.1055/s-0028-1088346",
      title: "A Randomised, Double-Blind, Placebo-Controlled, Parallel-Group Study of the Standardised Extract SHR-5 of the Roots ofRhodiola roseain the Treatment of Subjects with Stress-Related Fatigue",
      authors: "Olsson E, von Schéele B, Panossian A",
      journal: "Planta Med",
      year: 2009,
      studyType: "RCT",
      impactNote: "标准化红景天 SHR-5 提取物随机双盲对照试验",
      takeaway:
        "压力相关疲劳受试者每日 576 mg 红景天 SHR-5 提取物 28 天，疲劳量表与注意力指标改善、晨起皮质醇反应降低（n=60）。"
    },
    kongkeaw_2014_bacopa_meta: {
      id: "kongkeaw_2014_bacopa_meta",
      doi: "10.1016/j.jep.2013.11.008",
      url: "https://doi.org/10.1016/j.jep.2013.11.008",
      title: "Meta-analysis of randomized controlled trials on cognitive effects of Bacopa monnieri extract",
      authors: "Kongkeaw C, Dilokthornsakul P, Thanarangsarit P, et al.",
      journal: "Journal of Ethnopharmacology",
      year: 2014,
      studyType: "Meta-analysis",
      impactNote: "假马齿苋提取物认知随机试验荟萃分析",
      takeaway:
        "纳入 9 项随机对照试验的荟萃分析显示，标准化假马齿苋提取物（常见约 300 mg/日、>=12 周）可改善注意力与选择反应时等认知速度指标，起效需数周累积。"
    },
    mori_2009_lionsmane: {
      id: "mori_2009_lionsmane",
      doi: "10.1002/ptr.2634",
      url: "https://doi.org/10.1002/ptr.2634",
      title: "Improving effects of the mushroom Yamabushitake ( Hericium erinaceus ) on mild cognitive impairment: a double‐blind placebo‐controlled clinical trial",
      authors: "Mori K, Inatomi S, Ouchi K, et al.",
      journal: "Phytotherapy Research",
      year: 2009,
      studyType: "RCT",
      impactNote: "猴头菇（Yamabushitake）轻度认知障碍随机双盲对照试验",
      takeaway:
        "50–80 岁轻度认知障碍受试者每日服用约 3 g 猴头菇子实体干粉片 16 周，认知量表评分较安慰剂改善，停用 4 周后评分回落（n=30）。"
    },
    ito_2018_asta_skin: {
      id: "ito_2018_asta_skin",
      doi: "10.3390/nu10070817",
      url: "https://doi.org/10.3390/nu10070817",
      title: "The Protective Role of Astaxanthin for UV-Induced Skin Deterioration in Healthy People—A Randomized, Double-Blind, Placebo-Controlled Trial",
      authors: "Ito N, Seki S, Ueda F",
      journal: "Nutrients",
      year: 2018,
      studyType: "RCT",
      impactNote: "Nutrients 随机双盲对照试验 · 虾青素与紫外线皮肤指标",
      takeaway:
        "健康人每日 4 mg 虾青素 9 周，最小红斑剂量（MED）升高、紫外照射区皮肤水分流失减少，提示对皮肤光老化相关指标的支持作用（小样本）。"
    },
    riva_2019_quercetin_phyto: {
      id: "riva_2019_quercetin_phyto",
      doi: "10.1007/s13318-018-0517-3",
      url: "https://doi.org/10.1007/s13318-018-0517-3",
      title: "Improved Oral Absorption of Quercetin from Quercetin Phytosome®, a New Delivery System Based on Food Grade Lecithin",
      authors: "Riva A, Ronchi M, Petrangolini G, et al.",
      journal: "Eur J Drug Metab Pharmacokinet",
      year: 2019,
      studyType: "Crossover PK",
      impactNote: "槲皮素植物体（Phytosome）人体药代动力学交叉研究",
      takeaway:
        "以食品级卵磷脂制成的槲皮素植物体，其人体血浆槲皮素暴露量较未配方槲皮素可提升约 20 倍，为高吸收形态选择提供药代依据。"
    },
    andres_2018_quercetin_safety: {
      id: "andres_2018_quercetin_safety",
      doi: "10.1002/mnfr.201700447",
      url: "https://doi.org/10.1002/mnfr.201700447",
      title: "Safety Aspects of the Use of Quercetin as a Dietary Supplement",
      authors: "Andres S, Pevny S, Ziegenhagen R, et al.",
      journal: "Molecular Nutrition Food Res",
      year: 2018,
      studyType: "Safety Review",
      impactNote: "Mol Nutr Food Res 安全性综述 · 槲皮素作为膳食补充剂",
      takeaway:
        "综述认为每日不超过约 1 g 槲皮素、连续 12 周以内在人体研究中总体耐受良好，但可能影响 CYP 酶及转运体介导的药物代谢，已有肾功能损害者须谨慎。"
    },
    lan_2015_berberine_meta: {
      id: "lan_2015_berberine_meta",
      doi: "10.1016/j.jep.2014.09.049",
      url: "https://doi.org/10.1016/j.jep.2014.09.049",
      title: "Meta-analysis of the effect and safety of berberine in the treatment of type 2 diabetes mellitus, hyperlipemia and hypertension",
      authors: "Lan J, Zhao Y, Dong F, et al.",
      journal: "Journal of Ethnopharmacology",
      year: 2015,
      studyType: "Meta-analysis",
      impactNote: "小檗碱代谢指标随机试验荟萃分析（含安全性）",
      takeaway:
        "纳入 27 项随机试验的荟萃分析观察到小檗碱联合生活方式干预对血糖、血脂与血压指标有一定影响，但研究质量偏低、以胃肠道不适为主要不良反应；膳食营养素不能代替药物。"
    },
    guo_2012_berberine_cyp: {
      id: "guo_2012_berberine_cyp",
      doi: "10.1007/s00228-011-1108-2",
      url: "https://doi.org/10.1007/s00228-011-1108-2",
      title: "Repeated administration of berberine inhibits cytochromes P450 in humans",
      authors: "Guo Y, Chen Y, Tan Zr, et al.",
      journal: "Eur J Clin Pharmacol",
      year: 2012,
      studyType: "Clinical PK",
      impactNote: "Eur J Clin Pharmacol 人体研究 · 小檗碱抑制 CYP450 代谢酶",
      takeaway:
        "健康受试者每日 3 次、每次 300 mg 小檗碱连续 2 周，CYP2D6、CYP2C9 与 CYP3A4 活性均受到抑制，提示与经这些酶代谢的处方药存在相互作用风险。"
    },
    moon_2021_dhb: {
      id: "moon_2021_dhb",
      doi: "10.3390/nu14010124",
      url: "https://doi.org/10.3390/nu14010124",
      title: "Absorption Kinetics of Berberine and Dihydroberberine and Their Impact on Glycemia: A Randomized, Controlled, Crossover Pilot Trial",
      authors: "Moon JM, Ratliff KM, Hagele AM, et al.",
      journal: "Nutrients",
      year: 2021,
      studyType: "RCT (Crossover Pilot)",
      impactNote: "二氢小檗碱 vs 小檗碱吸收动力学随机交叉试点研究",
      takeaway:
        "小样本交叉试验中，100–200 mg 二氢小檗碱带来的血浆小檗碱水平高于 500 mg 普通小檗碱，提示二氢形态具有更高的口服吸收效率（试点研究，样本量很小）。"
    },
    walle_2004_resveratrol: {
      id: "walle_2004_resveratrol",
      doi: "10.1124/dmd.104.000885",
      url: "https://doi.org/10.1124/dmd.104.000885",
      title: "HIGH ABSORPTION BUT VERY LOW BIOAVAILABILITY OF ORAL RESVERATROL IN HUMANS",
      authors: "Walle T, Hsieh F, DeLegge MH, et al.",
      journal: "Drug Metabolism and Disposition",
      year: 2004,
      studyType: "Clinical PK",
      impactNote: "Drug Metab Dispos 人体药代 · 白藜芦醇高吸收但低生物利用度",
      takeaway:
        "口服白藜芦醇约 75% 可被吸收，但经肠肝快速硫酸化与葡萄糖醛酸化，血中游离原形不足 1%；提示形态与剂量选择需理性看待其体外研究结论。"
    },
    barzaghi_1990_silybin_pc: {
      id: "barzaghi_1990_silybin_pc",
      doi: "10.1007/bf03190223",
      url: "https://doi.org/10.1007/bf03190223",
      title: "Pharmacokinetic studies on IdB 1016, a silybin-phosphatidylcholine complex, in healthy human subjects",
      authors: "Barzaghi N, Crema F, Gatti G, et al.",
      journal: "Eur. J. Drug Metab. Pharmacokinet.",
      year: 1990,
      studyType: "Clinical PK",
      impactNote: "水飞蓟宾-磷脂酰胆碱复合物（IdB 1016）人体药代研究",
      takeaway:
        "健康受试者中，水飞蓟宾与磷脂酰胆碱形成的植物体复合物较等量普通水飞蓟素带来明显更高的血浆水飞蓟宾浓度，为植物体高吸收形态的早期人体依据。"
    },
    harris_2013_pqq: {
      id: "harris_2013_pqq",
      doi: "10.1016/j.jnutbio.2013.07.008",
      url: "https://doi.org/10.1016/j.jnutbio.2013.07.008",
      title: "Dietary pyrroloquinoline quinone (PQQ) alters indicators of inflammation and mitochondrial-related metabolism in human subjects",
      authors: "Harris CB, Chowanadisai W, Mishchuk DO, et al.",
      journal: "The Journal of Nutritional Biochemistry",
      year: 2013,
      studyType: "Crossover Study",
      impactNote: "J Nutr Biochem 人体交叉研究 · PQQ 与线粒体相关代谢指标",
      takeaway:
        "小样本人体研究中，膳食 PQQ（约 0.2 mg/kg）可改变血浆 CRP、IL-6 等炎症指标及与线粒体代谢相关的尿液代谢物，证据规模有限（n=10）。"
    },
    proksch_2014_collagen_skin: {
      id: "proksch_2014_collagen_skin",
      doi: "10.1159/000351376",
      url: "https://doi.org/10.1159/000351376",
      title: "Oral Supplementation of Specific Collagen Peptides Has Beneficial Effects on Human Skin Physiology: A Double-Blind, Placebo-Controlled Study",
      authors: "Proksch E, Segger D, Degwert J, et al.",
      journal: "Skin Pharmacol Physiol",
      year: 2014,
      studyType: "RCT",
      impactNote: "Skin Pharmacol Physiol 随机双盲对照试验 · 特定胶原蛋白肽与皮肤生理",
      takeaway:
        "35–55 岁女性每日 2.5 g 或 5 g 特定胶原蛋白肽 8 周，皮肤弹性较安慰剂显著改善（n=69）。"
    },
    demiranda_2021_collagen_meta: {
      id: "demiranda_2021_collagen_meta",
      doi: "10.1111/ijd.15518",
      url: "https://doi.org/10.1111/ijd.15518",
      title: "Effects of hydrolyzed collagen supplementation on skin aging: a systematic review and meta‐analysis",
      authors: "de Miranda RB, Weimer P, Rossi RC",
      journal: "Int J Dermatology",
      year: 2021,
      studyType: "Meta-analysis",
      impactNote: "Int J Dermatol 系统综述与荟萃分析 · 水解胶原蛋白与皮肤老化",
      takeaway:
        "纳入 19 项随机试验（1125 名受试者）的荟萃分析显示，连续约 90 天口服水解胶原蛋白可改善皮肤含水量与弹性，部分试验存在企业资助偏倚。"
    },
    lugo_2016_uc2: {
      id: "lugo_2016_uc2",
      doi: "10.1186/s12937-016-0130-8",
      url: "https://doi.org/10.1186/s12937-016-0130-8",
      title: "Efficacy and tolerability of an undenatured type II collagen supplement in modulating knee osteoarthritis symptoms: a multicenter randomized, double-blind, placebo-controlled study",
      authors: "Lugo JP, Saiyed ZM, Lane NE",
      journal: "Nutr J",
      year: 2015,
      studyType: "RCT",
      impactNote: "Nutr J 多中心随机双盲对照试验 · 非变性 II 型胶原（UC-II）40 mg",
      takeaway:
        "膝关节骨关节炎受试者每日 40 mg 非变性 II 型胶原 180 天，WOMAC 关节评分较安慰剂及氨糖软骨素组改善（n=191）。"
    },
    shaw_2017_vitc_collagen: {
      id: "shaw_2017_vitc_collagen",
      doi: "10.3945/ajcn.116.138594",
      url: "https://doi.org/10.3945/ajcn.116.138594",
      title: "Vitamin C–enriched gelatin supplementation before intermittent activity augments collagen synthesis",
      authors: "Shaw G, Lee-Barthel A, Ross ML, et al.",
      journal: "The American Journal of Clinical Nutrition",
      year: 2017,
      studyType: "RCT (Crossover)",
      impactNote: "Am J Clin Nutr 随机交叉试验 · 维生素 C 强化明胶与胶原合成",
      takeaway:
        "运动前 1 小时摄入 15 g 明胶并配合约 48 mg 维生素 C，可使胶原合成标志物 PINP 约提升 1 倍，支撑「胶原蛋白 + 维 C」辅因子搭配（n=8）。"
    },
    kawada_2014_ha_skin: {
      id: "kawada_2014_ha_skin",
      doi: "10.1186/1475-2891-13-70",
      url: "https://doi.org/10.1186/1475-2891-13-70",
      title: "Ingested hyaluronan moisturizes dry skin",
      authors: "Kawada C, Yoshida T, Yoshida H, et al.",
      journal: "Nutr J",
      year: 2014,
      studyType: "Review + Clinical Data",
      impactNote: "Nutr J 研究综述 · 口服透明质酸与皮肤保湿",
      takeaway:
        "汇总吸收研究与随机试验数据，口服透明质酸（常见约 120 mg/日、4–6 周）在干燥肌受试者中观察到皮肤含水量改善，口服后可经肠道降解吸收并分布至皮肤。"
    },
    kim_2006_msm: {
      id: "kim_2006_msm",
      doi: "10.1016/j.joca.2005.10.003",
      url: "https://doi.org/10.1016/j.joca.2005.10.003",
      title: "Efficacy of methylsulfonylmethane (MSM) in osteoarthritis pain of the knee: a pilot clinical trial",
      authors: "Kim LS, Axelrod LJ, Howard P, et al.",
      journal: "Osteoarthritis and Cartilage",
      year: 2006,
      studyType: "RCT (Pilot)",
      impactNote: "Osteoarthritis Cartilage 随机双盲试点试验 · MSM 6 g/日",
      takeaway:
        "膝骨关节炎受试者每日 2 次、每次 3 g MSM 12 周，WOMAC 疼痛与身体功能评分较安慰剂改善（n=50），属试点规模证据。"
    },
    yu_2020_boswellia_meta: {
      id: "yu_2020_boswellia_meta",
      doi: "10.1186/s12906-020-02985-6",
      url: "https://doi.org/10.1186/s12906-020-02985-6",
      title: "Effectiveness of Boswellia and Boswellia extract for osteoarthritis patients: a systematic review and meta-analysis",
      authors: "Yu G, Xiang W, Zhang T, et al.",
      journal: "BMC Complement Med Ther",
      year: 2020,
      studyType: "Meta-analysis",
      impactNote: "BMC 系统综述与荟萃分析 · 乳香及其提取物",
      takeaway:
        "纳入 7 项随机试验（545 名受试者）的荟萃分析显示，乳香提取物可改善骨关节炎受试者的疼痛、僵硬与功能评分，安全性良好，证据质量中等。"
    },
    perezguisado_2010_citrulline: {
      id: "perezguisado_2010_citrulline",
      doi: "10.1519/JSC.0b013e3181cb28e0",
      url: "https://doi.org/10.1519/JSC.0b013e3181cb28e0",
      title: "Citrulline Malate Enhances Athletic Anaerobic Performance and Relieves Muscle Soreness",
      authors: "Pérez-Guisado J, Jakeman PM",
      journal: "Journal of Strength and Conditioning Research",
      year: 2010,
      studyType: "RCT (Crossover)",
      impactNote: "J Strength Cond Res 随机交叉试验 · 瓜氨酸苹果酸 8 g 与力量训练",
      takeaway:
        "训练前 1 小时摄入 8 g 瓜氨酸苹果酸，卧推重复次数增加、训练后 24 与 48 小时肌肉酸痛减轻（n=41）。"
    },
    ried_2013_aged_garlic: {
      id: "ried_2013_aged_garlic",
      doi: "10.1038/ejcn.2012.178",
      url: "https://doi.org/10.1038/ejcn.2012.178",
      title: "Aged garlic extract reduces blood pressure in hypertensives: a dose–response trial",
      authors: "Ried K, Frank OR, Stocks NP",
      journal: "Eur J Clin Nutr",
      year: 2013,
      studyType: "RCT (Dose-Response)",
      impactNote: "Eur J Clin Nutr 剂量-反应随机试验 · 陈年大蒜提取物",
      takeaway:
        "血压未控制受试者服用 240–960 mg/日陈年大蒜提取物 12 周，960 mg 组收缩压较安慰剂平均低约 11.8 mmHg；该结果仅供营养研究参考，膳食营养素不能代替药物。"
    },
    macan_2006_garlic_warfarin: {
      id: "macan_2006_garlic_warfarin",
      doi: "10.1093/jn/136.3.793S",
      url: "https://doi.org/10.1093/jn/136.3.793S",
      title: "Aged Garlic Extract May Be Safe for Patients on Warfarin Therapy",
      authors: "Macan H, Uykimpang R, Alconcel M, et al.",
      journal: "The Journal of Nutrition",
      year: 2006,
      studyType: "RCT (Pilot)",
      impactNote: "J Nutr 随机双盲试点研究 · 陈年大蒜提取物与华法林",
      takeaway:
        "服用华法林的受试者合用陈年大蒜提取物 12 周未见出血事件或 INR 明显异常，但样本量小；其他高蒜素/生蒜制剂对血小板的影响不可等同，合用前须告知医生。"
    },
    anglee_2001_periop_jama: {
      id: "anglee_2001_periop_jama",
      doi: "10.1001/jama.286.2.208",
      url: "https://doi.org/10.1001/jama.286.2.208",
      title: "Herbal Medicines and Perioperative Care",
      authors: "Ang-Lee MK",
      journal: "JAMA",
      year: 2001,
      studyType: "Review",
      impactNote: "JAMA 权威综述 · 草本补充剂与围手术期管理",
      takeaway:
        "综述指出大蒜、银杏、人参等常用草本补充剂可能增加围手术期出血或影响麻醉药物代谢，建议术前主动告知并按成分提前停用（如大蒜至少 7 天）。"
    },
    akintoye_2018_fishoil_periop: {
      id: "akintoye_2018_fishoil_periop",
      doi: "10.1161/CIRCOUTCOMES.118.004584",
      url: "https://doi.org/10.1161/CIRCOUTCOMES.118.004584",
      title: "Fish Oil and Perioperative Bleeding",
      authors: "Akintoye E, Sethi P, Harris WS, et al.",
      journal: "Circ: Cardiovascular Quality and Outcomes",
      year: 2018,
      studyType: "RCT (Secondary)",
      impactNote: "Circulation 子刊 · OPERA 随机试验围手术期鱼油与出血",
      takeaway:
        "OPERA 试验 1516 名心脏手术患者中，围手术期高剂量鱼油未增加出血风险；但不同人群与剂量情形下仍建议术前向外科与麻醉医生如实报告全部补充剂。"
    },
    langsjoen_2014_ubiquinol: {
      id: "langsjoen_2014_ubiquinol",
      doi: "10.1002/cpdd.73",
      url: "https://doi.org/10.1002/cpdd.73",
      title: "Comparison study of plasma coenzyme Q 10 levels in healthy subjects supplemented with ubiquinol versus ubiquinone",
      authors: "Langsjoen PH, Langsjoen AM",
      journal: "Clinical Pharm in Drug Dev",
      year: 2014,
      studyType: "Comparative PK",
      impactNote: "还原型泛醇 vs 氧化型泛醌血浆水平对比研究",
      takeaway:
        "健康受试者分别服用同剂量还原型泛醇与氧化型泛醌 4 周，泛醇组血浆 CoQ10 升幅明显高于泛醌组；样本量较小，制剂工艺对吸收同样有重要影响。"
    },
    cuomo_2011_meriva: {
      id: "cuomo_2011_meriva",
      doi: "10.1021/np1007262",
      url: "https://doi.org/10.1021/np1007262",
      title: "Comparative Absorption of a Standardized Curcuminoid Mixture and Its Lecithin Formulation",
      authors: "Cuomo J, Appendino G, Dern AS, et al.",
      journal: "J. Nat. Prod.",
      year: 2011,
      studyType: "Crossover PK",
      impactNote: "J Nat Prod 人体交叉研究 · Meriva 磷脂复合姜黄素吸收对比",
      takeaway:
        "卵磷脂复合姜黄素（Meriva）的人体总姜黄素类吸收约为同剂量未配方姜黄素提取物的 29 倍，且无需依赖黑胡椒碱增效。"
    },
    atbc_1994_nejm: {
      id: "atbc_1994_nejm",
      doi: "10.1056/NEJM199404143301501",
      url: "https://doi.org/10.1056/NEJM199404143301501",
      title: "The Effect of Vitamin E and Beta Carotene on the Incidence of Lung Cancer and Other Cancers in Male Smokers",
      authors: "The Alpha-Tocopherol, Beta Carotene Study Group",
      journal: "N Engl J Med",
      year: 1994,
      studyType: "RCT",
      impactNote: "NEJM · ATBC 29,133 名男性吸烟者大型随机试验",
      takeaway:
        "男性吸烟者每日补充 20 mg 合成 β-胡萝卜素 5–8 年，肺癌发生率反而升高约 18%、总死亡率升高约 8%；吸烟人群应避免长期大剂量 β-胡萝卜素补充剂。"
    },
    omenn_1996_caret_nejm: {
      id: "omenn_1996_caret_nejm",
      doi: "10.1056/NEJM199605023341802",
      url: "https://doi.org/10.1056/NEJM199605023341802",
      title: "Effects of a Combination of Beta Carotene and Vitamin A on Lung Cancer and Cardiovascular Disease",
      authors: "Omenn GS, Goodman GE, Thornquist MD, et al.",
      journal: "N Engl J Med",
      year: 1996,
      studyType: "RCT",
      impactNote: "NEJM · CARET 吸烟与石棉暴露人群大型随机试验",
      takeaway:
        "每日 30 mg β-胡萝卜素 + 25000 IU 视黄醇棕榈酸酯使吸烟及石棉暴露人群肺癌发生率升高约 28%，试验因风险信号提前终止；视黄醇与 β-胡萝卜素须分别核算上限。"
    },
    frame_2019_biotin_troponin: {
      id: "frame_2019_biotin_troponin",
      doi: "10.1093/ajcp/aqy172",
      url: "https://doi.org/10.1093/ajcp/aqy172",
      title: "Susceptibility of Cardiac Troponin Assays to Biotin Interference",
      authors: "Frame IJ, Joshi PH, Mwangi C, et al.",
      journal: "American Journal of Clinical Pathology",
      year: 2019,
      studyType: "Analytical Study",
      impactNote: "Am J Clin Pathol 检验学研究 · 心肌肌钙蛋白试剂的生物素干扰",
      takeaway:
        "对多款心肌肌钙蛋白检测平台的评估显示，部分基于链霉亲和素-生物素原理的试剂在高浓度生物素下出现负向干扰，可能造成结果假性偏低；与美国 FDA 2017 安全警示相互印证。"
    },
    antonio_2021_creatine_issn: {
      id: "antonio_2021_creatine_issn",
      doi: "10.1186/s12970-021-00412-w",
      url: "https://doi.org/10.1186/s12970-021-00412-w",
      title: "Common questions and misconceptions about creatine supplementation: what does the scientific evidence really show?",
      authors: "Antonio J, Candow DG, Forbes SC, et al.",
      journal: "Journal of the International Society of Sports Nutrition",
      year: 2021,
      studyType: "Review (ISSN)",
      impactNote: "JISSN 共识综述 · 肌酸常见疑问与误区的证据梳理",
      takeaway:
        "国际运动营养学会专家组综述认为：健康人群常规剂量肌酸未见肾损伤证据，肌酸不是合成类固醇，致脱发的证据薄弱，女性与老年人同样适用。"
    },
    chew_2022_areds2_10y: {
      id: "chew_2022_areds2_10y",
      doi: "10.1001/jamaophthalmol.2022.1640",
      url: "https://doi.org/10.1001/jamaophthalmol.2022.1640",
      title: "Long-term Outcomes of Adding Lutein/Zeaxanthin and ω-3 Fatty Acids to the AREDS Supplements on Age-Related Macular Degeneration Progression",
      authors: "Chew EY, Clemons TE, Agrón E, et al.",
      journal: "JAMA Ophthalmol",
      year: 2022,
      studyType: "RCT (Long-term Follow-up)",
      impactNote: "JAMA Ophthalmol · AREDS2 第 28 号报告 10 年随访",
      takeaway:
        "AREDS2 约 10 年随访显示，以叶黄素/玉米黄质替代 β-胡萝卜素的配方与较低的晚期黄斑变性进展风险相关，而 β-胡萝卜素组曾吸烟者肺癌风险约翻倍；适用人群为中期黄斑变性患者。"
    },
    kumar_2021_glynac_ctm: {
      id: "kumar_2021_glynac_ctm",
      doi: "10.1002/ctm2.372",
      url: "https://doi.org/10.1002/ctm2.372",
      title: "Glycine and N‐acetylcysteine (GlyNAC) supplementation in older adults improves glutathione deficiency, oxidative stress, mitochondrial dysfunction, inflammation, insulin resistance, endothelial dysfunction, genotoxicity, muscle strength, and cognition: Results of a pilot clinical trial",
      authors: "Kumar P, Liu C, Hsu JW, et al.",
      journal: "Clinical & Translational Med",
      year: 2021,
      studyType: "Clinical Trial (Pilot)",
      impactNote: "Clin Transl Med · Baylor 团队 GlyNAC 老年人试点临床试验",
      takeaway:
        "8 名老年受试者补充甘氨酸 + NAC 24 周，红细胞谷胱甘肽缺乏、氧化应激与线粒体功能等多项指标改善，停用 12 周后获益回落；属小样本开放试点，后续以随机试验验证。"
    },
    yamadera_2007_glycine_sleep: {
      id: "yamadera_2007_glycine_sleep",
      doi: "10.1111/j.1479-8425.2007.00262.x",
      url: "https://doi.org/10.1111/j.1479-8425.2007.00262.x",
      title: "Glycine ingestion improves subjective sleep quality in human volunteers, correlating with polysomnographic changes",
      authors: "YAMADERA W, INAGAWA K, CHIBA S, et al.",
      journal: "Sleep and Biological Rhythms",
      year: 2007,
      studyType: "Crossover Trial",
      impactNote: "Sleep Biol Rhythms 人体交叉试验 · 睡前 3 g 甘氨酸与睡眠质量",
      takeaway:
        "睡前摄入 3 g 甘氨酸可改善主观睡眠质量，并伴随多导睡眠图上入睡潜伏期缩短、更快进入慢波睡眠（小样本）。"
    },
    singh_2023_taurine_science: {
      id: "singh_2023_taurine_science",
      doi: "10.1126/science.abn9257",
      url: "https://doi.org/10.1126/science.abn9257",
      title: "Taurine deficiency as a driver of aging",
      authors: "Singh P, Gollapalli K, Mangiola S, et al.",
      journal: "Science",
      year: 2023,
      studyType: "Mechanistic + Animal",
      impactNote: "Science 2023 · 牛磺酸缺乏作为衰老驱动因素",
      takeaway:
        "血液牛磺酸水平随年龄下降；在小鼠中补充牛磺酸延长健康寿命与中位寿命约 10%–12%，猴子中改善多项健康指标，人群研究呈相关性；尚需人体随机试验验证。"
    },
    shahmirzadi_2020_caakg: {
      id: "shahmirzadi_2020_caakg",
      doi: "10.1016/j.cmet.2020.08.004",
      url: "https://doi.org/10.1016/j.cmet.2020.08.004",
      title: "Alpha-Ketoglutarate, an Endogenous Metabolite, Extends Lifespan and Compresses Morbidity in Aging Mice",
      authors: "Asadi Shahmirzadi A, Edgar D, Liao CY, et al.",
      journal: "Cell Metabolism",
      year: 2020,
      studyType: "Animal Study",
      impactNote: "Cell Metabolism · Ca-AKG 延长中年小鼠寿命并压缩衰弱期",
      takeaway:
        "中年小鼠饮食中添加 α-酮戊二酸钙（Ca-AKG）可延长寿命并缩短衰弱发病期，雌鼠效应更明显；该结论来自动物研究，尚无人体寿命终点证据。"
    },
    halliwell_2018_ergo: {
      id: "halliwell_2018_ergo",
      doi: "10.1002/1873-3468.13123",
      url: "https://doi.org/10.1002/1873-3468.13123",
      title: "Ergothioneine – a diet‐derived antioxidant with therapeutic potential",
      authors: "Halliwell B, Cheah IK, Tang RMY",
      journal: "FEBS Letters",
      year: 2018,
      studyType: "Review",
      impactNote: "FEBS Letters 综述 · 麦角硫因的膳食来源抗氧化机制",
      takeaway:
        "麦角硫因经专用转运体 OCTN1 被人体主动吸收并在组织中蓄积，具有细胞保护与抗氧化潜力；目前人体干预证据仍有限，多为机制与观察性研究。"
    },
    erland_2017_melatonin_content: {
      id: "erland_2017_melatonin_content",
      doi: "10.5664/jcsm.6462",
      url: "https://doi.org/10.5664/jcsm.6462",
      title: "Melatonin Natural Health Products and Supplements: Presence of Serotonin and Significant Variability of Melatonin Content",
      authors: "Erland LAE, Saxena PK",
      journal: "J Clin Sleep Med",
      year: 2017,
      studyType: "Analytical Study",
      impactNote: "J Clin Sleep Med 实测 · 市售褪黑素产品含量偏差",
      takeaway:
        "对 31 款褪黑素产品的检测发现实际含量相对标示值在 -83% 至 +478% 之间波动，约 26% 检出血清素；提示优先选择批次质控透明的低剂量产品。"
    },
    manson_2019_vital_o3: {
      id: "manson_2019_vital_o3",
      doi: "10.1056/NEJMoa1811403",
      url: "https://doi.org/10.1056/NEJMoa1811403",
      title: "Marine n−3 Fatty Acids and Prevention of Cardiovascular Disease and Cancer",
      authors: "Manson JE, Cook NR, Lee IM, et al.",
      journal: "N Engl J Med",
      year: 2019,
      studyType: "RCT",
      impactNote: "NEJM · VITAL 25,871 人大型随机试验（鱼油分支）",
      takeaway:
        "每日 1 g 海洋 Omega-3（约 460 mg EPA + 380 mg DHA）约 5 年未降低主要心血管事件与癌症的主要终点发生率，次要终点心肌梗死有降低信号；提示膳食鱼油不应夸大预期。"
    },
    gencer_2021_o3_af: {
      id: "gencer_2021_o3_af",
      doi: "10.1161/CIRCULATIONAHA.121.055654",
      url: "https://doi.org/10.1161/CIRCULATIONAHA.121.055654",
      title: "Effect of Long-Term Marine ɷ-3 Fatty Acids Supplementation on the Risk of Atrial Fibrillation in Randomized Controlled Trials of Cardiovascular Outcomes: A Systematic Review and Meta-Analysis",
      authors: "Gencer B, Djousse L, Al-Ramady OT, et al.",
      journal: "Circulation",
      year: 2021,
      studyType: "Meta-analysis",
      impactNote: "Circulation 荟萃分析 · 长期海洋 Omega-3 与房颤风险",
      takeaway:
        "心血管结局随机试验荟萃分析显示，Omega-3 补充与房颤风险升高相关（总体 HR 约 1.25），每日 >1 g 时风险更明显（HR 约 1.49）；高剂量鱼油使用者宜留意心律变化。"
    },
    klein_2011_select_jama: {
      id: "klein_2011_select_jama",
      doi: "10.1001/jama.2011.1437",
      url: "https://doi.org/10.1001/jama.2011.1437",
      title: "Vitamin E and the Risk of Prostate Cancer",
      authors: "Klein EA, Thompson IM, Tangen CM, et al.",
      journal: "JAMA",
      year: 2011,
      studyType: "RCT",
      impactNote: "JAMA · SELECT 大型随机试验长期随访",
      takeaway:
        "健康男性每日补充 400 IU 合成 dl-α-生育酚，前列腺癌风险较安慰剂升高约 17%；提示高剂量单一合成维生素 E 不宜长期盲目使用。"
    },
    wegmuller_2014_zinc_forms: {
      id: "wegmuller_2014_zinc_forms",
      doi: "10.3945/jn.113.181487",
      url: "https://doi.org/10.3945/jn.113.181487",
      title: "Zinc Absorption by Young Adults from Supplemental Zinc Citrate Is Comparable with That from Zinc Gluconate and Higher than from Zinc Oxide",
      authors: "Wegmüller R, Tay F, Zeder C, et al.",
      journal: "The Journal of Nutrition",
      year: 2014,
      studyType: "Isotope Absorption Study",
      impactNote: "J Nutr 双同位素吸收研究 · 不同锌盐形态吸收率对比",
      takeaway:
        "年轻成人中柠檬酸锌与葡萄糖酸锌的分数吸收率相当（约 61%），均高于氧化锌（约 50%），为锌形态优选提供量化依据。"
    },
    schurgers_2007_mk7: {
      id: "schurgers_2007_mk7",
      doi: "10.1182/blood-2006-08-040709",
      url: "https://doi.org/10.1182/blood-2006-08-040709",
      title: "Vitamin K–containing dietary supplements: comparison of synthetic vitamin K1 and natto-derived menaquinone-7",
      authors: "Schurgers LJ, Teunissen KJF, Hamulyák K, et al.",
      journal: "Blood",
      year: 2007,
      studyType: "Clinical PK",
      impactNote: "Blood 人体研究 · 纳豆源 MK-7 与合成维生素 K1 对比",
      takeaway:
        "MK-7 的血浆半衰期约 3 天，远长于维生素 K1，长期服用可获得更稳定的血药水平与更充分的骨钙素羧化；同时提示服用维 K 拮抗剂者低剂量 MK-7 也可能影响 INR。"
    },
    knapen_2013_mk7_bone: {
      id: "knapen_2013_mk7_bone",
      doi: "10.1007/s00198-013-2325-6",
      url: "https://doi.org/10.1007/s00198-013-2325-6",
      title: "Three-year low-dose menaquinone-7 supplementation helps decrease bone loss in healthy postmenopausal women",
      authors: "Knapen MHJ, Drummen NE, Smit E, et al.",
      journal: "Osteoporos Int",
      year: 2013,
      studyType: "RCT",
      impactNote: "Osteoporos Int 3 年随机对照试验 · 低剂量 MK-7 与骨密度",
      takeaway:
        "健康绝经后女性每日 180 mcg MK-7 连续 3 年，腰椎与股骨颈年龄相关骨密度下降幅度较安慰剂减小，骨强度指标改善（n=244）。"
    },
    efsa_2023_vitd_ul: {
      id: "efsa_2023_vitd_ul",
      doi: "10.2903/j.efsa.2023.8145",
      url: "https://doi.org/10.2903/j.efsa.2023.8145",
      title: "Scientific opinion on the tolerable upper intake level for vitamin D, including the derivation of a conversion factor for calcidiol monohydrate",
      authors: "EFSA Panel on Nutrition, Novel Foods and Food Allergens (NDA)",
      journal: "EFSA Journal",
      year: 2023,
      studyType: "Authority Opinion",
      impactNote: "EFSA 2023 官方科学意见 · 维生素 D 可耐受上限",
      takeaway:
        "EFSA 2023 年重新评估后维持成人（含孕哺期）维生素 D 每日可耐受摄入上限 100 μg（4000 IU），11–17 岁同为 100 μg；与中国 DRIs 2023 成人 UL 2000 IU 口径不同，本站按双口径提示。"
    },
    campbell_1992_fe_t4: {
      id: "campbell_1992_fe_t4",
      doi: "10.7326/0003-4819-117-12-1010",
      url: "https://doi.org/10.7326/0003-4819-117-12-1010",
      title: "Ferrous Sulfate Reduces Thyroxine Efficacy in Patients with Hypothyroidism",
      authors: "Campbell NRC, Hasinoff BB, Stalts H, et al.",
      journal: "Ann Intern Med",
      year: 1992,
      studyType: "Clinical Study",
      impactNote: "Ann Intern Med 临床研究 · 硫酸亚铁降低甲状腺素吸收与药物作用",
      takeaway:
        "甲减患者将 300 mg 硫酸亚铁与左甲状腺素同服 12 周，TSH 明显升高，提示铁剂会在肠道络合甲状腺素；两者须间隔至少 4 小时。"
    },
    singh_2000_ca_t4_jama: {
      id: "singh_2000_ca_t4_jama",
      doi: "10.1001/jama.283.21.2822",
      url: "https://doi.org/10.1001/jama.283.21.2822",
      title: "Effect of Calcium Carbonate on the Absorption of Levothyroxine",
      authors: "Singh N",
      journal: "JAMA",
      year: 2000,
      studyType: "Clinical Study",
      impactNote: "JAMA 临床研究 · 碳酸钙降低左甲状腺素吸收",
      takeaway:
        "甲减患者每日同服 1200 mg 元素钙（碳酸钙）3 个月，游离 T4 下降、TSH 上升，停用后恢复；建议钙剂与左甲状腺素间隔至少 4 小时。"
    },
    martino_2001_amiodarone: {
      id: "martino_2001_amiodarone",
      doi: "10.1210/edrv.22.2.0427",
      url: "https://doi.org/10.1210/edrv.22.2.0427",
      title: "The Effects of Amiodarone on the Thyroid",
      authors: "Martino E, Bartalena L, Bogazzi F, et al.",
      journal: "Endocrine Reviews",
      year: 2001,
      studyType: "Review",
      impactNote: "Endocrine Reviews 权威综述 · 胺碘酮对甲状腺的影响",
      takeaway:
        "胺碘酮分子含碘约 37%，常规剂量即可带来远超日常需要量的碘负荷，可诱发甲状腺功能减退或亢进；服用期间不宜再自行叠加含碘补剂或高碘海藻制品。"
    },
    jaffe_1975_vitc_fobt: {
      id: "jaffe_1975_vitc_fobt",
      doi: "10.7326/0003-4819-83-6-824",
      url: "https://doi.org/10.7326/0003-4819-83-6-824",
      title: "False-Negative Stool Occult Blood Tests Caused by Ingestion of Ascorbic Acid (Vitamin C)",
      authors: "JAFFE RM, KASTEN B, YOUNG DS, et al.",
      journal: "Ann Intern Med",
      year: 1975,
      studyType: "Clinical Report",
      impactNote: "Ann Intern Med 临床报告 · 维生素 C 致便隐血试验假阴性",
      takeaway:
        "摄入较大剂量维生素 C 可干扰愈创木脂法便隐血检测，造成假阴性结果；拟行便隐血筛查前应按检验科要求暂停大剂量维生素 C。"
    },
    volak_2008_curcumin_cyp: {
      id: "volak_2008_curcumin_cyp",
      doi: "10.1124/dmd.108.020552",
      url: "https://doi.org/10.1124/dmd.108.020552",
      title: "Curcuminoids Inhibit Multiple Human Cytochromes P450, UDP-Glucuronosyltransferase, and Sulfotransferase Enzymes, whereas Piperine Is a Relatively Selective CYP3A4 Inhibitor",
      authors: "Volak LP, Ghirmai S, Cashman JR, et al.",
      journal: "Drug Metabolism and Disposition",
      year: 2008,
      studyType: "In Vitro",
      impactNote: "Drug Metab Dispos 体外研究 · 姜黄素类与胡椒碱对药物代谢酶的抑制",
      takeaway:
        "姜黄素类可抑制 CYP3A4、CYP2C9 等多种细胞色素 P450 及结合代谢酶，胡椒碱则是相对选择性的 CYP3A4 抑制剂；服用窄治疗窗处方药者应审慎合用高吸收姜黄素或含胡椒碱产品。"
    },
    bjelakovic_2012_antiox_cochrane: {
      id: "bjelakovic_2012_antiox_cochrane",
      doi: "10.1002/14651858.CD007176.pub2",
      url: "https://doi.org/10.1002/14651858.CD007176.pub2",
      title: "Antioxidant supplements for prevention of mortality in healthy participants and patients with various diseases",
      authors: "Bjelakovic G, Nikolova D, Gluud LL, et al.",
      journal: "Cochrane Database of Systematic Reviews",
      year: 2012,
      studyType: "Cochrane Review",
      impactNote: "Cochrane 系统综述 · 抗氧化补充剂与全因死亡率",
      takeaway:
        "纳入 78 项随机试验的 Cochrane 综述显示，β-胡萝卜素、维生素 E 及较高剂量维生素 A 补充可能增加全因死亡率，维生素 C 与硒未见明确影响；提示抗氧化剂并非越多越好。"
    },
    montgomery_2003_alcar: {
      id: "montgomery_2003_alcar",
      doi: "10.1097/00004850-200303000-00001",
      url: "https://doi.org/10.1097/00004850-200303000-00001",
      title: "Meta-analysis of double blind randomized controlled clinical trials of acetyl-L-carnitine versus placebo in the treatment of mild cognitive impairment and mild Alzheimer??s disease",
      authors: "Montgomery SA, Thal LJ, Amrein R",
      journal: "International Clinical Psychopharmacology",
      year: 2003,
      studyType: "Meta-analysis",
      impactNote: "Int Clin Psychopharmacol 荟萃分析 · 乙酰左旋肉碱与轻度认知减退",
      takeaway:
        "对双盲随机试验的荟萃分析显示，乙酰左旋肉碱在轻度认知障碍及早期认知减退受试者中，临床总体评估与量表评分较安慰剂有一定改善，效应量中等偏小。"
    },
    henderson_2002_sjw: {
      id: "henderson_2002_sjw",
      doi: "10.1046/j.1365-2125.2002.01683.x",
      url: "https://doi.org/10.1046/j.1365-2125.2002.01683.x",
      title: "St John's wort ( Hypericum perforatum ): drug interactions and clinical outcomes",
      authors: "Henderson L, Yue QY, Bergquist C, et al.",
      journal: "Brit J Clinical Pharma",
      year: 2002,
      studyType: "Review",
      impactNote: "Br J Clin Pharmacol 经典临床综述 · 圣约翰草强诱导 CYP3A4/P-gp 与严重药物交互",
      takeaway:
        "圣约翰草强效诱导 CYP3A4 与 P-糖蛋白，可使环孢素、他克莫司、华法林、部分他汀及口服避孕药等血药浓度显著下降甚至失效，与 SSRI/SNRI/MAOI 合用亦存在血清素综合征风险。"
    },
    knudsen_2008_glucosamine_warfarin: {
      id: "knudsen_2008_glucosamine_warfarin",
      doi: "10.1592/phco.28.4.540",
      url: "https://doi.org/10.1592/phco.28.4.540",
      title: "Potential Glucosamine‐Warfarin Interaction Resulting in Increased International Normalized Ratio: Case Report and Review of the Literature and MedWatch Database",
      authors: "Knudsen JF, Sokol GH",
      journal: "Pharmacotherapy",
      year: 2008,
      studyType: "Review",
      impactNote: "Pharmacotherapy 综述 · 氨基葡萄糖（常配软骨素）与华法林致 INR 升高警示",
      takeaway:
        "汇总病例与 FDA MedWatch 监测报告指出，氨基葡萄糖（单独或与硫酸软骨素复配）与华法林合用可引起 INR 升高与出血风险；合用或调整前必须咨询抗凝门诊医生并复查 INR。"
    },
    hill_2014_probiotic_isapp: {
      id: "hill_2014_probiotic_isapp",
      doi: "10.1038/nrgastro.2014.66",
      url: "https://doi.org/10.1038/nrgastro.2014.66",
      title: "The International Scientific Association for Probiotics and Prebiotics consensus statement on the scope and appropriate use of the term probiotic",
      authors: "Hill C, Guarner F, Reid G, et al.",
      journal: "Nat Rev Gastroenterol Hepatol",
      year: 2014,
      studyType: "Consensus",
      impactNote: "Nat Rev Gastroenterol Hepatol · ISAPP 国际益生菌与益生元科学协会共识声明",
      takeaway:
        "ISAPP 专家共识界定益生菌应以明确菌株编号与足量活菌数（CFU）为依据，不同菌株（如鼠李糖乳杆菌 LGG、布拉氏酵母菌、双歧杆菌、芽孢杆菌）的作用具菌株特异性。"
    },
    gibson_2017_prebiotic_isapp: {
      id: "gibson_2017_prebiotic_isapp",
      doi: "10.1038/nrgastro.2017.75",
      url: "https://doi.org/10.1038/nrgastro.2017.75",
      title: "Expert consensus document: The International Scientific Association for Probiotics and Prebiotics (ISAPP) consensus statement on the definition and scope of prebiotics",
      authors: "Gibson GR, Hutkins R, Sanders ME, et al.",
      journal: "Nat Rev Gastroenterol Hepatol",
      year: 2017,
      studyType: "Consensus",
      impactNote: "Nat Rev Gastroenterol Hepatol · ISAPP 益生元定义与作用范围专家共识",
      takeaway:
        "ISAPP 共识将益生元界定为能被宿主菌群选择性利用并产生健康获益的底物（如菊粉、低聚果糖 FOS、低聚木糖 XOS、低聚半乳糖 GOS），可支持短链脂肪酸（如丁酸）生成。"
    },
    abbasi_2024_glutamine_gut: {
      id: "abbasi_2024_glutamine_gut",
      doi: "10.1007/s00726-024-03420-7",
      url: "https://doi.org/10.1007/s00726-024-03420-7",
      title: "A systematic review and meta-analysis of clinical trials on the effects of glutamine supplementation on gut permeability in adults",
      authors: "Abbasi F, Haghighat Lari MM, Khosravi GR, et al.",
      journal: "Amino Acids",
      year: 2024,
      studyType: "Meta-analysis",
      impactNote: "Amino Acids 2024 荟萃分析 · 成人谷氨酰胺补充与肠道通透性指标",
      takeaway:
        "系统综述与荟萃分析显示，特定剂量与干预时长下的口服谷氨酰胺在部分成人亚组中可影响肠道通透性指标，但总体结果存在异质性，对普通健康人群的证据有限。"
    },
    saunders_2017_beta_alanine: {
      id: "saunders_2017_beta_alanine",
      doi: "10.1136/bjsports-2016-096396",
      url: "https://doi.org/10.1136/bjsports-2016-096396",
      title: "β-alanine supplementation to improve exercise capacity and performance: a systematic review and meta-analysis",
      authors: "Saunders B, Elliott-Sale K, Artioli GG, et al.",
      journal: "Br J Sports Med",
      year: 2017,
      studyType: "Meta-analysis",
      impactNote: "Br J Sports Med 荟萃分析 · β-丙氨酸与运动耐力及运动表现",
      takeaway:
        "纳入 40 项研究的荟萃分析显示，β-丙氨酸补充（通过提升肌肉肌肽缓冲能力）对持续约 30 秒至 10 分钟的高强度耐力运动表现具有明确增益，常见不良反应为短暂皮肤刺麻感。"
    },
    hill_2021_tart_cherry: {
      id: "hill_2021_tart_cherry",
      doi: "10.1123/ijsnem.2020-0145",
      url: "https://doi.org/10.1123/ijsnem.2020-0145",
      title: "Tart Cherry Supplementation and Recovery From Strenuous Exercise: A Systematic Review and Meta-Analysis",
      authors: "Hill JA, Keane KM, Quinlan R, et al.",
      journal: "International Journal of Sport Nutrition and Exercise Metabolism",
      year: 2021,
      studyType: "Meta-analysis",
      impactNote: "IJSNEM 荟萃分析 · 酸樱桃提取物与大强度训练后恢复",
      takeaway:
        "系统综述与荟萃分析显示，在大强度运动前后连续数日补充酸樱桃浓缩制品，可小幅加快肌力与爆发力恢复并减轻部分延迟性肌肉酸痛与炎症标志物，样本量中等。"
    },
    mcknight_2012_lithium_lancet: {
      id: "mcknight_2012_lithium_lancet",
      doi: "10.1016/S0140-6736(11)61516-X",
      pmid: "22265699",
      url: "https://doi.org/10.1016/S0140-6736(11)61516-X",
      title: "Lithium toxicity profile: a systematic review and meta-analysis",
      authors: "McKnight RF, Adida M, Budge K, et al.",
      journal: "The Lancet",
      year: 2012,
      studyType: "Meta-analysis",
      impactNote: "The Lancet 系统综述与荟萃分析 · 锂盐与甲状腺及肾脏安全谱（针对处方锂盐剂量，供区分风险边界参考）",
      takeaway:
        "汇总 385 项研究显示，处方锂盐与甲状腺功能减退（OR 约 5.78）及肾浓缩功能变化相关；市售乳清酸锂为微量膳食锂补剂，剂量远低于处方碳酸锂且绝不能替代处方药，但甲状腺/肾脏用药者使用前仍宜咨询医生。"
    },
    mckenney_1994_niacin_jama: {
      id: "mckenney_1994_niacin_jama",
      doi: "10.1001/jama.1994.03510330050033",
      pmid: "8107268",
      url: "https://doi.org/10.1001/jama.1994.03510330050033",
      title: "A Comparison of the Efficacy and Toxic Effects of Sustained- vs Immediate-Release Niacin in Hypercholesterolemic Patients",
      authors: "McKenney JM",
      journal: "JAMA",
      year: 1994,
      studyType: "RCT",
      impactNote: "JAMA 经典随机对照试验 · 缓释烟酸肝转氨酶升高与肝毒性显著高于速释烟酸",
      takeaway:
        "随机对比速释烟酸与缓释烟酸发现，缓释烟酸组高达 52%（12/23）受试者出现肝毒性（转氨酶升至正常上限 3 倍以上伴症状），而速释组为 0%；提示缓释烟酸经非酰胺化/酰胺化代谢路径转变存在明显肝负荷风险。"
    },
    mackay_2012_niacin_forms: {
      id: "mackay_2012_niacin_forms",
      doi: "10.1111/j.1753-4887.2012.00479.x",
      pmid: "22646128",
      url: "https://doi.org/10.1111/j.1753-4887.2012.00479.x",
      title: "Niacin: chemical forms, bioavailability, and health effects",
      authors: "MacKay D, Hathcock J, Guarneri E",
      journal: "Nutrition Reviews",
      year: 2012,
      studyType: "Review",
      impactNote: "Nutrition Reviews 权威综述 · 全面对比烟酸、烟酰胺、缓释烟酸与肌醇六烟酸酯生物利用度与安全性",
      takeaway:
        "综述指出肌醇六烟酸酯（无潮红烟酸）游离烟酸释放慢且波动、血药水平远低于烟酸，缓释烟酸肝转氨酶升高风险突出；日常补充维生素 B3 优先温和的常规剂量烟酰胺。"
    },
    keenan_2013_ihn: {
      id: "keenan_2013_ihn",
      doi: "10.1016/j.jacl.2012.10.004",
      pmid: "23351578",
      url: "https://doi.org/10.1016/j.jacl.2012.10.004",
      title: "Wax-matrix extended-release niacin vs inositol hexanicotinate: A comparison of wax-matrix, extended-release niacin to inositol hexanicotinate “no-flush” niacin in persons with mild to moderate dyslipidemia",
      authors: "Keenan JM",
      journal: "Journal of Clinical Lipidology",
      year: 2013,
      studyType: "RCT",
      impactNote: "J Clin Lipidol 随机对照试验 · 评估肌醇六烟酸酯（无潮红烟酸）实际血药暴露与临床表现",
      takeaway:
        "随机试验显示 1500 mg/日肌醇六烟酸酯（无潮红烟酸）在血浆烟酸暴露及血脂指标方面均未优于安慰剂，说明“无潮红”主要源于游离烟酸水解吸收极少，且高剂量制剂仍需关注肝酶安全监测。"
    },
    efsa_2018_egcg_liver: {
      id: "efsa_2018_egcg_liver",
      doi: "10.2903/j.efsa.2018.5239",
      pmid: "32625874",
      url: "https://doi.org/10.2903/j.efsa.2018.5239",
      title: "Scientific opinion on the safety of green tea catechins",
      authors: "EFSA Panel on Food Additives and Nutrient Sources added to Food (ANS)",
      journal: "EFSA Journal",
      year: 2018,
      studyType: "Authority Opinion",
      impactNote: "EFSA 2018 官方科学意见 · 绿茶提取物儿茶素（EGCG）每日 >=800 mg 的肝转氨酶升高风险",
      takeaway:
        "EFSA 评估指出，常规泡茶摄入的绿茶儿茶素总体安全，但膳食补充剂中每日摄入 >=800 mg EGCG 在多项干预试验中伴随肝转氨酶升高，且空腹单次大剂量风险更高，肝功偏弱者应避开高剂量 EGCG 补剂。"
    },
    thomas_2013_vitc_stones: {
      id: "thomas_2013_vitc_stones",
      doi: "10.1001/jamainternmed.2013.2296",
      pmid: "23381591",
      url: "https://doi.org/10.1001/jamainternmed.2013.2296",
      title: "Ascorbic Acid Supplements and Kidney Stone Incidence Among Men: A Prospective Study",
      authors: "Thomas LDK, Elinder C, Tiselius H, et al.",
      journal: "JAMA Intern Med",
      year: 2013,
      studyType: "Prospective Cohort",
      impactNote: "JAMA Intern Med 大型前瞻队列 · 高剂量维生素 C 补充剂（约 1000 mg/日）与男性肾结石风险",
      takeaway:
        "23,355 名男性 11 年随访显示，单独服用高剂量维生素 C 补充剂（常见约 1000 mg/片）者肾结石相对风险约升高至近 2 倍（与草酸排泄增加相关），有肾结石病史者宜控制补充剂维 C 剂量。"
    },
    leo_1999_alcohol_vita: {
      id: "leo_1999_alcohol_vita",
      doi: "10.1093/ajcn/69.6.1071",
      pmid: "10357724",
      url: "https://doi.org/10.1093/ajcn/69.6.1071",
      title: "Alcohol, vitamin A, and β-carotene: adverse interactions, including hepatotoxicity and carcinogenicity",
      authors: "Leo MA, Lieber CS",
      journal: "The American Journal of Clinical Nutrition",
      year: 1999,
      studyType: "Review",
      impactNote: "Am J Clin Nutr 权威综述 · 酒精与预成维生素 A（视黄醇）及 β-胡萝卜素的协同肝毒性",
      takeaway:
        "乙醇与维生素 A 共用肝脏醇脱氢酶与 CYP2E1 代谢通路，经常饮酒会显著降低视黄醇的肝毒性阈值并与 β-胡萝卜素产生协同不良影响；经常饮酒人群应避免高剂量预成维 A 与 β-胡萝卜素补剂。"
    },
    albert_2015_fishoil_ox: {
      id: "albert_2015_fishoil_ox",
      doi: "10.1038/srep07928",
      pmid: "25604397",
      url: "https://doi.org/10.1038/srep07928",
      title: "Fish oil supplements in New Zealand are highly oxidised and do not meet label content of n-3 PUFA",
      authors: "Albert BB, Derraik JGB, Cameron-Smith D, et al.",
      journal: "Sci Rep",
      year: 2015,
      studyType: "Analytical Study",
      impactNote: "Scientific Reports 实测研究 · 市售鱼油多不饱和脂肪酸极易氧化，低温避光保存可减缓氧化降解",
      takeaway:
        "实测 32 款市售鱼油补剂发现多数产品初级/次级氧化指标超标且实际 EPA/DHA 低于标示值；多不饱和脂肪酸（鱼油/磷虾油/亚麻籽油）对温度与氧气高度敏感，开盖后低温避光并控制在合理保鲜周期内尤为关键。"
    },
    brousilova_2026_probiotic_temp: {
      id: "brousilova_2026_probiotic_temp",
      doi: "10.3389/fnut.2026.1933900",
      pmid: "42824401",
      url: "https://doi.org/10.3389/fnut.2026.1933900",
      title: "Storage temperature as a determinant of probiotic long-term stability in commercial dietary supplements",
      authors: "Brousilova T, Vlkova E, Neuzil-Bunesova V, et al.",
      journal: "Front. Nutr.",
      year: 2026,
      studyType: "Analytical Study",
      impactNote: "Frontiers in Nutrition 实测研究 · 储存温度决定市售益生菌补剂长期活菌稳定性",
      takeaway:
        "系统评估市售益生菌膳食补充剂在不同储存温度下的活菌衰减，证实低温冷藏（2–8℃）显著减缓多数非芽孢活菌（如乳杆菌、双歧杆菌）的活菌数流失，而高温潮湿环境下活菌活性下降迅速。"
    }
  };

  /**
   * 67 种标准营养素循证档案（与 catalog_nutrients.json 标准 key 及单位严格对齐）
   */
  const NUTRIENTS = {
    vit_a: {
      id: "vit_a",
      name: "维生素 A",
      enName: "Vitamin A",
      cat: "vitamin",
      unit: "IU",
      defaultTarget: 3000,
      summary: "脂溶性必需维生素，参与暗视觉视紫红质循环、上皮黏膜完整性及免疫基因转录。需严格区分预成视黄醇与植物前体 β-胡萝卜素。",
      preferredForms: ["视黄醇棕榈酸酯（定量精准）", "天然混合类胡萝卜素（转化温和）"],
      cautionForms: ["超高剂量预成视黄醇（单日 >10000 IU 易蓄积）", "吸烟人群长期大剂量合成 β-胡萝卜素"],
      timingSlot: "lunch_after",
      timingReason: "脂溶性维生素需随含适量油脂的餐食服用以提升胆汁乳化吸收；可与 D3/K2 同餐协同。",
      storageTip: "避光密封阴凉存放，避免高温导致载体油酸败与视黄醇降解。",
      ulNote: "成人预成维生素 A 耐受上限为 3000 mcg RAE/日（约 10000 IU/日）；孕期及口服异维A酸期间严禁额外叠加高剂量视黄醇。",
      citations: ["penniston_2006_vita_ajcn", "areds2_2013_jama"]
    },
    b1: {
      id: "b1",
      name: "维生素 B1（硫胺素）",
      enName: "Vitamin B1 (Thiamine / Benfotiamine)",
      cat: "vitamin",
      unit: "mg",
      defaultTarget: 150,
      summary: "碳水化合物丙酮酸脱氢酶与转酮醇酶的关键辅酶，支持三羧酸循环能量代谢与神经传导稳态。",
      preferredForms: ["苯磷硫胺（Benfotiamine，脂溶性前体生物利用度高）"],
      cautionForms: ["低吸收水溶性大剂量单次吞服（肠道主动转运易饱和）"],
      timingSlot: "breakfast_after",
      timingReason: "参与日间糖代谢供能，安排在早餐或午餐随餐服用更契合昼夜能量节律，并减少空腹胃部不适。",
      storageTip: "干燥密封避光存放，水溶性硫胺素盐受潮易散发特征硫味。",
      ulNote: "未设定严格口服 UL，但苯磷硫胺外周生物利用度显著高于水溶性盐，日常参考 80–300 mg/日按需评估。",
      citations: ["sambon_2021_b1_benfo"]
    },
    b2: {
      id: "b2",
      name: "维生素 B2（核黄素）",
      enName: "Vitamin B2 (Riboflavin)",
      cat: "vitamin",
      unit: "mg",
      defaultTarget: 50,
      summary: "FMN 与 FAD 辅酶前体，参与线粒体电子传递链、谷胱甘肽还原酶循环及同型半胱氨酸代谢（MTHFR 辅因子）。",
      preferredForms: ["游离核黄素（性价比高且小肠直接吸收）", "5'-磷酸核黄素（R-5-P，温和良好）"],
      cautionForms: ["空腹超大剂量吞服（主动转运载体单次约 25–30 mg 趋近饱和）"],
      timingSlot: "breakfast_after",
      timingReason: "随餐延缓胃排空时间可显著提高小肠上段吸收率；磷酸核黄素本身亦需在肠刷状缘去磷酸化为游离核黄素后再吸收。服用后尿液呈亮黄色属正常排泄现象。",
      storageTip: "核黄素对光照极其敏感，务必存于深色避光瓶内并拧紧瓶盖。",
      ulNote: "水溶性高、肾脏清除快，未设立严格 UL；单次吸收存在饱和天花板，高需求时可分餐服用。",
      citations: ["powers_2003_b2"]
    },
    b3: {
      id: "b3",
      name: "维生素 B3（烟酸）",
      enName: "Vitamin B3 (Niacin)",
      cat: "vitamin",
      unit: "mg",
      defaultTarget: 100,
      summary: "NAD+ 与 NADP+ 辅酶前体，覆盖细胞氧化还原、能量产出及 DNA 修复酶反应。不同形态的肝脏安全性差异显著：日常营养补充优先常规剂量温和烟酰胺；缓释烟酸与无潮红肌醇六烟酸酯须重点留意肝脏转氨酶风险。",
      preferredForms: ["烟酰胺（Niacinamide，常规营养剂量温和不潮红、日常首选）", "普通速释烟酸（Nicotinic Acid，经典路径明确，小剂量随餐起步防潮红）"],
      cautionForms: ["缓释烟酸（Sustained-Release / Timed-Release，JAMA 1994 RCT 肝转氨酶升高与肝毒性显著高于速释）", "肌醇六烟酸酯（无潮红烟酸，游离烟酸释放率低且高剂量亦见肝转氨酶升高报告）"],
      timingSlot: "breakfast_after",
      timingReason: "随餐服用可明显减轻烟酸引起的短暂皮肤潮红与胃部刺激，建议安排在白天随餐。",
      storageTip: "阴凉干燥处密封保存，防吸湿结块。",
      ulNote: "常规膳食参考烟酸潮红阈值约 35 mg/日（中国 DRIs 烟酰胺 UL 为 310 mg/日）；避开缓释烟酸与大剂量无潮红肌醇六烟酸酯，若单日摄入 >=200 mg 烟酸须同步核对 TMG 甲基供体并定期监测肝功能与空腹血糖。",
      citations: ["garg_1999_b3_hcy", "craig_2004_tmg", "mckenney_1994_niacin_jama", "mackay_2012_niacin_forms", "keenan_2013_ihn"]
    },
    b5: {
      id: "b5",
      name: "维生素 B5（泛酸）",
      enName: "Vitamin B5 (Pantothenic Acid)",
      cat: "vitamin",
      unit: "mg",
      defaultTarget: 100,
      summary: "辅酶 A（CoA）核心组成部分，贯穿脂肪酸 β-氧化、三羧酸循环及乙酰胆碱与类固醇激素合成。",
      preferredForms: ["泛硫乙胺（Pantethine，活性前体）", "D-泛酸钙（稳定经典）"],
      cautionForms: ["单次超大剂量（数克级可能引发轻度腹泻或肠道不适）"],
      timingSlot: "breakfast_after",
      timingReason: "水溶性日间能量辅助成分，随早餐或午餐服用吸收平稳。",
      storageTip: "防潮避热密封保存。",
      ulNote: "未设定严格 UL，日常复合或单方多见 50–500 mg/日。",
      evidenceNote: "营养搭配实践参考（常规泛酸营养生理资料）",
      citations: []
    },
    b6: {
      id: "b6",
      name: "维生素 B6",
      enName: "Vitamin B6 (P-5-P)",
      cat: "vitamin",
      unit: "mg",
      defaultTarget: 10,
      summary: "超过 100 种氨基酸转氨与脱羧反应（含血清素、多巴胺、GABA 及血红素合成）的必需辅酶；形态选择与总剂量上限极为关键。",
      preferredForms: ["5'-磷酸吡哆醛（P-5-P / PLP，活性形态）"],
      cautionForms: ["高剂量盐酸吡哆醇（Pyridoxine HCl，过量可竞争性抑制 PLP 依赖酶并具外周神经蓄积风险）"],
      timingSlot: "breakfast_after",
      timingReason: "常规日间能量与氨基酸代谢放早餐随餐；若配合 L-色氨酸晚间使用，仅需极低剂量（5–10 mg）P-5-P 并计入全天总上限。",
      storageTip: "避光防潮，P-5-P 对强光较敏感。",
      ulNote: "三方参考口径差异较大：中国 DRIs 2023 成人 UL 为 60 mg/日，美国 IOM 为 100 mg/日，欧盟 EFSA 2023 偏保守定为 12 mg/日（未区分形态）。Vrolijk 2017 研究指出诱发外周神经悖论性毒性的主因是非活性盐酸吡哆醇竞争性抑制 PLP 依赖酶，活性 P-5-P 未见同等竞争抑制；日常高于 25 mg 优先选用 P-5-P，并合并核算复合 B 族与镁复配中的跨瓶总量。",
      citations: ["vrolijk_2017_b6_paradox", "efsa_2023_b6_ul"]
    },
    b7: {
      id: "b7",
      name: "维生素 B7（生物素）",
      enName: "Vitamin B7 (Biotin)",
      cat: "vitamin",
      unit: "mcg",
      defaultTarget: 300,
      summary: "多种羧化酶的必需辅基，参与脂肪酸合成、糖异生及支链氨基酸分解，常见于发甲与复合 B 族配方。",
      preferredForms: ["D-生物素（天然右旋活性构型）"],
      cautionForms: ["体检抽血前未停用的超高剂量生物素（>1000–10000 mcg 易导致多项免疫化验假异常）"],
      timingSlot: "breakfast_after",
      timingReason: "水溶性 B 族成员，随早餐服用即可；生蛋清中的抗生物素蛋白会结合生物素，避免与生蛋清同食。",
      storageTip: "常规阴凉干燥密封保存。",
      ulNote: "本身未设严格毒性 UL，但 Li 等 2017 年 JAMA 临床研究实证高剂量生物素可显著干扰 TSH、FT4/FT3、PTH、NT-proBNP、25(OH)D 等多项链霉亲和素免疫检验；另据美国 FDA 2017 安全警示，高剂量生物素亦可能干扰部分肌钙蛋白检测，抽血前请提前 48–72 小时停用。",
      citations: ["li_2017_biotin_jama"]
    },
    b8: {
      id: "b8",
      name: "维生素 B8（肌醇）",
      enName: "Inositol (Myo-Inositol)",
      cat: "vitamin",
      unit: "mg",
      defaultTarget: 1000,
      summary: "磷脂酰肌醇细胞膜第二信使前体，参与胰岛素信号传导及神经递质受体敏感性调节，常与晚间放松或代谢配方协同。",
      preferredForms: ["肌醇（Myo-Inositol，经典循证形态）", "肌醇 + D-手性肌醇（特定比例复配）"],
      cautionForms: ["单次超大剂量粉剂（>12 g/日可能引起轻度胃肠胀气）"],
      timingSlot: "dinner_plus2h",
      timingReason: "部分人群晚间或睡前补充肌醇有助于平稳放松，亦可分早晚随餐或温水冲服。",
      storageTip: "粉剂极易吸潮结块，取用后立即压紧封口并置干燥阴凉处。",
      ulNote: "耐受性良好，无严格 UL，常规日常剂量 500–4000 mg/日。",
      evidenceNote: "营养搭配实践参考",
      citations: []
    },
    b9: {
      id: "b9",
      name: "维生素 B9（叶酸）",
      enName: "Vitamin B9 (L-5-MTHF Folate)",
      cat: "vitamin",
      unit: "mcg DFE",
      defaultTarget: 400,
      summary: "DNA 合成与一碳单位甲基循环核心辅酶，与 B12 共同完成同型半胱氨酸向甲硫氨酸的再甲基化。本站与成分库统一采用膳食叶酸当量（mcg DFE）计量：1 mcg 补充剂叶酸（合成叶酸或 L-5-MTHF）按新版标签口径约折合 1.7 mcg DFE（如标示 400 mcg 叶酸 ≈ 680 mcg DFE）。",
      preferredForms: ["L-5-甲基四氢叶酸(5-MTHF)（直接活性态）", "亚叶酸(Folinic Acid)（非甲基化活性备选）"],
      cautionForms: ["合成叶酸(Folic Acid)（在 MTHFR 变异人群中转化慢且高剂量易致未代谢叶酸 UMFA 蓄积）"],
      timingSlot: "breakfast_after",
      timingReason: "安排在早餐随餐与活性 B 族协同，减少部分敏感人群晚间服用引起的轻度清醒感。",
      storageTip: "活性甲基叶酸对高温湿气较敏感，须阴凉干燥避光保存。",
      ulNote: "成人常规膳食参考摄入量为 400 mcg DFE/日；合成叶酸补充剂成人 UL 为 1000 mcg/日（按叶酸净重计，非 DFE）；大剂量补叶酸可能掩盖 B12 缺乏导致的血象改变，务必同步确认 B12 水平充足。",
      citations: ["scaglione_2014_b9_mthfr", "dejager_2010_metformin_bmj"]
    },
    b12: {
      id: "b12",
      name: "维生素 B12（钴胺素）",
      enName: "Vitamin B12 (Methylcobalamin / Adenosylcobalamin)",
      cat: "vitamin",
      unit: "mcg",
      defaultTarget: 500,
      summary: "甲钴胺负责胞质甲基化循环，辅酶 B12（AdoCbl）负责线粒体甲基丙二酰辅酶 A 代谢，维系造血与神经髓鞘完整。长期用二甲双胍、PPI 或纯素者尤须留意。",
      preferredForms: ["甲钴胺（Methylcobalamin）", "辅酶 B12（AdoCbl / Adenosylcobalamin）", "羟钴胺（Hydroxocobalamin，不含甲基备选）"],
      cautionForms: ["氰钴胺（Cyanocobalamin，合成态需脱去微量氰基转化，慢肾人群应避免）"],
      timingSlot: "breakfast_after",
      timingReason: "晨起或早餐后服用（含片可舌下含服），有助于日间精力且避免晚间干扰入睡；游离态 B12 受胃酸偏低影响远小于食物蛋白结合态。",
      storageTip: "避光密封保存，光解会降低甲钴胺稳定性。",
      ulNote: "水溶性高且肾脏排泄通畅，未设毒理 UL；超高剂量（如数千微克/日长期连续）部分人群可能出现皮肤痤疮样反应，建议结合血清 B12 复查。",
      citations: ["sharabi_2003_b12_sublingual", "dejager_2010_metformin_bmj", "lam_2013_ppi_b12_jama"]
    },
    vit_c: {
      id: "vit_c",
      name: "维生素 C",
      enName: "Vitamin C (Ascorbic Acid)",
      cat: "vitamin",
      unit: "mg",
      defaultTarget: 500,
      summary: "核心水溶性抗氧化剂与胶原羟化酶辅因子，参与免疫细胞氧化缓冲、肉碱合成及膳食非血红素铁还原吸收。",
      preferredForms: ["L-抗坏血酸（经典高性价比）", "缓冲型抗坏血酸钙/钠（胃部敏感友好）", "脂质体维 C（高剂量缓释耐受）"],
      cautionForms: ["高糖咀嚼片/软糖（含糖量高且酸性伤牙釉质）"],
      timingSlot: "breakfast_plus2h",
      timingReason: "单次 200–500 mg 吸收效率较高；需促进补铁者可随餐服用，但铁蛋白偏高或有铁过负荷倾向人群应避开正餐前后 1 小时，以免过度拉升非血红素铁吸收。",
      storageTip: "极易氧化变黄，务必密封干燥避光存放，受潮变色即弃用。",
      ulNote: "成人 UL 为 2000 mg/日；单次超量易引起渗透性腹泻，草酸钙肾结石病史人群应慎用长期大剂量（>1000 mg/日）。",
      citations: ["hurrell_2010_vitc_iron"]
    },
    d3: {
      id: "d3",
      name: "维生素 D3",
      enName: "Vitamin D3 (Cholecalciferol)",
      cat: "vitamin",
      unit: "IU",
      defaultTarget: 2000,
      summary: "类固醇前体激素样维生素，调控钙磷肠道吸收、骨骼矿化与多项免疫及代谢相关基因转录；活化全程依赖镁辅因子。日常补充应参照中国 DRIs 2023（UL 2000 IU）与美国 NIH ODS（UL 4000 IU）双口径上限审慎设定。",
      preferredForms: ["油溶软胶囊D3（橄榄油/MCT/椰子油基底）", "液体滴剂D3"],
      cautionForms: ["无脂干片/低质软糖（随低脂餐吸收波动大且糖分冗余）"],
      timingSlot: "lunch_after",
      timingReason: "脂溶性成分须随含适量油脂的早/午餐服用以提升微胶粒吸收；晚间高剂量服用偶见影响褪黑素分泌与入睡深度，优先白昼服用。",
      storageTip: "避光阴凉密封存放，单人服用建议关注开盖保鲜期（约 150 天内）防止载体油脂氧化。",
      ulNote: "中国 DRIs 2023 成人 UL 为 2000 IU（50 μg）/日，美国 NIH ODS 成人 UL 为 4000 IU（100 μg）/日；如需更高剂量应结合 25(OH)D 血检并在执业医师指导下评估，同时同步核对镁与维生素 K2 搭配。",
      citations: ["uwitonze_2018_d3_mag", "ballegooijen_2017_d3_k2"]
    },
    k2: {
      id: "k2",
      name: "维生素 K2",
      enName: "Vitamin K2 (Menaquinone-7 / MK-4)",
      cat: "vitamin",
      unit: "mcg",
      defaultTarget: 100,
      summary: "激活骨钙素与血管基质 Gla 蛋白（MGP）的必需辅因子，与维生素 D3 协同引导钙质归位骨骼并维持血管顺应性。",
      preferredForms: ["MK-7(甲萘醌-7)（半衰期约 72 小时，每日 1 次即可）", "专利反式MK-7(MenaQ7/VitaMK7)", "MK-4(四烯甲萘醌)"],
      cautionForms: ["顺式异构体比例不明的廉价合成 MK-7（顺式无生物活性）", "服用华法林等维K拮抗抗凝药人群严禁自行新增"],
      timingSlot: "lunch_after",
      timingReason: "脂溶性维生素，与 D3 一起随含油脂午餐服用较为便捷顺畅。",
      storageTip: "MK-7 对强光与碱性矿物质敏感，避光密封阴凉存放。",
      ulNote: "健康人群未设定毒理 UL，日常搭配 D3 时常见营养搭配经验参考为 90–100 mcg MK-7；华法林用药者严禁擅自服用或波动剂量。",
      citations: ["ballegooijen_2017_d3_k2", "holbrook_2005_warfarin"]
    },
    vit_e: {
      id: "vit_e",
      name: "维生素 E",
      enName: "Vitamin E (Mixed Tocopherols / Tocotrienols)",
      cat: "vitamin",
      unit: "mg",
      defaultTarget: 100,
      summary: "核心脂溶性细胞膜抗氧化剂，保护多不饱和脂肪酸（如细胞膜与鱼油中的 EPA/DHA）免受脂质过氧化。",
      preferredForms: ["天然混合生育酚(含γ-生育酚)", "生育三烯酚(DeltaGold/EVNol)"],
      cautionForms: ["单一高剂量合成 dl-α-生育酚（可能竞争性耗竭体内 γ-生育酚水平）"],
      timingSlot: "lunch_after",
      timingReason: "脂溶性成分需随含油脂餐食服用，与鱼油或类胡萝卜素同餐吸收更平稳。",
      storageTip: "深色瓶避光阴凉密封保存，防止软胶囊粘连氧化。",
      ulNote: "中国 DRIs 2023 成人 UL 为 700 mg α-TE/日，美国 NIH ODS 成人补充剂 UL 为 1000 mg α-生育酚/日；较高剂量（>400 IU/日）与华法林、阿司匹林等抗凝/抗血小板药合用可能轻度增加出血倾向。",
      citations: ["holbrook_2005_warfarin"]
    },
    mag: {
      id: "mag",
      name: "镁（元素镁净重）",
      enName: "Magnesium (Elemental)",
      cat: "mineral",
      unit: "mg",
      defaultTarget: 300,
      summary: "参与超过 300 项酶促反应（含 ATP 激活、维生素 D 羟化酶、神经肌肉电稳态及血压血管张力调节）。核对剂量务必以“元素镁净重”为准。",
      preferredForms: ["甘氨酸镁/双甘氨酸镁（温和护胃、附带甘氨酸、晚间友好）", "苹果酸镁（日间温和）", "L-苏糖酸镁（Magtein）", "牛磺酸镁/乙酰牛磺酸镁", "柠檬酸镁（吸收佳、轻度通便）"],
      cautionForms: ["氧化镁（元素占比虽高但水溶性与生物利用度低，易致腹泻）", "把化合物总重误当元素镁净重（甘氨酸镁元素占比仅约 14.1%）"],
      timingSlot: "bedtime",
      timingReason: "甘氨酸镁/苏糖酸镁适合晚餐后或睡前放松时段；苹果酸镁适合日间。单次元素镁超过 250–300 mg 时建议分次服用提升吸收并防软便；与优甲乐/喹诺酮/四环素须间隔至少 4 小时。",
      storageTip: "甘氨酸镁与柠檬酸镁易吸湿，每次取用后旋紧瓶盖并保留干燥剂。",
      ulNote: "来自非食物补充剂的成人可耐受上限（UL）参考为 350 mg/日（超过主要为渗透性软便风险）；严重肾功能不全人群补镁须严格遵医嘱。",
      citations: ["uwitonze_2018_d3_mag", "pardo_2021_mag_bioavail", "kieboom_2015_ppi_mag_ajkd"]
    },
    zn: {
      id: "zn",
      name: "锌（元素锌）",
      enName: "Zinc (Elemental)",
      cat: "mineral",
      unit: "mg",
      defaultTarget: 15,
      summary: "数百种锌指蛋白与免疫、黏膜修复、抗氧化超氧化物歧化酶（Cu/Zn-SOD）及生殖激素代谢酶的必需微量元素。",
      preferredForms: ["吡啶甲酸锌（Zinc Picolinate）", "双甘氨酸螯合锌（Zinc Bisglycinate）", "L-肌肽锌（胃黏膜友好）", "葡萄糖酸锌/柠檬酸锌"],
      cautionForms: ["氧化锌/硫酸锌（胃肠刺激较大、吸收偏弱）", "长期单日 >40 mg 高锌且未配铜（诱导金属硫蛋白致继发缺铜）"],
      timingSlot: "lunch_after",
      timingReason: "随餐服用可显著降低空腹吞服锌片引起的恶心反胃；与铜补充剂至少间隔 2 小时，与喹诺酮/四环素/优甲乐须间隔 4 小时。",
      storageTip: "干燥避光密封保存。",
      ulNote: "成人元素锌 UL 为 40 mg/日；长期每日 >20 mg 建议按约 8:1–15:1 同步核算铜摄入（如每 30 mg 锌配约 2 mg 铜）并错峰服用。",
      citations: ["fosmire_1990_zn_cu", "polk_1989_fq_cations"]
    },
    cu: {
      id: "cu",
      name: "铜（元素铜）",
      enName: "Copper (Elemental)",
      cat: "mineral",
      unit: "mg",
      defaultTarget: 1,
      summary: "线粒体细胞色素 c 氧化酶、铜锌超氧化物歧化酶及铁转运铜蓝蛋白的必需金属辅因子；常作为长期补锌时的防拮抗平衡项。",
      preferredForms: ["双甘氨酸螯合铜（Copper Bisglycinate）", "癸二酸铜（Copper Sebacate）"],
      cautionForms: ["氧化铜（吸收差）", "无缺铜证据或未高锌背景下的盲目大剂量补铜"],
      timingSlot: "dinner_after",
      timingReason: "随晚餐服用以减少胃部不适，并与午餐时的锌补充剂自然拉出 >=2 小时间隔，避免吸收竞争。",
      storageTip: "阴凉干燥密封保存。",
      ulNote: "成人 UL 为 10 mg/日；每日补锌超 20 mg 时可按比例搭配 1–2 mg 元素铜（与锌错开服用）；威尔逊病（肝豆状核变性）患者禁用。",
      citations: ["fosmire_1990_zn_cu"]
    },
    se: {
      id: "se",
      name: "硒（元素硒）",
      enName: "Selenium (Elemental)",
      cat: "mineral",
      unit: "mcg",
      defaultTarget: 100,
      summary: "谷胱甘肽过氧化物酶（GPx）及甲状腺激素脱碘酶的核心元素，亦具结合缓冲甲基汞暴露的摩尔拮抗机制；安全窗较窄。",
      preferredForms: ["L-硒甲基硒代半胱氨酸（SeMC，代谢路径干净）", "L-硒代蛋氨酸（Selenomethionine，高吸收有机形态）", "甘氨酸螯合硒"],
      cautionForms: ["高剂量无机亚硒酸钠（易与维 C 还原析出且安全边际较窄）", "重复叠加含硒 NAC、综合矿物质与多维导致总硒超标"],
      timingSlot: "lunch_after",
      timingReason: "随餐服用吸收平稳；若为无机亚硒酸钠，建议避免与高剂量维 C 同时吞服。",
      storageTip: "密封干燥避光存放。",
      ulNote: "成人总硒 UL 为 400 mcg/日（EFSA 最新评估建议更保守的 255 mcg/日）；柳叶刀综述提示硒效应呈 U 型曲线，膳食基线充足者日常补充 50–100 mcg 即可，切忌多瓶叠加超 200 mcg/日。",
      citations: ["rayman_2012_selenium", "ralston_2010_se_hg"]
    },
    k: {
      id: "k",
      name: "钾（元素钾）",
      enName: "Potassium (Elemental)",
      cat: "mineral",
      unit: "mg",
      defaultTarget: 300,
      summary: "维持细胞内外渗透压、神经动作电位与心肌电生理稳态的主要胞内阳离子；膳食果蔬薯豆是首选来源，补剂单粒常限 99 mg 以护胃黏膜。",
      preferredForms: ["柠檬酸钾（碱化友好、温和）", "葡萄糖酸钾"],
      cautionForms: ["高剂量处方钾缓释制剂（易刺激局部胃肠黏膜）", "服用普利/沙坦/保钾利尿剂或肾功能不全者自行补钾"],
      timingSlot: "lunch_after",
      timingReason: "务必随餐及充足温水吞服，避免空腹集中刺激胃黏膜。",
      storageTip: "防潮密封保存。",
      ulNote: "膳食钾本身无固定 UL，但肾脏排钾障碍或服用 ACEI/ARB/螺内酯人群严禁自行服用钾补剂，以防致命性高钾血症。",
      citations: ["palmer_2004_acei_k_nejm"]
    },
    trace_m: {
      id: "trace_m",
      name: "综合微量矿物质",
      enName: "Trace Minerals Complex",
      cat: "mineral",
      unit: "份",
      defaultTarget: 1,
      summary: "一站式提供锌、铜、锰、铬、钼、硼、钒等微量元素的均衡复配，便于补齐精加工饮食中的微量元素缺口；需注意其中自带的锌/铜/硒剂量免得与单方重复。",
      preferredForms: ["氨基酸螯合/有机盐均衡复配（单份含锌约 15–20 mg、铜 1–2 mg、硼/钼/锰齐全）"],
      cautionForms: ["高铜/高铁配比不明或重金属未检的低透明配方"],
      timingSlot: "lunch_after",
      timingReason: "随正餐服用降低矿物质对胃部刺激；服用优甲乐、喹诺酮或四环素类抗菌药时必须间隔 >=4 小时。",
      storageTip: "干燥密封避光存放，受潮易致矿物质氧化变斑。",
      ulNote: "使用综合微量矿物质时，求解器与配单需自动扣减其中已含的锌、铜、硒含量，避免重复叠加单方超上限。",
      citations: ["fosmire_1990_zn_cu", "wiesner_2021_levo_supp", "polk_1989_fq_cations"]
    },
    nac: {
      id: "nac",
      name: "N-乙酰半胱氨酸（NAC）",
      enName: "N-Acetyl-L-Cysteine (NAC)",
      cat: "antioxidant",
      unit: "mg",
      defaultTarget: 1200,
      summary: "细胞内核心抗氧化三肽谷胱甘肽（GSH）的限速前体半胱氨酸供体，兼具黏液二硫键裂解与氧化还原缓冲作用。",
      preferredForms: ["纯单方 N-乙酰半胱氨酸（无多余硒添加，便于高剂量精准搭配甘氨酸）"],
      cautionForms: ["捆绑添加硒的复合 NAC（单日吃 2–4 粒做 GlyNAC 时极易令硒超标）", "受潮开封过久散发刺鼻硫化氢味的产品"],
      timingSlot: "breakfast_plus2h",
      timingReason: "空腹或餐间吸收较快，胃部敏感者可改随餐；与甘氨酸配合做 GlyNAC 时可早晚分服，且与日间 cAMP 通路组件错开时段。",
      storageTip: "含巯基极易吸潮氧化结块，务必拧紧盖子、保留干燥剂并尽早服完。",
      ulNote: "临床常见 600–1800 mg/日；哮喘史或消化道溃疡期人群使用前宜咨询医师，避免与硝酸甘油联用（可能加重血管扩张性头痛）。",
      citations: ["kumar_2023_glynac_jg", "rayman_2012_selenium"]
    },
    glycine: {
      id: "glycine",
      name: "甘氨酸",
      enName: "L-Glycine",
      cat: "amino",
      unit: "mg",
      defaultTarget: 3000,
      summary: "胶原蛋白核心构成与谷胱甘肽三肽合成原料（GlyNAC 关键搭档），同时作为中枢抑制性神经递质参与晚间核心体温轻度下降与睡眠节律调节。",
      preferredForms: ["纯游离 L-甘氨酸粉剂/胶囊（微甜易溶、性价比高）", "甘氨酸镁折算附带甘氨酸（每 100 mg 元素镁约含 600 mg 甘氨酸）"],
      cautionForms: ["未核算甘氨酸镁自带量而重复高估总缺口"],
      timingSlot: "bedtime",
      timingReason: "睡前 30–60 分钟服用 3 g 温和助放松；若配合 GlyNAC 日总量达 3–6 g，可将部分分摊至晚饭后或睡前，并与牛磺酸错开时段。",
      storageTip: "粉剂防潮密封阴凉存放。",
      ulNote: "人体安全耐受范围宽，常见 3000–6000 mg/日；正在使用氯氮平等特定精神科药物者不建议自行大剂量加服甘氨酸。",
      citations: ["kumar_2023_glynac_jg"]
    },
    taurine: {
      id: "taurine",
      name: "牛磺酸",
      enName: "L-Taurine",
      cat: "amino",
      unit: "mg",
      defaultTarget: 1000,
      summary: "富含于心肌、视网膜与骨骼肌的含硫游离氨基酸，参与胆汁酸结合、细胞钙稳态、线粒体 tRNA 修饰及渗透压调节。",
      preferredForms: ["游离 L-牛磺酸胶囊/纯粉"],
      cautionForms: ["含高糖与过量咖啡因的能量饮料来源（非纯净营养补剂）"],
      timingSlot: "lunch_plus2h",
      timingReason: "安排在日间午后或训练前 30–60 分钟服用，与晚间甘氨酸错开时段以减少吸收与中枢节律重叠。",
      storageTip: "干燥密封避光存放。",
      ulNote: "EFSA 评估成人常规安全参考上限可达 3000–6000 mg/日，日常补充常见 1000–3000 mg/日。",
      evidenceNote: "营养搭配实践参考（本库暂未挂载牛磺酸独立人体 RCT DOI）",
      citations: []
    },
    coq10: {
      id: "coq10",
      name: "辅酶 Q10",
      enName: "Coenzyme Q10 (Ubiquinol / Solubilized Ubiquinone)",
      cat: "mito",
      unit: "mg",
      defaultTarget: 100,
      summary: "线粒体内膜电子传递链必需脂溶性电子载体与脂质抗氧化剂；随年龄增长或使用他汀类药物时内源合成水平可能下降。",
      preferredForms: ["还原型泛醇软胶囊（Kaneka Ubiquinol，油基增溶）", "去结晶脂质增溶泛醌软胶囊（Bio-Quinone / 磷脂乳化工艺）"],
      cautionForms: ["无油脂基质的干粉硬胶囊/结晶片（肠道溶解度极低、吸收差）", "含黑胡椒碱增效款（合并处方药风险高）"],
      timingSlot: "breakfast_after",
      timingReason: "强亲脂性大分子必须随含油脂的早餐或午餐服用以借助胆汁酸乳化；部分人群晚间服用会精力偏旺影响入睡，宜白天服用。",
      storageTip: "避光防热密封保存，高温易致软胶囊粘连及泛醇氧化。",
      ulNote: "耐受性良好，临床常用 100–300 mg/日；因分子结构与维生素 K 存在轻微相似性，华法林用药者新增或停用需留意复查 INR。",
      citations: ["lopezlluch_2019_coq10", "qu_2018_statin_coq10", "bhardwaj_2002_piperine"]
    },
    ergo: {
      id: "ergo",
      name: "麦角硫因",
      enName: "L-Ergothioneine",
      cat: "antioxidant",
      unit: "mg",
      defaultTarget: 5,
      summary: "天然存在于菌菇中的含硫组氨酸衍生物，人体演化出专属转运体 OCTN1（SLC22A4）将其定向富集至高氧化应激组织与线粒体附近。",
      preferredForms: ["L-麦角硫因（生物发酵/天然构型纯品）"],
      cautionForms: ["未标明 L-构型纯度或仅用普通菌菇粉充数未标定毫克数的产品"],
      timingSlot: "breakfast_after",
      timingReason: "水溶性极稳定，随早/午餐服用即可，与日间 cAMP 通路组件尽量错开时段。",
      storageTip: "化学稳定性良好，常规阴凉干燥密封保存。",
      ulNote: "EFSA 新食品评估成人日常安全上限为 30 mg/日，常规补剂剂量多在 5–25 mg/日。",
      evidenceNote: "营养搭配实践参考（本库暂未挂载麦角硫因独立人体 RCT DOI）",
      citations: []
    },
    epa: {
      id: "epa",
      name: "EPA（Omega-3）",
      enName: "Eicosapentaenoic Acid (EPA)",
      cat: "lipid",
      unit: "mg",
      defaultTarget: 1000,
      summary: "海洋长链多不饱和脂肪酸，作为抗炎类二十烷酸（如消退素 E 系列）前体，在心血管代谢、血脂平衡及眼表泪膜稳态研究中循证充分。",
      preferredForms: ["高纯度 rTG 再酯化甘油三酯型（EPA+DHA 纯度 >=75%–90%）", "高纯度单方 EPA（EE 或 rTG 型，适合大剂量 EPA 需求）"],
      cautionForms: ["低纯度普通鱼油（纯度 <50%，附带大量冗余饱和脂肪酸且颗粒巨大）", "开封过久或高温存放出现明显哈喇鱼腥氧化味"],
      timingSlot: "lunch_after",
      timingReason: "必须随含油脂的正餐服用（尤其 EE 型更依赖餐脂触发胰脂肪酶分泌）；随餐亦能显著减少鱼腥打嗝。",
      storageTip: "避光密封、夏季或开封后建议冷藏保存，单人按开盖 <=150 天控制瓶装规格防氧化。",
      ulNote: "高剂量（>=3–4 g/日）EPA 临床研究观察到轻度出血倾向及房颤事件小幅上升；合并抗凝/抗血小板药或术前 1–2 周请先咨询医师。",
      citations: ["bhatt_2019_reduceit_epa", "giannaccare_2019_o3_dryeye"]
    },
    dha: {
      id: "dha",
      name: "DHA（Omega-3）",
      enName: "Docosahexaenoic Acid (DHA)",
      cat: "lipid",
      unit: "mg",
      defaultTarget: 500,
      summary: "大脑皮层突触膜与视网膜光感受器外节膜的核心结构脂肪酸，支撑神经膜流动性、视觉光传导与眼表健康。",
      preferredForms: ["高纯度 rTG 型鱼油（含均衡 EPA+DHA）", "天然藻油 DHA（适合素食或避鱼类人群）"],
      cautionForms: ["低纯度未精炼大粒鱼油", "无抗氧化保护且保鲜期过长的超大瓶"],
      timingSlot: "dinner_after",
      timingReason: "随含油脂午餐或晚餐服用吸收相对平稳，单粒高纯度鱼油常同时提供 EPA 与 DHA，按日总目标统筹计算即可。",
      storageTip: "DHA 含 6 个双键更易氧化，务必避光低温密封，推荐开盖后冷藏并在 4–5 个月内服完。",
      ulNote: "EFSA 认为成人长期补充 EPA+DHA 合计 <=5 g/日总体安全；抗凝药使用者应控制高剂量并遵医嘱。",
      citations: ["giannaccare_2019_o3_dryeye", "areds2_2013_jama"]
    },
    lutein: {
      id: "lutein",
      name: "叶黄素",
      enName: "Lutein",
      cat: "eye",
      unit: "mg",
      defaultTarget: 10,
      summary: "人类视网膜黄斑外周区高浓度富集的类胡萝卜素，吸收短波蓝光并缓冲光氧化应激；AREDS2 临床试验采用了叶黄素 10 mg + 玉米黄质 2 mg 组合配方（主终点未达统计学显著，亚组与二次分析常被作为参考剂量来源）。",
      preferredForms: ["游离型万寿菊提取叶黄素（FloraGLO / Lutemax 2020，油基软胶囊）", "叶黄素酯（油基载体亦可经脂酶水解吸收）"],
      cautionForms: ["无油脂干片且空腹吞服（类胡萝卜素吸收大幅打折）"],
      timingSlot: "lunch_after",
      timingReason: "强脂溶性类胡萝卜素须随含适量油脂的午餐或晚餐服用，可与鱼油软胶囊同餐协同增溶。",
      storageTip: "避光防热密封保存，防止类胡萝卜素双键氧化失活。",
      ulNote: "日常耐受性良好，常规参考 10–20 mg/日；长期较高剂量仅偶见无害的掌跖皮肤微黄（胡萝卜素血症）。",
      citations: ["areds2_2013_jama", "bernstein_2016_mesozeax"]
    },
    zeax: {
      id: "zeax",
      name: "玉米黄质（含消旋玉米黄质）",
      enName: "Zeaxanthin & Meso-Zeaxanthin",
      cat: "eye",
      unit: "mg",
      defaultTarget: 2,
      summary: "与叶黄素互为同分异构体，集中分布于视网膜黄斑正中心凹（尤其消旋玉米黄质 Meso-zeaxanthin 占中心区主导），负责中心视野光过滤与抗氧化。",
      preferredForms: ["反式玉米黄质 + 消旋玉米黄质（如 Lutemax 2020 / MacuShield 思路，油基软胶囊）", "经典 5:1 叶黄素:玉米黄质复配"],
      cautionForms: ["仅标“叶黄素复合物”却未明示玉米黄质精确毫克数的模糊标签"],
      timingSlot: "lunch_after",
      timingReason: "与叶黄素同属脂溶性色素，随含油脂餐食同服即可。",
      storageTip: "深色避光瓶阴凉密封保存。",
      ulNote: "日常参考 2–4 mg/日（营养实践中常与 10–20 mg 叶黄素按约 5:1 搭配），耐受性良好。",
      citations: ["areds2_2013_jama", "bernstein_2016_mesozeax"]
    },
    tryptophan: {
      id: "tryptophan",
      name: "L-色氨酸",
      enName: "L-Tryptophan",
      cat: "sleep",
      unit: "mg",
      defaultTarget: 500,
      summary: "人体必需芳香族氨基酸，经色氨酸羟化酶及 P-5-P 依赖的 AADC 脱羧酶转化为血清素，进而合成夜间褪黑素。",
      preferredForms: ["药典/高纯度发酵级 L-色氨酸（如 TryptoPure 原料）"],
      cautionForms: ["与 SSRI/SNRI/MAOI 等血清素能处方药联用（严重血清素综合征高危！）", "随高蛋白大餐同服（大型中性氨基酸 LNAA 竞争阻碍入脑）"],
      timingSlot: "dinner_plus2h",
      timingReason: "安排在晚餐后 2 小时或睡前 30–60 分钟低蛋白时段，搭配极低剂量 P-5-P（5–10 mg）支持 AADC 转化，避开大量蛋白质竞争血脑屏障转运。",
      storageTip: "避光防潮密封保存。",
      ulNote: "日常晚间参考 500–1000 mg；严禁与任何抗抑郁药（SSRI/SNRI/MAOI/曲唑酮）或曲坦类偏头痛药合用！",
      citations: ["fernstrom_2012_tryptophan", "boyer_2005_serotonin_nejm"]
    },
    melatonin: {
      id: "melatonin",
      name: "褪黑素",
      enName: "Melatonin",
      cat: "sleep",
      unit: "mg",
      defaultTarget: 0.5,
      summary: "松果体分泌的昼夜节律授时信号分子，而非传统强效镇静剂；在跨时区倒时差及昼夜节律延迟场景中，生理微剂量（0.3–1 mg）常优于超大剂量。",
      preferredForms: ["微剂量速释片/液体滴剂（0.3–1 mg，贴近生理峰值）", "低剂量缓释双相片（1–2 mg，针对凌晨易醒场景）"],
      cautionForms: ["动辄 5–10 mg 超生理大剂量（易导致次日宿醉昏沉、生梦过多或受体脱敏）"],
      timingSlot: "bedtime",
      timingReason: "睡前 30–60 分钟在调暗环境光后服用；服后避免强蓝光屏幕照射以免相互抵消节律信号。",
      storageTip: "避光密封阴凉存放。",
      ulNote: "优先遵循“最小有效剂量”原则（0.3–1 mg 起步）；服用氟伏沙明（强 CYP1A2 抑制剂）、华法林或自身免疫活跃人群使用前应咨询医师。",
      evidenceNote: "营养搭配实践参考（生理微剂量节律应用参考）",
      citations: []
    },
    tmg: {
      id: "tmg",
      name: "TMG（无水甜菜碱）",
      enName: "Trimethylglycine (Betaine Anhydrous)",
      cat: "methylation",
      unit: "mg",
      defaultTarget: 1000,
      summary: "高效活性甲基供体与细胞渗透压保护剂，通过 BHMT 路径支持同型半胱氨酸再甲基化，尤其适合搭配较高剂量烟酸（B3）或 NAD+ 前体时补足甲基池。",
      preferredForms: ["无水甜菜碱（Betaine Anhydrous / TMG，切勿混淆助消化的盐酸甜菜碱 Betaine HCl）"],
      cautionForms: ["将盐酸甜菜碱（Betaine HCl，强酸性胃酸剂）误当 TMG 大剂量吞服"],
      timingSlot: "breakfast_after",
      timingReason: "随早/午餐服用（若与 B3 烟酸配套则可同餐）；极少数对甲基供体敏感人群晚间服用可能轻微提神，故优先白天。",
      storageTip: "TMG 极易吸湿潮解结块，务必拧紧盖子并置干燥处。",
      ulNote: "膳食与研究常用 500–3000 mg/日；部分高剂量（>=4–6 g/日）人体试验观察到 LDL 胆固醇轻度波动，血脂管理人群宜控制在 500–1500 mg/日并复查血脂。",
      citations: ["craig_2004_tmg", "garg_1999_b3_hcy"]
    },
    akg: {
      id: "akg",
      name: "α-酮戊二酸（Ca-AKG）",
      enName: "Alpha-Ketoglutarate (Calcium AKG)",
      cat: "mito",
      unit: "mg",
      defaultTarget: 1000,
      summary: "三羧酸循环核心中间代谢物，也是胶原羟化酶与表观遗传 TET/JMJD 去甲基化酶的必需辅底物；市售以钙盐（Ca-AKG）缓释或常规形态为主。",
      preferredForms: ["钙盐 α-酮戊二酸（Ca-AKG，稳定缓释吸收平缓）"],
      cautionForms: ["忽略 Ca-AKG 附带元素钙量（每 1000 mg Ca-AKG 约含 180–200 mg 元素钙，需与优甲乐及喹诺酮间隔 >=4 小时）"],
      timingSlot: "breakfast_after",
      timingReason: "随早餐服用以支持日间代谢节律，并注意计入其中附带的元素钙以及与特定处方药的 4 小时间隔。",
      storageTip: "防潮阴凉密封存放。",
      ulNote: "常规研究参考 500–1000 mg/日；高钙血症倾向或草酸钙结石人群需把附带元素钙并入每日总钙核算。",
      citations: ["wiesner_2021_levo_supp", "polk_1989_fq_cations"]
    },
    curcumin: {
      id: "curcumin",
      name: "姜黄素",
      enName: "Curcumin",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 500,
      summary: "姜黄根茎核心多酚活性成分，广泛用于炎症信号通路（NF-κB/COX）与抗氧化平衡机制研究；天然游离态口服生物利用度低，故工艺载体决定实效。",
      preferredForms: ["磷脂复合物（Meriva Phytosome）", "天然姜黄挥发油增溶（BCM-95 / Curcugreen）", "固体脂质颗粒/胶束（Longvida / Theracurmin，无黑胡椒碱）"],
      cautionForms: ["依赖黑胡椒碱（BioPerine / Piperine）增效款（抑制 CYP3A4 与 P-gp，合并处方药风险显著）", "普通未增溶生姜黄粉（吸收极低）"],
      timingSlot: "lunch_after",
      timingReason: "脂溶性多酚随含油脂正餐服用吸收更好，优先选择不依赖黑胡椒素的磷脂或微粒增溶技术。",
      storageTip: "避光干燥密封保存。",
      ulNote: "胆道梗阻或胆结石急性发作期人群慎用（姜黄素具促胆囊收缩作用）；合并华法林、抗血小板药或免疫抑制剂前须咨询医师。",
      citations: ["bhardwaj_2002_piperine", "holbrook_2005_warfarin"]
    },
    alcar: {
      id: "alcar",
      name: "乙酰左旋肉碱（ALCAR）",
      enName: "Acetyl-L-Carnitine (ALCAR)",
      cat: "mito",
      unit: "mg",
      defaultTarget: 500,
      summary: "具乙酰基修饰的左旋肉碱，较普通肉碱更易跨越血脑屏障，参与长链脂肪酸转运入线粒体氧化及脑内乙酰胆碱合成。",
      preferredForms: ["盐酸乙酰左旋肉碱（纯度明确、稳定性好）"],
      cautionForms: ["晚间或睡前服用（易引发中枢清醒影响入睡）", "与未明确乙酰化的普通左旋肉碱混为一谈"],
      timingSlot: "breakfast_after",
      timingReason: "晨起空腹或早餐后服用，训练日可挪至上午或训练前；避免下午 15:00 后服用以防影响睡眠。",
      storageTip: "极易吸潮结块发酸，务必拧紧盖子、保留干燥剂并置干燥阴凉处。",
      ulNote: "日常研究常见 500–1500 mg/日；甲状腺功能亢进人群慎用高剂量肉碱类成分，有癫痫史者须先咨询专科医师。",
      evidenceNote: "营养搭配实践参考",
      citations: []
    },
    creatine: {
      id: "creatine",
      name: "一水肌酸",
      enName: "Creatine Monohydrate",
      cat: "performance",
      unit: "g",
      defaultTarget: 3,
      summary: "骨骼肌与大脑高能磷酸键缓冲系统（ATP-PCr）核心底物，ISSN 官方立场声明确认其在高强度运动表现与脑能量代谢支持中研究证据较充分、经济性较好。",
      preferredForms: ["微粉化一水肌酸（溶解快、主流参考形态）", "Creapure德国高纯一水肌酸"],
      cautionForms: ["高溢价但缺乏优于一水肌酸证据的盐酸肌酸/缓冲肌酸/液态肌酸（液态长期静置易降解为肌酐）"],
      timingSlot: "lunch_after",
      timingReason: "肌酸起效依赖组织长期饱和而非即时刺激，每日固定 3–5 g 随餐或训练后配合碳水/蛋白服用即可，无需冲击期，并保证充足饮水。",
      storageTip: "严防受潮结块，取后密封阴凉保存。",
      ulNote: "健康成人每日 3–5 g 长期安全性记录良好；补充肌酸会自然轻度抬升体检血肌酐（并非肾损伤，查肾功建议加看胱抑素 C），原有慢性肾病者须遵医嘱。",
      citations: ["kreider_2017_creatine_issn"]
    },
    ala: {
      id: "ala",
      name: "硫辛酸（R-ALA）",
      enName: "Alpha-Lipoic Acid (R-ALA / Na-R-ALA)",
      cat: "antioxidant",
      unit: "mg",
      defaultTarget: 100,
      summary: "兼具水溶与脂溶特性的线粒体脱氢酶辅因子，可循环再生维生素 C、E 及谷胱甘肽。天然 R-对映体生物利用度显著高于消旋混杂的 S-型（约 1:2 效价折算）。",
      preferredForms: ["稳定化 R-硫辛酸钠（Na-R-ALA，热稳定防聚合、峰值高）", "纯 R-硫辛酸（R-ALA）"],
      cautionForms: ["普通消旋 α-硫辛酸（含 50% 非天然 S-型，需按约 2 倍剂量折算效价）", "随大餐或矿物质同服（餐食显著拉低血药浓度并易与矿物质螯合）"],
      timingSlot: "wake_empty",
      timingReason: "人体药代试验证实进食会明显降低硫辛酸对映体吸收，建议晨起空腹或餐前 30–60 分钟服用；胃敏感者可换稳定化 Na-R-ALA 或与餐食错开 2 小时。",
      storageTip: "未稳定化的纯 R-ALA 对高温敏感易聚合失活，建议低温干燥密封保存。",
      ulNote: "常见 R-ALA 100–300 mg/日（对应消旋 200–600 mg/日）；正在使用胰岛素或降糖药者合用需监测防低血糖，亦须与左甲状腺素错开时段。",
      citations: ["gleiter_1996_rala_pk", "wiesner_2021_levo_supp"]
    },
    tudca: {
      id: "tudca",
      name: "TUDCA（牛磺熊去氧胆酸）",
      enName: "Tauroursodeoxycholic Acid (TUDCA)",
      cat: "specialty",
      unit: "mg",
      defaultTarget: 250,
      summary: "内源性亲水性胆汁酸衍生物，在基础与临床研究中广泛探讨其在胆汁酸流动性与内质网应激稳态中的生理作用。",
      preferredForms: ["单方明示毫克数的纯 TUDCA 胶囊（常规 250 mg/粒）"],
      cautionForms: ["与其他高刺激提取物捆绑且未明示 TUDCA 净含量的专有混合物", "饮酒前后直接服用（酒精代谢期不建议同服胆汁酸类）"],
      timingSlot: "dinner_after",
      timingReason: "随正餐服用既贴合生理胆汁分泌节律，又可缓解空腹可能引起的轻度上腹不适或腹泻。",
      storageTip: "防潮干燥密封阴凉存放。",
      ulNote: "常规参考 250–500 mg/日；存在胆道完全梗阻、急性胆囊炎或正在服用处方熊去氧胆酸者切勿自行叠加，请遵肝胆专科医嘱。",
      evidenceNote: "营养搭配实践参考（基础机制与耐受资料，本库暂未挂载 TUDCA 独立人体 RCT DOI）",
      citations: []
    },
    forskolin: {
      id: "forskolin",
      name: "毛喉素",
      enName: "Forskolin (Coleus forskohlii)",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 25,
      summary: "源自毛喉鞘蕊花的二萜类天然活性分子，PNAS 经典研究确立其直接激活腺苷酸环化酶（AC）以提升细胞内 cAMP 第二信使的作用机制。",
      preferredForms: ["标准化提取物（明示 Forskolin 净毫克数，如 10%–20% 标准化提取物提供 20–50 mg 净毛喉素）"],
      cautionForms: ["仅标草本粗粉重量却不标毛喉素净含量的产品", "下午 15:00 后或晚间服用（易致交感兴奋影响睡眠）"],
      timingSlot: "breakfast_plus2h",
      timingReason: "须安排在上午或下午 15:00 前服用，可与木犀草素构成日间 cAMP 通路协同；避免与大剂量强抗氧化剂同槽。",
      storageTip: "阴凉干燥避光密封保存。",
      ulNote: "可能轻度舒张血管或增加胃酸分泌；服用 β 受体阻滞剂、降压药、抗凝药或有消化性溃疡及低血压倾向者慎用。",
      citations: ["seamon_1981_forskolin_pnas"]
    },
    luteolin: {
      id: "luteolin",
      name: "木犀草素",
      enName: "Luteolin",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 100,
      summary: "天然黄酮类植物活性成分，生化药理研究证实其可抑制多种磷酸二酯酶（尤其 PDE4）活性，在细胞信号通路中延缓 cAMP 降解，常与毛喉素构成日间协同。",
      preferredForms: ["高纯度木犀草素单方或配芦丁复配（明示净毫克数，如 50–100 mg）", "脂质体/油基增溶木犀草素"],
      cautionForms: ["下午 15:00 后与毛喉素联用（可能影响入睡节律）", "添加黑胡椒碱的配方（合并处方药风险高）"],
      timingSlot: "breakfast_plus2h",
      timingReason: "建议上午或下午 15:00 前随轻食或餐后服用；与毛喉素协同于日间 cAMP 窗口，避开夜间及同期高剂量 NAC/维C/ALA。",
      storageTip: "避光防潮密封存放。",
      ulNote: "日常参考 50–100 mg/日；黄酮类可能轻度影响部分药物代谢酶，合并窄治疗窗处方药（如免疫抑制剂）前应先咨询药师。",
      citations: ["ko_2004_luteolin_pde", "bhardwaj_2002_piperine"]
    },
    rutin: {
      id: "rutin",
      name: "芦丁（芸香苷）",
      enName: "Rutin",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 250,
      summary: "槲皮素与芸香糖结合形成的天然生物类黄酮苷，在微循环毛细血管脆性、抗氧化及与维生素 C 协同研究中被广泛关注。",
      preferredForms: ["槐米提取高纯度芦丁单方（明示净毫克数）", "与木犀草素或维 C 的经典黄酮复配"],
      cautionForms: ["无净含量标注的混合柑橘果皮粗粉"],
      timingSlot: "breakfast_after",
      timingReason: "随早/午餐服用吸收温和，可与维生素 C 搭配；若用于辅助木犀草素配方则同步放日间。",
      storageTip: "避光干燥密封存放。",
      ulNote: "常规补充参考 200–500 mg/日，耐受性良好；合并华法林等抗凝药时高剂量生物类黄酮宜告知医师监测。",
      citations: ["ko_2004_luteolin_pde", "holbrook_2005_warfarin"]
    },
    lactoferrin: {
      id: "lactoferrin",
      name: "乳铁蛋白",
      enName: "Lactoferrin",
      cat: "specialty",
      unit: "mg",
      defaultTarget: 250,
      summary: "天然存在于乳汁与黏膜分泌液中的铁结合糖蛋白，参与肠道铁转运调节、铁稳态缓冲及黏膜先天免疫微环境维护。",
      preferredForms: ["低铁饱和度脱铁/天然乳铁蛋白（Apo-Lactoferrin，冷冻干燥保活、肠溶胶囊更佳）"],
      cautionForms: ["高温冲泡失活或普通乳清蛋白混充未标明乳铁蛋白净毫克数的产品", "对牛乳蛋白严重过敏人群禁用"],
      timingSlot: "wake_empty",
      timingReason: "优先晨起空腹或两餐之间用常温水送服（切忌热水），以减少胃蛋白酶与食团停留对糖蛋白空间构象的破坏；肠溶胶囊可放宽至随餐。",
      storageTip: "严格阴凉干燥避光保存，远离高温环境防蛋白变性失活。",
      ulNote: "日常参考 200–300 mg/日；牛乳蛋白过敏者禁用，免疫抑制用药人群使用前需咨询专科医师。",
      evidenceNote: "营养搭配实践参考",
      citations: []
    },
    calcium: {
      id: "calcium",
      name: "钙（元素钙）",
      enName: "Calcium (Elemental)",
      cat: "mineral",
      unit: "mg",
      defaultTarget: 500,
      summary: "骨骼与牙齿矿化的主体矿物质，同时参与肌肉收缩、神经传导与凝血信号。补充剂须按“元素钙净重”核算，并优先从奶类、豆制品等膳食获取，补充剂只补缺口。",
      preferredForms: ["柠檬酸钙（不依赖胃酸、空腹亦可吸收）", "苹果酸/柠檬酸苹果酸钙", "甘氨酸螯合钙（胃肠温和）"],
      cautionForms: ["碳酸钙空腹或抑酸药期间服用（依赖胃酸、易胀气便秘）", "单次元素钙 >500 mg 一次吞服（吸收比例下降）", "来源不明的贝壳/骨粉钙（需关注重金属检测）"],
      timingSlot: "dinner_after",
      timingReason: "碳酸钙须随餐借助胃酸吸收，柠檬酸钙可随餐或餐间；单次元素钙 <=500 mg 分次服用吸收比例更高；与铁剂、锌剂、左甲状腺素、喹诺酮/四环素类须错开时段。",
      storageTip: "干燥密封常温保存，咀嚼片与粉剂开封后防潮。",
      ulNote: "中国 DRIs 2023 成人钙 UL 为 2000 mg/日，美国 NIH ODS 成人 UL 为 2500 mg/日（51 岁以上 2000 mg/日），EFSA 为 2500 mg/日（均为膳食 + 补充剂合计）；有肾结石史或高钙血症倾向者补钙前请咨询医生。",
      citations: ["sakhaee_1999_ca_citrate", "harvey_1988_ca_dose", "bolland_2010_ca_bmj", "efsa_2012_ca_ul", "hallberg_1991_ca_fe", "singh_2000_ca_t4_jama"]
    },
    iron: {
      id: "iron",
      name: "铁（元素铁）",
      enName: "Iron (Elemental)",
      cat: "mineral",
      unit: "mg",
      defaultTarget: 18,
      summary: "血红蛋白与肌红蛋白携氧、线粒体细胞色素电子传递的必需元素。铁“缺也不行、多也不行”，建议先查血常规与铁蛋白再决定是否补充，男性与绝经后女性一般无需常规补铁。",
      preferredForms: ["双甘氨酸亚铁（Ferrochel，胃肠温和、低剂量即可）", "血红素铁（吸收受膳食影响小）", "多糖铁复合物/羰基铁"],
      cautionForms: ["硫酸亚铁大剂量（恶心、便秘、黑便等胃肠反应较多）", "未查铁蛋白即长期高剂量补铁（铁过负荷风险）", "与钙剂、茶、咖啡同时服用（显著降低吸收）"],
      timingSlot: "breakfast_plus2h",
      timingReason: "空腹或两餐间配合维生素 C 吸收较好，胃部不适者可随少量餐食；与钙/镁/锌补剂、茶咖啡及左甲状腺素、喹诺酮/四环素类至少间隔 2–4 小时；隔日一次单剂吸收比例往往高于每日多次。",
      storageTip: "置于儿童无法触及处（儿童误服铁剂风险高），干燥密封保存。",
      ulNote: "中国 DRIs 2023 成人铁 UL 为 42 mg/日，美国 NIH ODS 成人 UL 为 45 mg/日；血色病或铁蛋白偏高者禁止自行补铁，长期补充须定期复查血常规与铁蛋白。",
      citations: ["milman_2014_fe_bisgly", "moretti_2015_fe_hepcidin", "tolkien_2015_fe_sulfate_gi", "hallberg_1991_ca_fe", "hurrell_2010_vitc_iron", "campbell_1992_fe_t4"]
    },
    iodine: {
      id: "iodine",
      name: "碘",
      enName: "Iodine",
      cat: "mineral",
      unit: "mcg",
      defaultTarget: 150,
      summary: "甲状腺激素 T3/T4 合成的必需原料。我国普遍食用碘盐，多数人膳食碘已充足，补充剂需先评估饮食与甲状腺状况，碘不足与过量都可能影响甲状腺功能。",
      preferredForms: ["标明每份碘含量的海带（Kelp）提取物", "定量碘化物（剂量精确）"],
      cautionForms: ["未标明碘含量的海藻粉（含量波动可达数十倍）", "已食用碘盐且常吃海产品者再叠加高剂量碘补剂", "甲状腺疾病或服用胺碘酮/抗甲状腺药物者自行补碘"],
      timingSlot: "breakfast_after",
      timingReason: "随早餐服用即可；甲状腺功能异常、桥本甲状腺炎或孕期人群须先咨询内分泌科医生确定是否需要补碘。",
      storageTip: "避光密封阴凉保存，防止碘挥发损失。",
      ulNote: "中国 DRIs 2023 成人碘 UL 为 600 mcg/日，美国 NIH ODS 成人 UL 为 1100 mcg/日；已食用碘盐者日常补充参考不超过 150 mcg。",
      citations: ["zimmermann_2008_iodine_lancet", "leung_2014_iodine_excess", "martino_2001_amiodarone"]
    },
    boron: {
      id: "boron",
      name: "硼",
      enName: "Boron",
      cat: "mineral",
      unit: "mg",
      defaultTarget: 3,
      summary: "超微量矿物质，人体研究提示其与钙、镁及维生素 D 代谢和骨骼健康相关，常作为骨骼配方中的协同成分。",
      preferredForms: ["甘氨酸硼/螯合硼", "果糖硼酸钙（FruiteX-B）", "柠檬酸硼"],
      cautionForms: ["单日 >10 mg 的高剂量长期补充（超出 EFSA 上限）", "孕期与激素敏感状况人群自行使用高剂量"],
      timingSlot: "dinner_after",
      timingReason: "随正餐服用即可，可与钙、镁、维生素 D 同餐作为骨骼营养组合。",
      storageTip: "干燥密封常温保存。",
      ulNote: "中国 DRIs 未设硼 UL；美国 IOM/NIH 成人 UL 为 20 mg/日，EFSA 为 10 mg/日；日常补充以约 3 mg/日为常见参考。",
      citations: ["nielsen_2014_boron"]
    },
    chromium: {
      id: "chromium",
      name: "铬",
      enName: "Chromium",
      cat: "mineral",
      unit: "mcg",
      defaultTarget: 200,
      summary: "微量元素，参与胰岛素信号相关的糖脂代谢研究。人体试验结果不一致，仅适合作为代谢营养方案中的辅助成分，膳食营养素不能代替药物。",
      preferredForms: ["吡啶甲酸铬（研究最多）", "烟酸铬/螯合铬", "GTF 酵母铬"],
      cautionForms: ["单日 >1000 mcg 长期高剂量", "正在使用胰岛素或口服降糖类药物者未经医生评估即叠加"],
      timingSlot: "lunch_after",
      timingReason: "随正餐服用；正在使用降糖类药物者合用时须遵医嘱加强血糖监测，警惕低血糖。",
      storageTip: "干燥密封常温保存。",
      ulNote: "中国 DRIs 与美国 NIH ODS 均未设铬 UL，常见补充参考 50–200 mcg/日；肝肾功能不全者慎用高剂量。",
      citations: ["suksomboon_2014_chromium_meta"]
    },
    theanine: {
      id: "theanine",
      name: "L-茶氨酸",
      enName: "L-Theanine",
      cat: "amino",
      unit: "mg",
      defaultTarget: 200,
      summary: "茶叶特有的游离氨基酸，人体研究显示其可支持放松而不困倦的平静专注状态，与咖啡因同用时可缓冲紧张感，也常用于晚间放松组合。",
      preferredForms: ["Suntheanine 发酵左旋茶氨酸（纯 L-型）", "L-茶氨酸（明示左旋）"],
      cautionForms: ["未标明 L-型的消旋茶氨酸", "与镇静安眠类药物叠加使用前未咨询医生"],
      timingSlot: "breakfast_plus2h",
      timingReason: "日间专注可在上午与咖啡/茶同用；用于放松时可安排在晚餐后或睡前 30–60 分钟，空腹或随餐均可。",
      storageTip: "干燥密封常温保存。",
      ulNote: "中国与美国均未设 UL，研究常用 100–400 mg/日，耐受性良好；低血压倾向者注意。",
      citations: ["hidese_2019_theanine", "owen_2008_theanine_caffeine"]
    },
    choline: {
      id: "choline",
      name: "胆碱",
      enName: "Choline (CDP-Choline / Alpha-GPC)",
      cat: "lipid",
      unit: "mg",
      defaultTarget: 300,
      summary: "必需营养素，参与神经递质乙酰胆碱、细胞膜磷脂合成及甲基代谢。多数人膳食摄入低于适宜摄入量，胞磷胆碱与 Alpha-GPC 为常见高效形态。",
      preferredForms: ["胞磷胆碱（CDP-Choline / Cognizin）", "Alpha-GPC（甘油磷酸胆碱）", "磷脂酰胆碱（卵磷脂来源）"],
      cautionForms: ["把化合物总重误当胆碱净重（胞磷胆碱含胆碱约 18%，Alpha-GPC 约 40%）", "超大剂量胆碱盐（鱼腥体味、胃肠不适及 TMAO 升高争议）"],
      timingSlot: "breakfast_after",
      timingReason: "用于日间专注时随早餐或上午服用，晚间服用部分人可能影响入睡；与 L-茶氨酸同用构成日间组合。",
      storageTip: "Alpha-GPC 与胆碱盐极易吸潮，务必密封并保留干燥剂。",
      ulNote: "中国 DRIs 2023 成人胆碱 UL 为 3000 mg/日，美国 NIH ODS 成人 UL 为 3500 mg/日；适宜摄入量成年男性约 500–550 mg/日、女性约 400–425 mg/日（膳食 + 补充剂）。",
      citations: ["zeisel_2009_choline", "nakazaki_2021_citicoline", "wang_2011_tmao_nature"]
    },
    ps: {
      id: "ps",
      name: "磷脂酰丝氨酸（PS）",
      enName: "Phosphatidylserine",
      cat: "lipid",
      unit: "mg",
      defaultTarget: 100,
      summary: "神经细胞膜内层的关键磷脂，参与突触信号与细胞膜流动性；人体研究主要集中在中老年记忆主诉人群，证据规模有限。",
      preferredForms: ["向日葵源 PS（Sharp-PS，无大豆致敏原）", "大豆源 PS"],
      cautionForms: ["早期牛脑源 PS（已基本淘汰）", "与抗凝药合用前未咨询医生"],
      timingSlot: "lunch_after",
      timingReason: "脂溶性磷脂随餐服用更平稳，可分早晚两次。",
      storageTip: "避光阴凉密封保存，防止磷脂氧化。",
      ulNote: "未设 UL，研究常用 100–300 mg/日，耐受性良好。",
      citations: ["katokataoka_2010_ps"]
    },
    gaba: {
      id: "gaba",
      name: "γ-氨基丁酸（GABA）",
      enName: "Gamma-Aminobutyric Acid (GABA)",
      cat: "sleep",
      unit: "mg",
      defaultTarget: 200,
      summary: "中枢抑制性神经递质。口服 GABA 能否透过血脑屏障仍有争议，人体证据有限，适合作为晚间放松组合中的探索性成分。",
      preferredForms: ["PharmaGABA 天然发酵 GABA", "普通 GABA（明示净毫克数）"],
      cautionForms: ["与镇静安眠类或抗高血压类药物叠加使用前未咨询医生", "期待其产生药物样强效镇静"],
      timingSlot: "bedtime",
      timingReason: "睡前 30–60 分钟服用；部分人初次服用可能出现短暂皮肤刺麻感，属常见反应。",
      storageTip: "干燥密封常温保存。",
      ulNote: "未设 UL，研究常用 100–750 mg/日；孕哺期人群缺乏安全数据不建议使用。",
      citations: ["hepsomali_2020_gaba"]
    },
    ashwagandha: {
      id: "ashwagandha",
      name: "南非醉茄",
      enName: "Ashwagandha (Withania somnifera)",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 600,
      summary: "传统阿育吠陀适应原草本，多项随机试验在压力感、皮质醇与睡眠指标上观察到改善；但存在罕见肝损伤个案及甲状腺指标影响，需谨慎人群明确。",
      preferredForms: ["KSM-66 根部全谱提取物（研究较多）", "Sensoril 根叶提取物", "Shoden 高纯度提取物（低剂量）"],
      cautionForms: ["孕期哺乳期、自身免疫活跃或甲亢人群", "服用甲状腺激素、抗甲状腺药物、镇静安眠药或免疫抑制剂者自行合用", "出现乏力、黄疸、深色尿时继续服用"],
      timingSlot: "dinner_after",
      timingReason: "用于晚间放松与睡眠时随晚餐或睡前服用；用于日间抗压可分早晚两次随餐。建议连续使用 8–12 周后评估，避免无限期长期服用。",
      storageTip: "干燥避光密封保存。",
      ulNote: "未设 UL，研究常用 KSM-66 300–600 mg/日；已有肝病或用药复杂者使用前咨询医生，使用期间如出现肝功能异常症状立即停用。",
      citations: ["chandrasekhar_2012_ash", "langade_2019_ash_sleep", "bjornsson_2020_ash_liver", "sharma_2018_ash_thyroid"]
    },
    rhodiola: {
      id: "rhodiola",
      name: "红景天",
      enName: "Rhodiola rosea",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 300,
      summary: "高寒地区适应原植物，标准化提取物（含红景天苷与洛塞维）在压力相关疲劳的随机试验中有一定支持，整体证据质量中等偏低。",
      preferredForms: ["标准化红景天提取物（3% 洛塞维 + 1% 红景天苷）"],
      cautionForms: ["未标明标准化含量的普通根粉", "双相情感障碍或服用抗抑郁药者自行使用", "傍晚后服用（部分人影响入睡）"],
      timingSlot: "breakfast_after",
      timingReason: "建议早晨或上午空腹/随早餐服用，避免下午晚些时候服用影响睡眠。",
      storageTip: "干燥避光密封保存。",
      ulNote: "未设 UL，研究常用 200–600 mg/日标准化提取物；孕哺期缺乏安全数据。",
      citations: ["olsson_2009_rhodiola"]
    },
    bacopa: {
      id: "bacopa",
      name: "假马齿苋",
      enName: "Bacopa monnieri",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 300,
      summary: "阿育吠陀传统草本，标准化提取物（含假马齿苋皂苷）在多项随机试验中观察到注意力与记忆速度指标改善，需持续服用 8–12 周以上。",
      preferredForms: ["专利标准化提取物（Bacognize / Synapsa）", "标准化提取物（>=20% 假马齿苋皂苷）"],
      cautionForms: ["空腹服用（易恶心、胃肠不适）", "与甲状腺药物或胆碱酯酶抑制剂合用前未咨询医生"],
      timingSlot: "dinner_after",
      timingReason: "随含油脂正餐服用可减少胃肠不适并利于脂溶性皂苷吸收，部分人服后略感困倦，晚餐时段更合适。",
      storageTip: "干燥避光密封保存。",
      ulNote: "未设 UL，研究常用 300–600 mg/日标准化提取物；孕哺期不建议使用。",
      citations: ["kongkeaw_2014_bacopa_meta"]
    },
    lions_mane: {
      id: "lions_mane",
      name: "猴头菇提取物",
      enName: "Lion's Mane (Hericium erinaceus)",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 1000,
      summary: "药食同源菌菇，含猴头菌酮与猴头菌素等活性成分，小样本人体试验在认知指标上有初步信号，证据仍处于早期阶段。",
      preferredForms: ["子实体提取物（明示多糖/β-葡聚糖含量）", "子实体 + 菌丝体全谱"],
      cautionForms: ["以谷物培养基为主、β-葡聚糖含量低的菌丝体粉", "菌菇过敏者"],
      timingSlot: "breakfast_after",
      timingReason: "随早餐或午餐服用即可，可分次。",
      storageTip: "干燥密封保存，防潮防虫。",
      ulNote: "未设 UL，研究常用 1000–3000 mg/日（以子实体计）；凝血功能异常或术前人群使用前咨询医生。",
      citations: ["mori_2009_lionsmane"]
    },
    astaxanthin: {
      id: "astaxanthin",
      name: "虾青素",
      enName: "Astaxanthin",
      cat: "antioxidant",
      unit: "mg",
      defaultTarget: 6,
      summary: "雨生红球藻来源的脂溶性类胡萝卜素，可横跨细胞膜双层发挥抗氧化作用，人体研究涉及皮肤光老化、眼疲劳与运动恢复等指标。",
      preferredForms: ["天然雨生红球藻虾青素（AstaReal / BioAstin）", "油溶软胶囊"],
      cautionForms: ["合成虾青素（多用于饲料，人体数据少）", "未标明虾青素净毫克数的藻粉"],
      timingSlot: "lunch_after",
      timingReason: "脂溶性成分随含油脂正餐服用，可与鱼油、叶黄素同餐。",
      storageTip: "避光阴凉密封保存，防止氧化褪色。",
      ulNote: "未设中国/美国 UL；EFSA 2020 评估成人每日 8 mg 补充剂摄入不引起安全担忧，研究常用 4–12 mg/日。",
      citations: ["ito_2018_asta_skin"]
    },
    quercetin: {
      id: "quercetin",
      name: "槲皮素",
      enName: "Quercetin",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 500,
      summary: "洋葱、苹果等果蔬中常见的黄酮醇，参与抗氧化与组胺稳态等机制研究；普通形态口服吸收很低，植物体（Phytosome）形态吸收明显更高。",
      preferredForms: ["槲皮素植物体（Quercetin Phytosome）", "EMIQ 酶修饰异槲皮苷", "二水槲皮素配维 C/菠萝蛋白酶"],
      cautionForms: ["长期每日 >1 g 高剂量", "肾功能受损者", "服用经 CYP 酶/P-gp 代谢的窄治疗窗药物者自行合用"],
      timingSlot: "lunch_after",
      timingReason: "随含油脂正餐服用利于吸收；与抗生素喹诺酮类须间隔服用。",
      storageTip: "避光干燥密封保存。",
      ulNote: "未设 UL，研究显示每日 <=1 g、12 周以内总体耐受良好；用药复杂者使用前咨询药师。",
      citations: ["riva_2019_quercetin_phyto", "andres_2018_quercetin_safety"]
    },
    berberine: {
      id: "berberine",
      name: "小檗碱（黄连素）",
      enName: "Berberine",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 1000,
      summary: "黄连、黄柏等植物中的生物碱，人体研究涉及糖脂代谢与肠道菌群等指标；同时会抑制多种 CYP 代谢酶，药物相互作用风险须重视，膳食营养素不能代替药物。",
      preferredForms: ["二氢小檗碱（吸收效率更高、剂量更低）", "盐酸小檗碱（分次随餐）"],
      cautionForms: ["孕期哺乳期（禁用）", "正在服用降糖类药物、环孢素、他汀或其他窄治疗窗药物者自行合用", "单次大剂量空腹服用（胃肠不适、便秘）"],
      timingSlot: "lunch_after",
      timingReason: "建议每日 2–3 次随餐服用（餐前或餐中），可减轻胃肠不适；与降糖类药物合用需遵医嘱监测血糖。",
      storageTip: "避光干燥密封保存。",
      ulNote: "未设 UL，研究常用盐酸小檗碱 900–1500 mg/日分次；肝功能异常者、新生儿相关人群禁用。",
      citations: ["lan_2015_berberine_meta", "guo_2012_berberine_cyp", "moon_2021_dhb"]
    },
    resveratrol: {
      id: "resveratrol",
      name: "白藜芦醇 / 紫檀芪",
      enName: "Resveratrol / Pterostilbene",
      cat: "antioxidant",
      unit: "mg",
      defaultTarget: 250,
      summary: "葡萄皮与虎杖中的二苯乙烯类多酚，长寿通路（Sirtuins）研究热点；人体口服后代谢极快、生物利用度很低，人体硬终点证据仍缺乏。",
      preferredForms: ["反式白藜芦醇（Trans-Resveratrol，明示纯度）", "紫檀芪（Pterostilbene，二甲基化衍生物，代谢更稳定）"],
      cautionForms: ["含量不明的虎杖粗提物（含大黄素致轻泻）", "与抗凝/抗血小板药合用前未咨询医生"],
      timingSlot: "lunch_after",
      timingReason: "随含油脂餐食服用可略增吸收；术前 1–2 周应按医生建议停用。",
      storageTip: "避光阴凉密封保存。",
      ulNote: "未设 UL，研究常用 150–500 mg/日；高剂量（>1 g/日）胃肠不适明显增多。",
      citations: ["walle_2004_resveratrol"]
    },
    silymarin: {
      id: "silymarin",
      name: "水飞蓟素",
      enName: "Silymarin (Milk Thistle)",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 280,
      summary: "水飞蓟种子提取的黄酮木脂素复合物（主要活性为水飞蓟宾），长期用于肝脏营养研究；普通形态吸收低，与磷脂结合的植物体形态吸收更高。",
      preferredForms: ["水飞蓟宾植物体（Siliphos，磷脂复合）", "标准化水飞蓟素（80% 含量）"],
      cautionForms: ["菊科植物过敏者", "服用经 CYP2C9/3A4 代谢的窄治疗窗药物者自行合用"],
      timingSlot: "lunch_after",
      timingReason: "随正餐服用，可分 2–3 次；与他汀、抗凝药等合用前咨询药师。",
      storageTip: "干燥避光密封保存。",
      ulNote: "未设 UL，研究常用标准化水飞蓟素 140–420 mg/日，耐受性良好，偶见轻度腹泻。",
      citations: ["barzaghi_1990_silybin_pc"]
    },
    pqq: {
      id: "pqq",
      name: "吡咯喹啉醌（PQQ）",
      enName: "Pyrroloquinoline Quinone (PQQ)",
      cat: "mito",
      unit: "mg",
      defaultTarget: 20,
      summary: "具氧化还原循环能力的辅因子样分子，动物与小样本人体研究涉及线粒体生物合成与炎症指标，常与 CoQ10 搭配用于线粒体营养方案。",
      preferredForms: ["专利发酵 PQQ 二钠盐（BioPQQ / MGCPQQ）"],
      cautionForms: ["来源与纯度不明的低价 PQQ", "孕期哺乳期（缺乏安全数据）"],
      timingSlot: "breakfast_after",
      timingReason: "随早餐或午餐服用，可与 CoQ10 同餐。",
      storageTip: "避光干燥密封保存。",
      ulNote: "未设中国/美国 UL；EFSA 新资源食品评估以成人每日 20 mg PQQ 二钠盐为评估摄入水平，日常参考 10–20 mg/日。",
      citations: ["harris_2013_pqq"]
    },
    collagen: {
      id: "collagen",
      name: "胶原蛋白肽",
      enName: "Collagen Peptides / UC-II",
      cat: "specialty",
      unit: "g",
      defaultTarget: 5,
      summary: "水解胶原蛋白肽可提供脯氨酸、羟脯氨酸等特征肽段，随机试验在皮肤弹性与关节舒适度上观察到改善；非变性 II 型胶原（UC-II）作用机制不同，剂量仅约 40 mg（0.04 g）。",
      preferredForms: ["水解胶原蛋白肽（明示分子量与每日克数）", "非变性 II 型胶原 UC-II（40 mg/日）", "海洋鱼胶原蛋白肽"],
      cautionForms: ["把 UC-II 的 40 mg 与胶原蛋白肽的克级剂量混为一谈", "鱼类或牛源过敏者未核对来源", "高糖口服液型产品"],
      timingSlot: "breakfast_plus2h",
      timingReason: "胶原蛋白肽可空腹或随餐，搭配维生素 C 作为胶原合成辅因子；UC-II 通常睡前或空腹单独服用。",
      storageTip: "粉剂开封后防潮密封，液体型开封后冷藏。",
      ulNote: "未设 UL，胶原蛋白肽研究常用 2.5–10 g/日，UC-II 常用 40 mg/日；肾功能不全需限制蛋白质者计入总蛋白摄入。",
      citations: ["proksch_2014_collagen_skin", "demiranda_2021_collagen_meta", "lugo_2016_uc2", "shaw_2017_vitc_collagen"]
    },
    hyaluronic: {
      id: "hyaluronic",
      name: "透明质酸（口服）",
      enName: "Hyaluronic Acid (Oral)",
      cat: "specialty",
      unit: "mg",
      defaultTarget: 120,
      summary: "皮肤与关节滑液中的高分子多糖，口服后经肠道降解吸收，随机试验在干燥皮肤含水量指标上观察到改善。",
      preferredForms: ["口服透明质酸钠（明示每日毫克数）"],
      cautionForms: ["仅含微量透明质酸的高糖饮品", "期待替代外用保湿或医美项目"],
      timingSlot: "breakfast_plus2h",
      timingReason: "空腹或随餐均可，可与胶原蛋白肽、维生素 C 同时段服用。",
      storageTip: "干燥密封常温保存。",
      ulNote: "未设 UL，研究常用 80–240 mg/日，耐受性良好。",
      citations: ["kawada_2014_ha_skin"]
    },
    msm: {
      id: "msm",
      name: "二甲基砜（MSM）",
      enName: "Methylsulfonylmethane (MSM)",
      cat: "specialty",
      unit: "mg",
      defaultTarget: 1500,
      summary: "天然有机硫化合物，提供合成结缔组织所需的硫，小样本随机试验在关节疼痛与功能评分上观察到改善。",
      preferredForms: ["OptiMSM 蒸馏纯化 MSM"],
      cautionForms: ["纯度与重结晶工艺不明的低价 MSM", "单次大剂量（胃肠胀气、腹泻）"],
      timingSlot: "lunch_after",
      timingReason: "随餐分次服用胃肠耐受更好，可从小剂量逐步加量。",
      storageTip: "干燥密封常温保存。",
      ulNote: "未设 UL，研究常用 1500–6000 mg/日，美国 GRAS 认定以约 4.8 g/日为评估上限。",
      citations: ["kim_2006_msm"]
    },
    boswellia: {
      id: "boswellia",
      name: "乳香提取物",
      enName: "Boswellia serrata Extract",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 250,
      summary: "印度乳香树脂提取物，活性成分 AKBA 与 5-脂氧合酶通路相关，随机试验与荟萃分析在关节疼痛、僵硬与功能评分上观察到改善。",
      preferredForms: ["专利标准化乳香提取物（5-Loxin / AprèsFlex，AKBA 强化）", "标准化乳香提取物（明示乳香酸含量）"],
      cautionForms: ["未标明乳香酸或 AKBA 含量的粗树脂粉", "孕期及与抗凝药合用前未咨询医生"],
      timingSlot: "lunch_after",
      timingReason: "脂溶性乳香酸随含油脂正餐服用吸收更好，可与姜黄素同餐组合。",
      storageTip: "干燥避光密封保存。",
      ulNote: "未设 UL，研究常用 100–500 mg/日标准化提取物，偶见胃肠不适。",
      citations: ["yu_2020_boswellia_meta"]
    },
    citrulline: {
      id: "citrulline",
      name: "L-瓜氨酸",
      enName: "L-Citrulline",
      cat: "performance",
      unit: "mg",
      defaultTarget: 6000,
      summary: "非蛋白质氨基酸，在体内转化为精氨酸，参与血管舒张信号与氨代谢；运动营养研究涉及训练容量与肌肉酸痛指标。",
      preferredForms: ["L-瓜氨酸苹果酸（2:1，运动营养常用）", "纯 L-瓜氨酸"],
      cautionForms: ["服用 PDE5 抑制剂、硝酸酯类或抗高血压类药物者自行合用", "低血压倾向者大剂量使用"],
      timingSlot: "lunch_plus2h",
      timingReason: "训练前约 60 分钟服用；非训练日可随餐或分次服用。",
      storageTip: "粉剂易吸潮，密封干燥保存。",
      ulNote: "未设 UL，研究常用纯瓜氨酸 3–6 g/日或瓜氨酸苹果酸 6–8 g/日，耐受性良好。",
      citations: ["perezguisado_2010_citrulline"]
    },
    garlic: {
      id: "garlic",
      name: "大蒜提取物",
      enName: "Garlic Extract (Aged Garlic Extract)",
      cat: "botanical",
      unit: "mg",
      defaultTarget: 600,
      summary: "大蒜含硫化合物（S-烯丙基半胱氨酸、蒜素等）的提取物，研究涉及血压、血脂与血管弹性等心血管营养指标；陈年大蒜提取物气味小、成分稳定。",
      preferredForms: ["陈年大蒜提取物（Aged Garlic Extract，标准化 SAC）", "肠溶标准化蒜素"],
      cautionForms: ["术前 7 天内继续服用（可能增加出血）", "与华法林等抗凝/抗血小板药合用前未咨询医生", "空腹服用高蒜素产品（胃灼热）"],
      timingSlot: "dinner_after",
      timingReason: "随餐服用减少胃部刺激与口气；拟手术前请主动告知医生并按要求提前停用。",
      storageTip: "干燥密封常温保存。",
      ulNote: "未设 UL，研究常用陈年大蒜提取物 600–1200 mg/日；膳食营养素不能代替药物，血压管理请遵医嘱。",
      citations: ["ried_2013_aged_garlic", "macan_2006_garlic_warfarin", "anglee_2001_periop_jama"]
    }
  };

  /**
   * v10 形态生物利用度天梯（formLadder）：formId 与 catalog_nutrients.json 形态 ID 严格一致
   * bioMult 为相对同类“标准形态 = 1.0”的吸收等效参考倍率（仅当文献有量化对比时 >1）；
   * ligandBonus 为每 1 单位主成分附带释放的其他目标营养素量（如甘氨酸镁 1 mg 元素镁 ≈ 6 mg 甘氨酸）。
   */
  const FORM_LADDERS = {
    mag: [
      { formId: "甘氨酸镁", name: "甘氨酸镁 / 双甘氨酸镁", absorption: "良好（氨基酸螯合经二肽通道吸收）", giTolerance: "温和，软便少", specialNote: "元素镁占比约 14.1%，每 1 mg 元素镁附带约 6 mg 甘氨酸；晚间友好", bioMult: 1.0, ligandBonus: { glycine: 6.0 }, tier: "preferred" },
      { formId: "苏糖酸镁(Magtein)", name: "L-苏糖酸镁", absorption: "良好", giTolerance: "温和", specialNote: "元素镁占比仅约 7–8%，单价高，适合关注晚间放松者", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "牛磺酸镁/乙酰牛磺酸镁", name: "牛磺酸镁 / 乙酰牛磺酸镁", absorption: "良好", giTolerance: "温和", specialNote: "每 1 mg 元素镁附带约 10 mg（乙酰型约 11.5 mg）牛磺酸", bioMult: 1.0, ligandBonus: { taurine: 10.0 }, tier: "preferred" },
      { formId: "苹果酸镁", name: "苹果酸镁", absorption: "良好", giTolerance: "温和", specialNote: "苹果酸参与三羧酸循环，适合日间", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "柠檬酸镁", name: "柠檬酸镁", absorption: "良好（水溶性高）", giTolerance: "一般，剂量大时轻泻", specialNote: "性价比好，便秘人群可利用其轻度通便特性", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "复合有机镁", name: "复合有机镁", absorption: "中等至良好", giTolerance: "一般", specialNote: "需核对各盐型比例与元素镁净重", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "碳酸镁/常规镁盐", name: "碳酸镁 / 常规镁盐", absorption: "中等，依赖胃酸", giTolerance: "一般", specialNote: "抑酸药使用者吸收更差", bioMult: 0.8, ligandBonus: null, tier: "standard" },
      { formId: "海洋离子镁/氯化镁", name: "氯化镁 / 海洋离子镁", absorption: "中等", giTolerance: "一般，味苦", specialNote: "液体型便于分次", bioMult: 0.9, ligandBonus: null, tier: "standard" },
      { formId: "氧化镁", name: "氧化镁", absorption: "较低（水溶性差，分数吸收率低）", giTolerance: "较差，易腹泻", specialNote: "元素占比约 60% 显得剂量大，但实际吸收比例低", bioMult: 0.5, ligandBonus: null, tier: "caution" },
      { formId: "复合镁(含氧化镁)", name: "复合镁（含氧化镁）", absorption: "偏低", giTolerance: "较差", specialNote: "标签“多种镁”但以氧化镁为主，需看成分表排序", bioMult: 0.6, ligandBonus: null, tier: "caution" },
      { formId: "缓冲甘氨酸镁(含氧化镁)", name: "缓冲甘氨酸镁（掺氧化镁）", absorption: "偏低", giTolerance: "一般", specialNote: "实际甘氨酸附带量低于纯甘氨酸镁", bioMult: 0.7, ligandBonus: { glycine: 2.0 }, tier: "caution" }
    ],
    b1: [
      { formId: "苯磷硫胺", name: "苯磷硫胺（Benfotiamine）", absorption: "高（脂溶性前体经被动扩散吸收）", giTolerance: "温和", specialNote: "外周血硫胺素水平明显高于同剂量水溶性盐", bioMult: 3.0, ligandBonus: null, tier: "preferred" },
      { formId: "脂溶性硫胺素(TTFD)", name: "TTFD 脂溶性硫胺衍生物", absorption: "较高（脂溶性二硫化物前体）", giTolerance: "温和，少数人有轻微气味", specialNote: "库内款式很少，与苯磷硫胺同属脂溶性前体", bioMult: 2.0, ligandBonus: null, tier: "preferred" },
      { formId: "苯磷硫胺+水溶性B1复合", name: "苯磷硫胺 + 水溶性 B1", absorption: "较高", giTolerance: "温和", specialNote: "兼顾快速与持续", bioMult: 2.0, ligandBonus: null, tier: "good" },
      { formId: "盐酸硫胺素", name: "盐酸硫胺素", absorption: "中等（小肠载体易饱和）", giTolerance: "温和", specialNote: "单次 >10 mg 吸收比例明显下降，分次更好", bioMult: 1.0, ligandBonus: null, tier: "standard" },
      { formId: "硝酸硫胺素", name: "硝酸硫胺素", absorption: "中等", giTolerance: "温和", specialNote: "稳定性好，常见于复合 B", bioMult: 1.0, ligandBonus: null, tier: "standard" }
    ],
    b2: [
      { formId: "游离核黄素", name: "游离核黄素", absorption: "良好（随餐更佳，单次约 25–30 mg 趋于饱和）", giTolerance: "温和", specialNote: "肠道本就需把磷酸核黄素水解为游离态再吸收", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "核黄素-5'-磷酸(R-5-P)", name: "核黄素-5'-磷酸（R-5-P）", absorption: "良好", giTolerance: "温和", specialNote: "溶解度高，价格较高，吸收优势有限", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "游离核黄素+R-5-P复合", name: "游离核黄素 + R-5-P", absorption: "良好", giTolerance: "温和", specialNote: "常见于活性 B 族", bioMult: 1.0, ligandBonus: null, tier: "good" }
    ],
    b3: [
      { formId: "烟酰胺(Niacinamide)", name: "烟酰胺（Niacinamide，日常营养优选）", absorption: "高", giTolerance: "温和不潮红", specialNote: "日常补 B3 首选温和形态（中国 DRIs 烟酰胺 UL 310 mg/日）；避开克级超大剂量即可", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "烟酸(Niacin)", name: "速释烟酸（Nicotinic Acid）", absorption: "高", giTolerance: "可致短暂潮红", specialNote: "经典路径明确，小剂量随餐起步；肝负荷低于缓释型，>=200 mg 须监测肝酶并核对 TMG", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "烟酸+烟酰胺复合", name: "烟酸 + 烟酰胺复合", absorption: "高", giTolerance: "轻度潮红", specialNote: "常见于复合 B 族，核对总 B3 与是否含缓释声明", bioMult: 1.0, ligandBonus: null, tier: "standard" },
      { formId: "肌醇六烟酸酯(无潮红烟酸)", name: "肌醇六烟酸酯（无潮红烟酸）", absorption: "游离烟酸释放率低且不稳定", giTolerance: "不潮红但须留意肝酶", specialNote: "不潮红源于游离烟酸水解吸收很少，临床试验未显效且高剂量亦见肝转氨酶升高报告；日常补 B3 优先温和烟酰胺", bioMult: 0.4, ligandBonus: null, tier: "caution" }
    ],
    b6: [
      { formId: "5'-磷酸吡哆醛(P-5-P)", name: "P-5-P（磷酸吡哆醛，活性态）", absorption: "良好，无需肝脏转化", giTolerance: "温和", specialNote: "全天合计仍须 <=12 mg（EFSA 2023 UL）", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "P-5-P+盐酸吡哆醇复合", name: "P-5-P + 盐酸吡哆醇", absorption: "良好", giTolerance: "温和", specialNote: "注意吡哆醇部分的累计剂量", bioMult: 1.0, ligandBonus: null, tier: "standard" },
      { formId: "盐酸吡哆醇", name: "盐酸吡哆醇", absorption: "高", giTolerance: "温和", specialNote: "高剂量蓄积可竞争抑制 PLP 依赖酶，与外周神经病变相关", bioMult: 1.0, ligandBonus: null, tier: "caution" }
    ],
    b9: [
      { formId: "L-5-甲基四氢叶酸(5-MTHF)", name: "L-5-甲基四氢叶酸", absorption: "良好，绕过 MTHFR 限速步骤", giTolerance: "温和", specialNote: "MTHFR 变异人群更适合；不产生未代谢叶酸蓄积", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "亚叶酸(Folinic Acid)", name: "亚叶酸（Folinic Acid）", absorption: "良好", giTolerance: "温和", specialNote: "非甲基化活性备选", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "天然食物源叶酸", name: "天然食物源叶酸", absorption: "约为补充剂叶酸的 60%", giTolerance: "温和", specialNote: "按 1 mcg = 1 mcg DFE 计", bioMult: 0.6, ligandBonus: null, tier: "good" },
      { formId: "合成叶酸(Folic Acid)", name: "合成叶酸（Folic Acid）", absorption: "高（1 mcg ≈ 1.7 mcg DFE）", giTolerance: "温和", specialNote: "孕前备孕标准形态；MTHFR 变异或高剂量时易出现未代谢叶酸", bioMult: 1.0, ligandBonus: null, tier: "caution" }
    ],
    b12: [
      { formId: "甲钴胺", name: "甲钴胺", absorption: "良好（高剂量经被动扩散约 1%）", giTolerance: "温和", specialNote: "胞质甲基化循环活性形态", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "甲钴胺+腺苷钴胺双活性", name: "甲钴胺 + 辅酶 B12（AdoCbl）", absorption: "良好", giTolerance: "温和", specialNote: "同时覆盖胞质与线粒体两条通路", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "腺苷钴胺", name: "辅酶 B12（AdoCbl）", absorption: "良好", giTolerance: "温和", specialNote: "线粒体甲基丙二酰辅酶 A 通路形态", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "羟钴胺", name: "羟钴胺", absorption: "良好，体内滞留时间长", giTolerance: "温和", specialNote: "不含甲基，对甲基供体敏感者可选", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "氰钴胺", name: "氰钴胺", absorption: "良好且稳定", giTolerance: "温和", specialNote: "需脱氰转化，肾功能不全或吸烟者不优先", bioMult: 1.0, ligandBonus: null, tier: "caution" }
    ],
    d3: [
      { formId: "油溶软胶囊D3", name: "油基软胶囊 D3", absorption: "良好（脂质载体利于微胶粒吸收）", giTolerance: "温和", specialNote: "随含油脂午餐服用", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "液体滴剂D3", name: "油基液体滴剂 D3", absorption: "良好", giTolerance: "温和", specialNote: "剂量灵活，注意每滴含量", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "植物地衣素食D3", name: "地衣来源素食 D3", absorption: "良好", giTolerance: "温和", specialNote: "适合素食者；D3 提升 25(OH)D 的效率高于 D2", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "干粉胶囊/片剂D3", name: "干粉胶囊 / 片剂 D3", absorption: "中等，受餐食脂肪影响大", giTolerance: "温和", specialNote: "低脂饮食时吸收波动大", bioMult: 0.85, ligandBonus: null, tier: "standard" }
    ],
    k2: [
      { formId: "专利反式MK-7(MenaQ7/VitaMK7)", name: "专利全反式 MK-7", absorption: "良好，半衰期约 3 天", giTolerance: "温和", specialNote: "全反式构型比例有保证", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "MK-7(甲萘醌-7)", name: "MK-7（甲萘醌-7）", absorption: "良好，半衰期约 3 天", giTolerance: "温和", specialNote: "每日 1 次即可维持稳定血药水平", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "MK-7+MK-4复合K2", name: "MK-7 + MK-4 复合", absorption: "良好", giTolerance: "温和", specialNote: "兼顾长短半衰期", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "MK-4(四烯甲萘醌)", name: "MK-4（四烯甲萘醌）", absorption: "良好但半衰期短（数小时）", giTolerance: "温和", specialNote: "需较高剂量且一日多次", bioMult: 0.5, ligandBonus: null, tier: "good" }
    ],
    vit_a: [
      { formId: "视黄醇棕榈酸酯/乙酸酯", name: "视黄醇酯（棕榈酸酯 / 乙酸酯）", absorption: "高，剂量精确", giTolerance: "温和", specialNote: "计入预成维 A 上限（3000 mcg RAE ≈ 10000 IU）", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "鱼肝油天然视黄醇", name: "鱼肝油天然视黄醇", absorption: "高", giTolerance: "温和", specialNote: "同时含 D 与 Omega-3，需合并核算", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "视黄醇+β-胡萝卜素复合", name: "视黄醇 + β-胡萝卜素", absorption: "中至高", giTolerance: "温和", specialNote: "视黄醇部分计入上限，β-胡萝卜素部分按需转化", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "β-胡萝卜素", name: "β-胡萝卜素（植物前体）", absorption: "按需转化，转化率个体差异大", giTolerance: "温和", specialNote: "不致维 A 中毒，但吸烟者长期大剂量补充与肺癌风险升高相关（ATBC / CARET）", bioMult: 0.5, ligandBonus: null, tier: "standard" },
      { formId: "常规维生素A", name: "未注明形态维生素 A", absorption: "不确定", giTolerance: "温和", specialNote: "建议核对标签区分来源", bioMult: 1.0, ligandBonus: null, tier: "standard" }
    ],
    vit_e: [
      { formId: "天然混合生育酚(含γ-生育酚)", name: "天然混合生育酚（含 γ-）", absorption: "良好", giTolerance: "温和", specialNote: "避免单一 α 型耗竭 γ-生育酚", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "生育三烯酚(DeltaGold/EVNol)", name: "生育三烯酚", absorption: "中等，随脂肪餐", giTolerance: "温和", specialNote: "与高剂量 α-生育酚同服会竞争吸收", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "天然D-α-生育酚", name: "天然 d-α-生育酚", absorption: "良好（活性约为合成型 2 倍）", giTolerance: "温和", specialNote: "1 mg = 1 mg α-TE", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "合成dl-α-生育酚", name: "合成 dl-α-生育酚", absorption: "活性约为天然型一半", giTolerance: "温和", specialNote: "SELECT 试验所用形态，长期高剂量不推荐", bioMult: 0.5, ligandBonus: null, tier: "caution" }
    ],
    calcium: [
      { formId: "ca_citrate", name: "柠檬酸钙", absorption: "良好，不依赖胃酸", giTolerance: "温和", specialNote: "荟萃分析显示吸收较碳酸钙高约 22%–27%；元素钙占比约 21%", bioMult: 1.25, ligandBonus: null, tier: "preferred" },
      { formId: "ca_malate", name: "苹果酸钙 / 柠檬酸苹果酸钙", absorption: "良好", giTolerance: "温和", specialNote: "空腹随餐均可", bioMult: 1.2, ligandBonus: null, tier: "preferred" },
      { formId: "ca_glycinate", name: "甘氨酸螯合钙", absorption: "良好", giTolerance: "温和", specialNote: "元素钙占比低，粒数偏多", bioMult: 1.1, ligandBonus: null, tier: "good" },
      { formId: "ca_mcha", name: "羟基磷灰石钙（MCHA）", absorption: "中等", giTolerance: "温和", specialNote: "含磷与骨基质蛋白，需关注来源检测", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "ca_algae", name: "海藻钙", absorption: "中等", giTolerance: "温和", specialNote: "多为碳酸钙结构并含镁等微量矿物", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "ca_carbonate", name: "碳酸钙", absorption: "随餐尚可，空腹/抑酸时差", giTolerance: "易胀气便秘", specialNote: "元素钙占比约 40%，必须随餐", bioMult: 1.0, ligandBonus: null, tier: "standard" },
      { formId: "ca_other", name: "其他钙盐", absorption: "不确定", giTolerance: "一般", specialNote: "核对元素钙净重", bioMult: 1.0, ligandBonus: null, tier: "standard" }
    ],
    iron: [
      { formId: "fe_bisglycinate", name: "双甘氨酸亚铁（Ferrochel）", absorption: "良好，受植酸影响较小", giTolerance: "温和", specialNote: "25 mg 双甘氨酸亚铁效果与 50 mg 硫酸亚铁相当、胃肠反应更少", bioMult: 2.0, ligandBonus: null, tier: "preferred" },
      { formId: "fe_polysaccharide", name: "多糖铁复合物 / 羰基铁", absorption: "中等", giTolerance: "较温和", specialNote: "羰基铁释放慢，误服毒性相对低", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "fe_fumarate_gluconate", name: "富马酸 / 葡萄糖酸亚铁", absorption: "中等", giTolerance: "一般", specialNote: "葡萄糖酸亚铁元素铁占比约 12%", bioMult: 1.0, ligandBonus: null, tier: "standard" },
      { formId: "fe_sulfate", name: "硫酸亚铁", absorption: "中等（参照标准）", giTolerance: "较差，恶心便秘常见", specialNote: "胃肠不良反应 OR 约 2.3", bioMult: 1.0, ligandBonus: null, tier: "caution" },
      { formId: "fe_other", name: "其他铁", absorption: "不确定", giTolerance: "一般", specialNote: "核对元素铁净重", bioMult: 1.0, ligandBonus: null, tier: "standard" }
    ],
    zn: [
      { formId: "甘氨酸螯合锌(TRAACS)", name: "甘氨酸螯合锌", absorption: "良好", giTolerance: "温和", specialNote: "空腹不适者可随餐", bioMult: 1.2, ligandBonus: null, tier: "preferred" },
      { formId: "单蛋氨酸锌(OptiZinc)", name: "单蛋氨酸锌", absorption: "良好", giTolerance: "温和", specialNote: "氨基酸复合物", bioMult: 1.2, ligandBonus: null, tier: "preferred" },
      { formId: "吡啶甲酸锌", name: "吡啶甲酸锌", absorption: "良好", giTolerance: "温和", specialNote: "常见高吸收形态", bioMult: 1.2, ligandBonus: null, tier: "preferred" },
      { formId: "柠檬酸锌/葡萄糖酸锌", name: "柠檬酸锌 / 葡萄糖酸锌", absorption: "良好（分数吸收约 61%）", giTolerance: "一般", specialNote: "双同位素研究中高于氧化锌约 1.2 倍", bioMult: 1.2, ligandBonus: null, tier: "good" },
      { formId: "肌肽锌(PepZin GI)", name: "L-肌肽锌", absorption: "中等", giTolerance: "温和", specialNote: "胃黏膜研究方向", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "无机锌(氧化锌/硫酸锌)", name: "氧化锌 / 硫酸锌", absorption: "偏低（氧化锌约 50%）", giTolerance: "较差，易恶心", specialNote: "参照基线", bioMult: 1.0, ligandBonus: null, tier: "caution" }
    ],
    choline: [
      { formId: "ch_cdp", name: "胞磷胆碱（CDP-Choline / Cognizin）", absorption: "高，同时提供胞苷（尿苷）", giTolerance: "温和", specialNote: "胆碱含量约 18%（250 mg 约含 45 mg 胆碱）", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "ch_agpc", name: "Alpha-GPC", absorption: "高", giTolerance: "温和", specialNote: "胆碱含量约 40%，日间服用", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "ch_pc", name: "磷脂酰胆碱（卵磷脂）", absorption: "中等", giTolerance: "温和", specialNote: "胆碱含量约 13%，剂量需较大", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "ch_bitartrate", name: "胆碱盐（重酒石酸盐型）", absorption: "中等", giTolerance: "一般，大剂量鱼腥体味", specialNote: "胆碱含量约 41%，价格低，TMAO 生成较多", bioMult: 1.0, ligandBonus: null, tier: "standard" },
      { formId: "ch_other", name: "其他胆碱", absorption: "不确定", giTolerance: "一般", specialNote: "核对胆碱净重", bioMult: 1.0, ligandBonus: null, tier: "standard" }
    ],
    coq10: [
      { formId: "Kaneka泛醇(Ubiquinol)", name: "Kaneka 还原型泛醇", absorption: "较高（同剂量血浆升幅高于泛醌）", giTolerance: "温和", specialNote: "40 岁以上或服用他汀者常选", bioMult: 1.8, ligandBonus: null, tier: "preferred" },
      { formId: "还原型泛醇(Ubiquinol)", name: "还原型泛醇", absorption: "较高", giTolerance: "温和", specialNote: "怕氧化，需软胶囊密封", bioMult: 1.8, ligandBonus: null, tier: "preferred" },
      { formId: "脂质体/胶束高溶泛醌", name: "增溶型泛醌（脂质体 / 胶束）", absorption: "较高（制剂工艺决定）", giTolerance: "温和", specialNote: "工艺差异大，看具体制剂", bioMult: 1.5, ligandBonus: null, tier: "good" },
      { formId: "常规泛醌(Ubiquinone)", name: "常规泛醌（氧化型）", absorption: "中等（参照标准）", giTolerance: "温和", specialNote: "油基软胶囊优于干粉", bioMult: 1.0, ligandBonus: null, tier: "standard" }
    ],
    curcumin: [
      { formId: "Meriva磷脂复合物姜黄素", name: "Meriva 磷脂复合姜黄素", absorption: "高（总姜黄素类吸收约为普通提取物 29 倍）", giTolerance: "温和", specialNote: "无需黑胡椒碱", bioMult: 5.0, ligandBonus: null, tier: "preferred" },
      { formId: "Theracurmin/HydroCurc胶束高分散姜黄素", name: "胶束 / 高分散姜黄素", absorption: "高", giTolerance: "温和", specialNote: "无黑胡椒碱", bioMult: 5.0, ligandBonus: null, tier: "preferred" },
      { formId: "Longvida固体脂质姜黄素", name: "Longvida 固体脂质姜黄素", absorption: "高（游离姜黄素持续时间长）", giTolerance: "温和", specialNote: "无黑胡椒碱", bioMult: 5.0, ligandBonus: null, tier: "preferred" },
      { formId: "95%标准姜黄素提取物", name: "95% 标准姜黄素提取物", absorption: "低（参照标准）", giTolerance: "一般", specialNote: "需随含油脂餐", bioMult: 1.0, ligandBonus: null, tier: "standard" },
      { formId: "95%标准姜黄素(含黑胡椒素)", name: "95% 姜黄素 + 黑胡椒碱", absorption: "中等（胡椒碱抑制葡萄糖醛酸化）", giTolerance: "一般", specialNote: "胡椒碱抑制 CYP3A4 / P-gp，合并处方药风险高", bioMult: 2.5, ligandBonus: null, tier: "caution" }
    ],
    quercetin: [
      { formId: "q_phytosome", name: "槲皮素植物体（Phytosome）", absorption: "高（血浆暴露可达约 20 倍）", giTolerance: "温和", specialNote: "低剂量即可达到较高血药水平", bioMult: 5.0, ligandBonus: null, tier: "preferred" },
      { formId: "q_dihydrate", name: "二水槲皮素", absorption: "低（参照标准）", giTolerance: "温和", specialNote: "常配维 C / 菠萝蛋白酶，需随餐", bioMult: 1.0, ligandBonus: null, tier: "standard" }
    ],
    berberine: [
      { formId: "berb_dhb", name: "二氢小檗碱", absorption: "较高（低剂量即带来更高血浆小檗碱）", giTolerance: "较温和", specialNote: "试点研究样本很小，CYP 相互作用风险不变", bioMult: 3.0, ligandBonus: null, tier: "preferred" },
      { formId: "berb_hcl", name: "盐酸小檗碱", absorption: "低（参照标准）", giTolerance: "一般，便秘腹胀常见", specialNote: "需每日 2–3 次随餐", bioMult: 1.0, ligandBonus: null, tier: "standard" }
    ],
    ala: [
      { formId: "稳定化R-硫辛酸钠(Na-R-ALA)", name: "稳定化 R-硫辛酸钠", absorption: "高（R-对映体峰浓度与 AUC 更高）", giTolerance: "温和", specialNote: "热稳定防聚合，空腹服用", bioMult: 2.0, ligandBonus: null, tier: "preferred" },
      { formId: "R-硫辛酸", name: "R-硫辛酸", absorption: "高", giTolerance: "一般", specialNote: "未稳定化易聚合，低温保存", bioMult: 2.0, ligandBonus: null, tier: "good" },
      { formId: "消旋α-硫辛酸", name: "消旋 α-硫辛酸", absorption: "中等（参照标准，含 50% S-型）", giTolerance: "一般", specialNote: "按约 2 倍剂量折算 R-型效价", bioMult: 1.0, ligandBonus: null, tier: "standard" },
      { formId: "缓释消旋α-硫辛酸", name: "缓释消旋 α-硫辛酸", absorption: "中等", giTolerance: "较温和", specialNote: "峰值低、持续时间长", bioMult: 1.0, ligandBonus: null, tier: "standard" }
    ],
    ashwagandha: [
      { formId: "ash_ksm66", name: "KSM-66 根部全谱提取物", absorption: "标准化（>=5% 醉茄内酯）", giTolerance: "温和", specialNote: "随机试验最多，常用 300–600 mg/日", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "ash_sensoril", name: "Sensoril 根叶提取物", absorption: "标准化（醉茄内酯含量较高）", giTolerance: "温和", specialNote: "剂量较低（125–250 mg），偏放松", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "ash_shoden", name: "Shoden 高纯度提取物", absorption: "高浓度（约 35% 醉茄苷）", giTolerance: "温和", specialNote: "常用 120 mg/日，勿与普通剂量直接比较", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "ash_std", name: "标准化南非醉茄提取物", absorption: "视标准化程度", giTolerance: "温和", specialNote: "核对醉茄内酯百分比", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "ash_root", name: "普通根粉", absorption: "活性含量低且波动", giTolerance: "一般", specialNote: "需要较大剂量，证据少", bioMult: 0.3, ligandBonus: null, tier: "standard" }
    ],
    collagen: [
      { formId: "col_uc2", name: "非变性 II 型胶原（UC-II）", absorption: "作用于肠道免疫耐受，非营养性吸收", giTolerance: "温和", specialNote: "每日仅约 40 mg（0.04 g），不可与胶原肽克数比较", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "col_marine", name: "海洋鱼胶原蛋白肽", absorption: "良好（低分子肽）", giTolerance: "温和", specialNote: "以 I 型为主，鱼类过敏者避开", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "col_bovine", name: "水解牛源 I/III 型胶原肽", absorption: "良好", giTolerance: "温和", specialNote: "性价比高", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "col_other", name: "其他胶原蛋白", absorption: "视水解程度", giTolerance: "一般", specialNote: "核对每日克数与来源", bioMult: 1.0, ligandBonus: null, tier: "standard" }
    ],
    silymarin: [
      { formId: "sil_phytosome", name: "水飞蓟宾植物体（Siliphos）", absorption: "较高（磷脂复合）", giTolerance: "温和", specialNote: "剂量可低于普通水飞蓟素", bioMult: 3.0, ligandBonus: null, tier: "preferred" },
      { formId: "sil_std", name: "标准化水飞蓟素（80%）", absorption: "低（参照标准）", giTolerance: "温和", specialNote: "分次随餐", bioMult: 1.0, ligandBonus: null, tier: "standard" }
    ],
    resveratrol: [
      { formId: "resv_trans", name: "反式白藜芦醇", absorption: "吸收高但游离原形极低", giTolerance: "一般", specialNote: "明示反式纯度，随含油脂餐", bioMult: 1.0, ligandBonus: null, tier: "preferred" },
      { formId: "resv_ptero", name: "紫檀芪（Pterostilbene）", absorption: "代谢更稳定，口服生物利用度高于白藜芦醇（动物数据）", giTolerance: "温和", specialNote: "人体硬终点证据仍缺乏", bioMult: 1.0, ligandBonus: null, tier: "good" },
      { formId: "resv_std", name: "普通白藜芦醇 / 虎杖提取", absorption: "视纯度", giTolerance: "一般，可能轻泻", specialNote: "核对反式纯度", bioMult: 1.0, ligandBonus: null, tier: "standard" }
    ]
  };

  /**
   * v10 统一剂量口径：每日参考范围 range、UL 双口径（cn = 中国 DRIs 2023，nih = 美国 NIH ODS，efsa 可选）、随餐要求 withFood
   * withFood: "with_fat" 随含油脂餐 | "with_meal" 随餐 | "empty" 空腹/餐间 | "any" 均可
   */
  const NUTRIENT_DOSING = {
    vit_a: { range: [1000, 5000], ul: { cn: 10000, nih: 10000, note: "仅限预成视黄醇（3000 mcg RAE），β-胡萝卜素不计入" }, withFood: "with_fat" },
    b1: { range: [1.2, 150], ul: { cn: null, nih: null }, withFood: "with_meal" },
    b2: { range: [1.3, 50], ul: { cn: null, nih: null }, withFood: "with_meal" },
    b3: { range: [14, 100], ul: { cn: 35, nih: 35, note: "烟酸（Nicotinic Acid）潮红阈值口径；烟酰胺中国 UL 为 310 mg" }, withFood: "with_meal" },
    b5: { range: [5, 200], ul: { cn: null, nih: null }, withFood: "with_meal" },
    b6: { range: [1.4, 10], ul: { cn: 60, nih: 100, efsa: 12 }, withFood: "with_meal" },
    b7: { range: [30, 300], ul: { cn: null, nih: null, note: "抽血化验前 72 小时停用高剂量生物素" }, withFood: "any" },
    b8: { range: [500, 4000], ul: { cn: null, nih: null }, withFood: "any" },
    b9: { range: [400, 800], ul: { cn: 1000, nih: 1000, note: "按合成叶酸/补充剂叶酸净重计，非 DFE" }, withFood: "with_meal" },
    b12: { range: [2.4, 1000], ul: { cn: null, nih: null }, withFood: "any" },
    vit_c: { range: [100, 1000], ul: { cn: 2000, nih: 2000 }, withFood: "with_meal" },
    d3: { range: [600, 2000], ul: { cn: 2000, nih: 4000, efsa: 4000 }, withFood: "with_fat" },
    k2: { range: [90, 200], ul: { cn: null, nih: null, note: "服用华法林类抗凝药者禁止自行使用" }, withFood: "with_fat" },
    vit_e: { range: [15, 200], ul: { cn: 700, nih: 1000 }, withFood: "with_fat" },
    mag: { range: [100, 350], ul: { cn: null, nih: 350, note: "仅指补充剂来源元素镁" }, withFood: "with_meal" },
    zn: { range: [8, 25], ul: { cn: 40, nih: 40 }, withFood: "with_meal" },
    cu: { range: [0.9, 2], ul: { cn: 8, nih: 10 }, withFood: "with_meal" },
    se: { range: [55, 200], ul: { cn: 400, nih: 400 }, withFood: "with_meal" },
    k: { range: [99, 600], ul: { cn: null, nih: null, note: "肾功能不全及服用 ACEI/ARB/保钾利尿剂者禁止自行补钾" }, withFood: "with_meal" },
    trace_m: { range: [1, 1], ul: { cn: null, nih: null }, withFood: "with_meal" },
    nac: { range: [600, 1800], ul: { cn: null, nih: null }, withFood: "any" },
    glycine: { range: [1000, 5000], ul: { cn: null, nih: null }, withFood: "any" },
    taurine: { range: [500, 3000], ul: { cn: null, nih: null, note: "EFSA 评估 6 g/日以下未见安全担忧" }, withFood: "any" },
    coq10: { range: [100, 300], ul: { cn: null, nih: null }, withFood: "with_fat" },
    ergo: { range: [5, 25], ul: { cn: null, nih: null, efsa: 30 }, withFood: "any" },
    epa: { range: [250, 2000], ul: { cn: null, nih: null, note: "EFSA 认为 EPA+DHA 合计 5 g/日以下安全；>1 g/日留意房颤风险信号" }, withFood: "with_fat" },
    dha: { range: [250, 1000], ul: { cn: null, nih: null }, withFood: "with_fat" },
    lutein: { range: [6, 20], ul: { cn: null, nih: null }, withFood: "with_fat" },
    zeax: { range: [1, 4], ul: { cn: null, nih: null }, withFood: "with_fat" },
    tryptophan: { range: [250, 1000], ul: { cn: null, nih: null, note: "服用血清素能药物者禁用" }, withFood: "empty" },
    melatonin: { range: [0.3, 3], ul: { cn: null, nih: null }, withFood: "any" },
    tmg: { range: [500, 3000], ul: { cn: null, nih: null }, withFood: "with_meal" },
    akg: { range: [500, 1000], ul: { cn: null, nih: null }, withFood: "with_meal" },
    curcumin: { range: [200, 1000], ul: { cn: null, nih: null }, withFood: "with_fat" },
    alcar: { range: [500, 1500], ul: { cn: null, nih: null }, withFood: "any" },
    creatine: { range: [3, 5], ul: { cn: null, nih: null }, withFood: "with_meal" },
    ala: { range: [100, 600], ul: { cn: null, nih: null }, withFood: "empty" },
    tudca: { range: [250, 500], ul: { cn: null, nih: null }, withFood: "with_meal" },
    forskolin: { range: [10, 50], ul: { cn: null, nih: null }, withFood: "any" },
    luteolin: { range: [50, 100], ul: { cn: null, nih: null }, withFood: "any" },
    rutin: { range: [100, 500], ul: { cn: null, nih: null }, withFood: "with_meal" },
    lactoferrin: { range: [100, 300], ul: { cn: null, nih: null }, withFood: "empty" },
    calcium: { range: [300, 1000], ul: { cn: 2000, nih: 2500, efsa: 2500, note: "膳食 + 补充剂合计；NIH 51 岁以上为 2000 mg" }, withFood: "with_meal" },
    iron: { range: [8, 30], ul: { cn: 42, nih: 45 }, withFood: "empty" },
    iodine: { range: [75, 150], ul: { cn: 600, nih: 1100 }, withFood: "with_meal" },
    boron: { range: [1, 3], ul: { cn: null, nih: 20, efsa: 10 }, withFood: "with_meal" },
    chromium: { range: [35, 200], ul: { cn: null, nih: null }, withFood: "with_meal" },
    theanine: { range: [100, 400], ul: { cn: null, nih: null }, withFood: "any" },
    choline: { range: [250, 550], ul: { cn: 3000, nih: 3500 }, withFood: "with_meal" },
    ps: { range: [100, 300], ul: { cn: null, nih: null }, withFood: "with_meal" },
    gaba: { range: [100, 750], ul: { cn: null, nih: null }, withFood: "any" },
    ashwagandha: { range: [250, 600], ul: { cn: null, nih: null }, withFood: "with_meal" },
    rhodiola: { range: [200, 600], ul: { cn: null, nih: null }, withFood: "empty" },
    bacopa: { range: [300, 600], ul: { cn: null, nih: null }, withFood: "with_fat" },
    lions_mane: { range: [1000, 3000], ul: { cn: null, nih: null }, withFood: "with_meal" },
    astaxanthin: { range: [4, 12], ul: { cn: null, nih: null, efsa: 8 }, withFood: "with_fat" },
    quercetin: { range: [250, 1000], ul: { cn: null, nih: null }, withFood: "with_fat" },
    berberine: { range: [500, 1500], ul: { cn: null, nih: null }, withFood: "with_meal" },
    resveratrol: { range: [150, 500], ul: { cn: null, nih: null }, withFood: "with_fat" },
    silymarin: { range: [140, 420], ul: { cn: null, nih: null }, withFood: "with_meal" },
    pqq: { range: [10, 20], ul: { cn: null, nih: null, efsa: 20 }, withFood: "with_meal" },
    collagen: { range: [2.5, 10], ul: { cn: null, nih: null, note: "UC-II 为 0.04 g/日，单独计" }, withFood: "any" },
    hyaluronic: { range: [80, 240], ul: { cn: null, nih: null }, withFood: "any" },
    msm: { range: [1500, 6000], ul: { cn: null, nih: null }, withFood: "with_meal" },
    boswellia: { range: [100, 500], ul: { cn: null, nih: null }, withFood: "with_fat" },
    citrulline: { range: [3000, 8000], ul: { cn: null, nih: null }, withFood: "any" },
    garlic: { range: [600, 1200], ul: { cn: null, nih: null }, withFood: "with_meal" }
  };

  /** v10 新增文献向原 42 种营养素追加挂载（只追加、不替换原引用，零张冠李戴） */
  const CITATION_ADDONS = {
    vit_a: ["atbc_1994_nejm", "omenn_1996_caret_nejm", "bjelakovic_2012_antiox_cochrane", "leo_1999_alcohol_vita"],
    b7: ["frame_2019_biotin_troponin"],
    vit_c: ["jaffe_1975_vitc_fobt", "shaw_2017_vitc_collagen", "thomas_2013_vitc_stones"],
    d3: ["efsa_2023_vitd_ul"],
    k2: ["schurgers_2007_mk7", "knapen_2013_mk7_bone"],
    vit_e: ["klein_2011_select_jama", "bjelakovic_2012_antiox_cochrane"],
    zn: ["wegmuller_2014_zinc_forms"],
    nac: ["kumar_2021_glynac_ctm"],
    glycine: ["yamadera_2007_glycine_sleep", "kumar_2021_glynac_ctm"],
    taurine: ["singh_2023_taurine_science"],
    coq10: ["langsjoen_2014_ubiquinol"],
    ergo: ["halliwell_2018_ergo"],
    epa: ["manson_2019_vital_o3", "gencer_2021_o3_af", "akintoye_2018_fishoil_periop"],
    dha: ["manson_2019_vital_o3", "gencer_2021_o3_af"],
    lutein: ["chew_2022_areds2_10y"],
    zeax: ["chew_2022_areds2_10y"],
    melatonin: ["erland_2017_melatonin_content"],
    akg: ["shahmirzadi_2020_caakg"],
    curcumin: ["cuomo_2011_meriva", "volak_2008_curcumin_cyp"],
    alcar: ["montgomery_2003_alcar"],
    creatine: ["antonio_2021_creatine_issn"]
  };

  for (const nid of Object.keys(NUTRIENTS)) {
    const n = NUTRIENTS[nid];
    const extra = CITATION_ADDONS[nid] || [];
    for (const cid of extra) {
      if (!n.citations.includes(cid)) n.citations.push(cid);
    }
    if (n.citations.length > 0 && n.evidenceNote && extra.length > 0) {
      n.evidenceNote = n.evidenceNote + "；v10 已补挂直接相关人体研究文献";
    }
    const dose = NUTRIENT_DOSING[nid];
    if (dose) {
      n.dailyRange = { min: dose.range[0], max: dose.range[1], unit: n.unit };
      n.ul = Object.assign({ unit: n.unit }, dose.ul);
      n.withFood = dose.withFood;
    }
    if (FORM_LADDERS[nid]) n.formLadder = FORM_LADDERS[nid];
    n.doiIds = n.citations.slice();
  }

  /**
   * 22 条结构化定量协同、配体折算与形态护栏规则（供前端实时联动与计算）
   */
  const SYNERGY_RULES = [
    {
      id: "d3_to_k2",
      name: "高剂量维生素 D3 → K2 协同参考",
      severity: "info",
      category: "synergy",
      triggerIds: ["d3"],
      partnerIds: ["k2"],
      summary: "日常 <= 2000 IU 常规剂量 D3 无需强制搭配 K2；当长期补充较高剂量（>= 4000 IU/日）时，营养搭配实践常参考按每 5000 IU D3 配套约 100 mcg 维生素 K2（优选全反式 MK-7）。",
      detail: "van Ballegooijen 等 2017 年综述探讨了 D3 与 K2 在钙代谢中的生理协同机制，具体配套比例属营养搭配实践参考而非强制临床指南。若正在服用华法林等维K拮抗抗凝药，则严禁自行添加 K2。",
      check: {
        type: "ratio_min",
        triggerId: "d3",
        minTrigger: 4000,
        partnerId: "k2",
        ratioPerTrigger: 0.02, // 高剂量 D3 (>=4000 IU) 营养搭配参考：每 5000 IU 配约 100 mcg
        referenceTrigger: 5000,
        referencePartner: 100,
        tolerance: 0.8,
        optionalNote: "日常 <=2000 IU 无需强制搭配",
        unit: "mcg"
      },
      citations: ["ballegooijen_2017_d3_k2", "holbrook_2005_warfarin"]
    },
    {
      id: "d3_to_mag",
      name: "维生素 D3 → 有机元素镁辅因子协同",
      severity: "info",
      category: "synergy",
      triggerIds: ["d3"],
      partnerIds: ["mag"],
      summary: "Uwitonze 等 2018 年综述阐明 D3 羟化激活依赖镁辅因子；营养搭配经验参考在补充 D3 时配套 200–350 mg 有机元素镁（不超出成人补充剂元素镁 UL 350 mg/日）。",
      detail: "镁储备不足会限制 25-羟化酶与 1α-羟化酶活性；具体配套范围属营养搭配经验参考，且补充剂来源元素镁总计应控制在 350 mg/日 UL 以内（余量由膳食获取）。",
      check: {
        type: "tiered_min",
        triggerId: "d3",
        partnerId: "mag",
        tiers: [
          { min: 2000, max: 3999, recMin: 200, recMax: 300 },
          { min: 4000, max: 999999, recMin: 250, recMax: 350 }
        ],
        unit: "mg"
      },
      citations: ["uwitonze_2018_d3_mag", "pardo_2021_mag_bioavail"]
    },
    {
      id: "zn_to_cu",
      name: "高锌（>20 mg）→ 铜平衡与 2 小时间隔",
      severity: "medium",
      category: "antagonism",
      triggerIds: ["zn"],
      partnerIds: ["cu"],
      summary: "元素锌 >20 mg/日 时建议按约 15:1（8:1–15:1 平衡带上沿）配套元素铜（如每 30 mg 锌配约 2 mg 铜），且锌与铜分餐间隔至少 2 小时。",
      detail: "持续高剂量锌会诱导小肠金属硫蛋白合成并阻断膳食铜吸收；若配方已包含含铜综合微量矿物质则按总元素铜核销。",
      check: {
        type: "ratio_min",
        triggerId: "zn",
        minTrigger: 20.01,
        partnerId: "cu",
        ratioPerTrigger: 0.0667, // 1 mg Cu per 15 mg Zn（8:1–15:1 平衡带上沿）
        referenceTrigger: 15,
        referencePartner: 1,
        minGapHours: 2,
        tolerance: 0.85,
        unit: "mg"
      },
      citations: ["fosmire_1990_zn_cu"]
    },
    {
      id: "nac_to_glycine",
      name: "GlyNAC 协同（NAC >= 1200 mg → 甘氨酸 3–6 g）与避硒提醒",
      severity: "medium",
      category: "synergy",
      triggerIds: ["nac"],
      partnerIds: ["glycine"],
      summary: "NAC >= 1200 mg/日 时建议配套 3000–6000 mg/日甘氨酸（可折算甘氨酸镁附带甘氨酸），并避开额外添加硒的复合 NAC 款。",
      detail: "谷胱甘肽由半胱氨酸、甘氨酸与谷氨酸构成，Baylor RCT 证实 NAC 与甘氨酸联合支持细胞内谷胱甘肽合成；高剂量 NAC 若选含硒复合款易使硒超安全上限。",
      check: {
        type: "range_partner",
        triggerId: "nac",
        minTrigger: 1200,
        partnerId: "glycine",
        recMin: 3000,
        recMax: 6000,
        avoidFlag: "se_in_nac",
        creditFlag: "gfm",
        unit: "mg"
      },
      citations: ["kumar_2023_glynac_jg", "rayman_2012_selenium"]
    },
    {
      id: "b3_to_tmg",
      name: "较高剂量烟酸（B3 >= 200 mg）→ TMG 甲基供体配套",
      severity: "medium",
      category: "synergy",
      triggerIds: ["b3"],
      partnerIds: ["tmg"],
      summary: "当烟酸（B3）日目标 >= 200 mg 时，建议配套 500–1000 mg/日无水甜菜碱（TMG）补充甲基池。",
      detail: "较高剂量烟酸经甲基化途径清除会消耗体内活性甲基并可能抬升同型半胱氨酸，TMG 可通过 BHMT 通路温和回补甲基。",
      check: {
        type: "range_partner",
        triggerId: "b3",
        minTrigger: 200,
        partnerId: "tmg",
        recMin: 500,
        recMax: 1000,
        unit: "mg"
      },
      citations: ["garg_1999_b3_hcy", "craig_2004_tmg"]
    },
    {
      id: "tryptophan_to_p5p",
      name: "L-色氨酸 → 晚饭后低蛋白窗口配套活性 P-5-P",
      severity: "medium",
      category: "synergy",
      triggerIds: ["tryptophan"],
      partnerIds: ["b6"],
      summary: "L-色氨酸经 AADC 转化为血清素需要活性 B6（P-5-P，5–10 mg）作辅酶，且建议安排在晚饭后 2 小时或睡前避开高蛋白餐竞争。",
      detail: "若正在服用 SSRI / SNRI / MAOI 等血清素能处方药，则严禁使用色氨酸，以防诱发血清素综合征。",
      check: {
        type: "range_partner",
        triggerId: "tryptophan",
        minTrigger: 250,
        partnerId: "b6",
        recMin: 5,
        recMax: 12,
        preferredForm: "P-5-P",
        slotHint: "dinner_plus2h",
        unit: "mg"
      },
      citations: ["fernstrom_2012_tryptophan", "boyer_2005_serotonin_nejm", "efsa_2023_b6_ul"]
    },
    {
      id: "piperine_cyp3a4_guard",
      name: "黑胡椒提取物（Piperine）CYP3A4 / P-gp 药物交互红警",
      severity: "high",
      category: "safety",
      triggerIds: ["curcumin", "coq10", "luteolin"],
      partnerIds: [],
      summary: "检测到配方含黑胡椒提取物（BioPerine / 胡椒碱）：其会抑制人源 CYP3A4 与 P-糖蛋白，可能显著改变同期处方药血药浓度。",
      detail: "除非已确认无任何经 CYP3A4 / P-gp 代谢的处方药（如他汀、降压药 CCB、抗凝药、免疫抑制剂、部分抗抑郁药），日常配单优先勾选排除黑胡椒素版本。",
      check: {
        type: "flag_alert",
        flag: "pip"
      },
      citations: ["bhardwaj_2002_piperine"]
    },
    {
      id: "ala_r_vs_racemic",
      name: "R-硫辛酸 vs 消旋 α-硫辛酸 1:2 效价换算与空腹提醒",
      severity: "info",
      category: "form_conversion",
      triggerIds: ["ala"],
      partnerIds: [],
      summary: "天然 R-ALA 与消旋 α-ALA 可按约 1:2 效价折算（100 mg 稳定化 R-ALA ≈ 200 mg 消旋 α-ALA），且均建议空腹服用。",
      detail: "人体药代研究显示 R-对映体峰浓度与 AUC 高于 S-对映体，而随餐吞服会明显削弱两者生物利用度。",
      check: {
        type: "conversion_note",
        triggerId: "ala",
        minTrigger: 50,
        rToRacemicFactor: 2.0,
        slotHint: "wake_empty"
      },
      citations: ["gleiter_1996_rala_pk"]
    },
    {
      id: "mag_glycinate_elemental",
      name: "甘氨酸镁 14.1% 元素镁净重防虚标 + 附带甘氨酸折算",
      severity: "info",
      category: "form_conversion",
      triggerIds: ["mag"],
      partnerIds: ["glycine"],
      summary: "纯双甘氨酸镁元素镁占比约 14.1%（1000 mg 化合物 ≈ 141 mg 元素镁），且每 100 mg 元素镁同步附带约 600 mg 甘氨酸。",
      detail: "选择甘氨酸镁时须严守以标签元素镁净重比价；每 100 mg 来自纯双甘氨酸镁的元素镁约附带 600 mg 甘氨酸（双螯合赖氨酸-甘氨酸镁按约 300 mg 估算），该化学计量折算属营养搭配实践参考。",
      check: {
        type: "conversion_note",
        triggerId: "mag",
        minTrigger: 50,
        elementalFraction: 0.141,
        glycinePer100mgElementalMag: 600
      },
      citations: ["pardo_2021_mag_bioavail"]
    },
    {
      id: "b6_ul_form_guard",
      name: "维生素 B6 分形态上限与盐酸吡哆醇蓄积护栏",
      severity: "high",
      category: "safety",
      triggerIds: ["b6"],
      partnerIds: [],
      summary: "中国 DRIs 成人总 B6 参考上限 60 mg/日（美国 IOM 100 mg/日）；非活性盐酸吡哆醇超过 12–25 mg/日时易蓄积，建议优先更换为活性 P-5-P 并核对跨瓶总量。",
      detail: "Vrolijk 2017 细胞研究显示高浓度非活性盐酸吡哆醇会竞争性抑制神经细胞内 PLP 依赖酶并诱发外周感觉神经病变，而活性 P-5-P 未表现出同等竞争抑制；但长期超 60 mg/日仍须核查多瓶叠加总量。",
      check: {
        type: "upper_limit",
        triggerId: "b6",
        maxSafe: 60,
        cautionFormMaxSafe: 12,
        cautionForm: "盐酸吡哆醇",
        preferredForm: "P-5-P",
        unit: "mg"
      },
      citations: ["vrolijk_2017_b6_paradox", "efsa_2023_b6_ul"]
    },
    {
      id: "b9_needs_b12_check",
      name: "叶酸（B9）与维生素 B12 一碳循环平衡核查",
      severity: "medium",
      category: "synergy",
      triggerIds: ["b9"],
      partnerIds: ["b12"],
      summary: "当叶酸日摄入 >= 400 mcg DFE 且方案中未配 B12 时，建议核查自身 B12 状态（优先搭配甲钴胺/辅酶 B12（AdoCbl）），防单补叶酸掩盖 B12 不足。",
      detail: "叶酸与 B12 在甲硫氨酸合酶反应中相互依存；MTHFR 变异人群优先选择 L-5-MTHF 活性叶酸绕过限速酶。",
      check: {
        type: "ratio_min",
        triggerId: "b9",
        minTrigger: 400,
        partnerId: "b12",
        ratioPerTrigger: 0.25, // >= 100 mcg B12 when B9 >= 400 mcg
        referenceTrigger: 400,
        referencePartner: 100,
        tolerance: 0.5,
        unit: "mcg"
      },
      citations: ["scaglione_2014_b9_mthfr", "sharabi_2003_b12_sublingual"]
    },
    {
      id: "camp_daytime_synergy",
      name: "cAMP 通路协同（毛喉素 + 木犀草素）日间窗口规则",
      severity: "info",
      category: "timing",
      triggerIds: ["forskolin", "luteolin"],
      partnerIds: ["forskolin", "luteolin"],
      summary: "毛喉素激活腺苷酸环化酶、木犀草素抑制 PDE 延缓 cAMP 分解；两者均建议在下午 15:00 前服用，并与高剂量 NAC/维C/硫辛酸错开。",
      detail: "晚间提升 cAMP 可能干扰部分人群入睡深度；错开强抗氧化剂有助于保持清晰的日间信号节律。",
      check: {
        type: "timing_window",
        anyOfIds: ["forskolin", "luteolin"],
        cutoffHour: 15,
        avoidConcurrentIds: ["nac", "vit_c", "ala", "ergo"]
      },
      citations: ["seamon_1981_forskolin_pnas", "ko_2004_luteolin_pde"]
    },
    {
      id: "mag_glycinate_to_glycine_credit",
      name: "甘氨酸镁 → 附带甘氨酸自动折算",
      severity: "info",
      category: "ligand_credit",
      triggerIds: ["mag"],
      partnerIds: ["glycine"],
      summary: "选择纯双甘氨酸镁时，每 1 mg 元素镁约附带 6 mg 甘氨酸（赖氨酸甘氨酸双螯合镁约 3 mg），应计入当日甘氨酸总量，避免重复购买纯甘氨酸。",
      detail: "该折算基于双甘氨酸镁的化学计量（元素镁约 14.1%），属营养搭配实践参考；掺氧化镁的缓冲型甘氨酸镁实际附带量明显更低。",
      check: {
        type: "ligand_credit",
        triggerId: "mag",
        partnerId: "glycine",
        formIncludes: "甘氨酸",
        formExcludes: "氧化镁",
        factor: 6.0,
        altFormIncludes: "赖氨酸",
        altFactor: 3.0,
        unit: "mg"
      },
      citations: ["pardo_2021_mag_bioavail", "yamadera_2007_glycine_sleep"]
    },
    {
      id: "mag_taurate_to_taurine_credit",
      name: "牛磺酸镁 → 附带牛磺酸自动折算",
      severity: "info",
      category: "ligand_credit",
      triggerIds: ["mag"],
      partnerIds: ["taurine"],
      summary: "选择牛磺酸镁时，每 1 mg 元素镁约附带 10 mg 牛磺酸（乙酰牛磺酸镁约 11.5 mg），应计入当日牛磺酸总量。",
      detail: "牛磺酸镁元素镁占比约 9%，化学计量折算属营养搭配实践参考；与纯牛磺酸合并核算可避免重复。",
      check: {
        type: "ligand_credit",
        triggerId: "mag",
        partnerId: "taurine",
        formIncludes: "牛磺酸",
        factor: 10.0,
        altFormIncludes: "乙酰",
        altFactor: 11.5,
        unit: "mg"
      },
      citations: ["singh_2023_taurine_science", "pardo_2021_mag_bioavail"]
    },
    {
      id: "caakg_to_calcium_ratio",
      name: "Ca-AKG → 附带元素钙计入与钙镁比提醒",
      severity: "info",
      category: "ligand_credit",
      triggerIds: ["akg"],
      partnerIds: ["calcium", "mag"],
      summary: "每 1000 mg Ca-AKG 约附带 180 mg 元素钙，应并入当日补充剂总钙；当补充剂总钙 >= 300 mg 时，建议钙镁比控制在约 2:1 以内，并与左甲状腺素、喹诺酮/四环素类间隔 >=4 小时。",
      detail: "AKG 钙盐的附带钙常被忽略；若同时服用钙片或较高剂量 Ca-AKG，需要合并核算，避免补充剂总钙偏高而镁不足。",
      check: {
        type: "ligand_credit",
        triggerId: "akg",
        partnerId: "calcium",
        factor: 0.18,
        ratioPartnerId: "mag",
        minRatioTrigger: 300,
        maxRatio: 2.0,
        unit: "mg"
      },
      citations: ["shahmirzadi_2020_caakg", "singh_2000_ca_t4_jama"]
    },
    {
      id: "zn_cu_ratio_band",
      name: "锌铜比 8:1 ~ 15:1 平衡带",
      severity: "medium",
      category: "ratio",
      triggerIds: ["zn"],
      partnerIds: ["cu"],
      summary: "同时补锌与补铜时，元素锌:元素铜维持在约 8:1 至 15:1 区间较为均衡；比值过高易继发缺铜，过低则铜相对过量。",
      detail: "长期高锌会诱导肠道金属硫蛋白、阻断铜吸收；比例区间属营养搭配实践参考，两者仍建议分餐间隔 >=2 小时。",
      check: {
        type: "ratio_band",
        triggerId: "zn",
        partnerId: "cu",
        minTrigger: 10,
        minRatio: 8,
        maxRatio: 15,
        unit: "mg"
      },
      citations: ["fosmire_1990_zn_cu", "wegmuller_2014_zinc_forms"]
    },
    {
      id: "calcium_per_dose_cap",
      name: "钙单次 <=500 mg 分次吸收",
      severity: "medium",
      category: "timing",
      triggerIds: ["calcium"],
      partnerIds: [],
      summary: "钙的吸收比例随单次剂量增大而下降，单次元素钙建议 <=500 mg，超过时分 2 次以上随餐服用；碳酸钙必须随餐。",
      detail: "分次服用同时可降低单次高钙带来的胃肠不适，并为铁剂、左甲状腺素等留出错峰窗口。",
      check: {
        type: "per_dose_cap",
        triggerId: "calcium",
        maxPerDose: 500,
        unit: "mg"
      },
      citations: ["harvey_1988_ca_dose", "sakhaee_1999_ca_citrate", "bolland_2010_ca_bmj"]
    },
    {
      id: "iron_vitc_boost_gap",
      name: "铁 + 维生素 C 增吸收，与钙镁锌及茶咖啡错开",
      severity: "medium",
      category: "synergy",
      triggerIds: ["iron"],
      partnerIds: ["vit_c"],
      summary: "补铁时同服约 100–200 mg 维生素 C 可促进非血红素铁吸收；铁与钙、镁、锌补剂及茶、咖啡至少间隔 2 小时，单剂 >=60 mg 时隔日服用往往吸收比例更高。",
      detail: "钙在 165 mg 以上即可剂量依赖地抑制铁吸收；高剂量铁会使铁调素升高约 24 小时，影响次剂吸收。",
      check: {
        type: "pair_boost_gap",
        triggerId: "iron",
        boostId: "vit_c",
        boostMin: 100,
        gapIds: ["calcium", "mag", "zn", "akg"],
        gapHours: 2,
        unit: "mg"
      },
      citations: ["hurrell_2010_vitc_iron", "hallberg_1991_ca_fe", "moretti_2015_fe_hepcidin"]
    },
    {
      id: "vita_retinol_vs_beta_carotene",
      name: "维生素 A：视黄醇与 β-胡萝卜素独立上限（吸烟者提醒）",
      severity: "high",
      category: "safety",
      triggerIds: ["vit_a"],
      partnerIds: [],
      summary: "预成视黄醇（视黄醇酯、鱼肝油）计入 10000 IU（3000 mcg RAE）上限；β-胡萝卜素不致维 A 中毒，但吸烟或曾吸烟者应避免长期大剂量合成 β-胡萝卜素补充剂。",
      detail: "ATBC 与 CARET 大型随机试验均在吸烟人群中观察到 β-胡萝卜素补充后肺癌发生率升高；AREDS2 已将 β-胡萝卜素替换为叶黄素/玉米黄质。",
      check: {
        type: "form_split_ul",
        triggerId: "vit_a",
        preformedMax: 10000,
        betaCaroteneForm: "β-胡萝卜素",
        smokerFlag: "smoker",
        unit: "IU"
      },
      citations: ["atbc_1994_nejm", "omenn_1996_caret_nejm", "penniston_2006_vita_ajcn", "chew_2022_areds2_10y"]
    },
    {
      id: "coq10_pqq_mito_pair",
      name: "CoQ10 + PQQ 线粒体搭档",
      severity: "info",
      category: "synergy",
      triggerIds: ["coq10"],
      partnerIds: ["pqq"],
      summary: "CoQ10 >= 200 mg 的线粒体营养方案中，可考虑搭配 10–20 mg PQQ；两者作用环节不同（电子传递 vs 线粒体相关信号），可同餐随含油脂餐服用。",
      detail: "PQQ 的人体证据规模有限，该搭配属营养搭配实践参考；服用他汀者补充 CoQ10 前请咨询医生。",
      check: {
        type: "range_partner",
        triggerId: "coq10",
        minTrigger: 200,
        partnerId: "pqq",
        recMin: 10,
        recMax: 20,
        unit: "mg"
      },
      citations: ["harris_2013_pqq", "langsjoen_2014_ubiquinol"]
    },
    {
      id: "collagen_vitc_cofactor",
      name: "胶原蛋白肽 + 维生素 C 合成辅因子",
      severity: "info",
      category: "synergy",
      triggerIds: ["collagen"],
      partnerIds: ["vit_c"],
      summary: "胶原蛋白肽 >= 2.5 g/日时，建议同时段摄入约 50–200 mg 维生素 C，作为脯氨酸/赖氨酸羟化酶的必需辅因子。",
      detail: "Shaw 2017 随机交叉试验中，明胶配合维生素 C 使胶原合成标志物明显升高；饮食中蔬果充足者可从膳食获取。",
      check: {
        type: "range_partner",
        triggerId: "collagen",
        minTrigger: 2.5,
        partnerId: "vit_c",
        recMin: 50,
        recMax: 200,
        unit: "mg"
      },
      citations: ["shaw_2017_vitc_collagen", "proksch_2014_collagen_skin"]
    },
    {
      id: "theanine_choline_focus",
      name: "L-茶氨酸 + 胞磷胆碱日间专注组合",
      severity: "info",
      category: "timing",
      triggerIds: ["theanine", "choline"],
      partnerIds: ["theanine", "choline"],
      summary: "L-茶氨酸（100–200 mg）与胞磷胆碱 / Alpha-GPC 同在上午服用，可构成平静专注的日间组合；如需配咖啡，L-茶氨酸与咖啡因约 2:1 较常见。",
      detail: "胆碱类建议 15:00 前服用以免影响入睡；该组合属营养搭配实践参考，单项成分各有随机试验支持。",
      check: {
        type: "combo_note",
        allOfIds: ["theanine", "choline"],
        slotHint: "breakfast_plus2h"
      },
      citations: ["owen_2008_theanine_caffeine", "hidese_2019_theanine", "nakazaki_2021_citicoline"]
    }
  ];

  /**
   * 28 大类常见处方药与检验场景离线交互规则库
   * 纯浏览器本地模糊匹配中英文通用名/常见商品名，零隐私上传
   */
  const DRUG_CATALOG = [
    {
      id: "warfarin",
      className: "维生素K拮抗类抗凝药（华法林类）",
      category: "抗凝与心血管",
      examples: "华法林钠（Warfarin）",
      aliases: ["华法林", "华法林钠", "可密定", "芬兰华法林", "warfarin", "coumadin", "jantoven", "vka"],
      interactions: [
        {
          nutrientIds: ["k2"],
          flags: [],
          severity: "high",
          title: "维生素 K2 与华法林存在明确药理拮抗风险",
          detail: "公开药理文献指出，外源性维生素 K（含 MK-7 / MK-4）可能抵消华法林的抗凝机制，导致 INR 波动风险升高。",
          action: "文献提示存在高危相互作用，建议避免自行增减含维生素 K2 产品，任何调整请先咨询抗凝门诊医师或药师。",
          gapHours: 0,
          citations: ["holbrook_2005_warfarin"]
        },
        {
          nutrientIds: ["epa", "dha", "vit_e", "curcumin", "coq10", "rutin", "ginkgo", "glucosamine", "chondroitin", "ginseng"],
          flags: ["bleeding_caution"],
          severity: "medium",
          title: "鱼油 / 维E / 姜黄素 / 银杏叶 / 氨糖软骨素 / 人参等可能扰动 INR 或增加出血风险",
          detail: "公开文献与 FDA MedWatch 病例综述提示：高剂量 Omega-3、维E、姜黄素、银杏叶、氨基葡萄糖（及复配软骨素）与人参/西洋参在启停或变剂量时可能扰动华法林 INR 稳定性或增加出血风险。",
          action: "膳食营养素不能代替药物。联用或调整前请务必告知抗凝门诊医师或药师，并遵医嘱监测 INR 指标。",
          gapHours: 0,
          citations: ["holbrook_2005_warfarin", "knudsen_2008_glucosamine_warfarin", "anglee_2001_periop_jama"]
        },
        {
          nutrientIds: ["st_johns_wort"],
          flags: ["cyp3a4_strong"],
          severity: "high",
          title: "圣约翰草强诱导肝脏代谢酶，可明显削弱华法林抗凝效果",
          detail: "临床药理综述证实圣约翰草强效诱导 CYP2C9 / CYP3A4，会加速华法林清除、导致 INR 显著下降及血栓风险上升。",
          action: "膳食营养素不能代替药物。服用华法林期间请勿使用含圣约翰草的产品，任何调整须先咨询抗凝医师或药师。",
          gapHours: 0,
          citations: ["henderson_2002_sjw", "holbrook_2005_warfarin"]
        },
        {
          nutrientIds: [],
          flags: ["pip"],
          severity: "high",
          title: "黑胡椒提取物（胡椒碱）可能干扰抗凝药肝脏代谢",
          detail: "体外与药代文献提示胡椒碱可能抑制 CYP 代谢酶与 P-糖蛋白转运，存在影响药物代谢与 INR 稳定性的风险。",
          action: "建议在配单器保持排除含黑胡椒提取物成分，具体合并使用请咨询医师或药师。",
          gapHours: 0,
          citations: ["bhardwaj_2002_piperine", "holbrook_2005_warfarin"]
        }
      ]
    },
    {
      id: "doac_antiplatelet",
      className: "新型口服抗凝药与抗血小板药",
      category: "抗凝与心血管",
      examples: "阿司匹林 / 氯吡格雷 / 替格瑞洛 / 利伐沙班 / 阿哌沙班 / 达比加群",
      aliases: [
        "阿司匹林", "拜阿司匹灵", "氯吡格雷", "波立维", "泰嘉", "替格瑞洛", "倍林达",
        "利伐沙班", "拜瑞妥", "阿哌沙班", "艾乐妥", "艾多沙班", "达比加群", "泰毕全",
        "aspirin", "clopidogrel", "plavix", "ticagrelor", "rivaroxaban", "xarelto", "apixaban", "eliquis", "dabigatran", "doac"
      ],
      interactions: [
        {
          nutrientIds: [],
          flags: ["pip"],
          severity: "high",
          title: "黑胡椒碱抑制代谢转运通路，可能影响部分抗凝/抗板药血药浓度",
          detail: "公开药代研究提示利伐沙班、阿哌沙班、替格瑞洛等涉及 CYP3A4/P-gp 通路，黑胡椒碱抑制该通路存在血药暴露升高的潜在风险。",
          action: "文献提示存在代谢交互风险，建议避免自行合并含黑胡椒提取物的产品并咨询医师或药师。",
          gapHours: 0,
          citations: ["bhardwaj_2002_piperine"]
        },
        {
          nutrientIds: ["epa", "dha", "vit_e", "curcumin", "ginkgo", "glucosamine", "chondroitin", "ginseng"],
          flags: ["bleeding_caution"],
          severity: "medium",
          title: "高剂量鱼油 / 维E / 姜黄素 / 银杏叶 / 氨糖软骨素 / 人参需留意出血风险提示",
          detail: "公开临床文献提示高剂量 Omega-3、维E、银杏叶、氨糖/软骨素及人参可能与血小板聚集或抗凝稳定性变化相关。",
          action: "膳食营养素不能代替药物。合并使用或术前准备阶段请主动向主治医师或药师出示全部营养素清单。",
          gapHours: 0,
          citations: ["bhatt_2019_reduceit_epa", "anglee_2001_periop_jama", "knudsen_2008_glucosamine_warfarin"]
        },
        {
          nutrientIds: ["st_johns_wort"],
          flags: ["cyp3a4_strong"],
          severity: "high",
          title: "圣约翰草强诱导 CYP3A4 / P-gp，可能降低新型口服抗凝药暴露",
          detail: "利伐沙班、阿哌沙班、达比加群等依赖 P-gp / CYP3A4 转运代谢，圣约翰草强诱导该通路可能明显削弱抗凝保护。",
          action: "膳食营养素不能代替药物。服用新型口服抗凝药期间请勿自行使用圣约翰草，调整前务必咨询主治医师或药师。",
          gapHours: 0,
          citations: ["henderson_2002_sjw"]
        }
      ]
    },
    {
      id: "levothyroxine",
      className: "左甲状腺素钠（甲状腺激素替代类）",
      category: "内分泌与代谢",
      examples: "左甲状腺素钠（Levothyroxine）",
      aliases: ["优甲乐", "左甲状腺素", "左甲状腺素钠", "雷替斯", "加衡", "甲状腺素", "levothyroxine", "euthyrox", "synthroid", "l-t4", "lt4"],
      interactions: [
        {
          nutrientIds: ["mag", "zn", "cu", "trace_m", "akg"],
          flags: [],
          severity: "high",
          title: "镁 / 锌 / 铜 / 综合矿物质 / Ca-AKG 可能显著降低左甲状腺素吸收（文献建议间隔 >=4 小时）",
          detail: "系统综述指出，镁、钙、铁、锌等多价金属阳离子在胃肠道可能与左甲状腺素结合形成难吸收复合物，影响吸收稳定性。",
          action: "公开文献及药品说明书通常提示此类矿物质与左甲状腺素需错开至少 4 小时，具体服药时间请以处方医嘱及药师建议为准。",
          gapHours: 4,
          citations: ["wiesner_2021_levo_supp"]
        },
        {
          nutrientIds: ["b7"],
          flags: [],
          severity: "high",
          title: "高剂量生物素（B7）可能干扰部分甲状腺免疫检验读数",
          detail: "JAMA 临床研究提示，高剂量外源生物素可能干扰采用链霉亲和素-生物素原理的免疫检测，引起部分指标读数失真。",
          action: "拟行甲状腺相关抽血化验前，请提前向检验科或主治医师说明生物素摄入情况，遵医嘱确认是否需提前暂停。",
          gapHours: 0,
          citations: ["li_2017_biotin_jama"]
        },
        {
          nutrientIds: ["ala"],
          flags: [],
          severity: "medium",
          title: "空腹硫辛酸与晨起左甲状腺素时段易重叠",
          detail: "两者均常在空腹窗口使用，同服可能存在吸收干扰风险。",
          action: "公开文献提示两类产品宜错开服用窗口，具体安排请以医师或药师建议为准。",
          gapHours: 4,
          citations: ["wiesner_2021_levo_supp", "gleiter_1996_rala_pk"]
        },
        {
          nutrientIds: ["lithium"],
          flags: [],
          severity: "medium",
          title: "微量膳食锂（乳清酸锂，非处方碳酸锂）仍需留意甲状腺功能监测",
          detail: "市售乳清酸锂属微量膳食锂补充剂，剂量远低于精神科处方碳酸锂且不可替代处方药；鉴于锂元素与甲状腺激素代谢的已知药理关联，甲减服药人群使用前仍宜评估。",
          action: "膳食营养素不能代替药物。正在服用左甲状腺素者计划使用含锂补剂前请先咨询内分泌科医生，按医嘱复查甲功。",
          gapHours: 0,
          citations: ["mcknight_2012_lithium_lancet"]
        }
      ]
    },
    {
      id: "metformin",
      className: "二甲双胍（双胍类降糖药）",
      category: "内分泌与代谢",
      examples: "盐酸二甲双胍（Metformin）",
      aliases: ["二甲双胍", "盐酸二甲双胍", "格华止", "美迪康", "metformin", "glucophage"],
      interactions: [
        {
          nutrientIds: ["b12"],
          flags: [],
          severity: "info",
          title: "公开研究提示长期使用二甲双胍与维生素 B12 水平下降相关",
          detail: "BMJ 长期随机对照研究观察到，持续使用二甲双胍人群中血清维生素 B12 水平下降较常见，与回肠吸收变化有关。",
          action: "建议按医嘱定期监测血清维生素 B12 指标；是否需要额外补充或调整方案请咨询主治医师（膳食营养素不能代替药物）。",
          gapHours: 0,
          citations: ["dejager_2010_metformin_bmj", "sharabi_2003_b12_sublingual"]
        },
        {
          nutrientIds: ["ala"],
          flags: [],
          severity: "medium",
          title: "硫辛酸（ALA）与降糖药并行使用需留意血糖监测",
          detail: "公开文献探讨了硫辛酸与葡萄糖代谢信号的关联，合并用药期间存在血糖波动的潜在风险。",
          action: "如计划并行使用请先告知主治医师并遵医嘱留意血糖监测，切勿自行调整降糖药。",
          gapHours: 0,
          citations: ["gleiter_1996_rala_pk"]
        }
      ]
    },
    {
      id: "statins",
      className: "他汀类调脂药",
      category: "抗凝与心血管",
      examples: "阿托伐他汀 / 瑞舒伐他汀 / 辛伐他汀 / 匹伐他汀 / 普伐他汀 / 氟伐他汀",
      aliases: [
        "他汀", "阿托伐他汀", "立普妥", "瑞舒伐他汀", "可定", "辛伐他汀", "舒降之",
        "匹伐他汀", "普伐他汀", "洛伐他汀", "氟伐他汀",
        "statin", "atorvastatin", "lipitor", "rosuvastatin", "crestor", "simvastatin", "pitavastatin"
      ],
      interactions: [
        {
          nutrientIds: [],
          flags: ["pip"],
          severity: "high",
          title: "黑胡椒碱抑制 CYP3A4，存在影响部分他汀代谢的风险",
          detail: "阿托伐他汀、辛伐他汀、洛伐他汀等依赖 CYP3A4 通路清除，体外/药代文献提示黑胡椒碱抑制该通路可能导致血药暴露升高风险。",
          action: "建议在配单器保持排除含黑胡椒提取物成分，避免自行联用并咨询主治医师或药师。",
          gapHours: 0,
          citations: ["bhardwaj_2002_piperine"]
        },
        {
          nutrientIds: ["coq10"],
          flags: [],
          severity: "info",
          title: "公开文献记录他汀类药物与内源辅酶 Q10 合成通路相关",
          detail: "药理机制研究指出他汀作用于甲羟戊酸通路，可能同步影响内源辅酶 Q10 水平（相关学术 Meta 分析见参考文献，仅供背景核验）。",
          action: "如正在服用他汀且关心辅酶 Q10 状态，请咨询主治医师评估是否需要检测或搭配，切勿自行停药（膳食营养素不能代替药物）。",
          gapHours: 0,
          citations: ["qu_2018_statin_coq10", "lopezlluch_2019_coq10"]
        },
        {
          nutrientIds: ["b3"],
          flags: [],
          severity: "medium",
          title: "高剂量烟酸与他汀并行存在代谢负担叠加提示",
          detail: "公开药学资料提示较高剂量烟酸与他汀联用时需关注肝酶与肌肉安全监测。",
          action: "使用他汀期间拟补充较高剂量维生素 B3 前请先咨询医师，切勿自行大剂量叠加。",
          gapHours: 0,
          citations: ["garg_1999_b3_hcy"]
        },
        {
          nutrientIds: ["st_johns_wort"],
          flags: ["cyp3a4_strong"],
          severity: "high",
          title: "圣约翰草强诱导 CYP3A4，可显著降低部分他汀血药浓度",
          detail: "临床研究显示圣约翰草会诱导 CYP3A4 加速辛伐他汀、阿托伐他汀等代谢清除，导致调脂药物血药暴露明显下降。",
          action: "膳食营养素不能代替药物。服用他汀期间请避免使用含圣约翰草的产品，任何调整请先咨询心血管科医师或药师。",
          gapHours: 0,
          citations: ["henderson_2002_sjw"]
        }
      ]
    },
    {
      id: "ppi_acid_suppressors",
      className: "质子泵抑制剂（PPI）与抑酸药",
      category: "消化道",
      examples: "奥美拉唑 / 埃索美拉唑 / 雷贝拉唑 / 泮托拉唑 / 兰索拉唑 / 伏诺拉生 / 法莫替丁",
      aliases: [
        "奥美拉唑", "埃索美拉唑", "艾司奥美拉唑", "耐信", "雷贝拉唑", "泮托拉唑", "兰索拉唑",
        "伏诺拉生", "沃克", "法莫替丁", "抑酸药", "拉唑", "ppi",
        "omeprazole", "esomeprazole", "nexium", "rabeprazole", "pantoprazole", "lansoprazole", "vonoprazan", "famotidine"
      ],
      interactions: [
        {
          nutrientIds: ["mag"],
          flags: [],
          severity: "medium",
          title: "公开队列研究提示长期使用 PPI 与血镁水平下降相关",
          detail: "大型人群队列观察到长期抑酸（尤其 >6 个月）与血清镁水平变化有关，且胃酸环境改变可能影响部分难溶无机镁盐溶解度。",
          action: "长期抑酸人群建议遵医嘱复查电解质，是否需要额外补充镁及具体选型请咨询医师或药师。",
          gapHours: 0,
          citations: ["kieboom_2015_ppi_mag_ajkd", "pardo_2021_mag_bioavail"]
        },
        {
          nutrientIds: ["b12"],
          flags: [],
          severity: "info",
          title: "公开研究提示长期抑酸可能影响食物结合态 B12 吸收",
          detail: "JAMA 病例对照研究观察到连续使用抑酸药达 2 年以上人群中维生素 B12 不足风险有所升高。",
          action: "建议遵医嘱定期复查血清 B12 水平，是否需要额外补充请由主治医师评估。",
          gapHours: 0,
          citations: ["lam_2013_ppi_b12_jama", "sharabi_2003_b12_sublingual"]
        }
      ]
    },
    {
      id: "fluoroquinolones",
      className: "氟喹诺酮类抗菌药（沙星类）",
      category: "抗感染",
      examples: "左氧氟沙星 / 莫西沙星 / 环丙沙星 / 诺氟沙星",
      aliases: [
        "左氧氟沙星", "可乐必妥", "莫西沙星", "拜复乐", "环丙沙星", "诺氟沙星", "氧氟沙星", "沙星",
        "levofloxacin", "moxifloxacin", "ciprofloxacin", "norfloxacin", "fluoroquinolone"
      ],
      interactions: [
        {
          nutrientIds: ["mag", "zn", "cu", "trace_m", "akg"],
          flags: [],
          severity: "high",
          title: "多价矿物质可能与氟喹诺酮螯合并显著降低药物吸收（文献提示间隔 >=4 小时）",
          detail: "药代临床研究实测，镁、锌、铜、钙（含 Ca-AKG）及铁等多价阳离子可与氟喹诺酮螯合，导致药物吸收率下降约 24%–64%。",
          action: "公开文献与说明书提示需将矿物质类产品与该类药物错开至少 4 小时以上，用药期间是否暂停补剂请遵主治医师或药师建议。",
          gapHours: 4,
          citations: ["polk_1989_fq_cations"]
        }
      ]
    },
    {
      id: "tetracyclines",
      className: "四环素类抗菌药",
      category: "抗感染",
      examples: "多西环素 / 米诺环素 / 四环素",
      aliases: ["多西环素", "米诺环素", "美满", "四环素", "土霉素", "doxycycline", "minocycline", "tetracycline"],
      interactions: [
        {
          nutrientIds: ["mag", "zn", "cu", "trace_m", "akg"],
          flags: [],
          severity: "high",
          title: "多价矿物质与四环素类可能螯合影响吸收（文献提示间隔 >=4 小时）",
          detail: "镁、锌、钙（含 Ca-AKG）、铜、铁在消化道可能与四环素类形成难溶复合物，降低药物吸收效率。",
          action: "药品说明书及文献通常提示两者需严格错开至少 3–4 小时，具体用药安排请咨询医师或药师。",
          gapHours: 4,
          citations: ["polk_1989_fq_cations"]
        },
        {
          nutrientIds: ["vit_a"],
          flags: [],
          severity: "high",
          title: "四环素类与高剂量预成维生素 A 合用存在颅内压风险警示",
          detail: "公开药学文献提示口服四环素类与高剂量预成维生素 A 并用可能增加良性颅内压升高的不良反应风险。",
          action: "用药期间请避免自行叠加预成维生素 A 产品，并提前向主治医师确认。",
          gapHours: 0,
          citations: ["penniston_2006_vita_ajcn"]
        }
      ]
    },
    {
      id: "isotretinoin_retinoids",
      className: "异维A酸与口服维A酸类药",
      category: "皮肤与风湿",
      examples: "异维A酸 / 阿维A",
      aliases: ["异维a酸", "异维A酸", "泰尔丝", "阿维a", "阿维A", "维a酸", "isotretinoin", "accutane", "roaccutane", "acitretin"],
      interactions: [
        {
          nutrientIds: ["vit_a"],
          flags: [],
          severity: "high",
          title: "异维A酸与预成维生素 A 存在叠加蓄积高风险",
          detail: "异维A酸本身为维生素 A 活性衍生物，额外叠加视黄醇/鱼肝油类预成维 A 可能显著放大维 A 蓄积相关毒理风险。",
          action: "药品说明书提示避免联用维生素 A 补充剂，建议先移出含预成维 A 的产品并遵专科医嘱。",
          gapHours: 0,
          citations: ["penniston_2006_vita_ajcn"]
        }
      ]
    },
    {
      id: "acei_arb",
      className: "普利类 / 沙坦类降压药（ACEI / ARB / ARNI）",
      category: "抗凝与心血管",
      examples: "依那普利 / 培哚普利 / 贝那普利 / 缬沙坦 / 氯沙坦 / 厄贝沙坦 / 替米沙坦 / 沙库巴曲缬沙坦",
      aliases: [
        "普利", "依那普利", "培哚普利", "雅施达", "贝那普利", "洛汀新", "雷米普利", "卡托普利",
        "沙坦", "缬沙坦", "代文", "氯沙坦", "科素亚", "厄贝沙坦", "安博维", "替米沙坦", "美卡素", "奥美沙坦", "坎地沙坦",
        "沙库巴曲缬沙坦", "诺欣妥", "acei", "arb", "arni", "valsartan", "losartan", "irbesartan", "telmisartan", "enalapril", "entresto"
      ],
      interactions: [
        {
          nutrientIds: ["k"],
          flags: [],
          severity: "high",
          title: "ACEI / ARB 可能减少排钾，外源钾补充剂存在高血钾风险",
          detail: "NEJM 临床综述指出，RAAS 抑制剂可减少肾脏排钾，自行叠加钾补充剂可能增加高钾血症及心律风险。",
          action: "文献提示存在高血钾风险，建议避免自行补充钾产品，任何补钾安排请完全遵主治医师医嘱。",
          gapHours: 0,
          citations: ["palmer_2004_acei_k_nejm"]
        }
      ]
    },
    {
      id: "potassium_sparing_diuretics",
      className: "保钾利尿剂与醛固酮拮抗剂",
      category: "抗凝与心血管",
      examples: "螺内酯 / 依普利酮 / 非奈利酮 / 阿米洛利",
      aliases: ["螺内酯", "安体舒通", "依普利酮", "非奈利酮", "可申达", "阿米洛利", "spironolactone", "eplerenone", "finerenone", "amiloride"],
      interactions: [
        {
          nutrientIds: ["k"],
          flags: [],
          severity: "high",
          title: "保钾类药物与外源钾补充剂存在显著高血钾风险",
          detail: "公开药理资料指出，保钾利尿剂直接减少肾脏排钾，与外源钾叠加具有较高血钾升高风险。",
          action: "建议避免自行联用外源钾补充剂，具体电解质管理请遵主治医师指导并定期复查。",
          gapHours: 0,
          citations: ["palmer_2004_acei_k_nejm"]
        },
        {
          nutrientIds: ["lithium"],
          flags: [],
          severity: "medium",
          title: "利尿剂可能影响肾脏锂排泄（区分微量膳食乳清酸锂与处方碳酸锂）",
          detail: "市售乳清酸锂为微量膳食锂补剂，剂量远低于精神科处方碳酸锂且不能互相替代；但各类利尿剂可能改变肾脏对锂离子的重吸收，合并用药仍宜谨慎。",
          action: "膳食营养素不能代替药物。服用利尿剂期间计划使用含锂补剂前请先咨询主治医师或药师，并留意电解质监测。",
          gapHours: 0,
          citations: ["mcknight_2012_lithium_lancet"]
        }
      ]
    },
    {
      id: "ssri_snri_maoi",
      className: "抗抑郁药与血清素能药物（SSRI / SNRI / MAOI）",
      category: "精神与神经",
      examples: "舍曲林 / 氟西汀 / 艾司西酞普兰 / 帕罗西汀 / 氟伏沙明 / 文拉法辛 / 度洛西汀 / 曲唑酮 / 司来吉兰",
      aliases: [
        "舍曲林", "左洛复", "氟西汀", "百忧解", "艾司西酞普兰", "来士普", "西酞普兰", "帕罗西汀", "赛乐特",
        "氟伏沙明", "兰释", "文拉法辛", "怡诺思", "度洛西汀", "欣百达", "米氮平", "曲唑酮", "司来吉兰", "利奈唑胺",
        "ssri", "snri", "maoi", "sertraline", "fluoxetine", "escitalopram", "paroxetine", "fluvoxamine", "venlafaxine", "duloxetine", "trazodone"
      ],
      interactions: [
        {
          nutrientIds: ["tryptophan", "five_htp"],
          flags: ["serotonin_risk"],
          severity: "high",
          title: "L-色氨酸 / 5-HTP 与血清素能药物合用存在血清素综合征高危风险",
          detail: "NEJM 临床综述列明：色氨酸与 5-HTP（5-羟基色氨酸）作为血清素直接前体，与 SSRI / SNRI / MAOI 等影响血清素再摄取或代谢的处方药叠加，存在引发血清素毒性的严重风险。",
          action: "膳食营养素不能代替药物。文献提示属高危相互作用，请勿自行合用 L-色氨酸或 5-HTP 产品，务必先咨询专科主治医师或药师。",
          gapHours: 0,
          citations: ["boyer_2005_serotonin_nejm", "fernstrom_2012_tryptophan"]
        },
        {
          nutrientIds: ["st_johns_wort"],
          flags: ["cyp3a4_strong"],
          severity: "high",
          title: "圣约翰草与抗抑郁药合用兼具血清素毒性与 CYP3A4 强诱导双重高危风险",
          detail: "临床综述指出圣约翰草既可能增强中枢血清素能活性诱发血清素综合征，又会强诱导 CYP3A4 / P-gp 显著拉低多种精神科药物血药浓度。",
          action: "膳食营养素不能代替药物。服用 SSRI / SNRI / MAOI 或其他精神科药物期间严禁自行合用圣约翰草，请务必先咨询精神科主治医师。",
          gapHours: 0,
          citations: ["henderson_2002_sjw", "boyer_2005_serotonin_nejm"]
        },
        {
          nutrientIds: ["lithium"],
          flags: [],
          severity: "medium",
          title: "精神科用药人群使用微量膳食锂（乳清酸锂，非处方碳酸锂）须先咨询专科医师",
          detail: "市售乳清酸锂属微量膳食锂补充剂，并非处方碳酸锂且绝不可替代精神科处方药物；正在服用抗抑郁药、心境稳定剂或处方锂盐者，合用任何含锂产品前均须经专科医生评估。",
          action: "膳食营养素不能代替药物。切勿用微量膳食乳清酸锂替代或调整处方药，合用前请先咨询精神科主治医师。",
          gapHours: 0,
          citations: ["mcknight_2012_lithium_lancet"]
        },
        {
          nutrientIds: ["melatonin"],
          flags: [],
          severity: "medium",
          title: "部分抗抑郁药（尤以氟伏沙明）可能显著升高褪黑素暴露量",
          detail: "药代资料提示氟伏沙明可抑制 CYP1A2 代谢通道，显著延长外源褪黑素停留并加重日间嗜睡。",
          action: "并行使用褪黑素前请先咨询精神科或神经科主治医师。",
          gapHours: 0,
          evidenceNote: "药代机制与临床药学参考",
          citations: []
        },
        {
          nutrientIds: [],
          flags: ["pip"],
          severity: "high",
          title: "黑胡椒碱抑制 CYP3A4 / P-gp 可能干扰部分精神科药物代谢",
          detail: "部分精神科药物依赖 CYP3A4 通道代谢清除，胡椒碱抑制该通路存在血药浓度波动风险。",
          action: "建议避开含黑胡椒提取物的产品，具体请咨询主治医师或药师。",
          gapHours: 0,
          citations: ["bhardwaj_2002_piperine"]
        }
      ]
    },
    {
      id: "ccb_antihypertensives",
      className: "地平类与钙通道阻滞剂（CCB）",
      category: "抗凝与心血管",
      examples: "氨氯地平 / 硝苯地平 / 非洛地平 / 拉西地平 / 地尔硫䓬 / 维拉帕米",
      aliases: [
        "地平", "氨氯地平", "络活喜", "苯磺酸氨氯地平", "左氨氯地平", "施慧达", "硝苯地平", "拜新同",
        "非洛地平", "波依定", "拉西地平", "地尔硫卓", "地尔硫䓬", "合心爽", "维拉帕米",
        "ccb", "amlodipine", "nifedipine", "felodipine", "diltiazem", "verapamil"
      ],
      interactions: [
        {
          nutrientIds: [],
          flags: ["pip"],
          severity: "high",
          title: "黑胡椒碱抑制 CYP3A4，可能干扰钙通道阻滞剂代谢清除",
          detail: "多数钙通道阻滞剂经由 CYP3A4 代谢，黑胡椒碱抑制该酶系存在类似西柚的血药暴露升高风险。",
          action: "建议避免自行联用含黑胡椒提取物的产品，具体请咨询主治医师或药师。",
          gapHours: 0,
          citations: ["bhardwaj_2002_piperine"]
        },
        {
          nutrientIds: ["mag", "forskolin"],
          flags: [],
          severity: "info",
          title: "较高剂量镁或毛喉素与降压药并行建议留意血压波动",
          detail: "公开机制资料提示相关成分可能参与血管张力生理通路，并行使用初期宜关注血压变化。",
          action: "如有计划叠加请先咨询主治医师，并按医嘱留意日常血压监测。",
          gapHours: 0,
          citations: ["seamon_1981_forskolin_pnas"]
        }
      ]
    },
    {
      id: "beta_blockers",
      className: "洛尔类 β 受体阻滞剂",
      category: "抗凝与心血管",
      examples: "美托洛尔 / 比索洛尔 / 普萘洛尔 / 卡维地洛 / 阿罗洛尔",
      aliases: [
        "洛尔", "美托洛尔", "倍他乐克", "琥珀酸美托洛尔", "比索洛尔", "康忻", "普萘洛尔", "心得安", "卡维地洛", "阿罗洛尔",
        "metoprolol", "bisoprolol", "propranolol", "carvedilol", "beta blocker"
      ],
      interactions: [
        {
          nutrientIds: ["forskolin"],
          flags: [],
          severity: "medium",
          title: "毛喉素激活 cAMP 通路与 β 受体阻滞剂机制方向相反",
          detail: "药理机制显示 β 阻滞剂减少心肌 cAMP 生成，而毛喉素直接激活腺苷酸环化酶升高 cAMP。",
          action: "使用该类药物期间建议避免自行联用毛喉素，请先咨询心血管科医师。",
          gapHours: 0,
          citations: ["seamon_1981_forskolin_pnas"]
        },
        {
          nutrientIds: ["melatonin"],
          flags: [],
          severity: "info",
          title: "公开药理资料提示 β 受体阻滞剂与内源褪黑素分泌节律相关",
          detail: "松果体合成褪黑素受 β1 肾上腺素能信号调节，相关机制见药理学文献。",
          action: "若计划合用外源褪黑素产品，请先向心血管科主治医师确认是否适宜。",
          gapHours: 0,
          evidenceNote: "药理机制与临床药学参考",
          citations: []
        }
      ]
    },
    {
      id: "corticosteroids",
      className: "口服糖皮质激素",
      category: "皮肤与风湿",
      examples: "泼尼松 / 甲泼尼龙 / 地塞米松 / 氢化可的松",
      aliases: ["泼尼松", "醋酸泼尼松", "强的松", "甲泼尼龙", "美卓乐", "地塞米松", "激素", "prednisone", "methylprednisolone", "dexamethasone", "steroid"],
      interactions: [
        {
          nutrientIds: ["d3", "k2", "mag"],
          flags: [],
          severity: "info",
          title: "公开临床规范常提示长期使用糖皮质激素关注 25(OH)D 与骨代谢监测",
          detail: "药理机制显示系统性糖皮质激素可能影响钙磷与骨转换代谢状态。",
          action: "相关营养指标监测与补充方案请遵循专科主治医师指导，切勿自行调整处方药。",
          gapHours: 0,
          citations: ["uwitonze_2018_d3_mag", "ballegooijen_2017_d3_k2"]
        },
        {
          nutrientIds: [],
          flags: ["pip"],
          severity: "medium",
          title: "黑胡椒碱抑制 CYP3A4 可能影响部分糖皮质激素清除",
          detail: "甲泼尼龙与地塞米松等涉及 CYP3A4 代谢，胡椒碱存在延长药物暴露的潜在风险。",
          action: "建议避开含黑胡椒提取物的产品，并咨询主治医师或药师。",
          gapHours: 0,
          citations: ["bhardwaj_2002_piperine"]
        }
      ]
    },
    {
      id: "bisphosphonates",
      className: "双膦酸盐类骨代谢药",
      category: "内分泌与代谢",
      examples: "阿仑膦酸钠 / 利塞膦酸钠 / 伊班膦酸钠",
      aliases: ["阿仑膦酸钠", "福善美", "利塞膦酸钠", "伊班膦酸钠", "双膦酸盐", "alendronate", "fosamax", "risedronate", "bisphosphonate"],
      interactions: [
        {
          nutrientIds: ["mag", "zn", "cu", "trace_m", "akg"],
          flags: [],
          severity: "high",
          title: "多价矿物质与 Ca-AKG 可能显著阻碍双膦酸盐口服吸收（文献提示严格间隔）",
          detail: "双膦酸盐口服吸收率极低，遇钙、镁、锌、铁等多价阳离子易形成难吸收复合物。",
          action: "药品说明书与文献通常提示两类产品需错开至少 2–4 小时以上，具体服药流程请严格遵照药品说明书及处方医嘱。",
          gapHours: 4,
          citations: ["wiesner_2021_levo_supp", "polk_1989_fq_cations"]
        }
      ]
    },
    {
      id: "immunosuppressants",
      className: "免疫抑制剂与窄治疗窗 CYP3A4 药物",
      category: "皮肤与风湿",
      examples: "他克莫司 / 环孢素 / 西罗莫司 / 依维莫司",
      aliases: ["他克莫司", "普乐可复", "环孢素", "新山地明", "西罗莫司", "雷帕霉素", "依维莫司", "免疫抑制剂", "tacrolimus", "cyclosporine", "sirolimus", "everolimus"],
      interactions: [
        {
          nutrientIds: [],
          flags: ["pip"],
          severity: "high",
          title: "黑胡椒提取物与窄治疗窗 CYP3A4 药物存在高危代谢交互风险",
          detail: "他克莫司、环孢素等治疗窗窄且高度依赖 CYP3A4/P-gp 清除，黑胡椒碱抑制该通路可能导致血药浓度显著波动。",
          action: "文献提示存在高危代谢交互，建议避免使用含黑胡椒提取物产品并务必先咨询专科主治医师。",
          gapHours: 0,
          citations: ["bhardwaj_2002_piperine"]
        },
        {
          nutrientIds: ["st_johns_wort"],
          flags: ["cyp3a4_strong"],
          severity: "high",
          title: "圣约翰草强诱导 CYP3A4 / P-gp，可致免疫抑制剂血药浓度骤降甚至排斥风险",
          detail: "临床药理综述记载多起移植受者合用圣约翰草导致环孢素或他克莫司谷浓度大幅下降并诱发急性排斥反应的严重病例。",
          action: "膳食营养素不能代替药物。使用他克莫司、环孢素、西罗莫司等免疫抑制剂期间严禁使用圣约翰草，请立即告知移植或专科主治医师。",
          gapHours: 0,
          citations: ["henderson_2002_sjw"]
        },
        {
          nutrientIds: ["curcumin", "luteolin", "forskolin", "lactoferrin"],
          flags: [],
          severity: "high",
          title: "高浓缩植提与功能蛋白可能存在酶代谢或免疫变量风险",
          detail: "高浓缩植物提取物及生物活性蛋白在强免疫抑制人群中存在潜在药代或免疫稳态不确定性。",
          action: "任何膳食补充剂启停前，请务必先经移植或专科主治医师审核评估。",
          gapHours: 0,
          citations: ["bhardwaj_2002_piperine"]
        }
      ]
    },
    {
      id: "levodopa",
      className: "左旋多巴类神经科药物",
      category: "精神与神经",
      examples: "多巴丝肼 / 卡比多巴-左旋多巴 / 左旋多巴",
      aliases: ["左旋多巴", "美多芭", "多巴丝肼", "息宁", "卡比多巴", "levodopa", "madopar", "sinemet", "carbidopa"],
      interactions: [
        {
          nutrientIds: ["b6"],
          flags: [],
          severity: "high",
          title: "较高剂量维生素 B6 可能影响左旋多巴外周代谢",
          detail: "维生素 B6 作为芳香族氨基酸脱羧酶（AADC）辅酶，可能加速未受抑制的左旋多巴外周转化。",
          action: "建议避免自行摄入高剂量维生素 B6，调整配方前请咨询神经内科主治医师或药师。",
          gapHours: 0,
          citations: ["efsa_2023_b6_ul", "vrolijk_2017_b6_paradox"]
        },
        {
          nutrientIds: ["tryptophan", "glycine", "taurine"],
          flags: [],
          severity: "medium",
          title: "大量游离氨基酸可能竞争左旋多巴转运通路（文献提示间隔 >=2 小时）",
          detail: "公开药代研究指出左旋多巴与部分中性氨基酸共用肠道及血脑屏障转运体。",
          action: "文献提示宜将大量氨基酸补剂与该类药物错开至少 2 小时，具体安排请咨询神经科医师。",
          gapHours: 2,
          citations: ["fernstrom_2012_tryptophan"]
        }
      ]
    },
    {
      id: "insulin_sulfonylureas",
      className: "胰岛素与促泌剂类降糖药",
      category: "内分泌与代谢",
      examples: "胰岛素类 / 格列美脲 / 格列齐特 / 瑞格列奈",
      aliases: [
        "胰岛素", "甘精胰岛素", "门冬胰岛素", "德谷胰岛素", "格列美脲", "亚莫利", "格列齐特", "达美康",
        "格列吡嗪", "格列喹酮", "瑞格列奈", "诺和龙", "insulin", "glimepiride", "gliclazide", "repaglinide", "sulfonylurea"
      ],
      interactions: [
        {
          nutrientIds: ["ala", "b3", "ginseng"],
          flags: [],
          severity: "medium",
          title: "硫辛酸、较高剂量烟酸或人参/西洋参并行使用时需留意血糖波动提示",
          detail: "公开文献探讨了硫辛酸、较高剂量烟酸及人参/西洋参与血糖稳态之间的潜在关联，与胰岛素或促泌剂合用时可能增大血糖波动风险。",
          action: "膳食营养素不能代替药物。计划联用前请先告知内分泌科医师并遵医嘱加强血糖监测，切勿自行更改降糖药方案。",
          gapHours: 0,
          citations: ["gleiter_1996_rala_pk", "garg_1999_b3_hcy", "anglee_2001_periop_jama"]
        }
      ]
    },
    {
      id: "cardiac_lab_assays",
      className: "近期拟做医院免疫化验（甲功 / 肌钙蛋白 / 激素 / 25(OH)D）",
      category: "血液与检验",
      examples: "甲功五项 / 心肌肌钙蛋白 Troponin / 激素检验 / 维生素D化验",
      aliases: ["化验", "抽血", "体检", "甲功", "肌钙蛋白", "troponin", "tsh", "ft4", "激素六项", "免疫检测", "lab", "biotin assay"],
      interactions: [
        {
          nutrientIds: ["b7"],
          flags: [],
          severity: "high",
          title: "高剂量生物素（B7）可能干扰部分医院免疫化验结果",
          detail: "Li 等 2017 年 JAMA 临床研究指出，外源生物素可能干扰链霉亲和素-生物素免疫检测试剂，造成 TSH、FT4/FT3、PTH、NT-proBNP、25(OH)D 等多项读数失真；另据美国 FDA 2017 安全警示，高剂量生物素亦可能干扰部分肌钙蛋白检测。",
          action: "拟行重要抽血化验前，请主动告知检验科或主治医师当前生物素摄入情况，遵医嘱确认是否需提前 48–72 小时暂停。",
          gapHours: 0,
          citations: ["li_2017_biotin_jama"]
        }
      ]
    },
    {
      id: "glucose_lowering_agents",
      className: "口服及注射类降糖类药物（DPP-4 / SGLT2 / GLP-1 / α-糖苷酶抑制剂等）",
      category: "内分泌与代谢",
      examples: "西格列汀 / 达格列净 / 恩格列净 / 司美格鲁肽 / 利拉鲁肽 / 阿卡波糖 / 吡格列酮",
      aliases: [
        "降糖药", "西格列汀", "捷诺维", "达格列净", "安达唐", "恩格列净", "欧唐静", "司美格鲁肽", "诺和泰", "利拉鲁肽",
        "阿卡波糖", "拜糖平", "吡格列酮", "sitagliptin", "dapagliflozin", "empagliflozin", "semaglutide", "liraglutide", "acarbose", "glp-1", "sglt2", "dpp-4"
      ],
      interactions: [
        {
          nutrientIds: ["berberine", "ala", "chromium", "ginseng"],
          flags: [],
          severity: "medium",
          title: "小檗碱 / 硫辛酸 / 铬 / 人参（西洋参）与降糖类药物叠加需警惕低血糖",
          detail: "公开研究提示小檗碱、硫辛酸、铬及人参/西洋参均可能影响血糖相关指标，且小檗碱会抑制多种 CYP 代谢酶；与降糖类药物叠加时存在血糖过低与药物浓度改变的潜在风险。",
          action: "膳食营养素不能代替药物。合用前请先咨询内分泌科医生或药师，遵医嘱加强血糖自测，出现心慌、出汗、手抖等低血糖表现时及时处理并就医，切勿自行减停降糖药。",
          gapHours: 0,
          citations: ["lan_2015_berberine_meta", "suksomboon_2014_chromium_meta", "guo_2012_berberine_cyp", "anglee_2001_periop_jama"]
        }
      ]
    },
    {
      id: "thyroid_cardiac_bloodwork",
      className: "甲状腺功能与心梗标志物抽血检验（生物素停用 72 小时）",
      category: "血液与检验",
      examples: "甲功五项 / 心肌肌钙蛋白 / NT-proBNP / 性激素 / 25(OH)D 等免疫检验",
      aliases: ["甲功检查", "甲状腺功能检查", "心梗标志物", "肌钙蛋白检测", "胸痛检查", "急诊抽血", "体检抽血", "激素检查", "免疫检验", "thyroid panel", "troponin test", "bloodwork"],
      interactions: [
        {
          nutrientIds: ["b7"],
          flags: [],
          severity: "high",
          title: "高剂量生物素可能造成甲功与心肌肌钙蛋白检验结果失真",
          detail: "Li 等 2017 年 JAMA 研究证实高剂量生物素可干扰多项链霉亲和素-生物素原理的免疫检验；Frame 等 2019 年研究及美国 FDA 2017 安全警示提示部分心肌肌钙蛋白试剂可出现假性偏低，可能延误判断。",
          action: "膳食营养素不能代替药物。计划抽血检验前请提前 72 小时停用含高剂量生物素（如美发配方 5000–10000 mcg）的产品，并主动告知医生与检验科；胸痛急诊时务必说明正在服用生物素。",
          gapHours: 72,
          citations: ["li_2017_biotin_jama", "frame_2019_biotin_troponin"]
        }
      ]
    },
    {
      id: "presurgery_hold",
      className: "手术 / 拔牙 / 内镜等有创操作前停用观察清单",
      category: "围手术期",
      examples: "择期手术 / 拔牙与牙科手术 / 无痛胃肠镜 / 医美注射与手术",
      aliases: ["手术", "术前", "拔牙", "麻醉", "胃镜", "肠镜", "无痛胃肠镜", "牙科手术", "医美", "surgery", "preop", "anesthesia"],
      interactions: [
        {
          nutrientIds: ["epa", "dha", "vit_e", "garlic", "curcumin", "resveratrol", "ginkgo", "glucosamine", "chondroitin", "ginseng"],
          flags: ["bleeding_caution"],
          severity: "medium",
          title: "鱼油 / 维E / 大蒜 / 姜黄素 / 银杏叶 / 氨糖软骨素 / 人参等术前需评估出血与血糖风险",
          detail: "JAMA 围手术期综述提示大蒜、银杏叶、人参等草本补充剂可能增加围手术期出血、影响凝血或血糖；氨糖/软骨素亦见抗凝交互报告；OPERA 试验未发现围手术期鱼油增加出血，但个体差异大，仍需由手术团队综合判断。",
          action: "膳食营养素不能代替药物。请在术前评估时向外科与麻醉医生出示完整补充剂清单，并按医生要求提前停用（大蒜/人参常见建议提前约 7 天、银杏叶提前 36 小时以上），术后何时恢复同样遵医嘱。",
          gapHours: 0,
          citations: ["anglee_2001_periop_jama", "akintoye_2018_fishoil_periop", "macan_2006_garlic_warfarin", "knudsen_2008_glucosamine_warfarin"]
        },
        {
          nutrientIds: ["ashwagandha", "gaba", "melatonin", "valerian", "passionflower", "st_johns_wort"],
          flags: ["pip", "cyp3a4_strong"],
          severity: "medium",
          title: "镇静类草本（缬草 / 西番莲等）、圣约翰草与黑胡椒碱可能影响麻醉药物作用与代谢",
          detail: "JAMA 围手术期综述提示缬草等镇静类草本可能增强麻醉镇静效应或诱发撤药反应，圣约翰草强诱导 CYP3A4 可加速多种麻醉及围手术期药物代谢，黑胡椒碱则可能抑制 CYP3A4 改变血药浓度。",
          action: "膳食营养素不能代替药物。术前请如实告知麻醉医生全部草本与补剂清单，是否提前停用及停用时长以医生意见为准。",
          gapHours: 0,
          citations: ["anglee_2001_periop_jama", "henderson_2002_sjw", "bhardwaj_2002_piperine"]
        }
      ]
    },
    {
      id: "iron_calcium_chelation_spacing",
      className: "喹诺酮 / 四环素类抗菌药与左甲状腺素（含铁、含钙补剂间隔）",
      category: "抗感染与内分泌",
      examples: "左氧氟沙星 / 莫西沙星 / 多西环素 / 米诺环素 / 左甲状腺素钠",
      aliases: ["左氧氟沙星", "可乐必妥", "莫西沙星", "拜复乐", "环丙沙星", "多西环素", "米诺环素", "左甲状腺素", "优甲乐", "雷替斯", "levofloxacin", "doxycycline", "levothyroxine"],
      interactions: [
        {
          nutrientIds: ["iron", "calcium"],
          flags: [],
          severity: "high",
          title: "铁剂、钙剂会在肠道络合上述药物，明显降低药物吸收",
          detail: "临床研究显示硫酸亚铁或碳酸钙与左甲状腺素同服会使 TSH 升高、游离 T4 下降；多价金属离子同样会显著降低喹诺酮与四环素类的吸收。",
          action: "膳食营养素不能代替药物。铁剂、钙剂与左甲状腺素至少间隔 4 小时；与喹诺酮类间隔 2 小时（服药前）至 6 小时（服药后）；与四环素类间隔 2–4 小时，具体以说明书和药师意见为准。",
          gapHours: 4,
          citations: ["campbell_1992_fe_t4", "singh_2000_ca_t4_jama", "polk_1989_fq_cations"]
        }
      ]
    },
    {
      id: "antithyroid_amiodarone_iodine",
      className: "抗甲状腺药与胺碘酮（碘补充提醒）",
      category: "内分泌与心血管",
      examples: "甲巯咪唑 / 丙硫氧嘧啶 / 胺碘酮",
      aliases: ["甲巯咪唑", "赛治", "他巴唑", "丙硫氧嘧啶", "胺碘酮", "可达龙", "methimazole", "propylthiouracil", "amiodarone", "cordarone"],
      interactions: [
        {
          nutrientIds: ["iodine"],
          flags: [],
          severity: "high",
          title: "额外补碘可能干扰甲状腺功能控制",
          detail: "胺碘酮本身含碘约 37%，可诱发甲状腺功能减退或亢进；正在用抗甲状腺药物者额外摄入碘或高碘海带制品，可能影响病情控制。",
          action: "膳食营养素不能代替药物。上述用药期间请勿自行服用含碘补剂或海带提取物，饮食中的碘摄入调整请遵内分泌科医嘱。",
          gapHours: 0,
          citations: ["martino_2001_amiodarone", "leung_2014_iodine_excess"]
        },
        {
          nutrientIds: ["ashwagandha"],
          flags: [],
          severity: "medium",
          title: "南非醉茄可能升高甲状腺激素水平",
          detail: "随机试验中南非醉茄使 T3、T4 升高、TSH 下降，对正在调整抗甲状腺药物剂量者可能造成干扰。",
          action: "膳食营养素不能代替药物。甲亢或正在服用抗甲状腺药物者不建议自行使用南非醉茄，如需使用请先咨询医生并复查甲功。",
          gapHours: 0,
          citations: ["sharma_2018_ash_thyroid"]
        },
        {
          nutrientIds: ["lithium"],
          flags: [],
          severity: "medium",
          title: "甲状腺疾病人群使用微量膳食锂（乳清酸锂，非处方碳酸锂）须先咨询内分泌科医生",
          detail: "市售乳清酸锂属微量膳食锂补充剂，剂量远低于精神科处方碳酸锂且不能相互替代；锂离子涉及甲状腺激素释放与调节通路，正在使用抗甲状腺药或胺碘酮者不宜自行叠加。",
          action: "膳食营养素不能代替药物。甲状腺功能异常及服用抗甲状腺药物或胺碘酮期间，使用含锂补剂前请先咨询内分泌科医生或药师。",
          gapHours: 0,
          citations: ["mcknight_2012_lithium_lancet", "martino_2001_amiodarone"]
        }
      ]
    },
    {
      id: "sedative_thyroid_ashwagandha",
      className: "镇静安眠类与甲状腺激素类药物（南非醉茄等放松类草本提醒）",
      category: "神经精神与内分泌",
      examples: "唑吡坦 / 佐匹克隆 / 阿普唑仑 / 艾司唑仑 / 劳拉西泮 / 左甲状腺素钠",
      aliases: ["安眠药", "镇静药", "唑吡坦", "思诺思", "佐匹克隆", "右佐匹克隆", "阿普唑仑", "艾司唑仑", "劳拉西泮", "地西泮", "zolpidem", "zopiclone", "alprazolam", "benzodiazepine"],
      interactions: [
        {
          nutrientIds: ["ashwagandha"],
          flags: [],
          severity: "medium",
          title: "南非醉茄与镇静安眠药或甲状腺激素合用需谨慎",
          detail: "南非醉茄在随机试验中改善睡眠指标并可影响甲状腺激素水平，与镇静安眠药可能产生叠加镇静，与左甲状腺素合用可能改变甲功；另有罕见肝损伤个案报告。",
          action: "膳食营养素不能代替药物。合用前请咨询开药医生或药师，合用期间留意白天嗜睡、心慌等表现并按医嘱复查甲功与肝功能。",
          gapHours: 0,
          citations: ["langade_2019_ash_sleep", "sharma_2018_ash_thyroid", "bjornsson_2020_ash_liver"]
        },
        {
          nutrientIds: ["gaba", "theanine", "melatonin", "valerian", "passionflower"],
          flags: [],
          severity: "medium",
          title: "缬草 / 西番莲 / GABA / L-茶氨酸 / 褪黑素与镇静安眠药可能叠加嗜睡与中枢抑制",
          detail: "缬草与西番莲为传统镇静类草本，与苯二氮䓬类、唑吡坦等镇静催眠药同用可能叠加镇静效应，部分人出现次日困倦或反应变慢。",
          action: "膳食营养素不能代替药物。合用前请咨询开药医生或药师，避免自行叠加剂量，服用后不要驾驶或高空作业。",
          gapHours: 0,
          citations: ["anglee_2001_periop_jama", "hepsomali_2020_gaba", "hidese_2019_theanine"]
        }
      ]
    },
    {
      id: "glucose_strip_fobt_vitc",
      className: "血糖试纸自测与便隐血检验（大剂量维生素 C 干扰）",
      category: "血液与检验",
      examples: "指尖血糖仪自测 / 粪便隐血检验（愈创木脂法等）",
      aliases: ["血糖仪", "血糖试纸", "指尖血糖", "便隐血", "大便潜血", "粪便隐血", "fobt", "glucose meter", "occult blood"],
      interactions: [
        {
          nutrientIds: ["vit_c"],
          flags: [],
          severity: "medium",
          title: "大剂量维生素 C 可能导致便隐血假阴性或部分血糖试纸读数偏差",
          detail: "临床报告显示较大剂量维生素 C 可使愈创木脂法便隐血检测出现假阴性；部分基于酶电极的血糖试纸说明书亦提示高浓度抗坏血酸可能干扰读数。",
          action: "膳食营养素不能代替药物。便隐血检查前请按检验科要求暂停大剂量维生素 C（通常提前约 3 天）；依赖血糖仪调整用药者请查阅试纸说明书或咨询医生。",
          gapHours: 72,
          citations: ["jaffe_1975_vitc_fobt"]
        }
      ]
    },
    {
      id: "cyp3a4_narrow_window",
      className: "CYP3A4 / P-gp 窄治疗窗药物与口服激素避孕药（黑胡椒碱 / 圣约翰草 / 高吸收植提提醒）",
      category: "药物代谢",
      examples: "他克莫司 / 环孢素 / 西罗莫司 / 卡马西平 / 秋水仙碱 / 复方口服避孕药（优思明/妈富隆/达英-35）",
      aliases: [
        "窄治疗窗", "他克莫司", "普乐可复", "环孢素", "新山地明", "西罗莫司", "卡马西平", "得理多", "秋水仙碱",
        "口服避孕药", "避孕药", "短效避孕药", "优思明", "优思悦", "妈富隆", "达英35", "达英-35", "屈螺酮", "炔雌醇",
        "cyp3a4", "tacrolimus", "cyclosporine", "carbamazepine", "colchicine", "oral contraceptive", "birth control", "ethinylestradiol"
      ],
      interactions: [
        {
          nutrientIds: ["st_johns_wort"],
          flags: ["cyp3a4_strong"],
          severity: "high",
          title: "圣约翰草强诱导 CYP3A4 / P-gp，可能导致口服避孕药失效或窄治疗窗药浓度骤降",
          detail: "临床药理综述证实圣约翰草强效诱导 CYP3A4 与 P-gp，可加速雌/孕激素及他克莫司、环孢素、卡马西平等药物清除，已有避孕失败、突破性出血及免疫抑制剂浓度骤降的临床报告。",
          action: "膳食营养素不能代替药物。服用口服避孕药或任何 CYP3A4 窄治疗窗药物期间请勿自行使用圣约翰草，调整前务必咨询医生或临床药师。",
          gapHours: 0,
          citations: ["henderson_2002_sjw"]
        },
        {
          nutrientIds: [],
          flags: ["pip"],
          severity: "high",
          title: "黑胡椒碱可抑制 CYP3A4 与 P-gp，可能显著改变窄治疗窗药物血药浓度",
          detail: "体外与人体药代研究提示胡椒碱是相对选择性的 CYP3A4 抑制剂，并影响 P-糖蛋白转运；窄治疗窗药物浓度的小幅变化即可能带来明显风险。",
          action: "膳食营养素不能代替药物。服用上述药物期间请避免含黑胡椒提取物的产品，任何补充剂调整前请咨询医生或临床药师并按医嘱监测血药浓度。",
          gapHours: 0,
          citations: ["volak_2008_curcumin_cyp", "bhardwaj_2002_piperine"]
        },
        {
          nutrientIds: ["curcumin", "berberine", "quercetin", "silymarin"],
          flags: [],
          severity: "medium",
          title: "高吸收姜黄素、小檗碱、槲皮素、水飞蓟素可能影响药物代谢酶",
          detail: "姜黄素类可抑制多种 CYP 酶，小檗碱在人体研究中抑制 CYP2D6/2C9/3A4，槲皮素与水飞蓟素亦涉及 CYP 与转运体相互作用。",
          action: "膳食营养素不能代替药物。服用窄治疗窗药物者使用上述成分前请先咨询药师，避免自行启停或大幅调整剂量。",
          gapHours: 0,
          citations: ["volak_2008_curcumin_cyp", "guo_2012_berberine_cyp", "andres_2018_quercetin_safety"]
        }
      ]
    }
  ];

  const DRUG_LEGAL_NOTE =
    "膳食营养素不能代替药物。以上为基于公开文献的负面风险提醒，不构成用药建议；任何调整请先咨询执业医师或临床药师，切勿自行增减或停用处方药。";
  for (const d of DRUG_CATALOG) {
    d.legalNote = DRUG_LEGAL_NOTE;
  }

  /**
   * 精细多时段作息排班规则（支持 3 套作息画像 × 8 个精细槽位 + 8 类自动冲突检测）
   */
  const SCHEDULE_RULES = {
    slots: [
      { id: "wake_empty", label: "晨起空腹", short: "晨空腹", phase: "morning", order: 1, mealLinked: false, desc: "早餐前 30–60 分钟纯水送服（避开食团与矿物质竞争）" },
      { id: "breakfast_after", label: "早餐随餐", short: "早随餐", phase: "morning", order: 2, mealLinked: true, desc: "早餐中或餐后即服（水溶性 B 族与日间能量组件首选）" },
      { id: "breakfast_plus2h", label: "早餐后 2 小时", short: "早+2h", phase: "morning", order: 3, mealLinked: false, desc: "上午两餐间窗口（日间 cAMP 通路 / 高铁人群维 C / 餐间 NAC）" },
      { id: "lunch_after", label: "午餐随餐", short: "午随餐", phase: "noon", order: 4, mealLinked: true, desc: "午餐含油脂餐食即服（D3/K2/维A/鱼油/叶黄素/锌首选主餐槽）" },
      { id: "lunch_plus2h", label: "午餐后 2 小时", short: "午+2h", phase: "afternoon", order: 5, mealLinked: false, desc: "下午 15:00 前窗口（牛磺酸 / 下午补水与错峰矿物质）" },
      { id: "dinner_after", label: "晚餐随餐", short: "晚随餐", phase: "evening", order: 6, mealLinked: true, desc: "晚餐随餐即服（与午餐锌错峰的铜 / TUDCA / 部分 DHA）" },
      { id: "dinner_plus2h", label: "晚餐后 2 小时", short: "晚+2h", phase: "evening", order: 7, mealLinked: false, desc: "睡前过渡低蛋白窗口（L-色氨酸 + 极低量 P-5-P / 肌醇）" },
      { id: "bedtime", label: "睡前 30–60 分钟", short: "睡前", phase: "night", order: 8, mealLinked: false, desc: "调暗灯光后服用（甘氨酸镁 / 甘氨酸 / 微剂量褪黑素）" }
    ],
    profiles: {
      early: {
        id: "early",
        name: "常规早起作息",
        desc: "约 07:00 起床，三餐规律，23:00 左右入睡",
        times: {
          wake_empty: "07:00",
          breakfast_after: "07:45",
          breakfast_plus2h: "10:00",
          lunch_after: "12:30",
          lunch_plus2h: "14:30",
          dinner_after: "18:30",
          dinner_plus2h: "20:45",
          bedtime: "22:30"
        },
        overrides: {}
      },
      late: {
        id: "late",
        name: "晚起 / 弹性作息",
        desc: "约 10:00 起床，早午餐合并或推后，01:00 左右入睡；仍严守 cAMP 提神项在睡前 >=8 小时完成",
        times: {
          wake_empty: "10:00",
          breakfast_after: "10:45",
          breakfast_plus2h: "12:45",
          lunch_after: "14:30",
          lunch_plus2h: "16:30",
          dinner_after: "20:00",
          dinner_plus2h: "22:30",
          bedtime: "00:30"
        },
        overrides: {
          forskolin: "breakfast_after",
          luteolin: "breakfast_after",
          b12: "breakfast_after"
        }
      },
      workout: {
        id: "workout",
        name: "健身 / 力量训练日",
        desc: "把肌酸、牛磺酸、ALCAR 匹配至日间与训练窗口，同时将强抗氧化剂与高强度训练即刻错峰",
        times: {
          wake_empty: "07:00",
          breakfast_after: "07:45",
          breakfast_plus2h: "10:00",
          lunch_after: "12:30",
          lunch_plus2h: "15:00（训练前/后窗口）",
          dinner_after: "19:00（练后正餐）",
          dinner_plus2h: "21:00",
          bedtime: "22:45"
        },
        overrides: {
          creatine: "dinner_after",
          taurine: "lunch_plus2h",
          alcar: "breakfast_plus2h",
          nac: "wake_empty",
          vit_c: "breakfast_after"
        }
      }
    },
    conflicts: [
      {
        id: "iron_calcium_split",
        severity: "medium",
        type: "pair_split",
        pair: ["iron", "calcium"],
        minGapHours: 2,
        title: "铁与钙不同槽（需间隔 >=2 小时）",
        detail: "同餐 165 mg 以上的钙即可剂量依赖地抑制血红素与非血红素铁吸收。",
        fixSuggestion: "铁安排在两餐间配维生素 C，钙安排在晚餐随餐。",
        citations: ["hallberg_1991_ca_fe"]
      },
      {
        id: "zn_cu_gap",
        severity: "high",
        type: "pair_gap",
        pair: ["zn", "cu"],
        minGapHours: 2,
        title: "锌与铜不可同槽（需间隔 >=2 小时）",
        detail: "锌与铜在小肠共用吸收调节并受金属硫蛋白拮抗，同时吞服会显著压低铜吸收。",
        fixSuggestion: "将锌安排在午餐随餐，铜安排在晚餐随餐（或早餐随餐）自然拉开 >=4–6 小时。",
        citations: ["fosmire_1990_zn_cu"]
      },
      {
        id: "taurine_glycine_split",
        severity: "medium",
        type: "pair_split",
        pair: ["taurine", "glycine"],
        minGapHours: 2,
        title: "牛磺酸与甘氨酸建议分时段错开",
        detail: "两者均为抑制性调节相关小分子氨基酸，营养搭配实践参考建议错开日间与晚间槽位，更利于各自吸收与体感区分。",
        fixSuggestion: "牛磺酸安排在午餐后 2 小时或训练窗口，甘氨酸安排在晚饭后 2 小时或睡前。",
        evidenceNote: "营养搭配实践参考",
        citations: []
      },
      {
        id: "camp_cutoff_and_antiox",
        severity: "medium",
        type: "cutoff_and_avoid",
        items: ["forskolin", "luteolin"],
        cutoffHour: 15,
        avoidConcurrent: ["nac", "vit_c", "ala", "ergo"],
        title: "cAMP 组件（毛喉素 / 木犀草素）须下午 15:00 前完成并避开强抗氧化剂同槽",
        detail: "晚间提升细胞内 cAMP 易影响入睡；同期与高剂量强抗氧化剂同服可能干扰 cAMP 信号脉冲体验。",
        fixSuggestion: "将毛喉素与木犀草素放早餐后 2 小时，NAC / 硫辛酸 / 维 C 移至晨起空腹或午/晚其他槽位。",
        citations: ["seamon_1981_forskolin_pnas", "ko_2004_luteolin_pde"]
      },
      {
        id: "vitc_high_iron_meal_avoid",
        severity: "medium",
        type: "conditional_meal_avoid",
        item: "vit_c",
        conditionFlag: "highIronRisk",
        minMealGapHours: 1,
        title: "铁蛋白偏高人群：高剂量维生素 C 避开正餐前后 1 小时",
        detail: "维生素 C 可将膳食三价铁还原为易吸收二价铁并抵消植酸抑制，铁负荷偏高者随正餐服维 C 会额外抬升铁吸收。",
        fixSuggestion: "勾选铁过负荷留意后，自动将维 C 挪至早餐后 2 小时或午餐后 2 小时两餐间窗口。",
        citations: ["hurrell_2010_vitc_iron"]
      },
      {
        id: "drug_mineral_gap4h",
        severity: "high",
        type: "drug_gap",
        drugIds: ["levothyroxine", "fluoroquinolones", "tetracyclines", "bisphosphonates", "iron_calcium_chelation_spacing"],
        mineralIds: ["mag", "zn", "cu", "trace_m", "akg", "calcium", "iron"],
        minGapHours: 4,
        title: "处方药与多价矿物质必须严格间隔 >=4 小时",
        detail: "左甲状腺素（优甲乐）、喹诺酮类、四环素类及双膦酸盐遇镁、锌、铜、钙（Ca-AKG）会螯合沉淀，药效显著下降。",
        fixSuggestion: "处方药晨起空腹单独服用，所有矿物质与 Ca-AKG 统一挪至午餐随餐及之后槽位。",
        citations: ["wiesner_2021_levo_supp", "polk_1989_fq_cations"]
      },
      {
        id: "ala_empty_stomach",
        severity: "info",
        type: "meal_avoid",
        item: "ala",
        title: "硫辛酸（R-ALA）优先空腹，避开正餐与多价矿物质",
        detail: "人体药代研究证实餐食会明显降低 R/S 硫辛酸吸收率与血浆峰值，且其双硫键具温和金属螯合特性。",
        fixSuggestion: "默认安排在晨起空腹（若晨起需服优甲乐，则错开至午餐前空腹或餐后 2 小时）。",
        citations: ["gleiter_1996_rala_pk"]
      },
      {
        id: "tryptophan_protein_gap",
        severity: "info",
        type: "meal_avoid",
        item: "tryptophan",
        title: "L-色氨酸避开高蛋白正餐即刻同服",
        detail: "正餐蛋白质分解产生的支链与芳香族氨基酸（LNAA）会与色氨酸竞争血脑屏障转运体。",
        fixSuggestion: "安排在晚餐后 2 小时或睡前 30–60 分钟低蛋白时段，并配套极低剂量 P-5-P。",
        citations: ["fernstrom_2012_tryptophan"]
      },
      {
        id: "stimulant_night_avoid",
        severity: "info",
        type: "night_avoid",
        items: ["b1", "b12", "alcar", "coq10", "d3", "forskolin", "luteolin"],
        title: "能量代谢与提神相关成分避开睡前槽位",
        detail: "大剂量 B 族、ALCAR、辅酶 Q10、高剂量 D3 及 cAMP 通路组件在部分人群中晚间服用易引起大脑活跃或入睡延迟。",
        fixSuggestion: "统一归置在早餐或午餐窗口，晚间与睡前仅保留甘氨酸镁、甘氨酸、肌醇或色氨酸等舒缓项。",
        citations: ["uwitonze_2018_d3_mag", "seamon_1981_forskolin_pnas"]
      }
    ]
  };

  /**
   * v10 循证等级定义（presets[].evidenceGrade）
   */
  const EVIDENCE_GRADES = {
    A: { grade: "A", label: "A 级 · 证据较充分", desc: "多项高质量随机对照试验或荟萃分析在其研究人群中结论较一致；外推到其他人群仍需谨慎。", tone: "strong" },
    B: { grade: "B", label: "B 级 · 证据中等", desc: "有一定数量的人体随机试验支持，但样本量、持续时间或结论一致性有限，部分组件以机制研究为主。", tone: "moderate" },
    C: { grade: "C", label: "C 级 · 探索性", desc: "主要来自体外、动物或小样本/无对照人体研究，尚缺乏大样本人体随机对照试验，仅供探索参考。", tone: "exploratory" }
  };

  /**
   * 扩展成分中文名兜底（供 171 全谱中非 67 核心档案的成分在问卷/提示中以中文呈现）
   */
  const EXTENDED_NUTRIENT_NAMES = {
    st_johns_wort: "圣约翰草提取物",
    five_htp: "5-HTP（5-羟基色氨酸）",
    ginkgo: "银杏叶提取物",
    glucosamine: "氨基葡萄糖（氨糖）",
    chondroitin: "硫酸软骨素",
    ginseng: "人参/西洋参提取物",
    valerian: "缬草提取物",
    passionflower: "西番莲提取物",
    lithium: "微量膳食锂（乳清酸锂）",
    probiotic: "益生菌",
    inulin_prebiotic: "益生元/菊粉",
    glutamine: "L-谷氨酰胺",
    butyrate: "丁酸盐/三丁酸甘油酯",
    beta_alanine: "β-丙氨酸",
    tart_cherry: "酸樱桃提取物"
  };

  function getNutrientDisplayName(id) {
    return (NUTRIENTS[id] && NUTRIENTS[id].name) || EXTENDED_NUTRIENT_NAMES[id] || id;
  }

  /**
   * v10.1 现代循证方案库：18 套（含 A/B/C 循证等级、争议说明与强循证替代指向）
   * 仅基于本站 171 全谱成分库内真实在售成分（一键灌入求解器）；formPref 精确对齐 catalog_nutrients.json 真实形态
   */
  const PRESETS = [
    {
      id: "adk_mag_core",
      name: "ADK + 镁 基础三角",
      tag: "日照少 / 经典打底",
      category: "base",
      evidenceGrade: "A",
      evidenceLabel: "A · 维 D 与镁纠正不足证据较充分（K2 协同部分为 B 级）",
      desc: "以维生素 D3（2000 IU 合规基础量）、全反式 K2（MK-7）、维生素 A 与有机元素镁构成脂溶性 + 辅因子协同组合，兼顾吸收转化与安全上限。",
      controversyNote: "维生素 D 与镁对摄入不足或血检偏低人群的纠正作用证据较充分；对营养状况正常人群的额外获益有限。D3 与 K2 的协同主要来自机制研究与中小型试验，建议结合 25(OH)D 血检调整剂量。",
      altPresetId: null,
      targets: [
        { id: "d3", target: 2000, formPref: "油溶软胶囊D3" },
        { id: "k2", target: 100, formPref: "MK-7(甲萘醌-7)" },
        { id: "mag", target: 300, formPref: "甘氨酸镁" },
        { id: "vit_a", target: 3000 }
      ],
      doiIds: ["uwitonze_2018_d3_mag", "ballegooijen_2017_d3_k2", "pardo_2021_mag_bioavail", "efsa_2023_vitd_ul", "schurgers_2007_mk7"]
    },
    {
      id: "b_active_split",
      name: "活性 B 族分时精准配",
      tag: "全活性 / 避盐酸吡哆醇",
      category: "base",
      evidenceGrade: "A",
      evidenceLabel: "A · B 族为必需营养素，形态优势为 B 级",
      desc: "优先苯磷硫胺、游离核黄素、活性 P-5-P（严控 <=10 mg）、L-5-MTHF（按 mcg DFE 计量）与甲钴胺，避开高风险非活性形态，支持自动对比拆吃 vs 合吃差价。",
      controversyNote: "B 族维生素的必需性与缺乏纠正证据充分；活性形态相对常规形态的优势主要体现在 MTHFR 变异、吸收受限或长期服用二甲双胍/抑酸药人群，普通人群常规形态同样可用。B6 须全天合计 <=12 mg。",
      altPresetId: null,
      targets: [
        { id: "b1", target: 150, formPref: "苯磷硫胺" },
        { id: "b2", target: 50, formPref: "游离核黄素" },
        { id: "b5", target: 100 },
        { id: "b6", target: 10, formPref: "5'-磷酸吡哆醛(P-5-P)" },
        { id: "b9", target: 400, formPref: "L-5-甲基四氢叶酸(5-MTHF)" },
        { id: "b12", target: 500, formPref: "甲钴胺" }
      ],
      doiIds: ["sambon_2021_b1_benfo", "powers_2003_b2", "vrolijk_2017_b6_paradox", "efsa_2023_b6_ul", "scaglione_2014_b9_mthfr", "dejager_2010_metformin_bmj"]
    },
    {
      id: "daily_value_base",
      name: "极简高性价比基础方案",
      tag: "精简少瓶 / 均衡日常",
      category: "base",
      evidenceGrade: "A",
      evidenceLabel: "A · 针对常见摄入缺口的基础补充",
      desc: "适合饮食不规律的精简高频打底：D3（2000 IU）+K2、有机元素镁、1 份综合微量矿物质（自动覆盖锌铜免重复买）与鱼油 + 维 C。",
      controversyNote: "基础补充的价值取决于个人膳食缺口；VITAL 等大型试验显示一般人群补充鱼油对主要心血管终点获益有限，鱼油在此主要用于弥补深海鱼摄入不足。",
      altPresetId: null,
      targets: [
        { id: "d3", target: 2000, formPref: "油溶软胶囊D3" },
        { id: "k2", target: 90, formPref: "MK-7(甲萘醌-7)" },
        { id: "mag", target: 200, formPref: "甘氨酸镁" },
        { id: "trace_m", target: 1 },
        { id: "epa", target: 600 },
        { id: "dha", target: 400 },
        { id: "vit_c", target: 500 }
      ],
      doiIds: ["uwitonze_2018_d3_mag", "ballegooijen_2017_d3_k2", "fosmire_1990_zn_cu", "manson_2019_vital_o3"]
    },
    {
      id: "evening_calm_stack",
      name: "深度睡眠与晚间神经舒缓",
      tag: "睡前放松 / 甘氨酸折算",
      category: "focus_sleep",
      evidenceGrade: "B",
      evidenceLabel: "B · 甘氨酸、L-茶氨酸各有小型人体随机试验",
      desc: "甘氨酸镁（附带甘氨酸自动抵扣）+ 纯甘氨酸 3 g + L-茶氨酸 200 mg + 肌醇，组成不依赖褪黑素与色氨酸的晚间放松组合。",
      controversyNote: "睡前 3 g 甘氨酸与 L-茶氨酸的人体试验样本量较小；镁对睡眠的作用主要见于镁摄入不足者。长期失眠请先就医排查病因，正在服用镇静安眠药者合用前须咨询医生。",
      altPresetId: null,
      targets: [
        { id: "mag", target: 300, formPref: "甘氨酸镁" },
        { id: "glycine", target: 3000 },
        { id: "theanine", target: 200 },
        { id: "b8", target: 1000 }
      ],
      doiIds: ["yamadera_2007_glycine_sleep", "hidese_2019_theanine", "pardo_2021_mag_bioavail"]
    },
    {
      id: "focus_calm_day",
      name: "日间清晰专注与抗压稳态",
      tag: "上午服用 / 平静专注",
      category: "focus_sleep",
      evidenceGrade: "B",
      evidenceLabel: "B · 各组件均有人体随机试验，组合本身未经整体验证",
      desc: "L-茶氨酸 + 胞磷胆碱 + 高 EPA 鱼油 + 活性 B12/叶酸 + 标准化红景天，作为日间 cAMP 探索组合的强循证替代方案，建议 15:00 前完成。",
      controversyNote: "L-茶氨酸、胞磷胆碱与红景天分别有小到中等规模的随机试验，Omega-3 与 B 族在缺乏人群中作用更明确；组合协同为营养搭配实践参考。双相情感障碍或服用抗抑郁药者使用红景天前须咨询医生。",
      altPresetId: null,
      targets: [
        { id: "theanine", target: 200 },
        { id: "choline", target: 250 },
        { id: "epa", target: 1000 },
        { id: "dha", target: 400 },
        { id: "b12", target: 500, formPref: "甲钴胺" },
        { id: "b9", target: 400, formPref: "L-5-甲基四氢叶酸(5-MTHF)" },
        { id: "rhodiola", target: 300 }
      ],
      doiIds: ["owen_2008_theanine_caffeine", "hidese_2019_theanine", "nakazaki_2021_citicoline", "olsson_2009_rhodiola", "chandrasekhar_2012_ash"]
    },
    {
      id: "strength_recovery",
      name: "力量训练与运动恢复",
      tag: "训练日 / 肌酸 5 g",
      category: "sport_joint",
      evidenceGrade: "A",
      evidenceLabel: "A · 一水肌酸证据较充分，其余组件为 B 级",
      desc: "一水肌酸 5 g（ISSN 立场声明）+ 有机镁 + D3 + Omega-3 + L-瓜氨酸 + 牛磺酸，覆盖训练表现、恢复与基础营养。",
      controversyNote: "肌酸对高强度训练表现的支持证据较充分；瓜氨酸、牛磺酸的人体研究规模较小、结果不一。肌酸会轻度升高血肌酐读数，查肾功能时请告知医生并参考胱抑素 C。",
      altPresetId: null,
      targets: [
        { id: "creatine", target: 5, formPref: "微粉化一水肌酸" },
        { id: "mag", target: 300, formPref: "甘氨酸镁" },
        { id: "d3", target: 2000, formPref: "油溶软胶囊D3" },
        { id: "epa", target: 1000 },
        { id: "dha", target: 500 },
        { id: "citrulline", target: 6000 },
        { id: "taurine", target: 2000 }
      ],
      doiIds: ["kreider_2017_creatine_issn", "antonio_2021_creatine_issn", "perezguisado_2010_citrulline", "uwitonze_2018_d3_mag"]
    },
    {
      id: "eye_omega3_daily",
      name: "日常叶黄素与 Omega-3 搭配",
      tag: "日常搭配 / 营养实践参考",
      category: "base",
      evidenceGrade: "A",
      evidenceLabel: "A · AREDS2 大型 RCT（适用人群为中期黄斑变性）",
      desc: "采用叶黄素 10 mg 与玉米黄质 2 mg 常见搭配比例（参考 AREDS2 试验所用组合剂量，该试验主终点未达统计学显著，亚组与二次分析常被作为参考来源），结合虾青素与 Omega-3 EPA/DHA。",
      controversyNote: "AREDS2 的研究人群为中期年龄相关性黄斑变性患者，10 年随访支持以叶黄素/玉米黄质替代 β-胡萝卜素；对一般人群的眼部获益证据有限，Omega-3 在 AREDS2 中未显示额外获益，虾青素为小样本证据。",
      altPresetId: null,
      targets: [
        { id: "lutein", target: 10 },
        { id: "zeax", target: 2 },
        { id: "astaxanthin", target: 6 },
        { id: "epa", target: 1000 },
        { id: "dha", target: 500 }
      ],
      doiIds: ["areds2_2013_jama", "chew_2022_areds2_10y", "bernstein_2016_mesozeax", "giannaccare_2019_o3_dryeye", "ito_2018_asta_skin"]
    },
    {
      id: "cardio_lipid_care",
      name: "心血管与血脂营养维护",
      tag: "膳食鱼油 / 泛醇 / 陈年蒜",
      category: "cardio_metabolic",
      evidenceGrade: "B",
      evidenceLabel: "B · 组件多有人体研究，但膳食补充剂硬终点证据有限",
      desc: "EPA/DHA 鱼油 + 还原型泛醇 CoQ10 + 有机镁 + K2 + 陈年大蒜提取物，作为心血管相关营养指标的日常维护组合。",
      controversyNote: "REDUCE-IT 使用的是处方高纯乙酯型 EPA，膳食鱼油不能等同于处方药；VITAL 试验中膳食鱼油未降低主要心血管事件，且 >1 g/日 Omega-3 与房颤风险升高相关。膳食营养素不能代替药物，血压血脂管理请遵医嘱，服用他汀者补充 CoQ10 前请咨询医生。",
      altPresetId: null,
      targets: [
        { id: "epa", target: 1000 },
        { id: "dha", target: 500 },
        { id: "coq10", target: 100, formPref: "还原型泛醇(Ubiquinol)" },
        { id: "mag", target: 300, formPref: "甘氨酸镁" },
        { id: "k2", target: 100, formPref: "MK-7(甲萘醌-7)" },
        { id: "garlic", target: 600 }
      ],
      doiIds: ["bhatt_2019_reduceit_epa", "manson_2019_vital_o3", "gencer_2021_o3_af", "ried_2013_aged_garlic", "langsjoen_2014_ubiquinol", "qu_2018_statin_coq10"]
    },
    {
      id: "metabolic_support",
      name: "代谢稳态营养支持",
      tag: "糖脂代谢 / 需医生评估",
      category: "cardio_metabolic",
      evidenceGrade: "B",
      evidenceLabel: "B · 小檗碱与铬有荟萃分析但研究质量参差",
      desc: "小檗碱 + 稳定化 R-硫辛酸 + 有机镁 + 铬，面向关注糖脂代谢指标的成年人，配合饮食与运动管理使用。",
      controversyNote: "小檗碱相关试验以中国小样本研究为主、质量偏低，且会抑制 CYP2D6/2C9/3A4，与多种处方药存在相互作用；铬的效应幅度小。正在使用降糖类药物者叠加可能低血糖，孕哺期禁用小檗碱。膳食营养素不能代替药物。",
      altPresetId: null,
      targets: [
        { id: "berberine", target: 1000 },
        { id: "ala", target: 300, formPref: "稳定化R-硫辛酸钠(Na-R-ALA)" },
        { id: "mag", target: 300, formPref: "甘氨酸镁" },
        { id: "chromium", target: 200 }
      ],
      doiIds: ["lan_2015_berberine_meta", "guo_2012_berberine_cyp", "suksomboon_2014_chromium_meta", "gleiter_1996_rala_pk"]
    },
    {
      id: "glynac_antiox",
      name: "谷胱甘肽 GlyNAC 与线粒体抗氧",
      tag: "线粒体 / 氧化稳态",
      category: "longevity",
      evidenceGrade: "B",
      evidenceLabel: "B · Baylor 团队随机试验与试点研究（样本量小）",
      desc: "参考 Baylor 团队 GlyNAC 研究思路，以纯单方 NAC（避含硒款）配甘氨酸支持细胞内谷胱甘肽合成，协同 CoQ10、PQQ 与稳定化 Na-R-ALA。",
      controversyNote: "GlyNAC 研究对象为老年人且样本量较小，获益在停用后回落；抗氧化补充剂并非越多越好，Cochrane 综述提示部分抗氧化剂长期补充可能增加死亡率（主要为 β-胡萝卜素、维 E 与高剂量维 A）。",
      altPresetId: null,
      targets: [
        { id: "nac", target: 1200 },
        { id: "glycine", target: 3000 },
        { id: "coq10", target: 100, formPref: "还原型泛醇(Ubiquinol)" },
        { id: "pqq", target: 20 },
        { id: "ala", target: 100, formPref: "稳定化R-硫辛酸钠(Na-R-ALA)" }
      ],
      doiIds: ["kumar_2023_glynac_jg", "kumar_2021_glynac_ctm", "harris_2013_pqq", "lopezlluch_2019_coq10", "gleiter_1996_rala_pk", "bjelakovic_2012_antiox_cochrane"]
    },
    {
      id: "joint_cartilage",
      name: "关节软骨与运动耐磨养护",
      tag: "胶原 / 姜黄素 / 乳香",
      category: "sport_joint",
      evidenceGrade: "B",
      evidenceLabel: "B · UC-II、乳香、姜黄素各有随机试验与荟萃分析",
      desc: "胶原蛋白肽 + 高吸收磷脂姜黄素（无黑胡椒碱）+ 标准化乳香 + 维生素 C + MSM，面向关节舒适度与运动耐受的营养组合。",
      controversyNote: "相关试验多在骨关节炎人群中进行，样本量中等且部分由企业资助；对无症状人群的预防性获益缺乏证据。服用抗凝药或术前人群使用姜黄素、乳香前须咨询医生。",
      altPresetId: null,
      targets: [
        { id: "collagen", target: 10 },
        { id: "curcumin", target: 500, formPref: "Meriva磷脂复合物姜黄素" },
        { id: "boswellia", target: 250 },
        { id: "vit_c", target: 200 },
        { id: "msm", target: 1500 }
      ],
      doiIds: ["lugo_2016_uc2", "yu_2020_boswellia_meta", "kim_2006_msm", "cuomo_2011_meriva", "shaw_2017_vitc_collagen"]
    },
    {
      id: "skin_collagen",
      name: "皮肤胶原与内在光防护",
      tag: "胶原肽 / 虾青素 / 透明质酸",
      category: "explore",
      evidenceGrade: "B",
      evidenceLabel: "B · 胶原肽有荟萃分析，其余为小型随机试验",
      desc: "胶原蛋白肽 + 虾青素 + 口服透明质酸 + 维生素 C + 维生素 E，从合成原料、辅因子与抗氧化三方面支持皮肤状态。",
      controversyNote: "胶原蛋白肽的荟萃分析显示皮肤含水量与弹性改善，但存在企业资助偏倚；虾青素与透明质酸为小样本研究。口服营养不能代替防晒与外用护理。",
      altPresetId: null,
      targets: [
        { id: "collagen", target: 5 },
        { id: "astaxanthin", target: 6 },
        { id: "hyaluronic", target: 120 },
        { id: "vit_c", target: 200 },
        { id: "vit_e", target: 30 }
      ],
      doiIds: ["proksch_2014_collagen_skin", "demiranda_2021_collagen_meta", "ito_2018_asta_skin", "kawada_2014_ha_skin", "shaw_2017_vitc_collagen"]
    },
    {
      id: "bone_density",
      name: "骨骼密度与钙镁 D3K2 闭环",
      tag: "柠檬酸钙 / 分次服用",
      category: "base",
      evidenceGrade: "A",
      evidenceLabel: "A · 钙与维 D、MK-7 均有大型或长期随机试验",
      desc: "柠檬酸钙（单次 <=500 mg）+ D3 + MK-7 + 有机镁 + 硼，构建钙吸收、定向沉积与骨基质代谢的营养闭环。",
      controversyNote: "WHI 试验中钙 + 维 D 仅小幅改善髋部骨密度且肾结石风险升高；单独钙补充剂与心肌梗死风险的关联存在争议。建议优先膳食钙，补充剂只补缺口并分次服用；硼的人体证据有限。",
      altPresetId: null,
      targets: [
        { id: "calcium", target: 500, formPref: "ca_citrate" },
        { id: "d3", target: 2000, formPref: "油溶软胶囊D3" },
        { id: "k2", target: 100, formPref: "MK-7(甲萘醌-7)" },
        { id: "mag", target: 300, formPref: "甘氨酸镁" },
        { id: "boron", target: 3 }
      ],
      doiIds: ["sakhaee_1999_ca_citrate", "harvey_1988_ca_dose", "jackson_2006_whi_cad_nejm", "knapen_2013_mk7_bone", "nielsen_2014_boron", "bolland_2010_ca_bmj"]
    },
    {
      id: "methylation_liver",
      name: "甲基化与肝脏代谢营养支持",
      tag: "甲基供体 / 胆碱 / 水飞蓟",
      category: "cardio_metabolic",
      evidenceGrade: "B",
      evidenceLabel: "B · 胆碱、叶酸、B12 为必需营养素，组合属营养实践",
      desc: "TMG + 胆碱 + 活性叶酸 + 甲钴胺 + NAC + 水飞蓟素，覆盖一碳单位甲基循环与肝脏相关营养需求。",
      controversyNote: "胆碱、叶酸与 B12 的必需性证据充分；TMG、NAC 与水飞蓟素对健康人群的额外获益证据有限。高剂量胆碱存在 TMAO 争议，肝病患者请在专科医生指导下使用。",
      altPresetId: null,
      targets: [
        { id: "tmg", target: 1000 },
        { id: "choline", target: 300 },
        { id: "b9", target: 400, formPref: "L-5-甲基四氢叶酸(5-MTHF)" },
        { id: "b12", target: 500, formPref: "甲钴胺" },
        { id: "nac", target: 600 },
        { id: "silymarin", target: 280 }
      ],
      doiIds: ["craig_2004_tmg", "zeisel_2009_choline", "wang_2011_tmao_nature", "scaglione_2014_b9_mthfr", "barzaghi_1990_silybin_pc"]
    },
    {
      id: "longevity_frontier",
      name: "细胞长寿前沿探索",
      tag: "动物研究为主 / 透明标注",
      category: "longevity",
      evidenceGrade: "C",
      evidenceLabel: "C · 以动物与机制研究为主，人体硬终点证据缺乏",
      desc: "Ca-AKG + 麦角硫因 + 牛磺酸 + 甘氨酸 + 槲皮素 + 白藜芦醇，面向愿意尝试前沿思路的成年人；每个组件的人体证据边界均在争议说明中写明。",
      controversyNote: "Ca-AKG 延寿与牛磺酸延长健康寿命的结论来自小鼠等动物研究（Science 2023 / Cell Metab 2020），人体仅有相关性或小样本数据；白藜芦醇人体生物利用度很低；槲皮素可能影响药物代谢。如更看重确定性，建议改选「谷胱甘肽 GlyNAC 与线粒体抗氧」。",
      altPresetId: "glynac_antiox",
      targets: [
        { id: "akg", target: 1000, formPref: "α-酮戊二酸钙(Ca-AKG)" },
        { id: "ergo", target: 5 },
        { id: "taurine", target: 2000 },
        { id: "glycine", target: 3000 },
        { id: "quercetin", target: 500 },
        { id: "resveratrol", target: 250 }
      ],
      doiIds: ["shahmirzadi_2020_caakg", "singh_2023_taurine_science", "halliwell_2018_ergo", "walle_2004_resveratrol", "andres_2018_quercetin_safety", "bjelakovic_2012_antiox_cochrane"]
    },
    {
      id: "daytime_camp_energy",
      name: "日间 cAMP 机制探索组合",
      tag: "C 级 · 争议 / 探索",
      category: "explore",
      evidenceGrade: "C",
      evidenceLabel: "C · 争议 / 探索：基于体外机制研究，尚缺大规模人体 RCT",
      desc: "基于毛喉素激活 AC 与木犀草素抑制 PDE 的体外机制研究与营养实践参考（尚缺大规模人体 RCT），联合乙酰左旋肉碱、一水肌酸与牛磺酸，建议下午 15:00 前完成。",
      controversyNote: "毛喉素与木犀草素的 cAMP 通路作用来自体外与动物研究，缺乏大样本人体随机对照试验；毛喉素可能影响血压与胃酸分泌。为保留老用户习惯而保留本方案，建议优先对比强循证替代「日间清晰专注与抗压稳态」。",
      altPresetId: "focus_calm_day",
      targets: [
        { id: "forskolin", target: 25 },
        { id: "luteolin", target: 100 },
        { id: "alcar", target: 500 },
        { id: "creatine", target: 3, formPref: "微粉化一水肌酸" },
        { id: "taurine", target: 1000 }
      ],
      doiIds: ["seamon_1981_forskolin_pnas", "ko_2004_luteolin_pde", "kreider_2017_creatine_issn", "montgomery_2003_alcar"]
    },
    {
      id: "gut_microbiome",
      name: "肠道微生态与屏障日常支持",
      tag: "益生菌 / 益生元 / 谷氨酰胺",
      category: "base",
      evidenceGrade: "B",
      evidenceLabel: "B · ISAPP 专家共识与谷氨酰胺荟萃分析（菌株与人群存在差异）",
      desc: "益生菌（按十亿活菌 B CFU 计量）+ 益生元菊粉/低聚糖 + L-谷氨酰胺 + 有机元素锌 + 三丁酸甘油酯（选配），从活菌定植、发酵底物与黏膜营养多维支持肠道微生态。",
      controversyNote: "益生菌效应高度依赖具体菌株（ISAPP 共识），通用配方难以保证对每个人效果一致；口服谷氨酰胺对肠道通透性的荟萃分析异质性较大；三丁酸甘油酯人体随机试验证据有限。肠易激（IBS）或小肠细菌过度生长人群摄入菊粉易腹胀，宜从低剂量试起；重度免疫缺陷人群使用活菌制剂前须咨询医生。",
      altPresetId: null,
      targets: [
        { id: "probiotic", target: 20, formPref: "prob_lgg" },
        { id: "inulin_prebiotic", target: 5000, formPref: "preb_inulin_fos" },
        { id: "glutamine", target: 5000, formPref: "gln_powder" },
        { id: "zn", target: 15, formPref: "甘氨酸螯合锌(TRAACS)" },
        { id: "butyrate", target: 600, formPref: "but_tributyrin" }
      ],
      doiIds: ["hill_2014_probiotic_isapp", "gibson_2017_prebiotic_isapp", "abbasi_2024_glutamine_gut", "wegmuller_2014_zinc_forms"]
    },
    {
      id: "endurance_recovery",
      name: "耐力运动与训练恢复进阶",
      tag: "肌酸 / β-丙氨酸 / 酸樱桃",
      category: "sport_joint",
      evidenceGrade: "B",
      evidenceLabel: "B · 肌酸与 β-丙氨酸荟萃分析为 A 级，瓜氨酸与酸樱桃为 B 级",
      desc: "一水肌酸 5 g + β-丙氨酸 3.2 g（肌肽缓冲耐力）+ L-瓜氨酸 + 酸樱桃提取物 + 有机元素镁，针对中高强度耐力与间歇训练的表现及赛后恢复。",
      controversyNote: "一水肌酸与 β-丙氨酸在各自运动时长窗口（爆发力 vs 30 秒–10 分钟高强度耐力）的随机试验与荟萃分析证据较充分；酸樱桃与瓜氨酸证据量中等。β-丙氨酸单次剂量大易引起短暂无害皮肤刺麻感，建议分次或选缓释；高强度训练期持续大剂量抗氧化剂对训练适应的长期影响仍有学术讨论。",
      altPresetId: null,
      targets: [
        { id: "creatine", target: 5, formPref: "微粉化一水肌酸" },
        { id: "beta_alanine", target: 3200, formPref: "ba_std" },
        { id: "citrulline", target: 6000, formPref: "cit_malate" },
        { id: "tart_cherry", target: 500, formPref: "tc_montmorency" },
        { id: "mag", target: 300, formPref: "甘氨酸镁" }
      ],
      doiIds: ["kreider_2017_creatine_issn", "saunders_2017_beta_alanine", "hill_2021_tart_cherry", "perezguisado_2010_citrulline"]
    }
  ];
  for (const p of PRESETS) {
    p.citations = p.doiIds.slice();
    p.evidenceGradeInfo = EVIDENCE_GRADES[p.evidenceGrade];
  }

  /**
   * v10.2 六大个人风险 / 禁忌离线档案（RISK_PROFILES / riskProfiles）
   * 仅本地离线运行，供求解器硬拦截、在吃补剂体检红警及前端一键勾选消费
   */
  const RISK_PROFILE_LEGAL_NOTE = "膳食营养素不能代替药物，特殊体质或用药前请咨询执业医师";
  const RISK_PROFILES = {
    smoker: {
      id: "smoker",
      label: "吸烟 / 近期戒烟人群",
      shortLabel: "吸烟 / 近期戒烟",
      icon: "🚬",
      severity: "high",
      summary: "ATBC 与 CARET 两项 NEJM 大型随机试验证实，吸烟及石棉暴露人群补充高剂量 β-胡萝卜素（及高剂量维 A 复配）与肺癌发生率显著升高相关；同时 SELECT 试验提示长期 400 IU 合成维 E 存在风险信号，应硬性规避 β-胡萝卜素与高剂量维 A 补剂。",
      blockedNutrients: ["vit_a"],
      blockedFlags: ["beta_carotene_present", "beta_carotene_only"],
      cautionNutrients: ["vit_e"],
      doiIds: ["atbc_1994_nejm", "omenn_1996_caret_nejm", "klein_2011_select_jama"],
      legalNote: RISK_PROFILE_LEGAL_NOTE
    },
    liver_caution: {
      id: "liver_caution",
      label: "肝功能偏弱 / 脂肪肝 / 转氨酶留意",
      shortLabel: "肝功能留意",
      icon: "🫀",
      severity: "high",
      summary: "JAMA 1994 试验证实缓释烟酸肝转氨酶升高与肝毒性显著高于速释烟酸，无潮红肌醇六烟酸酯高剂量亦见肝损伤报告；EFSA 2018 指出补剂每日 >=800 mg EGCG 伴随转氨酶升高风险；高剂量预成维 A、黑升麻及个别南非醉茄病例均提示须严控肝脏负荷。",
      blockedNutrients: ["black_cohosh"],
      blockedFlags: ["niacin_hepatotox_watch", "liver_watch_herb", "preformed_vit_a"],
      cautionNutrients: ["b3", "egcg", "vit_a", "ashwagandha"],
      doiIds: ["mckenney_1994_niacin_jama", "mackay_2012_niacin_forms", "keenan_2013_ihn", "efsa_2018_egcg_liver", "bjornsson_2020_ash_liver", "penniston_2006_vita_ajcn"],
      legalNote: RISK_PROFILE_LEGAL_NOTE
    },
    kidney_stone: {
      id: "kidney_stone",
      label: "肾功能留意 / 肾结石史",
      shortLabel: "肾功 / 结石留意",
      icon: "🫘",
      severity: "high",
      summary: "前瞻性队列（JAMA Intern Med 2013）观察到高剂量维 C 补充剂（约 >=1000 mg/日）增加草酸钙结石风险；WHI 试验提示非随餐单补高剂量钙伴肾结石风险上升；肾功能偏弱者还须严控外源钾、高剂量镁及肌酸，避免电解质蓄积。",
      blockedNutrients: ["k"],
      blockedFlags: [],
      cautionNutrients: ["vit_c", "calcium", "mag", "creatine"],
      doiIds: ["thomas_2013_vitc_stones", "jackson_2006_whi_cad_nejm", "palmer_2004_acei_k_nejm"],
      legalNote: RISK_PROFILE_LEGAL_NOTE
    },
    thyroid_caution: {
      id: "thyroid_caution",
      label: "甲状腺留意 · 甲亢 / 甲减 / 桥本",
      shortLabel: "甲状腺留意",
      icon: "🦋",
      severity: "high",
      summary: "过量碘与含量波动大的海带提取物易诱发甲亢或甲减波动，南非醉茄在随机试验中升高 T3/T4、压低 TSH；服用左甲状腺素者须与钙/铁/镁/锌等矿物质间隔至少 4 小时，抽甲功血前 72 小时停用高剂量生物素。",
      blockedNutrients: ["iodine", "ashwagandha"],
      blockedFlags: [],
      cautionNutrients: ["b7", "lithium", "iron", "calcium", "mag"],
      doiIds: ["leung_2014_iodine_excess", "sharma_2018_ash_thyroid", "wiesner_2021_levo_supp", "li_2017_biotin_jama", "mcknight_2012_lithium_lancet"],
      legalNote: RISK_PROFILE_LEGAL_NOTE
    },
    avoid_iron: {
      id: "avoid_iron",
      label: "非缺铁人群 · 成年男性 / 绝经后女性",
      shortLabel: "非缺铁避铁",
      icon: "🩸",
      severity: "medium",
      summary: "人体缺乏主动排铁机制，成年男性、绝经后女性及未查血清铁蛋白确认缺铁者盲目服用含铁多维或单方铁剂易造成铁储备过载与氧化应激负担，且硫酸亚铁胃肠反应明显。",
      blockedNutrients: ["iron"],
      blockedFlags: ["has_iron"],
      cautionNutrients: ["vit_c"],
      doiIds: ["moretti_2015_fe_hepcidin", "tolkien_2015_fe_sulfate_gi", "hurrell_2010_vitc_iron"],
      legalNote: RISK_PROFILE_LEGAL_NOTE
    },
    regular_alcohol: {
      id: "regular_alcohol",
      label: "经常饮酒人群",
      shortLabel: "经常饮酒",
      icon: "🍺",
      severity: "high",
      summary: "乙醇与维生素 A 共用肝脏代谢通路，Am J Clin Nutr 综述指出经常饮酒会明显降低预成视黄醇的肝毒性阈值并与 β-胡萝卜素协同增加风险；同时叠加缓释/无潮红烟酸及高剂量 EGCG 会显著加重肝细胞负荷。",
      blockedNutrients: [],
      blockedFlags: ["niacin_hepatotox_watch", "preformed_vit_a", "liver_watch_herb"],
      cautionNutrients: ["vit_a", "b3", "egcg", "tudca"],
      doiIds: ["leo_1999_alcohol_vita", "mckenney_1994_niacin_jama", "efsa_2018_egcg_liver"],
      legalNote: RISK_PROFILE_LEGAL_NOTE
    }
  };

  /**
   * v10.2 循证开盖保鲜与冰箱保存指南（STORAGE_GUIDE / storageGuide）
   * 三大分类：开盖建议冷藏 / 切勿放冰箱（常温阴凉干燥避光防结露）/ 常温避光阴凉油脂软胶囊
   */
  const STORAGE_GUIDE = {
    version: "1.0",
    legalNote: "以下开盖保鲜窗口为基于成分稳定性与氧化/活菌衰减研究的科普参考，具体请同时核对原瓶标签保存说明。",
    categories: {
      refrigerate: {
        code: "refrigerate",
        badge: "🧊 开盖建议冷藏 2–8℃",
        shortBadge: "🧊 建议冷藏",
        title: "开盖建议冷藏（2–8℃）",
        fridgeRecommended: true,
        doNotRefrigerate: false,
        ambientDays: 60,
        fridgeDays: 120,
        probioticFridgeDays: 90,
        appliesTo: [
          "液体鱼油 / 液体油剂（开瓶即接触空气）",
          "鱼油 / 磷虾油 / 亚麻籽油 / 月见草油软胶囊（多不饱和脂肪酸易氧化）",
          "非芽孢活菌益生菌（乳杆菌 LGG / 双歧杆菌 / 复合活菌）",
          "液态脂质体补剂（如液态脂质体维 C / 谷胱甘肽）"
        ],
        nutrientIds: ["epa", "dha", "flax_ala", "gla", "black_seed", "sea_buckthorn", "probiotic"],
        reason: "多不饱和脂肪酸（EPA/DHA 等）对温度与氧气高度敏感（Sci Rep 2015 实测市售鱼油氧化普遍），非芽孢活菌益生菌在低温下活菌数流失明显更慢（Front Nutr 2026）。冷藏可显著减缓过氧化值上升与活菌衰减；软胶囊放冰箱务必旋紧瓶盖、快取快放防冷凝水。",
        doiIds: ["albert_2015_fishoil_ox", "brousilova_2026_probiotic_temp"]
      },
      cool_dry_no_fridge: {
        code: "cool_dry_no_fridge",
        badge: "🚫 切勿放冰箱！常温阴凉干燥避光",
        shortBadge: "🚫 切勿进冰箱",
        title: "切勿放冰箱！常温阴凉干燥避光（15–25℃）",
        fridgeRecommended: false,
        doNotRefrigerate: true,
        ambientDays: 240,
        hygroscopicAmbientDays: 120,
        fridgeDays: 120,
        appliesTo: [
          "NAC（极易吸潮结块并散发明显硫味）",
          "纯粉剂（肌酸 / 甘氨酸 / 谷氨酰胺 / 肌醇 / 胶原蛋白肽 / 菊粉）",
          "B 族维生素、维生素 C、TMG、ALCAR、Alpha-GPC 等吸湿成分",
          "各类矿物质片/胶囊（镁 / 钙 / 锌 / 铁 / 钾）、R-ALA 及常规硬胶囊/片剂"
        ],
        nutrientIds: [
          "nac", "creatine", "glycine", "glutamine", "b8", "collagen", "inulin_prebiotic",
          "b1", "b2", "b3", "b5", "b6", "b7", "b9", "b12", "vit_c", "tmg", "alcar", "choline",
          "mag", "calcium", "zn", "cu", "se", "iron", "k", "trace_m", "ala", "taurine", "theanine", "citrulline", "beta_alanine"
        ],
        reason: "家用冰箱频繁开关门且取瓶进出存在温差，冷瓶内壁极易产生冷凝水结露；水溶性维生素、氨基酸粉剂与 NAC 一旦吸潮反而加速潮解、氧化变黄、结块与失活。保留瓶内干燥剂、拧紧瓶盖、置常温 15–25℃ 阴凉干燥柜内即可（吸潮敏感如 NAC/纯粉约 120–150 天，常规硬胶囊/片剂约 240–270 天）。",
        doiIds: ["powers_2003_b2"]
      },
      cool_dark_oil: {
        code: "cool_dark_oil",
        badge: "🌤️ 常温避光阴凉 <25℃",
        shortBadge: "🌤️ 避光阴凉",
        title: "常温避光阴凉保存（<25℃）",
        fridgeRecommended: false,
        doNotRefrigerate: false,
        ambientDays: 180,
        fridgeDays: 180,
        appliesTo: [
          "脂溶性维生素软胶囊（D3 / K2 / 维 A / 维 E）",
          "油基 CoQ10（泛醇/泛醌）、叶黄素 / 玉米黄质、虾青素、番茄红素等类胡萝卜素软胶囊"
        ],
        nutrientIds: ["d3", "k2", "vit_a", "vit_e", "coq10", "lutein", "zeax", "astaxanthin", "lycopene", "ps"],
        reason: "这类油基软胶囊载体油较稳定但对强光与高温敏感，常温 <25℃ 避光密闭可防软胶囊粘连与活性降解（约 180 天）；仅在夏季无空调室内长期 >30℃ 时可短期密封冷藏，注意取用时减少结露。",
        doiIds: ["albert_2015_fishoil_ox"]
      }
    }
  };

  /**
   * v10.2 30 秒智能匹配问卷：5 步（含可选个人避雷档案）→ buildQuizTargets(answers) 纯函数生成求解器目标
   */
  const QUIZ_ENGINE = {
    version: "1.1",
    steps: [
      {
        id: "goals",
        type: "multi",
        maxSelect: 3,
        title: "你最想优先照顾哪些方面？",
        hint: "最多选 3 项，按重要性先后点选",
        options: [
          { value: "base", label: "日常基础营养", presetId: "daily_value_base" },
          { value: "sleep", label: "晚间放松与睡眠", presetId: "evening_calm_stack" },
          { value: "focus", label: "日间专注与抗压", presetId: "focus_calm_day" },
          { value: "sport", label: "力量训练与恢复", presetId: "strength_recovery" },
          { value: "eye", label: "用眼与叶黄素", presetId: "eye_omega3_daily" },
          { value: "cardio", label: "心血管营养维护", presetId: "cardio_lipid_care" },
          { value: "metabolic", label: "糖脂代谢营养", presetId: "metabolic_support" },
          { value: "joint", label: "关节与运动耐磨", presetId: "joint_cartilage" },
          { value: "skin", label: "皮肤与胶原", presetId: "skin_collagen" },
          { value: "bone", label: "骨骼与钙镁", presetId: "bone_density" },
          { value: "liver", label: "甲基化与肝脏代谢", presetId: "methylation_liver" },
          { value: "gut", label: "肠道微生态与屏障", presetId: "gut_microbiome" },
          { value: "endurance", label: "耐力运动与恢复", presetId: "endurance_recovery" },
          { value: "longevity", label: "细胞长寿前沿（探索）", presetId: "longevity_frontier" }
        ]
      },
      {
        id: "lifestyle",
        type: "multi",
        title: "你的日晒与饮食习惯",
        hint: "可多选，没有就跳过",
        options: [
          { value: "low_sun", label: "很少晒太阳 / 长期室内" },
          { value: "low_fish", label: "很少吃深海鱼" },
          { value: "vegetarian", label: "素食或很少吃肉蛋奶" },
          { value: "low_dairy", label: "很少喝奶、吃豆制品" },
          { value: "smoker", label: "吸烟或近 5 年内吸烟" }
        ]
      },
      {
        id: "rhythm",
        type: "single",
        title: "你的作息与压力状态",
        options: [
          { value: "steady", label: "作息规律，压力不大", profile: "early" },
          { value: "stressed", label: "作息规律，但压力偏大", profile: "early" },
          { value: "late", label: "常晚睡熬夜，压力偏大", profile: "late" },
          { value: "training", label: "经常力量训练 / 健身", profile: "workout" }
        ]
      },
      {
        id: "budget",
        type: "single",
        title: "预算与吞咽偏好",
        options: [
          { value: "economy", label: "省钱优先", objective: "monthly", maxItems: 6 },
          { value: "fewpills", label: "少吞几粒、少买几瓶", objective: "bottles", maxItems: 4 },
          { value: "premium", label: "形态优先，不介意多几粒", objective: "premium", maxItems: 12 }
        ]
      },
      {
        id: "riskProfiles",
        type: "multi",
        optional: true,
        title: "个人避雷档案（可不选）",
        hint: "勾选后自动避开对应禁忌成分与高风险形态，仅在本地离线计算",
        options: [
          { value: "smoker", label: "🚬 吸烟 / 近期戒烟（避 β-胡萝卜素与高剂量维 A）" },
          { value: "liver_caution", label: "🫀 肝功能偏弱 / 脂肪肝 / 转氨酶留意" },
          { value: "kidney_stone", label: "🫘 肾功能留意 / 肾结石史" },
          { value: "thyroid_caution", label: "🦋 甲状腺留意（甲亢 / 甲减 / 桥本）" },
          { value: "avoid_iron", label: "🩸 非缺铁人群（成年男性 / 绝经后女性避铁）" },
          { value: "regular_alcohol", label: "🍺 经常饮酒" }
        ]
      }
    ],
    lifestyleTargets: {
      low_sun: [{ id: "d3", target: 2000, formPref: "油溶软胶囊D3" }, { id: "k2", target: 100, formPref: "MK-7(甲萘醌-7)" }, { id: "mag", target: 300, formPref: "甘氨酸镁" }],
      low_fish: [{ id: "epa", target: 600 }, { id: "dha", target: 400 }],
      vegetarian: [{ id: "b12", target: 500, formPref: "甲钴胺" }, { id: "zn", target: 15 }],
      low_dairy: [{ id: "calcium", target: 500, formPref: "ca_citrate" }, { id: "d3", target: 2000, formPref: "油溶软胶囊D3" }],
      smoker: []
    },
    rhythmTargets: {
      steady: [],
      stressed: [{ id: "theanine", target: 200 }, { id: "mag", target: 300, formPref: "甘氨酸镁" }],
      late: [{ id: "theanine", target: 200 }, { id: "glycine", target: 3000 }],
      training: [{ id: "creatine", target: 5, formPref: "微粉化一水肌酸" }]
    },
    hardCaps: { d3: 2000, b6: 10, vit_a: 5000, zn: 25, iron: 18, iodine: 150, calcium: 500 }
  };

  function buildQuizTargets(answers) {
    const a = answers || {};
    const goals = (Array.isArray(a.goals) ? a.goals : []).slice(0, 3);
    const lifestyle = Array.isArray(a.lifestyle) ? a.lifestyle : [];
    const rhythmOpt = QUIZ_ENGINE.steps[2].options.find((o) => o.value === a.rhythm) || QUIZ_ENGINE.steps[2].options[0];
    const budgetOpt = QUIZ_ENGINE.steps[3].options.find((o) => o.value === a.budget) || QUIZ_ENGINE.steps[3].options[0];
    const goalOpts = QUIZ_ENGINE.steps[0].options;
    const merged = new Map();
    const notes = [];
    const presetIds = [];
    const add = (t, source) => {
      if (!t || !t.id) return;
      const cap = QUIZ_ENGINE.hardCaps[t.id];
      const target = cap ? Math.min(Number(t.target), cap) : Number(t.target);
      const prev = merged.get(t.id);
      if (!prev) {
        merged.set(t.id, { id: t.id, target, formPref: t.formPref || undefined, sources: [source] });
      } else {
        prev.target = Math.max(prev.target, target);
        if (!prev.formPref && t.formPref) prev.formPref = t.formPref;
        if (!prev.sources.includes(source)) prev.sources.push(source);
      }
    };
    for (const lf of lifestyle) {
      for (const t of QUIZ_ENGINE.lifestyleTargets[lf] || []) add(t, "lifestyle:" + lf);
    }
    for (const t of QUIZ_ENGINE.rhythmTargets[rhythmOpt.value] || []) add(t, "rhythm:" + rhythmOpt.value);
    for (const g of goals) {
      const opt = goalOpts.find((o) => o.value === g);
      const preset = opt && PRESETS.find((p) => p.id === opt.presetId);
      if (!preset) continue;
      presetIds.push(preset.id);
      for (const t of preset.targets) add(t, "preset:" + preset.id);
      if (preset.evidenceGrade === "C") {
        notes.push(`「${preset.name}」为 C 级探索方案：${preset.controversyNote}`);
      }
    }
    if (merged.size === 0) {
      const base = PRESETS.find((p) => p.id === "daily_value_base");
      presetIds.push(base.id);
      for (const t of base.targets) add(t, "preset:" + base.id);
    }
    const smoker = lifestyle.includes("smoker") || (Array.isArray(a.riskProfiles) && a.riskProfiles.includes("smoker")) || (Array.isArray(a.userProfiles) && a.userProfiles.includes("smoker"));
    const profileSet = new Set();
    for (const rawP of (Array.isArray(a.riskProfiles) ? a.riskProfiles : []).concat(Array.isArray(a.userProfiles) ? a.userProfiles : [])) {
      if (RISK_PROFILES[rawP]) profileSet.add(rawP);
    }
    if (smoker) profileSet.add("smoker");
    const userProfiles = Array.from(profileSet);
    if (smoker && merged.has("vit_a")) {
      merged.delete("vit_a");
      notes.push("吸烟或近期戒烟：已自动移出维生素 A / β-胡萝卜素目标（ATBC / CARET 试验提示吸烟者长期补充肺癌风险升高）。");
    }
    if (profileSet.has("thyroid_caution")) {
      merged.delete("iodine");
      merged.delete("ashwagandha");
      notes.push("甲状腺留意：已避开碘与南非醉茄，且左甲状腺素须与矿物质间隔 >=4 小时、抽血前 72 小时停用高剂量生物素。");
    }
    if (profileSet.has("avoid_iron")) {
      merged.delete("iron");
    }
    if (profileSet.has("kidney_stone") && merged.has("vit_c") && merged.get("vit_c").target >= 1000) {
      merged.get("vit_c").target = 500;
      notes.push("肾结石/肾功留意：维生素 C 目标已回落至 <=500 mg/日以控制草酸风险。");
    }
    if (lifestyle.includes("vegetarian")) {
      notes.push("素食人群如需补铁，请先检查血常规与铁蛋白再决定，未将铁自动加入方案。");
    }
    let targets = Array.from(merged.values());
    const dropped = [];
    if (targets.length > budgetOpt.maxItems) {
      dropped.push(...targets.slice(budgetOpt.maxItems).map((t) => t.id));
      targets = targets.slice(0, budgetOpt.maxItems);
      notes.push(`按「${budgetOpt.label}」偏好保留前 ${budgetOpt.maxItems} 项优先成分，其余可在工作台手动加回：${dropped.map((id) => getNutrientDisplayName(id)).join("、")}。`);
    }
    const forms = {};
    if (budgetOpt.value === "premium") {
      for (const t of targets) {
        if (!t.formPref && FORM_LADDERS[t.id]) {
          const top = FORM_LADDERS[t.id].find((f) => f.tier === "preferred");
          if (top) t.formPref = top.formId;
        }
      }
    }
    for (const t of targets) {
      if (t.formPref) forms[t.id] = t.formPref;
    }
    return {
      targets: targets.map((t) => (t.formPref ? { id: t.id, target: t.target, formPref: t.formPref } : { id: t.id, target: t.target })),
      forms,
      presetIds,
      objective: budgetOpt.objective,
      maxItems: budgetOpt.maxItems,
      profile: rhythmOpt.profile,
      userProfiles,
      flags: { smoker },
      dropped,
      notes,
      evidence: presetIds.map((pid) => {
        const p = PRESETS.find((x) => x.id === pid);
        return { presetId: pid, name: p.name, grade: p.evidenceGrade, label: p.evidenceLabel, altPresetId: p.altPresetId };
      })
    };
  }

  // -------------------- 纯前端无状态工具函数 --------------------

  function getCitation(cid) {
    return CITATIONS[cid] || null;
  }

  /**
   * 实时基于当前目标/实际日摄入量及标记位，评估触发的定量协同与安全提醒
   * @param {Object<string, number>} intakeMap 例如 { d3: 2000, k2: 0, mag: 150, zn: 30, cu: 0 }
   * @param {Object} [context] 例如 { flags: { pip: true, se_in_nac: false }, forms: { b6: "盐酸吡哆醇" }, glyFromMag: 1800 }
   * @returns {Array<Object>}
   */
  function evaluateSynergies(intakeMap, context) {
    const intake = intakeMap || {};
    const ctx = context || {};
    const flags = ctx.flags || {};
    const forms = ctx.forms || {};
    const alerts = [];

    for (const rule of SYNERGY_RULES) {
      const c = rule.check || {};
      if (c.type === "ratio_min") {
        const tv = Number(intake[c.triggerId] || 0);
        if (tv >= c.minTrigger) {
          const pv = Number(intake[c.partnerId] || 0);
          const rec = Math.round(tv * c.ratioPerTrigger * 10) / 10;
          if (pv < rec * (c.tolerance || 0.8)) {
            alerts.push({
              ruleId: rule.id,
              severity: rule.severity,
              title: rule.name,
              message: `当前 ${NUTRIENTS[c.triggerId].name} 为 ${tv} ${NUTRIENTS[c.triggerId].unit}，建议配套约 ${rec} ${c.unit} ${NUTRIENTS[c.partnerId].name}（当前 ${pv} ${c.unit}${c.optionalNote ? `；${c.optionalNote}` : ""}）${c.minGapHours ? `，且两者间隔至少 ${c.minGapHours} 小时` : ""}。`,
              recommendedAdd: { id: c.partnerId, amount: Math.max(0, Math.round((rec - pv) * 10) / 10), unit: c.unit },
              citations: rule.citations
            });
          }
        }
      } else if (c.type === "tiered_min") {
        const tv = Number(intake[c.triggerId] || 0);
        const tier = (c.tiers || []).find((t) => tv >= t.min && tv <= t.max);
        if (tier) {
          const pv = Number(intake[c.partnerId] || 0);
          if (pv < tier.recMin) {
            alerts.push({
              ruleId: rule.id,
              severity: rule.severity,
              title: rule.name,
              message: `当前 ${NUTRIENTS[c.triggerId].name} 为 ${tv} ${NUTRIENTS[c.triggerId].unit}，建议同步配置 ${tier.recMin}–${tier.recMax} ${c.unit} 有机${NUTRIENTS[c.partnerId].name}（当前 ${pv} ${c.unit}）。`,
              recommendedAdd: { id: c.partnerId, amount: tier.recMin - pv, unit: c.unit },
              citations: rule.citations
            });
          }
        }
      } else if (c.type === "range_partner") {
        const tv = Number(intake[c.triggerId] || 0);
        if (tv >= c.minTrigger) {
          const pv = Number(intake[c.partnerId] || 0) + (c.partnerId === "glycine" ? Number(ctx.glyFromMag || 0) : 0);
          const extraAvoid = c.avoidFlag && flags[c.avoidFlag];
          if (pv < c.recMin || extraAvoid) {
            const parts = [];
            if (pv < c.recMin) {
              parts.push(`建议搭配 ${c.recMin}–${c.recMax} ${c.unit} ${NUTRIENTS[c.partnerId].name}${c.preferredForm ? `（优选 ${c.preferredForm}）` : ""}（当前有效合计约 ${Math.round(pv)} ${c.unit}）`);
            }
            if (extraAvoid) {
              parts.push("当前已选 NAC 含额外添加硒，大剂量服用易使总硒超标，建议换纯单方 NAC");
            }
            alerts.push({
              ruleId: rule.id,
              severity: extraAvoid ? "high" : rule.severity,
              title: rule.name,
              message: parts.join("；") + "。",
              recommendedAdd: pv < c.recMin ? { id: c.partnerId, amount: Math.round(c.recMin - pv), unit: c.unit } : null,
              citations: rule.citations
            });
          }
        }
      } else if (c.type === "flag_alert") {
        if (flags[c.flag]) {
          alerts.push({
            ruleId: rule.id,
            severity: rule.severity,
            title: rule.name,
            message: rule.summary,
            recommendedAdd: null,
            citations: rule.citations
          });
        }
      } else if (c.type === "upper_limit") {
        const tv = Number(intake[c.triggerId] || 0);
        const formStr = String(forms[c.triggerId] || "");
        const hitCautionForm = c.cautionForm && formStr.includes(c.cautionForm);
        const cautionLim = Number(c.cautionFormMaxSafe || c.maxSafe);
        if (tv > c.maxSafe || (hitCautionForm && tv > cautionLim)) {
          const overAll = tv > c.maxSafe;
          alerts.push({
            ruleId: rule.id,
            severity: "high",
            title: rule.name,
            message: `当前 ${NUTRIENTS[c.triggerId].name} 合计 ${tv} ${c.unit}${overAll ? `（已超中国 DRIs 参考上限 ${c.maxSafe} ${c.unit}/日）` : ""}${hitCautionForm ? `${overAll ? "，且" : "（"}检测到非活性形态「${c.cautionForm}」高于 ${cautionLim} ${c.unit}/日，建议优先更换为活性 ${c.preferredForm}${overAll ? "" : "）"}` : ""}。`,
            recommendedAdd: null,
            citations: rule.citations
          });
        }
      } else if (c.type === "conversion_note") {
        const tv = Number(intake[c.triggerId] || 0);
        if (tv >= c.minTrigger) {
          alerts.push({
            ruleId: rule.id,
            severity: rule.severity,
            title: rule.name,
            message: rule.summary,
            recommendedAdd: null,
            citations: rule.citations
          });
        }
      } else if (c.type === "timing_window") {
        const active = (c.anyOfIds || []).filter((id) => Number(intake[id] || 0) > 0);
        if (active.length > 0) {
          const antioxActive = (c.avoidConcurrentIds || []).filter((id) => Number(intake[id] || 0) > 0);
          alerts.push({
            ruleId: rule.id,
            severity: rule.severity,
            title: rule.name,
            message: `已选 ${active.map((id) => NUTRIENTS[id].name).join(" + ")}，请安排在下午 ${c.cutoffHour}:00 前服用${antioxActive.length ? `，并与 ${antioxActive.map((id) => NUTRIENTS[id].name).join("/")} 错开槽位` : ""}。`,
            recommendedAdd: null,
            citations: rule.citations
          });
        }
      } else if (c.type === "ligand_credit") {
        const tv = Number(intake[c.triggerId] || 0);
        const formStr = String(forms[c.triggerId] || "");
        const formOk = !c.formIncludes || (formStr.includes(c.formIncludes) && !(c.formExcludes && formStr.includes(c.formExcludes)));
        if (tv > 0 && formOk) {
          const factor = c.altFormIncludes && formStr.includes(c.altFormIncludes) ? c.altFactor : c.factor;
          const credit = Math.round(tv * factor);
          const pv = Number(intake[c.partnerId] || 0);
          const pName = NUTRIENTS[c.partnerId].name;
          let message = `当前 ${NUTRIENTS[c.triggerId].name} 约 ${tv} ${NUTRIENTS[c.triggerId].unit}，预计附带约 ${credit} ${c.unit} ${pName}，可直接计入当日${pName}总量（另行补充 ${pv} ${c.unit}，合计约 ${pv + credit} ${c.unit}）。`;
          let severity = rule.severity;
          if (c.ratioPartnerId) {
            const rp = Number(intake[c.ratioPartnerId] || 0);
            const totalP = pv + credit;
            const minRatioTrigger = Number(c.minRatioTrigger || 0);
            if (totalP >= minRatioTrigger && (rp <= 0 || totalP / rp > c.maxRatio)) {
              severity = "medium";
              message += ` 补充剂来源钙镁比约 ${rp > 0 ? (Math.round((totalP / rp) * 10) / 10) + ":1" : "未配镁"}，建议控制在 ${c.maxRatio}:1 以内并适当补足有机镁。`;
            }
          }
          alerts.push({
            ruleId: rule.id,
            severity,
            title: rule.name,
            message,
            recommendedAdd: null,
            credit: { id: c.partnerId, amount: credit, unit: c.unit },
            citations: rule.citations
          });
        }
      } else if (c.type === "ratio_band") {
        const tv = Number(intake[c.triggerId] || 0);
        const pv = Number(intake[c.partnerId] || 0);
        if (tv >= c.minTrigger && pv > 0) {
          const ratio = tv / pv;
          if (ratio < c.minRatio || ratio > c.maxRatio) {
            const rounded = Math.round(ratio * 10) / 10;
            const needCu = ratio > c.maxRatio ? Math.round((tv / c.maxRatio - pv) * 10) / 10 : 0;
            alerts.push({
              ruleId: rule.id,
              severity: rule.severity,
              title: rule.name,
              message: `当前 ${NUTRIENTS[c.triggerId].name}:${NUTRIENTS[c.partnerId].name} 约 ${rounded}:1，${ratio > c.maxRatio ? `高于 ${c.maxRatio}:1，建议铜增至约 ${Math.round((tv / c.maxRatio) * 10) / 10} ${c.unit}` : `低于 ${c.minRatio}:1，铜相对偏多，可适当减少铜`}；两者分餐间隔 >=2 小时。`,
              recommendedAdd: needCu > 0 ? { id: c.partnerId, amount: needCu, unit: c.unit } : null,
              citations: rule.citations
            });
          }
        }
      } else if (c.type === "per_dose_cap") {
        const tv = Number(intake[c.triggerId] || 0);
        if (tv > c.maxPerDose) {
          const doses = Math.ceil(tv / c.maxPerDose);
          alerts.push({
            ruleId: rule.id,
            severity: rule.severity,
            title: rule.name,
            message: `当前 ${NUTRIENTS[c.triggerId].name} 合计 ${tv} ${c.unit}，建议分 ${doses} 次随餐服用（每次 <=${c.maxPerDose} ${c.unit}），并与铁剂、左甲状腺素错开时段。`,
            recommendedAdd: null,
            splitDoses: doses,
            citations: rule.citations
          });
        }
      } else if (c.type === "pair_boost_gap") {
        const tv = Number(intake[c.triggerId] || 0);
        if (tv > 0) {
          const bv = Number(intake[c.boostId] || 0);
          const gapActive = (c.gapIds || []).filter((id) => Number(intake[id] || 0) > 0);
          const parts = [];
          if (bv < c.boostMin) parts.push(`建议同时段搭配约 ${c.boostMin}–200 ${c.unit} ${NUTRIENTS[c.boostId].name}以促进吸收（当前 ${bv} ${c.unit}）`);
          if (gapActive.length) parts.push(`与 ${gapActive.map((id) => NUTRIENTS[id].name).join(" / ")} 至少间隔 ${c.gapHours} 小时，并避开茶与咖啡`);
          if (parts.length) {
            alerts.push({
              ruleId: rule.id,
              severity: rule.severity,
              title: rule.name,
              message: `已选 ${NUTRIENTS[c.triggerId].name} ${tv} ${NUTRIENTS[c.triggerId].unit}：` + parts.join("；") + "。",
              recommendedAdd: bv < c.boostMin ? { id: c.boostId, amount: c.boostMin - bv, unit: c.unit } : null,
              citations: rule.citations
            });
          }
        }
      } else if (c.type === "form_split_ul") {
        const tv = Number(intake[c.triggerId] || 0);
        const formStr = String(forms[c.triggerId] || "");
        const isBeta = formStr.includes(c.betaCaroteneForm) && !formStr.includes("视黄醇");
        const smoker = Boolean(flags[c.smokerFlag]);
        const parts = [];
        if (!isBeta && tv > c.preformedMax) parts.push(`预成视黄醇合计 ${tv} ${c.unit}，已超过 ${c.preformedMax} ${c.unit}（3000 mcg RAE）上限`);
        if (smoker && tv > 0 && formStr.includes(c.betaCaroteneForm)) parts.push("吸烟或曾吸烟者应避免长期大剂量 β-胡萝卜素补充剂（ATBC / CARET 试验肺癌风险升高），建议改选视黄醇酯小剂量或不额外补充");
        if (parts.length) {
          alerts.push({
            ruleId: rule.id,
            severity: "high",
            title: rule.name,
            message: parts.join("；") + "。",
            recommendedAdd: null,
            citations: rule.citations
          });
        }
      } else if (c.type === "combo_note") {
        if ((c.allOfIds || []).every((id) => Number(intake[id] || 0) > 0)) {
          alerts.push({
            ruleId: rule.id,
            severity: rule.severity,
            title: rule.name,
            message: rule.summary,
            recommendedAdd: null,
            citations: rule.citations
          });
        }
      }
    }

    return alerts;
  }

  /**
   * 离线模糊匹配在吃药物（支持中英文通用名/商品名/大类名）
   * @param {string} query
   * @returns {Array<Object>}
   */
  function matchDrugs(query) {
    const q = String(query || "").trim().toLowerCase();
    if (!q) return DRUG_CATALOG.slice();
    return DRUG_CATALOG.filter((d) => {
      if (d.id.toLowerCase().includes(q)) return true;
      if (d.className.toLowerCase().includes(q)) return true;
      if (d.examples.toLowerCase().includes(q)) return true;
      return (d.aliases || []).some((a) => a.toLowerCase().includes(q) || q.includes(a.toLowerCase()));
    });
  }

  /**
   * 纯离线检测用户在吃药物与当前配方营养素/标记位的交互风险（红/黄/蓝三级）
   * @param {Array<string>} selectedDrugIds 药物大类 ID 或自由输入的药名
   * @param {Object<string, number>} intakeMap 营养素日摄入量映射
   * @param {Object} [activeFlags] 例如 { pip: true }
   * @returns {Array<Object>} 按高/中/低风险排序的交互警告列表
   */
  function checkDrugInteractions(selectedDrugIds, intakeMap, activeFlags) {
    const intake = intakeMap || {};
    const flags = activeFlags || {};
    const resolvedDrugs = [];
    const seenDrug = new Set();

    for (const raw of selectedDrugIds || []) {
      const token = String(raw || "").trim();
      if (!token) continue;
      const exact = DRUG_CATALOG.find((d) => d.id === token);
      const hits = exact ? [exact] : matchDrugs(token);
      for (const h of hits) {
        if (!seenDrug.has(h.id)) {
          seenDrug.add(h.id);
          resolvedDrugs.push(h);
        }
      }
    }

    const sevRank = { high: 0, medium: 1, info: 2 };
    const findings = [];
    const activeNutIds = new Set(Object.keys(intake).filter((k) => Number(intake[k] || 0) > 0));

    for (const drug of resolvedDrugs) {
      for (const ix of drug.interactions || []) {
        const hitNuts = (ix.nutrientIds || []).filter((nid) => activeNutIds.has(nid));
        const hitFlags = (ix.flags || []).filter((fl) => Boolean(flags[fl]));
        if (hitNuts.length > 0 || hitFlags.length > 0) {
          findings.push({
            drugId: drug.id,
            drugClass: drug.className,
            severity: ix.severity,
            matchedNutrients: hitNuts,
            matchedFlags: hitFlags,
            title: ix.title,
            detail: ix.detail,
            action: ix.action,
            gapHours: ix.gapHours || 0,
            citations: ix.citations || []
          });
        }
      }
    }

    findings.sort((a, b) => (sevRank[a.severity] ?? 9) - (sevRank[b.severity] ?? 9));
    return findings;
  }

  /**
   * 生成精细作息多时段排班表并自动化解常见冲突
   * @param {Array<string>} nutrientIds 当前配方包含的营养素 ID 列表
   * @param {Object} [options] { profile: "early"|"late"|"workout", drugIds: [], highIronRisk: false }
   */
  function buildSchedule(nutrientIds, options) {
    const opts = options || {};
    const profileKey = SCHEDULE_RULES.profiles[opts.profile] ? opts.profile : "early";
    const profile = SCHEDULE_RULES.profiles[profileKey];
    const drugSet = new Set(opts.drugIds || []);
    // 仅当有对应 67 档案或位于扩展名录的已知成分时纳入排班（171 谱中其余成分默认落入随餐槽）
    const active = Array.from(new Set((nutrientIds || []).filter((id) => Boolean(NUTRIENTS[id]))));
    const activeSet = new Set(active);

    const assignments = {};
    for (const id of active) {
      let slot = (profile.overrides && profile.overrides[id]) || NUTRIENTS[id].timingSlot || "lunch_after";

      // 高铁负荷留意：将维生素 C 避开正餐前后 1 小时
      if (id === "vit_c" && opts.highIronRisk) {
        slot = "breakfast_plus2h";
      }

      // 晨起空腹处方药（优甲乐/双膦酸盐）：空腹硫辛酸或乳铁蛋白错开，矿物质严守午餐及以后
      if (drugSet.has("levothyroxine") || drugSet.has("bisphosphonates")) {
        if (slot === "wake_empty" && (id === "ala" || id === "lactoferrin")) {
          slot = "lunch_plus2h";
        }
        if (["mag", "zn", "cu", "trace_m", "akg", "calcium", "iron"].includes(id) && ["wake_empty", "breakfast_after", "breakfast_plus2h"].includes(slot)) {
          slot = "lunch_after";
        }
      }

      assignments[id] = slot;
    }

    // 强制防冲突微调 1：锌与铜绝不同槽
    if (activeSet.has("zn") && activeSet.has("cu") && assignments.zn === assignments.cu) {
      assignments.cu = assignments.zn === "dinner_after" ? "lunch_after" : "dinner_after";
    }

    // 强制防冲突微调 1b：铁与钙不同槽（钙剂量依赖抑制铁吸收）
    if (activeSet.has("iron") && activeSet.has("calcium") && assignments.iron === assignments.calcium) {
      assignments.iron = assignments.calcium === "breakfast_plus2h" ? "lunch_plus2h" : "breakfast_plus2h";
    }

    // 强制防冲突微调 2：牛磺酸与甘氨酸错开
    if (activeSet.has("taurine") && activeSet.has("glycine") && assignments.taurine === assignments.glycine) {
      assignments.taurine = "lunch_plus2h";
      assignments.glycine = "bedtime";
    }

    // 强制防冲突微调 3：cAMP 组件（毛喉素/木犀草素）避开抗氧化剂同槽
    const campActive = ["forskolin", "luteolin"].filter((id) => activeSet.has(id));
    if (campActive.length > 0) {
      const campSlot = assignments[campActive[0]];
      for (const antiId of ["nac", "vit_c", "ala", "ergo"]) {
        if (activeSet.has(antiId) && assignments[antiId] === campSlot) {
          assignments[antiId] = campSlot === "breakfast_plus2h" ? "lunch_plus2h" : "breakfast_plus2h";
        }
      }
    }

    // 汇总各槽位内容
    const slots = SCHEDULE_RULES.slots.map((s) => ({
      id: s.id,
      label: s.label,
      short: s.short,
      time: profile.times[s.id] || "",
      desc: s.desc,
      items: active.filter((id) => assignments[id] === s.id).map((id) => ({
        id,
        name: NUTRIENTS[id].name,
        timingReason: NUTRIENTS[id].timingReason
      }))
    }));

    // 提炼触发的相关排班注意事项
    const notes = [];
    for (const c of SCHEDULE_RULES.conflicts) {
      if (c.type === "pair_gap" || c.type === "pair_split") {
        if (c.pair.every((id) => activeSet.has(id))) notes.push(c);
      } else if (c.type === "cutoff_and_avoid") {
        if (c.items.some((id) => activeSet.has(id))) notes.push(c);
      } else if (c.type === "conditional_meal_avoid") {
        if (activeSet.has(c.item)) notes.push(c);
      } else if (c.type === "drug_gap") {
        if (c.drugIds.some((d) => drugSet.has(d)) && c.mineralIds.some((m) => activeSet.has(m))) {
          notes.push(c);
        }
      } else if (c.type === "meal_avoid") {
        if (activeSet.has(c.item)) notes.push(c);
      } else if (c.type === "night_avoid") {
        if (c.items.some((id) => activeSet.has(id))) notes.push(c);
      }
    }

    return {
      profile: profileKey,
      profileName: profile.name,
      profileDesc: profile.desc,
      slots,
      notes
    };
  }

  const KB = {
    version: "10.2.0",
    updatedAt: "2026-12-25",
    disclaimer: DISCLAIMER,
    citationTitleNotice: CITATION_TITLE_NOTICE,
    citations: CITATIONS,
    nutrients: NUTRIENTS,
    synergyRules: SYNERGY_RULES,
    drugCatalog: DRUG_CATALOG,
    scheduleRules: SCHEDULE_RULES,
    presets: PRESETS,
    evidenceGrades: EVIDENCE_GRADES,
    quizEngine: QUIZ_ENGINE,
    formLadders: FORM_LADDERS,
    riskProfiles: RISK_PROFILES,
    storageGuide: STORAGE_GUIDE,
    // v10 大写别名（与旧版小驼峰键并存，完全向后兼容）
    CITATIONS,
    NUTRIENTS,
    SYNERGIES: SYNERGY_RULES,
    DRUGS: DRUG_CATALOG,
    SCHEDULES: SCHEDULE_RULES,
    DISCLAIMER,
    QUIZ_ENGINE,
    EVIDENCE_GRADES,
    RISK_PROFILES,
    STORAGE_GUIDE,
    buildQuizTargets,
    getCitation,
    evaluateSynergies,
    matchDrugs,
    checkDrugInteractions,
    buildSchedule
  };

  if (global) {
    global.RX_EVIDENCE_KB = KB;
  }
  if (typeof module !== "undefined" && module.exports) {
    module.exports = KB;
  }
})(typeof window !== "undefined" ? window : typeof globalThis !== "undefined" ? globalThis : this);
