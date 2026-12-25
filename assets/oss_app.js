/* SPDX-License-Identifier: AGPL-3.0-only */
(function () {
  "use strict";

  var KB = window.RX_EVIDENCE_KB || {};
  var SOLVER = window.RX_STACK_SOLVER || {};

  var CAT_LABELS = {
    popular: "常用核心",
    all: "全部 171",
    vitamin: "维生素",
    mineral: "矿物质",
    amino: "氨基酸与肽",
    lipid: "鱼油与脂类",
    antiox: "抗氧与多酚",
    neuro: "脑神经睡眠",
    joint_gut: "关节与肠道",
    botanical: "草本与菌菇"
  };

  var PRESET_CATS = {
    all: "全部",
    base: "基础打底",
    focus_sleep: "睡眠专注",
    sport_joint: "运动关节",
    cardio_metabolic: "心脑代谢",
    longevity: "抗衰线粒体",
    gut_immune: "肠道免疫",
    explore: "前沿专项"
  };

  var DISPLAY_UL = {
    vit_a: 10000, d3: 4000, vit_c: 2000, vit_e: 1000, b6: 60, b9: 1000,
    mag: 350, zn: 40, cu: 10, se: 400, ergo: 30, melatonin: 10, k: 3500,
    calcium: 2000, iron: 45
  };

  var state = {
    metaDb: null,
    catalog: null,
    activeTab: "studio",
    presetCat: "all",
    activePreset: "adk_mag_core",
    nutCat: "popular",
    nutQ: "",
    drugQ: "",
    ladderQ: "",
    wikiQ: "",
    doiQ: "",
    targets: [
      { id: "d3", target: 2000, forms: [] },
      { id: "k2", target: 100, forms: [] },
      { id: "mag", target: 200, forms: ["甘氨酸镁"] },
      { id: "glycine", target: 3000, forms: [] }
    ],
    userProfiles: [],
    userDrugs: [],
    opts: {
      bioMode: "bioequiv",
      bStrategy: "auto",
      storageMode: "auto_ambient",
      peopleCount: 1,
      excludeCautionForms: true,
      excludePiperine: true,
      scheduleProfile: "regular_office"
    },
    lastResult: null,
    lastSchedule: null,
    resultFocus: false
  };

  function $(id) { return document.getElementById(id); }
  function esc(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function fmt(n) {
    var v = Number(n);
    if (!Number.isFinite(v)) return "0";
    return Math.abs(v - Math.round(v)) < 1e-6 ? String(Math.round(v)) : String(Number(v.toFixed(2)));
  }
  function toast(msg) {
    var el = $("ossToast");
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { el.hidden = true; }, 2600);
  }

  function nutMap() {
    if (!state.metaDb || !Array.isArray(state.metaDb.nutrients)) return {};
    if (!state._nutMap) {
      state._nutMap = {};
      state.metaDb.nutrients.forEach(function (n) { state._nutMap[n.id] = n; });
    }
    return state._nutMap;
  }
  function nutInfo(id) { return nutMap()[id] || null; }
  function kbNut(id) { return (KB.NUTRIENTS && KB.NUTRIENTS[id]) || null; }

  function b6FormMode(t) {
    var forms = (t && Array.isArray(t.forms)) ? t.forms : [];
    if (!forms.length) return "any";
    if (forms.some(function (f) { return /盐酸吡哆醇/.test(f); })) return "pyridoxine";
    if (forms.some(function (f) { return /P-5-P|磷酸吡哆醛/i.test(f); })) return "p5p";
    return "any";
  }

  function ulHintHtml(t) {
    var id = t.id;
    var val = Number(t.target);
    var meta = nutInfo(id) || {};
    var kn = kbNut(id) || {};
    var unit = meta.unit || kn.unit || "mg";
    if (id === "b6") {
      var mode = b6FormMode(t);
      if (mode === "p5p") {
        if (val > 60) return '<span class="oss-ul-over">⚠ 超过中国 DRIs 参考上限 60 mg/日 · 注意总量：</span>中国 DRIs 2023 成人 UL 60 mg/日（美国 IOM 100 mg/日）。活性 P-5-P 外周神经风险显著低于盐酸吡哆醇，但长期超 60 mg 仍建议核对跨瓶总量。';
        return "参考上限 60 mg/日（中国 DRIs；美国 IOM 100 mg/日；活性 P-5-P 无盐酸吡哆醇竞争抑制风险） · 当前 " + fmt(val) + " mg";
      }
      if (mode === "pyridoxine") {
        if (val > 25) return '<span class="oss-ul-over">⚠ 盐酸吡哆醇超过 25 mg/日 · 建议改选 P-5-P：</span>高剂量非活性盐酸吡哆醇会竞争抑制 PLP 依赖酶（欧盟 EFSA 保守总上限 12 mg/日），长期高需求建议换活性 P-5-P。';
        return "盐酸吡哆醇建议控制 ≤ 25 mg/日（欧盟 EFSA 保守口径 12 mg/日；更高需求请选活性 P-5-P） · 当前 " + fmt(val) + " mg";
      }
      if (val > 60) return '<span class="oss-ul-over">⚠ 超过中国 DRIs 参考上限 60 mg/日 · 注意总量：</span>' + esc(kn.ulNote || "");
      return "参考上限 60 mg/日（中国 DRIs；美国 IOM 100 mg/日；高于 25 mg 建议锁定活性 P-5-P） · 当前 " + fmt(val) + " mg";
    }
    var ul = DISPLAY_UL[id] || (SOLVER.SAFETY_UL && SOLVER.SAFETY_UL[id] && SOLVER.SAFETY_UL[id].ul) || 0;
    if (ul && val > ul) {
      return '<span class="oss-ul-over">⚠ 超过参考上限 ' + fmt(ul) + " " + esc(unit) + "/日 · 注意总量：</span>" + esc(kn.ulNote || "建议结合个体耐受与血检评估");
    }
    if (ul) return "参考上限 " + fmt(ul) + " " + esc(unit) + "/日 · 当前 " + fmt(val) + " " + esc(unit);
    return esc(kn.ulNote || ("常见参考范围 " + fmt(meta.minDose) + " ~ " + fmt(meta.maxDose) + " " + unit + "/日"));
  }

  function encodeShare() {
    var payload = {
      t: state.targets.map(function (x) { return x.forms.length ? [x.id, x.target, x.forms] : [x.id, x.target]; }),
      o: { b: state.opts.bioMode, bs: state.opts.bStrategy, s: state.opts.storageMode, n: state.opts.peopleCount }
    };
    var bytes = new TextEncoder().encode(JSON.stringify(payload));
    var bin = "";
    for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return "#s=" + btoa(bin).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }

  function applyHashShare() {
    var h = String(window.location.hash || "");
    if (h.indexOf("#s=") !== 0 || h.length > 12000) return;
    try {
      var b64 = h.slice(3).replace(/-/g, "+").replace(/_/g, "/");
      while (b64.length % 4) b64 += "=";
      var bin = atob(b64);
      var arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      var data = JSON.parse(new TextDecoder().decode(arr));
      if (Array.isArray(data.t) && data.t.length) {
        var valid = [];
        data.t.forEach(function (row) {
          var id = String(row[0] || "");
          var amt = Number(row[1]);
          if (nutInfo(id) && Number.isFinite(amt) && amt > 0) {
            valid.push({ id: id, target: amt, forms: Array.isArray(row[2]) ? row[2].map(String) : [] });
          }
        });
        if (valid.length) state.targets = valid;
      }
      if (data.o) {
        if (data.o.b === "label" || data.o.b === "bioequiv") state.opts.bioMode = data.o.b;
        if (["auto", "combo", "split"].indexOf(data.o.bs) !== -1) state.opts.bStrategy = data.o.bs;
        if (["auto_ambient", "auto_fridge"].indexOf(data.o.s) !== -1) state.opts.storageMode = data.o.s;
        var n = Math.floor(Number(data.o.n));
        if (Number.isFinite(n) && n >= 1) state.opts.peopleCount = n;
      }
    } catch (_) { /* ignore */ }
  }

  function renderPresets() {
    var cats = $("presetCats");
    var grid = $("presetGrid");
    if (!cats || !grid) return;
    cats.innerHTML = Object.keys(PRESET_CATS).map(function (k) {
      return '<button type="button" class="oss-pill' + (state.presetCat === k ? " active" : "") + '" data-pcat="' + k + '">' + esc(PRESET_CATS[k]) + "</button>";
    }).join("");
    var gradeOrder = { A: 0, B: 1, C: 2 };
    var list = (KB.presets || [])
      .filter(function (p) { return state.presetCat === "all" || (p.category || p.cat || "base") === state.presetCat; })
      .map(function (p, idx) { return { p: p, idx: idx }; })
      .sort(function (a, b) {
        var ga = gradeOrder[String(a.p.evidenceGrade || "B").toUpperCase()];
        var gb = gradeOrder[String(b.p.evidenceGrade || "B").toUpperCase()];
        if (ga == null) ga = 9;
        if (gb == null) gb = 9;
        return ga !== gb ? ga - gb : a.idx - b.idx;
      })
      .map(function (x) { return x.p; });
    grid.innerHTML = list.map(function (p) {
      var g = p.evidenceGrade || "B";
      return '<button type="button" class="oss-preset-card' + (state.activePreset === p.id ? " active" : "") + '" data-preset="' + esc(p.id) + '">' +
        '<div class="oss-preset-top"><span>' + esc(p.name) + '</span><span class="oss-grade oss-grade-' + esc(g) + '">' + esc(g) + ' 级</span></div>' +
        '<div class="oss-preset-desc">' + esc(p.tag || p.desc || "").slice(0, 68) + "</div>" +
        "</button>";
    }).join("");
  }

  function renderNutPicker() {
    var cats = $("nutCats");
    var picker = $("nutPicker");
    if (!cats || !picker || !state.metaDb) return;
    cats.innerHTML = Object.keys(CAT_LABELS).map(function (k) {
      return '<button type="button" class="oss-pill' + (state.nutCat === k ? " active" : "") + '" data-ncat="' + k + '">' + esc(CAT_LABELS[k]) + "</button>";
    }).join("");
    var q = state.nutQ.trim().toLowerCase();
    var pickedSet = {};
    state.targets.forEach(function (t) { pickedSet[t.id] = true; });
    var items = state.metaDb.nutrients.filter(function (n) {
      if (q) {
        var hay = [n.id, n.name, n.en].concat(n.aliases || []).join("|").toLowerCase();
        return hay.indexOf(q) !== -1;
      }
      if (state.nutCat === "popular") return Boolean(n.popular);
      if (state.nutCat === "all") return true;
      return n.cat === state.nutCat;
    });
    picker.innerHTML = items.map(function (n) {
      var on = Boolean(pickedSet[n.id]);
      return '<button type="button" class="oss-nut-btn' + (on ? " picked" : "") + '" data-toggle-nut="' + esc(n.id) + '">' +
        (on ? "✓ " : "+ ") + esc(n.name) + "<small>" + esc(n.unit) + "</small></button>";
    }).join("") || '<span class="oss-muted">未匹配到成分</span>';
  }

  function renderTargets() {
    var el = $("targetList");
    if (!el) return;
    if (!state.targets.length) {
      el.innerHTML = '<p class="oss-muted">请点选上方营养素或循证预设方案。</p>';
      return;
    }
    el.innerHTML = state.targets.map(function (t) {
      var meta = nutInfo(t.id) || {};
      var kn = kbNut(t.id) || {};
      var cites = Array.isArray(kn.citations) ? kn.citations : [];
      var hasLadder = Boolean(KB.formLadders && KB.formLadders[t.id]);
      var forms = Array.isArray(meta.forms) ? meta.forms : [];
      var minD = Number(meta.minDose || 1);
      var maxD = Math.max(Number(meta.maxDose || 100), t.target);
      var step = Number(meta.step || 1);
      var ul = t.id === "b6" && b6FormMode(t) === "pyridoxine" ? 25 : (DISPLAY_UL[t.id] || 0);
      var over = ul && t.target > ul;
      var pills = '<button type="button" class="oss-pill' + (!t.forms.length ? " active" : "") + '" data-form-any="' + esc(t.id) + '">不限形态</button>' +
        forms.map(function (f) {
          var active = t.forms.indexOf(f.id) !== -1;
          return '<button type="button" class="oss-pill' + (active ? " active" : "") + (f.tier === "caution" ? " danger" : "") +
            '" data-form-id="' + esc(t.id) + '" data-form-val="' + esc(f.id) + '" title="' + esc(f.note || "") + '">' + esc(f.id) + "</button>";
        }).join("");
      return '<article class="oss-target-card' + (over ? " is-over" : "") + '">' +
        '<div class="oss-target-head">' +
          '<div class="oss-target-name">' + esc(meta.name || t.id) + "<small>" + esc(meta.en || "") + "</small></div>" +
          '<div class="oss-actions-row">' +
            (hasLadder ? '<button type="button" class="oss-doi-chip" data-open-ladder="' + esc(t.id) + '">形态天梯</button>' : "") +
            (cites.length ? '<button type="button" class="oss-doi-chip" data-open-cites="' + esc(cites.join(",")) + '" data-cite-title="' + esc(meta.name || t.id) + '">循证 · ' + cites.length + " 篇</button>" : "") +
            '<button type="button" class="oss-icon-btn" data-remove-nut="' + esc(t.id) + '" aria-label="移除">×</button>' +
          "</div>" +
        "</div>" +
        '<div class="oss-dose-row">' +
          '<input type="number" min="0" step="any" value="' + esc(fmt(t.target)) + '" class="oss-num-input" data-dose-num="' + esc(t.id) + '">' +
          '<span>' + esc(meta.unit || "mg") + "/日</span>" +
          '<input type="range" min="' + esc(minD) + '" max="' + esc(maxD) + '" step="' + esc(step) + '" value="' + esc(fmt(t.target)) + '" data-dose-range="' + esc(t.id) + '">' +
        "</div>" +
        '<div class="oss-ul-note" id="ul_' + esc(t.id) + '">' + ulHintHtml(t) + "</div>" +
        '<div class="oss-pill-group">' + pills + "</div>" +
      "</article>";
    }).join("");
  }

  function renderRisksAndDrugs() {
    var rEl = $("riskChips");
    if (rEl && KB.RISK_PROFILES) {
      rEl.innerHTML = Object.keys(KB.RISK_PROFILES).map(function (k) {
        var rp = KB.RISK_PROFILES[k];
        var on = state.userProfiles.indexOf(k) !== -1;
        return '<button type="button" class="oss-pill danger' + (on ? " active" : "") + '" data-risk="' + esc(k) + '" title="' + esc(rp.summary || "") + '">' + esc(rp.label || rp.name || k) + "</button>";
      }).join("");
    }
    var dEl = $("drugChips");
    if (dEl && Array.isArray(KB.DRUGS)) {
      var q = state.drugQ.trim().toLowerCase();
      var list = KB.DRUGS.filter(function (d) {
        if (!q) return true;
        var hay = [d.id, d.name, d.enName].concat(d.aliases || []).join("|").toLowerCase();
        return hay.indexOf(q) !== -1;
      }).slice(0, q ? 28 : 10);
      dEl.innerHTML = list.map(function (d) {
        var on = state.userDrugs.indexOf(d.id) !== -1;
        return '<button type="button" class="oss-pill danger' + (on ? " active" : "") + '" data-drug="' + esc(d.id) + '">' + esc(d.name) + "</button>";
      }).join("");
    }
    renderSafetyAlerts();
  }

  function renderSafetyAlerts() {
    var box = $("safetyAlerts");
    if (!box) return;
    var alerts = [];
    var intake = {};
    var forms = {};
    state.targets.forEach(function (t) {
      intake[t.id] = t.target;
      if (t.forms.length) forms[t.id] = t.forms.join(" / ");
    });
    if (typeof KB.evaluateSynergies === "function") {
      KB.evaluateSynergies(intake, { forms: forms }).forEach(function (a) {
        alerts.push({ sev: a.severity || "medium", title: a.title, msg: a.message, cites: a.citations || [] });
      });
    }
    if (state.userDrugs.length && typeof KB.checkDrugInteractions === "function") {
      KB.checkDrugInteractions(state.userDrugs, Object.keys(intake), {}).forEach(function (x) {
        alerts.push({ sev: x.severity || "high", title: "药物/检验交互 · " + (x.drugName || x.drugId), msg: x.summary || x.advice || "", cites: x.citations || [] });
      });
    }
    if (state.userProfiles.length && KB.RISK_PROFILES) {
      state.userProfiles.forEach(function (pid) {
        var rp = KB.RISK_PROFILES[pid];
        if (!rp) return;
        alerts.push({ sev: "medium", title: "避雷档案已启用 · " + (rp.label || rp.name || pid), msg: rp.summary || rp.note || "", cites: rp.citations || [] });
      });
    }
    if (!alerts.length) {
      box.innerHTML = '<p class="oss-muted">当前成分与药物组合未触发明确交互或上限告警。</p>';
      return;
    }
    box.innerHTML = alerts.map(function (a) {
      var citeBtn = a.cites && a.cites.length
        ? ' <button type="button" class="oss-doi-chip" data-open-cites="' + esc(a.cites.join(",")) + '" data-cite-title="' + esc(a.title) + '">DOI (' + a.cites.length + ")</button>"
        : "";
      return '<div class="oss-alert ' + esc(a.sev) + '"><strong>' + esc(a.title) + "</strong><div>" + esc(a.msg) + citeBtn + "</div></div>";
    }).join("");
  }

  function runSolve() {
    var out = $("solveOutput");
    if (!out || !state.catalog || typeof SOLVER.solveStack !== "function") return;
    if (!state.targets.length) {
      out.innerHTML = '<p class="oss-muted">请先选择至少 1 种营养素。</p>';
      return;
    }
    var req = {
      targets: state.targets.map(function (t) {
        return { id: t.id, target: t.target, allowForms: t.forms.length ? t.forms.slice() : undefined };
      }),
      userDrugs: state.userDrugs.slice(),
      userProfiles: state.userProfiles.slice(),
      options: {
        bioMode: state.opts.bioMode,
        bStrategy: state.opts.bStrategy,
        storageMode: state.opts.storageMode,
        peopleCount: state.opts.peopleCount,
        excludeCautionForms: state.opts.excludeCautionForms,
        excludePiperine: state.opts.excludePiperine
      }
    };
    state.lastResult = SOLVER.solveStack(state.catalog, null, req);
    state.lastSchedule = typeof KB.buildSchedule === "function"
      ? KB.buildSchedule(state.targets.map(function (t) { return t.id; }), state.opts.scheduleProfile, state.userDrugs)
      : null;
    renderSolveOutput();
    syncPrintHost();
  }

  function renderSolveOutput() {
    var out = $("solveOutput");
    var res = state.lastResult;
    if (!out || !res) return;
    var score = res.stackScore || {};
    var totalScore = Math.max(0, Math.min(100, Number(score.total || 0)));
    var circ = 2 * Math.PI * 48;
    var dashOff = circ * (1 - totalScore / 100);
    var picks = Array.isArray(res.items) ? res.items : [];
    var dims = Array.isArray(score.dimensions) ? score.dimensions : [];
    var dimBars = dims.map(function (d) {
      var v = Number(d.score || 0);
      var maxV = Math.max(1, Number(d.max || 20));
      var pct = Math.max(0, Math.min(100, Math.round((v / maxV) * 100)));
      return '<div class="oss-dim-row" title="' + esc(d.summary || "") + '"><div class="oss-dim-head"><span>' + esc(d.label || d.id) + "</span><strong>" + fmt(v) + " / " + maxV + '</strong></div><div class="oss-bar-track"><div class="oss-bar-fill" style="width:' + pct + '%"></div></div></div>';
    }).join("");

    var metaEl = $("resultFocusMeta");
    if (metaEl) {
      metaEl.textContent = "已生成 " + picks.length + " 瓶定制方案 · 综合评分 " + fmt(totalScore) + " 分（" + (score.grade || "A") + " 级）";
    }
    var banner = '<div class="oss-score-banner">' +
      '<div class="oss-ring-wrap">' +
        '<svg class="oss-ring-svg" viewBox="0 0 120 120" aria-label="综合评分">' +
          '<circle class="oss-ring-bg" cx="60" cy="60" r="48"/>' +
          '<circle class="oss-ring-fg" cx="60" cy="60" r="48" stroke-dasharray="' + circ.toFixed(1) + '" stroke-dashoffset="' + dashOff.toFixed(1) + '"/>' +
          '<text x="60" y="58" text-anchor="middle" class="oss-ring-num">' + fmt(totalScore) + '</text>' +
          '<text x="60" y="76" text-anchor="middle" class="oss-ring-grade">' + esc(score.grade || "A") + ' 级 · ' + picks.length + ' 瓶</text>' +
        '</svg>' +
        '<span class="oss-meta-text">参考指数 ' + fmt(res.totalMonthly || 0) + ' pts · ' + fmt(res.solveMs || 0) + ' ms</span>' +
      '</div>' +
      '<div class="oss-dims-grid">' + dimBars + '</div>' +
    '</div>';

    var ligHtml = "";
    var ligList = Array.isArray(res.ligandBreakdown) ? res.ligandBreakdown : [];
    if (ligList.length) {
      var rows = ligList.map(function (b) {
        return "<li>" + esc(b.note || (b.sourceTitle + " 自动贡献 " + fmt(b.amountPerDay || 0))) + "</li>";
      }).join("");
      ligHtml = '<div class="oss-alert info"><strong>跨配体透明算账</strong><ul style="margin:6px 0 0 18px;padding:0">' + rows + "</ul></div>";
    }

    var warnHtml = (res.warnings || []).concat(res.profileAlerts || []).map(function (w) {
      var text = typeof w === "string" ? w : (w.message || w.summary || w.title || JSON.stringify(w));
      return '<div class="oss-alert medium">' + esc(text) + "</div>";
    }).join("");

    var cards = '<div class="oss-result-grid">' + picks.map(function (p) {
      var stg = p.storageAdvice && p.storageAdvice.badge ? '<span class="oss-meta-text">' + esc(p.storageAdvice.badge) + "</span>" : "";
      var cov = Array.isArray(p.coveredNutrients) ? p.coveredNutrients : [];
      var doses = cov.map(function (cn) {
        var nm = cn.name || (nutInfo(cn.id) && nutInfo(cn.id).name) || cn.id;
        var amt = cn.dailyBioAmt || cn.dailyLabelAmt || cn.dailyAmount || 0;
        var u = cn.unit || (nutInfo(cn.id) && nutInfo(cn.id).unit) || "mg";
        return nm + " " + fmt(amt) + " " + u + (cn.form ? " (" + cn.form + ")" : "");
      }).join(" · ");
      return '<div class="oss-pick-card">' +
        '<div class="oss-target-head"><strong>' + esc(p.title || p.spId) + "</strong>" + stg + "</div>" +
        '<div class="oss-muted">' + esc(p.doseScheduleText || ("每日 " + fmt(p.dailyUnits || 1) + " 单位")) + " · 90 天约 " + esc(fmt(p.packs90d || 1)) + " 瓶 · 开盖约 " + esc(fmt(p.openDays || 0)) + " 天</div>" +
        '<div>' + esc(doses) + "</div>" +
      "</div>";
    }).join("") + "</div>";

    var schedHtml = "";
    if (state.lastSchedule && Array.isArray(state.lastSchedule.slots)) {
      var slots = state.lastSchedule.slots.filter(function (s) { return s.items && s.items.length; });
      schedHtml = '<div class="oss-circadian-bar">' + slots.map(function (s) {
        var phase = /bed|night|睡前/.test(s.id + s.label) ? "night" : (/dinner|晚/.test(s.id + s.label) ? "evening" : "day");
        var timeHint = s.timeHint ? " · " + s.timeHint : "";
        return '<div class="oss-sched-slot" data-phase="' + phase + '"><strong>' + esc(s.label) + esc(timeHint) + '</strong><ul style="margin:6px 0 0 16px;padding:0">' +
          s.items.map(function (it) { return "<li>" + esc(it.name || it.id) + "</li>"; }).join("") +
        "</ul></div>";
      }).join("") + "</div>";
    }

    out.innerHTML = banner + ligHtml + warnHtml + cards + schedHtml;
  }

  function syncPrintHost() {
    var host = $("ossPrintHost");
    if (!host) return;
    var slots = (state.lastSchedule && state.lastSchedule.slots || []).filter(function (s) { return s.items && s.items.length; });
    host.innerHTML = "<h2>循证营养素每日排班核对单</h2>" +
      "<p>生成日期：" + esc(new Date().toLocaleDateString("zh-CN")) + " · 服用人数：" + esc(state.opts.peopleCount) + " 人</p>" +
      slots.map(function (s) {
        return "<h4>" + esc(s.label) + "（" + esc(s.timeHint || "") + "）</h4><ul>" +
          s.items.map(function (it) { return "<li>" + esc(it.name || it.id) + "</li>"; }).join("") + "</ul>";
      }).join("") +
      "<p><small>免责声明：本核对单仅供个人营养素标签整理与科普参考，不构成医疗建议。</small></p>";
  }

  function exportCanvasPng() {
    if (!state.lastSchedule) { toast("请先求解生成排班后再导出图卡"); return; }
    var c = document.createElement("canvas");
    var slots = (state.lastSchedule.slots || []).filter(function (s) { return s.items && s.items.length; });
    c.width = 900;
    c.height = 220 + slots.length * 88;
    var ctx = c.getContext("2d");
    if (!ctx) { toast("当前浏览器不支持 Canvas 导出"); return; }
    ctx.fillStyle = "#09090b";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#fafafa";
    ctx.font = "bold 28px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("每日营养素排班卡 · " + state.lastSchedule.profileName, 40, 56);
    ctx.fillStyle = "#a1a1aa";
    ctx.font = "15px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("纯浏览器本地生成 · 零数据上传 · 服用人数 " + state.opts.peopleCount + " 人", 40, 86);
    var y = 128;
    slots.forEach(function (s) {
      ctx.fillStyle = "#141417";
      ctx.fillRect(40, y, 820, 72);
      ctx.fillStyle = "#22c55e";
      ctx.fillRect(40, y, 4, 72);
      ctx.fillStyle = "#fafafa";
      ctx.font = "bold 17px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(s.label + " (" + (s.timeHint || "") + ")", 56, y + 28);
      ctx.fillStyle = "#a1a1aa";
      ctx.font = "15px -apple-system, BlinkMacSystemFont, sans-serif";
      ctx.fillText(s.items.map(function (i) { return i.name || i.id; }).join("  ·  ").slice(0, 70), 56, y + 54);
      y += 84;
    });
    ctx.fillStyle = "#71717a";
    ctx.font = "13px -apple-system, BlinkMacSystemFont, sans-serif";
    ctx.fillText("免责声明：膳食营养素不能代替药物，本图仅作个人标签排班参考。", 40, c.height - 28);
    var a = document.createElement("a");
    a.download = "supplement-schedule.png";
    a.href = c.toDataURL("image/png");
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    toast("已导出 supplement-schedule.png");
  }

  function renderLaddersAndWiki() {
    var lBox = $("ladderList");
    if (lBox && KB.formLadders) {
      var lq = state.ladderQ.trim().toLowerCase();
      var keys = Object.keys(KB.formLadders).filter(function (k) {
        if (!lq) return true;
        var nm = (nutInfo(k) && nutInfo(k).name) || k;
        return (k + " " + nm + " " + JSON.stringify(KB.formLadders[k])).toLowerCase().indexOf(lq) !== -1;
      });
      var tierWidth = { preferred: 96, good: 78, standard: 56, caution: 24 };
      lBox.innerHTML = keys.map(function (k) {
        var nm = (nutInfo(k) && nutInfo(k).name) || k;
        var rows = KB.formLadders[k].map(function (f) {
          var w = tierWidth[f.tier] || 60;
          return '<div class="oss-ladder-item">' +
            '<div class="oss-ladder-top"><strong>' + esc(f.name || f.formId) + '</strong><span class="oss-meta-text">' + esc(f.absorption || f.bioNote || "") + "</span></div>" +
            '<div class="oss-bar-track"><div class="oss-bar-fill" style="width:' + w + '%"></div></div>' +
          "</div>";
        }).join("");
        return '<div class="oss-ladder-card"><strong>' + esc(nm) + "</strong>" + rows + "</div>";
      }).join("");
    }
    var wBox = $("wikiList");
    if (wBox && state.metaDb) {
      var wq = state.wikiQ.trim().toLowerCase();
      var list = state.metaDb.nutrients.filter(function (n) {
        if (!wq) return true;
        return ([n.id, n.name, n.en].concat(n.aliases || [])).join(" ").toLowerCase().indexOf(wq) !== -1;
      }).slice(0, wq ? 171 : 60);
      wBox.innerHTML = list.map(function (n) {
        var kn = kbNut(n.id) || {};
        var fStr = (n.forms || []).slice(0, 4).map(function (f) { return f.id; }).join(" / ");
        return '<div class="oss-wiki-card"><strong>' + esc(n.name) + '</strong> <small class="oss-muted">' + esc(n.en) + "</small>" +
          '<p class="oss-muted" style="margin:6px 0">' + esc(kn.summary || ("常见参考剂量 " + fmt(n.minDose) + "–" + fmt(n.maxDose) + " " + n.unit + "/日")) + "</p>" +
          '<div>主要形态：' + esc(fStr || "标准形态") + "</div></div>";
      }).join("");
    }
  }

  function renderDois() {
    var box = $("doiList");
    var note = $("doiCountNote");
    if (!box || !KB.CITATIONS) return;
    var all = Object.keys(KB.CITATIONS).map(function (k) { return KB.CITATIONS[k]; });
    var q = state.doiQ.trim().toLowerCase();
    var filtered = all.filter(function (c) {
      if (!q) return true;
      return [c.id, c.doi, c.title, c.authors, c.journal, c.year, c.summary, c.impactNote].join(" ").toLowerCase().indexOf(q) !== -1;
    });
    if (note) note.textContent = "共 " + all.length + " 篇 Crossref 实测 HTTP 200 · 显示 " + filtered.length + " 篇";
    box.innerHTML = filtered.map(function (c) {
      var url = "https://doi.org/" + encodeURIComponent(c.doi || "").replace(/%2F/gi, "/");
      return '<div class="oss-doi-item">' +
        '<div><strong>' + esc(c.title) + "</strong></div>" +
        '<div class="oss-doi-meta">' + esc(c.authors) + " · " + esc(c.journal) + " (" + esc(c.year) + ') · <a href="' + url + '" target="_blank" rel="noopener">DOI: ' + esc(c.doi) + "</a></div>" +
        '<div style="margin-top:6px;font-size:0.875rem">' + esc(c.summary || c.impactNote || "") + "</div>" +
      "</div>";
    }).join("");
  }

  function openModal(title, html) {
    $("ossModalTitle").textContent = title;
    $("ossModalBody").innerHTML = html;
    $("ossModal").hidden = false;
  }
  function closeModal() { $("ossModal").hidden = true; }

  function openCitesModal(title, ids) {
    var html = ids.map(function (id) {
      var c = KB.CITATIONS && KB.CITATIONS[id];
      if (!c) return "";
      var url = "https://doi.org/" + encodeURIComponent(c.doi || "").replace(/%2F/gi, "/");
      return '<div class="oss-doi-item" style="margin-bottom:10px"><strong>' + esc(c.title) + '</strong><div class="oss-doi-meta">' +
        esc(c.authors) + " · " + esc(c.journal) + " (" + esc(c.year) + ') · <a href="' + url + '" target="_blank" rel="noopener">' + esc(c.doi) + "</a></div>" +
        '<p style="margin:6px 0 0">' + esc(c.summary || "") + "</p></div>";
    }).join("") || "<p>暂无关联文献</p>";
    openModal(title + " · DOI 核验", html);
  }

  function openFridgeGuide() {
    var g = KB.STORAGE_GUIDE || KB.storageGuide || {};
    var groups = Array.isArray(g.groups) ? g.groups : [];
    var html = '<p class="oss-muted">' + esc(g.summary || "并非所有补剂都适合放冰箱：吸潮敏感的粉剂或胶囊（如 NAC、B 族、矿物质）频繁进出冰箱易冷凝结露加速降解。") + "</p>" +
      groups.map(function (gr) {
        var links = (gr.citations || []).map(function (cid) {
          var c = KB.CITATIONS && KB.CITATIONS[cid];
          if (!c) return "";
          return '<a class="oss-doi-chip" href="https://doi.org/' + esc(c.doi) + '" target="_blank" rel="noopener">DOI: ' + esc(c.doi) + "</a>";
        }).join(" ");
        return '<div class="oss-doi-item" style="margin-top:10px"><strong>' + esc(gr.title || gr.label || "") + '</strong><p style="margin:6px 0">' + esc(gr.advice || gr.detail || "") + "</p><div>" + links + "</div></div>";
      }).join("");
    openModal("循证开盖保鲜与冰箱保存指南", html);
  }

  function setResultFocus(on, shouldScroll) {
    state.resultFocus = Boolean(on);
    var pane = $("pane-studio");
    if (pane) pane.classList.toggle("is-result-focus", state.resultFocus);
    var tog = $("btnToggleFocus");
    if (tog) tog.textContent = state.resultFocus ? "同页对照展示" : "居中展开查看";
    if (shouldScroll) {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  function bindEvents() {
    var jumpBtn = $("btnJumpSolve");
    if (jumpBtn) {
      jumpBtn.addEventListener("click", function () {
        setResultFocus(true, true);
      });
    }
    var backBtn = $("btnBackToEdit");
    if (backBtn) {
      backBtn.addEventListener("click", function () {
        setResultFocus(false, true);
      });
    }
    var toggleBtn = $("btnToggleFocus");
    if (toggleBtn) {
      toggleBtn.addEventListener("click", function () {
        setResultFocus(!state.resultFocus, true);
      });
    }

    document.addEventListener("click", function (ev) {
      var t = ev.target.closest("button, [data-close-modal]");
      if (!t) return;
      if (t.dataset.closeModal) { closeModal(); return; }
      if (t.dataset.tab) {
        state.activeTab = t.dataset.tab;
        document.querySelectorAll(".oss-tab").forEach(function (b) {
          var on = b.dataset.tab === state.activeTab;
          b.classList.toggle("active", on);
          b.setAttribute("aria-selected", on ? "true" : "false");
        });
        document.querySelectorAll(".oss-pane").forEach(function (p) {
          p.classList.toggle("active", p.id === "pane-" + state.activeTab);
        });
        window.scrollTo(0, 0);
        return;
      }
      if (t.dataset.pcat) { state.presetCat = t.dataset.pcat; renderPresets(); return; }
      if (t.dataset.preset) {
        var pr = (KB.presets || []).find(function (p) { return p.id === t.dataset.preset; });
        if (pr && Array.isArray(pr.targets)) {
          state.activePreset = pr.id;
          state.targets = pr.targets.map(function (x) {
            return { id: x.id, target: Number(x.target), forms: x.formPref ? [x.formPref] : [] };
          }).filter(function (x) { return Boolean(nutInfo(x.id)); });
          renderPresets(); renderNutPicker(); renderTargets(); renderSafetyAlerts(); runSolve();
          setResultFocus(true, true);
          toast("已生成「" + pr.name + "」居中方案");
        }
        return;
      }
      if (t.dataset.ncat) { state.nutCat = t.dataset.ncat; renderNutPicker(); return; }
      if (t.dataset.toggleNut) {
        var nid = t.dataset.toggleNut;
        var idx = state.targets.findIndex(function (x) { return x.id === nid; });
        if (idx !== -1) state.targets.splice(idx, 1);
        else {
          var meta = nutInfo(nid);
          if (meta) state.targets.push({ id: nid, target: Number(meta.defaultDose || 100), forms: [] });
        }
        renderNutPicker(); renderTargets(); renderSafetyAlerts();
        return;
      }
      if (t.dataset.removeNut) {
        state.targets = state.targets.filter(function (x) { return x.id !== t.dataset.removeNut; });
        renderNutPicker(); renderTargets(); renderSafetyAlerts();
        return;
      }
      if (t.dataset.formAny) {
        var ft = state.targets.find(function (x) { return x.id === t.dataset.formAny; });
        if (ft) { ft.forms = []; renderTargets(); renderSafetyAlerts(); }
        return;
      }
      if (t.dataset.formId) {
        var ft2 = state.targets.find(function (x) { return x.id === t.dataset.formId; });
        if (ft2) {
          var fv = t.dataset.formVal;
          var pos = ft2.forms.indexOf(fv);
          if (pos === -1) ft2.forms.push(fv); else ft2.forms.splice(pos, 1);
          renderTargets(); renderSafetyAlerts();
        }
        return;
      }
      if (t.dataset.risk) {
        var rk = t.dataset.risk;
        var ri = state.userProfiles.indexOf(rk);
        if (ri === -1) state.userProfiles.push(rk); else state.userProfiles.splice(ri, 1);
        renderRisksAndDrugs();
        return;
      }
      if (t.dataset.drug) {
        var dk = t.dataset.drug;
        var di = state.userDrugs.indexOf(dk);
        if (di === -1) state.userDrugs.push(dk); else state.userDrugs.splice(di, 1);
        renderRisksAndDrugs();
        return;
      }
      if (t.dataset.openCites) {
        openCitesModal(t.dataset.citeTitle || "循证文献", t.dataset.openCites.split(",").filter(Boolean));
        return;
      }
      if (t.dataset.openLadder) {
        var lid = t.dataset.openLadder;
        var rows = (KB.formLadders && KB.formLadders[lid]) || [];
        openModal(((nutInfo(lid) && nutInfo(lid).name) || lid) + " · 形态天梯", rows.map(function (r) {
          return '<div class="oss-doi-item" style="margin-bottom:8px"><strong>' + esc(r.name || r.formId) + "</strong><div>" + esc(r.absorption || "") + " · " + esc(r.giNote || r.note || "") + "</div></div>";
        }).join(""));
      }
    });

    document.addEventListener("input", function (ev) {
      var el = ev.target;
      if (el.id === "nutSearch") { state.nutQ = el.value; renderNutPicker(); return; }
      if (el.id === "drugSearch") { state.drugQ = el.value; renderRisksAndDrugs(); return; }
      if (el.id === "ladderSearch") { state.ladderQ = el.value; renderLaddersAndWiki(); return; }
      if (el.id === "wikiSearch") { state.wikiQ = el.value; renderLaddersAndWiki(); return; }
      if (el.id === "doiSearch") { state.doiQ = el.value; renderDois(); return; }
      if (el.dataset.doseNum || el.dataset.doseRange) {
        var id = el.dataset.doseNum || el.dataset.doseRange;
        var val = Number(el.value);
        var tg = state.targets.find(function (x) { return x.id === id; });
        if (tg && Number.isFinite(val) && val > 0) {
          tg.target = val;
          var peer = document.querySelector(el.dataset.doseNum ? '[data-dose-range="' + id + '"]' : '[data-dose-num="' + id + '"]');
          if (peer) peer.value = fmt(val);
          var ulBox = $("ul_" + id);
          if (ulBox) ulBox.innerHTML = ulHintHtml(tg);
          renderSafetyAlerts();
        }
      }
    });

    $("btnTheme").addEventListener("click", function () {
      var cur = document.documentElement.getAttribute("data-theme") || "dark";
      var next = cur === "dark" ? "light" : "dark";
      document.documentElement.setAttribute("data-theme", next);
      $("btnTheme").textContent = next === "dark" ? "浅色" : "深色";
    });
    $("btnFridgeGuide").addEventListener("click", openFridgeGuide);
    $("btnSolve").addEventListener("click", function () {
      runSolve();
      setResultFocus(true, true);
    });
    $("btnPplMinus").addEventListener("click", function () {
      state.opts.peopleCount = Math.max(1, state.opts.peopleCount - 1);
      $("optPeople").value = String(state.opts.peopleCount);
    });
    $("btnPplPlus").addEventListener("click", function () {
      state.opts.peopleCount += 1;
      $("optPeople").value = String(state.opts.peopleCount);
    });
    $("optPeople").addEventListener("change", function (e) {
      var n = Math.floor(Number(e.target.value));
      state.opts.peopleCount = Number.isFinite(n) && n >= 1 ? n : 1;
      e.target.value = String(state.opts.peopleCount);
    });
    $("optBioMode").addEventListener("change", function (e) { state.opts.bioMode = e.target.value; });
    $("optBStrategy").addEventListener("change", function (e) { state.opts.bStrategy = e.target.value; });
    $("optStorage").addEventListener("change", function (e) { state.opts.storageMode = e.target.value; });
    $("optNoCaution").addEventListener("change", function (e) { state.opts.excludeCautionForms = e.target.checked; });
    $("optNoPip").addEventListener("change", function (e) { state.opts.excludePiperine = e.target.checked; });
    $("optScheduleProfile").addEventListener("change", function (e) {
      state.opts.scheduleProfile = e.target.value;
      if (state.lastResult) runSolve();
    });
    $("btnExportPng").addEventListener("click", exportCanvasPng);
    $("btnPrint").addEventListener("click", function () { syncPrintHost(); window.print(); });
    $("btnShareUrl").addEventListener("click", function () {
      var url = window.location.origin + window.location.pathname + encodeShare();
      window.location.hash = encodeShare();
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(url).then(function () { toast("已复制脱敏链接（不含药物与避雷档案）"); });
      } else {
        toast("已更新地址栏脱敏分享链接");
      }
    });
    $("btnDownloadTemplate").addEventListener("click", function () {
      var blob = new Blob([JSON.stringify(state.catalog, null, 2)], { type: "application/json" });
      var a = document.createElement("a");
      a.download = "my_supplement_catalog.json";
      a.href = URL.createObjectURL(blob);
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      toast("已导出标准产品池 JSON 模板");
    });
    $("btnImportJson").addEventListener("click", function () { $("fileImportJson").click(); });
    $("fileImportJson").addEventListener("change", function (e) {
      var file = e.target.files && e.target.files[0];
      if (!file) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var parsed = JSON.parse(String(reader.result || ""));
          if (!parsed || typeof parsed.skus !== "object") throw new Error("缺少 skus 对象");
          state.catalog = { nutrients: state.metaDb.nutrients, skus: parsed.skus };
          $("catalogBadge").textContent = "已导入：" + file.name;
          runSolve();
          toast("已载入自定义产品池（仅本地计算）");
        } catch (err) {
          toast("JSON 格式无效：" + err.message);
        }
      };
      reader.readAsText(file, "utf-8");
    });
  }

  async function boot() {
    bindEvents();
    try {
      var resp = await Promise.all([
        fetch("./data/nutrients_meta.json").then(function (r) { return r.json(); }),
        fetch("./data/demo_catalog.json").then(function (r) { return r.json(); })
      ]);
      state.metaDb = resp[0];
      state.catalog = { nutrients: resp[0].nutrients, skus: resp[1].skus };
      applyHashShare();
      renderPresets();
      renderNutPicker();
      renderTargets();
      renderRisksAndDrugs();
      renderLaddersAndWiki();
      renderDois();
      runSolve();
    } catch (e) {
      $("solveOutput").innerHTML = '<div class="oss-alert high">加载本地数据失败（请通过 GitHub Pages 或本地 HTTP 服务访问）：' + esc(e.message) + "</div>";
    }
  }

  boot();
})();
