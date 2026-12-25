<div align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/banner-dark.svg">
    <source media="(prefers-color-scheme: light)" srcset="./docs/banner-light.svg">
    <img alt="Open Supplement Stack Studio Banner" src="./docs/banner-dark.svg" width="100%">
  </picture>

  <p>
    <img src="https://img.shields.io/badge/Code-GNU_AGPL--3.0-18181b?style=flat-square&labelColor=27272a" alt="AGPL-3.0">
    <img src="https://img.shields.io/badge/Data-CC_BY--NC--SA_4.0-18181b?style=flat-square&labelColor=27272a" alt="CC BY-NC-SA 4.0">
    <img src="https://img.shields.io/badge/Nutrients-171-16a34a?style=flat-square&labelColor=18181b" alt="171 Nutrients">
    <img src="https://img.shields.io/badge/Verified_DOIs-129-16a34a?style=flat-square&labelColor=18181b" alt="129 Verified DOIs">
    <img src="https://img.shields.io/badge/Solver-Browser_MILP-18181b?style=flat-square&labelColor=27272a" alt="Browser MILP">
    <img src="https://img.shields.io/badge/AI_Training-EU_TDM_Opt--Out-18181b?style=flat-square&labelColor=27272a" alt="EU TDM Opt-Out">
  </p>

  <p><a href="https://situerte37.github.io/open-supplement-studio/"><strong>在线体验工作台（Live Demo） →</strong></a></p>

  <p><strong>纯浏览器离线运行的循证营养素配单工具 · 零后端 · 零追踪 · 零隐私上传</strong></p>
</div>

---

## 界面预览

<table>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/preview-studio-dark.png" alt="深色模式配方与 MILP 求解工作台" width="100%">
      <br><sub>深色模式 · 18 套循证预设与 171 种全谱成分选择</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/preview-studio-light.png" alt="浅色模式求解仪表盘与分时排班" width="100%">
      <br><sub>浅色模式 · Stack Score 评分环、跨配体算账与分时排班</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <img src="./docs/preview-ladders.png" alt="24 组化学形态生物利用度天梯" width="100%">
      <br><sub>24 组化学形态吸收天梯与 171 种成分百科</sub>
    </td>
    <td width="50%" align="center">
      <img src="./docs/preview-mobile.png" alt="移动端 390px 响应式适配" width="46%">
      <br><sub>手机端 390px 零横向溢出 + 锁止缩放条</sub>
    </td>
  </tr>
</table>

---

## 核心工程架构（100% 本地运行）

```mermaid
flowchart LR
    A["171 种营养素与化学形态<br/>(nutrients_meta.json)"] --> D["浏览器 MILP 求解器<br/>(stack_solver.js + YALPS)"]
    B["129 篇实测 DOI 文献库<br/>28 类药物 / 6 大体质避雷<br/>(evidence_kb.js)"] --> D
    C["演示基准池或用户导入<br/>自定义 JSON 产品池"] --> D
    D --> E["生物利用度等效核算<br/>+ 跨配体自动抵扣<br/>(甘氨酸镁 / 牛磺酸镁 / Ca-AKG)"]
    E --> F["5 维 Stack Score 评分环"]
    E --> G["3×8 昼夜精细排班<br/>Canvas PNG / 白底打印单"]
    E --> H["脱敏 URL 分享<br/>(自动剥离药物与避雷隐私)"]
```

---

## 为什么做这个项目

| 模块 | 能力规格 | 工程亮点 |
| :--- | :--- | :--- |
| **全谱成分与形态矩阵** | `171` 种营养素 · `8` 大分类 · `24` 组吸收天梯 | 全部滑块整步对齐无尾数畸形；B6 区分活性 **P-5-P**（中国 DRIs `60 mg` / 美国 IOM `100 mg`）与 **盐酸吡哆醇**（`> 25 mg` 提醒换 P-5-P） |
| **学术循证文献库** | `129` 篇 Crossref 实测 HTTP 200 DOI | 每条安全上限、协同比例与避雷规则均可一键直跳 `doi.org` 核验原文 |
| **数学优化求解器** | 纯前端 `YALPS v0.6.4` MILP 引擎 | 支持生物利用度等效 vs 瓶身标称切换、B 族合吃/拆吃实时对照、跨配体透明算账，并支持导入自定义 JSON |
| **临床安全与离线隐私** | `28` 类处方药/检验干扰 · `6` 大体质避雷 | 吸烟（避高剂量 β-胡萝卜素/维 A）、肝功（无潮红烟酸/EGCG）、肾结石、甲状腺、优甲乐 4h 错峰、生物素 72h 抽血提醒全部本地完成 |
| **循证保鲜与排班导出** | 冰箱保存指南 + `3×8` 排班 + PNG/打印 | 明确区分需冷藏（鱼油/益生菌）与切勿冷藏防冷凝结露（NAC/B 族/矿物质），支持无上限人数步进与本地 Canvas 导出 |

---

## 开源双协议与 AI 爬虫政策

| 资产范围 | 协议 | 说明 |
| :--- | :--- | :--- |
| 程序源码（`index.html`、`assets/oss_app.*`、`assets/stack_solver.js`） | **[GNU AGPL-3.0](./LICENSE)** | 修改并对外提供网络服务（SaaS/网页）必须公开全部衍生源码 |
| 循证知识库与成分元数据（`assets/evidence_kb.js`、`data/nutrients_meta.json`） | **[CC BY-NC-SA 4.0](./DATA-LICENSE)** | 署名非商业相同方式共享，禁止未经授权商用倒卖 |
| 第三方求解器（`assets/yalps.min.js`） | **[MIT](./THIRD-PARTY-NOTICES.md)** | `IanManske/YALPS v0.6.4` |
| AI 训练爬虫与欧盟 TDM 保留 | **[EU DSM Art.4(3)](./AI-TDM-POLICY.md)** | 拦截后台闭源大模型训练爬虫（`GPTBot`/`ClaudeBot`/`Google-Extended` 等）；**放行**普通用户主动发起的 AI 网页浏览（`ChatGPT-User`/`Claude-User`）与搜索引擎（见 [`robots.txt`](./robots.txt) 与 [`.well-known/tdmrep.json`](./.well-known/tdmrep.json)） |

---

## 本地运行与一键部署 GitHub Pages

```bash
# 本地静态预览（请通过 HTTP 服务打开，勿用 file:// 双击）
python -m http.server 8080
# 浏览器打开 http://127.0.0.1:8080/
```

推至任意 GitHub 仓库 `main` 分支后，在 `Settings -> Pages -> Build and deployment` 选择 `Deploy from a branch`（`main` / `/(root)`），内置 `.nojekyll` 即自动构建上线。

---

## 非医疗建议声明（Not Medical Advice）

本项目整理自公开发表的同行评议文献与权威营养安全标准（中国 DRIs 2023、美国 NIH/IOM、欧盟 EFSA），仅供营养素标签对照、化学形态科普与数学建模参考，不构成医疗诊断、处方或任何疾病的预防与治疗建议。正在服用处方药、处于孕期/哺乳期或存在基础疾病者，请先咨询执业医师或临床药师。
