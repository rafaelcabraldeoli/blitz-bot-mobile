(function () {
  // Camada de compatibilidade para rodar tanto na Extensão Chrome quanto via Script/Bookmarklet no Celular
  if (!window.chrome) window.chrome = {};
  if (!window.chrome.runtime) window.chrome.runtime = { id: "mobile_script_mode", lastError: null };
  if (!window.chrome.storage || !window.chrome.storage.local) {
    const listeners = [];
    window.chrome.storage = {
      local: {
        get: (keys, cb) => {
          const out = {};
          const list = Array.isArray(keys) ? keys : (keys ? [keys] : []);
          list.forEach((k) => {
            try {
              const raw = localStorage.getItem("bb_mob_" + k);
              if (raw !== null) out[k] = JSON.parse(raw);
            } catch (e) {}
          });
          if (typeof cb === "function") cb(out);
        },
        set: (obj, cb) => {
          const changes = {};
          Object.keys(obj || {}).forEach((k) => {
            try {
              localStorage.setItem("bb_mob_" + k, JSON.stringify(obj[k]));
              changes[k] = { newValue: obj[k] };
            } catch (e) {}
          });
          listeners.forEach((fn) => { try { fn(changes, "local"); } catch (e) {} });
          if (typeof cb === "function") cb();
        },
        remove: (keys, cb) => {
          const list = Array.isArray(keys) ? keys : [keys];
          list.forEach((k) => { try { localStorage.removeItem("bb_mob_" + k); } catch (e) {} });
          if (typeof cb === "function") cb();
        }
      },
      onChanged: {
        addListener: (fn) => { if (typeof fn === "function") listeners.push(fn); }
      }
    };
  }

  // =========================================================================
  // VALIDAÇÃO AUTOMÁTICA DE SESSÃO VIP (HASH ASSINADO + EXPIRAÇÃO 24H)
  // =========================================================================
  const VIP_SALT = "FT_VIP_BLITZ_2026_#9841_SECURE";
  const signVipPayload = (str) => {
    let h1 = 0xdeadbeef, h2 = 0x41c6ce57;
    const full = str + "|" + VIP_SALT;
    for (let i = 0; i < full.length; i++) {
      const ch = full.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36).toUpperCase();
  };

  const generateFlushTimeVipToken = (userName, uid = "") => {
    const cleanName = String(userName || "CLIENTE VIP").toUpperCase().slice(0, 28);
    const exp = Date.now() + (24 * 60 * 60 * 1000);
    const sig = signVipPayload(`${cleanName}|${uid}|${exp}`);
    return btoa(unescape(encodeURIComponent(JSON.stringify({ u: cleanName, i: uid, e: exp, s: sig }))));
  };

  const verifyFlushTimeVipToken = (b64Token) => {
    try {
      const cleaned = String(b64Token || "").trim();
      if (!cleaned) return { valid: false };
      const json = decodeURIComponent(escape(atob(cleaned)));
      const data = JSON.parse(json);
      if (!data || !data.u || !data.e || !data.s) return { valid: false };
      const expectedSig = signVipPayload(`${data.u}|${data.i || ""}|${data.e}`);
      if (data.s !== expectedSig) return { valid: false };
      if (Date.now() > Number(data.e)) return { valid: false };
      return { valid: true, user: String(data.u).toUpperCase(), expiresAt: Number(data.e) };
    } catch (e) {
      return { valid: false };
    }
  };

  const hostLower = (window.location.host || "").toLowerCase();
  const pathLower = (window.location.pathname || "").toLowerCase();
  const titleLower = (document.title || "").toLowerCase();

  const isCasinoSite = (hostLower.includes("blitz") || hostLower.includes("blaze")) && pathLower.includes("/games/double");
  const isFlushTimePanel = !isCasinoSite && !hostLower.includes("google.") && (
    hostLower.includes("flushtime") ||
    hostLower.includes("run.app") ||
    hostLower.includes("onrender") ||
    hostLower.includes("vercel") ||
    titleLower.includes("flushtime")
  );

  // =========================================================================
  // MODO 1: ESCUTA O PAINEL FLUSHTIME (VERIFICA VIP E REDIRECIONA NO MOBILE)
  // =========================================================================
  if (isFlushTimePanel) {
    let latestVerifiedVip = { allowed: false, user: "", uid: "" };
    let mobileRedirectDone = false;

    const showMobileAuthToast = (text, isSuccess) => {
      if (!window.__bbMobileLoaded) return;
      let toast = document.getElementById("ft-mob-auth-toast");
      if (!toast) {
        toast = document.createElement("div");
        toast.id = "ft-mob-auth-toast";
        toast.style.cssText = [
          "position:fixed",
          "top:16px",
          "left:50%",
          "transform:translateX(-50%)",
          "z-index:999999",
          "padding:12px 18px",
          "border-radius:10px",
          "font-family:sans-serif",
          "font-weight:800",
          "font-size:13px",
          "text-align:center",
          "max-width:90vw",
          "box-shadow:0 8px 25px rgba(0,0,0,0.75)"
        ].join(";");
        document.body.appendChild(toast);
      }
      toast.style.background = isSuccess ? "#064e3b" : "#7f1d1d";
      toast.style.border = isSuccess ? "1.5px solid #10b981" : "1.5px solid #ef4444";
      toast.style.color = "#ffffff";
      toast.textContent = text;
    };

    const handleMobileAutoReturnIfVip = () => {
      if (!window.__bbMobileLoaded || mobileRedirectDone) return;
      if (latestVerifiedVip.allowed) {
        mobileRedirectDone = true;
        const token = generateFlushTimeVipToken(latestVerifiedVip.user, latestVerifiedVip.uid);
        let returnCasinoUrl = "https://blitz4.casino/pt/games/double";
        try {
          const urlParams = new URLSearchParams(window.location.search);
          const refParam = urlParams.get("return_casino");
          if (refParam && /^https?:\/\/(www\.)?(blitz|blaze)/i.test(refParam)) {
            returnCasinoUrl = refParam.split("#")[0];
          } else if (document.referrer && /^https?:\/\/(www\.)?(blitz|blaze)/i.test(document.referrer)) {
            returnCasinoUrl = document.referrer.split("#")[0];
          }
        } catch (e) {}

        showMobileAuthToast(`✅ VIP CONFIRMADO (${latestVerifiedVip.user})! VOLTANDO PARA A BLITZ...`, true);
        setTimeout(() => {
          window.location.href = `${returnCasinoUrl}#ftvip=${encodeURIComponent(token)}`;
        }, 900);
      } else {
        showMobileAuthToast("🔒 FAÇA LOGIN COM UMA CONTA VIP ATIVA NO FLUSHTIME E TOQUE NO FAVORITO NOVAMENTE.", false);
      }
    };

    const syncAuthFromUserObj = (rawUser) => {
      if (!rawUser || typeof rawUser !== "object") return false;
      const isBlocked =
        rawUser.blocked === true ||
        rawUser.isBlocked === true ||
        rawUser.status === "blocked" ||
        rawUser.active === false;

      const hasExplicitNonVip =
        rawUser.isVip === false ||
        rawUser.vip === false ||
        (typeof rawUser.plan === "string" && rawUser.plan.toLowerCase() === "free") ||
        (typeof rawUser.role === "string" && rawUser.role.toLowerCase() === "free");

      const uid = String(rawUser.uid || rawUser.id || "");
      const hasIdentity = !!(uid || rawUser.email || rawUser.username || rawUser.name || rawUser.token);
      if (!hasIdentity) return false;

      let autoActivatedFlag = true;
      if (uid) {
        const flagVal = localStorage.getItem(`flushtime_bot_auto_activated_${uid}`);
        if (flagVal === "false") autoActivatedFlag = false;
      }

      const isAllowed = !isBlocked && !hasExplicitNonVip && autoActivatedFlag;
      const userName = rawUser.name || rawUser.username || rawUser.email || "Cliente VIP";

      latestVerifiedVip = {
        allowed: isAllowed,
        user: isAllowed ? String(userName).toUpperCase() : "",
        uid
      };

      chrome.storage.local.set({
        ft_auth_allowed: isAllowed,
        ft_auth_user: latestVerifiedVip.user,
        ft_auth_url: window.location.href,
        ft_auth_last_sync: Date.now()
      });

      if (window.__bbMobileLoaded) handleMobileAutoReturnIfVip();
      return true;
    };

    const scanFlushTimeLocalStorage = () => {
      try {
        let activatedUid = "";
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k) continue;
          if (k.startsWith("flushtime_bot_auto_activated_") && localStorage.getItem(k) === "true") {
            activatedUid = k.replace("flushtime_bot_auto_activated_", "");
          }
          const kl = k.toLowerCase();
          if (kl.includes("user") || kl.includes("auth") || kl.includes("flush") || kl.includes("session")) {
            const raw = localStorage.getItem(k);
            if (!raw || raw[0] !== "{") continue;
            const parsed = JSON.parse(raw);
            const candidate = parsed?.currentUser || parsed?.user || parsed?.data?.user || parsed;
            if (syncAuthFromUserObj(candidate)) return true;
          }
        }

        if (activatedUid) {
          const headerBadge = document.querySelector("header, nav");
          const badgeText = headerBadge ? (headerBadge.textContent || "").match(/★\s*([A-ZÀ-Ú0-9_ ]{2,20})\s*★/i) : null;
          const detectedName = badgeText ? badgeText[1].trim() : "CLIENTE VIP";
          latestVerifiedVip = { allowed: true, user: detectedName.toUpperCase(), uid: activatedUid };
          chrome.storage.local.set({
            ft_auth_allowed: true,
            ft_auth_user: latestVerifiedVip.user,
            ft_auth_url: window.location.href,
            ft_auth_last_sync: Date.now()
          });
          if (window.__bbMobileLoaded) handleMobileAutoReturnIfVip();
          return true;
        }
      } catch (e) {}

      if (window.__bbMobileLoaded && !latestVerifiedVip.allowed) {
        showMobileAuthToast("🔒 CONTA NÃO VIP OU DESLOGADA. ENTRE COM CONTA VIP E TOQUE NO FAVORITO.", false);
      }
      return false;
    };

    const sendPing = () => {
      window.postMessage({ type: "FLUSHTIME_PING_FROM_EXTENSION" }, "*");
      scanFlushTimeLocalStorage();
    };

    sendPing();
    setInterval(sendPing, 1500);

    document.addEventListener("visibilitychange", () => {
      if (!document.hidden) sendPing();
    });

    window.addEventListener("message", (event) => {
      if (!event || !event.data) return;
      const d = event.data;
      if (
        d.type === "FLUSHTIME_PONG_TO_EXTENSION" ||
        d.type === "FLUSHTIME_STATE_SYNC" ||
        d.currentUser !== undefined ||
        d.user !== undefined
      ) {
        const user = d.currentUser || d.user || d.data?.currentUser || d.data?.user || null;
        if (!syncAuthFromUserObj(user)) {
          if (d.type === "FLUSHTIME_PONG_TO_EXTENSION" || d.type === "FLUSHTIME_STATE_SYNC") {
            latestVerifiedVip = { allowed: false, user: "", uid: "" };
            chrome.storage.local.set({
              ft_auth_allowed: false,
              ft_auth_user: "",
              ft_auth_url: window.location.href,
              ft_auth_last_sync: Date.now()
            });
          }
        }
      }
    });

    window.BlitzBot = { active: false };
    return;
  }

  if (!isCasinoSite || document.getElementById("blitz-bot-panel")) {
    window.BlitzBot = { active: false };
    return;
  }

  try {
    const hashStr = window.location.hash || "";
    const matchVip = hashStr.match(/ftvip=([^&]+)/);
    if (matchVip && matchVip[1]) {
      const decodedToken = decodeURIComponent(matchVip[1]);
      const check = verifyFlushTimeVipToken(decodedToken);
      if (check.valid) {
        chrome.storage.local.set({
          ft_auth_allowed: true,
          ft_auth_user: check.user,
          ft_auth_expires_at: check.expiresAt,
          ft_auth_last_sync: Date.now()
        });
      }
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  } catch (e) {}

  const BB = (window.BlitzBot = {
    active: true,
    isMobileScript: !!window.__bbMobileLoaded,
    officialBlitzList: [],
    betHistoryLogs: [],
    lastRenderedStonesHash: "",
    historyModalOpen: false,
    betLogsModalOpen: false,
    shareModalOpen: false,
    editingTriggerId: null,
    lastStorageSaveMs: 0,

    state: {
      running: false,
      horizontal: true,
      compactMode: false,
      theme: "blue",
      infinityMode: false,
      algoMode: false,
      algoMaxGale: 1,
      betColorVal: 2.0,
      betWhiteVal: 1.0,
      coverWhite: true,
      galeMult: 2.0,
      stopWin: 50.0,
      stopLoss: 30.0,
      scheduledStartEnabled: false,
      scheduledStartTime: "14:00",
      scheduledStopEnabled: false,
      scheduledStopTime: "18:00",
      autoRestartEnabled: false,
      autoRestartDelay: "2",
      restartOnStopLoss: false,
      autoWithdrawOnWin: true,
      withdrawMode: "percent",
      withdrawValue: 75,
      newTriggerGale: 1,
      customWidth: null,
      customHeight: null,
      triggers: [
        { id: 1, type: "seq", pattern: "A,P,P", target: "P", maxGale: 1, active: true },
        { id: 2, type: "min", pattern: "01,03,07", target: "B", maxGale: 1, active: true }
      ]
    },

    auth: {
      allowed: false,
      user: "",
      panelUrl: "https://flushtime.com.br",
      reason: "AGUARDANDO PAINEL FLUSHTIME..."
    },

    session: {
      profit: 0,
      peakProfit: 0,
      wins: 0,
      losses: 0,
      lastProcessedKey: "",
      lastBetRoundKey: "",
      lastBetTimestampMs: 0,
      activeBet: null,
      carryoverGaleLevel: 0,
      betPlacedThisRound: false,
      isExecuting: false,
      isWithdrawing: false,
      scheduledStartTargetMs: 0,
      scheduledStopTargetMs: 0,
      scheduledRestartAtMs: 0,
      scheduledReason: "",
      roundOpenedAtMs: 0,
      wasBettingOpen: false,
      slotEntriesCount: {}
    }
  });

  // =========================================================================
  // MÓDULO ÚNICO: ALGORITMO PREDITIVO POR GIRO REAL (0=BRANCO, 1..7=AMARELO, 8..14=PRETO)
  // =========================================================================
  BB.algo = {
    currentNum: null,
    currentColor: "",
    lastFeatures: null,
    evaluatedThisPrediction: false,
    pendingBetSignal: false,
    genCounts: { A: 0, P: 0, B: 0, even: 0, odd: 0, total: 0 },
    exactHits: 0,
    colorHits: 0,
    totalEvaluated: 0,
    learningScore: 10,
    weights: {
      timeHarmonic: 1.0,
      parityMirror: 1.0,
      deltaStep: 1.0,
      frequencyBalance: 1.0
    },
    learnedDeltas: {},
    learnedNumberBoost: {},
    lastStatusText: "Aguardando iniciar..."
  };

  BB.getAlgoMaxGale = () => {
    const v = parseInt(BB.state.algoMaxGale, 10);
    if (isNaN(v)) return 1;
    return Math.min(5, Math.max(0, v));
  };

  BB.computeTemporalEntropy = (tsMs) => {
    const d = new Date(tsMs);
    const h = d.getHours();
    const m = d.getMinutes();
    const s = d.getSeconds();
    const tick = Math.floor(tsMs / 1000);

    let x = ((h + 1) * 73856093) ^ ((m + 1) * 19349663) ^ ((s + 1) * 83492791) ^ (tick * 2654435761);
    x = Math.imul(x ^ (x >>> 15), 2246822507);
    x = Math.imul(x ^ (x >>> 13), 3266489909);
    const u01 = ((x ^ (x >>> 16)) >>> 0) / 4294967296;

    return { h, m, s, u01 };
  };

  // Gera o próximo sinal X; ele permanece ativo até validar com o resultado real da Blitz
  BB.generateNextAlgoPrediction = (nowMs = Date.now()) => {
    const p = BB.algo;
    const temp = BB.computeTemporalEntropy(nowMs);
    const totalGen = p.genCounts.total;

    const whiteRatio = totalGen > 0 ? (p.genCounts.B / totalGen) : 0;
    const yellowRatio = totalGen > 0 ? (p.genCounts.A / totalGen) : 0.47;
    const blackRatio = totalGen > 0 ? (p.genCounts.P / totalGen) : 0.47;

    let whiteProb = 0.06 + ((0.06 - whiteRatio) * 0.45);
    whiteProb = Math.min(0.11, Math.max(0.02, whiteProb));

    const colorRoll = ((temp.u01 * 0.72) + (Math.random() * 0.28)) % 1;

    let chosenColor = "A";
    if (colorRoll < whiteProb && totalGen >= 3) {
      chosenColor = "B";
    } else {
      const diffAP = yellowRatio - blackRatio;
      const yellowThreshold = 0.50 - (diffAP * 0.85 * p.weights.frequencyBalance);
      const apRoll = (((temp.h * 17 + temp.m * 31 + temp.s * 13) % 100) / 100 * 0.55) + (Math.random() * 0.45);
      chosenColor = apRoll < yellowThreshold ? "A" : "P";
    }

    if (chosenColor === "B") {
      p.genCounts.B++;
      p.genCounts.even++;
      p.genCounts.total++;
      p.currentNum = 0;
      p.currentColor = "B";
      p.evaluatedThisPrediction = false;
      p.pendingBetSignal = true;
      p.lastFeatures = { h: temp.h, m: temp.m, s: temp.s, parity: "EVEN", deltaUsed: 0, color: "B", num: 0 };
      p.lastStatusText = `⚪ Sinal ativo: 0 (Branco) • Aguardando resultado...`;
      BB.saveAlgoLearningState();
      BB.renderAlgoPanelUI();
      return { num: 0, color: "B" };
    }

    const candidates = chosenColor === "A" ? [1, 2, 3, 4, 5, 6, 7] : [8, 9, 10, 11, 12, 13, 14];
    const evenRatio = totalGen > 0 ? (p.genCounts.even / totalGen) : 0.5;
    const preferEven = evenRatio < 0.50;

    const lastRealSpin = BB.officialBlitzList[0] || null;
    const lastRealNum = lastRealSpin ? Number(lastRealSpin.num) : ((temp.m + temp.s) % 15);
    const lastRealParityEven = (lastRealNum % 2 === 0);

    let bestNum = candidates[0];
    let bestScore = -Infinity;
    let chosenDelta = 0;

    candidates.forEach((cand) => {
      const isEven = (cand % 2 === 0);
      let score = 0;

      if (isEven === preferEven) score += 2.2;

      const timeFormula = ((temp.h * 3) + (temp.m * 7) + (temp.s * 11) + cand) % 14;
      const harmonicMatch = 1 - (Math.abs(timeFormula - cand) / 14);
      score += harmonicMatch * 2.5 * p.weights.timeHarmonic;

      if (isEven === lastRealParityEven) {
        score += 0.9 * p.weights.parityMirror;
      }
      const delta = cand - lastRealNum;
      const learnedBoost = Number(p.learnedDeltas[String(delta)]) || 0;
      score += learnedBoost * p.weights.deltaStep;

      const numBoost = Number(p.learnedNumberBoost[String(cand)]) || 0;
      score += numBoost * 0.6;

      const jitter = (((temp.s + cand * 19 + temp.m * 5) % 29) / 29) * 1.15 + (Math.random() * 0.65);
      score += jitter;

      if (score > bestScore) {
        bestScore = score;
        bestNum = cand;
        chosenDelta = delta;
      }
    });

    p.genCounts[chosenColor]++;
    if (bestNum % 2 === 0) p.genCounts.even++;
    else p.genCounts.odd++;
    p.genCounts.total++;

    p.currentNum = bestNum;
    p.currentColor = chosenColor;
    p.evaluatedThisPrediction = false;
    p.pendingBetSignal = true;
    p.lastFeatures = {
      h: temp.h,
      m: temp.m,
      s: temp.s,
      parity: bestNum % 2 === 0 ? "EVEN" : "ODD",
      deltaUsed: chosenDelta,
      color: chosenColor,
      num: bestNum
    };

    const colorName = chosenColor === "A" ? "Amarelo" : "Preto";
    p.lastStatusText = `🎯 Sinal ativo: ${bestNum} (${colorName}) • Aguardando resultado...`;
    BB.saveAlgoLearningState();
    BB.renderAlgoPanelUI();
    return { num: bestNum, color: chosenColor };
  };

  // Valida o sinal X contra a pedra real saída no histórico e aperfeiçoa os pesos
  BB.evaluateAlgoAgainstRealSpin = (realSpin) => {
    const p = BB.algo;
    if (!BB.state.algoMode || !realSpin || p.currentNum === null || p.evaluatedThisPrediction) return null;

    const realNum = Number(realSpin.num);
    const realColor = realSpin.color;
    if (isNaN(realNum) || !realColor) return null;

    p.evaluatedThisPrediction = true;
    p.totalEvaluated++;

    const predNum = Number(p.currentNum);
    const predColor = p.currentColor;

    if (predNum === realNum) {
      p.exactHits++;
      p.colorHits++;

      p.weights.timeHarmonic = Math.min(2.8, p.weights.timeHarmonic + 0.18);
      p.weights.deltaStep = Math.min(2.8, p.weights.deltaStep + 0.22);
      p.weights.parityMirror = Math.min(2.5, p.weights.parityMirror + 0.12);

      if (p.lastFeatures && p.lastFeatures.deltaUsed !== undefined) {
        const dKey = String(p.lastFeatures.deltaUsed);
        p.learnedDeltas[dKey] = Math.min(4.0, (Number(p.learnedDeltas[dKey]) || 0) + 0.65);
      }
      const nKey = String(realNum);
      p.learnedNumberBoost[nKey] = Math.min(3.5, (Number(p.learnedNumberBoost[nKey]) || 0) + 0.45);

      p.learningScore = Math.min(100, Math.round(p.learningScore + 9));
      p.lastStatusText = `🎯 CRAVOU O ${realNum}! Padrão reforçado (${p.learningScore}%)`;
      BB.saveAlgoLearningState();
      BB.renderAlgoPanelUI();
      return p.lastStatusText;
    }

    if (predColor === realColor) {
      p.colorHits++;

      const diffNum = realNum - predNum;
      const fixKey = String((p.lastFeatures?.deltaUsed || 0) + diffNum);
      p.learnedDeltas[fixKey] = Math.min(3.5, (Number(p.learnedDeltas[fixKey]) || 0) + 0.30);

      if ((predNum % 2) !== (realNum % 2)) {
        p.weights.parityMirror = Math.max(0.5, p.weights.parityMirror - 0.08);
      }
      p.weights.timeHarmonic = Math.min(2.6, p.weights.timeHarmonic + 0.06);

      p.learningScore = Math.min(100, Math.round(p.learningScore + 3));
      p.lastStatusText = `✅ Acertou cor (previu ${predNum}, saiu ${realNum}) • Calibrando número`;
      BB.saveAlgoLearningState();
      BB.renderAlgoPanelUI();
      return p.lastStatusText;
    }

    p.weights.frequencyBalance = Math.min(2.6, p.weights.frequencyBalance + 0.10);
    p.weights.timeHarmonic = Math.max(0.6, p.weights.timeHarmonic - 0.05);
    p.learningScore = Math.max(10, Math.min(100, Math.round(p.learningScore + 1)));
    p.lastStatusText = `↻ Saiu ${realNum} • Recalibrando pesos (${p.learningScore}%)`;
    BB.saveAlgoLearningState();
    BB.renderAlgoPanelUI();
    return p.lastStatusText;
  };

  BB.getAlgoReadyEntry = () => {
    const p = BB.algo;
    if (!BB.state.algoMode || !p.pendingBetSignal || !p.currentColor || p.currentNum === null) return null;
    p.pendingBetSignal = false;
    const colorName = p.currentColor === "B" ? "Branco" : p.currentColor === "A" ? "Amarelo" : "Preto";
    return {
      target: p.currentColor,
      label: `🎯 ALGO #${p.currentNum} → ${colorName}`
    };
  };

  BB.renderAlgoPanelUI = () => {
    const card = document.getElementById("bb-algo-card");
    if (!card) return;

    if (!BB.state.algoMode) {
      card.style.display = "none";
      return;
    }

    card.style.display = "block";
    const p = BB.algo;

    const stageEl = document.getElementById("bb-orb-stage");
    const orbEl = document.getElementById("bb-number-orb");
    const numEl = document.getElementById("bb-orb-num");
    const colorBadgeEl = document.getElementById("bb-algo-color-badge");
    const pctEl = document.getElementById("bb-learn-pct");
    const fillEl = document.getElementById("bb-learn-fill");
    const statsEl = document.getElementById("bb-algo-mini-stats");
    const subEl = document.getElementById("bb-algo-subtxt");

    if (stageEl) {
      stageEl.style.borderColor = p.currentColor === "A"
        ? "rgba(250, 204, 21, 0.8)"
        : p.currentColor === "B"
          ? "rgba(255, 255, 255, 0.9)"
          : p.currentColor === "P"
            ? "rgba(148, 163, 184, 0.75)"
            : "rgba(0, 240, 255, 0.45)";
    }

    if (orbEl) {
      orbEl.classList.remove("A", "P", "B");
      if (p.currentColor) orbEl.classList.add(p.currentColor);
    }

    if (numEl) numEl.textContent = p.currentNum !== null ? String(p.currentNum) : "--";

    if (colorBadgeEl) {
      if (!p.currentColor || p.currentNum === null) colorBadgeEl.textContent = "AGUARDANDO";
      else if (p.currentColor === "B") colorBadgeEl.textContent = "⚪ BRANCO (0)";
      else if (p.currentColor === "A") colorBadgeEl.textContent = `🟡 AMARELO (${p.currentNum % 2 === 0 ? "PAR" : "ÍMPAR"})`;
      else colorBadgeEl.textContent = `⚫ PRETO (${p.currentNum % 2 === 0 ? "PAR" : "ÍMPAR"})`;
    }

    const pct = Math.min(100, Math.max(10, Number(p.learningScore) || 10));
    if (pctEl) {
      pctEl.textContent = `${pct}%`;
      pctEl.classList.toggle("optimal", pct >= 100);
    }
    if (fillEl) fillEl.style.width = `${pct}%`;

    if (statsEl) {
      const tot = p.genCounts.total || 1;
      const pctA = Math.round((p.genCounts.A / tot) * 100);
      const pctP = Math.round((p.genCounts.P / tot) * 100);
      const pctB = Math.round((p.genCounts.B / tot) * 100);
      const balStr = p.genCounts.total > 0 ? `${pctA}/${pctP}/${pctB}%` : "47/47/6%";
      statsEl.innerHTML = `<span>Exatos: <b style="color:#4ade80;">${p.exactHits}</b> | Cor: <b style="color:#38bdf8;">${p.colorHits}</b></span><span>${balStr}</span>`;
    }

    if (subEl) subEl.textContent = p.lastStatusText;
  };

  BB.saveAlgoLearningState = () => {
    const p = BB.algo;
    const payload = {
      genCounts: p.genCounts,
      exactHits: p.exactHits,
      colorHits: p.colorHits,
      totalEvaluated: p.totalEvaluated,
      learningScore: Math.min(100, Math.max(10, Number(p.learningScore) || 10)),
      weights: p.weights,
      learnedDeltas: p.learnedDeltas,
      learnedNumberBoost: p.learnedNumberBoost
    };
    try {
      localStorage.setItem("blitzPredictorLearningV1", JSON.stringify(payload));
    } catch (e) {}
    chrome.storage.local.set({ blitzPredictorLearning: payload });
  };

  BB.loadAlgoLearningState = (saved) => {
    let src = saved || null;
    if (!src) {
      try {
        const raw = localStorage.getItem("blitzPredictorLearningV1");
        if (raw) src = JSON.parse(raw);
      } catch (e) {}
    }
    if (!src || typeof src !== "object") return;
    const p = BB.algo;
    if (src.genCounts) p.genCounts = { ...p.genCounts, ...src.genCounts };
    if (typeof src.exactHits === "number") p.exactHits = src.exactHits;
    if (typeof src.colorHits === "number") p.colorHits = src.colorHits;
    if (typeof src.totalEvaluated === "number") p.totalEvaluated = src.totalEvaluated;
    if (typeof src.learningScore === "number") {
      p.learningScore = Math.min(100, Math.max(10, src.learningScore));
    }
    if (src.weights) p.weights = { ...p.weights, ...src.weights };
    if (src.learnedDeltas) p.learnedDeltas = { ...src.learnedDeltas };
    if (src.learnedNumberBoost) p.learnedNumberBoost = { ...src.learnedNumberBoost };
  };
})();