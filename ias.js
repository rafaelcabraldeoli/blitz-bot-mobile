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

  // Captura token VIP vindo do redirecionamento automático do FlushTime (#ftvip=...)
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
      // Limpa o hash da URL para ficar discreto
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
      reiMode: false,
      reiMaxGales: 2,
      phMode: false,
      phMinSeq: 4,
      phMaxSeq: 15,
      phMaxGale: 3,
      mnMode: false,
      mnMaxGale: 2,
      esMode: false,
      esMaxGale: 2,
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
  // MÓDULO 1: IA REI (2+ CORES NO G0 + STANDBY DE 3 CORES NO GALE)
  // =========================================================================
  BB.rei = {
    phase: "IDLE",
    galeLevel: 0,
    targetColor: "",
    standbyStreakColor: "",
    standbyStreakCount: 0,
    lastStatusText: "Aguardando 2+ cores iguais (G0)"
  };

  BB.getReiMaxGales = () => {
    const val = parseInt(BB.state.reiMaxGales, 10);
    if (isNaN(val)) return 2;
    return Math.min(5, Math.max(0, val));
  };

  BB.resetReiMachine = (reasonText = "Aguardando 2+ cores iguais (G0)") => {
    BB.rei.phase = "IDLE";
    BB.rei.galeLevel = 0;
    BB.rei.targetColor = "";
    BB.rei.standbyStreakColor = "";
    BB.rei.standbyStreakCount = 0;
    BB.rei.lastStatusText = reasonText;
    try {
      window.postMessage({ type: "BLITZ_REI_SIGNAL_STATE", command: "IDLE", phase: "IDLE" }, "*");
    } catch (e) {}
    if (typeof BB.renderReiPanelUI === "function") BB.renderReiPanelUI();
  };

  BB.renderReiPanelUI = () => {
    const bar = document.getElementById("bb-rei-bar");
    const statusEl = document.getElementById("bb-rei-status-txt");
    const pillEl = document.getElementById("bb-rei-phase-pill");
    if (!bar) return;

    if (!BB.state.reiMode) {
      bar.style.display = "none";
      return;
    }

    bar.style.display = "block";
    const colorName = { A: "AMARELO", P: "PRETO" };

    if (pillEl) {
      if (BB.rei.phase === "STANDBY") {
        pillEl.textContent = `⏸ STANDBY (G${BB.rei.galeLevel} RETIDO • ${BB.rei.standbyStreakCount}/3)`;
        pillEl.className = "bb-rei-pill standby";
      } else if (BB.rei.phase === "ACTIVE") {
        pillEl.textContent = `🎯 ATIVO G${BB.rei.galeLevel} → ${colorName[BB.rei.targetColor] || ""}`;
        pillEl.className = "bb-rei-pill active";
      } else {
        pillEl.textContent = "👑 BUSCANDO 2+ IGUAIS";
        pillEl.className = "bb-rei-pill idle";
      }
    }

    if (statusEl) statusEl.textContent = BB.rei.lastStatusText;
  };

  BB.onReiNewSpin = (lastSpin, historyNewestFirst) => {
    if (!BB.state.reiMode || !lastSpin) return { outcome: "NONE" };
    const c = lastSpin.color;
    const colorName = { A: "AMARELO", P: "PRETO", B: "BRANCO" };

    if (BB.rei.phase === "ACTIVE") {
      const won = (c === BB.rei.targetColor) || (c === "B");
      const playedGale = BB.rei.galeLevel;
      const playedTarget = BB.rei.targetColor;

      if (won) {
        BB.resetReiMachine(`✅ WIN no G${playedGale} (${colorName[c]})! Aguardando 2+ iguais...`);
        return { outcome: "WIN", galeLevel: playedGale, targetColor: playedTarget };
      }

      const maxGales = BB.getReiMaxGales();
      if (playedGale < maxGales) {
        const nextGale = playedGale + 1;
        BB.rei.phase = "STANDBY";
        BB.rei.galeLevel = nextGale;
        BB.rei.targetColor = "";
        BB.rei.standbyStreakColor = (c === "A" || c === "P") ? c : "";
        BB.rei.standbyStreakCount = (c === "A" || c === "P") ? 1 : 0;
        BB.rei.lastStatusText = `⏸ G${playedGale} errou! G${nextGale} em STANDBY (${BB.rei.standbyStreakCount}/3 ${colorName[BB.rei.standbyStreakColor] || ""})`;

        try {
          window.postMessage({ type: "BLITZ_REI_SIGNAL_STATE", command: "STANDBY_PAUSE", phase: "STANDBY", galeLevel: nextGale }, "*");
        } catch (e) {}
        BB.renderReiPanelUI();

        return {
          outcome: "STANDBY",
          galeLevel: nextGale,
          streakCount: BB.rei.standbyStreakCount,
          streakColor: BB.rei.standbyStreakColor
        };
      } else {
        BB.resetReiMachine(`❌ LOSS no G${playedGale}! Resetado para aguardar 2+ iguais...`);
        return { outcome: "LOSS", maxGale: playedGale };
      }
    }

    if (BB.rei.phase === "STANDBY") {
      if (c === "B") {
        BB.rei.standbyStreakColor = "";
        BB.rei.standbyStreakCount = 0;
        BB.rei.lastStatusText = `⏸ STANDBY (G${BB.rei.galeLevel}): Saiu Branco, contagem zerada (0/3)`;
        BB.renderReiPanelUI();
        return { outcome: "NONE" };
      }

      if (c === BB.rei.standbyStreakColor) {
        BB.rei.standbyStreakCount++;
      } else {
        BB.rei.standbyStreakColor = c;
        BB.rei.standbyStreakCount = 1;
      }

      if (BB.rei.standbyStreakCount >= 3) {
        BB.rei.lastStatusText = `🔥 3x ${colorName[c]}! Liberando G${BB.rei.galeLevel} no ${colorName[c]}`;
      } else {
        BB.rei.lastStatusText = `⏸ STANDBY (G${BB.rei.galeLevel}): ${BB.rei.standbyStreakCount}/3 ${colorName[c]} seguidos...`;
      }
      BB.renderReiPanelUI();
      return { outcome: "NONE" };
    }

    if (BB.rei.phase === "IDLE" && Array.isArray(historyNewestFirst) && historyNewestFirst.length >= 2) {
      const s0 = historyNewestFirst[0]?.color;
      const s1 = historyNewestFirst[1]?.color;
      if ((s0 === "A" || s0 === "P") && s0 === s1) {
        BB.rei.lastStatusText = `👑 Sequência 2x ${colorName[s0]} detectada! Pronto para G0`;
      } else {
        BB.rei.lastStatusText = "Aguardando 2+ cores iguais não-brancas (G0)";
      }
      BB.renderReiPanelUI();
    }

    return { outcome: "NONE" };
  };

  BB.getReiReadyEntry = (historyNewestFirst) => {
    if (!BB.state.reiMode || !Array.isArray(historyNewestFirst) || historyNewestFirst.length < 2) return null;
    const colorName = { A: "Amarelo", P: "Preto" };

    if (BB.rei.phase === "STANDBY") {
      if (BB.rei.standbyStreakCount >= 3 && (BB.rei.standbyStreakColor === "A" || BB.rei.standbyStreakColor === "P")) {
        const target = BB.rei.standbyStreakColor;
        const gale = BB.rei.galeLevel;
        return { target, galeLevel: gale, label: `👑 IA REI G${gale} (${colorName[target]} após 3x)` };
      }
      return null;
    }

    if (BB.rei.phase === "IDLE") {
      const latest = historyNewestFirst[0]?.color;
      const previous = historyNewestFirst[1]?.color;
      if ((latest === "A" || latest === "P") && latest === previous) {
        return { target: latest, galeLevel: 0, label: `👑 IA REI G0 (${colorName[latest]} 2x)` };
      }
    }
    return null;
  };

  BB.confirmReiEntryPlaced = (target, galeLevel) => {
    BB.rei.phase = "ACTIVE";
    BB.rei.targetColor = target;
    BB.rei.galeLevel = galeLevel;
    BB.rei.standbyStreakColor = "";
    BB.rei.standbyStreakCount = 0;
    const colorName = { A: "AMARELO", P: "PRETO" };
    BB.rei.lastStatusText = `🎯 Jogada G${galeLevel} ativa no ${colorName[target] || target} (+ Branco)`;
    BB.renderReiPanelUI();
  };

  // =========================================================================
  // MÓDULO 2: IA P-H (PREDOMINÂNCIA 4-15 + STOP EDITÁVEL + PERSISTÊNCIA F5)
  // =========================================================================
  BB.ph = {
    phase: "WAITING",
    dominantColor: "",
    galeLevel: 0,
    oppositeStreak: 0,
    mustCloseAfterFinal: false,
    lastStatusText: "Aguardando 4 a 15 cores iguais..."
  };

  BB.getPhMinSeq = () => {
    const v = parseInt(BB.state.phMinSeq, 10);
    if (isNaN(v)) return 4;
    return Math.min(15, Math.max(2, v));
  };

  BB.getPhMaxSeq = () => {
    const v = parseInt(BB.state.phMaxSeq, 10);
    if (isNaN(v)) return 15;
    return Math.min(20, Math.max(BB.getPhMinSeq(), v));
  };

  BB.getPhMaxGale = () => {
    const v = parseInt(BB.state.phMaxGale, 10);
    if (isNaN(v)) return 3;
    return Math.min(5, Math.max(0, v));
  };

  BB.savePhRuntimeState = () => {
    if (!BB.ph) return;
    const payload = {
      phase: BB.ph.phase,
      dominantColor: BB.ph.dominantColor,
      galeLevel: BB.ph.galeLevel,
      oppositeStreak: BB.ph.oppositeStreak,
      mustCloseAfterFinal: !!BB.ph.mustCloseAfterFinal,
      lastStatusText: BB.ph.lastStatusText || "",
      activeBet: BB.session.activeBet && BB.session.activeBet.isPh ? BB.session.activeBet : null,
      lastProcessedKey: BB.session.lastProcessedKey || "",
      lastBetRoundKey: BB.session.lastBetRoundKey || "",
      betPlacedThisRound: !!BB.session.betPlacedThisRound,
      savedAtMs: Date.now()
    };
    try {
      localStorage.setItem("blitzPhRuntimeBackup", JSON.stringify(payload));
    } catch (e) {}
    chrome.storage.local.set({ blitzPhRuntimeState: payload });
  };

  BB.clearPhRuntimeState = () => {
    try {
      localStorage.removeItem("blitzPhRuntimeBackup");
    } catch (e) {}
    chrome.storage.local.remove("blitzPhRuntimeState");
  };

  BB.resetPhMachine = (reasonText = "", clearStorage = true) => {
    const minS = BB.getPhMinSeq();
    const maxS = BB.getPhMaxSeq();
    BB.ph.phase = "WAITING";
    BB.ph.dominantColor = "";
    BB.ph.galeLevel = 0;
    BB.ph.oppositeStreak = 0;
    BB.ph.mustCloseAfterFinal = false;
    BB.ph.lastStatusText = reasonText || `Aguardando ${minS} a ${maxS} cores iguais...`;
    if (clearStorage) BB.clearPhRuntimeState();
    if (typeof BB.renderPhPanelUI === "function") BB.renderPhPanelUI();
  };

  BB.restorePhRuntimeState = (savedRuntime) => {
    let src = savedRuntime || null;
    if (!src) {
      try {
        const raw = localStorage.getItem("blitzPhRuntimeBackup");
        if (raw) src = JSON.parse(raw);
      } catch (e) {}
    }
    if (!src || typeof src !== "object") return false;

    const ageMs = Date.now() - (Number(src.savedAtMs) || 0);
    if (src.phase !== "PLAYING" || !src.dominantColor || ageMs > 20 * 60 * 1000) return false;

    BB.ph.phase = "PLAYING";
    BB.ph.dominantColor = src.dominantColor;
    BB.ph.galeLevel = Math.min(BB.getPhMaxGale(), Math.max(0, Number(src.galeLevel) || 0));
    BB.ph.oppositeStreak = Math.max(0, Number(src.oppositeStreak) || 0);
    BB.ph.mustCloseAfterFinal = !!src.mustCloseAfterFinal;
    BB.ph.lastStatusText = src.lastStatusText || `⚡ Ciclo P-H restaurado (${BB.ph.dominantColor} • G${BB.ph.galeLevel})`;

    if (src.lastProcessedKey) BB.session.lastProcessedKey = src.lastProcessedKey;
    if (src.lastBetRoundKey) BB.session.lastBetRoundKey = src.lastBetRoundKey;
    if (src.activeBet && src.activeBet.isPh) {
      BB.session.activeBet = src.activeBet;
      BB.session.betPlacedThisRound = !!src.betPlacedThisRound;
    } else {
      BB.session.activeBet = null;
      BB.session.betPlacedThisRound = false;
    }

    if (typeof BB.renderPhPanelUI === "function") BB.renderPhPanelUI();
    return true;
  };

  BB.renderPhPanelUI = () => {
    const bar = document.getElementById("bb-ph-bar");
    const pillEl = document.getElementById("bb-ph-phase-pill");
    const statusEl = document.getElementById("bb-ph-status-txt");
    if (!bar) return;

    if (!BB.state.phMode) {
      bar.style.display = "none";
      return;
    }

    bar.style.display = "block";
    const colorName = { A: "AMARELO", P: "PRETO" };
    const minS = BB.getPhMinSeq();
    const maxS = BB.getPhMaxSeq();
    const maxG = BB.getPhMaxGale();

    if (pillEl) {
      if (BB.ph.phase === "PLAYING") {
        const oppTag = (maxG > 0 && BB.ph.oppositeStreak > 0) ? ` • Opostas: ${BB.ph.oppositeStreak}/${maxG}` : "";
        const finalTag = BB.ph.mustCloseAfterFinal ? ` [TIRO FINAL G${maxG}]` : "";
        pillEl.textContent = `⚡ JOGANDO ${colorName[BB.ph.dominantColor]} (G${BB.ph.galeLevel}/G${maxG}${oppTag})${finalTag}`;
        pillEl.className = BB.ph.mustCloseAfterFinal ? "bb-ph-pill final" : "bb-ph-pill playing";
      } else {
        pillEl.textContent = `📊 BUSCANDO ${minS} A ${maxS} IGUAIS (ATÉ G${maxG})`;
        pillEl.className = "bb-ph-pill waiting";
      }
    }

    if (statusEl) statusEl.textContent = BB.ph.lastStatusText;
  };

  BB.countLatestSameColorStreak = (historyNewestFirst) => {
    if (!Array.isArray(historyNewestFirst) || historyNewestFirst.length === 0) return { color: "", count: 0 };
    const firstColor = historyNewestFirst[0]?.color;
    if (firstColor !== "A" && firstColor !== "P") return { color: "", count: 0 };
    let count = 0;
    for (let i = 0; i < historyNewestFirst.length; i++) {
      if (historyNewestFirst[i]?.color === firstColor) count++;
      else break;
    }
    return { color: firstColor, count };
  };

  BB.onPhBetResult = (lastSpin, won) => {
    if (!BB.state.phMode || !lastSpin) return { outcome: "NONE" };
    const colorName = { A: "AMARELO", P: "PRETO", B: "BRANCO" };
    const domColor = BB.ph.dominantColor;
    const playedGale = BB.ph.galeLevel;
    const maxG = BB.getPhMaxGale();
    const minS = BB.getPhMinSeq();
    const maxS = BB.getPhMaxSeq();

    const wasFinalAfterStopOpp = BB.ph.mustCloseAfterFinal || (maxG > 0 && BB.ph.oppositeStreak >= maxG) || (playedGale >= maxG && maxG > 0);

    if (won) {
      if (wasFinalAfterStopOpp) {
        BB.resetPhMachine(`✅ WIN NO G${playedGale} APÓS ${maxG} OPOSTAS! Aguardando ${minS}-${maxS} iguais...`, true);
        return { outcome: "WIN_AND_CLOSE", galeLevel: playedGale, dominantColor: domColor, maxGale: maxG };
      }

      BB.ph.galeLevel = 0;
      BB.ph.oppositeStreak = 0;
      BB.ph.mustCloseAfterFinal = false;
      BB.ph.lastStatusText = `✅ WIN (${colorName[lastSpin.color]})! Seguindo no ${colorName[domColor]} (G0)`;
      BB.savePhRuntimeState();
      BB.renderPhPanelUI();
      return { outcome: "WIN_CONTINUE", galeLevel: playedGale, dominantColor: domColor, maxGale: maxG };
    }

    BB.ph.oppositeStreak++;

    if (playedGale < maxG) {
      const nextGale = playedGale + 1;
      BB.ph.galeLevel = nextGale;

      if (BB.ph.oppositeStreak >= maxG || nextGale === maxG) {
        BB.ph.mustCloseAfterFinal = true;
        BB.ph.lastStatusText = `🔥 ${maxG} opostas seguidas! Executando G${maxG} FINAL no ${colorName[domColor]} e encerrando ciclo...`;
      } else {
        BB.ph.lastStatusText = `⚠️ Oposta ${BB.ph.oppositeStreak}/${maxG} • Avançando para G${nextGale} no ${colorName[domColor]}...`;
      }

      BB.savePhRuntimeState();
      BB.renderPhPanelUI();
      return {
        outcome: "ADVANCE_GALE",
        nextGale,
        oppositeStreak: BB.ph.oppositeStreak,
        dominantColor: domColor,
        maxGale: maxG
      };
    } else {
      BB.resetPhMachine(`❌ LOSS no G${maxG}! Aguardando nova sequência ${minS}-${maxS}...`, true);
      return { outcome: "LOSS", dominantColor: domColor, maxGale: maxG };
    }
  };

  BB.getPhReadyEntry = (historyNewestFirst) => {
    if (!BB.state.phMode || !Array.isArray(historyNewestFirst) || historyNewestFirst.length === 0) return null;

    const colorName = { A: "Amarelo", P: "Preto" };
    const minS = BB.getPhMinSeq();
    const maxS = BB.getPhMaxSeq();
    const maxG = BB.getPhMaxGale();

    if (BB.ph.phase === "PLAYING" && (BB.ph.dominantColor === "A" || BB.ph.dominantColor === "P")) {
      const g = BB.ph.galeLevel;
      const finalTag = BB.ph.mustCloseAfterFinal ? " FINAL" : "";
      return {
        target: BB.ph.dominantColor,
        galeLevel: g,
        maxGale: maxG,
        label: `⚡ IA P-H ${colorName[BB.ph.dominantColor]} (G${g}/G${maxG}${finalTag})`
      };
    }

    if (BB.ph.phase === "WAITING") {
      const streak = BB.countLatestSameColorStreak(historyNewestFirst);
      if ((streak.color === "A" || streak.color === "P") && streak.count >= minS && streak.count <= maxS) {
        BB.ph.phase = "PLAYING";
        BB.ph.dominantColor = streak.color;
        BB.ph.galeLevel = 0;
        BB.ph.oppositeStreak = 0;
        BB.ph.mustCloseAfterFinal = false;
        BB.ph.lastStatusText = `⚡ Predominância ${streak.count}x ${colorName[streak.color].toUpperCase()}! Entrando G0 (até G${maxG})...`;
        BB.savePhRuntimeState();
        BB.renderPhPanelUI();

        return {
          target: streak.color,
          galeLevel: 0,
          maxGale: maxG,
          label: `⚡ IA P-H ${colorName[streak.color]} (${streak.count}x • G0)`
        };
      } else {
        const infoTxt = streak.count > 0
          ? `Contagem atual: ${streak.count}x ${colorName[streak.color]} (aguardando ${minS}-${maxS})`
          : `Aguardando sequência de ${minS} a ${maxS} cores iguais...`;
        if (BB.ph.lastStatusText !== infoTxt) {
          BB.ph.lastStatusText = infoTxt;
          BB.renderPhPanelUI();
        }
      }
    }

    return null;
  };

  // =========================================================================
  // MÓDULO 3: IA M-N (MINUTO DO NÚMERO 1-14 EM CASAS INCLUSIVAS)
  // =========================================================================
  BB.mn = {
    queue: [],
    lastRegisteredKey: "",
    lastStatusText: "Aguardando número 1 a 14..."
  };

  BB.getMnMaxGale = () => {
    const v = parseInt(BB.state.mnMaxGale, 10);
    if (isNaN(v)) return 2;
    return Math.min(5, Math.max(0, v));
  };

  BB.saveMnRuntimeState = () => {
    const payload = {
      queue: BB.mn.queue.slice(0, 60),
      lastRegisteredKey: BB.mn.lastRegisteredKey || "",
      lastStatusText: BB.mn.lastStatusText || "",
      savedAtMs: Date.now()
    };
    try {
      localStorage.setItem("blitzMnRuntimeBackup", JSON.stringify(payload));
    } catch (e) {}
    chrome.storage.local.set({ blitzMnRuntimeState: payload });
  };

  BB.clearMnRuntimeState = () => {
    try {
      localStorage.removeItem("blitzMnRuntimeBackup");
    } catch (e) {}
    chrome.storage.local.remove("blitzMnRuntimeState");
  };

  BB.resetMnMachine = (reasonText = "Aguardando número 1 a 14...", clearStorage = true) => {
    BB.mn.queue = [];
    BB.mn.lastRegisteredKey = "";
    BB.mn.lastStatusText = reasonText;
    if (clearStorage) BB.clearMnRuntimeState();
    if (typeof BB.renderMnPanelUI === "function") BB.renderMnPanelUI();
  };

  BB.restoreMnRuntimeState = (savedRuntime) => {
    let src = savedRuntime || null;
    if (!src) {
      try {
        const raw = localStorage.getItem("blitzMnRuntimeBackup");
        if (raw) src = JSON.parse(raw);
      } catch (e) {}
    }
    if (!src || typeof src !== "object" || !Array.isArray(src.queue)) return false;

    const ageMs = Date.now() - (Number(src.savedAtMs) || 0);
    if (ageMs > 30 * 60 * 1000) return false;

    BB.mn.queue = src.queue.filter(item => item && Number(item.remainingShots) > 0);
    BB.mn.lastRegisteredKey = src.lastRegisteredKey || "";
    BB.mn.lastStatusText = src.lastStatusText || `Fila restaurada (${BB.mn.queue.length} sinal(is))`;
    if (typeof BB.renderMnPanelUI === "function") BB.renderMnPanelUI();
    return BB.mn.queue.length > 0;
  };

  BB.renderMnPanelUI = () => {
    const bar = document.getElementById("bb-mn-bar");
    const countEl = document.getElementById("bb-mn-queue-count");
    const listEl = document.getElementById("bb-mn-queue-list");
    const statusEl = document.getElementById("bb-mn-status-txt");
    if (!bar) return;

    if (!BB.state.mnMode) {
      bar.style.display = "none";
      return;
    }

    bar.style.display = "block";
    const maxG = BB.getMnMaxGale();
    const activeItems = BB.mn.queue.slice().sort((a, b) => a.remainingShots - b.remainingShots);

    if (countEl) countEl.textContent = `${activeItems.length} na fila • G${maxG}`;

    if (listEl) {
      if (activeItems.length === 0) {
        listEl.innerHTML = `<span class="bb-mn-empty">Nenhum sinal agendado ainda</span>`;
      } else {
        const colorName = { A: "Amarelo", P: "Preto" };
        listEl.innerHTML = activeItems.slice(0, 6).map(item => {
          const isReadyNow = item.remainingShots <= 1;
          const badgeCls = item.originColor === "A" ? "A" : "P";
          const remTxt = isReadyNow ? "AGORA!" : `em ${item.remainingShots} casa(s)`;
          return `
            <span class="bb-mn-chip ${badgeCls} ${isReadyNow ? "ready" : ""}" title="Núm ${item.originNum} saiu às ${item.originHourMin} → Conta ${item.shotsAfterOrigin} casa(s) para entrar no ${colorName[item.originColor]}">
              #${item.originNum} (${item.originHourMin}) → <b>${remTxt}</b>
            </span>
          `;
        }).join("");
      }
    }

    if (statusEl) statusEl.textContent = BB.mn.lastStatusText;
  };

  BB.onMnNewSpin = (lastSpin, spinKey) => {
    if (!BB.state.mnMode || !lastSpin) return;
    if (spinKey && spinKey === BB.mn.lastRegisteredKey) return;
    if (spinKey) BB.mn.lastRegisteredKey = spinKey;

    for (let i = 0; i < BB.mn.queue.length; i++) {
      BB.mn.queue[i].remainingShots = Math.max(0, (Number(BB.mn.queue[i].remainingShots) || 0) - 1);
    }

    const numVal = parseInt(lastSpin.num, 10);
    const color = lastSpin.color;
    const colorName = { A: "AMARELO", P: "PRETO" };

    if (!isNaN(numVal) && numVal >= 1 && numVal <= 14 && (color === "A" || color === "P")) {
      let minuteNum = parseInt(lastSpin.mm, 10);
      let hourMinStr = lastSpin.hourMin;
      if (isNaN(minuteNum)) {
        const now = new Date();
        minuteNum = now.getMinutes();
        hourMinStr = `${String(now.getHours()).padStart(2, "0")}:${String(minuteNum).padStart(2, "0")}`;
      }

      const shotsAfterOrigin = minuteNum === 0 ? 1 : minuteNum;

      BB.mn.queue.push({
        id: Date.now() + Math.floor(Math.random() * 100000),
        originNum: numVal,
        originColor: color,
        originHourMin: hourMinStr || "--:--",
        minuteNum,
        shotsAfterOrigin,
        remainingShots: shotsAfterOrigin,
        createdAtMs: Date.now()
      });

      const slotDesc = minuteNum === 0
        ? "min :00 → entra na próxima rodada"
        : `${minuteNum} casas (inclusivo) → faltam ${shotsAfterOrigin}`;
      BB.mn.lastStatusText = `🔢 Núm ${numVal} (${colorName[color]}) às ${hourMinStr} [${slotDesc}]`;
    } else if (BB.mn.queue.length > 0) {
      const nextItem = BB.mn.queue.slice().sort((a, b) => a.remainingShots - b.remainingShots)[0];
      BB.mn.lastStatusText = `⏳ Próximo: #${nextItem.originNum} (${colorName[nextItem.originColor]}) em ${nextItem.remainingShots} casa(s)`;
    } else {
      BB.mn.lastStatusText = "Aguardando número 1 a 14...";
    }

    BB.saveMnRuntimeState();
    BB.renderMnPanelUI();
  };

  BB.popMnReadyEntry = () => {
    if (!BB.state.mnMode || BB.mn.queue.length === 0) return null;

    const dueItems = BB.mn.queue.filter(item => Number(item.remainingShots) <= 0);
    if (dueItems.length === 0) return null;

    BB.mn.queue = BB.mn.queue.filter(item => Number(item.remainingShots) > 0);
    BB.saveMnRuntimeState();
    BB.renderMnPanelUI();

    const distinctColors = new Set(dueItems.map(x => x.originColor));
    if (distinctColors.size > 1) {
      const names = dueItems.map(x => `#${x.originNum}(${x.originColor})`).join(" vs ");
      BB.mn.lastStatusText = `⚠️ Conflito no mesmo slot (${names}) — entrada pulada`;
      BB.renderMnPanelUI();
      return { conflict: true, reason: names };
    }

    const chosenColor = dueItems[0].originColor;
    const colorName = { A: "Amarelo", P: "Preto" };
    const tags = dueItems.map(x => `#${x.originNum}@${x.originHourMin}(+${x.shotsAfterOrigin})`).join(", ");

    BB.mn.lastStatusText = `🎯 Disparando ${colorName[chosenColor]} [${tags}]`;
    BB.renderMnPanelUI();

    return {
      conflict: false,
      target: chosenColor,
      label: `🔢 M-N ${tags} → ${colorName[chosenColor]}`,
      items: dueItems
    };
  };

  // =========================================================================
  // MÓDULO 4: IA E-S (P+21 -> AMARELO | A+21 -> PRETO | GALE SEGUE FLUXO)
  // =========================================================================
  BB.es = {
    lastStatusText: "Aguardando P+21 (→Amarelo) ou A+21 (→Preto)..."
  };

  BB.getEsMaxGale = () => {
    const v = parseInt(BB.state.esMaxGale, 10);
    if (isNaN(v)) return 2;
    return Math.min(5, Math.max(0, v));
  };

  BB.resetEsMachine = (reasonText = "Aguardando P+21 (→Amarelo) ou A+21 (→Preto)...") => {
    BB.es.lastStatusText = reasonText;
    if (typeof BB.renderEsPanelUI === "function") BB.renderEsPanelUI();
  };

  BB.renderEsPanelUI = () => {
    const bar = document.getElementById("bb-es-bar");
    const statusEl = document.getElementById("bb-es-status-txt");
    const pillEl = document.getElementById("bb-es-phase-pill");
    if (!bar) return;

    if (!BB.state.esMode) {
      bar.style.display = "none";
      return;
    }

    bar.style.display = "block";
    const maxG = BB.getEsMaxGale();
    if (pillEl) {
      pillEl.textContent = `💠 P+21 → AMARELO | A+21 → PRETO (G${maxG})`;
    }
    if (statusEl) {
      statusEl.textContent = BB.es.lastStatusText;
    }
  };

  BB.getEsSignalAtCurrentSlot = (historyNewestFirst) => {
    if (!BB.state.esMode || !Array.isArray(historyNewestFirst) || historyNewestFirst.length < 20) {
      return null;
    }
    const anchorSpin = historyNewestFirst[19];
    if (!anchorSpin) return null;

    if (anchorSpin.color === "P") {
      return {
        target: "A",
        anchorColor: "P",
        anchorNum: anchorSpin.num,
        anchorHourMin: anchorSpin.hourMin || "--:--",
        label: `💠 E-S P+21 (#${anchorSpin.num}@${anchorSpin.hourMin || "--:--"}) → Amarelo`
      };
    }

    if (anchorSpin.color === "A") {
      return {
        target: "P",
        anchorColor: "A",
        anchorNum: anchorSpin.num,
        anchorHourMin: anchorSpin.hourMin || "--:--",
        label: `💠 E-S A+21 (#${anchorSpin.num}@${anchorSpin.hourMin || "--:--"}) → Preto`
      };
    }

    return null;
  };
})();