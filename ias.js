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
  // VALIDAÇÃO AUTOMÁTICA DE SESSÃO VIP (HASH ASSINADO + EXPIRAÇÃO 7 DIAS)
  // =========================================================================
  const VIP_SALT = "FT_VIP_BLITZ_2026_#9841_SECURE";
  const DEFAULT_CASINO_URL = "https://blitz4.casino/games/double";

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
    const exp = Date.now() + (7 * 24 * 60 * 60 * 1000);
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
  // MODO 1: ESCUTA O PAINEL FLUSHTIME E GUIA / REDIRECIONA PARA A BLITZ
  // =========================================================================
  if (isFlushTimePanel) {
    let latestVerifiedVip = { allowed: false, user: "", uid: "" };
    let redirectDone = false;

    const getReturnCasinoUrl = () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const refParam = urlParams.get("return_casino");
        if (refParam && /^https?:\/\/(www\.)?(blitz|blaze)/i.test(refParam)) {
          return refParam.split("#")[0];
        }
        const savedReturn = sessionStorage.getItem("ft_return_casino_url") || localStorage.getItem("ft_return_casino_url");
        if (savedReturn && /^https?:\/\/(www\.)?(blitz|blaze)/i.test(savedReturn)) {
          return savedReturn.split("#")[0];
        }
        if (document.referrer && /^https?:\/\/(www\.)?(blitz|blaze)/i.test(document.referrer)) {
          return document.referrer.split("#")[0];
        }
      } catch (e) {}
      return "";
    };

    try {
      const p = new URLSearchParams(window.location.search).get("return_casino");
      if (p && /^https?:\/\/(www\.)?(blitz|blaze)/i.test(p)) {
        sessionStorage.setItem("ft_return_casino_url", p.split("#")[0]);
        localStorage.setItem("ft_return_casino_url", p.split("#")[0]);
      }
    } catch (e) {}

    const showAuthBanner = (text, isSuccess, actionUrl = "") => {
      let toast = document.getElementById("ft-mob-auth-toast");
      if (!toast) {
        toast = document.createElement("div");
        toast.id = "ft-mob-auth-toast";
        toast.style.cssText = [
          "position:fixed",
          "top:12px",
          "left:50%",
          "transform:translateX(-50%)",
          "z-index:2147483647",
          "padding:12px 16px",
          "border-radius:12px",
          "font-family:-apple-system,BlinkMacSystemFont,sans-serif",
          "font-weight:800",
          "font-size:13px",
          "text-align:center",
          "width:min(440px, 92vw)",
          "box-shadow:0 10px 30px rgba(0,0,0,0.85)",
          "display:flex",
          "flex-direction:column",
          "align-items:center",
          "gap:10px"
        ].join(";");
        document.body.appendChild(toast);
      }

      toast.style.background = isSuccess ? "#064e3b" : "#1e1b4b";
      toast.style.border = isSuccess ? "2px solid #10b981" : "1.5px solid #38bdf8";
      toast.style.color = "#ffffff";

      if (isSuccess && actionUrl) {
        toast.innerHTML = `
          <div>${text}</div>
          <a href="${actionUrl}" style="display:inline-block;width:100%;box-sizing:border-box;background:linear-gradient(180deg,#22c55e,#15803d);color:#fff;text-decoration:none;padding:11px 14px;border-radius:8px;font-weight:900;font-size:13px;border:1px solid #86efac;box-shadow:0 0 14px rgba(34,197,94,0.6);">
            🚀 CLIQUE AQUI PARA VOLTAR À BLITZ
          </a>
        `;
      } else {
        toast.textContent = text;
      }
    };

    const handleVipAuthenticated = () => {
      if (!latestVerifiedVip.allowed) return;
      const token = generateFlushTimeVipToken(latestVerifiedVip.user, latestVerifiedVip.uid);
      const explicitReturn = getReturnCasinoUrl();
      const destinationBase = explicitReturn || DEFAULT_CASINO_URL;
      const fullReturnUrl = `${destinationBase}#ftvip=${encodeURIComponent(token)}`;

      showAuthBanner(
        `✅ CONTA VIP LIBERADA (${latestVerifiedVip.user})!`,
        true,
        fullReturnUrl
      );

      // Se veio redirecionado pelo botão do robô, volta automaticamente em 1s
      if (explicitReturn && !redirectDone) {
        redirectDone = true;
        try {
          sessionStorage.removeItem("ft_return_casino_url");
          localStorage.removeItem("ft_return_casino_url");
        } catch (e) {}
        setTimeout(() => {
          window.location.href = fullReturnUrl;
        }, 1000);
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

      const uid = String(rawUser.uid || rawUser.id || rawUser.localId || "");
      const hasIdentity = !!(uid || rawUser.email || rawUser.username || rawUser.name || rawUser.displayName || rawUser.token || rawUser.stsTokenManager);
      if (!hasIdentity) return false;

      let autoActivatedFlag = true;
      if (uid) {
        const flagVal = localStorage.getItem(`flushtime_bot_auto_activated_${uid}`);
        if (flagVal === "false") autoActivatedFlag = false;
      }

      const isAllowed = !isBlocked && !hasExplicitNonVip && autoActivatedFlag;
      const userName = rawUser.name || rawUser.displayName || rawUser.username || rawUser.email || "Cliente VIP";

      latestVerifiedVip = {
        allowed: isAllowed,
        user: isAllowed ? String(userName).toUpperCase() : "",
        uid
      };

      chrome.storage.local.set({
        ft_auth_allowed: isAllowed,
        ft_auth_user: latestVerifiedVip.user,
        ft_auth_url: window.location.origin,
        ft_auth_last_sync: Date.now()
      });

      if (isAllowed) {
        handleVipAuthenticated();
      } else {
        showAuthBanner("⚠️ CONTA SEM ACESSO VIP ATIVO NO PAINEL FLUSHTIME.", false);
      }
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
          if (kl.includes("user") || kl.includes("auth") || kl.includes("flush") || kl.includes("session") || kl.includes("firebase") || kl.includes("sb-")) {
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
            ft_auth_url: window.location.origin,
            ft_auth_last_sync: Date.now()
          });
          handleVipAuthenticated();
          return true;
        }
      } catch (e) {}

      if (!latestVerifiedVip.allowed) {
        showAuthBanner("🔐 1. FAÇA LOGIN NA SUA CONTA VIP ABAIXO.\n2. DEPOIS CLIQUE NO BOTÃO VERDE QUE VAI APARECER AQUI PARA VOLTAR À BLITZ.", false);
      }
      return false;
    };

    const sendPing = () => {
      window.postMessage({ type: "FLUSHTIME_PING_FROM_EXTENSION" }, "*");
      scanFlushTimeLocalStorage();
    };

    sendPing();
    setInterval(sendPing, 1200);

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
              ft_auth_url: window.location.origin,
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
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  } catch (e) {}

  window.BlitzBot = {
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
      algoForcePlay: true,
      algo2Mode: false,
      algo2MaxGale: 1,
      algo2ForcePlay: true,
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
  };
})();