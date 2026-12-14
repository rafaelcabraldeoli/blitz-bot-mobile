(function () {
  if (window.__bbMobileRunning) return;
  window.__bbMobileRunning = true;
  window.__bbMobileLoaded = true;

  // =========================================================================
  // 1. ESTILOS CSS EMBUTIDOS
  // =========================================================================
  if (!document.getElementById("bb-embedded-css")) {
    const st = document.createElement("style");
    st.id = "bb-embedded-css";
    st.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@600;800;900&family=Rajdhani:wght@500;600;700;800&display=swap');
      #blitz-bot-panel {
        --bb-bg: radial-gradient(circle at 50% 0%, #0d2b52 0%, #061224 55%, #030914 100%);
        --bb-border: #00b4ff; --bb-border-soft: rgba(0, 180, 255, 0.45);
        --bb-accent: #00f0ff; --bb-accent-mid: #00c3ff;
        --bb-glow: rgba(0, 180, 255, 0.45); --bb-glow-inset: rgba(0, 140, 255, 0.25);
        --bb-header-bg: linear-gradient(180deg, rgba(14, 48, 92, 0.95) 0%, rgba(6, 20, 40, 0.98) 100%);
        --bb-avatar-bg: linear-gradient(135deg, #0b2545, #164a8a);
        --bb-box-bg: rgba(8, 24, 48, 0.85); --bb-input-bg: rgba(5, 16, 34, 0.9);
        --bb-badge-bg: linear-gradient(180deg, #0c2d57 0%, #071933 100%);
        --bb-btn-add: linear-gradient(180deg, #0d427d 0%, #072447 100%);
        --bb-btn-add-hover: linear-gradient(180deg, #1358a6 0%, #0a3263 100%);
        --bb-sub-grad: linear-gradient(180deg, #ffffff 20%, #a5d8ff 100%);
        position: fixed; top: 40px; right: 20px; width: 368px; min-width: 320px;
        max-width: calc(100vw - 16px); min-height: 180px; max-height: calc(100vh - 16px);
        background: var(--bb-bg); border: 1.5px solid var(--bb-border); border-radius: 16px;
        color: #ffffff; font-family: 'Rajdhani', sans-serif; font-size: 13px; z-index: 999999;
        box-shadow: 0 0 25px var(--bb-glow), inset 0 0 18px var(--bb-glow-inset);
        overflow: hidden; user-select: none; display: flex; flex-direction: column; box-sizing: border-box;
      }
      #blitz-bot-panel.bb-theme-black {
        --bb-bg: radial-gradient(circle at 50% 0%, #242428 0%, #111114 55%, #070709 100%);
        --bb-border: #71717a; --bb-border-soft: rgba(161, 161, 170, 0.35);
        --bb-accent: #f4f4f5; --bb-accent-mid: #a1a1aa; --bb-glow: rgba(0, 0, 0, 0.75);
        --bb-header-bg: linear-gradient(180deg, rgba(38, 38, 42, 0.96) 0%, rgba(16, 16, 19, 0.98) 100%);
        --bb-box-bg: rgba(24, 24, 28, 0.88); --bb-input-bg: rgba(12, 12, 15, 0.95);
      }
      #blitz-bot-panel.bb-theme-red {
        --bb-bg: radial-gradient(circle at 50% 0%, #4c0d16 0%, #22060b 55%, #120306 100%);
        --bb-border: #ff2a4b; --bb-border-soft: rgba(255, 42, 75, 0.45);
        --bb-accent: #ff5c77; --bb-accent-mid: #ff2a4b; --bb-glow: rgba(255, 42, 75, 0.45);
        --bb-header-bg: linear-gradient(180deg, rgba(84, 14, 26, 0.96) 0%, rgba(36, 6, 12, 0.98) 100%);
        --bb-box-bg: rgba(46, 8, 15, 0.85); --bb-input-bg: rgba(28, 4, 9, 0.92);
      }
      #blitz-bot-header {
        background: var(--bb-header-bg); padding: 9px 11px 8px; display: flex; flex-wrap: wrap;
        justify-content: space-between; align-items: center; gap: 5px; border-bottom: 1.5px solid var(--bb-border);
      }
      .bb-header-left { display: flex; align-items: center; gap: 7px; }
      .bb-robot-avatar { width: 30px; height: 30px; border-radius: 8px; background: var(--bb-avatar-bg); border: 1.5px solid var(--bb-accent); display: flex; align-items: center; justify-content: center; }
      .bb-robot-avatar svg { width: 19px; height: 19px; stroke: var(--bb-accent); }
      .bb-main-title { font-family: 'Orbitron', sans-serif; font-weight: 900; font-size: 13.5px; font-style: italic; color: #fff; }
      .bb-sub-title { font-family: 'Orbitron', sans-serif; font-weight: 800; font-size: 10.5px; color: var(--bb-accent); display: block; }
      .bb-header-controls { display: flex; gap: 4px; align-items: center; flex-wrap: wrap; }
      .bb-win-btn { width: 22px; height: 22px; background: rgba(10, 15, 25, 0.85); border: 1px solid var(--bb-border); border-radius: 5px; color: #fff; font-weight: 700; font-size: 12px; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0; }
      .bb-win-btn.active { background: var(--bb-border); color: #040810; }
      .bb-theme-dots { display: flex; gap: 3px; padding: 2px 4px; background: rgba(0,0,0,0.35); border-radius: 10px; }
      .bb-theme-dot { width: 10px; height: 10px; border-radius: 50%; border: 1px solid #fff; cursor: pointer; padding: 0; }
      .bb-theme-dot[data-theme="blue"] { background: #00b4ff; }
      .bb-theme-dot[data-theme="black"] { background: #27272a; }
      .bb-theme-dot[data-theme="red"] { background: #ff2a4b; }
      #blitz-bot-body { padding: 10px 12px 12px; flex: 1; overflow-y: auto; }
      .bb-live-box { background: var(--bb-box-bg); border: 1px solid var(--bb-border-soft); border-radius: 10px; padding: 7px 8px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; }
      .bb-live-stones { display: flex; gap: 4px; justify-content: flex-end; flex: 1; }
      .bb-stone-col { display: flex; flex-direction: column; align-items: center; gap: 2px; }
      .bb-stone { width: 21px; height: 21px; border-radius: 5px; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 10.5px; }
      .bb-stone.A { background: #facc15; color: #0f172a; }
      .bb-stone.P { background: #1e293b; color: #fff; border: 1px solid #475569; }
      .bb-stone.B { background: #ffffff; color: #0f172a; }
      .bb-stone.latest { border: 2px solid #22c55e; }
      .bb-stone-time { font-size: 8px; color: #94a3b8; }
      .bb-row { display: flex; gap: 8px; margin-bottom: 7px; }
      .bb-field { flex: 1; display: flex; flex-direction: column; gap: 2px; }
      .bb-field label { color: #f1f5f9; font-size: 11px; font-weight: 600; }
      .bb-field input, .bb-field select { background: var(--bb-input-bg); border: 1px solid var(--bb-border-soft); color: #fff; padding: 5px 8px; border-radius: 7px; font-size: 13px; font-weight: 700; width: 100%; box-sizing: border-box; }
      .bb-checkbox { display: flex; align-items: center; gap: 7px; margin: 4px 0 6px; color: #f1f5f9; font-size: 12px; font-weight: 600; }
      .bb-algo-card { background: rgba(6, 20, 42, 0.94); border: 1.5px solid #10b981; border-radius: 10px; padding: 8px; margin-bottom: 8px; }
      .bb-algo-header { display: flex; justify-content: space-between; align-items: center; font-family: 'Orbitron', sans-serif; font-size: 10px; font-weight: 800; color: #34d399; margin-bottom: 6px; }
      .bb-algo-main-row { display: flex; align-items: center; gap: 10px; }
      .bb-orb-stage { position: relative; width: 70px; height: 70px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .bb-timer-svg { position: absolute; inset: 0; width: 70px; height: 70px; transform: rotate(-90deg); }
      .bb-timer-track { fill: none; stroke: rgba(148,163,184,0.2); stroke-width: 4; }
      .bb-timer-progress { fill: none; stroke: #10b981; stroke-width: 4; stroke-linecap: round; }
      .bb-number-orb { width: 55px; height: 55px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center; background: #071021; border: 1.5px solid #00b4ff; }
      .bb-number-orb.A { background: radial-gradient(circle, #fde047, #ca8a04); border-color: #fef08a; color: #090d16; box-shadow: 0 0 14px rgba(250,204,21,0.8); }
      .bb-number-orb.P { background: radial-gradient(circle, #334155, #030712); border-color: #94a3b8; color: #fff; box-shadow: 0 0 14px rgba(148,163,184,0.6); }
      .bb-number-orb.B { background: radial-gradient(circle, #ffffff, #cbd5e1); border-color: #fff; color: #090d16; box-shadow: 0 0 16px #fff; }
      .bb-orb-num { font-family: 'Orbitron', sans-serif; font-weight: 900; font-size: 21px; line-height: 1; }
      .bb-orb-sec-tag { font-size: 9px; font-weight: 800; margin-top: 2px; }
      .bb-algo-side-info { flex: 1; display: flex; flex-direction: column; gap: 4px; }
      .bb-algo-color-badge { font-family: 'Orbitron', sans-serif; font-size: 11px; font-weight: 900; color: #fff; }
      .bb-algo-mini-stats { display: flex; justify-content: space-between; font-size: 10px; font-weight: 700; color: #94a3b8; }
      .bb-algo-rt-bar { display: flex; justify-content: space-between; margin-top: 5px; padding: 3px 6px; background: rgba(5,16,34,0.85); border-radius: 5px; font-size: 10px; font-weight: 800; color: #cbd5e1; }
      .bb-algo-subtxt { font-size: 10.5px; font-weight: 700; color: #e2e8f0; margin-top: 5px; }
      .bb-btn { width: 100%; padding: 8px 10px; border: none; font-family: 'Orbitron', sans-serif; font-weight: 800; cursor: pointer; border-radius: 8px; color: #fff; margin-top: 5px; }
      .bb-btn-start { background: linear-gradient(180deg, #22c55e, #15803d); font-size: 13px; }
      .bb-btn-stop { background: linear-gradient(180deg, #ef4444, #991b1b); font-size: 13px; }
      .bb-btn-row { display: flex; gap: 6px; }
      .bb-btn-test { background: #0284c7; font-size: 11px; }
      .bb-btn-reset { background: #d97706; font-size: 11px; }
      .bb-stats { display: flex; justify-content: space-around; margin-top: 7px; padding: 6px; background: var(--bb-input-bg); border: 1px solid var(--bb-border-soft); border-radius: 7px; font-weight: 700; font-size: 12px; }
      .bb-status-bar { margin-top: 6px; padding: 6px 8px; font-size: 11px; font-weight: 800; color: #38bdf8; text-align: center; background: var(--bb-input-bg); border-radius: 6px; border: 1px solid var(--bb-border-soft); }
      @media (max-width: 768px) {
        #blitz-bot-panel { top: auto !important; bottom: 6px !important; left: 6px !important; right: 6px !important; width: calc(100vw - 12px) !important; max-height: 68vh !important; }
      }
    `;
    document.head.appendChild(st);
  }

  // =========================================================================
  // 2. COMPATIBILIDADE DE STORAGE E AUTENTICAÇÃO VIP
  // =========================================================================
  if (!window.chrome) window.chrome = {};
  if (!window.chrome.runtime) window.chrome.runtime = { id: "mobile_script_mode", lastError: null };
  if (!window.chrome.storage || !window.chrome.storage.local) {
    window.chrome.storage = {
      local: {
        get: (keys, cb) => {
          const out = {};
          (Array.isArray(keys) ? keys : [keys]).forEach((k) => {
            try { const r = localStorage.getItem("bb_mob_" + k); if (r !== null) out[k] = JSON.parse(r); } catch (e) {}
          });
          if (typeof cb === "function") cb(out);
        },
        set: (obj, cb) => {
          Object.keys(obj || {}).forEach((k) => {
            try { localStorage.setItem("bb_mob_" + k, JSON.stringify(obj[k])); } catch (e) {}
          });
          if (typeof cb === "function") cb();
        }
      },
      onChanged: { addListener: () => {} }
    };
  }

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
      const json = decodeURIComponent(escape(atob(String(b64Token || "").trim())));
      const data = JSON.parse(json);
      if (!data || !data.u || !data.e || !data.s) return { valid: false };
      if (data.s !== signVipPayload(`${data.u}|${data.i || ""}|${data.e}`)) return { valid: false };
      if (Date.now() > Number(data.e)) return { valid: false };
      return { valid: true, user: String(data.u).toUpperCase(), expiresAt: Number(data.e) };
    } catch (e) { return { valid: false }; }
  };

  const hostLower = (window.location.host || "").toLowerCase();
  const pathLower = (window.location.pathname || "").toLowerCase();
  const isCasinoSite = (hostLower.includes("blitz") || hostLower.includes("blaze")) && pathLower.includes("/games/double");
  const isFlushTimePanel = !isCasinoSite && !hostLower.includes("google.") && (hostLower.includes("flushtime") || hostLower.includes("run.app") || hostLower.includes("onrender") || hostLower.includes("vercel"));

  if (isFlushTimePanel) {
    setInterval(() => {
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("flushtime_bot_auto_activated_") && localStorage.getItem(k) === "true") {
          const uid = k.replace("flushtime_bot_auto_activated_", "");
          const token = generateFlushTimeVipToken("CLIENTE VIP", uid);
          const url = `${DEFAULT_CASINO_URL}#ftvip=${encodeURIComponent(token)}`;
          let toast = document.getElementById("ft-mob-auth-toast");
          if (!toast) {
            toast = document.createElement("div");
            toast.id = "ft-mob-auth-toast";
            toast.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;padding:12px 16px;border-radius:12px;background:#064e3b;border:2px solid #10b981;color:#fff;font-family:sans-serif;font-weight:800;font-size:13px;text-align:center;width:min(420px,92vw);";
            document.body.appendChild(toast);
          }
          toast.innerHTML = `✅ VIP LIBERADO!<br><a href="${url}" style="display:inline-block;margin-top:8px;padding:10px 14px;background:#22c55e;color:#fff;border-radius:8px;text-decoration:none;font-weight:900;">🚀 VOLTAR PARA A BLITZ</a>`;
        }
      }
    }, 1000);
    return;
  }

  if (!isCasinoSite || document.getElementById("blitz-bot-panel")) return;

  try {
    const matchVip = (window.location.hash || "").match(/ftvip=([^&]+)/);
    if (matchVip && matchVip[1]) {
      const check = verifyFlushTimeVipToken(decodeURIComponent(matchVip[1]));
      if (check.valid) {
        chrome.storage.local.set({ ft_auth_allowed: true, ft_auth_user: check.user, ft_auth_expires_at: check.expiresAt, ft_auth_last_sync: Date.now() });
      }
      history.replaceState(null, "", window.location.pathname + window.location.search);
    }
  } catch (e) {}
// =========================================================================
  // 3. ESTADO GLOBAL E LEITURA DA ROLETA (API + DOM)
  // =========================================================================
  const BB = (window.BlitzBot = {
    active: true,
    isMobileScript: true,
    officialBlitzList: [],
    betHistoryLogs: [],
    lastRenderedStonesHash: "",
    state: {
      running: false,
      theme: "blue",
      infinityMode: false,
      algo2Mode: true,
      algo2MaxGale: 1,
      betColorVal: 2.0,
      betWhiteVal: 1.0,
      coverWhite: true,
      galeMult: 2.0,
      stopWin: 50.0,
      stopLoss: 30.0,
      triggers: [
        { id: 1, type: "seq", pattern: "A,P,P", target: "P", maxGale: 1, active: true },
        { id: 2, type: "min", pattern: "01,03,07", target: "B", maxGale: 1, active: true }
      ]
    },
    auth: {
      allowed: false,
      user: "",
      panelUrl: "https://flushtime.com.br",
      reason: "1. TOQUE EM 'ABRIR PAINEL FLUSHTIME' E FAÇA LOGIN NA CONTA VIP.\n2. DEPOIS TOQUE NO BOTÃO VERDE LÁ DENTRO PARA VOLTAR LIBERADO!"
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
      roundOpenedAtMs: 0,
      wasBettingOpen: false,
      lastEvaluatedSpinMeta: null
    }
  });

  BB.sleep = (ms) => new Promise((r) => setTimeout(r, ms));

  BB.formatTs = (ts) => {
    const d = new Date(ts);
    const hh = String(d.getHours()).padStart(2, "0");
    const mm = String(d.getMinutes()).padStart(2, "0");
    const ss = String(d.getSeconds()).padStart(2, "0");
    return { ts, hh, mm, ss, secondNum: d.getSeconds(), hourMin: `${hh}:${mm}`, timeStr: `${hh}:${mm}:${ss}` };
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

  BB.getStrictColorFromNumber = (roll) => {
    const n = Number(roll);
    if (isNaN(n) || n < 0 || n > 14) return "";
    if (n === 0) return "B";
    if (n >= 1 && n <= 7) return "A";
    return "P";
  };

  BB.isCoverWhiteEnabled = () => {
    const chk = document.getElementById("bb-cover-white");
    return chk ? !!chk.checked : !!BB.state.coverWhite;
  };

  BB.getSpinFingerprint = (spin) => {
    if (!spin) return "";
    if (spin.id && !String(spin.id).startsWith("live_")) return `ID_${spin.id}`;
    if (spin.ts && spin.ts > 0) return `B${Math.round(spin.ts / 25000)}_${spin.color}${spin.num}`;
    return `DOM_${spin.color}${spin.num}`;
  };

  BB.getStampedHistory = () => {
    if (BB.officialBlitzList.length > 0) return BB.officialBlitzList;
    const boxes = document.querySelectorAll(".roulette-previous .entries.main .entry .sm-box, .roulette-previous .entry .sm-box, [class*='roulette-previous'] [class*='sm-box']");
    if (!boxes || boxes.length === 0) return [];
    const domList = [];
    for (let i = 0; i < Math.min(boxes.length, 20); i++) {
      const box = boxes[i];
      const numEl = box.querySelector(".number, [class*='number']");
      const rawNum = numEl ? numEl.textContent.trim() : (box.textContent || "").trim();
      let color = "";
      if (rawNum !== "" && !isNaN(Number(rawNum))) {
        color = BB.mapServerColor(null, Number(rawNum));
      } else if (box.classList.contains("red") || box.classList.contains("yellow")) {
        color = "A";
      } else if (box.classList.contains("black")) {
        color = "P";
      } else if (box.classList.contains("white") || box.querySelector("svg")) {
        color = "B";
      }
      const num = rawNum !== "" && !isNaN(Number(rawNum)) ? String(Number(rawNum)) : (color === "B" ? "0" : "");
      if (color) {
        domList.push({ id: "", color, num, ts: 0, hh: "", mm: "", hourMin: "--:--", timeStr: "" });
      }
    }
    return domList;
  };

  BB.mergeOfficialRecords = (rawList) => {
    if (!Array.isArray(rawList) || rawList.length === 0) return;
    const mapById = new Map();
    BB.officialBlitzList.forEach((item) => {
      const key = item.id ? String(item.id) : `${Math.floor(item.ts / 1000)}_${item.num}`;
      mapById.set(key, item);
    });
    let changed = false;
    rawList.forEach((r) => {
      if (!r) return;
      const color = BB.mapServerColor(r.color, r.roll);
      const num = String(r.roll);
      if (!color || !r.ts) return;
      const key = r.id ? String(r.id) : `${Math.floor(r.ts / 1000)}_${num}`;
      if (!mapById.has(key)) {
        for (const val of mapById.values()) {
          if (val.num === num && Math.abs(val.ts - r.ts) < 12000) return;
        }
        mapById.set(key, { id: key, num, color, ...BB.formatTs(r.ts) });
        changed = true;
      }
    });
    if (changed) {
      const merged = Array.from(mapById.values()).sort((a, b) => b.ts - a.ts);
      if (merged.length > 600) merged.length = 600;
      BB.officialBlitzList = merged;
      if (typeof BB.renderAlgoritmo2CardUI === "function") BB.renderAlgoritmo2CardUI();
    }
  };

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
          const mapped = rawArr.map((g) => {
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

  // =========================================================================
  // 4. ALGORITMO V2 (SEM TRAVA DE 96% + GERAÇÃO IMEDIATA)
  // =========================================================================
  const ALGO2_CIRC = 2 * Math.PI * 30;
  const REF_PCT = { 0: 6.3, 1: 7.3, 2: 6.17, 3: 6.7, 4: 6.3, 5: 5.93, 6: 7.3, 7: 7.0, 8: 6.63, 9: 6.97, 10: 7.23, 11: 6.2, 12: 6.7, 13: 6.4, 14: 6.7 };

  BB.algoritmo2 = {
    currentNum: null,
    currentColor: "",
    cycleStartMs: 0,
    awaitingRealResult: false,
    generatedAfterSpinKey: "",
    lastEvaluatedSpinKey: "",
    lastEvaluatedSignature: "",
    betExecutedForCurrentSignal: false,
    lastFeatures: null,
    recentMissedNumbers: [],
    lastPredictedNum: null,
    genStats: { A: 0, P: 0, B: 0, even: 0, odd: 0, total: 0 },
    exactHits: 0,
    colorHits: 0,
    misses: 0,
    totalEvaluated: 0,
    efficacy: 100,
    hypothesisWeights: { PARALLEL_BALANCE: 1.25, PARITY_EQUILIBRIUM: 1.4, FREQUENCY_DISPERSION: 1.45, TEMPORAL_HARMONIC: 1.2 },
    learnedDeltas: {},
    learnedNumberBoost: {},
    reasoningLog: "ALGO 2 ativo • Gerando previsão..."
  };

  const computeStatsV2 = (hist) => {
    const sample = Array.isArray(hist) ? hist.slice(0, 600) : [];
    const total = sample.length;
    const counts = {}, roleDesde = {}, numberPct = {};
    for (let i = 0; i <= 14; i++) { counts[i] = 0; roleDesde[i] = total; numberPct[i] = REF_PCT[i] || 6.66; }
    let cA = 0, cP = 0, cB = 0, cEven = 0, cOdd = 0;
    const seen = new Set();
    for (let i = 0; i < total; i++) {
      const n = Number(sample[i]?.num);
      if (isNaN(n) || n < 0 || n > 14) continue;
      counts[n]++;
      if (!seen.has(n)) { seen.add(n); roleDesde[n] = i; }
      if (n === 0) cB++;
      else if (n <= 7) cA++;
      else cP++;
      if (n !== 0) { if (n % 2 === 0) cEven++; else cOdd++; }
    }
    if (total > 0) for (let i = 0; i <= 14; i++) numberPct[i] = Math.round((counts[i] / total) * 10000) / 100;
    return {
      sampleSize: total,
      colorPct: total > 0 ? { B: Math.round((cB / total) * 10000) / 100, P: Math.round((cP / total) * 10000) / 100, A: Math.round((cA / total) * 10000) / 100 } : { B: 6.3, P: 46.73, A: 46.97 },
      parityPct: total > 0 ? { even: Math.round((cEven / total) * 10000) / 100, odd: Math.round((cOdd / total) * 10000) / 100 } : { even: 47.0, odd: 46.7 },
      roleDesde,
      numberPct
    };
  };

  BB.generateSyncedAlgo2Prediction = (historyNewestFirst = [], forceNew = false) => {
    const A2 = BB.algoritmo2;
    const allowWhite = BB.isCoverWhiteEnabled();
    if (!allowWhite && (A2.currentColor === "B" || A2.currentNum === 0)) forceNew = true;
    if (!forceNew && A2.awaitingRealResult && A2.currentNum !== null) return { num: A2.currentNum, color: A2.currentColor };

    const nowMs = Date.now();
    const d = new Date(nowMs);
    const h = d.getHours(), m = d.getMinutes(), s = d.getSeconds();
    const latestSpin = Array.isArray(historyNewestFirst) && historyNewestFirst.length > 0 ? historyNewestFirst[0] : null;
    const latestKey = latestSpin ? BB.getSpinFingerprint(latestSpin) : `INIT_${nowMs}`;
    const rt = computeStatsV2(historyNewestFirst);
    const hw = A2.hypothesisWeights;
    const genTot = A2.genStats.total;

    const realYellowRatio = (rt.colorPct.A || 46.97) / 100;
    const realBlackRatio = (rt.colorPct.P || 46.73) / 100;
    const genDiffAP = genTot > 0 ? ((A2.genStats.A - A2.genStats.P) / genTot) : 0;
    const yellowThreshold = 0.50 - (genDiffAP * 0.72 * hw.PARALLEL_BALANCE) - ((realYellowRatio - realBlackRatio) * 0.50 * hw.PARALLEL_BALANCE);
    const apRoll = ((((h * 23 + m * 41 + s * 17) % 100) / 100) * 0.52) + (Math.random() * 0.48);

    let chosenColor = (allowWhite && !A2.recentMissedNumbers.includes(0) && genTot >= 4 && Math.random() < 0.063)
      ? "B"
      : (apRoll < yellowThreshold ? "A" : "P");

    let bestNum = 0;
    let chosenDelta = 0;
    const lastRealNum = latestSpin && !isNaN(Number(latestSpin.num)) ? Number(latestSpin.num) : ((m + s) % 15);

    if (chosenColor !== "B") {
      const candidates = chosenColor === "A" ? [1, 2, 3, 4, 5, 6, 7] : [8, 9, 10, 11, 12, 13, 14];
      const preferEven = (rt.parityPct.even < rt.parityPct.odd);
      let bestScore = -Infinity;

      candidates.forEach((cand) => {
        const isEven = cand % 2 === 0;
        let score = 0;
        if (isEven === preferEven) score += 2.6 * hw.PARITY_EQUILIBRIUM;
        if (isEven !== (lastRealNum % 2 === 0)) score += 0.65 * hw.PARITY_EQUILIBRIUM;
        const obsPct = rt.numberPct[cand] ?? 6.67;
        score += (6.67 - obsPct) * 1.55 * hw.FREQUENCY_DISPERSION;
        score += Math.min(2.2, (Number(rt.roleDesde[cand]) || 0) * 0.08) * hw.FREQUENCY_DISPERSION;
        const delta = cand - lastRealNum;
        score += (Number(A2.learnedDeltas[String(delta)]) || 0) * 1.65;
        score += (Number(A2.learnedNumberBoost[String(cand)]) || 0) * 1.35;
        const timeSignal = ((h * 7) + (m * 13) + (s * 19) + cand) % 14;
        score += (1 - Math.abs(timeSignal - cand) / 14) * 1.85 * hw.TEMPORAL_HARMONIC;
        if (A2.recentMissedNumbers.includes(cand)) score -= 5.0;
        if (A2.lastPredictedNum === cand) score -= 4.0;
        score += Math.random() * 0.6;
        if (score > bestScore) { bestScore = score; bestNum = cand; chosenDelta = delta; }
      });
    }

    const strictColor = BB.getStrictColorFromNumber(bestNum) || chosenColor;
    A2.genStats[strictColor]++;
    if (bestNum % 2 === 0) A2.genStats.even++; else A2.genStats.odd++;
    A2.genStats.total++;

    A2.currentNum = bestNum;
    A2.currentColor = strictColor;
    A2.lastPredictedNum = bestNum;
    A2.cycleStartMs = nowMs;
    A2.awaitingRealResult = true;
    A2.generatedAfterSpinKey = latestKey;
    A2.betExecutedForCurrentSignal = false;
    A2.lastFeatures = { delta: chosenDelta, num: bestNum, color: strictColor };

    const cLabel = strictColor === "B" ? "Branco" : strictColor === "A" ? "Amarelo" : "Preto";
    A2.reasoningLog = `🎯 Alvo #${bestNum} ${cLabel} (${bestNum % 2 === 0 ? "Par" : "Ímpar"})`;
    BB.renderAlgoritmo2CardUI();
    return { num: bestNum, color: strictColor };
  };

  BB.onRealBlitzSpinForAlgoritmo2 = (realSpin, spinKey, historyNewestFirst = []) => {
    const A2 = BB.algoritmo2;
    if (!BB.state.algo2Mode || !realSpin) return;
    const realNum = Number(realSpin.num);
    const realColor = BB.getStrictColorFromNumber(realNum) || realSpin.color;
    if (isNaN(realNum) || !realColor) return;

    const spinSig = `${realColor}_${realNum}_${realSpin.ts || Math.floor(Date.now() / 15000)}`;
    if ((spinKey && spinKey === A2.lastEvaluatedSpinKey) || spinSig === A2.lastEvaluatedSignature) return;
    if (spinKey) A2.lastEvaluatedSpinKey = spinKey;
    A2.lastEvaluatedSignature = spinSig;

    let msg = "";
    if (A2.awaitingRealResult && A2.currentNum !== null && spinKey !== A2.generatedAfterSpinKey) {
      A2.awaitingRealResult = false;
      A2.totalEvaluated++;
      const predNum = Number(A2.currentNum);
      const predColor = BB.getStrictColorFromNumber(predNum) || A2.currentColor;
      if (predNum === realNum) {
        A2.exactHits++; A2.colorHits++;
        A2.recentMissedNumbers = A2.recentMissedNumbers.filter((n) => n !== predNum);
        A2.learnedNumberBoost[String(realNum)] = Math.min(4.0, (Number(A2.learnedNumberBoost[String(realNum)]) || 0) + 0.65);
        msg = `🎯 CRAVOU #${realNum}!`;
      } else {
        A2.recentMissedNumbers = [predNum, ...A2.recentMissedNumbers.filter((n) => n !== predNum)].slice(0, 4);
        if (predColor === realColor) { A2.colorHits++; msg = `✅ Cor ${realColor} OK (#${predNum}→#${realNum})`; }
        else { A2.misses++; msg = `❌ Desvio (#${predNum}${predColor}→#${realNum}${realColor})`; }
      }
    }

    const next = BB.generateSyncedAlgo2Prediction(historyNewestFirst, true);
    if (msg) {
      A2.reasoningLog = `${msg} | Próx: #${next.num} (${next.color})`;
      BB.renderAlgoritmo2CardUI();
    }
  };

  BB.consumeAlgoritmo2EntryIfReady = () => {
    const A2 = BB.algoritmo2;
    if (!BB.state.algo2Mode || A2.currentNum === null || !A2.currentColor || A2.betExecutedForCurrentSignal) return null;
    const strictTarget = BB.getStrictColorFromNumber(A2.currentNum) || A2.currentColor;
    if (strictTarget === "B" && !BB.isCoverWhiteEnabled()) {
      BB.generateSyncedAlgo2Prediction(BB.getStampedHistory(), true);
      return null;
    }
    A2.betExecutedForCurrentSignal = true;
    const cName = strictTarget === "B" ? "Branco" : strictTarget === "A" ? "Amarelo" : "Preto";
    return { target: strictTarget, num: A2.currentNum, label: `🧬 ALGO2 #${A2.currentNum} → ${cName}` };
  };

  BB.renderAlgoritmo2CardUI = () => {
    const card = document.getElementById("bb-algo2-card");
    if (!card) return;
    card.style.display = BB.state.algo2Mode ? "block" : "none";
    if (!BB.state.algo2Mode) return;

    const A2 = BB.algoritmo2;
    const rt = computeStatsV2(BB.officialBlitzList);
    let secLeft = 30, waiting = false;
    if (BB.state.running && A2.cycleStartMs > 0) {
      const elapsed = (Date.now() - A2.cycleStartMs) / 1000;
      if (elapsed >= 30) { secLeft = 0; waiting = true; } else secLeft = Math.max(0, 30 - elapsed);
    }

    const displayColor = A2.currentNum !== null ? (BB.getStrictColorFromNumber(A2.currentNum) || A2.currentColor) : "";
    const progEl = document.getElementById("bb-timer-progress-2");
    if (progEl) {
      const ratio = BB.state.running ? (secLeft / 30) : 0;
      progEl.style.strokeDasharray = `${ALGO2_CIRC}`;
      progEl.style.strokeDashoffset = `${ALGO2_CIRC * (1 - ratio)}`;
      progEl.style.stroke = displayColor === "A" ? "#facc15" : displayColor === "B" ? "#ffffff" : "#10b981";
    }

    const orbEl = document.getElementById("bb-number-orb-2");
    if (orbEl) {
      orbEl.classList.remove("A", "P", "B");
      if (displayColor) orbEl.classList.add(displayColor);
    }

    const numEl = document.getElementById("bb-orb-num-2");
    if (numEl) numEl.textContent = A2.currentNum !== null ? String(A2.currentNum) : "--";

    const secEl = document.getElementById("bb-orb-sec-tag-2");
    if (secEl) secEl.textContent = !BB.state.running ? "30s" : (waiting ? "GIRO..." : `${Math.ceil(secLeft)}s`);

    const badgeEl = document.getElementById("bb-algo2-color-badge");
    if (badgeEl) {
      if (!displayColor || A2.currentNum === null) badgeEl.textContent = "AGUARDANDO";
      else if (displayColor === "B") badgeEl.textContent = "⚪ BRANCO (0)";
      else badgeEl.textContent = `${displayColor === "A" ? "🟡 AMARELO" : "⚫ PRETO"} (${A2.currentNum % 2 === 0 ? "PAR" : "ÍMPAR"})`;
    }

    const statsEl = document.getElementById("bb-algo2-mini-stats");
    if (statsEl) statsEl.innerHTML = `<span>Exatos: <b style="color:#4ade80;">${A2.exactHits}</b> | Cor: <b style="color:#38bdf8;">${A2.colorHits}</b></span><span>Direto: ON</span>`;

    const rtBarEl = document.getElementById("bb-algo2-rt-bar");
    if (rtBarEl) rtBarEl.innerHTML = `<span>🟡 ${rt.colorPct.A}%</span><span>⚫ ${rt.colorPct.P}%</span><span>⚪ ${rt.colorPct.B}%</span><span>P/I:${rt.parityPct.even}/${rt.parityPct.odd}%</span>`;

    const subEl = document.getElementById("bb-algo2-subtxt");
    if (subEl) subEl.textContent = A2.reasoningLog;
  };

  // =========================================================================
  // 5. CLIQUES NA ROLETA E INTERFACE MOBILE
  // =========================================================================
  BB.humanClick = (el) => new Promise((resolve) => {
    if (!el) return resolve(false);
    const rect = el.getBoundingClientRect();
    const x = rect.left + rect.width / 2, y = rect.top + rect.height / 2;
    const base = { bubbles: true, cancelable: true, view: window, clientX: x, clientY: y, button: 0 };
    el.dispatchEvent(new PointerEvent("pointerdown", { ...base, buttons: 1, pointerId: 1, isPrimary: true }));
    el.dispatchEvent(new MouseEvent("mousedown", { ...base, buttons: 1 }));
    setTimeout(() => {
      el.dispatchEvent(new PointerEvent("pointerup", { ...base, buttons: 0, pointerId: 1, isPrimary: true }));
      el.dispatchEvent(new MouseEvent("mouseup", { ...base, buttons: 0 }));
      if (typeof el.click === "function") el.click();
      resolve(true);
    }, 55);
  });

  BB.findAmountInput = () => document.querySelector("#roulette-controller input.input-field, input.input-field");
  BB.findColorButton = (c) => {
    const cls = c === "A" ? ".red" : c === "P" ? ".black" : ".white";
    return document.querySelector(`#roulette-controller .double-button-wrapper ${cls}, .double-button-wrapper ${cls}`) ||
      (c === "A" ? document.querySelector(".double-button-wrapper .yellow") : null);
  };
  BB.findBetActionButton = () => document.querySelector("#roulette-controller .place-bet button, .roulette-bet-cta .place-bet button, .place-bet button");

  BB.fillInputValue = async (input, val) => {
    if (!input) return;
    const valStr = Number(val).toFixed(2);
    const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
    input.focus();
    if (setter) setter.call(input, valStr); else input.value = valStr;
    input.dispatchEvent(new Event("input", { bubbles: true }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
  };

  BB.executeSingleBetCurrentRound = async (colorCode, amount) => {
    if (!BB.auth.allowed || Number(amount) <= 0) return { ok: false, reason: "VALOR INVÁLIDO" };
    const input = BB.findAmountInput(), colorBtn = BB.findColorButton(colorCode), betBtn = BB.findBetActionButton();
    if (!input || !colorBtn || !betBtn) return { ok: false, reason: "CONTROLES DA ROLETA NÃO ENCONTRADOS" };
    const txt = (betBtn.textContent || "").trim().toLowerCase();
    if (txt.includes("esperando") || txt.includes("girando") || txt.includes("aguarde")) return { ok: false, reason: "RODADA FECHADA" };
    await BB.humanClick(input);
    await BB.fillInputValue(input, amount);
    await BB.sleep(140);
    await BB.humanClick(colorBtn);
    await BB.sleep(160);
    try { betBtn.removeAttribute("disabled"); betBtn.disabled = false; } catch (e) {}
    await BB.humanClick(betBtn);
    return { ok: true, reason: "" };
  };

  BB.placeBets = async (target, galeLevel, label = "") => {
    BB.session.isExecuting = true;
    try {
      const mult = Math.pow(BB.state.galeMult, galeLevel);
      const colorStake = Math.round(BB.state.betColorVal * mult * 100) / 100;
      const whiteStake = Math.round(BB.state.betWhiteVal * mult * 100) / 100;
      const cover = BB.isCoverWhiteEnabled();

      if (target === "B") {
        if (!cover) { BB.updateStatus("⚠️ COBERTURA BRANCO DESATIVADA"); return { ok: false, cStake: 0, wStake: 0, coveredWhite: false }; }
        const r = await BB.executeSingleBetCurrentRound("B", whiteStake);
        if (r.ok) BB.session.lastBetTimestampMs = Date.now();
        BB.updateStatus(r.ok ? `✅ BRANCO R$ ${whiteStake.toFixed(2)} [${label}]` : `⚠️ ${r.reason}`);
        return { ok: r.ok, cStake: 0, wStake: r.ok ? whiteStake : 0, coveredWhite: false };
      }

      const rMain = await BB.executeSingleBetCurrentRound(target, colorStake);
      if (!rMain.ok) { BB.updateStatus(`⚠️ ${rMain.reason}`); return { ok: false, cStake: 0, wStake: 0, coveredWhite: false }; }
      BB.session.lastBetTimestampMs = Date.now();
      let coveredWhite = false, actualW = 0;
      if (cover && whiteStake > 0) {
        await BB.sleep(1800);
        const rW = await BB.executeSingleBetCurrentRound("B", whiteStake);
        if (rW.ok) { coveredWhite = true; actualW = whiteStake; BB.session.lastBetTimestampMs = Date.now(); }
      }
      BB.updateStatus(`✅ ENTRADA ${target === "A" ? "AMARELO" : "PRETO"}${coveredWhite ? " + BRANCO" : ""} [${label}]`);
      return { ok: true, cStake: colorStake, wStake: actualW, coveredWhite };
    } finally {
      BB.session.isExecuting = false;
    }
  };

  BB.updateStatus = (m) => { const el = document.getElementById("bb-status"); if (el) el.textContent = m; };
  BB.updateStatsUI = () => {
    const w = document.getElementById("bb-wins"), l = document.getElementById("bb-losses"), p = document.getElementById("bb-profit");
    if (w) w.textContent = BB.session.wins;
    if (l) l.textContent = BB.session.losses;
    if (p) p.textContent = BB.session.profit.toFixed(2).replace(".", ",");
  };

  BB.buildUI = () => {
    const panel = document.createElement("div");
    panel.id = "blitz-bot-panel";
    panel.innerHTML = `
      <div id="blitz-bot-header">
        <div class="bb-header-left">
          <div class="bb-robot-avatar"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><rect x="3" y="6" width="18" height="13" rx="4"/><path d="M12 2v4M8 11h.01M16 11h.01M9 15h6"/></svg></div>
          <div><span class="bb-main-title">Blitz Double</span><span class="bb-sub-title" id="bb-user-badge">Bot Pro Mobile</span></div>
        </div>
        <div class="bb-header-controls">
          <button class="bb-win-btn active" id="bb-btn-algo2" style="width:auto;padding:0 8px;font-family:Orbitron,sans-serif;font-size:10px;">🧬 ALGO 2</button>
          <button class="bb-win-btn" id="bb-btn-min">−</button>
        </div>
      </div>
      <div id="blitz-bot-body" style="position:relative;">
        <div id="bb-lock-overlay" style="position:absolute;inset:0;background:rgba(3,9,20,0.97);z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center;">
          <div style="font-family:Orbitron,sans-serif;font-weight:900;font-size:15px;color:#ef4444;margin-bottom:8px;">ACESSO RESTRITO VIP</div>
          <div id="bb-lock-msg" style="font-size:12px;color:#cbd5e1;margin-bottom:14px;white-space:pre-line;">${BB.auth.reason}</div>
          <a href="https://flushtime.com.br" style="background:#0284c7;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:800;font-size:12px;">ABRIR PAINEL FLUSHTIME</a>
        </div>

        <div class="bb-live-box">
          <div style="font-size:10px;font-weight:800;">ÚLTIMOS<br><span style="color:#22c55e;">● AO VIVO</span></div>
          <div class="bb-live-stones" id="bb-live-stones"><span style="color:#64748b;font-size:11px;">Lendo...</span></div>
        </div>

        <div class="bb-algo-card" id="bb-algo2-card">
          <div class="bb-algo-header">
            <span>🧬 ALGO 2 • V2 SYNC</span>
            <label style="font-size:11px;color:#a7f3d0;">Gale: <input type="number" id="bb-algo2-max-gale" min="0" max="5" value="1" style="width:36px;background:#06281e;border:1px solid #10b981;color:#fff;border-radius:4px;text-align:center;"></label>
          </div>
          <div class="bb-algo-main-row">
            <div class="bb-orb-stage">
              <svg class="bb-timer-svg" viewBox="0 0 70 70"><circle class="bb-timer-track" cx="35" cy="35" r="30"></circle><circle class="bb-timer-progress" id="bb-timer-progress-2" cx="35" cy="35" r="30"></circle></svg>
              <div class="bb-number-orb" id="bb-number-orb-2"><span class="bb-orb-num" id="bb-orb-num-2">--</span><span class="bb-orb-sec-tag" id="bb-orb-sec-tag-2">30s</span></div>
            </div>
            <div class="bb-algo-side-info">
              <div class="bb-algo-color-badge" id="bb-algo2-color-badge">AGUARDANDO</div>
              <div class="bb-algo-mini-stats" id="bb-algo2-mini-stats"><span>Exatos: 0 | Cor: 0</span><span>Direto: ON</span></div>
            </div>
          </div>
          <div class="bb-algo-rt-bar" id="bb-algo2-rt-bar"><span>🟡 46.97%</span><span>⚫ 46.73%</span><span>⚪ 6.3%</span><span>P/I:47/46.7%</span></div>
          <div class="bb-algo-subtxt" id="bb-algo2-subtxt">ALGO 2 pronto</div>
        </div>

        <div class="bb-row">
          <div class="bb-field"><label>Cor (R$)</label><input type="number" id="bb-bet-color" step="0.1" value="2.0"></div>
          <div class="bb-field"><label>Branco (R$)</label><input type="number" id="bb-bet-white" step="0.1" value="1.0"></div>
          <div class="bb-field"><label>Gale</label><input type="number" id="bb-gale-mult" step="0.1" value="2.0"></div>
        </div>
        <label class="bb-checkbox"><input type="checkbox" id="bb-cover-white" checked> Cobrir no Branco ao entrar na Cor</label>

        <button class="bb-btn bb-btn-start" id="bb-power-btn">▶ INICIAR ROBÔ</button>
        <div class="bb-btn-row">
          <button class="bb-btn bb-btn-test" id="bb-test-btn">👆 TESTAR CLIQUE</button>
          <button class="bb-btn bb-btn-reset" id="bb-reset-btn">↻ RESETAR</button>
        </div>

        <div class="bb-stats">
          <span style="color:#4ade80">Wins: <b id="bb-wins">0</b></span>
          <span style="color:#f87171">Loss: <b id="bb-losses">0</b></span>
          <span style="color:#facc15">Lucro: R$ <b id="bb-profit">0,00</b></span>
        </div>
        <div class="bb-status-bar" id="bb-status">---- AGUARDANDO INICIAR ----</div>
      </div>
    `;
    document.body.appendChild(panel);

    document.getElementById("bb-btn-min").onclick = () => {
      const b = document.getElementById("blitz-bot-body");
      const btn = document.getElementById("bb-btn-min");
      if (b.style.display === "none") { b.style.display = "block"; btn.textContent = "−"; }
      else { b.style.display = "none"; btn.textContent = "+"; }
    };

    document.getElementById("bb-btn-algo2").onclick = () => {
      BB.state.algo2Mode = !BB.state.algo2Mode;
      document.getElementById("bb-btn-algo2").classList.toggle("active", BB.state.algo2Mode);
      if (BB.state.algo2Mode) BB.generateSyncedAlgo2Prediction(BB.getStampedHistory(), true);
      else BB.renderAlgoritmo2CardUI();
    };

    document.getElementById("bb-power-btn").onclick = () => {
      if (!BB.auth.allowed) return;
      BB.state.running = !BB.state.running;
      const btn = document.getElementById("bb-power-btn");
      if (BB.state.running) {
        btn.textContent = "■ PARAR ROBÔ";
        btn.className = "bb-btn bb-btn-stop";
        const h = BB.getStampedHistory();
        if (h.length > 0) BB.session.lastProcessedKey = BB.getSpinFingerprint(h[0]);
        BB.generateSyncedAlgo2Prediction(h, true);
        BB.updateStatus(`🧬 ALGO 2 ATIVO • ALVO #${BB.algoritmo2.currentNum}`);
      } else {
        btn.textContent = "▶ INICIAR ROBÔ";
        btn.className = "bb-btn bb-btn-start";
        BB.updateStatus("---- ROBÔ PAUSADO ----");
      }
    };

    document.getElementById("bb-test-btn").onclick = async () => {
      if (BB.auth.allowed && !BB.session.isExecuting) await BB.placeBets("A", 0, "TESTE");
    };

    document.getElementById("bb-reset-btn").onclick = () => {
      BB.session.profit = 0; BB.session.wins = 0; BB.session.losses = 0; BB.session.activeBet = null;
      BB.updateStatsUI();
      BB.updateStatus("↻ SESSÃO RESETADA");
    };
  };

  // =========================================================================
  // 6. MOTOR PRINCIPAL EM TEMPO REAL
  // =========================================================================
  BB.buildUI();
  BB.directPollLatestRecords();
  setInterval(BB.directPollLatestRecords, 3500);

  // Gera imediatamente o primeiro número alvo assim que abre
  BB.generateSyncedAlgo2Prediction(BB.getStampedHistory(), true);

  setInterval(async () => {
    chrome.storage.local.get(["ft_auth_allowed", "ft_auth_user", "ft_auth_last_sync", "ft_auth_expires_at"], (res) => {
      const now = Date.now();
      const exp = Number(res.ft_auth_expires_at) || 0;
      const fresh = exp > 0 ? now < exp : (now - (res.ft_auth_last_sync || 0)) < 86400000;
      BB.auth.allowed = !!(res.ft_auth_allowed && fresh);
      const ov = document.getElementById("bb-lock-overlay");
      if (ov) ov.style.display = BB.auth.allowed ? "none" : "flex";
    });

    const history = BB.getStampedHistory();
    if (history.length > 0) {
      const container = document.getElementById("bb-live-stones");
      const lastEight = history.slice(0, 8).reverse();
      const hash = lastEight.map((x) => `${x.color}${x.num}`).join("-");
      if (container && hash !== BB.lastRenderedStonesHash) {
        BB.lastRenderedStonesHash = hash;
        container.innerHTML = lastEight.map((item, idx) => `
          <div class="bb-stone-col">
            <div class="bb-stone ${item.color} ${idx === lastEight.length - 1 ? "latest" : ""}">${item.color === "B" ? "⚡" : item.num}</div>
            <span class="bb-stone-time">${item.hourMin || "--:--"}</span>
          </div>
        `).join("");
      }
    }

    if (BB.state.algo2Mode) BB.renderAlgoritmo2CardUI();
    if (!BB.auth.allowed || !BB.state.running || BB.session.isExecuting || history.length === 0) return;

    const lastSpin = history[0];
    const currentKey = BB.getSpinFingerprint(lastSpin);

    if (currentKey !== BB.session.lastProcessedKey) {
      BB.session.lastProcessedKey = currentKey;
      const realColor = BB.mapServerColor(lastSpin.color, lastSpin.num);
      const realNum = Number(lastSpin.num);

      if (BB.session.activeBet && currentKey !== BB.session.activeBet.placedAfterSpinKey) {
        const bet = BB.session.activeBet;
        const won = (bet.target === "B" && realColor === "B") || (bet.target !== "B" && (realColor === bet.target || (realColor === "B" && bet.coverWhite)));
        const spent = bet.target === "B" ? bet.wStake : (bet.cStake + (bet.coverWhite ? bet.wStake : 0));
        const net = won ? (realColor === "B" ? (bet.wStake * 14) - spent : (bet.cStake * 2) - spent) : -spent;
        BB.session.profit = Math.round((BB.session.profit + net) * 100) / 100;

        if (won) {
          BB.session.wins++;
          BB.session.activeBet = null;
          BB.updateStatsUI();
          BB.updateStatus(`🧬✅ GREEN! CAIU ${realColor} (${lastSpin.num})`);
        } else {
          const maxG = Math.min(5, Math.max(0, parseInt(document.getElementById("bb-algo2-max-gale")?.value, 10) || 1));
          if (bet.gale < maxG) {
            bet.gale++;
            BB.session.betPlacedThisRound = false;
            BB.session.lastBetRoundKey = "";
            BB.updateStatus(`🧬⚠️ GALE ${bet.gale} PREPARADO...`);
          } else {
            BB.session.losses++;
            BB.session.activeBet = null;
            BB.updateStatsUI();
            BB.updateStatus(`🧬❌ LOSS NO G${maxG}`);
          }
        }
      }

      BB.onRealBlitzSpinForAlgoritmo2({ ...lastSpin, color: realColor }, currentKey, history);
      if (BB.session.activeBet && BB.algoritmo2.currentColor) {
        const nt = BB.getStrictColorFromNumber(BB.algoritmo2.currentNum) || BB.algoritmo2.currentColor;
        if (nt !== "B" || BB.isCoverWhiteEnabled()) BB.session.activeBet.target = nt;
      }
    }

    const betBtn = BB.findBetActionButton();
    const txt = (betBtn?.textContent || "").trim().toLowerCase();
    const isOpen = betBtn && (txt.includes("começar") || txt.includes("comecar") || txt.includes("apostar"));
    const isGale = !!(BB.session.activeBet && BB.session.activeBet.gale > 0);

    if (isOpen && !BB.session.betPlacedThisRound && (Date.now() - BB.session.lastBetTimestampMs) > 2200 && (isGale || currentKey !== BB.session.lastBetRoundKey)) {
      if (isGale) {
        BB.session.betPlacedThisRound = true;
        BB.session.lastBetRoundKey = currentKey;
        const r = await BB.placeBets(BB.session.activeBet.target, BB.session.activeBet.gale, `ALGO2 G${BB.session.activeBet.gale}`);
        if (r.ok) {
          BB.session.activeBet.placedAfterSpinKey = currentKey;
          BB.session.activeBet.cStake = r.cStake;
          BB.session.activeBet.wStake = r.wStake;
          BB.session.activeBet.coverWhite = r.coveredWhite;
        } else {
          BB.session.betPlacedThisRound = false;
        }
        return;
      }

      const entry = BB.consumeAlgoritmo2EntryIfReady();
      if (entry) {
        BB.session.betPlacedThisRound = true;
        BB.session.lastBetRoundKey = currentKey;
        const r = await BB.placeBets(entry.target, 0, entry.label);
        if (r.ok) {
          BB.session.activeBet = {
            target: entry.target,
            gale: 0,
            cStake: r.cStake,
            wStake: r.wStake,
            coverWhite: r.coveredWhite,
            placedAfterSpinKey: currentKey
          };
        } else {
          BB.session.betPlacedThisRound = false;
          BB.algoritmo2.betExecutedForCurrentSignal = false;
        }
      }
    }
  }, 350);
})();