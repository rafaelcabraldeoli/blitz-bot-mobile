(function () {
  const BB = window.BlitzBot;
  if (!BB || !BB.active) return;

  // =========================================================================
  // UTILITÁRIOS, PERSISTÊNCIA E AUTENTICAÇÃO
  // =========================================================================
  BB.sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  BB.playBeep = (freq = 2100, duration = 0.2) => {
    try {
      const audioCtx = new (window.AudioContext || window.webkitAudioContext)();
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.type = "sine";
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.1, audioCtx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
      osc.start();
      osc.stop(audioCtx.currentTime + duration);
    } catch (e) {}
  };

  BB.formatTs = (ts) => {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    const ss = String(d.getSeconds()).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const mo = String(d.getMonth() + 1).padStart(2, "0");
    return {
      ts,
      hh,
      mm,
      ss,
      secondNum: d.getSeconds(),
      hourMin: `${hh}:${mm}`,
      dateStr: `${dd}/${mo}`,
      timeStr: `${hh}:${mm}:${ss}`
    };
  };

  BB.getSpinFingerprint = (spin) => {
    if (!spin) return "";
    if (spin.id && !String(spin.id).startsWith("live_")) return `ID_${spin.id}`;
    if (spin.ts && spin.ts > 0) {
      const bucket25s = Math.round(spin.ts / 25000);
      return `B${bucket25s}_${spin.color}${spin.num}`;
    }
    return `${spin.color}${spin.num}`;
  };

  BB.mapServerColor = (c, roll) => {
    const n = Number(roll);
    if (roll !== undefined && roll !== null && roll !== "" && !isNaN(n) && n >= 0 && n <= 14) {
      if (n === 0) return "B";
      if (n >= 1 && n <= 7) return "A";
      return "P";
    }
    if (c === 1 || c === "red" || c === "yellow" || c === "A") return "A";
    if (c === 2 || c === "black" || c === "P") return "P";
    if (c === 0 || c === "white" || c === "B") return "B";
    return "";
  };

  BB.shiftMinuteStr = (hh, mm, deltaMin) => {
    const base = new Date(2026, 0, 1, Number(hh), Number(mm) + deltaMin, 0);
    const nHH = String(base.getHours()).padStart(2, "0");
    const nMM = String(base.getMinutes()).padStart(2, "0");
    return { hh: nHH, mm: nMM, hourMin: `${nHH}:${nMM}` };
  };

  BB.getStampedHistory = () => {
    if (BB.officialBlitzList.length > 0) return BB.officialBlitzList;

    const boxes = document.querySelectorAll(".roulette-previous .entries.main .entry .sm-box");
    if (!boxes || boxes.length === 0) return [];

    const domList = [];
    for (let i = 0; i < Math.min(boxes.length, 20); i++) {
      const box = boxes[i];
      const numEl = box.querySelector(".number");
      let rawNum = numEl ? numEl.textContent.trim() : "";
      let color = "";

      if (rawNum !== "" && !isNaN(Number(rawNum))) {
        color = BB.mapServerColor(null, Number(rawNum));
      } else {
        if (box.classList.contains("red") || box.classList.contains("yellow")) color = "A";
        else if (box.classList.contains("black")) color = "P";
        else if (box.classList.contains("white") || box.querySelector("svg")) color = "B";
      }

      let num = rawNum || (color === "B" ? "0" : "");
      if (color === "B" && !num) num = "0";
      if (color) {
        domList.push({
          id: "",
          color,
          num,
          ts: 0,
          hh: "",
          mm: "",
          secondNum: -1,
          hourMin: "--:--",
          dateStr: "--/--",
          timeStr: ""
        });
      }
    }
    return domList;
  };

  BB.getNextSlotInfo = (stampedHistory) => {
    if (!stampedHistory || stampedHistory.length === 0) return null;
    const latest = stampedHistory[0];
    if (!latest.hh || !latest.mm) return null;
    if (latest.secondNum >= 31) return BB.shiftMinuteStr(latest.hh, latest.mm, 1);
    return { hh: latest.hh, mm: latest.mm, hourMin: latest.hourMin };
  };

  BB.saveState = () => {
    const toPersist = { ...BB.state };
    try {
      localStorage.setItem("blitzBotStateBackup", JSON.stringify(toPersist));
    } catch (e) {}
    chrome.storage.local.set({ blitzBotState: toPersist });
  };

  BB.saveSessionStats = () => {
    const curProfit = Math.round((Number(BB.session.profit) || 0) * 100) / 100;
    const curPeak = Math.max(0, Math.round((Number(BB.session.peakProfit) || 0) * 100) / 100, curProfit);
    BB.session.peakProfit = curPeak;

    const payload = {
      profit: curProfit,
      peakProfit: curPeak,
      wins: Number(BB.session.wins) || 0,
      losses: Number(BB.session.losses) || 0
    };
    try {
      localStorage.setItem("blitzBotSessionStatsBackup", JSON.stringify(payload));
    } catch (e) {}
    chrome.storage.local.set({ blitzBotSessionStats: payload });
  };

  BB.loadSessionStats = (savedStats) => {
    let src = savedStats || null;
    if (!src) {
      try {
        const raw = localStorage.getItem("blitzBotSessionStatsBackup");
        if (raw) src = JSON.parse(raw);
      } catch (e) {}
    }
    if (src && typeof src === "object") {
      BB.session.profit = Math.round((Number(src.profit) || 0) * 100) / 100;
      BB.session.peakProfit = Math.max(0, Math.round((Number(src.peakProfit) || 0) * 100) / 100, BB.session.profit);
      BB.session.wins = Number(src.wins) || 0;
      BB.session.losses = Number(src.losses) || 0;
    }
  };

  BB.saveBetHistoryLogs = () => {
    try {
      localStorage.setItem("blitzBotBetLogsBackup", JSON.stringify(BB.betHistoryLogs.slice(0, 300)));
    } catch (e) {}
    chrome.storage.local.set({ blitzBotBetLogs: BB.betHistoryLogs.slice(0, 300) });
  };

  BB.recordBetLog = (entry) => {
    BB.betHistoryLogs.unshift({
      id: Date.now() + Math.floor(Math.random() * 10000),
      ts: Date.now(),
      ...entry
    });
    if (BB.betHistoryLogs.length > 300) BB.betHistoryLogs.length = 300;
    BB.saveBetHistoryLogs();
    if (BB.betLogsModalOpen && typeof BB.renderBetLogsModal === "function") {
      BB.renderBetLogsModal();
    }
  };

  BB.mergeOfficialRecords = (rawList) => {
    if (!Array.isArray(rawList) || rawList.length === 0) return;

    const mapById = new Map();
    BB.officialBlitzList.forEach(item => {
      if (String(item.id).startsWith("live_")) return;
      const key = item.id ? String(item.id) : `${Math.floor(item.ts / 1000)}_${item.num}`;
      mapById.set(key, item);
    });

    let addedOrUpdated = false;

    rawList.forEach(r => {
      if (!r || String(r.id || "").startsWith("live_")) return;
      const color = BB.mapServerColor(r.color, r.roll);
      const num = String(r.roll);
      if (!color || !r.ts) return;

      const key = r.id ? String(r.id) : `${Math.floor(r.ts / 1000)}_${num}`;
      if (!mapById.has(key)) {
        for (const val of mapById.values()) {
          if (val.num === num && Math.abs(val.ts - r.ts) < 12000) return;
        }
        const formatted = BB.formatTs(r.ts);
        mapById.set(key, { id: key, num, color, ...formatted });
        addedOrUpdated = true;
      }
    });

    if (addedOrUpdated) {
      const merged = Array.from(mapById.values());
      merged.sort((a, b) => b.ts - a.ts);
      if (merged.length > 600) merged.length = 600;
      BB.officialBlitzList = merged;

      if (typeof BB.computeRealtimeBlitzPatterns === "function") {
        BB.computeRealtimeBlitzPatterns(BB.officialBlitzList);
        if (typeof BB.renderAlgoritmoCardUI === "function") BB.renderAlgoritmoCardUI();
        if (typeof BB.renderAlgoritmo2CardUI === "function") BB.renderAlgoritmo2CardUI();
      }

      if (BB.historyModalOpen && typeof BB.render600HistoryGrid === "function") {
        BB.render600HistoryGrid();
      }

      const now = Date.now();
      if (now - BB.lastStorageSaveMs > 4000) {
        BB.lastStorageSaveMs = now;
        const compact = BB.officialBlitzList.slice(0, 600).map(x => ({
          id: x.id,
          roll: Number(x.num),
          color: x.color,
          ts: x.ts
        }));
        chrome.storage.local.set({ blitzSaved600History: compact });
      }
    }
  };

  window.addEventListener("message", (event) => {
    if (!event || !event.data) return;
    if (event.data.type === "BLITZ_OFFICIAL_HISTORY_LIST") {
      BB.mergeOfficialRecords(event.data.records);
    } else if (event.data.type === "BLITZ_OFFICIAL_PATTERNS_SYNC" && typeof BB.applyOfficialBlitzPatterns === "function") {
      BB.applyOfficialBlitzPatterns(event.data.patterns);
      if (typeof BB.renderAlgoritmo2CardUI === "function") BB.renderAlgoritmo2CardUI();
    }
  });

  BB.directPollLatestRecords = async () => {
    const urls = [
      "/api/singleplayer-originals/originals/roulette_games/recent/history/1",
      "/api/roulette_games/recent/history?page=1"
    ];
    for (const u of urls) {
      try {
        const resp = await fetch(u, { credentials: "include" });
        if (!resp.ok) continue;
        const json = await resp.json();
        const rawArr = Array.isArray(json) ? json : (json?.records || json?.games || json?.data || []);
        if (Array.isArray(rawArr) && rawArr.length > 0) {
          const mapped = rawArr.map(g => {
            const iso = g.created_at || g.createdAt || g.rolled_at || g.started_at || g.updated_at;
            const ts = typeof iso === "number" ? iso : Date.parse(iso);
            if (!ts || isNaN(ts)) return null;
            return { id: g.id ? String(g.id) : `${ts}_${g.roll}`, roll: Number(g.roll), color: g.color, ts };
          }).filter(Boolean);
          if (mapped.length > 0) {
            BB.mergeOfficialRecords(mapped);
            break;
          }
        }
      } catch (e) {}
    }
  };

  BB.computeNextStartTimestampMs = (timeStr) => {
    const raw = String(timeStr || "").trim();
    const m = raw.match(/^(\d{1,2}):(\d{2})$/);
    if (!m) return 0;
    const hh = Math.min(23, Math.max(0, parseInt(m[1], 10)));
    const mm = Math.min(59, Math.max(0, parseInt(m[2], 10)));

    const now = new Date();
    const target = new Date(now.getFullYear(), now.getMonth(), now.getDate(), hh, mm, 0, 0);
    if (target.getTime() <= now.getTime()) target.setDate(target.getDate() + 1);
    return target.getTime();
  };

  BB.parseRestartDelayMs = (valStr) => {
    const raw = String(valStr || "").trim();
    if (!raw || raw === "0") return 0;
    if (raw.includes(":")) {
      const parts = raw.split(":");
      const h = Math.max(0, parseInt(parts[0], 10) || 0);
      const m = Math.max(0, parseInt(parts[1], 10) || 0);
      return ((h * 60) + m) * 60 * 1000;
    }
    const num = parseFloat(raw.replace(",", "."));
    if (isNaN(num) || num <= 0) return 0;
    return Math.round(num * 3600 * 1000);
  };

  BB.formatCountdownMs = (ms) => {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const hh = String(Math.floor(totalSec / 3600)).padStart(2, "0");
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
    const ss = String(totalSec % 60).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  };

  BB.evaluateAuth = (res) => {
    const now = Date.now();
    const lastSync = res.ft_auth_last_sync || 0;
    const expiresAt = Number(res.ft_auth_expires_at) || 0;
    const isFresh = BB.isMobileScript
      ? (expiresAt > 0 ? now < expiresAt : (now - lastSync) < (24 * 60 * 60 * 1000))
      : (now - lastSync) < (7 * 86400000);

    if (res.ft_auth_url) BB.auth.panelUrl = res.ft_auth_url;

    if (!lastSync || !isFresh) {
      BB.auth.allowed = false;
      BB.auth.reason = BB.isMobileScript
        ? "1. TOQUE EM 'ABRIR PAINEL FLUSHTIME' E FAÇA LOGIN NA SUA CONTA VIP.\n2. DEPOIS TOQUE NO FAVORITO 'ABRIR BOT' LÁ DENTRO PARA VOLTAR LIBERADO!"
        : "ABRA E FAÇA LOGIN COM SUA CONTA VIP NO PAINEL FLUSHTIME PARA LIBERAR O ROBÔ";
    } else if (!res.ft_auth_allowed) {
      BB.auth.allowed = false;
      BB.auth.reason = "ACESSO EXCLUSIVO PARA CLIENTES VIP FLUSHTIME";
    } else {
      BB.auth.allowed = true;
      BB.auth.user = res.ft_auth_user || "ATIVO";
      BB.auth.reason = "";
    }

    if (!BB.auth.allowed && BB.state.running && typeof BB.forceStopBot === "function") {
      BB.forceStopBot("🔒 ROBÔ BLOQUEADO PELO PAINEL", false);
    }
  };

  // =========================================================================
  // INTERPRETAÇÃO DOS GATILHOS E COMPARTILHAMENTO
  // =========================================================================
  BB.parseComboTokens = (patternStr) => patternStr.toUpperCase().split(/[+,]+/).map(s => s.trim()).filter(Boolean);

  BB.matchComboAtLatest = (historyNewestFirst, tokens) => {
    if (!tokens || tokens.length === 0 || historyNewestFirst.length < tokens.length) return false;
    const len = tokens.length;
    for (let i = 0; i < len; i++) {
      const expected = tokens[i];
      const spin = historyNewestFirst[len - 1 - i];
      if (!spin) return false;
      if (expected === "A" || expected === "P" || expected === "B") {
        if (spin.color !== expected) return false;
      } else {
        if (String(spin.num) !== String(Number(expected))) return false;
      }
    }
    return true;
  };

  BB.matchNumMinTrigger = (historyNewestFirst, nextSlot, patternStr) => {
    if (!historyNewestFirst || historyNewestFirst.length === 0) return false;
    const parts = patternStr.split("+").map(s => s.trim()).filter(Boolean);
    if (parts.length < 2) return false;

    const expectedNum = String(Number(parts[0]));
    if (isNaN(Number(parts[0]))) return false;

    const lastSpin = historyNewestFirst[0];
    if (!lastSpin || String(lastSpin.num) !== expectedNum) return false;

    const minList = parts[1].split(",").map(m => m.trim().padStart(2, "0")).filter(Boolean);
    if (minList.length === 0) return false;

    const candidateMinutes = new Set();
    if (nextSlot && nextSlot.mm) candidateMinutes.add(String(nextSlot.mm).padStart(2, "0"));
    if (lastSpin.mm) candidateMinutes.add(String(lastSpin.mm).padStart(2, "0"));

    for (const cm of candidateMinutes) {
      if (minList.includes(cm)) return true;
    }
    return false;
  };

  BB.matchPatternSlotsTrigger = (historyNewestFirst, patternStr) => {
    if (!historyNewestFirst || historyNewestFirst.length === 0) return false;
    const plusIdx = patternStr.lastIndexOf("+");
    if (plusIdx <= 0) return false;

    const anchorPart = patternStr.slice(0, plusIdx).trim();
    const slotsRaw = patternStr.slice(plusIdx + 1).trim();
    const waitSlots = parseInt(slotsRaw, 10);
    if (!anchorPart || isNaN(waitSlots) || waitSlots < 0 || waitSlots > 250) return false;

    const anchorTokens = anchorPart.toUpperCase().split(",").map(s => s.trim()).filter(Boolean);
    if (anchorTokens.length === 0) return false;

    const oldestNeededIdx = waitSlots + anchorTokens.length - 1;
    if (historyNewestFirst.length <= oldestNeededIdx) return false;

    const len = anchorTokens.length;
    for (let i = 0; i < len; i++) {
      const expected = anchorTokens[i];
      const spinIdx = waitSlots + (len - 1 - i);
      const spin = historyNewestFirst[spinIdx];
      if (!spin) return false;

      if (expected === "A" || expected === "P" || expected === "B") {
        if (spin.color !== expected) return false;
      } else {
        const n = Number(expected);
        if (isNaN(n) || Number(spin.num) !== n) return false;
      }
    }
    return true;
  };

  BB.matchMinComboTrigger = (historyNewestFirst, nextSlot, patternStr) => {
    if (!historyNewestFirst || historyNewestFirst.length === 0) return false;
    const parts = patternStr.toUpperCase().split("+").map(s => s.trim()).filter(Boolean);
    if (parts.length < 2 || parts.length > 3) return false;

    const minList = parts[0].split(",").map(m => m.trim().padStart(2, "0")).filter(Boolean);
    if (minList.length === 0) return false;

    const anchorTokens = parts[1].split(",").map(s => s.trim()).filter(Boolean);
    if (anchorTokens.length === 0) return false;

    const hasSlots = parts.length === 3;
    const waitSlots = hasSlots ? parseInt(parts[2], 10) : 0;
    if (hasSlots && (isNaN(waitSlots) || waitSlots < 0 || waitSlots > 250)) return false;

    const oldestNeededIdx = waitSlots + anchorTokens.length - 1;
    if (historyNewestFirst.length <= oldestNeededIdx) return false;

    const len = anchorTokens.length;
    for (let i = 0; i < len; i++) {
      const expected = anchorTokens[i];
      const spinIdx = waitSlots + (len - 1 - i);
      const spin = historyNewestFirst[spinIdx];
      if (!spin) return false;

      if (expected === "A" || expected === "P" || expected === "B") {
        if (spin.color !== expected) return false;
      } else {
        const n = Number(expected);
        if (isNaN(n) || Number(spin.num) !== n) return false;
      }
    }

    const anchorSpin = historyNewestFirst[waitSlots];
    if (hasSlots) {
      if (anchorSpin && anchorSpin.mm && minList.includes(String(anchorSpin.mm).padStart(2, "0"))) {
        return true;
      }
      return false;
    }

    const candidateMinutes = new Set();
    if (nextSlot && nextSlot.mm) candidateMinutes.add(String(nextSlot.mm).padStart(2, "0"));
    if (anchorSpin && anchorSpin.mm) candidateMinutes.add(String(anchorSpin.mm).padStart(2, "0"));

    for (const cm of candidateMinutes) {
      if (minList.includes(cm)) return true;
    }
    return false;
  };

  BB.resolveFollowLastColor = (historyNewestFirst) => {
    if (!historyNewestFirst || historyNewestFirst.length === 0) return null;
    for (let i = 0; i < Math.min(historyNewestFirst.length, 5); i++) {
      const c = historyNewestFirst[i]?.color;
      if (c === "A" || c === "P") return c;
    }
    return null;
  };

  BB.triggerExists = (type, pattern, target, ignoreId = null) => {
    const normPat = pattern.toUpperCase().replace(/\s+/g, "");
    return BB.state.triggers.some(t =>
      (ignoreId === null || t.id !== ignoreId) &&
      t.type === type &&
      t.pattern.toUpperCase().replace(/\s+/g, "") === normPat &&
      t.target === target
    );
  };

  BB.addTriggerUnique = (type, pattern, target, maxGale = 1) => {
    const normPat = pattern.toUpperCase().replace(/\s+/g, "");
    if (!normPat || BB.triggerExists(type, normPat, target)) return false;
    BB.state.triggers.push({
      id: Date.now() + Math.floor(Math.random() * 100000),
      type,
      pattern: normPat,
      target,
      maxGale,
      active: true
    });
    return true;
  };

  BB.encodeTriggersShareCode = (triggersList) => {
    const valid = (triggersList || []).map(t => ({
      t: t.type,
      p: t.pattern,
      g: t.target,
      m: Number(t.maxGale) || 0
    }));
    const json = JSON.stringify(valid);
    return `BBT1:${btoa(unescape(encodeURIComponent(json)))}`;
  };

  BB.decodeTriggersShareCode = (rawCode) => {
    const cleaned = String(rawCode || "").trim();
    if (!cleaned) return [];
    const payload = cleaned.startsWith("BBT1:") ? cleaned.slice(5).trim() : cleaned;
    try {
      const json = decodeURIComponent(escape(atob(payload)));
      const parsed = JSON.parse(json);
      if (!Array.isArray(parsed)) return [];
      const allowedTypes = new Set(["seq", "combo", "num_slots", "num_min", "min_combo", "min"]);
      const allowedTargets = new Set(["A", "P", "B", "FOLLOW"]);

      return parsed.map(item => {
        const type = String(item.t || item.type || "seq").trim();
        const pattern = String(item.p || item.pattern || "").toUpperCase().replace(/\s+/g, "");
        const target = String(item.g || item.target || "A").toUpperCase().trim();
        const maxGale = Math.min(5, Math.max(0, parseInt(item.m ?? item.maxGale ?? 1, 10) || 0));
        if (!allowedTypes.has(type) || !pattern || !allowedTargets.has(target)) return null;
        return { type, pattern, target, maxGale };
      }).filter(Boolean);
    } catch (e) {
      return [];
    }
  };

  // =========================================================================
  // AÇÕES HUMANAS, APOSTAS E SAQUE PIX
  // =========================================================================
  BB.humanClick = (el) => new Promise((resolve) => {
    if (!el) return resolve(false);
    el.style.pointerEvents = "auto";
    let rect = el.getBoundingClientRect();
    let clickTarget = el;

    if ((rect.width <= 0 || rect.height <= 0) && el.parentElement) {
      let parent = el.parentElement;
      for (let i = 0; i < 3 && parent; i++) {
        const pr = parent.getBoundingClientRect();
        if (pr.width > 0 && pr.height > 0) {
          rect = pr;
          clickTarget = parent;
          break;
        }
        parent = parent.parentElement;
      }
    }

    const x = rect.width > 0 ? (rect.left + rect.width / 2) : 0;
    const y = rect.height > 0 ? (rect.top + rect.height / 2) : 0;
    const base = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0 };

    clickTarget.dispatchEvent(new PointerEvent("pointerdown", { ...base, buttons: 1, pointerId: 1, isPrimary: true }));
    clickTarget.dispatchEvent(new MouseEvent("mousedown", { ...base, buttons: 1 }));
    setTimeout(() => {
      clickTarget.dispatchEvent(new PointerEvent("pointerup", { ...base, buttons: 0, pointerId: 1, isPrimary: true }));
      clickTarget.dispatchEvent(new MouseEvent("mouseup", { ...base, buttons: 0 }));
      if (typeof el.click === "function") el.click();
      if (clickTarget !== el && typeof clickTarget.click === "function") clickTarget.click();
      resolve(true);
    }, 55);
  });

  BB.calculateWithdrawAmount = (baseProfit) => {
    const val = Number(BB.state.withdrawValue) || 0;
    if (BB.state.withdrawMode === "fixed") return Math.floor(val * 100) / 100;
    const pct = Math.min(100, Math.max(0, val));
    return Math.floor(((baseProfit * pct) / 100) * 100) / 100;
  };

  BB.closeCashierModalCleanly = async () => {
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has("modal") || url.searchParams.has("type")) {
        url.searchParams.delete("modal");
        url.searchParams.delete("type");
        window.history.pushState({}, "", url.toString());
        window.dispatchEvent(new PopStateEvent("popstate"));
      }
    } catch (e) {}
  };

  BB.executeAutoWithdrawPix = async (amountToWithdraw) => {
    if (BB.session.isWithdrawing) return false;
    const amount = Math.floor(Number(amountToWithdraw) * 100) / 100;
    if (isNaN(amount) || amount <= 0) {
      BB.updateStatus("⚠️ INFORME UM VALOR DE SAQUE VÁLIDO");
      return false;
    }

    BB.session.isWithdrawing = true;
    try {
      BB.updateStatus(`💸 ABRINDO CAIXA DE SAQUE PIX (R$ ${amount.toFixed(2)})...`);

      const url = new URL(window.location.href);
      if (url.searchParams.get("modal") !== "cashier" || url.searchParams.get("type") !== "fiat_withdrawal") {
        url.searchParams.set("modal", "cashier");
        url.searchParams.set("type", "fiat_withdrawal");
        window.history.pushState({}, "", url.toString());
        window.dispatchEvent(new PopStateEvent("popstate"));
        await BB.sleep(1100);
      }

      for (let attempt = 0; attempt < 12; attempt++) {
        const directAmount = document.querySelector('[data-testid="tx-amount"] input[name="amount"], input[data-testid="amount"], input[name="amount"]');
        if (directAmount && directAmount.getBoundingClientRect().width > 0) break;

        const allEls = Array.from(document.querySelectorAll("div, button, a, li, span"));
        let pixTarget = null;
        for (const el of allEls) {
          if (el.closest("#blitz-bot-panel")) continue;
          const r = el.getBoundingClientRect();
          if (r.width < 40 || r.height < 18 || r.height > 90) continue;
          if ((el.textContent || "").trim() === "Pix") {
            let clickable = el;
            let p = el.parentElement;
            for (let up = 0; up < 4 && p; up++) {
              const pr = p.getBoundingClientRect();
              if (pr.width >= 180 && pr.height >= 34 && pr.height <= 85) clickable = p;
              p = p.parentElement;
            }
            pixTarget = clickable;
            break;
          }
        }

        if (pixTarget) {
          await BB.humanClick(pixTarget);
          await BB.sleep(900);
        } else {
          await BB.sleep(400);
        }
      }

      let quantiaInput = null;
      let quantiaWrapper = null;
      for (let attempt = 0; attempt < 12; attempt++) {
        quantiaInput = document.querySelector('[data-testid="tx-amount"] input[name="amount"], input[data-testid="amount"], input[name="amount"]');
        if (quantiaInput && !quantiaInput.closest("#blitz-bot-panel")) {
          quantiaWrapper = quantiaInput.closest(".input-wrapper") || quantiaInput.closest(".input") || quantiaInput.parentElement;
          const r = (quantiaWrapper || quantiaInput).getBoundingClientRect();
          if (r.width > 0 && r.height > 0) break;
        }
        quantiaInput = null;
        await BB.sleep(350);
      }

      if (!quantiaInput) {
        BB.updateStatus("⚠️ CAMPO QUANTIA (R$) DO SAQUE NÃO ENCONTRADO");
        return false;
      }

      if (quantiaWrapper) {
        await BB.humanClick(quantiaWrapper);
        await BB.sleep(120);
      }
      await BB.humanClick(quantiaInput);
      await BB.sleep(120);

      const valStr = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
      quantiaInput.focus();
      quantiaInput.select();
      document.execCommand("selectAll", false, null);
      document.execCommand("delete", false, null);
      document.execCommand("insertText", false, valStr);

      const lastVal = quantiaInput.value;
      const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
      if (nativeSetter) nativeSetter.call(quantiaInput, valStr);
      else quantiaInput.value = valStr;
      if (quantiaInput._valueTracker) quantiaInput._valueTracker.setValue(lastVal);

      quantiaInput.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: valStr }));
      quantiaInput.dispatchEvent(new Event("change", { bubbles: true }));
      quantiaInput.dispatchEvent(new Event("blur", { bubbles: true }));
      await BB.sleep(550);

      const modalRoot = quantiaInput.closest("[class*='modal'], [role='dialog']") || document.body;
      const sacarBtn = Array.from(modalRoot.querySelectorAll("button")).find(b => {
        if (b.closest("#blitz-bot-panel")) return false;
        const r = b.getBoundingClientRect();
        if (r.width <= 0 || r.height <= 0) return false;
        const txt = (b.textContent || "").trim().toUpperCase();
        return txt === "SACAR" || txt.includes("SACAR");
      });

      if (!sacarBtn) {
        BB.updateStatus("⚠️ BOTÃO SACAR NÃO ENCONTRADO");
        return false;
      }
      if (sacarBtn.disabled) {
        BB.updateStatus(`⚠️ BLITZ BLOQUEOU SAQUE DE R$ ${amount.toFixed(2)} (MÍNIMO R$ 30,00)`);
        return false;
      }

      await BB.humanClick(sacarBtn);
      BB.playBeep(2400, 0.3);
      BB.updateStatus(`💸✅ SAQUE PIX SOLICITADO: R$ ${amount.toFixed(2)}!`);

      setTimeout(() => { BB.closeCashierModalCleanly(); }, 2500);
      return true;
    } finally {
      BB.session.isWithdrawing = false;
    }
  };

  BB.findAmountInput = () => {
    const direct = document.querySelector("#roulette-controller input.input-field, input.input-field");
    return (direct && direct.getBoundingClientRect().width > 0) ? direct : null;
  };

  BB.findColorButton = (colorCode) => {
    const cls = colorCode === "A" ? ".red" : colorCode === "P" ? ".black" : ".white";
    const direct = document.querySelector(`#roulette-controller .double-button-wrapper ${cls}, .double-button-wrapper ${cls}`);
    if (direct) return direct;

    if (colorCode === "A") {
      const yellowAlt = document.querySelector("#roulette-controller .double-button-wrapper .yellow, .double-button-wrapper .yellow");
      if (yellowAlt) return yellowAlt;
    }

    const wrapper = document.querySelector("#roulette-controller .double-button-wrapper, .double-button-wrapper");
    if (!wrapper) return null;
    const btns = Array.from(wrapper.querySelectorAll("button, [role='button'], > div"));
    if (btns.length >= 3) {
      if (colorCode === "A") return btns[0];
      if (colorCode === "B") return btns[1];
      if (colorCode === "P") return btns[2];
    }
    return null;
  };

  BB.findBetActionButton = () => document.querySelector("#roulette-controller .place-bet button, .roulette-bet-cta .place-bet button, .place-bet button");

  BB.fillInputValue = async (input, val) => {
    if (!input) return;
    const valStr = Number(val).toFixed(2);
    const valStrComma = valStr.replace(".", ",");

    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;

    input.focus();
    const prevVal = input.value;
    if (nativeSetter) nativeSetter.call(input, "");
    else input.value = "";
    if (input._valueTracker) input._valueTracker.setValue(prevVal);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await BB.sleep(30);

    input.select();
    document.execCommand("selectAll", false, null);
    document.execCommand("delete", false, null);
    document.execCommand("insertText", false, valStr);

    const lastValue = input.value;
    if (nativeSetter) nativeSetter.call(input, valStr);
    else input.value = valStr;
    if (input._valueTracker) input._valueTracker.setValue(lastValue);

    input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: valStr }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    input.dispatchEvent(new Event("blur", { bubbles: true }));

    await BB.sleep(60);
    if (input.value === "" || input.value === "0.00" || input.value === "0,00") {
      input.focus();
      document.execCommand("selectAll", false, null);
      document.execCommand("insertText", false, valStrComma);
      input.dispatchEvent(new Event("input", { bubbles: true }));
      input.dispatchEvent(new Event("change", { bubbles: true }));
      input.dispatchEvent(new Event("blur", { bubbles: true }));
    }
  };

  BB.getBettingStatus = () => {
    const betBtn = BB.findBetActionButton();
    if (!betBtn) return { open: false, hasEnoughTime: false, waitedOpenDelay: false, elapsedOpenMs: 0 };
    const txt = (betBtn.textContent || "").trim().toLowerCase();
    if (txt.includes("esperando") || txt.includes("girando") || txt.includes("aguarde")) {
      return { open: false, hasEnoughTime: false, waitedOpenDelay: false, elapsedOpenMs: 0 };
    }
    const open = txt.includes("começar") || txt.includes("comecar") || txt.includes("apostar");
    if (!open) return { open: false, hasEnoughTime: false, waitedOpenDelay: false, elapsedOpenMs: 0 };

    const elapsedOpenMs = BB.session.roundOpenedAtMs > 0 ? (Date.now() - BB.session.roundOpenedAtMs) : 2000;
    const waitedOpenDelay = elapsedOpenMs >= 2000;

    let remainingSec = null;
    const timerEl = document.querySelector("#roulette-timer, .progress-bar, .time-left");
    if (timerEl && timerEl.textContent) {
      const m = timerEl.textContent.match(/(\d{1,2})[.,:](\d{1,2})/);
      if (m) remainingSec = parseFloat(`${m[1]}.${m[2]}`);
    }

    const coverActive = document.getElementById("bb-cover-white")?.checked ?? BB.state.coverWhite;
    const minNeededSec = (coverActive && BB.state.betWhiteVal > 0) ? 2.5 : 1.5;
    if (remainingSec !== null && !isNaN(remainingSec)) {
      return { open: true, hasEnoughTime: remainingSec >= minNeededSec, waitedOpenDelay, elapsedOpenMs };
    }

    return { open: true, hasEnoughTime: elapsedOpenMs < 13000, waitedOpenDelay, elapsedOpenMs };
  };

  BB.isBettingOpen = () => BB.getBettingStatus().open;

  BB.executeSingleBetCurrentRound = async (colorCode, amount) => {
    if (!BB.auth.allowed || Number(amount) <= 0) return { ok: false, reason: "VALOR INVÁLIDO" };
    const input = BB.findAmountInput();
    const colorBtn = BB.findColorButton(colorCode);
    const betBtn = BB.findBetActionButton();

    if (!input) return { ok: false, reason: "CAMPO QUANTIA NÃO ENCONTRADO" };
    if (!colorBtn) return { ok: false, reason: `BOTÃO ${colorCode} NÃO ENCONTRADO` };
    if (!betBtn) return { ok: false, reason: "BOTÃO APOSTAR NÃO ENCONTRADO" };

    const txt = (betBtn.textContent || "").trim().toLowerCase();
    if (txt.includes("esperando") || txt.includes("girando") || txt.includes("aguarde")) {
      return { ok: false, reason: "RODADA FECHOU ANTES DA ENTRADA" };
    }

    await BB.humanClick(input);
    await BB.fillInputValue(input, amount);
    await BB.sleep(150);

    const checkBtn = BB.findBetActionButton();
    const checkTxt = (checkBtn?.textContent || "").trim().toLowerCase();
    if (!checkBtn || checkTxt.includes("esperando") || checkTxt.includes("girando") || checkTxt.includes("aguarde")) {
      return { ok: false, reason: "RODADA FECHOU ANTES DA ENTRADA" };
    }

    const targetBtn = BB.findColorButton(colorCode) || colorBtn;
    await BB.humanClick(targetBtn);
    await BB.sleep(170);

    const freshBetBtn = BB.findBetActionButton() || betBtn;
    const finalTxt = (freshBetBtn.textContent || "").trim().toLowerCase();
    if (finalTxt.includes("esperando") || finalTxt.includes("girando") || finalTxt.includes("aguarde")) {
      return { ok: false, reason: "RODADA FECHOU ANTES DA ENTRADA" };
    }

    try {
      freshBetBtn.removeAttribute("disabled");
      freshBetBtn.disabled = false;
    } catch (e) {}

    await BB.humanClick(freshBetBtn);
    BB.playBeep(2100, 0.2);
    return { ok: true, reason: "" };
  };

  BB.placeBets = async (target, galeLevel, triggerLabel = "") => {
    if (!BB.auth.allowed) return { ok: false, cStake: 0, wStake: 0, coveredWhite: false };
    BB.session.isExecuting = true;
    try {
      const mult = Math.pow(BB.state.galeMult, galeLevel);
      const colorStake = Math.round((BB.state.betColorVal * mult) * 100) / 100;
      const whiteStake = Math.round((BB.state.betWhiteVal * mult) * 100) / 100;
      const infTag = BB.state.infinityMode && galeLevel > 0 ? " ∞" : "";
      const patTag = triggerLabel ? ` [${triggerLabel}]` : "";
      const coverWhiteActive = document.getElementById("bb-cover-white")?.checked ?? BB.state.coverWhite;

      if (target === "B") {
        if (!coverWhiteActive) {
          BB.updateStatus(`⚠️ COBERTURA BRANCO DESATIVADA`);
          return { ok: false, cStake: 0, wStake: 0, coveredWhite: false };
        }
        BB.updateStatus(`⚪ BRANCO: R$ ${whiteStake.toFixed(2)} (G${galeLevel}${infTag})${patTag}`);
        const resB = await BB.executeSingleBetCurrentRound("B", whiteStake);
        if (resB.ok) BB.session.lastBetTimestampMs = Date.now();
        BB.updateStatus(resB.ok ? `✅ BRANCO APOSTADO: R$ ${whiteStake.toFixed(2)}${patTag}` : `⚠️ ${resB.reason}`);
        return { ok: resB.ok, cStake: 0, wStake: resB.ok ? whiteStake : 0, coveredWhite: false };
      } else {
        const nomeCor = target === "A" ? "AMARELO" : "PRETO";
        BB.updateStatus(`🎯 ${nomeCor}: R$ ${colorStake.toFixed(2)} (G${galeLevel}${infTag})${patTag}`);
        const resMain = await BB.executeSingleBetCurrentRound(target, colorStake);
        if (!resMain.ok) {
          BB.updateStatus(`⚠️ ${resMain.reason}`);
          return { ok: false, cStake: 0, wStake: 0, coveredWhite: false };
        }
        BB.session.lastBetTimestampMs = Date.now();

        let coveredWhite = false;
        let actualWhiteStake = 0;

        if (coverWhiteActive && whiteStake > 0) {
          BB.updateStatus(`⏳ AGUARDANDO 2s PARA COBRIR BRANCO (R$ ${whiteStake.toFixed(2)})...`);
          await BB.sleep(2000);
          let resWhite = await BB.executeSingleBetCurrentRound("B", whiteStake);
          if (!resWhite.ok && BB.isBettingOpen()) {
            await BB.sleep(350);
            resWhite = await BB.executeSingleBetCurrentRound("B", whiteStake);
          }
          if (resWhite.ok) {
            BB.session.lastBetTimestampMs = Date.now();
            coveredWhite = true;
            actualWhiteStake = whiteStake;
            BB.updateStatus(`✅ ${nomeCor} + BRANCO${patTag}`);
          } else {
            BB.updateStatus(`✅ ${nomeCor} CONFIRMADO (${resWhite.reason})${patTag}`);
          }
        } else {
          BB.updateStatus(`✅ ${nomeCor} CONFIRMADO${patTag}`);
        }
        return { ok: true, cStake: colorStake, wStake: actualWhiteStake, coveredWhite };
      }
    } finally {
      BB.session.isExecuting = false;
    }
  };

  // =========================================================================
  // MODAIS (HISTÓRICO DE APOSTAS, CATALOGADOR 600 RODADAS E COMPARTILHAR)
  // =========================================================================
  BB.buildBetLogsModal = () => {
    if (document.getElementById("bb-betlogs-modal")) return;
    const modal = document.createElement("div");
    modal.id = "bb-betlogs-modal";
    modal.className = "bb-modal-backdrop";
    modal.innerHTML = `
      <div class="bb-hm-box" style="width: min(1060px, 96vw);">
        <div class="bb-hm-header">
          <div class="bb-hm-title"><span>📜 HISTÓRICO DE APOSTAS FEITAS PELO ROBÔ</span></div>
          <div class="bb-hm-counters" id="bb-bl-counters"></div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button class="bb-sc-btn-all" id="bb-bl-clear-btn" style="background:linear-gradient(180deg,#b91c1c,#7f1d1d) !important;">🗑️ LIMPAR</button>
            <button class="bb-hm-close" id="bb-bl-close-btn">FECHAR ✕</button>
          </div>
        </div>
        <div class="bb-hm-grid-wrap" id="bb-bl-list" style="padding:12px 14px;"></div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById("bb-bl-clear-btn").onclick = () => {
      BB.betHistoryLogs = [];
      BB.saveBetHistoryLogs();
      BB.renderBetLogsModal();
    };
    document.getElementById("bb-bl-close-btn").onclick = () => {
      BB.betLogsModalOpen = false;
      modal.style.display = "none";
    };
    modal.onclick = (e) => {
      if (e.target === modal) {
        BB.betLogsModalOpen = false;
        modal.style.display = "none";
      }
    };
  };

  BB.renderBetLogsModal = () => {
    const listEl = document.getElementById("bb-bl-list");
    const countersEl = document.getElementById("bb-bl-counters");
    if (!listEl) return;

    let totalGreens = 0, totalLosses = 0, totalNet = 0;
    BB.betHistoryLogs.forEach(item => {
      if (item.won) totalGreens++;
      else totalLosses++;
      totalNet += Number(item.net) || 0;
    });

    if (countersEl) {
      const netColor = totalNet >= 0 ? "#4ade80" : "#f87171";
      const netSign = totalNet >= 0 ? "+" : "";
      countersEl.innerHTML = `
        <span class="bb-hm-pill">Entradas: <b>${BB.betHistoryLogs.length}</b></span>
        <span class="bb-hm-pill" style="color:#4ade80;">✅ Greens: <b>${totalGreens}</b></span>
        <span class="bb-hm-pill" style="color:#f87171;">❌ Loss: <b>${totalLosses}</b></span>
        <span class="bb-hm-pill" style="color:${netColor};">Saldo: <b>${netSign}R$ ${totalNet.toFixed(2).replace(".", ",")}</b></span>
      `;
    }

    if (BB.betHistoryLogs.length === 0) {
      listEl.innerHTML = `<div style="padding:36px;text-align:center;color:#94a3b8;font-weight:700;font-size:14px;">Nenhuma aposta registrada ainda.</div>`;
      return;
    }

    const colorMap = { A: "Amarelo", P: "Preto", B: "Branco" };
    const colorBadge = {
      A: "background:#facc15;color:#0f172a;",
      P: "background:#1e293b;color:#fff;border:1px solid #475569;",
      B: "background:#ffffff;color:#0f172a;"
    };

    const rowsHtml = BB.betHistoryLogs.map((log) => {
      const fmt = BB.formatTs(log.ts);
      const galeLabel = log.gale === 0 ? "Entrada" : `G${log.gale}`;
      const resColor = log.won ? "#4ade80" : "#f87171";
      const resLabel = log.won ? "✅ GREEN" : "❌ LOSS";
      const netVal = Number(log.net) || 0;
      const netStr = `${netVal >= 0 ? "+" : ""}R$ ${netVal.toFixed(2).replace(".", ",")}`;
      const whiteInfo = log.coverWhite && log.target !== "B" ? ` + Branco` : "";

      return `
        <tr style="border-bottom:1px solid #1e293b;">
          <td style="padding:7px 8px;color:#cbd5e1;white-space:nowrap;">${fmt.dateStr} <b>${fmt.timeStr}</b></td>
          <td style="padding:7px 8px;color:#f8fafc;font-weight:700;">${log.pattern || "-"}</td>
          <td style="padding:7px 8px;white-space:nowrap;"><span style="padding:2px 8px;border-radius:5px;font-weight:800;font-size:11px;${colorBadge[log.target] || ""}">${colorMap[log.target] || log.target}</span>${whiteInfo}</td>
          <td style="padding:7px 8px;color:#38bdf8;font-weight:800;text-align:center;">${galeLabel}</td>
          <td style="padding:7px 8px;color:#e2e8f0;font-weight:700;text-align:right;white-space:nowrap;">R$ ${Number(log.stake || 0).toFixed(2).replace(".", ",")}</td>
          <td style="padding:7px 8px;text-align:center;white-space:nowrap;"><span style="padding:2px 8px;border-radius:5px;font-weight:800;font-size:11px;${colorBadge[log.resultColor] || ""}">${log.resultColor === "B" ? "⚡ 0" : log.resultNum}</span></td>
          <td style="padding:7px 8px;color:${resColor};font-weight:800;text-align:center;white-space:nowrap;">${resLabel}</td>
          <td style="padding:7px 8px;color:${resColor};font-weight:800;text-align:right;white-space:nowrap;">${netStr}</td>
        </tr>
      `;
    }).join("");

    listEl.innerHTML = `
      <div style="overflow-x:auto;">
        <table style="width:100%;border-collapse:collapse;font-size:12.5px;">
          <thead>
            <tr style="background:#141824;border-bottom:1.5px solid #2d364d;color:#94a3b8;text-transform:uppercase;font-size:11px;">
              <th style="padding:8px;text-align:left;">Data / Hora</th>
              <th style="padding:8px;text-align:left;">Gatilho</th>
              <th style="padding:8px;text-align:left;">Entrada</th>
              <th style="padding:8px;text-align:center;">Nível</th>
              <th style="padding:8px;text-align:right;">Apostado</th>
              <th style="padding:8px;text-align:center;">Pedra</th>
              <th style="padding:8px;text-align:center;">Status</th>
              <th style="padding:8px;text-align:right;">Resultado</th>
            </tr>
          </thead>
          <tbody>${rowsHtml}</tbody>
        </table>
      </div>
    `;
  };

  BB.build600HistoryModal = () => {
    if (document.getElementById("bb-history-modal")) return;
    const modal = document.createElement("div");
    modal.id = "bb-history-modal";
    modal.className = "bb-modal-backdrop";
    modal.innerHTML = `
      <div class="bb-hm-box">
        <div class="bb-hm-header">
          <div class="bb-hm-title"><span>📊 CATALOGADOR DE HORÁRIOS — ÚLTIMAS 600 RODADAS</span></div>
          <div class="bb-hm-counters" id="bb-hm-counters"></div>
          <div style="display:flex;gap:8px;align-items:center;">
            <button class="bb-sc-btn-all" id="bb-hm-sync-btn">↻ SINCRONIZAR</button>
            <button class="bb-hm-close" id="bb-hm-close-btn">FECHAR ✕</button>
          </div>
        </div>
        <div class="bb-hm-grid-wrap" id="bb-hm-grid"></div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById("bb-hm-sync-btn").onclick = () => {
      BB.officialBlitzList = [];
      chrome.storage.local.set({ blitzSaved600History: [] });
      window.postMessage({ type: "BLITZ_REFRESH_600_HISTORY" }, "*");
      BB.directPollLatestRecords();
      BB.render600HistoryGrid();
    };
    document.getElementById("bb-hm-close-btn").onclick = () => {
      BB.historyModalOpen = false;
      modal.style.display = "none";
    };
    modal.onclick = (e) => {
      if (e.target === modal) {
        BB.historyModalOpen = false;
        modal.style.display = "none";
      }
    };
  };

  BB.render600HistoryGrid = () => {
    const gridEl = document.getElementById("bb-hm-grid");
    const countersEl = document.getElementById("bb-hm-counters");
    if (!gridEl) return;

    const records = BB.officialBlitzList.slice(0, 600);
    if (records.length === 0) {
      gridEl.innerHTML = `<div style="padding:30px;text-align:center;color:#94a3b8;font-weight:700;">Sincronizando horários oficiais das 600 rodadas da Blitz...</div>`;
      return;
    }

    let countA = 0, countP = 0, countB = 0;
    records.forEach(r => {
      if (r.color === "A") countA++;
      else if (r.color === "P") countP++;
      else if (r.color === "B") countB++;
    });

    if (countersEl) {
      countersEl.innerHTML = `
        <span class="bb-hm-pill">Total: <b>${records.length}</b>/600</span>
        <span class="bb-hm-pill" style="color:#facc15;">● Amarelo: <b>${countA}</b></span>
        <span class="bb-hm-pill" style="color:#cbd5e1;">● Preto: <b>${countP}</b></span>
        <span class="bb-hm-pill" style="color:#ffffff;">⚡ Branco: <b>${countB}</b></span>
      `;
    }

    const minuteBuckets = new Map();
    for (let i = records.length - 1; i >= 0; i--) {
      const r = records[i];
      const d = new Date(r.ts);
      const minFloorTs = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), 0, 0).getTime();
      if (!minuteBuckets.has(minFloorTs)) minuteBuckets.set(minFloorTs, [null, null]);
      const pair = minuteBuckets.get(minFloorTs);
      const preferredSlot = d.getSeconds() < 30 ? 0 : 1;
      if (!pair[preferredSlot]) pair[preferredSlot] = r;
      else if (!pair[0]) pair[0] = r;
      else if (!pair[1]) pair[1] = r;
    }

    const latestRec = records[0];
    const latestDate = new Date(latestRec.ts);
    const latestMinFloor = new Date(latestDate.getFullYear(), latestDate.getMonth(), latestDate.getDate(), latestDate.getHours(), latestDate.getMinutes(), 0, 0).getTime();
    const topBlockStartMs = latestMinFloor - ((latestDate.getMinutes() % 10) * 60000);
    const nextSlotInfo = BB.getNextSlotInfo(records);
    const nextSlotHourMin = nextSlotInfo ? nextSlotInfo.hourMin : "";

    let stickyHeaderHtml = `<div class="bb-hm-sticky-head">`;
    for (let m = 0; m <= 9; m++) stickyHeaderHtml += `<div class="bb-hm-min-col-hdr">MÍN ${m}</div>`;
    stickyHeaderHtml += `</div>`;

    let rowsHtml = "";
    for (let row = 0; row < 30; row++) {
      const blockStartMs = topBlockStartMs - (row * 10 * 60000);
      let rowHtml = `<div class="bb-hm-row">`;
      let markedNextInThisMin = false;

      for (let mOffset = 0; mOffset < 10; mOffset++) {
        const curMinMs = blockStartMs + (mOffset * 60000);
        const curD = new Date(curMinMs);
        const hourMin = `${String(curD.getHours()).padStart(2, "0")}:${String(curD.getMinutes()).padStart(2, "0")}`;
        const dateStr = `${String(curD.getDate()).padStart(2, "0")}/${String(curD.getMonth() + 1).padStart(2, "0")}`;
        const pair = minuteBuckets.get(curMinMs) || [null, null];

        for (let slot = 0; slot < 2; slot++) {
          const item = pair[slot];
          if (item) {
            const label = item.color === "B" ? "⚡" : item.num;
            rowHtml += `<div class="bb-hm-cell" title="Horário oficial Blitz: ${item.timeStr}"><div class="bb-hm-tile ${item.color}">${label}</div><div class="bb-hm-meta"><span class="bb-hm-time">${hourMin}</span><span class="bb-hm-date">${dateStr}</span></div></div>`;
          } else if (curMinMs >= latestMinFloor) {
            const isNextGreen = !markedNextInThisMin && hourMin === nextSlotHourMin;
            if (isNextGreen) markedNextInThisMin = true;
            rowHtml += `<div class="bb-hm-cell"><div class="bb-hm-tile future"></div><div class="bb-hm-meta"><span class="bb-hm-time ${isNextGreen ? "next-green" : ""}">${hourMin}</span><span class="bb-hm-date">${dateStr}</span></div></div>`;
          } else {
            rowHtml += `<div class="bb-hm-cell"><div class="bb-hm-tile empty"></div><div class="bb-hm-meta"><span class="bb-hm-time">${hourMin}</span><span class="bb-hm-date">${dateStr}</span></div></div>`;
          }
        }
      }
      rowHtml += `</div>`;
      rowsHtml += rowHtml;
    }

    gridEl.innerHTML = stickyHeaderHtml + rowsHtml;
  };

  BB.buildShareModal = () => {
    if (document.getElementById("bb-share-modal")) return;
    const modal = document.createElement("div");
    modal.id = "bb-share-modal";
    modal.className = "bb-modal-backdrop";
    modal.innerHTML = `
      <div class="bb-hm-box" style="width: min(620px, 95vw);">
        <div class="bb-hm-header">
          <div class="bb-hm-title"><span>🔗 COMPARTILHAR / IMPORTAR GATILHOS</span></div>
          <button class="bb-hm-close" id="bb-sh-close-btn">FECHAR ✕</button>
        </div>
        <div style="padding:14px;display:flex;flex-direction:column;gap:14px;">
          <div style="background:#141a29;border:1px solid #263147;border-radius:10px;padding:12px;">
            <div style="font-weight:800;color:#38bdf8;font-size:13px;margin-bottom:6px;" id="bb-sh-export-title">📤 ENVIAR GATILHOS</div>
            <textarea id="bb-sh-export-code" readonly rows="3" style="width:100%;background:#080b12;border:1px solid #334155;color:#4ade80;border-radius:7px;padding:8px;font-family:monospace;font-size:11.5px;resize:none;box-sizing:border-box;"></textarea>
            <div style="display:flex;gap:8px;margin-top:8px;">
              <button class="bb-sc-btn-primary" id="bb-sh-copy-btn">📋 COPIAR CÓDIGO</button>
              <button class="bb-sc-btn-all" id="bb-sh-export-all-btn">CARREGAR TODOS (${BB.state.triggers.length})</button>
            </div>
          </div>
          <div style="background:#141a29;border:1px solid #263147;border-radius:10px;padding:12px;">
            <div style="font-weight:800;color:#facc15;font-size:13px;margin-bottom:6px;">📥 RECEBER GATILHOS</div>
            <textarea id="bb-sh-import-code" rows="3" placeholder="Cole o código BBT1:... aqui" style="width:100%;background:#080b12;border:1px solid #334155;color:#ffffff;border-radius:7px;padding:8px;font-family:monospace;font-size:11.5px;resize:none;box-sizing:border-box;"></textarea>
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-top:8px;">
              <span id="bb-sh-import-feedback" style="font-size:12px;font-weight:700;color:#cbd5e1;"></span>
              <button class="bb-sc-btn-primary" id="bb-sh-import-btn">✅ IMPORTAR GATILHOS</button>
            </div>
          </div>
        </div>
      </div>
    `;
    document.body.appendChild(modal);

    document.getElementById("bb-sh-close-btn").onclick = () => {
      BB.shareModalOpen = false;
      modal.style.display = "none";
    };
    modal.onclick = (e) => {
      if (e.target === modal) {
        BB.shareModalOpen = false;
        modal.style.display = "none";
      }
    };
    document.getElementById("bb-sh-export-all-btn").onclick = () => BB.openShareModal(null);
    document.getElementById("bb-sh-copy-btn").onclick = async () => {
      const box = document.getElementById("bb-sh-export-code");
      if (!box || !box.value) return;
      try { await navigator.clipboard.writeText(box.value); } catch (e) { box.select(); document.execCommand("copy"); }
      const btn = document.getElementById("bb-sh-copy-btn");
      btn.textContent = "✅ COPIADO!";
      setTimeout(() => { btn.textContent = "📋 COPIAR CÓDIGO"; }, 2000);
    };
    document.getElementById("bb-sh-import-btn").onclick = () => {
      const raw = document.getElementById("bb-sh-import-code").value;
      const feedback = document.getElementById("bb-sh-import-feedback");
      const decoded = BB.decodeTriggersShareCode(raw);
      if (decoded.length === 0) {
        feedback.style.color = "#f87171";
        feedback.textContent = "⚠️ Código inválido ou vazio.";
        return;
      }
      let added = 0, skipped = 0;
      decoded.forEach(item => {
        if (BB.addTriggerUnique(item.type, item.pattern, item.target, item.maxGale)) added++;
        else skipped++;
      });
      BB.saveState();
      BB.renderTriggers();
      document.getElementById("bb-sh-import-code").value = "";
      feedback.style.color = "#4ade80";
      feedback.textContent = `✅ ${added} importado(s)${skipped > 0 ? ` (${skipped} já existiam)` : ""}!`;
      BB.updateStatus(`📥 ${added} GATILHO(S) IMPORTADO(S)!`);
    };
  };

  BB.openShareModal = (singleTrigger = null) => {
    const modal = document.getElementById("bb-share-modal");
    if (!modal) return;
    BB.shareModalOpen = true;
    modal.style.display = "flex";
    const titleEl = document.getElementById("bb-sh-export-title");
    const exportBox = document.getElementById("bb-sh-export-code");
    const allBtn = document.getElementById("bb-sh-export-all-btn");
    const feedback = document.getElementById("bb-sh-import-feedback");
    if (feedback) feedback.textContent = "";
    if (allBtn) allBtn.textContent = `CARREGAR TODOS (${BB.state.triggers.length})`;
    if (singleTrigger) {
      if (titleEl) titleEl.textContent = `📤 COMPARTILHAR GATILHO: ${singleTrigger.pattern}`;
      if (exportBox) exportBox.value = BB.encodeTriggersShareCode([singleTrigger]);
    } else {
      if (titleEl) titleEl.textContent = `📤 COMPARTILHAR TODOS OS GATILHOS (${BB.state.triggers.length})`;
      if (exportBox) exportBox.value = BB.state.triggers.length > 0 ? BB.encodeTriggersShareCode(BB.state.triggers) : "";
    }
  };

  // =========================================================================
  // INTERFACE DO PAINEL PRINCIPAL (3 COLUNAS + QUADRO ALGO 1 E ALGO 2)
  // =========================================================================
  BB.applyThemeClass = (panel) => {
    if (!panel) return;
    panel.classList.remove("bb-theme-black", "bb-theme-red");
    if (BB.state.theme === "black") panel.classList.add("bb-theme-black");
    else if (BB.state.theme === "red") panel.classList.add("bb-theme-red");
    panel.querySelectorAll(".bb-theme-dot").forEach(dot => {
      dot.classList.toggle("active", dot.dataset.theme === (BB.state.theme || "blue"));
    });
  };

  BB.updateScheduleSwitchesUI = () => {
    const restartOn = !!BB.state.autoRestartEnabled;
    const badge = document.getElementById("bb-restart-status-badge");
    const delayInp = document.getElementById("bb-restart-delay");
    const slCheck = document.getElementById("bb-restart-stoploss");
    if (badge) {
      badge.textContent = restartOn ? "LIGADO" : "DESLIGADO";
      badge.className = `bb-switch-badge ${restartOn ? "on" : "off"}`;
    }
    if (delayInp) delayInp.disabled = !restartOn;
    if (slCheck) slCheck.disabled = !restartOn;

    const startOn = !!BB.state.scheduledStartEnabled;
    const startBadge = document.getElementById("bb-sched-start-badge");
    const startInp = document.getElementById("bb-sched-start-time");
    if (startBadge) {
      startBadge.textContent = startOn ? "LIGADO" : "DESLIGADO";
      startBadge.className = `bb-switch-badge ${startOn ? "on" : "off"}`;
    }
    if (startInp) startInp.disabled = !startOn;

    const stopOn = !!BB.state.scheduledStopEnabled;
    const stopBadge = document.getElementById("bb-sched-stop-badge");
    const stopInp = document.getElementById("bb-sched-stop-time");
    if (stopBadge) {
      stopBadge.textContent = stopOn ? "LIGADO" : "DESLIGADO";
      stopBadge.className = `bb-switch-badge ${stopOn ? "on" : "off"}`;
    }
    if (stopInp) stopInp.disabled = !stopOn;
  };

  BB.updateStatus = (msg) => {
    const el = document.getElementById("bb-status");
    if (el && el.textContent !== msg) el.textContent = msg;
  };

  BB.updateStatsUI = () => {
    const wEl = document.getElementById("bb-wins");
    const lEl = document.getElementById("bb-losses");
    const pEl = document.getElementById("bb-profit");
    if (wEl) wEl.textContent = BB.session.wins;
    if (lEl) lEl.textContent = BB.session.losses;
    if (pEl) pEl.textContent = BB.session.profit.toFixed(2).replace(".", ",");
  };

  BB.updateLockScreen = () => {
    const lockOverlay = document.getElementById("bb-lock-overlay");
    const lockMsg = document.getElementById("bb-lock-msg");
    const userBadge = document.getElementById("bb-user-badge");
    const openLink = document.getElementById("bb-open-ft-link");
    if (!lockOverlay) return;
    if (openLink) {
      const baseFt = (BB.auth.panelUrl || "https://flushtime.com.br").split("?")[0].split("#")[0];
      const retUrl = encodeURIComponent(window.location.href.split("#")[0]);
      openLink.href = `${baseFt}?return_casino=${retUrl}`;
      openLink.target = BB.isMobileScript ? "_self" : "_blank";
    }
    if (BB.auth.allowed) {
      lockOverlay.style.display = "none";
      if (userBadge) userBadge.textContent = `● ${BB.auth.user}`;
    } else {
      lockOverlay.style.display = "flex";
      if (lockMsg) lockMsg.innerText = BB.auth.reason;
      if (userBadge) userBadge.textContent = "🔒 BLOQUEADO";
    }
  };

  BB.updateLiveStonesUI = (stampedHistory) => {
    const container = document.getElementById("bb-live-stones");
    if (!container || !stampedHistory || stampedHistory.length === 0) return;

    const lastEight = stampedHistory.slice(0, 8).reverse();
    const newHash = lastEight.map(x => `${x.id || ""}_${x.color}${x.num}@${x.hourMin}`).join("-");
    if (newHash === BB.lastRenderedStonesHash) return;
    BB.lastRenderedStonesHash = newHash;

    container.innerHTML = lastEight.map((item, idx) => {
      const isLatest = idx === lastEight.length - 1;
      const label = item.color === "B" ? "⚡" : item.num;
      return `
        <div class="bb-stone-col" title="${item.timeStr ? "Carimbo Oficial Blitz: " + item.timeStr : "Sincronizando..."}">
          <div class="bb-stone ${item.color} ${isLatest ? "latest" : ""}">${label}</div>
          <span class="bb-stone-time">${item.hourMin}</span>
        </div>
      `;
    }).join("");
  };

  BB.updatePatternPlaceholder = (typeVal) => {
    const lbl = document.getElementById("bb-pattern-label");
    const inp = document.getElementById("bb-new-pattern");
    if (!lbl || !inp) return;
    if (typeVal === "seq") {
      lbl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg> Padrão (ex: A,P,P)`;
      inp.placeholder = "A,P,P";
    } else if (typeVal === "combo") {
      lbl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg> Núm+Cor (ex: 8+A, 13+P+P)`;
      inp.placeholder = "8+A ou 13+P+P";
    } else if (typeVal === "num_slots") {
      lbl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><polyline points="22 12 18 12 15 21 9 3 6 12 2 12"/></svg> Ex: 14+20 ou P,B,A,A+27`;
      inp.placeholder = "14+20 ou P,B,A,A+27";
    } else if (typeVal === "num_min") {
      lbl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Núm+Min (ex: 8+01,03,15)`;
      inp.placeholder = "8+01,03,15";
    } else if (typeVal === "min_combo") {
      lbl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Min+Cor[+Casas] (01+B ou 05+B+45)`;
      inp.placeholder = "01+B ou 05+B+45";
    } else {
      lbl.innerHTML = `<svg viewBox="0 0 24 24" fill="none" stroke-width="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg> Minutos (ex: 01,03,07)`;
      inp.placeholder = "01,03,07";
    }
  };

  BB.startEditTrigger = (trig) => {
    if (!trig) return;
    BB.editingTriggerId = trig.id;
    const typeEl = document.getElementById("bb-new-type");
    const patEl = document.getElementById("bb-new-pattern");
    const targetEl = document.getElementById("bb-new-target");
    const galeEl = document.getElementById("bb-new-gale");
    const addBtn = document.getElementById("bb-add-trigger");
    const cancelBtn = document.getElementById("bb-cancel-edit-btn");
    const badgeEl = document.getElementById("bb-form-mode-badge");

    if (typeEl) typeEl.value = trig.type;
    BB.updatePatternPlaceholder(trig.type);
    if (patEl) { patEl.value = trig.pattern; patEl.focus(); }
    if (targetEl) targetEl.value = trig.target;
    if (galeEl) galeEl.value = trig.maxGale;
    if (addBtn) { addBtn.textContent = "💾 Salvar Alteração"; addBtn.classList.add("editing"); }
    if (cancelBtn) cancelBtn.style.display = "flex";
    if (badgeEl) badgeEl.textContent = "✏️ EDITANDO GATILHO";
    BB.renderTriggers();
  };

  BB.cancelEditTrigger = () => {
    BB.editingTriggerId = null;
    const patEl = document.getElementById("bb-new-pattern");
    const addBtn = document.getElementById("bb-add-trigger");
    const cancelBtn = document.getElementById("bb-cancel-edit-btn");
    const badgeEl = document.getElementById("bb-form-mode-badge");

    if (patEl) patEl.value = "";
    if (addBtn) { addBtn.textContent = "+ Adicionar Gatilho"; addBtn.classList.remove("editing"); }
    if (cancelBtn) cancelBtn.style.display = "none";
    if (badgeEl) badgeEl.textContent = "⚡ NOVO GATILHO";
    BB.renderTriggers();
  };

  BB.buildUI = () => {
    const panel = document.createElement("div");
    panel.id = "blitz-bot-panel";
    if (BB.state.horizontal) {
      panel.classList.add("bb-horizontal");
      if (window.innerWidth > 768) {
        panel.style.top = "auto";
        panel.style.bottom = "14px";
        panel.style.left = "225px";
        panel.style.right = "auto";
      }
    }
    if (BB.state.compactMode) {
      panel.classList.add("bb-compact");
    }
    if (window.innerWidth > 768) {
      if (BB.state.customWidth) panel.style.width = `${BB.state.customWidth}px`;
      if (BB.state.customHeight) panel.style.height = `${BB.state.customHeight}px`;
    }

    const restartOn = !!BB.state.autoRestartEnabled;
    const schedStartOn = !!BB.state.scheduledStartEnabled;
    const schedStopOn = !!BB.state.scheduledStopEnabled;
    const algoGaleVal = typeof BB.getAlgoMaxGale === "function" ? BB.getAlgoMaxGale() : 1;
    const algo2GaleVal = typeof BB.getAlgo2MaxGale === "function" ? BB.getAlgo2MaxGale() : 1;

    const recheckBtnHtml = BB.isMobileScript
      ? ""
      : `<button id="bb-recheck-auth-btn" style="background:linear-gradient(180deg,#16a34a,#15803d);color:#fff;padding:9px 14px;border-radius:8px;font-weight:800;font-size:12px;border:1px solid #4ade80;cursor:pointer;">↻ JÁ FIZ LOGIN</button>`;

    panel.innerHTML = `
      <div class="bb-resize-handle-r" id="bb-resize-r"></div>
      <div class="bb-resize-handle-b" id="bb-resize-b"></div>
      <div class="bb-resize-handle-corner" id="bb-resize-corner">◢</div>

      <div id="blitz-bot-header">
        <div class="bb-header-left">
          <div class="bb-robot-avatar">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke-width="2">
              <rect x="3" y="6" width="18" height="13" rx="4"/>
              <path d="M12 2v4M8 11h.01M16 11h.01M9 15h6"/>
            </svg>
          </div>
          <div class="bb-title-wrap">
            <span class="bb-main-title">Blitz Double</span>
            <span class="bb-sub-title">Bot Pro <small id="bb-user-badge" style="font-size:9px;color:#4ade80;font-family:Rajdhani,sans-serif;font-style:normal;margin-left:4px;"></small></span>
          </div>
        </div>
        <div class="bb-header-controls">
          <button class="bb-win-btn ${BB.state.algoMode ? "active" : ""}" id="bb-btn-algo" title="Algoritmo V1 (Cor + Paridade + Atraso)">🧬 ALGO</button>
          <button class="bb-win-btn ${BB.state.algo2Mode ? "active" : ""}" id="bb-btn-algo2" style="width:auto !important;padding:0 8px !important;font-family:Orbitron,sans-serif;font-size:9.5px;font-weight:900;" title="Algoritmo V2 (Foco em Cravar o Número Exato)">🧬 ALGO 2</button>
          <button class="bb-win-btn" id="bb-btn-history" title="Abrir Catalogador (600 Rodadas)">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/>
              <rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>
            </svg>
          </button>
          <button class="bb-win-btn" id="bb-btn-betlogs" title="Histórico de Apostas">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="8" y1="13" x2="16" y2="13"/><line x1="8" y1="17" x2="16" y2="17"/>
            </svg>
          </button>
          <button class="bb-win-btn" id="bb-btn-share-top" title="Compartilhar Gatilhos">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
              <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
              <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
            </svg>
          </button>
          <button class="bb-win-btn ${BB.state.infinityMode ? "active" : ""}" id="bb-btn-infinity" title="Gale Infinito">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">
              <path d="M18.178 8c5.096 0 5.096 8 0 8-5.095 0-7.133-8-12.739-8-4.585 0-4.585 8 0 8 5.606 0 7.644-8 12.74-8z"/>
            </svg>
          </button>
          <button class="bb-win-btn" id="bb-btn-reset-top" title="Resetar Sessão">↻</button>
          <div class="bb-theme-dots">
            <button class="bb-theme-dot" data-theme="blue"></button>
            <button class="bb-theme-dot" data-theme="black"></button>
            <button class="bb-theme-dot" data-theme="red"></button>
          </div>
          <button class="bb-win-btn ${BB.state.compactMode ? "active" : ""}" id="bb-btn-compact" title="Diminuir / Aumentar Quadro (Meia Tela)">◫</button>
          <button class="bb-win-btn ${BB.state.horizontal ? "active" : ""}" id="bb-btn-layout" title="Alternar Layout">⇄</button>
          <button class="bb-win-btn" id="bb-btn-min" title="Minimizar / Expandir">−</button>
          <button class="bb-win-btn" id="bb-btn-close" title="Ocultar / Mostrar">×</button>
        </div>
      </div>

      <div id="blitz-bot-body" style="position: relative;">
        <div id="bb-lock-overlay" style="position:absolute;inset:0;background:rgba(3,9,20,0.96);backdrop-filter:blur(6px);z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:24px;text-align:center;">
          <div style="width:54px;height:54px;border-radius:50%;background:rgba(239,68,68,0.15);border:2px solid #ef4444;display:flex;align-items:center;justify-content:center;margin-bottom:14px;box-shadow:0 0 20px rgba(239,68,68,0.4);">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.2">
              <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>
            </svg>
          </div>
          <div style="font-family:Orbitron,sans-serif;font-weight:900;font-size:15px;color:#ef4444;margin-bottom:8px;letter-spacing:0.05em;">ACESSO RESTRITO VIP</div>
          <div id="bb-lock-msg" style="font-size:12.5px;color:#cbd5e1;line-height:1.45;margin-bottom:16px;font-weight:600;white-space:pre-line;">
            AGUARDANDO SINCRONIZAÇÃO COM PAINEL FLUSHTIME...
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
            <a id="bb-open-ft-link" href="https://flushtime.com.br" target="_blank" style="background:linear-gradient(180deg,#0284c7,#0369a1);color:#fff;text-decoration:none;padding:9px 16px;border-radius:8px;font-weight:800;font-size:12px;border:1px solid #38bdf8;box-shadow:0 0 12px rgba(56,189,248,0.4);">
              ABRIR PAINEL FLUSHTIME
            </a>
            ${recheckBtnHtml}
          </div>
        </div>

        <!-- COLUNA 1: CONFIGURAÇÕES DE ENTRADA E META -->
        <div class="bb-col bb-col-scroll">
          <div class="bb-live-box">
            <div class="bb-live-left">
              <div class="bb-play-ring">▶</div>
              <div>
                <div class="bb-live-label">ÚLTIMOS<br>GIROS</div>
                <div class="bb-live-dot">● AO VIVO</div>
              </div>
            </div>
            <div class="bb-live-stones" id="bb-live-stones"><span style="color:#64748b;font-size:11px;">Lendo...</span></div>
          </div>

          <div class="bb-row">
            <div class="bb-field">
              <label>Entrada Cor (R$)</label>
              <input type="number" id="bb-bet-color" step="0.1" value="${BB.state.betColorVal}">
            </div>
            <div class="bb-field">
              <label>Entrada Branco (R$)</label>
              <input type="number" id="bb-bet-white" step="0.1" value="${BB.state.betWhiteVal}">
            </div>
          </div>

          <label class="bb-checkbox">
            <input type="checkbox" id="bb-cover-white" ${BB.state.coverWhite ? "checked" : ""}>
            Cobrir no Branco ao entrar na Cor
          </label>

          <div class="bb-row">
            <div class="bb-field">
              <label>Mult. Gale</label>
              <input type="number" id="bb-gale-mult" step="0.1" value="${BB.state.galeMult}">
            </div>
            <div class="bb-field">
              <label>Stop Win (R$)</label>
              <input type="number" id="bb-stop-win" step="1" value="${BB.state.stopWin}">
            </div>
            <div class="bb-field">
              <label>Stop Loss (R$)</label>
              <input type="number" id="bb-stop-loss" step="1" value="${BB.state.stopLoss}">
            </div>
          </div>

          <div class="bb-sub-panel">
            <div class="bb-switch-header">
              <span class="bb-switch-title">Ligar Robô às (HH:MM)</span>
              <div style="display:flex;align-items:center;gap:6px;">
                <input type="text" id="bb-sched-start-time" placeholder="14:00" value="${BB.state.scheduledStartTime || "14:00"}" style="width:62px;padding:2px 6px;font-size:12px;text-align:center;">
                <label class="bb-switch-control">
                  <span class="bb-switch-badge ${schedStartOn ? "on" : "off"}" id="bb-sched-start-badge">${schedStartOn ? "LIGADO" : "DESLIGADO"}</span>
                  <span class="bb-toggle-pill"><input type="checkbox" id="bb-sched-start-enabled" ${schedStartOn ? "checked" : ""}><span class="bb-toggle-slider"></span></span>
                </label>
              </div>
            </div>

            <div class="bb-switch-header" style="margin-top:6px;padding-top:5px;border-top:1px solid rgba(255,255,255,0.08);">
              <span class="bb-switch-title">Desligar Robô às (HH:MM)</span>
              <div style="display:flex;align-items:center;gap:6px;">
                <input type="text" id="bb-sched-stop-time" placeholder="18:00" value="${BB.state.scheduledStopTime || "18:00"}" style="width:62px;padding:2px 6px;font-size:12px;text-align:center;">
                <label class="bb-switch-control">
                  <span class="bb-switch-badge ${schedStopOn ? "on" : "off"}" id="bb-sched-stop-badge">${schedStopOn ? "LIGADO" : "DESLIGADO"}</span>
                  <span class="bb-toggle-pill"><input type="checkbox" id="bb-sched-stop-enabled" ${schedStopOn ? "checked" : ""}><span class="bb-toggle-slider"></span></span>
                </label>
              </div>
            </div>

            <div class="bb-switch-header" style="margin-top:6px;padding-top:5px;border-top:1px solid rgba(255,255,255,0.08);">
              <span class="bb-switch-title">Reinício Auto Pós-Meta</span>
              <label class="bb-switch-control">
                <span class="bb-switch-badge ${restartOn ? "on" : "off"}" id="bb-restart-status-badge">${restartOn ? "LIGADO" : "DESLIGADO"}</span>
                <span class="bb-toggle-pill"><input type="checkbox" id="bb-restart-enabled" ${restartOn ? "checked" : ""}><span class="bb-toggle-slider"></span></span>
              </label>
            </div>
            <div class="bb-row" style="margin-bottom:0;align-items:center;">
              <div class="bb-field" style="max-width:105px;">
                <input type="text" id="bb-restart-delay" placeholder="00:30 ou 2" value="${BB.state.autoRestartDelay || "2"}">
              </div>
              <label class="bb-checkbox" style="margin:0;flex:1;">
                <input type="checkbox" id="bb-restart-stoploss" ${BB.state.restartOnStopLoss ? "checked" : ""}>
                Também no Stop Loss
              </label>
            </div>
          </div>
        </div>

        <!-- COLUNA 2: ABA DE GATILHOS CONFIGURADOS -->
        <div class="bb-col bb-col-scroll">
          <div class="bb-ribbon-title"><span class="bb-ribbon-badge" id="bb-form-mode-badge">⚡ NOVO GATILHO</span></div>

          <div class="bb-trigger-box">
            <div class="bb-row">
              <div class="bb-field">
                <label>Tipo</label>
                <select id="bb-new-type">
                  <option value="seq">Sequência (A, P, B)</option>
                  <option value="combo">Núm + Cor (8+A, 13+P+P)</option>
                  <option value="num_slots">Padrão / Núm + Casas (14+20, P,B,A,A+27)</option>
                  <option value="num_min">Núm + Minuto (8+01,03,15)</option>
                  <option value="min_combo">Min + Cor/Padrão [+Casas] (01+B, 05+B+45)</option>
                  <option value="min">Minutos (01, 03...)</option>
                </select>
              </div>
              <div class="bb-field">
                <label id="bb-pattern-label">Padrão (ex: A,P,P)</label>
                <input type="text" id="bb-new-pattern" placeholder="A,P,P">
              </div>
            </div>
            <div class="bb-row">
              <div class="bb-field">
                <label>Vitória / Entrada em:</label>
                <select id="bb-new-target">
                  <option value="A">Amarelo (x2)</option>
                  <option value="P">Preto (x2)</option>
                  <option value="B">Branco (x14)</option>
                  <option value="FOLLOW">Seguir Última Cor</option>
                </select>
              </div>
              <div class="bb-field" style="max-width:95px;">
                <label>Qtd. Gales</label>
                <input type="number" id="bb-new-gale" min="0" max="5" value="${BB.state.newTriggerGale ?? 1}">
              </div>
            </div>
            <div class="bb-btn-row" style="margin-top:3px;">
              <button class="bb-btn bb-btn-add" id="bb-add-trigger" style="margin-top:0;">+ Adicionar Gatilho</button>
              <button class="bb-btn bb-btn-cancel-edit" id="bb-cancel-edit-btn" style="display:none;max-width:92px;">Cancelar</button>
            </div>
            <div class="bb-btn-row">
              <button class="bb-btn bb-btn-share" id="bb-open-share-btn">🔗 Compartilhar / Importar Gatilhos</button>
            </div>
          </div>

          <div class="bb-ribbon-title"><span class="bb-ribbon-badge" id="bb-trig-count-badge">⚙️ Gatilhos Configurados (${BB.state.triggers.length})</span></div>
          <div id="bb-triggers-list"></div>
        </div>

        <!-- COLUNA 3: QUADRO DO ALGORITMO V1 / V2 + CONTROLES -->
        <div class="bb-col bb-col-scroll">
          <div class="bb-algo-card" id="bb-algo-card" style="display:${BB.state.algoMode ? "block" : "none"};">
            <div class="bb-algo-header">
              <span>🧬 ALGORITMO • SYNC</span>
              <label style="font-family:Rajdhani,sans-serif;font-size:11px;color:#bae6fd;display:inline-flex;align-items:center;gap:4px;font-weight:700;">
                Gale:
                <input type="number" id="bb-algo-max-gale" min="0" max="5" value="${algoGaleVal}" style="width:36px;padding:1px 3px;font-size:11px;text-align:center;background:#081c2e;border:1px solid #00f0ff;color:#fff;border-radius:4px;font-weight:800;">
              </label>
            </div>
            <div class="bb-algo-main-row">
              <div class="bb-orb-stage">
                <svg class="bb-timer-svg" viewBox="0 0 70 70">
                  <circle class="bb-timer-track" cx="35" cy="35" r="30"></circle>
                  <circle class="bb-timer-progress" id="bb-timer-progress" cx="35" cy="35" r="30"></circle>
                </svg>
                <div class="bb-number-orb" id="bb-number-orb">
                  <span class="bb-orb-num" id="bb-orb-num">--</span>
                  <span class="bb-orb-sec-tag" id="bb-orb-sec-tag">30s</span>
                </div>
              </div>
              <div class="bb-algo-side-info">
                <div class="bb-algo-color-badge" id="bb-algo-color-badge">AGUARDANDO</div>
                <div class="bb-learn-top">
                  <span>🎯 Eficácia</span>
                  <span class="bb-learn-pct" id="bb-learn-pct">10%</span>
                </div>
                <div class="bb-learn-track">
                  <div class="bb-learn-fill" id="bb-learn-fill"></div>
                </div>
                <div class="bb-algo-mini-stats" id="bb-algo-mini-stats">
                  <span>Exatos: <b style="color:#4ade80;">0</b> | Cor: <b style="color:#38bdf8;">0</b></span>
                  <span>Par/Ímp: 47/46.7%</span>
                </div>
              </div>
            </div>
            <div class="bb-algo-rt-bar" id="bb-algo-rt-bar">
              <span>🟡 46.97%</span><span>⚫ 46.73%</span><span>⚪ 6.3%</span><span>(0r)</span>
            </div>
            <button type="button" class="bb-algo-force-btn off" id="bb-algo-force-btn">⚡ JOGAR SEM 96%: OFF</button>
            <div class="bb-algo-subtxt" id="bb-algo-subtxt">Aguardando iniciar para sincronizar...</div>
          </div>

          <div class="bb-algo-card" id="bb-algo2-card" style="display:${BB.state.algo2Mode ? "block" : "none"};border-color:#10b981;">
            <div class="bb-algo-header" style="color:#34d399;">
              <span>🧬 ALGO 2 • V2 SYNC</span>
              <label style="font-family:Rajdhani,sans-serif;font-size:11px;color:#a7f3d0;display:inline-flex;align-items:center;gap:4px;font-weight:700;">
                Gale:
                <input type="number" id="bb-algo2-max-gale" min="0" max="5" value="${algo2GaleVal}" style="width:36px;padding:1px 3px;font-size:11px;text-align:center;background:#06281e;border:1px solid #10b981;color:#fff;border-radius:4px;font-weight:800;">
              </label>
            </div>
            <div class="bb-algo-main-row">
              <div class="bb-orb-stage">
                <svg class="bb-timer-svg" viewBox="0 0 70 70">
                  <circle class="bb-timer-track" cx="35" cy="35" r="30"></circle>
                  <circle class="bb-timer-progress" id="bb-timer-progress-2" cx="35" cy="35" r="30"></circle>
                </svg>
                <div class="bb-number-orb" id="bb-number-orb-2">
                  <span class="bb-orb-num" id="bb-orb-num-2">--</span>
                  <span class="bb-orb-sec-tag" id="bb-orb-sec-tag-2">30s</span>
                </div>
              </div>
              <div class="bb-algo-side-info">
                <div class="bb-algo-color-badge" id="bb-algo2-color-badge">AGUARDANDO</div>
                <div class="bb-learn-top">
                  <span>🎯 Eficácia V2</span>
                  <span class="bb-learn-pct" id="bb-learn-pct-2">10%</span>
                </div>
                <div class="bb-learn-track">
                  <div class="bb-learn-fill" id="bb-learn-fill-2"></div>
                </div>
                <div class="bb-algo-mini-stats" id="bb-algo2-mini-stats">
                  <span>Exatos: <b style="color:#4ade80;">0</b> | Cor: <b style="color:#38bdf8;">0</b></span>
                  <span>Máx/Mín: 7.20/5.73%</span>
                </div>
              </div>
            </div>
            <div class="bb-algo-rt-bar" id="bb-algo2-rt-bar">
              <span>🟡 46.97%</span><span>⚫ 46.73%</span><span>⚪ 6.3%</span><span>P/I:47/46.7%</span>
            </div>
            <button type="button" class="bb-algo-force-btn off" id="bb-algo2-force-btn">⚡ JOGAR V2 SEM 96%: OFF</button>
            <div class="bb-algo-subtxt" id="bb-algo2-subtxt">ALGO 2 pronto • Calibrando para cravar o número exato...</div>
          </div>

          <button class="bb-btn bb-btn-start" id="bb-power-btn">▶ INICIAR ROBÔ</button>
          <div class="bb-btn-row">
            <button class="bb-btn bb-btn-test" id="bb-test-btn">👆 TESTAR CLIQUE</button>
            <button class="bb-btn bb-btn-reset" id="bb-reset-btn">↻ RESETAR</button>
          </div>

          <div class="bb-sub-panel" style="margin-top:6px;">
            <label class="bb-checkbox" style="margin:0 0 4px;">
              <input type="checkbox" id="bb-auto-withdraw" ${BB.state.autoWithdrawOnWin !== false ? "checked" : ""}>
              💸 Saque Auto no Stop Win
            </label>
            <div class="bb-row" style="margin-bottom:0;align-items:center;gap:5px;">
              <div class="bb-field" style="flex:1.1;">
                <select id="bb-withdraw-mode">
                  <option value="percent" ${BB.state.withdrawMode !== "fixed" ? "selected" : ""}>% do Lucro</option>
                  <option value="fixed" ${BB.state.withdrawMode === "fixed" ? "selected" : ""}>Valor (R$)</option>
                </select>
              </div>
              <div class="bb-field" style="flex:0.85;">
                <input type="number" id="bb-withdraw-value" min="1" step="1" value="${BB.state.withdrawValue ?? 75}">
              </div>
              <div class="bb-field" style="flex:1.05;">
                <button class="bb-btn bb-btn-withdraw" id="bb-test-withdraw-btn">💸 SACAR</button>
              </div>
            </div>
          </div>

          <div class="bb-stats">
            <span style="color:#4ade80">Wins: <b id="bb-wins">0</b></span>
            <span style="color:#f87171">Loss: <b id="bb-losses">0</b></span>
            <span style="color:#facc15">Lucro: R$ <b id="bb-profit">0,00</b></span>
          </div>
          <div class="bb-status-bar" id="bb-status">---- AGUARDANDO INICIAR ----</div>
        </div>
      </div>
    `;
    document.body.appendChild(panel);
    BB.applyThemeClass(panel);
    BB.updateScheduleSwitchesUI();
    if (typeof BB.renderAlgoritmoCardUI === "function") BB.renderAlgoritmoCardUI();
    if (typeof BB.renderAlgoritmo2CardUI === "function") BB.renderAlgoritmo2CardUI();

    BB.makeDraggable(panel, document.getElementById("blitz-bot-header"));
    BB.makeResizable(panel);
    BB.bindEvents();
    BB.renderTriggers();
  };

  BB.makeDraggable = (el, handle) => {
    let pos1 = 0, pos2 = 0, pos3 = 0, pos4 = 0;
    handle.onmousedown = (e) => {
      if (e.target.closest("button") || window.innerWidth <= 768) return;
      e.preventDefault();
      pos3 = e.clientX;
      pos4 = e.clientY;
      document.onmouseup = () => { document.onmouseup = null; document.onmousemove = null; };
      document.onmousemove = (ev) => {
        pos1 = pos3 - ev.clientX;
        pos2 = pos4 - ev.clientY;
        pos3 = ev.clientX;
        pos4 = ev.clientY;
        el.style.top = el.offsetTop - pos2 + "px";
        el.style.left = el.offsetLeft - pos1 + "px";
        el.style.right = "auto";
        el.style.bottom = "auto";
      };
    };
  };

  BB.makeResizable = (panel) => {
    const hRight = document.getElementById("bb-resize-r");
    const hBottom = document.getElementById("bb-resize-b");
    const hCorner = document.getElementById("bb-resize-corner");

    const startResize = (e, modeX, modeY) => {
      if (window.innerWidth <= 768) return;
      e.preventDefault();
      e.stopPropagation();
      const startX = e.clientX, startY = e.clientY;
      const startW = panel.offsetWidth, startH = panel.offsetHeight;

      const onMove = (ev) => {
        if (modeX) {
          const newW = Math.min(window.innerWidth - 20, Math.max(320, startW + (ev.clientX - startX)));
          panel.style.width = `${newW}px`;
          BB.state.customWidth = newW;
        }
        if (modeY) {
          const newH = Math.min(window.innerHeight - 20, Math.max(200, startH + (ev.clientY - startY)));
          panel.style.height = `${newH}px`;
          BB.state.customHeight = newH;
        }
      };

      const onUp = () => {
        document.removeEventListener("mousemove", onMove);
        document.removeEventListener("mouseup", onUp);
        BB.saveState();
      };
      document.addEventListener("mousemove", onMove);
      document.addEventListener("mouseup", onUp);
    };

    if (hRight) hRight.onmousedown = (e) => startResize(e, true, false);
    if (hBottom) hBottom.onmousedown = (e) => startResize(e, false, true);
    if (hCorner) hCorner.onmousedown = (e) => startResize(e, true, true);
  };

  BB.bindEvents = () => {
    const panel = document.getElementById("blitz-bot-panel");
    const body = document.getElementById("blitz-bot-body");
    const algoBtn = document.getElementById("bb-btn-algo");
    const algoForceBtn = document.getElementById("bb-algo-force-btn");
    const algo2Btn = document.getElementById("bb-btn-algo2");
    const algo2ForceBtn = document.getElementById("bb-algo2-force-btn");
    const shareTopBtn = document.getElementById("bb-btn-share-top");
    const shareColBtn = document.getElementById("bb-open-share-btn");
    const resetTopBtn = document.getElementById("bb-btn-reset-top");
    const resetMainBtn = document.getElementById("bb-reset-btn");
    const histBtn = document.getElementById("bb-btn-history");
    const betLogsBtn = document.getElementById("bb-btn-betlogs");
    const infBtn = document.getElementById("bb-btn-infinity");
    const compactBtn = document.getElementById("bb-btn-compact");
    const layoutBtn = document.getElementById("bb-btn-layout");
    const minBtn = document.getElementById("bb-btn-min");
    const closeBtn = document.getElementById("bb-btn-close");
    const recheckAuthBtn = document.getElementById("bb-recheck-auth-btn");

    if (compactBtn) {
      compactBtn.onclick = () => {
        BB.state.compactMode = !BB.state.compactMode;
        panel.classList.toggle("bb-compact", BB.state.compactMode);
        compactBtn.classList.toggle("active", BB.state.compactMode);
        if (body.style.display === "none") {
          body.style.display = (BB.state.horizontal && window.innerWidth > 768) ? "grid" : "block";
          if (minBtn) minBtn.textContent = "−";
        }
        BB.saveState();
      };
    }

    if (recheckAuthBtn) {
      recheckAuthBtn.onclick = () => {
        chrome.storage.local.get(["ft_auth_allowed", "ft_auth_user", "ft_auth_url", "ft_auth_last_sync", "ft_auth_expires_at"], (res) => {
          BB.evaluateAuth(res);
          BB.updateLockScreen();
          if (!BB.auth.allowed) {
            const msgEl = document.getElementById("bb-lock-msg");
            if (msgEl) msgEl.innerText = "SINCRONIZANDO... DEIXE A ABA DO PAINEL FLUSHTIME LOGADA E ABERTA!";
          }
        });
      };
    }

    if (algoBtn) {
      algoBtn.onclick = () => {
        const nextState = !BB.state.algoMode;
        BB.state.algoMode = nextState;
        algoBtn.classList.toggle("active", nextState);
        if (nextState) {
          if (BB.state.algo2Mode) {
            BB.state.algo2Mode = false;
            if (algo2Btn) algo2Btn.classList.remove("active");
            if (BB.algoritmo2) {
              BB.algoritmo2.pendingEntryForBot = false;
              BB.algoritmo2.awaitingRealResult = false;
            }
            if (typeof BB.renderAlgoritmo2CardUI === "function") BB.renderAlgoritmo2CardUI();
          }

          if (typeof BB.generateSyncedAlgoPrediction === "function") {
            const hist = BB.getStampedHistory();
            if (hist.length > 0) {
              BB.algoritmo.lastEvaluatedSpinKey = BB.getSpinFingerprint(hist[0]);
            }
            BB.session.lastBetRoundKey = "";
            BB.session.betPlacedThisRound = false;
            if (BB.state.running) {
              BB.generateSyncedAlgoPrediction(hist, true);
            } else {
              BB.computeRealtimeBlitzPatterns(hist);
              BB.renderAlgoritmoCardUI();
            }
            BB.updateStatus("🧬 ALGORITMO V1 ATIVO! SINCRONIZADO POR GIRO REAL");
          }
        } else {
          if (BB.algoritmo) {
            BB.algoritmo.pendingEntryForBot = false;
            BB.algoritmo.awaitingRealResult = false;
          }
          if (typeof BB.renderAlgoritmoCardUI === "function") BB.renderAlgoritmoCardUI();
          BB.updateStatus("ALGORITMO OCULTO • USANDO GATILHOS CONFIGURADOS");
        }
        BB.saveState();
      };
    }

    if (algo2Btn) {
      algo2Btn.onclick = () => {
        const nextState = !BB.state.algo2Mode;
        BB.state.algo2Mode = nextState;
        algo2Btn.classList.toggle("active", nextState);
        if (nextState) {
          if (BB.state.algoMode) {
            BB.state.algoMode = false;
            if (algoBtn) algoBtn.classList.remove("active");
            if (BB.algoritmo) {
              BB.algoritmo.pendingEntryForBot = false;
              BB.algoritmo.awaitingRealResult = false;
            }
            if (typeof BB.renderAlgoritmoCardUI === "function") BB.renderAlgoritmoCardUI();
          }

          if (typeof BB.generateSyncedAlgo2Prediction === "function") {
            const hist = BB.getStampedHistory();
            if (hist.length > 0 && BB.algoritmo2) {
              BB.algoritmo2.lastEvaluatedSpinKey = BB.getSpinFingerprint(hist[0]);
            }
            BB.session.lastBetRoundKey = "";
            BB.session.betPlacedThisRound = false;
            if (BB.state.running) {
              BB.generateSyncedAlgo2Prediction(hist, true);
            } else {
              if (typeof BB.computeRealtimeBlitzPatterns === "function") BB.computeRealtimeBlitzPatterns(hist);
              BB.renderAlgoritmo2CardUI();
            }
            BB.updateStatus("🧬 ALGO 2 ATIVO! CALIBRANDO PARA CRAVAR O NÚMERO");
          }
        } else {
          if (BB.algoritmo2) {
            BB.algoritmo2.pendingEntryForBot = false;
            BB.algoritmo2.awaitingRealResult = false;
          }
          if (typeof BB.renderAlgoritmo2CardUI === "function") BB.renderAlgoritmo2CardUI();
          BB.updateStatus("ALGO 2 OCULTO • USANDO GATILHOS CONFIGURADOS");
        }
        BB.saveState();
      };
    }

    if (algoForceBtn) {
      algoForceBtn.onclick = () => {
        BB.state.algoForcePlay = !BB.state.algoForcePlay;
        BB.saveState();
        if (BB.state.algoForcePlay) {
          BB.session.lastBetRoundKey = "";
          BB.session.betPlacedThisRound = false;
          if (typeof BB.armCurrentAlgoSignalForImmediateBet === "function") {
            BB.armCurrentAlgoSignalForImmediateBet(BB.getStampedHistory());
          }
          BB.updateStatus("⚡ MODO MANUAL V1 LIGADO: ENTRANDO NO SINAL ATUAL!");
        } else {
          if (typeof BB.renderAlgoritmoCardUI === "function") BB.renderAlgoritmoCardUI();
          BB.updateStatus("🎯 MODO AUTO ≥96%: ROBÔ SÓ ENTRARÁ QUANDO ALGORITMO ATINGIR ≥96%");
        }
      };
    }

    if (algo2ForceBtn) {
      algo2ForceBtn.onclick = () => {
        BB.state.algo2ForcePlay = !BB.state.algo2ForcePlay;
        BB.saveState();
        if (BB.state.algo2ForcePlay) {
          BB.session.lastBetRoundKey = "";
          BB.session.betPlacedThisRound = false;
          if (typeof BB.armCurrentAlgo2SignalForImmediateBet === "function") {
            BB.armCurrentAlgo2SignalForImmediateBet(BB.getStampedHistory());
          }
          BB.updateStatus("⚡ MODO MANUAL V2 LIGADO: ENTRANDO NO SINAL DO ALGO 2!");
        } else {
          if (typeof BB.renderAlgoritmo2CardUI === "function") BB.renderAlgoritmo2CardUI();
          BB.updateStatus("🎯 MODO AUTO V2 ≥96%: AGUARDANDO EFICÁCIA ≥96%");
        }
      };
    }

    const algoGaleInput = document.getElementById("bb-algo-max-gale");
    if (algoGaleInput) {
      const onAlgoGaleChange = () => {
        const parsed = parseInt(algoGaleInput.value, 10);
        if (!isNaN(parsed)) {
          BB.state.algoMaxGale = Math.min(5, Math.max(0, parsed));
          BB.saveState();
        }
      };
      algoGaleInput.addEventListener("input", onAlgoGaleChange);
      algoGaleInput.addEventListener("change", onAlgoGaleChange);
    }

    const algo2GaleInput = document.getElementById("bb-algo2-max-gale");
    if (algo2GaleInput) {
      const onAlgo2GaleChange = () => {
        const parsed = parseInt(algo2GaleInput.value, 10);
        if (!isNaN(parsed)) {
          BB.state.algo2MaxGale = Math.min(5, Math.max(0, parsed));
          BB.saveState();
        }
      };
      algo2GaleInput.addEventListener("input", onAlgo2GaleChange);
      algo2GaleInput.addEventListener("change", onAlgo2GaleChange);
    }

    shareTopBtn.onclick = () => BB.openShareModal(null);
    shareColBtn.onclick = () => BB.openShareModal(null);
    resetTopBtn.onclick = () => BB.resetSessionCompletely(false);
    resetMainBtn.onclick = () => BB.resetSessionCompletely(false);

    histBtn.onclick = () => {
      const modal = document.getElementById("bb-history-modal");
      if (!modal) return;
      BB.historyModalOpen = true;
      modal.style.display = "flex";
      BB.render600HistoryGrid();
    };

    if (betLogsBtn) {
      betLogsBtn.onclick = () => {
        const modal = document.getElementById("bb-betlogs-modal");
        if (!modal) return;
        BB.betLogsModalOpen = true;
        modal.style.display = "flex";
        BB.renderBetLogsModal();
      };
    }

    infBtn.onclick = () => {
      BB.state.infinityMode = !BB.state.infinityMode;
      infBtn.classList.toggle("active", BB.state.infinityMode);
      if (!BB.state.infinityMode) {
        BB.session.carryoverGaleLevel = 0;
        BB.updateStatus("GALE INFINITO DESATIVADO");
      } else {
        BB.updateStatus("∞ GALE INFINITO ATIVADO (ATÉ ACERTAR)");
      }
      BB.saveState();
    };

    panel.querySelectorAll(".bb-theme-dot").forEach(dot => {
      dot.onclick = () => { BB.state.theme = dot.dataset.theme; BB.applyThemeClass(panel); BB.saveState(); };
    });

    layoutBtn.onclick = () => {
      BB.state.horizontal = !BB.state.horizontal;
      BB.state.customWidth = null;
      BB.state.customHeight = null;
      panel.style.height = "";
      if (BB.state.horizontal) {
        panel.classList.add("bb-horizontal");
        layoutBtn.classList.add("active");
        panel.style.width = "";
        if (window.innerWidth > 768) { panel.style.top = "auto"; panel.style.bottom = "14px"; panel.style.left = "225px"; panel.style.right = "auto"; }
      } else {
        panel.classList.remove("bb-horizontal");
        layoutBtn.classList.remove("active");
        panel.style.width = "";
        if (window.innerWidth > 768) { panel.style.top = "40px"; panel.style.bottom = "auto"; panel.style.left = "auto"; panel.style.right = "20px"; }
      }
      BB.saveState();
    };

    minBtn.onclick = () => {
      if (body.style.display === "none") {
        body.style.display = (BB.state.horizontal && window.innerWidth > 768) ? "grid" : "block";
        if (BB.state.customHeight && window.innerWidth > 768) panel.style.height = `${BB.state.customHeight}px`;
        minBtn.textContent = "−";
      } else {
        body.style.display = "none";
        panel.style.height = "auto";
        minBtn.textContent = "+";
      }
    };

    closeBtn.onclick = () => {
      if (body.style.display === "none") {
        body.style.display = (BB.state.horizontal && window.innerWidth > 768) ? "grid" : "block";
        if (BB.state.customHeight && window.innerWidth > 768) panel.style.height = `${BB.state.customHeight}px`;
      } else {
        body.style.display = "none";
        panel.style.height = "auto";
      }
    };

    const syncInputs = () => {
      const cVal = parseFloat(document.getElementById("bb-bet-color").value);
      const wVal = parseFloat(document.getElementById("bb-bet-white").value);
      const gMult = parseFloat(document.getElementById("bb-gale-mult").value);
      const sWin = parseFloat(document.getElementById("bb-stop-win").value);
      const sLoss = parseFloat(document.getElementById("bb-stop-loss").value);

      if (!isNaN(cVal) && cVal > 0) BB.state.betColorVal = cVal;
      if (!isNaN(wVal) && wVal >= 0) BB.state.betWhiteVal = wVal;
      BB.state.coverWhite = document.getElementById("bb-cover-white").checked;
      if (!BB.state.coverWhite) {
        if (BB.state.algoMode && BB.algoritmo && BB.algoritmo.currentColor === "B" && typeof BB.generateSyncedAlgoPrediction === "function") {
          BB.generateSyncedAlgoPrediction(BB.getStampedHistory(), true);
        }
        if (BB.state.algo2Mode && BB.algoritmo2 && BB.algoritmo2.currentColor === "B" && typeof BB.generateSyncedAlgo2Prediction === "function") {
          BB.generateSyncedAlgo2Prediction(BB.getStampedHistory(), true);
        }
      }
      if (!isNaN(gMult) && gMult >= 1) BB.state.galeMult = gMult;
      if (!isNaN(sWin) && sWin >= 0) BB.state.stopWin = sWin;
      if (!isNaN(sLoss) && sLoss >= 0) BB.state.stopLoss = sLoss;

      BB.state.scheduledStartEnabled = document.getElementById("bb-sched-start-enabled").checked;
      BB.state.scheduledStartTime = document.getElementById("bb-sched-start-time").value.trim();

      if (BB.state.scheduledStartEnabled) {
        const targetMs = BB.computeNextStartTimestampMs(BB.state.scheduledStartTime);
        if (targetMs > 0) BB.session.scheduledStartTargetMs = targetMs;
        else { BB.session.scheduledStartTargetMs = 0; if (!BB.state.running) BB.updateStatus("⚠️ HORÁRIO INVÁLIDO (USE EX: 14:00)"); }
      } else {
        BB.session.scheduledStartTargetMs = 0;
        if (!BB.state.running && BB.session.scheduledRestartAtMs === 0) BB.updateStatus("---- AGUARDANDO INICIAR ----");
      }

      BB.state.scheduledStopEnabled = document.getElementById("bb-sched-stop-enabled").checked;
      BB.state.scheduledStopTime = document.getElementById("bb-sched-stop-time").value.trim();

      if (BB.state.scheduledStopEnabled) {
        const stopTargetMs = BB.computeNextStartTimestampMs(BB.state.scheduledStopTime);
        if (stopTargetMs > 0) BB.session.scheduledStopTargetMs = stopTargetMs;
        else { BB.session.scheduledStopTargetMs = 0; BB.updateStatus("⚠️ HORÁRIO DE DESLIGAR INVÁLIDO (USE EX: 18:00)"); }
      } else {
        BB.session.scheduledStopTargetMs = 0;
      }

      BB.state.autoRestartEnabled = document.getElementById("bb-restart-enabled").checked;
      BB.state.autoRestartDelay = document.getElementById("bb-restart-delay").value.trim();
      BB.state.restartOnStopLoss = document.getElementById("bb-restart-stoploss").checked;

      if (!BB.state.autoRestartEnabled && BB.session.scheduledRestartAtMs > 0) {
        BB.session.scheduledRestartAtMs = 0;
        BB.session.scheduledReason = "";
        BB.updateStatus("---- REINÍCIO AUTO DESLIGADO ----");
      }

      BB.updateScheduleSwitchesUI();
      BB.state.autoWithdrawOnWin = document.getElementById("bb-auto-withdraw").checked;
      BB.state.withdrawMode = document.getElementById("bb-withdraw-mode").value;
      const wdVal = parseFloat(document.getElementById("bb-withdraw-value").value);
      if (!isNaN(wdVal) && wdVal >= 0) BB.state.withdrawValue = wdVal;

      BB.saveState();
    };

    [
      "bb-bet-color", "bb-bet-white", "bb-cover-white", "bb-gale-mult",
      "bb-stop-win", "bb-stop-loss", "bb-sched-start-enabled", "bb-sched-start-time",
      "bb-sched-stop-enabled", "bb-sched-stop-time", "bb-restart-enabled", "bb-restart-delay",
      "bb-restart-stoploss", "bb-auto-withdraw", "bb-withdraw-mode", "bb-withdraw-value"
    ].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.addEventListener("input", syncInputs); el.addEventListener("change", syncInputs); }
    });

    const newGaleEl = document.getElementById("bb-new-gale");
    if (newGaleEl) {
      const onGaleChange = () => {
        const parsed = parseInt(newGaleEl.value, 10);
        if (isNaN(parsed)) return;
        const requestedGales = Math.min(5, Math.max(0, parsed));
        BB.state.newTriggerGale = requestedGales;
        BB.saveState();
        if (BB.session.activeBet && !BB.session.activeBet.isAlgo && !BB.session.activeBet.isAlgo2 && requestedGales > BB.session.activeBet.maxGale) {
          BB.session.activeBet.maxGale = requestedGales;
          BB.updateStatus(`🛡️ PROTEÇÃO EXTRA: JOGADA ATUAL ESTENDIDA ATÉ G${requestedGales}!`);
        }
      };
      newGaleEl.addEventListener("input", onGaleChange);
      newGaleEl.addEventListener("change", onGaleChange);
    }

    document.getElementById("bb-new-type").onchange = (e) => BB.updatePatternPlaceholder(e.target.value);
    document.getElementById("bb-cancel-edit-btn").onclick = () => BB.cancelEditTrigger();

    document.getElementById("bb-add-trigger").onclick = () => {
      if (!BB.auth.allowed) return;
      let type = document.getElementById("bb-new-type").value;
      const pattern = document.getElementById("bb-new-pattern").value.toUpperCase().replace(/\s+/g, "");
      const target = document.getElementById("bb-new-target").value;
      const maxGale = Math.min(5, Math.max(0, parseInt(document.getElementById("bb-new-gale").value) || 0));

      if (!pattern) return alert("Preencha o padrão ou os minutos!");

      if (/^\d{2}(,\d{2})*\+([APB]|\d{1,2})(,([APB]|\d{1,2}))*(\+\d{1,3})?$/.test(pattern)) {
        type = "min_combo";
      }

      if ((type === "seq" || type === "combo") && /^([APB]|\d{1,2})(,([APB]|\d{1,2}))*\+\d{1,3}$/.test(pattern)) type = "num_slots";
      if (type === "num_slots" && !/^([APB]|\d{1,2})(,([APB]|\d{1,2}))*\+\d{1,3}$/.test(pattern)) return alert("Formato inválido! Use ex: 14+20, 5+6 ou P,B,A,A+27");
      if (type === "combo" && /^\d{1,2}\+\d{1,2}(,\d{1,2})+$/.test(pattern)) type = "num_min";
      if (type === "num_min" && !/^\d{1,2}\+\d{1,2}(,\d{1,2})*$/.test(pattern)) return alert("Formato inválido! Use Número + Minuto(s), ex: 8+15 ou 8+01,03,15");
      if (type === "min_combo" && !/^\d{1,2}(,\d{1,2})*\+([APB]|\d{1,2})(,([APB]|\d{1,2}))*(\+\d{1,3})?$/.test(pattern)) {
        return alert("Formato inválido! Use Min+Cor ou Min+Cor+Casas, ex: 01+B ou 05+B+45");
      }

      if (BB.editingTriggerId !== null) {
        if (BB.triggerExists(type, pattern, target, BB.editingTriggerId)) { BB.updateStatus("⚠️ JÁ EXISTE UM GATILHO IDÊNTICO!"); return; }
        const trig = BB.state.triggers.find(x => x.id === BB.editingTriggerId);
        if (trig) { trig.type = type; trig.pattern = pattern; trig.target = target; trig.maxGale = maxGale; }
        BB.cancelEditTrigger();
        BB.saveState();
        BB.renderTriggers();
        BB.updateStatus(`✏️ GATILHO ${pattern} ATUALIZADO!`);
        return;
      }

      if (!BB.addTriggerUnique(type, pattern, target, maxGale)) { BB.updateStatus("⚠️ ESSE GATILHO JÁ ESTÁ NA LISTA!"); return; }
      document.getElementById("bb-new-pattern").value = "";
      BB.saveState();
      BB.renderTriggers();
      BB.updateStatus(`✅ GATILHO ${pattern} ADICIONADO!`);
    };

    document.getElementById("bb-power-btn").onclick = () => {
      if (!BB.auth.allowed) return;
      if (BB.state.running) BB.forceStopBot("---- ROBÔ PAUSADO ----", false);
      else BB.startBotNow("");
    };

    document.getElementById("bb-test-btn").onclick = async () => {
      if (!BB.auth.allowed || BB.session.isExecuting) return;
      if (!BB.isBettingOpen()) { BB.updateStatus("⏳ AGUARDE ABRIR APOSTAS!"); return; }
      await BB.placeBets("A", 0, "TESTE");
    };

    document.getElementById("bb-test-withdraw-btn").onclick = async () => {
      if (!BB.auth.allowed || BB.session.isWithdrawing) return;
      syncInputs();
      const baseProfit = BB.session.profit > 0 ? BB.session.profit : BB.state.stopWin;
      await BB.executeAutoWithdrawPix(BB.calculateWithdrawAmount(baseProfit));
    };
  };

  BB.renderTriggers = () => {
    const list = document.getElementById("bb-triggers-list");
    const countBadge = document.getElementById("bb-trig-count-badge");
    if (!list) return;
    if (countBadge) countBadge.textContent = `⚙️ Gatilhos Configurados (${BB.state.triggers.length})`;
    list.innerHTML = "";
    const colorMap = { A: "Vitória Amarelo", P: "Vitória Preto", B: "Vitória Branco", FOLLOW: "Seguir Última Cor" };

    BB.state.triggers.forEach((t) => {
      const item = document.createElement("div");
      const isEditing = BB.editingTriggerId === t.id;
      item.className = `bb-trigger-item ${isEditing ? "editing" : ""}`;
      const prefix = t.type === "seq" ? "Seq:"
        : t.type === "combo" ? "Padrão:"
        : t.type === "num_slots" ? "Casas:"
        : t.type === "num_min" ? "Núm+Min:"
        : t.type === "min_combo" ? "Min+Cor:"
        : "Min:";
      const targetColor = t.target === "FOLLOW" ? "#38bdf8" : (t.target === "A" ? "#facc15" : (t.target === "B" ? "#ffffff" : "#e2e8f0"));

      item.innerHTML = `
        <div class="bb-trigger-left">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke-width="2" style="flex-shrink:0;"><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>
          <div class="bb-trigger-info">
            <span style="font-weight:700;color:#fff;">${prefix} ${t.pattern}</span>
            <span style="color:#94a3b8;font-size:11px;">Alvo: <b style="color:${targetColor};">${colorMap[t.target] || t.target}</b> &nbsp;|&nbsp; Gales: ${t.maxGale}</span>
          </div>
        </div>
        <div class="bb-trigger-actions">
          <input type="checkbox" ${t.active ? "checked" : ""} data-id="${t.id}" class="bb-trig-toggle">
          <button class="bb-act-btn bb-edit-btn" data-id="${t.id}" title="Editar"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg></button>
          <button class="bb-act-btn bb-share-one-btn" data-id="${t.id}" title="Compartilhar"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4"><circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/><line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/></svg></button>
          <button class="bb-act-btn bb-del-btn" data-id="${t.id}" title="Excluir"><svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg></button>
        </div>
      `;
      list.appendChild(item);
    });

    list.querySelectorAll(".bb-trig-toggle").forEach(cb => {
      cb.onchange = (e) => { const trig = BB.state.triggers.find(x => x.id === Number(e.target.dataset.id)); if (trig) trig.active = e.target.checked; BB.saveState(); };
    });
    list.querySelectorAll(".bb-edit-btn").forEach(btn => {
      btn.onclick = (e) => { const trig = BB.state.triggers.find(x => x.id === Number(e.target.closest(".bb-edit-btn").dataset.id)); if (trig) BB.startEditTrigger(trig); };
    });
    list.querySelectorAll(".bb-share-one-btn").forEach(btn => {
      btn.onclick = (e) => { const trig = BB.state.triggers.find(x => x.id === Number(e.target.closest(".bb-share-one-btn").dataset.id)); if (trig) BB.openShareModal(trig); };
    });
    list.querySelectorAll(".bb-del-btn").forEach(btn => {
      btn.onclick = (e) => {
        const id = Number(e.target.closest(".bb-del-btn").dataset.id);
        if (BB.editingTriggerId === id) BB.cancelEditTrigger();
        BB.state.triggers = BB.state.triggers.filter(x => x.id !== id);
        BB.saveState();
        BB.renderTriggers();
      };
    });
  };

  // =========================================================================
  // MOTOR PRINCIPAL (PROCESSA GATILHOS, ALGORITMO V1/V2 E LIMITES)
  // =========================================================================
  BB.forceStopBot = (statusMessage, keepSchedule = false) => {
    BB.state.running = false;
    BB.session.activeBet = null;
    BB.session.carryoverGaleLevel = 0;
    BB.session.betPlacedThisRound = false;
    if (BB.algoritmo) {
      BB.algoritmo.pendingEntryForBot = false;
      BB.algoritmo.awaitingRealResult = false;
    }
    if (BB.algoritmo2) {
      BB.algoritmo2.pendingEntryForBot = false;
      BB.algoritmo2.awaitingRealResult = false;
    }
    if (typeof BB.renderAlgoritmoCardUI === "function") BB.renderAlgoritmoCardUI();
    if (typeof BB.renderAlgoritmo2CardUI === "function") BB.renderAlgoritmo2CardUI();
    if (!keepSchedule) { BB.session.scheduledRestartAtMs = 0; BB.session.scheduledReason = ""; }
    BB.saveState();
    const btn = document.getElementById("bb-power-btn");
    if (btn) { btn.innerHTML = "▶ INICIAR ROBÔ"; btn.className = "bb-btn bb-btn-start"; }
    if (statusMessage) BB.updateStatus(statusMessage);
  };

  BB.startBotNow = (customStatus = "") => {
    if (!BB.auth.allowed) return;
    BB.state.running = true;
    BB.session.scheduledRestartAtMs = 0;
    BB.session.scheduledReason = "";
    BB.session.scheduledStartTargetMs = 0;
    BB.session.peakProfit = Math.max(0, Math.round((Number(BB.session.profit) || 0) * 100) / 100);
    BB.session.activeBet = null;
    BB.session.carryoverGaleLevel = 0;
    BB.session.betPlacedThisRound = false;

    const history = BB.getStampedHistory();
    if (history && history.length > 0) {
      const currentKey = BB.getSpinFingerprint(history[0]);
      BB.session.lastProcessedKey = currentKey;
      BB.session.lastEvaluatedSpinMeta = {
        color: BB.mapServerColor(history[0].color, history[0].num),
        num: Number(history[0].num),
        ts: Number(history[0].ts) || Date.now()
      };
      if (BB.algoritmo) BB.algoritmo.lastEvaluatedSpinKey = currentKey;
      if (BB.algoritmo2) BB.algoritmo2.lastEvaluatedSpinKey = currentKey;
    }

    BB.session.lastBetRoundKey = "";

    if (BB.state.algoMode && typeof BB.generateSyncedAlgoPrediction === "function") {
      BB.generateSyncedAlgoPrediction(history, true);
    }
    if (BB.state.algo2Mode && typeof BB.generateSyncedAlgo2Prediction === "function") {
      BB.generateSyncedAlgo2Prediction(history, true);
    }

    if (BB.state.scheduledStartEnabled) {
      BB.state.scheduledStartEnabled = false;
      const startChk = document.getElementById("bb-sched-start-enabled");
      if (startChk) startChk.checked = false;
      BB.updateScheduleSwitchesUI();
    }
    if (BB.state.scheduledStopEnabled) BB.session.scheduledStopTargetMs = BB.computeNextStartTimestampMs(BB.state.scheduledStopTime);

    BB.saveState();
    const btn = document.getElementById("bb-power-btn");
    if (btn) { btn.innerHTML = "■ PARAR ROBÔ"; btn.className = "bb-btn bb-btn-stop"; }

    BB.updateStatus(
      customStatus ||
      (BB.state.algo2Mode
        ? `🧬 ALGO 2 ATIVO (${BB.algoritmo2?.efficacy || 10}% EFICÁCIA) • ALVO #${BB.algoritmo2?.currentNum}`
        : BB.state.algoMode
          ? `🧬 ALGORITMO V1 ATIVO (${BB.algoritmo?.efficacy || 10}% EFICÁCIA) • SINAL #${BB.algoritmo?.currentNum}`
          : "---- MONITORANDO GIROS ----")
    );
  };

  BB.resetSessionCompletely = (keepRunning = false) => {
    BB.session.profit = 0;
    BB.session.peakProfit = 0;
    BB.session.wins = 0;
    BB.session.losses = 0;
    BB.session.activeBet = null;
    BB.session.carryoverGaleLevel = 0;
    BB.session.betPlacedThisRound = false;
    BB.session.slotEntriesCount = {};
    BB.session.lastBetTimestampMs = Date.now();
    BB.session.scheduledRestartAtMs = 0;
    BB.session.scheduledReason = "";
    BB.saveSessionStats();

    const history = BB.getStampedHistory();
    if (history && history.length > 0) {
      const currentKey = BB.getSpinFingerprint(history[0]);
      BB.session.lastProcessedKey = currentKey;
      BB.session.lastBetRoundKey = "";
      BB.session.lastEvaluatedSpinMeta = {
        color: BB.mapServerColor(history[0].color, history[0].num),
        num: Number(history[0].num),
        ts: Number(history[0].ts) || Date.now()
      };
      if (BB.algoritmo) BB.algoritmo.lastEvaluatedSpinKey = currentKey;
      if (BB.algoritmo2) BB.algoritmo2.lastEvaluatedSpinKey = currentKey;
    }

    if (BB.state.algoMode && BB.state.running && typeof BB.generateSyncedAlgoPrediction === "function") {
      BB.generateSyncedAlgoPrediction(history, true);
    }
    if (BB.state.algo2Mode && BB.state.running && typeof BB.generateSyncedAlgo2Prediction === "function") {
      BB.generateSyncedAlgo2Prediction(history, true);
    }

    BB.updateStatsUI();
    BB.playBeep(1750, 0.15);
    if (!keepRunning) {
      BB.updateStatus(BB.state.running ? "↻ SESSÃO RESETADA! AGUARDANDO PRÓXIMA PEDRA..." : "↻ SESSÃO RESETADA! PRONTO PARA INICIAR");
    }
  };

  BB.checkStopLimits = async () => {
    const currentProfit = Math.round(BB.session.profit * 100) / 100;
    const stopWinVal = Math.abs(Number(BB.state.stopWin) || 0);
    const stopLossVal = Math.abs(Number(BB.state.stopLoss) || 0);
    const delayMs = BB.state.autoRestartEnabled ? BB.parseRestartDelayMs(BB.state.autoRestartDelay) : 0;

    if (currentProfit > BB.session.peakProfit) BB.session.peakProfit = currentProfit;

    if (stopWinVal > 0 && currentProfit >= stopWinVal) {
      BB.playBeep(2600, 0.35);
      if (delayMs > 0) {
        BB.session.scheduledRestartAtMs = Date.now() + delayMs;
        BB.session.scheduledReason = "STOP WIN";
        BB.forceStopBot(`🏆 STOP WIN (+R$ ${currentProfit.toFixed(2)}) • REINÍCIO EM ${BB.formatCountdownMs(delayMs)}`, true);
      } else {
        BB.forceStopBot(`🏆 STOP WIN ATINGIDO! (+R$ ${currentProfit.toFixed(2)})`, false);
      }
      if (BB.state.autoWithdrawOnWin !== false) {
        const withdrawAmount = BB.calculateWithdrawAmount(currentProfit);
        if (withdrawAmount > 0) await BB.executeAutoWithdrawPix(withdrawAmount);
      }
      return true;
    }

    if (stopLossVal > 0) {
      const peak = Math.max(0, Math.round((Number(BB.session.peakProfit) || 0) * 100) / 100);
      const drawdownFromPeak = Math.round((peak - currentProfit) * 100) / 100;
      if (drawdownFromPeak >= stopLossVal) {
        BB.playBeep(900, 0.45);
        const profitSign = currentProfit >= 0 ? "+" : "";
        const peakInfo = peak > 0 ? ` • PICO +R$ ${peak.toFixed(2)}` : "";
        if (delayMs > 0 && BB.state.restartOnStopLoss) {
          BB.session.scheduledRestartAtMs = Date.now() + delayMs;
          BB.session.scheduledReason = "STOP LOSS";
          BB.forceStopBot(`🛑 STOP LOSS (${profitSign}R$ ${currentProfit.toFixed(2)}${peakInfo}) • REINÍCIO EM ${BB.formatCountdownMs(delayMs)}`, true);
        } else {
          BB.forceStopBot(`🛑 STOP LOSS ATINGIDO! (${profitSign}R$ ${currentProfit.toFixed(2)}${peakInfo})`, false);
        }
        return true;
      }
    }
    return false;
  };

  BB.processCycle = async () => {
    const history = BB.getStampedHistory();
    if (history.length === 0) return;

    const nextSlot = BB.getNextSlotInfo(history);
    BB.updateLiveStonesUI(history);

    if (BB.state.scheduledStopEnabled && BB.session.scheduledStopTargetMs > 0 && BB.auth.allowed) {
      if (BB.session.scheduledStopTargetMs - Date.now() <= 0) {
        const stoppedTime = BB.state.scheduledStopTime;
        BB.state.scheduledStopEnabled = false;
        BB.session.scheduledStopTargetMs = 0;
        const stopChk = document.getElementById("bb-sched-stop-enabled");
        if (stopChk) stopChk.checked = false;
        BB.updateScheduleSwitchesUI();
        BB.saveState();
        BB.playBeep(1100, 0.35);
        BB.forceStopBot(`⏰ ROBÔ DESLIGADO NO HORÁRIO AGENDADO (${stoppedTime})!`, false);
        return;
      }
    }

    if (!BB.state.running && BB.state.scheduledStartEnabled && BB.session.scheduledStartTargetMs > 0 && BB.auth.allowed) {
      const remStart = BB.session.scheduledStartTargetMs - Date.now();
      if (remStart <= 0) {
        BB.playBeep(2200, 0.3);
        BB.startBotNow(`⏰ ROBÔ INICIADO NO HORÁRIO AGENDADO (${BB.state.scheduledStartTime})!`);
      } else if (BB.session.scheduledRestartAtMs === 0) {
        BB.updateStatus(`⏰ AGENDADO PARA ${BB.state.scheduledStartTime} (EM ${BB.formatCountdownMs(remStart)})`);
        return;
      }
    }

    if (!BB.state.running && BB.session.scheduledRestartAtMs > 0 && BB.auth.allowed) {
      const remaining = BB.session.scheduledRestartAtMs - Date.now();
      if (remaining <= 0) {
        BB.resetSessionCompletely(true);
        BB.startBotNow("🔄 AUTO-REINÍCIO CONCLUÍDO! MONITORANDO...");
      } else {
        const icon = BB.session.scheduledReason === "STOP WIN" ? "🏆" : "🛑";
        BB.updateStatus(`${icon} ${BB.session.scheduledReason} • REINICIANDO EM ${BB.formatCountdownMs(remaining)}`);
      }
      return;
    }

    if (!BB.auth.allowed || !BB.state.running || BB.session.isExecuting || BB.session.isWithdrawing) return;

    if (BB.state.algoMode && typeof BB.generateSyncedAlgoPrediction === "function") {
      if (BB.algoritmo.currentNum === null) {
        BB.generateSyncedAlgoPrediction(history, true);
      } else {
        BB.renderAlgoritmoCardUI();
      }
    }

    if (BB.state.algo2Mode && typeof BB.generateSyncedAlgo2Prediction === "function") {
      if (BB.algoritmo2.currentNum === null) {
        BB.generateSyncedAlgo2Prediction(history, true);
      } else {
        BB.renderAlgoritmo2CardUI();
      }
    }

    const lastSpin = history[0];
    const currentKey = BB.getSpinFingerprint(lastSpin);
    let justHadLoss = false;

    if (currentKey !== BB.session.lastProcessedKey) {
      const isFirstRun = BB.session.lastProcessedKey === "";
      BB.session.lastProcessedKey = currentKey;

      const realSpinColor = BB.mapServerColor(lastSpin.color, lastSpin.num);
      const realSpinNum = Number(lastSpin.num);
      const spinTs = Number(lastSpin.ts) || Date.now();

      // Deduplicação contra troca de ID (DOM -> API oficial da Blitz para a mesma pedra)
      const prevMeta = BB.session.lastEvaluatedSpinMeta;
      const isDuplicateSameSpin = !!(
        prevMeta &&
        prevMeta.color === realSpinColor &&
        prevMeta.num === realSpinNum &&
        Math.abs(spinTs - prevMeta.ts) < 16000
      );

      if (isDuplicateSameSpin) {
        if (BB.session.activeBet && BB.session.activeBet.placedAfterSpinKey) {
          BB.session.activeBet.placedAfterSpinKey = currentKey;
        }
        if (BB.session.lastBetRoundKey) {
          BB.session.lastBetRoundKey = currentKey;
        }
        return;
      }

      BB.session.lastEvaluatedSpinMeta = { color: realSpinColor, num: realSpinNum, ts: spinTs };
      BB.session.betPlacedThisRound = false;
      let holdAlgoSignalForGale = false;

      if (!isFirstRun && BB.session.activeBet && currentKey !== BB.session.activeBet.placedAfterSpinKey) {
        const bet = BB.session.activeBet;

        const cStake = Number(bet.cStake) || 0;
        const wStake = Number(bet.wStake) || 0;
        const hasWhiteCover = !!bet.coverWhite && wStake > 0;

        let won = false;
        let roundNet = 0;
        let totalSpent = 0;

        if (bet.target === "B") {
          totalSpent = wStake;
          if (realSpinColor === "B") {
            won = true;
            roundNet = wStake * 13;
          } else {
            won = false;
            roundNet = -wStake;
          }
        } else {
          totalSpent = cStake + (hasWhiteCover ? wStake : 0);
          if (realSpinColor === bet.target) {
            won = true;
            roundNet = (cStake * 2) - totalSpent;
          } else if (realSpinColor === "B" && hasWhiteCover) {
            won = true;
            roundNet = (wStake * 14) - totalSpent;
          } else {
            won = false;
            roundNet = -totalSpent;
          }
        }

        roundNet = Math.round(roundNet * 100) / 100;

        BB.recordBetLog({
          pattern: bet.pattern,
          target: bet.target,
          coverWhite: hasWhiteCover,
          gale: bet.gale,
          stake: totalSpent,
          resultColor: realSpinColor,
          resultNum: isNaN(realSpinNum) ? lastSpin.num : realSpinNum,
          won,
          net: roundNet
        });

        BB.session.profit = Math.round((BB.session.profit + roundNet) * 100) / 100;
        if (BB.session.profit > BB.session.peakProfit) BB.session.peakProfit = BB.session.profit;

        if (won) {
          BB.session.wins++;
          BB.session.activeBet = null;
          BB.session.carryoverGaleLevel = 0;
          BB.saveSessionStats();
          BB.updateStatsUI();
          const winPrefix = bet.isAlgo2 ? "🧬✅ ALGO2 GREEN!" : (bet.isAlgo ? "🧬✅ ALGO GREEN!" : "✅ GREEN!");
          BB.updateStatus(`${winPrefix} APOSTA ${bet.target} → CAIU ${realSpinColor} (${lastSpin.num})`);
          if (await BB.checkStopLimits()) return;
        } else {
          const livePanelGale = bet.isAlgo2
            ? (typeof BB.getAlgo2MaxGale === "function" ? BB.getAlgo2MaxGale() : 1)
            : bet.isAlgo
              ? (typeof BB.getAlgoMaxGale === "function" ? BB.getAlgoMaxGale() : 1)
              : Math.min(5, Math.max(0, parseInt(document.getElementById("bb-new-gale")?.value) || 0));
          const effectiveMaxGale = (bet.isAlgo || bet.isAlgo2) ? livePanelGale : Math.max(bet.maxGale, livePanelGale);
          const triggerMaxAllowedGale = bet.startGale + effectiveMaxGale;

          if (bet.gale < triggerMaxAllowedGale) {
            bet.gale++;
            if (bet.isAlgo) holdAlgoSignalForGale = true;
            BB.session.betPlacedThisRound = false;
            BB.session.lastBetRoundKey = "";
            if (bet.followLastColor && (realSpinColor === "A" || realSpinColor === "P")) bet.target = realSpinColor;
            BB.saveSessionStats();
            BB.updateStatsUI();
            const followTag = bet.followLastColor ? ` → SEGUINDO ${bet.target === "A" ? "AMARELO" : "PRETO"}` : "";
            const galePrefix = bet.isAlgo2 ? "🧬⚠️ ALGO2" : (bet.isAlgo ? "🧬⚠️ ALGO" : "⚠️");
            BB.updateStatus(`${galePrefix} ERROU ${bet.target} (CAIU ${realSpinColor}) • PREPARANDO GALE ${bet.gale}${followTag}...`);
          } else {
            BB.session.losses++;
            BB.session.betPlacedThisRound = false;
            BB.session.lastBetRoundKey = "";
            justHadLoss = true;
            BB.session.carryoverGaleLevel = BB.state.infinityMode ? (bet.gale + 1) : 0;
            BB.session.activeBet = null;
            BB.saveSessionStats();
            BB.updateStatsUI();
            const lossPrefix = bet.isAlgo2 ? "🧬❌ ALGO2 LOSS" : (bet.isAlgo ? "🧬❌ ALGO LOSS" : "❌ LOSS");
            BB.updateStatus(BB.state.infinityMode
              ? `∞ LOSS NO G${effectiveMaxGale}! PRÓXIMA ENTRADA NO GALE ${BB.session.carryoverGaleLevel}`
              : `${lossPrefix} NO G${effectiveMaxGale} (APOSTA ${bet.target} → CAIU ${realSpinColor})!`
            );
            if (await BB.checkStopLimits()) return;
          }
        }
      }

      if (!isFirstRun && BB.state.algoMode && typeof BB.onRealBlitzSpinForAlgoritmo === "function") {
        BB.onRealBlitzSpinForAlgoritmo({ ...lastSpin, color: realSpinColor }, currentKey, history, holdAlgoSignalForGale);
      }
      if (!isFirstRun && BB.state.algo2Mode && typeof BB.onRealBlitzSpinForAlgoritmo2 === "function") {
        BB.onRealBlitzSpinForAlgoritmo2({ ...lastSpin, color: realSpinColor }, currentKey, history, false);
        // Se houver Gale pendente no ALGO 2, atualiza o alvo do Gale para o novo número/cor recalibrado
        if (BB.session.activeBet && BB.session.activeBet.isAlgo2 && BB.algoritmo2 && BB.algoritmo2.currentColor) {
          const newTarget = BB.getStrictColorFromNumber(BB.algoritmo2.currentNum) || BB.algoritmo2.currentColor;
          const allowW = typeof BB.isCoverWhiteEnabled === "function" ? BB.isCoverWhiteEnabled() : !!BB.state.coverWhite;
          if (newTarget !== "B" || allowW) {
            BB.session.activeBet.target = newTarget;
            BB.session.activeBet.pattern = `🧬 ALGO2 #${BB.algoritmo2.currentNum} (${BB.algoritmo2.efficacy}%) → ${newTarget === "B" ? "Branco" : newTarget === "A" ? "Amarelo" : "Preto"}`;
          }
        }
      }
    }

    const betStatus = BB.getBettingStatus();
    const isPendingGale = !!(BB.session.activeBet && BB.session.activeBet.gale > BB.session.activeBet.startGale);
    const minCooldownMs = (isPendingGale || justHadLoss) ? 1600 : 2500;
    const cooldownOk = (Date.now() - BB.session.lastBetTimestampMs) > minCooldownMs;
    const roundNotBetYet = currentKey !== "" && currentKey !== BB.session.lastBetRoundKey;

    if (betStatus.open && betStatus.hasEnoughTime && !BB.session.betPlacedThisRound && cooldownOk && (isPendingGale || roundNotBetYet)) {
      if (!betStatus.waitedOpenDelay) {
        const remWait = Math.max(0.1, (2000 - betStatus.elapsedOpenMs) / 1000).toFixed(1);
        BB.updateStatus(`⏳ APOSTAS ABERTAS • AGUARDANDO ${remWait}s PARA ENTRAR...`);
        return;
      }

      if (isPendingGale) {
        const anchorKey = currentKey;
        BB.session.betPlacedThisRound = true;
        BB.session.lastBetRoundKey = anchorKey;
        const res = await BB.placeBets(BB.session.activeBet.target, BB.session.activeBet.gale, `${BB.session.activeBet.pattern} G${BB.session.activeBet.gale}`);
        if (res && res.ok) {
          BB.session.lastProcessedKey = anchorKey;
          BB.session.lastBetRoundKey = anchorKey;
          BB.session.activeBet.placedAfterSpinKey = anchorKey;
          BB.session.activeBet.cStake = res.cStake;
          BB.session.activeBet.wStake = res.wStake;
          BB.session.activeBet.coverWhite = res.coveredWhite;
        } else {
          BB.session.betPlacedThisRound = false;
          BB.session.lastBetRoundKey = "";
        }
        return;
      }

      if (!BB.session.activeBet) {
        const initialGale = BB.state.infinityMode ? BB.session.carryoverGaleLevel : 0;

        if (BB.state.algo2Mode && typeof BB.consumeAlgoritmo2EntryIfReady === "function") {
          const algo2Entry = BB.consumeAlgoritmo2EntryIfReady();
          if (algo2Entry) {
            const anchorKey = currentKey;
            BB.session.betPlacedThisRound = true;
            BB.session.lastBetRoundKey = anchorKey;
            const res = await BB.placeBets(algo2Entry.target, initialGale, algo2Entry.label);
            if (res && res.ok) {
              BB.session.lastProcessedKey = anchorKey;
              BB.session.lastBetRoundKey = anchorKey;
              BB.session.activeBet = {
                triggerId: null,
                pattern: algo2Entry.label,
                isAlgo: false,
                isAlgo2: true,
                followLastColor: false,
                target: algo2Entry.target,
                startGale: initialGale,
                gale: initialGale,
                maxGale: BB.getAlgo2MaxGale(),
                cStake: res.cStake,
                wStake: res.wStake,
                coverWhite: res.coveredWhite,
                placedAfterSpinKey: anchorKey
              };
            } else {
              BB.session.betPlacedThisRound = false;
              BB.session.lastBetRoundKey = "";
              BB.algoritmo2.pendingEntryForBot = true;
              BB.algoritmo2.betExecutedForCurrentSignal = false;
            }
            return;
          }
        }

        if (BB.state.algoMode && typeof BB.consumeAlgoritmoEntryIfReady === "function") {
          const algoEntry = BB.consumeAlgoritmoEntryIfReady();
          if (algoEntry) {
            const anchorKey = currentKey;
            BB.session.betPlacedThisRound = true;
            BB.session.lastBetRoundKey = anchorKey;
            const res = await BB.placeBets(algoEntry.target, initialGale, algoEntry.label);
            if (res && res.ok) {
              BB.session.lastProcessedKey = anchorKey;
              BB.session.lastBetRoundKey = anchorKey;
              BB.session.activeBet = {
                triggerId: null,
                pattern: algoEntry.label,
                isAlgo: true,
                isAlgo2: false,
                followLastColor: false,
                target: algoEntry.target,
                startGale: initialGale,
                gale: initialGale,
                maxGale: BB.getAlgoMaxGale(),
                cStake: res.cStake,
                wStake: res.wStake,
                coverWhite: res.coveredWhite,
                placedAfterSpinKey: anchorKey
              };
            } else {
              BB.session.betPlacedThisRound = false;
              BB.session.lastBetRoundKey = "";
              BB.algoritmo.pendingEntryForBot = true;
              BB.algoritmo.betExecutedForCurrentSignal = false;
            }
            return;
          }
        }

        const colorHistory = history.map(x => x.color);
        const matchedTriggers = [];

        for (const trig of BB.state.triggers) {
          if (!trig.active) continue;
          let isHit = false;
          if (trig.type === "seq") {
            const seqArr = trig.pattern.split(",").filter(Boolean);
            if (seqArr.length > 0 && colorHistory.length >= seqArr.length && colorHistory.slice(0, seqArr.length).reverse().join(",") === seqArr.join(",")) isHit = true;
          } else if (trig.type === "combo") {
            if (BB.matchComboAtLatest(history, BB.parseComboTokens(trig.pattern))) isHit = true;
          } else if (trig.type === "num_slots") {
            if (BB.matchPatternSlotsTrigger(history, trig.pattern)) isHit = true;
          } else if (trig.type === "num_min") {
            if (BB.matchNumMinTrigger(history, nextSlot, trig.pattern)) isHit = true;
          } else if (trig.type === "min_combo") {
            if (BB.matchMinComboTrigger(history, nextSlot, trig.pattern)) isHit = true;
          } else if (trig.type === "min" && nextSlot && nextSlot.mm) {
            const minArr = trig.pattern.split(",").filter(Boolean).map(m => m.padStart(2, "0"));
            if (minArr.includes(nextSlot.mm) && (BB.session.slotEntriesCount[nextSlot.hourMin] || 0) < 2) isHit = true;
          }

          if (isHit) {
            if (trig.target === "FOLLOW") {
              const followedColor = BB.resolveFollowLastColor(history);
              if (followedColor) matchedTriggers.push({ trig, resolvedTarget: followedColor, followLastColor: true });
            } else {
              matchedTriggers.push({ trig, resolvedTarget: trig.target, followLastColor: false });
            }
          }
        }

        if (matchedTriggers.length > 0) {
          const distinctTargets = new Set(matchedTriggers.map(m => m.resolvedTarget));
          if (distinctTargets.size > 1) {
            BB.session.lastBetRoundKey = currentKey;
            BB.updateStatus(`⚠️ CONFLITO BLOQUEADO: ${matchedTriggers.map(m => `${m.trig.pattern}->${m.resolvedTarget}`).join(" vs ")}`);
            return;
          }

          const chosenWrap = matchedTriggers[0];
          const chosen = chosenWrap.trig;
          const entryTarget = chosenWrap.resolvedTarget;
          const entryLabel = chosenWrap.followLastColor
            ? `${chosen.pattern} (Seguir ${entryTarget === "A" ? "Amarelo" : "Preto"})`
            : chosen.type === "num_slots" ? `${chosen.pattern} casas` : chosen.pattern;

          const anchorKey = currentKey;
          BB.session.betPlacedThisRound = true;
          BB.session.lastBetRoundKey = anchorKey;

          const res = await BB.placeBets(entryTarget, initialGale, entryLabel);
          if (res && res.ok) {
            BB.session.lastProcessedKey = anchorKey;
            BB.session.lastBetRoundKey = anchorKey;
            BB.session.activeBet = {
              triggerId: chosen.id,
              pattern: entryLabel,
              isAlgo: false,
              isAlgo2: false,
              followLastColor: chosenWrap.followLastColor,
              target: entryTarget,
              startGale: initialGale,
              gale: initialGale,
              maxGale: chosen.maxGale,
              cStake: res.cStake,
              wStake: res.wStake,
              coverWhite: res.coveredWhite,
              placedAfterSpinKey: anchorKey
            };
            if (chosen.type === "min" && nextSlot && nextSlot.hourMin) {
              BB.session.slotEntriesCount[nextSlot.hourMin] = (BB.session.slotEntriesCount[nextSlot.hourMin] || 0) + 1;
            }
          } else {
            BB.session.betPlacedThisRound = false;
            BB.session.lastBetRoundKey = "";
          }
        }
      }
    }
  };

  BB.startEngine = () => {
    window.postMessage({ type: "BLITZ_REFRESH_600_HISTORY" }, "*");
    BB.directPollLatestRecords();
    setInterval(BB.directPollLatestRecords, 3500);

    const engineTimer = setInterval(async () => {
      try {
        if (!chrome.runtime || !chrome.runtime.id) { clearInterval(engineTimer); return; }
        chrome.storage.local.get(["ft_auth_allowed", "ft_auth_user", "ft_auth_url", "ft_auth_last_sync", "ft_auth_expires_at"], (res) => {
          if (chrome.runtime.lastError) return;
          BB.evaluateAuth(res);
          BB.updateLockScreen();
        });

        const betStatus = BB.getBettingStatus();
        if (betStatus.open && !BB.session.wasBettingOpen) BB.session.roundOpenedAtMs = Date.now();
        BB.session.wasBettingOpen = betStatus.open;

        await BB.processCycle();
      } catch (e) {
        clearInterval(engineTimer);
      }
    }, 300);
  };

  chrome.storage.local.get([
    "blitzBotState", "blitzBotSessionStats", "blitzAlgoritmoState", "blitzAlgoritmo2State",
    "blitzSaved600History", "blitzBotBetLogs", "blitzTsFixV2",
    "ft_auth_allowed", "ft_auth_user", "ft_auth_url", "ft_auth_last_sync", "ft_auth_expires_at"
  ], (res) => {
    let savedObj = res.blitzBotState || null;
    if (!savedObj) {
      try { const rawBackup = localStorage.getItem("blitzBotStateBackup"); if (rawBackup) savedObj = JSON.parse(rawBackup); } catch (e) {}
    }

    let wasRunningBeforeReload = false;
    if (savedObj) {
      wasRunningBeforeReload = !!savedObj.running;
      BB.state = { ...BB.state, ...savedObj, running: false };
      if (BB.state.newTriggerGale === undefined) BB.state.newTriggerGale = 1;
      if (BB.state.algoMaxGale === undefined) BB.state.algoMaxGale = 1;
      if (BB.state.algoForcePlay === undefined) BB.state.algoForcePlay = false;
      if (BB.state.algo2Mode === undefined) BB.state.algo2Mode = false;
      if (BB.state.algo2MaxGale === undefined) BB.state.algo2MaxGale = 1;
      if (BB.state.algo2ForcePlay === undefined) BB.state.algo2ForcePlay = false;
      if (!BB.state.scheduledStartTime) BB.state.scheduledStartTime = "14:00";
      if (!BB.state.scheduledStopTime) BB.state.scheduledStopTime = "18:00";
      if (savedObj.withdrawPercent !== undefined && savedObj.withdrawValue === undefined) BB.state.withdrawValue = savedObj.withdrawPercent;
      if (savedObj.autoRestartEnabled === undefined && BB.parseRestartDelayMs(BB.state.autoRestartDelay) > 0) BB.state.autoRestartEnabled = true;
      if (Array.isArray(BB.state.triggers)) {
        BB.state.triggers = BB.state.triggers.map(t => t.type === "min_follow" ? { ...t, type: "min", target: "FOLLOW" } : t);
      }
    }

    BB.loadSessionStats(res.blitzBotSessionStats);
    if (typeof BB.loadAlgoritmoState === "function") BB.loadAlgoritmoState(res.blitzAlgoritmoState);
    if (typeof BB.loadAlgoritmo2State === "function") BB.loadAlgoritmo2State(res.blitzAlgoritmo2State);

    if (BB.state.scheduledStartEnabled) BB.session.scheduledStartTargetMs = BB.computeNextStartTimestampMs(BB.state.scheduledStartTime);
    if (BB.state.scheduledStopEnabled) BB.session.scheduledStopTargetMs = BB.computeNextStartTimestampMs(BB.state.scheduledStopTime);

    if (Array.isArray(res.blitzBotBetLogs)) BB.betHistoryLogs = res.blitzBotBetLogs;
    else {
      try { const rawLogs = localStorage.getItem("blitzBotBetLogsBackup"); if (rawLogs) BB.betHistoryLogs = JSON.parse(rawLogs); } catch (e) {}
    }

    if (!res.blitzTsFixV2) {
      chrome.storage.local.set({ blitzSaved600History: [], blitzTsFixV2: true });
      window.postMessage({ type: "BLITZ_REFRESH_600_HISTORY" }, "*");
    } else if (Array.isArray(res.blitzSaved600History) && res.blitzSaved600History.length > 0) {
      BB.mergeOfficialRecords(res.blitzSaved600History);
    }

    BB.evaluateAuth(res);
    BB.buildUI();
    BB.updateStatsUI();
    BB.build600HistoryModal();
    BB.buildBetLogsModal();
    BB.buildShareModal();
    BB.updateLockScreen();

    if (BB.auth.allowed && wasRunningBeforeReload) {
      BB.startBotNow("");
    }

    BB.startEngine();
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area !== "local") return;
    if (changes.ft_auth_allowed || changes.ft_auth_last_sync || changes.ft_auth_user) {
      chrome.storage.local.get(["ft_auth_allowed", "ft_auth_user", "ft_auth_url", "ft_auth_last_sync", "ft_auth_expires_at"], (res) => {
        BB.evaluateAuth(res);
        BB.updateLockScreen();
      });
    }
  });
})();