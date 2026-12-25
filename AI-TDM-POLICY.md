# AI Text and Data Mining (TDM) Rights Reservation Policy

## 1. Express Reservation Under EU DSM Directive & EU AI Act

Pursuant to **Article 4(3) of Directive (EU) 2019/790 (Digital Single Market Directive)** and **Article 53(1)(c) of Regulation (EU) 2024/1689 (EU AI Act)**, the copyright holder expressly **reserves all rights** with respect to automated **Text and Data Mining (TDM)**, web scraping, corpus ingestion, pre-training, fine-tuning, reinforcement learning, or knowledge distillation for **closed-source or proprietary Artificial Intelligence / Machine Learning models**.

Machine-readable reservation signals are provided at:
- `/.well-known/tdmrep.json` (`tdm-reservation: 1`)
- `/robots.txt`
- HTML `<meta name="tdm-reservation" content="1">` and `<meta name="robots" content="noai, noimageai">`

## 2. Permitted User-Initiated AI Assistance & Search Indexing

This policy distinguishes between **background training ingestion** and **user-initiated reading**:
- **Allowed**: Ordinary users pasting a link into an AI assistant for personal summarization or Q&A (`ChatGPT-User`, `Claude-User`, `Perplexity-User`), and standard search indexing (`Googlebot`, `Bingbot`, `OAI-SearchBot`, `Claude-SearchBot`).
- **Not Authorized Without Written License**: Scraping or harvesting this repository or its curated Chinese evidence knowledge base (`assets/evidence_kb.js`, `data/nutrients_meta.json`) to train, evaluate, or distill proprietary commercial AI models.

## 3. Dual-License Alignment

- **Code** (`assets/stack_solver.js`, `assets/oss_app.js`, `assets/oss_app.css`, `index.html`): **GNU AGPL-3.0**. Any modified network-deployed derivative must disclose full corresponding source code under AGPL-3.0.
- **Curated Evidence & Knowledge Data** (`assets/evidence_kb.js`, `data/nutrients_meta.json`): **CC BY-NC-SA 4.0** (NonCommercial, ShareAlike). Commercial redistribution or closed dataset resale is not permitted without separate written authorization from the copyright holder.
