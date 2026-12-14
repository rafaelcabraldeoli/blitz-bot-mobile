(function () {
  if (window.__bbMobileRunning) return;
  window.__bbMobileRunning = true;
  window.__bbMobileLoaded = true;

  // =========================================================================
  // 1. ESTILOS CSS COMPLETOS (DESKTOP + MOBILE)
  // =========================================================================
  if (!document.getElementById("bb-embedded-css")) {
    const st = document.createElement("style");
    st.id = "bb-embedded-css";
    st.textContent = `
      @import url('https://fonts.googleapis.com/css2?family=Orbitron:wght@600;800;900&family=Rajdhani:wght@500;600;700;800&display=swap');
      #blitz-bot-panel {
        --bb-bg: radial-gradient(circle at 50% 0%, #0d2b52 0%, #061224 55%, #030914 100%);
        --bb-border: #00b4ff;
        --bb-border-soft: rgba(0, 180, 255, 0.45);
        --bb-accent: #00f0ff;
        --bb-accent-mid: #00c3ff;
        --bb-glow: rgba(0, 180, 255, 0.45);
        --bb-glow-inset: rgba(0, 140, 255, 0.25);
        --bb-header-bg: linear-gradient(180deg, rgba(14, 48, 92, 0.95) 0%, rgba(6, 20, 40, 0.98) 100%);
        --bb-avatar-bg: linear-gradient(135deg, #0b2545, #164a8a);
        --bb-box-bg: rgba(8, 24, 48, 0.85);
        --bb-input-bg: rgba(5, 16, 34, 0.9);
        --bb-badge-bg: linear-gradient(180deg, #0c2d57 0%, #071933 100%);
        --bb-btn-add: linear-gradient(180deg, #0d427d 0%, #072447 100%);
        --bb-btn-add-hover: linear-gradient(180deg, #1358a6 0%, #0a3263 100%);
        --bb-sub-grad: linear-gradient(180deg, #ffffff 20%, #a5d8ff 100%);
        position: fixed; top: 40px; right: 20px; width: 368px; min-width: 320px;
        max-width: calc(100vw - 16px); min-height: 180px; max-height: calc(100vh - 16px);
        background: var(--bb-bg); border: 1.5px solid var(--bb-border); border-radius: 16px;
        color: #ffffff; font-family: 'Rajdhani', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
        font-size: 13px; z-index: 999999; box-shadow: 0 0 25px var(--bb-glow), inset 0 0 18px var(--bb-glow-inset);
        overflow: hidden; user-select: none; display: flex; flex-direction: column; box-sizing: border-box;
      }
      #blitz-bot-panel.bb-theme-black {
        --bb-bg: radial-gradient(circle at 50% 0%, #242428 0%, #111114 55%, #070709 100%);
        --bb-border: #71717a; --bb-border-soft: rgba(161, 161, 170, 0.35);
        --bb-accent: #f4f4f5; --bb-accent-mid: #a1a1aa; --bb-glow: rgba(0, 0, 0, 0.75);
        --bb-glow-inset: rgba(255, 255, 255, 0.08);
        --bb-header-bg: linear-gradient(180deg, rgba(38, 38, 42, 0.96) 0%, rgba(16, 16, 19, 0.98) 100%);
        --bb-avatar-bg: linear-gradient(135deg, #18181b, #3f3f46);
        --bb-box-bg: rgba(24, 24, 28, 0.88); --bb-input-bg: rgba(12, 12, 15, 0.95);
        --bb-badge-bg: linear-gradient(180deg, #27272a 0%, #18181b 100%);
        --bb-btn-add: linear-gradient(180deg, #3f3f46 0%, #27272a 100%);
        --bb-btn-add-hover: linear-gradient(180deg, #52525b 0%, #3f3f46 100%);
        --bb-sub-grad: linear-gradient(180deg, #ffffff 20%, #d4d4d8 100%);
      }
      #blitz-bot-panel.bb-theme-red {
        --bb-bg: radial-gradient(circle at 50% 0%, #4c0d16 0%, #22060b 55%, #120306 100%);
        --bb-border: #ff2a4b; --bb-border-soft: rgba(255, 42, 75, 0.45);
        --bb-accent: #ff5c77; --bb-accent-mid: #ff2a4b; --bb-glow: rgba(255, 42, 75, 0.45);
        --bb-glow-inset: rgba(255, 30, 65, 0.22);
        --bb-header-bg: linear-gradient(180deg, rgba(84, 14, 26, 0.96) 0%, rgba(36, 6, 12, 0.98) 100%);
        --bb-avatar-bg: linear-gradient(135deg, #450a14, #881327);
        --bb-box-bg: rgba(46, 8, 15, 0.85); --bb-input-bg: rgba(28, 4, 9, 0.92);
        --bb-badge-bg: linear-gradient(180deg, #590d1b 0%, #33070f 100%);
        --bb-btn-add: linear-gradient(180deg, #881327 0%, #4c0915 100%);
        --bb-btn-add-hover: linear-gradient(180deg, #a81831 0%, #690c1d 100%);
        --bb-sub-grad: linear-gradient(180deg, #ffffff 20%, #fecdd3 100%);
      }
      #blitz-bot-panel.bb-compact #blitz-bot-body { max-height: 240px !important; }
      #blitz-bot-header {
        position: relative; background: var(--bb-header-bg); padding: 8px 10px;
        display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center;
        gap: 5px; border-bottom: 1.5px solid var(--bb-border); flex-shrink: 0;
      }
      .bb-header-left { display: flex; align-items: center; gap: 7px; min-width: 0; }
      .bb-robot-avatar {
        width: 30px; height: 30px; border-radius: 8px; background: var(--bb-avatar-bg);
        border: 1.5px solid var(--bb-accent); display: flex; align-items: center; justify-content: center; flex-shrink: 0;
      }
      .bb-robot-avatar svg { width: 19px; height: 19px; stroke: var(--bb-accent); }
      .bb-title-wrap { display: flex; flex-direction: column; line-height: 1.05; }
      .bb-main-title {
        font-family: 'Orbitron', sans-serif; font-weight: 900; font-size: 13.5px; font-style: italic;
        background: var(--bb-sub-grad); -webkit-background-clip: text; -webkit-text-fill-color: transparent;
      }
      .bb-sub-title { font-family: 'Orbitron', sans-serif; font-weight: 800; font-size: 10px; font-style: italic; color: var(--bb-accent); }
      .bb-header-controls { display: flex; gap: 4px; align-items: center; flex-shrink: 0; margin-left: auto; flex-wrap: wrap; }
      .bb-theme-dots { display: flex; align-items: center; gap: 3px; padding: 2px 4px; background: rgba(0, 0, 0, 0.35); border-radius: 10px; border: 1px solid rgba(255, 255, 255, 0.15); }
      .bb-theme-dot { width: 10px; height: 10px; border-radius: 50%; border: 1.5px solid rgba(255, 255, 255, 0.45); cursor: pointer; padding: 0; }
      .bb-theme-dot.active { border-color: #ffffff; box-shadow: 0 0 6px #ffffff; }
      .bb-theme-dot[data-theme="blue"] { background: #00b4ff; }
      .bb-theme-dot[data-theme="black"] { background: #27272a; }
      .bb-theme-dot[data-theme="red"] { background: #ff2a4b; }
      .bb-win-btn {
        width: 22px; height: 22px; background: rgba(10, 15, 25, 0.85); border: 1px solid var(--bb-border);
        border-radius: 5px; color: #ffffff; font-weight: 700; font-size: 12px; cursor: pointer;
        display: flex; align-items: center; justify-content: center; padding: 0; flex-shrink: 0;
      }
      .bb-win-btn.active { background: var(--bb-border); color: #040810; }
      #bb-btn-infinity.active { background: linear-gradient(135deg, #f59e0b, #eab308); border-color: #fef08a; color: #090d16; }
      .bb-algo-card {
        background: rgba(6, 20, 42, 0.94); border: 1.5px solid #10b981; border-radius: 10px;
        padding: 7px 8px; margin-bottom: 8px; box-shadow: inset 0 0 12px rgba(16, 185, 129, 0.2);
      }
      .bb-algo-header { display: flex; justify-content: space-between; align-items: center; font-family: 'Orbitron', sans-serif; font-size: 9.5px; font-weight: 800; color: #34d399; margin-bottom: 4px; }
      .bb-algo-main-row { display: flex; align-items: center; gap: 8px; }
      .bb-orb-stage { position: relative; width: 70px; height: 70px; display: flex; align-items: center; justify-content: center; flex-shrink: 0; }
      .bb-timer-svg { position: absolute; inset: 0; width: 70px; height: 70px; transform: rotate(-90deg); pointer-events: none; }
      .bb-timer-track { fill: none; stroke: rgba(148, 163, 184, 0.2); stroke-width: 4; }
      .bb-timer-progress { fill: none; stroke: #10b981; stroke-width: 4; stroke-linecap: round; transition: stroke-dashoffset 0.25s linear; }
      .bb-number-orb {
        width: 55px; height: 55px; border-radius: 50%; display: flex; flex-direction: column; align-items: center; justify-content: center;
        background: radial-gradient(circle at 35% 30%, #162642, #071021); border: 1.5px solid rgba(0, 180, 255, 0.5);
      }
      .bb-number-orb.A { background: radial-gradient(circle at 35% 30%, #fde047 0%, #eab308 60%, #a16207 100%); border-color: #fef08a; color: #090d16; box-shadow: 0 0 14px rgba(250, 204, 21, 0.7); }
      .bb-number-orb.P { background: radial-gradient(circle at 35% 30%, #334155 0%, #111827 65%, #030712 100%); border-color: #94a3b8; color: #ffffff; box-shadow: 0 0 12px rgba(148, 163, 184, 0.45); }
      .bb-number-orb.B { background: radial-gradient(circle at 35% 30%, #ffffff 0%, #e2e8f0 70%, #94a3b8 100%); border-color: #ffffff; color: #090d16; box-shadow: 0 0 16px rgba(255, 255, 255, 0.9); }
      .bb-orb-num { font-family: 'Orbitron', sans-serif; font-weight: 900; font-size: 20px; line-height: 1; }
      .bb-orb-sec-tag { font-size: 8.5px; font-weight: 800; margin-top: 2px; opacity: 0.85; }
      .bb-algo-side-info { flex: 1; min-width: 0; display: flex; flex-direction: column; gap: 3px; }
      .bb-algo-color-badge { font-family: 'Orbitron', sans-serif; font-size: 10px; font-weight: 800; color: #ffffff; }
      .bb-learn-top { display: flex; justify-content: space-between; align-items: center; font-size: 10px; font-weight: 700; color: #cbd5e1; }
      .bb-learn-pct { font-family: 'Orbitron', sans-serif; font-size: 10.5px; color: #4ade80; }
      .bb-learn-track { width: 100%; height: 6px; background: rgba(15, 23, 42, 0.95); border-radius: 999px; overflow: hidden; border: 1px solid rgba(148, 163, 184, 0.25); }
      .bb-learn-fill { height: 100%; width: 100%; border-radius: 999px; background: linear-gradient(90deg, #0284c7, #00f0ff, #22c55e); }
      .bb-algo-mini-stats { display: flex; justify-content: space-between; font-size: 9.5px; font-weight: 700; color: #94a3b8; }
      .bb-algo-rt-bar { display: flex; justify-content: space-between; align-items: center; margin-top: 4px; padding: 2px 6px; background: rgba(5, 16, 34, 0.85); border: 1px solid rgba(0, 180, 255, 0.28); border-radius: 5px; font-size: 9.5px; font-weight: 800; color: #cbd5e1; }
      .bb-algo-subtxt { font-size: 10px; font-weight: 600; color: #e2e8f0; margin-top: 4px; line-height: 1.2; }
      #blitz-bot-body { padding: 10px 12px 12px; flex: 1; min-height: 0; overflow-y: auto; }
      .bb-col { display: flex; flex-direction: column; min-width: 0; margin-bottom: 10px; }
      .bb-live-box { background: var(--bb-box-bg); border: 1px solid var(--bb-border-soft); border-radius: 10px; padding: 7px 8px; margin-bottom: 8px; display: flex; justify-content: space-between; align-items: center; gap: 6px; }
      .bb-live-left { display: flex; align-items: center; gap: 5px; flex-shrink: 0; }
      .bb-play-ring { width: 22px; height: 22px; border-radius: 50%; border: 1.5px solid var(--bb-accent); display: flex; align-items: center; justify-content: center; color: var(--bb-accent); font-size: 9px; }
      .bb-live-label { font-size: 10px; color: #ffffff; font-weight: 700; line-height: 1.1; }
      .bb-live-dot { color: #22c55e; font-size: 9px; font-weight: 700; }
      .bb-live-stones { display: flex; gap: 4px; align-items: flex-start; justify-content: flex-end; flex: 1; }
      .bb-stone-col { display: flex; flex-direction: column; align-items: center; gap: 2px; }
      .bb-stone { width: 20px; height: 20px; border-radius: 5px; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 10px; border: 1px solid rgba(255, 255, 255, 0.25); }
      .bb-stone.A { background: linear-gradient(180deg, #facc15 0%, #ca8a04 100%); color: #0f172a; border-color: #fef08a; }
      .bb-stone.P { background: linear-gradient(180deg, #1e293b 0%, #0f172a 100%); color: #ffffff; border-color: #475569; }
      .bb-stone.B { background: linear-gradient(180deg, #ffffff 0%, #cbd5e1 100%); color: #0f172a; border-color: #ffffff; }
      .bb-stone.latest { border: 2px solid #22c55e; box-shadow: 0 0 8px rgba(34, 197, 94, 0.9); }
      .bb-stone-time { font-size: 7.5px; font-weight: 700; color: #94a3b8; line-height: 1; }
      .bb-row { display: flex; gap: 8px; margin-bottom: 7px; }
      .bb-field { flex: 1; display: flex; flex-direction: column; gap: 2px; min-width: 0; }
      .bb-field label { color: #f1f5f9; font-size: 11px; font-weight: 600; display: flex; align-items: center; gap: 4px; white-space: nowrap; }
      .bb-field input, .bb-field select { background: var(--bb-input-bg); border: 1px solid var(--bb-border-soft); color: #ffffff; padding: 5px 8px; border-radius: 7px; font-family: 'Rajdhani', sans-serif; font-size: 13px; font-weight: 700; width: 100%; box-sizing: border-box; outline: none; }
      .bb-field input:disabled { opacity: 0.45; }
      .bb-checkbox { display: flex; align-items: center; gap: 7px; margin: 3px 0 6px; cursor: pointer; color: #f1f5f9; font-size: 12px; font-weight: 600; }
      .bb-checkbox input[type="checkbox"] { accent-color: var(--bb-border); width: 14px; height: 14px; flex-shrink: 0; }
      .bb-sub-panel { background: var(--bb-box-bg); border: 1px solid var(--bb-border-soft); border-radius: 9px; padding: 6px 8px; margin-top: 4px; }
      .bb-switch-header { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 5px; }
      .bb-switch-title { font-size: 11.5px; font-weight: 700; color: #f1f5f9; }
      .bb-switch-control { display: inline-flex; align-items: center; gap: 6px; cursor: pointer; }
      .bb-switch-badge { font-family: 'Orbitron', sans-serif; font-size: 9px; font-weight: 800; padding: 1px 6px; border-radius: 5px; }
      .bb-switch-badge.on { background: rgba(34, 197, 94, 0.22); border: 1px solid #22c55e; color: #4ade80; }
      .bb-switch-badge.off { background: rgba(100, 116, 139, 0.22); border: 1px solid #64748b; color: #94a3b8; }
      .bb-toggle-pill { position: relative; width: 34px; height: 18px; display: inline-block; flex-shrink: 0; }
      .bb-toggle-pill input { opacity: 0; width: 0; height: 0; position: absolute; }
      .bb-toggle-slider { position: absolute; inset: 0; background: #1e293b; border: 1px solid #475569; border-radius: 999px; transition: 0.2s; }
      .bb-toggle-slider::before { content: ""; position: absolute; width: 12px; height: 12px; left: 2px; top: 2px; background: #94a3b8; border-radius: 50%; transition: 0.2s; }
      .bb-toggle-pill input:checked + .bb-toggle-slider { background: rgba(22, 163, 74, 0.45); border-color: #22c55e; }
      .bb-toggle-pill input:checked + .bb-toggle-slider::before { transform: translateX(16px); background: #4ade80; }
      .bb-ribbon-title { position: relative; text-align: center; margin: 7px 0 6px; display: flex; align-items: center; justify-content: center; }
      .bb-ribbon-title::before { content: ""; position: absolute; left: 0; right: 0; height: 1px; background: linear-gradient(90deg, transparent, var(--bb-border), transparent); z-index: 1; }
      .bb-ribbon-badge { position: relative; z-index: 2; background: var(--bb-badge-bg); border: 1px solid var(--bb-accent-mid); padding: 2px 14px; border-radius: 12px; font-family: 'Orbitron', sans-serif; font-size: 10px; font-weight: 800; color: #ffffff; display: inline-flex; align-items: center; gap: 6px; }
      .bb-trigger-box { background: var(--bb-box-bg); padding: 8px; border-radius: 10px; border: 1px solid var(--bb-border-soft); margin-bottom: 6px; }
      .bb-btn {
        width: 100%; padding: 7px 10px; border: none; font-family: 'Rajdhani', sans-serif;
        font-weight: 800; cursor: pointer; display: flex; align-items: center; justify-content: center; gap: 6px;
        clip-path: polygon(10px 0, calc(100% - 10px) 0, 100% 50%, calc(100% - 10px) 100%, 10px 100%, 0 50%);
      }
      .bb-btn-row { display: flex; gap: 5px; margin-top: 5px; }
      .bb-btn-row .bb-btn { margin-top: 0 !important; flex: 1; }
      .bb-btn-add { background: var(--bb-btn-add); color: #ffffff; font-size: 12.5px; }
      .bb-btn-add.editing { background: linear-gradient(180deg, #0284c7 0%, #0369a1 100%); }
      .bb-btn-cancel-edit { background: linear-gradient(180deg, #475569 0%, #1e293b 100%); color: #ffffff; font-size: 11.5px; }
      .bb-btn-share { background: linear-gradient(180deg, #2563eb 0%, #1d4ed8 100%); color: #ffffff; font-size: 11.5px; }
      .bb-btn-start { background: linear-gradient(180deg, #22c55e 0%, #15803d 100%); color: #ffffff; font-family: 'Orbitron', sans-serif; font-size: 13px; margin-top: 6px; }
      .bb-btn-stop { background: linear-gradient(180deg, #ef4444 0%, #991b1b 100%); color: #ffffff; font-family: 'Orbitron', sans-serif; font-size: 13px; margin-top: 6px; }
      .bb-btn-test { background: linear-gradient(180deg, #0284c7 0%, #0369a1 100%); color: #ffffff; font-size: 11px; }
      .bb-btn-reset { background: linear-gradient(180deg, #d97706 0%, #92400e 100%); color: #ffffff; font-size: 11px; }
      .bb-btn-withdraw { background: linear-gradient(180deg, #10b981 0%, #047857 100%); color: #ffffff; font-size: 12px; }
      .bb-trigger-item { display: flex; justify-content: space-between; align-items: center; gap: 6px; background: var(--bb-box-bg); border: 1px solid var(--bb-border-soft); padding: 6px 8px; border-radius: 8px; margin-bottom: 5px; }
      .bb-trigger-item.editing { border-color: #38bdf8; }
      .bb-trigger-left { display: flex; align-items: center; gap: 7px; flex: 1; min-width: 0; }
      .bb-trigger-left svg { stroke: var(--bb-accent); }
      .bb-trigger-info { display: flex; flex-direction: column; gap: 1px; flex: 1; min-width: 0; word-break: break-word; }
      .bb-trigger-actions { display: flex; align-items: center; gap: 4px; flex-shrink: 0; }
      .bb-trig-toggle { accent-color: var(--bb-border); width: 14px; height: 14px; }
      .bb-act-btn { color: #fff; border-radius: 5px; width: 21px; height: 21px; cursor: pointer; display: flex; align-items: center; justify-content: center; padding: 0; flex-shrink: 0; }
      .bb-edit-btn { background: linear-gradient(180deg, #0284c7, #0369a1); border: 1px solid #7dd3fc; }
      .bb-share-one-btn { background: linear-gradient(180deg, #4f46e5, #3730a3); border: 1px solid #a5b4fc; }
      .bb-del-btn { background: linear-gradient(180deg, #ef4444, #b91c1c); border: 1px solid #fca5a5; }
      .bb-stats { display: flex; justify-content: space-between; margin-top: 6px; padding: 5px 10px; background: var(--bb-input-bg); border: 1px solid var(--bb-border-soft); border-radius: 7px; font-weight: 700; font-size: 12px; }
      .bb-status-bar { margin-top: 5px; padding: 5px 8px; font-size: 10.5px; font-weight: 700; color: #e2e8f0; text-align: center; text-transform: uppercase; background: var(--bb-input-bg); border-radius: 6px; border: 1px solid var(--bb-border-soft); word-break: break-word; }
      .bb-modal-backdrop { position: fixed; inset: 0; background: rgba(2, 6, 15, 0.88); backdrop-filter: blur(5px); z-index: 1000000; display: none; align-items: center; justify-content: center; padding: 12px; font-family: 'Rajdhani', sans-serif; box-sizing: border-box; }
      .bb-hm-box { width: min(1240px, 97vw); max-height: 92vh; background: #0c0e14; border: 1.5px solid #2a3142; border-radius: 14px; display: flex; flex-direction: column; overflow: hidden; color: #ffffff; }
      .bb-hm-header { padding: 10px 14px; background: #131722; border-bottom: 1px solid #232938; display: flex; justify-content: space-between; align-items: center; gap: 10px; flex-wrap: wrap; }
      .bb-hm-title { font-family: 'Orbitron', sans-serif; font-weight: 800; font-size: 13px; color: #f8fafc; }
      .bb-hm-counters { display: flex; align-items: center; gap: 8px; font-size: 12px; font-weight: 700; flex-wrap: wrap; }
      .bb-hm-pill { padding: 3px 9px; border-radius: 6px; background: #1a2030; border: 1px solid #2d364d; }
      .bb-hm-close { background: #ef4444 !important; color: #fff !important; border: none !important; border-radius: 6px !important; padding: 6px 14px !important; font-weight: 800 !important; font-size: 12px !important; cursor: pointer; }
      .bb-sc-btn-primary { background: linear-gradient(180deg, #10b981, #059669) !important; color: #fff !important; border: none !important; border-radius: 7px !important; padding: 6px 14px !important; font-weight: 800 !important; font-size: 12px !important; cursor: pointer; }
      .bb-sc-btn-all { background: linear-gradient(180deg, #0284c7, #0369a1) !important; color: #fff !important; border: none !important; border-radius: 7px !important; padding: 6px 14px !important; font-weight: 800 !important; font-size: 12px !important; cursor: pointer; }
      .bb-hm-grid-wrap { padding: 0 12px 12px; overflow-y: auto; overflow-x: auto; display: flex; flex-direction: column; gap: 8px; }
      .bb-hm-sticky-head { position: sticky; top: 0; z-index: 15; background: #0c0e14; padding: 10px 0 6px; display: grid; grid-template-columns: repeat(10, minmax(98px, 1fr)); gap: 6px; border-bottom: 1px solid #1e2330; }
      .bb-hm-min-col-hdr { background: #141720; border: 1px solid #222736; border-radius: 6px; padding: 5px 4px; text-align: center; font-family: 'Orbitron', sans-serif; font-weight: 800; font-size: 11px; color: #f8fafc; }
      .bb-hm-row { display: grid; grid-template-columns: repeat(20, minmax(46px, 1fr)); gap: 6px; }
      .bb-hm-cell { display: flex; flex-direction: column; align-items: center; gap: 3px; }
      .bb-hm-tile { width: 44px; height: 44px; border-radius: 7px; display: flex; align-items: center; justify-content: center; font-weight: 800; font-size: 15px; }
      .bb-hm-tile.A { background: #f5c342; color: #111827; }
      .bb-hm-tile.P { background: #14161d; color: #ffffff; border: 1px solid #2c3140; }
      .bb-hm-tile.B { background: #ffffff; color: #111827; }
      .bb-hm-tile.future, .bb-hm-tile.empty { background: #14161d; border: 1px solid #262b38; }
      .bb-hm-tile.future::after { content: ""; width: 24px; height: 24px; border-radius: 50%; border: 1.5px solid #3f4759; }
      .bb-hm-tile.empty::after { content: "–"; color: #475569; font-size: 14px; }
      .bb-hm-meta { display: flex; flex-direction: column; align-items: center; line-height: 1.05; }
      .bb-hm-time { font-size: 11px; font-weight: 800; color: #94a3b8; }
      .bb-hm-time.next-green { color: #22c55e; }
      .bb-hm-date { font-size: 9.5px; font-weight: 600; color: #64748b; }
      @media (max-width: 768px) {
        #blitz-bot-panel { top: auto !important; bottom: 6px !important; left: 6px !important; right: 6px !important; width: calc(100vw - 12px) !important; max-width: calc(100vw - 12px) !important; height: auto !important; border-radius: 12px; }
        #blitz-bot-panel #blitz-bot-body { display: block !important; max-height: 62vh !important; overflow-y: auto !important; padding: 8px 10px 10px !important; }
        #blitz-bot-panel.bb-compact #blitz-bot-body { max-height: 30vh !important; }
      }
    `;
    document.head.appendChild(st);
  }
// =========================================================================
  // 2. COMPATIBILIDADE DE STORAGE E AUTENTICAÇÃO VIP FLUSHTIME
  // =========================================================================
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

  if (isFlushTimePanel) {
    let latestVerifiedVip = { allowed: false, user: "", uid: "" };
    let redirectDone = false;

    const getReturnCasinoUrl = () => {
      try {
        const urlParams = new URLSearchParams(window.location.search);
        const refParam = urlParams.get("return_casino");
        if (refParam && /^https?:\/\/(www\.)?(blitz|blaze)/i.test(refParam)) return refParam.split("#")[0];
        const savedReturn = sessionStorage.getItem("ft_return_casino_url") || localStorage.getItem("ft_return_casino_url");
        if (savedReturn && /^https?:\/\/(www\.)?(blitz|blaze)/i.test(savedReturn)) return savedReturn.split("#")[0];
        if (document.referrer && /^https?:\/\/(www\.)?(blitz|blaze)/i.test(document.referrer)) return document.referrer.split("#")[0];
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
        toast.style.cssText = "position:fixed;top:12px;left:50%;transform:translateX(-50%);z-index:2147483647;padding:12px 16px;border-radius:12px;font-family:sans-serif;font-weight:800;font-size:13px;text-align:center;width:min(440px,92vw);box-shadow:0 10px 30px rgba(0,0,0,0.85);display:flex;flex-direction:column;align-items:center;gap:10px;";
        document.body.appendChild(toast);
      }
      toast.style.background = isSuccess ? "#064e3b" : "#1e1b4b";
      toast.style.border = isSuccess ? "2px solid #10b981" : "1.5px solid #38bdf8";
      toast.style.color = "#ffffff";
      if (isSuccess && actionUrl) {
        toast.innerHTML = `<div>${text}</div><a href="${actionUrl}" style="display:inline-block;width:100%;box-sizing:border-box;background:linear-gradient(180deg,#22c55e,#15803d);color:#fff;text-decoration:none;padding:11px 14px;border-radius:8px;font-weight:900;font-size:13px;border:1px solid #86efac;">🚀 CLIQUE AQUI PARA VOLTAR À BLITZ</a>`;
      } else {
        toast.textContent = text;
      }
    };

    const handleVipAuthenticated = () => {
      if (!latestVerifiedVip.allowed) return;
      const token = generateFlushTimeVipToken(latestVerifiedVip.user, latestVerifiedVip.uid);
      const explicitReturn = getReturnCasinoUrl();
      const fullReturnUrl = `${explicitReturn || DEFAULT_CASINO_URL}#ftvip=${encodeURIComponent(token)}`;
      showAuthBanner(`✅ CONTA VIP LIBERADA (${latestVerifiedVip.user})!`, true, fullReturnUrl);
      if (explicitReturn && !redirectDone) {
        redirectDone = true;
        try { sessionStorage.removeItem("ft_return_casino_url"); localStorage.removeItem("ft_return_casino_url"); } catch (e) {}
        setTimeout(() => { window.location.href = fullReturnUrl; }, 1000);
      }
    };

    const syncAuthFromUserObj = (rawUser) => {
      if (!rawUser || typeof rawUser !== "object") return false;
      const isBlocked = rawUser.blocked === true || rawUser.isBlocked === true || rawUser.status === "blocked" || rawUser.active === false;
      const hasExplicitNonVip = rawUser.isVip === false || rawUser.vip === false || (typeof rawUser.plan === "string" && rawUser.plan.toLowerCase() === "free") || (typeof rawUser.role === "string" && rawUser.role.toLowerCase() === "free");
      const uid = String(rawUser.uid || rawUser.id || rawUser.localId || "");
      const hasIdentity = !!(uid || rawUser.email || rawUser.username || rawUser.name || rawUser.displayName || rawUser.token || rawUser.stsTokenManager);
      if (!hasIdentity) return false;
      let autoActivatedFlag = true;
      if (uid && localStorage.getItem(`flushtime_bot_auto_activated_${uid}`) === "false") autoActivatedFlag = false;
      const isAllowed = !isBlocked && !hasExplicitNonVip && autoActivatedFlag;
      const userName = rawUser.name || rawUser.displayName || rawUser.username || rawUser.email || "Cliente VIP";
      latestVerifiedVip = { allowed: isAllowed, user: isAllowed ? String(userName).toUpperCase() : "", uid };
      chrome.storage.local.set({ ft_auth_allowed: isAllowed, ft_auth_user: latestVerifiedVip.user, ft_auth_url: window.location.origin, ft_auth_last_sync: Date.now() });
      if (isAllowed) handleVipAuthenticated();
      else showAuthBanner("⚠️ CONTA SEM ACESSO VIP ATIVO NO PAINEL FLUSHTIME.", false);
      return true;
    };

    const scanFlushTimeLocalStorage = () => {
      try {
        let activatedUid = "";
        for (let i = 0; i < localStorage.length; i++) {
          const k = localStorage.key(i);
          if (!k) continue;
          if (k.startsWith("flushtime_bot_auto_activated_") && localStorage.getItem(k) === "true") activatedUid = k.replace("flushtime_bot_auto_activated_", "");
          const kl = k.toLowerCase();
          if (kl.includes("user") || kl.includes("auth") || kl.includes("flush") || kl.includes("session") || kl.includes("firebase") || kl.includes("sb-")) {
            const raw = localStorage.getItem(k);
            if (!raw || raw[0] !== "{") continue;
            const parsed = JSON.parse(raw);
            if (syncAuthFromUserObj(parsed?.currentUser || parsed?.user || parsed?.data?.user || parsed)) return true;
          }
        }
        if (activatedUid) {
          latestVerifiedVip = { allowed: true, user: "CLIENTE VIP", uid: activatedUid };
          chrome.storage.local.set({ ft_auth_allowed: true, ft_auth_user: "CLIENTE VIP", ft_auth_url: window.location.origin, ft_auth_last_sync: Date.now() });
          handleVipAuthenticated();
          return true;
        }
      } catch (e) {}
      if (!latestVerifiedVip.allowed) showAuthBanner("🔐 1. FAÇA LOGIN NA SUA CONTA VIP ABAIXO.\n2. DEPOIS CLIQUE NO BOTÃO VERDE PARA VOLTAR À BLITZ.", false);
      return false;
    };

    scanFlushTimeLocalStorage();
    setInterval(scanFlushTimeLocalStorage, 1200);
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
  // 3. ESTADO GLOBAL E LEITURA DA ROLETA (600 RODADAS + DOM)
  // =========================================================================
  const BB = (window.BlitzBot = {
    active: true,
    isMobileScript: true,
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
      algo2Mode: true,
      algo2MaxGale: 1,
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
      isWithdrawing: false,
      scheduledStartTargetMs: 0,
      scheduledStopTargetMs: 0,
      scheduledRestartAtMs: 0,
      scheduledReason: "",
      roundOpenedAtMs: 0,
      wasBettingOpen: false,
      slotEntriesCount: {},
      lastEvaluatedSpinMeta: null
    }
  });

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
    return { ts, hh, mm, ss, secondNum: d.getSeconds(), hourMin: `${hh}:${mm}`, dateStr: `${dd}/${mo}`, timeStr: `${hh}:${mm}:${ss}` };
  };

  BB.getSpinFingerprint = (spin) => {
    if (!spin) return "";
    if (spin.id && !String(spin.id).startsWith("live_")) return `ID_${spin.id}`;
    if (spin.ts && spin.ts > 0) return `B${Math.round(spin.ts / 25000)}_${spin.color}${spin.num}`;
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

  BB.shiftMinuteStr = (hh, mm, deltaMin) => {
    const base = new Date(2026, 0, 1, Number(hh), Number(mm) + deltaMin, 0);
    const nHH = String(base.getHours()).padStart(2, "0");
    const nMM = String(base.getMinutes()).padStart(2, "0");
    return { hh: nHH, mm: nMM, hourMin: `${nHH}:${nMM}` };
  };

  BB.getStampedHistory = () => {
    if (BB.officialBlitzList.length > 0) return BB.officialBlitzList;
    const boxes = document.querySelectorAll(".roulette-previous .entries.main .entry .sm-box, .roulette-previous .entry .sm-box");
    if (!boxes || boxes.length === 0) return [];
    const domList = [];
    for (let i = 0; i < Math.min(boxes.length, 20); i++) {
      const box = boxes[i];
      const numEl = box.querySelector(".number");
      const rawNum = numEl ? numEl.textContent.trim() : "";
      let color = "";
      if (rawNum !== "" && !isNaN(Number(rawNum))) color = BB.mapServerColor(null, Number(rawNum));
      else if (box.classList.contains("red") || box.classList.contains("yellow")) color = "A";
      else if (box.classList.contains("black")) color = "P";
      else if (box.classList.contains("white") || box.querySelector("svg")) color = "B";
      let num = rawNum || (color === "B" ? "0" : "");
      if (color === "B" && !num) num = "0";
      if (color) domList.push({ id: "", color, num, ts: 0, hh: "", mm: "", secondNum: -1, hourMin: "--:--", dateStr: "--/--", timeStr: "" });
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
    try { localStorage.setItem("blitzBotStateBackup", JSON.stringify(toPersist)); } catch (e) {}
    chrome.storage.local.set({ blitzBotState: toPersist });
  };

  BB.saveSessionStats = () => {
    const curProfit = Math.round((Number(BB.session.profit) || 0) * 100) / 100;
    const curPeak = Math.max(0, Math.round((Number(BB.session.peakProfit) || 0) * 100) / 100, curProfit);
    BB.session.peakProfit = curPeak;
    const payload = { profit: curProfit, peakProfit: curPeak, wins: Number(BB.session.wins) || 0, losses: Number(BB.session.losses) || 0 };
    try { localStorage.setItem("blitzBotSessionStatsBackup", JSON.stringify(payload)); } catch (e) {}
    chrome.storage.local.set({ blitzBotSessionStats: payload });
  };

  BB.loadSessionStats = (savedStats) => {
    let src = savedStats || null;
    if (!src) { try { const raw = localStorage.getItem("blitzBotSessionStatsBackup"); if (raw) src = JSON.parse(raw); } catch (e) {} }
    if (src && typeof src === "object") {
      BB.session.profit = Math.round((Number(src.profit) || 0) * 100) / 100;
      BB.session.peakProfit = Math.max(0, Math.round((Number(src.peakProfit) || 0) * 100) / 100, BB.session.profit);
      BB.session.wins = Number(src.wins) || 0;
      BB.session.losses = Number(src.losses) || 0;
    }
  };

  BB.saveBetHistoryLogs = () => {
    try { localStorage.setItem("blitzBotBetLogsBackup", JSON.stringify(BB.betHistoryLogs.slice(0, 300))); } catch (e) {}
    chrome.storage.local.set({ blitzBotBetLogs: BB.betHistoryLogs.slice(0, 300) });
  };

  BB.recordBetLog = (entry) => {
    BB.betHistoryLogs.unshift({ id: Date.now() + Math.floor(Math.random() * 10000), ts: Date.now(), ...entry });
    if (BB.betHistoryLogs.length > 300) BB.betHistoryLogs.length = 300;
    BB.saveBetHistoryLogs();
    if (BB.betLogsModalOpen && typeof BB.renderBetLogsModal === "function") BB.renderBetLogsModal();
  };

  BB.mergeOfficialRecords = (rawList) => {
    if (!Array.isArray(rawList) || rawList.length === 0) return;
    const mapById = new Map();
    BB.officialBlitzList.forEach((item) => {
      if (String(item.id).startsWith("live_")) return;
      const key = item.id ? String(item.id) : `${Math.floor(item.ts / 1000)}_${item.num}`;
      mapById.set(key, item);
    });
    let addedOrUpdated = false;
    rawList.forEach((r) => {
      if (!r || String(r.id || "").startsWith("live_")) return;
      const color = BB.mapServerColor(r.color, r.roll);
      const num = String(r.roll);
      if (!color || !r.ts) return;
      const key = r.id ? String(r.id) : `${Math.floor(r.ts / 1000)}_${num}`;
      if (!mapById.has(key)) {
        for (const val of mapById.values()) {
          if (val.num === num && Math.abs(val.ts - r.ts) < 12000) return;
        }
        mapById.set(key, { id: key, num, color, ...BB.formatTs(r.ts) });
        addedOrUpdated = true;
      }
    });
    if (addedOrUpdated) {
      const merged = Array.from(mapById.values()).sort((a, b) => b.ts - a.ts);
      if (merged.length > 600) merged.length = 600;
      BB.officialBlitzList = merged;
      if (typeof BB.renderAlgoritmo2CardUI === "function") BB.renderAlgoritmo2CardUI();
      if (BB.historyModalOpen && typeof BB.render600HistoryGrid === "function") BB.render600HistoryGrid();
    }
  };

  BB.directPollLatestRecords = async (limit600 = false) => {
    const urls = limit600
      ? ["/api/singleplayer-originals/originals/roulette_games/recent/history/1?limit=600", "/api/roulette_games/recent/history?limit=600"]
      : ["/api/singleplayer-originals/originals/roulette_games/recent/history/1", "/api/roulette_games/recent/history?page=1"];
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
          if (mapped.length > 0) { BB.mergeOfficialRecords(mapped); break; }
        }
      } catch (e) {}
    }
  };

  // =========================================================================
  // 4. ALGO 2 (SEM TRAVA DE 96% + GERAÇÃO IMEDIATA)
  // =========================================================================
  const ALGO2_CIRC = 2 * Math.PI * 30;
  const REF_PCT_V2 = { 0: 6.3, 1: 7.3, 2: 6.17, 3: 6.7, 4: 6.3, 5: 5.93, 6: 7.3, 7: 7.0, 8: 6.63, 9: 6.97, 10: 7.23, 11: 6.2, 12: 6.7, 13: 6.4, 14: 6.7 };

  BB.algoritmo2 = {
    currentNum: null, currentColor: "", cycleStartMs: 0, awaitingRealResult: false,
    generatedAfterSpinKey: "", lastEvaluatedSpinKey: "", lastEvaluatedSignature: "",
    betExecutedForCurrentSignal: false, lastFeatures: null, recentMissedNumbers: [], lastPredictedNum: null,
    genStats: { A: 0, P: 0, B: 0, even: 0, odd: 0, total: 0 },
    exactHits: 0, colorHits: 0, misses: 0, totalEvaluated: 0, efficacy: 100,
    hypothesisWeights: { PARALLEL_BALANCE: 1.25, PARITY_EQUILIBRIUM: 1.4, FREQUENCY_DISPERSION: 1.45, TEMPORAL_HARMONIC: 1.2 },
    learnedDeltas: {}, learnedNumberBoost: {},
    reasoningLog: "ALGO 2 ativo • Modo direto"
  };

  BB.getAlgo2MaxGale = () => Math.min(5, Math.max(0, parseInt(BB.state.algo2MaxGale, 10) || 1));

  const computeStatsV2 = (hist) => {
    const sample = Array.isArray(hist) ? hist.slice(0, 600) : [];
    const total = sample.length;
    const counts = {}, roleDesde = {}, numberPct = {};
    for (let i = 0; i <= 14; i++) { counts[i] = 0; roleDesde[i] = total; numberPct[i] = REF_PCT_V2[i] || 6.66; }
    let cA = 0, cP = 0, cB = 0, cEven = 0, cOdd = 0, cHigh = 0, cLow = 0;
    const seen = new Set();
    for (let i = 0; i < total; i++) {
      const n = Number(sample[i]?.num);
      if (isNaN(n) || n < 0 || n > 14) continue;
      counts[n]++;
      if (!seen.has(n)) { seen.add(n); roleDesde[n] = i; }
      if (n === 0) cB++;
      else if (n <= 7) { cA++; cLow++; }
      else { cP++; cHigh++; }
      if (n !== 0) { if (n % 2 === 0) cEven++; else cOdd++; }
    }
    if (total > 0) for (let i = 0; i <= 14; i++) numberPct[i] = Math.round((counts[i] / total) * 10000) / 100;
    return {
      sampleSize: total,
      colorPct: total > 0 ? { B: Math.round((cB / total) * 10000) / 100, P: Math.round((cP / total) * 10000) / 100, A: Math.round((cA / total) * 10000) / 100 } : { B: 6.3, P: 46.73, A: 46.97 },
      parityPct: total > 0 ? { even: Math.round((cEven / total) * 10000) / 100, odd: Math.round((cOdd / total) * 10000) / 100 } : { even: 47.0, odd: 46.7 },
      highLowPct: total > 0 ? { high: Math.round((cHigh / (7 * total)) * 10000) / 100, low: Math.round((cLow / (7 * total)) * 10000) / 100 } : { high: 7.2, low: 5.73 },
      roleDesde, numberPct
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

    let bestNum = 0, chosenDelta = 0;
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
        score += (6.67 - (rt.numberPct[cand] ?? 6.67)) * 1.55 * hw.FREQUENCY_DISPERSION;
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
    A2.currentNum = bestNum; A2.currentColor = strictColor; A2.lastPredictedNum = bestNum;
    A2.cycleStartMs = nowMs; A2.awaitingRealResult = true; A2.generatedAfterSpinKey = latestKey;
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
    if (msg) { A2.reasoningLog = `${msg} | Próx: #${next.num} (${next.color})`; BB.renderAlgoritmo2CardUI(); }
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
    if (orbEl) { orbEl.classList.remove("A", "P", "B"); if (displayColor) orbEl.classList.add(displayColor); }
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
    if (statsEl) statsEl.innerHTML = `<span>Exatos: <b style="color:#4ade80;">${A2.exactHits}</b> | Cor: <b style="color:#38bdf8;">${A2.colorHits}</b></span><span>Máx/Mín: ${rt.highLowPct.high}/${rt.highLowPct.low}%</span>`;
    const rtBarEl = document.getElementById("bb-algo2-rt-bar");
    if (rtBarEl) rtBarEl.innerHTML = `<span>🟡 ${rt.colorPct.A}%</span><span>⚫ ${rt.colorPct.P}%</span><span>⚪ ${rt.colorPct.B}%</span><span>P/I:${rt.parityPct.even}/${rt.parityPct.odd}%</span>`;
    const subEl = document.getElementById("bb-algo2-subtxt");
    if (subEl) subEl.textContent = A2.reasoningLog;
  };
// =========================================================================
  // 5. MOTOR DE GATILHOS, COMPARTILHAMENTO, APOSTAS E SAQUE PIX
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
    for (const cm of candidateMinutes) if (minList.includes(cm)) return true;
    return false;
  };

  BB.matchPatternSlotsTrigger = (historyNewestFirst, patternStr) => {
    if (!historyNewestFirst || historyNewestFirst.length === 0) return false;
    const plusIdx = patternStr.lastIndexOf("+");
    if (plusIdx <= 0) return false;
    const anchorPart = patternStr.slice(0, plusIdx).trim();
    const waitSlots = parseInt(patternStr.slice(plusIdx + 1).trim(), 10);
    if (!anchorPart || isNaN(waitSlots) || waitSlots < 0 || waitSlots > 250) return false;
    const anchorTokens = anchorPart.toUpperCase().split(",").map(s => s.trim()).filter(Boolean);
    if (anchorTokens.length === 0) return false;
    const oldestNeededIdx = waitSlots + anchorTokens.length - 1;
    if (historyNewestFirst.length <= oldestNeededIdx) return false;
    const len = anchorTokens.length;
    for (let i = 0; i < len; i++) {
      const expected = anchorTokens[i];
      const spin = historyNewestFirst[waitSlots + (len - 1 - i)];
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
    const anchorTokens = parts[1].split(",").map(s => s.trim()).filter(Boolean);
    if (minList.length === 0 || anchorTokens.length === 0) return false;
    const hasSlots = parts.length === 3;
    const waitSlots = hasSlots ? parseInt(parts[2], 10) : 0;
    if (hasSlots && (isNaN(waitSlots) || waitSlots < 0 || waitSlots > 250)) return false;
    const oldestNeededIdx = waitSlots + anchorTokens.length - 1;
    if (historyNewestFirst.length <= oldestNeededIdx) return false;
    const len = anchorTokens.length;
    for (let i = 0; i < len; i++) {
      const expected = anchorTokens[i];
      const spin = historyNewestFirst[waitSlots + (len - 1 - i)];
      if (!spin) return false;
      if (expected === "A" || expected === "P" || expected === "B") {
        if (spin.color !== expected) return false;
      } else {
        const n = Number(expected);
        if (isNaN(n) || Number(spin.num) !== n) return false;
      }
    }
    const anchorSpin = historyNewestFirst[waitSlots];
    if (hasSlots) return !!(anchorSpin && anchorSpin.mm && minList.includes(String(anchorSpin.mm).padStart(2, "0")));
    const candidateMinutes = new Set();
    if (nextSlot && nextSlot.mm) candidateMinutes.add(String(nextSlot.mm).padStart(2, "0"));
    if (anchorSpin && anchorSpin.mm) candidateMinutes.add(String(anchorSpin.mm).padStart(2, "0"));
    for (const cm of candidateMinutes) if (minList.includes(cm)) return true;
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
    const valid = (triggersList || []).map(t => ({ t: t.type, p: t.pattern, g: t.target, m: Number(t.maxGale) || 0 }));
    return `BBT1:${btoa(unescape(encodeURIComponent(JSON.stringify(valid))))}`;
  };

  BB.decodeTriggersShareCode = (rawCode) => {
    const cleaned = String(rawCode || "").trim();
    if (!cleaned) return [];
    const payload = cleaned.startsWith("BBT1:") ? cleaned.slice(5).trim() : cleaned;
    try {
      const parsed = JSON.parse(decodeURIComponent(escape(atob(payload))));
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
    } catch (e) { return []; }
  };

  BB.computeNextStartTimestampMs = (timeStr) => {
    const m = String(timeStr || "").trim().match(/^(\d{1,2}):(\d{2})$/);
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
      return ((Math.max(0, parseInt(parts[0], 10) || 0) * 60) + Math.max(0, parseInt(parts[1], 10) || 0)) * 60000;
    }
    const num = parseFloat(raw.replace(",", "."));
    return (!isNaN(num) && num > 0) ? Math.round(num * 3600000) : 0;
  };

  BB.formatCountdownMs = (ms) => {
    const totalSec = Math.max(0, Math.ceil(ms / 1000));
    const hh = String(Math.floor(totalSec / 3600)).padStart(2, "0");
    const mm = String(Math.floor((totalSec % 3600) / 60)).padStart(2, "0");
    const ss = String(totalSec % 60).padStart(2, "0");
    return `${hh}:${mm}:${ss}`;
  };

  BB.humanClick = (el) => new Promise((resolve) => {
    if (!el) return resolve(false);
    el.style.pointerEvents = "auto";
    let rect = el.getBoundingClientRect();
    let clickTarget = el;
    if ((rect.width <= 0 || rect.height <= 0) && el.parentElement) {
      let parent = el.parentElement;
      for (let i = 0; i < 3 && parent; i++) {
        const pr = parent.getBoundingClientRect();
        if (pr.width > 0 && pr.height > 0) { rect = pr; clickTarget = parent; break; }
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

  BB.executeAutoWithdrawPix = async (amountToWithdraw) => {
    if (BB.session.isWithdrawing) return false;
    const amount = Math.floor(Number(amountToWithdraw) * 100) / 100;
    if (isNaN(amount) || amount <= 0) { BB.updateStatus("⚠️ INFORME UM VALOR DE SAQUE VÁLIDO"); return false; }
    BB.session.isWithdrawing = true;
    try {
      BB.updateStatus(`💸 ABRINDO SAQUE PIX (R$ ${amount.toFixed(2)})...`);
      const url = new URL(window.location.href);
      if (url.searchParams.get("modal") !== "cashier" || url.searchParams.get("type") !== "fiat_withdrawal") {
        url.searchParams.set("modal", "cashier");
        url.searchParams.set("type", "fiat_withdrawal");
        window.history.pushState({}, "", url.toString());
        window.dispatchEvent(new PopStateEvent("popstate"));
        await BB.sleep(1100);
      }
      for (let attempt = 0; attempt < 10; attempt++) {
        const directAmount = document.querySelector('[data-testid="tx-amount"] input[name="amount"], input[data-testid="amount"], input[name="amount"]');
        if (directAmount && directAmount.getBoundingClientRect().width > 0) break;
        const pixEl = Array.from(document.querySelectorAll("div, button, a, li, span")).find(el => !el.closest("#blitz-bot-panel") && (el.textContent || "").trim() === "Pix" && el.getBoundingClientRect().width >= 40);
        if (pixEl) { await BB.humanClick(pixEl); await BB.sleep(900); } else await BB.sleep(400);
      }
      const quantiaInput = document.querySelector('[data-testid="tx-amount"] input[name="amount"], input[data-testid="amount"], input[name="amount"]');
      if (!quantiaInput) { BB.updateStatus("⚠️ CAMPO QUANTIA DO SAQUE NÃO ENCONTRADO"); return false; }
      await BB.humanClick(quantiaInput);
      const valStr = Number.isInteger(amount) ? String(amount) : amount.toFixed(2);
      const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
      if (nativeSetter) nativeSetter.call(quantiaInput, valStr); else quantiaInput.value = valStr;
      quantiaInput.dispatchEvent(new Event("input", { bubbles: true }));
      quantiaInput.dispatchEvent(new Event("change", { bubbles: true }));
      await BB.sleep(500);
      const sacarBtn = Array.from(document.querySelectorAll("button")).find(b => !b.closest("#blitz-bot-panel") && b.getBoundingClientRect().width > 0 && (b.textContent || "").trim().toUpperCase().includes("SACAR"));
      if (!sacarBtn) { BB.updateStatus("⚠️ BOTÃO SACAR NÃO ENCONTRADO"); return false; }
      if (sacarBtn.disabled) { BB.updateStatus(`⚠️ MÍNIMO DE SAQUE R$ 30,00`); return false; }
      await BB.humanClick(sacarBtn);
      BB.playBeep(2400, 0.3);
      BB.updateStatus(`💸✅ SAQUE PIX SOLICITADO: R$ ${amount.toFixed(2)}!`);
      return true;
    } finally { BB.session.isWithdrawing = false; }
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
    if (btns.length >= 3) return colorCode === "A" ? btns[0] : colorCode === "B" ? btns[1] : btns[2];
    return null;
  };

  BB.findBetActionButton = () => document.querySelector("#roulette-controller .place-bet button, .roulette-bet-cta .place-bet button, .place-bet button");

  BB.fillInputValue = async (input, val) => {
    if (!input) return;
    const valStr = Number(val).toFixed(2);
    const nativeSetter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")?.set;
    input.focus();
    const prevVal = input.value;
    if (nativeSetter) nativeSetter.call(input, ""); else input.value = "";
    if (input._valueTracker) input._valueTracker.setValue(prevVal);
    input.dispatchEvent(new Event("input", { bubbles: true }));
    await BB.sleep(30);
    const lastValue = input.value;
    if (nativeSetter) nativeSetter.call(input, valStr); else input.value = valStr;
    if (input._valueTracker) input._valueTracker.setValue(lastValue);
    input.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText", data: valStr }));
    input.dispatchEvent(new Event("change", { bubbles: true }));
    input.dispatchEvent(new Event("blur", { bubbles: true }));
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
    return { open: true, hasEnoughTime: elapsedOpenMs < 13500, waitedOpenDelay, elapsedOpenMs };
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
    if (txt.includes("esperando") || txt.includes("girando") || txt.includes("aguarde")) return { ok: false, reason: "RODADA FECHOU" };
    await BB.humanClick(input);
    await BB.fillInputValue(input, amount);
    await BB.sleep(150);
    await BB.humanClick(BB.findColorButton(colorCode) || colorBtn);
    await BB.sleep(170);
    const freshBetBtn = BB.findBetActionButton() || betBtn;
    const finalTxt = (freshBetBtn.textContent || "").trim().toLowerCase();
    if (finalTxt.includes("esperando") || finalTxt.includes("girando") || finalTxt.includes("aguarde")) return { ok: false, reason: "RODADA FECHOU" };
    try { freshBetBtn.removeAttribute("disabled"); freshBetBtn.disabled = false; } catch (e) {}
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
      const coverWhiteActive = BB.isCoverWhiteEnabled();

      if (target === "B") {
        if (!coverWhiteActive) { BB.updateStatus("⚠️ COBERTURA BRANCO DESATIVADA"); return { ok: false, cStake: 0, wStake: 0, coveredWhite: false }; }
        BB.updateStatus(`⚪ BRANCO: R$ ${whiteStake.toFixed(2)} (G${galeLevel}${infTag})${patTag}`);
        const resB = await BB.executeSingleBetCurrentRound("B", whiteStake);
        if (resB.ok) BB.session.lastBetTimestampMs = Date.now();
        BB.updateStatus(resB.ok ? `✅ BRANCO APOSTADO: R$ ${whiteStake.toFixed(2)}${patTag}` : `⚠️ ${resB.reason}`);
        return { ok: resB.ok, cStake: 0, wStake: resB.ok ? whiteStake : 0, coveredWhite: false };
      } else {
        const nomeCor = target === "A" ? "AMARELO" : "PRETO";
        BB.updateStatus(`🎯 ${nomeCor}: R$ ${colorStake.toFixed(2)} (G${galeLevel}${infTag})${patTag}`);
        const resMain = await BB.executeSingleBetCurrentRound(target, colorStake);
        if (!resMain.ok) { BB.updateStatus(`⚠️ ${resMain.reason}`); return { ok: false, cStake: 0, wStake: 0, coveredWhite: false }; }
        BB.session.lastBetTimestampMs = Date.now();
        let coveredWhite = false, actualWhiteStake = 0;
        if (coverWhiteActive && whiteStake > 0) {
          BB.updateStatus(`⏳ COBRINDO BRANCO (R$ ${whiteStake.toFixed(2)})...`);
          await BB.sleep(1800);
          let resWhite = await BB.executeSingleBetCurrentRound("B", whiteStake);
          if (!resWhite.ok && BB.isBettingOpen()) { await BB.sleep(350); resWhite = await BB.executeSingleBetCurrentRound("B", whiteStake); }
          if (resWhite.ok) { BB.session.lastBetTimestampMs = Date.now(); coveredWhite = true; actualWhiteStake = whiteStake; BB.updateStatus(`✅ ${nomeCor} + BRANCO${patTag}`); }
          else BB.updateStatus(`✅ ${nomeCor} CONFIRMADO${patTag}`);
        } else {
          BB.updateStatus(`✅ ${nomeCor} CONFIRMADO${patTag}`);
        }
        return { ok: true, cStake: colorStake, wStake: actualWhiteStake, coveredWhite };
      }
    } finally { BB.session.isExecuting = false; }
  };

  // =========================================================================
  // 6. MODAIS (HISTÓRICO DE APOSTAS, CATALOGADOR 600 RODADAS E COMPARTILHAR)
  // =========================================================================
  BB.buildBetLogsModal = () => {
    if (document.getElementById("bb-betlogs-modal")) return;
    const modal = document.createElement("div");
    modal.id = "bb-betlogs-modal";
    modal.className = "bb-modal-backdrop";
    modal.innerHTML = `<div class="bb-hm-box" style="width:min(1060px,96vw);"><div class="bb-hm-header"><div class="bb-hm-title"><span>📜 HISTÓRICO DE APOSTAS</span></div><div class="bb-hm-counters" id="bb-bl-counters"></div><div style="display:flex;gap:8px;"><button class="bb-sc-btn-all" id="bb-bl-clear-btn" style="background:#991b1b !important;">🗑️ LIMPAR</button><button class="bb-hm-close" id="bb-bl-close-btn">FECHAR ✕</button></div></div><div class="bb-hm-grid-wrap" id="bb-bl-list" style="padding:12px;"></div></div>`;
    document.body.appendChild(modal);
    document.getElementById("bb-bl-clear-btn").onclick = () => { BB.betHistoryLogs = []; BB.saveBetHistoryLogs(); BB.renderBetLogsModal(); };
    document.getElementById("bb-bl-close-btn").onclick = () => { BB.betLogsModalOpen = false; modal.style.display = "none"; };
  };

  BB.renderBetLogsModal = () => {
    const listEl = document.getElementById("bb-bl-list"), countersEl = document.getElementById("bb-bl-counters");
    if (!listEl) return;
    let totalGreens = 0, totalLosses = 0, totalNet = 0;
    BB.betHistoryLogs.forEach(item => { if (item.won) totalGreens++; else totalLosses++; totalNet += Number(item.net) || 0; });
    if (countersEl) {
      countersEl.innerHTML = `<span class="bb-hm-pill">Entradas: <b>${BB.betHistoryLogs.length}</b></span><span class="bb-hm-pill" style="color:#4ade80;">✅ Greens: <b>${totalGreens}</b></span><span class="bb-hm-pill" style="color:#f87171;">❌ Loss: <b>${totalLosses}</b></span><span class="bb-hm-pill" style="color:${totalNet >= 0 ? "#4ade80" : "#f87171"};">Saldo: <b>${totalNet >= 0 ? "+" : ""}R$ ${totalNet.toFixed(2).replace(".", ",")}</b></span>`;
    }
    if (BB.betHistoryLogs.length === 0) { listEl.innerHTML = `<div style="padding:30px;text-align:center;color:#94a3b8;">Nenhuma aposta registrada ainda.</div>`; return; }
    const colorMap = { A: "Amarelo", P: "Preto", B: "Branco" };
    const rowsHtml = BB.betHistoryLogs.map(log => {
      const fmt = BB.formatTs(log.ts);
      const netVal = Number(log.net) || 0;
      return `<tr style="border-bottom:1px solid #1e293b;"><td style="padding:6px;">${fmt.timeStr}</td><td style="padding:6px;font-weight:700;">${log.pattern || "-"}</td><td style="padding:6px;">${colorMap[log.target] || log.target}</td><td style="padding:6px;">${log.gale === 0 ? "Ent" : "G" + log.gale}</td><td style="padding:6px;color:${log.won ? "#4ade80" : "#f87171"};font-weight:800;">${log.won ? "✅ GREEN" : "❌ LOSS"}</td><td style="padding:6px;color:${log.won ? "#4ade80" : "#f87171"};font-weight:800;">${netVal >= 0 ? "+" : ""}R$ ${netVal.toFixed(2)}</td></tr>`;
    }).join("");
    listEl.innerHTML = `<table style="width:100%;border-collapse:collapse;font-size:12px;"><thead><tr style="color:#94a3b8;text-align:left;border-bottom:1px solid #2d364d;"><th style="padding:6px;">Hora</th><th style="padding:6px;">Gatilho</th><th style="padding:6px;">Entrada</th><th style="padding:6px;">Nível</th><th style="padding:6px;">Status</th><th style="padding:6px;">Lucro</th></tr></thead><tbody>${rowsHtml}</tbody></table>`;
  };

  BB.build600HistoryModal = () => {
    if (document.getElementById("bb-history-modal")) return;
    const modal = document.createElement("div");
    modal.id = "bb-history-modal";
    modal.className = "bb-modal-backdrop";
    modal.innerHTML = `<div class="bb-hm-box"><div class="bb-hm-header"><div class="bb-hm-title"><span>📊 CATALOGADOR — ÚLTIMAS 600 RODADAS</span></div><div class="bb-hm-counters" id="bb-hm-counters"></div><div style="display:flex;gap:8px;"><button class="bb-sc-btn-all" id="bb-hm-sync-btn">↻ SINCRONIZAR</button><button class="bb-hm-close" id="bb-hm-close-btn">FECHAR ✕</button></div></div><div class="bb-hm-grid-wrap" id="bb-hm-grid"></div></div>`;
    document.body.appendChild(modal);
    document.getElementById("bb-hm-sync-btn").onclick = () => { BB.directPollLatestRecords(true); BB.render600HistoryGrid(); };
    document.getElementById("bb-hm-close-btn").onclick = () => { BB.historyModalOpen = false; modal.style.display = "none"; };
  };

  BB.render600HistoryGrid = () => {
    const gridEl = document.getElementById("bb-hm-grid"), countersEl = document.getElementById("bb-hm-counters");
    if (!gridEl) return;
    const records = BB.officialBlitzList.slice(0, 600);
    if (records.length === 0) { gridEl.innerHTML = `<div style="padding:30px;text-align:center;color:#94a3b8;">Sincronizando horários oficiais...</div>`; return; }
    let countA = 0, countP = 0, countB = 0;
    records.forEach(r => { if (r.color === "A") countA++; else if (r.color === "P") countP++; else if (r.color === "B") countB++; });
    if (countersEl) countersEl.innerHTML = `<span class="bb-hm-pill">Total: <b>${records.length}</b></span><span class="bb-hm-pill" style="color:#facc15;">● ${countA}</span><span class="bb-hm-pill" style="color:#cbd5e1;">● ${countP}</span><span class="bb-hm-pill" style="color:#fff;">⚡ ${countB}</span>`;
    const minuteBuckets = new Map();
    for (let i = records.length - 1; i >= 0; i--) {
      const r = records[i], d = new Date(r.ts);
      const minFloorTs = new Date(d.getFullYear(), d.getMonth(), d.getDate(), d.getHours(), d.getMinutes(), 0, 0).getTime();
      if (!minuteBuckets.has(minFloorTs)) minuteBuckets.set(minFloorTs, [null, null]);
      const pair = minuteBuckets.get(minFloorTs);
      const slot = d.getSeconds() < 30 ? 0 : 1;
      if (!pair[slot]) pair[slot] = r; else if (!pair[0]) pair[0] = r; else if (!pair[1]) pair[1] = r;
    }
    const latestRec = records[0], latestDate = new Date(latestRec.ts);
    const latestMinFloor = new Date(latestDate.getFullYear(), latestDate.getMonth(), latestDate.getDate(), latestDate.getHours(), latestDate.getMinutes(), 0, 0).getTime();
    const topBlockStartMs = latestMinFloor - ((latestDate.getMinutes() % 10) * 60000);
    let html = `<div class="bb-hm-sticky-head">${Array.from({ length: 10 }, (_, m) => `<div class="bb-hm-min-col-hdr">MÍN ${m}</div>`).join("")}</div>`;
    for (let row = 0; row < 30; row++) {
      const blockStartMs = topBlockStartMs - (row * 600000);
      html += `<div class="bb-hm-row">`;
      for (let mOffset = 0; mOffset < 10; mOffset++) {
        const curMinMs = blockStartMs + (mOffset * 60000), curD = new Date(curMinMs);
        const hourMin = `${String(curD.getHours()).padStart(2, "0")}:${String(curD.getMinutes()).padStart(2, "0")}`;
        const dateStr = `${String(curD.getDate()).padStart(2, "0")}/${String(curD.getMonth() + 1).padStart(2, "0")}`;
        const pair = minuteBuckets.get(curMinMs) || [null, null];
        for (let slot = 0; slot < 2; slot++) {
          const item = pair[slot];
          if (item) html += `<div class="bb-hm-cell"><div class="bb-hm-tile ${item.color}">${item.color === "B" ? "⚡" : item.num}</div><div class="bb-hm-meta"><span class="bb-hm-time">${hourMin}</span><span class="bb-hm-date">${dateStr}</span></div></div>`;
          else html += `<div class="bb-hm-cell"><div class="bb-hm-tile ${curMinMs >= latestMinFloor ? "future" : "empty"}"></div><div class="bb-hm-meta"><span class="bb-hm-time">${hourMin}</span><span class="bb-hm-date">${dateStr}</span></div></div>`;
        }
      }
      html += `</div>`;
    }
    gridEl.innerHTML = html;
  };

  BB.buildShareModal = () => {
    if (document.getElementById("bb-share-modal")) return;
    const modal = document.createElement("div");
    modal.id = "bb-share-modal";
    modal.className = "bb-modal-backdrop";
    modal.innerHTML = `<div class="bb-hm-box" style="width:min(620px,95vw);"><div class="bb-hm-header"><div class="bb-hm-title"><span>🔗 COMPARTILHAR / IMPORTAR GATILHOS</span></div><button class="bb-hm-close" id="bb-sh-close-btn">FECHAR ✕</button></div><div style="padding:14px;display:flex;flex-direction:column;gap:12px;"><div style="background:#141a29;border:1px solid #263147;border-radius:10px;padding:10px;"><div style="font-weight:800;color:#38bdf8;margin-bottom:5px;" id="bb-sh-export-title">📤 ENVIAR GATILHOS</div><textarea id="bb-sh-export-code" readonly rows="3" style="width:100%;background:#080b12;border:1px solid #334155;color:#4ade80;border-radius:7px;padding:8px;font-family:monospace;font-size:11px;box-sizing:border-box;"></textarea><div style="display:flex;gap:8px;margin-top:6px;"><button class="bb-sc-btn-primary" id="bb-sh-copy-btn">📋 COPIAR CÓDIGO</button><button class="bb-sc-btn-all" id="bb-sh-export-all-btn">TODOS (${BB.state.triggers.length})</button></div></div><div style="background:#141a29;border:1px solid #263147;border-radius:10px;padding:10px;"><div style="font-weight:800;color:#facc15;margin-bottom:5px;">📥 RECEBER GATILHOS</div><textarea id="bb-sh-import-code" rows="3" placeholder="Cole o código BBT1:... aqui" style="width:100%;background:#080b12;border:1px solid #334155;color:#fff;border-radius:7px;padding:8px;font-family:monospace;font-size:11px;box-sizing:border-box;"></textarea><div style="display:flex;justify-content:space-between;align-items:center;margin-top:6px;"><span id="bb-sh-import-feedback" style="font-size:12px;font-weight:700;"></span><button class="bb-sc-btn-primary" id="bb-sh-import-btn">✅ IMPORTAR</button></div></div></div></div>`;
    document.body.appendChild(modal);
    document.getElementById("bb-sh-close-btn").onclick = () => { BB.shareModalOpen = false; modal.style.display = "none"; };
    document.getElementById("bb-sh-export-all-btn").onclick = () => BB.openShareModal(null);
    document.getElementById("bb-sh-copy-btn").onclick = async () => {
      const box = document.getElementById("bb-sh-export-code");
      if (!box || !box.value) return;
      try { await navigator.clipboard.writeText(box.value); } catch (e) { box.select(); document.execCommand("copy"); }
      document.getElementById("bb-sh-copy-btn").textContent = "✅ COPIADO!";
      setTimeout(() => { document.getElementById("bb-sh-copy-btn").textContent = "📋 COPIAR CÓDIGO"; }, 2000);
    };
    document.getElementById("bb-sh-import-btn").onclick = () => {
      const decoded = BB.decodeTriggersShareCode(document.getElementById("bb-sh-import-code").value);
      const fb = document.getElementById("bb-sh-import-feedback");
      if (decoded.length === 0) { fb.style.color = "#f87171"; fb.textContent = "⚠️ Código inválido."; return; }
      let added = 0;
      decoded.forEach(item => { if (BB.addTriggerUnique(item.type, item.pattern, item.target, item.maxGale)) added++; });
      BB.saveState(); BB.renderTriggers();
      document.getElementById("bb-sh-import-code").value = "";
      fb.style.color = "#4ade80"; fb.textContent = `✅ ${added} importado(s)!`;
    };
  };

  BB.openShareModal = (singleTrigger = null) => {
    const modal = document.getElementById("bb-share-modal");
    if (!modal) return;
    BB.shareModalOpen = true; modal.style.display = "flex";
    const exportBox = document.getElementById("bb-sh-export-code");
    if (singleTrigger) exportBox.value = BB.encodeTriggersShareCode([singleTrigger]);
    else exportBox.value = BB.state.triggers.length > 0 ? BB.encodeTriggersShareCode(BB.state.triggers) : "";
  };

  // =========================================================================
  // 7. INTERFACE COMPLETA (TODAS AS ABAS, BOTÕES, GATILHOS E CONTROLES)
  // =========================================================================
  BB.applyThemeClass = (panel) => {
    if (!panel) return;
    panel.classList.remove("bb-theme-black", "bb-theme-red");
    if (BB.state.theme === "black") panel.classList.add("bb-theme-black");
    else if (BB.state.theme === "red") panel.classList.add("bb-theme-red");
    panel.querySelectorAll(".bb-theme-dot").forEach(dot => dot.classList.toggle("active", dot.dataset.theme === (BB.state.theme || "blue")));
  };

  BB.updateScheduleSwitchesUI = () => {
    const restartOn = !!BB.state.autoRestartEnabled;
    const badge = document.getElementById("bb-restart-status-badge");
    if (badge) { badge.textContent = restartOn ? "LIGADO" : "DESLIGADO"; badge.className = `bb-switch-badge ${restartOn ? "on" : "off"}`; }
    const startOn = !!BB.state.scheduledStartEnabled;
    const startBadge = document.getElementById("bb-sched-start-badge");
    if (startBadge) { startBadge.textContent = startOn ? "LIGADO" : "DESLIGADO"; startBadge.className = `bb-switch-badge ${startOn ? "on" : "off"}`; }
    const stopOn = !!BB.state.scheduledStopEnabled;
    const stopBadge = document.getElementById("bb-sched-stop-badge");
    if (stopBadge) { stopBadge.textContent = stopOn ? "LIGADO" : "DESLIGADO"; stopBadge.className = `bb-switch-badge ${stopOn ? "on" : "off"}`; }
  };

  BB.updateStatus = (msg) => { const el = document.getElementById("bb-status"); if (el && el.textContent !== msg) el.textContent = msg; };
  BB.updateStatsUI = () => {
    const wEl = document.getElementById("bb-wins"), lEl = document.getElementById("bb-losses"), pEl = document.getElementById("bb-profit");
    if (wEl) wEl.textContent = BB.session.wins;
    if (lEl) lEl.textContent = BB.session.losses;
    if (pEl) pEl.textContent = BB.session.profit.toFixed(2).replace(".", ",");
  };

  BB.updateLockScreen = () => {
    const lockOverlay = document.getElementById("bb-lock-overlay");
    const userBadge = document.getElementById("bb-user-badge");
    if (!lockOverlay) return;
    if (BB.auth.allowed) {
      lockOverlay.style.display = "none";
      if (userBadge) userBadge.textContent = `● ${BB.auth.user}`;
    } else {
      lockOverlay.style.display = "flex";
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
    container.innerHTML = lastEight.map((item, idx) => `
      <div class="bb-stone-col">
        <div class="bb-stone ${item.color} ${idx === lastEight.length - 1 ? "latest" : ""}">${item.color === "B" ? "⚡" : item.num}</div>
        <span class="bb-stone-time">${item.hourMin}</span>
      </div>
    `).join("");
  };

  BB.updatePatternPlaceholder = (typeVal) => {
    const lbl = document.getElementById("bb-pattern-label"), inp = document.getElementById("bb-new-pattern");
    if (!lbl || !inp) return;
    if (typeVal === "seq") { lbl.textContent = "Padrão (ex: A,P,P)"; inp.placeholder = "A,P,P"; }
    else if (typeVal === "combo") { lbl.textContent = "Núm+Cor (ex: 8+A)"; inp.placeholder = "8+A ou 13+P+P"; }
    else if (typeVal === "num_slots") { lbl.textContent = "Casas (ex: 14+20)"; inp.placeholder = "14+20 ou P,B,A,A+27"; }
    else if (typeVal === "num_min") { lbl.textContent = "Núm+Min (ex: 8+01,03)"; inp.placeholder = "8+01,03,15"; }
    else if (typeVal === "min_combo") { lbl.textContent = "Min+Cor (01+B ou 05+B+45)"; inp.placeholder = "01+B ou 05+B+45"; }
    else { lbl.textContent = "Minutos (ex: 01,03,07)"; inp.placeholder = "01,03,07"; }
  };

  BB.startEditTrigger = (trig) => {
    if (!trig) return;
    BB.editingTriggerId = trig.id;
    document.getElementById("bb-new-type").value = trig.type;
    BB.updatePatternPlaceholder(trig.type);
    document.getElementById("bb-new-pattern").value = trig.pattern;
    document.getElementById("bb-new-target").value = trig.target;
    document.getElementById("bb-new-gale").value = trig.maxGale;
    const addBtn = document.getElementById("bb-add-trigger");
    addBtn.textContent = "💾 Salvar Alteração"; addBtn.classList.add("editing");
    document.getElementById("bb-cancel-edit-btn").style.display = "flex";
    document.getElementById("bb-form-mode-badge").textContent = "✏️ EDITANDO GATILHO";
    BB.renderTriggers();
  };

  BB.cancelEditTrigger = () => {
    BB.editingTriggerId = null;
    document.getElementById("bb-new-pattern").value = "";
    const addBtn = document.getElementById("bb-add-trigger");
    addBtn.textContent = "+ Adicionar Gatilho"; addBtn.classList.remove("editing");
    document.getElementById("bb-cancel-edit-btn").style.display = "none";
    document.getElementById("bb-form-mode-badge").textContent = "⚡ NOVO GATILHO";
    BB.renderTriggers();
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
      item.className = `bb-trigger-item ${BB.editingTriggerId === t.id ? "editing" : ""}`;
      const prefix = t.type === "seq" ? "Seq:" : t.type === "combo" ? "Padrão:" : t.type === "num_slots" ? "Casas:" : t.type === "num_min" ? "Núm+Min:" : t.type === "min_combo" ? "Min+Cor:" : "Min:";
      const targetColor = t.target === "FOLLOW" ? "#38bdf8" : (t.target === "A" ? "#facc15" : (t.target === "B" ? "#ffffff" : "#e2e8f0"));
      item.innerHTML = `
        <div class="bb-trigger-left">
          <div class="bb-trigger-info">
            <span style="font-weight:700;color:#fff;">${prefix} ${t.pattern}</span>
            <span style="color:#94a3b8;font-size:11px;">Alvo: <b style="color:${targetColor};">${colorMap[t.target] || t.target}</b> | Gales: ${t.maxGale}</span>
          </div>
        </div>
        <div class="bb-trigger-actions">
          <input type="checkbox" ${t.active ? "checked" : ""} data-id="${t.id}" class="bb-trig-toggle">
          <button class="bb-act-btn bb-edit-btn" data-id="${t.id}" title="Editar">✎</button>
          <button class="bb-act-btn bb-share-one-btn" data-id="${t.id}" title="Compartilhar">🔗</button>
          <button class="bb-act-btn bb-del-btn" data-id="${t.id}" title="Excluir">✕</button>
        </div>
      `;
      list.appendChild(item);
    });
    list.querySelectorAll(".bb-trig-toggle").forEach(cb => cb.onchange = (e) => { const trig = BB.state.triggers.find(x => x.id === Number(e.target.dataset.id)); if (trig) trig.active = e.target.checked; BB.saveState(); });
    list.querySelectorAll(".bb-edit-btn").forEach(btn => btn.onclick = (e) => { const trig = BB.state.triggers.find(x => x.id === Number(e.target.dataset.id)); if (trig) BB.startEditTrigger(trig); });
    list.querySelectorAll(".bb-share-one-btn").forEach(btn => btn.onclick = (e) => { const trig = BB.state.triggers.find(x => x.id === Number(e.target.dataset.id)); if (trig) BB.openShareModal(trig); });
    list.querySelectorAll(".bb-del-btn").forEach(btn => btn.onclick = (e) => { const id = Number(e.target.dataset.id); if (BB.editingTriggerId === id) BB.cancelEditTrigger(); BB.state.triggers = BB.state.triggers.filter(x => x.id !== id); BB.saveState(); BB.renderTriggers(); });
  };

  BB.buildUI = () => {
    const panel = document.createElement("div");
    panel.id = "blitz-bot-panel";
    const algo2GaleVal = BB.getAlgo2MaxGale();
    panel.innerHTML = `
      <div id="blitz-bot-header">
        <div class="bb-header-left">
          <div class="bb-robot-avatar"><svg viewBox="0 0 24 24" fill="none" stroke-width="2"><rect x="3" y="6" width="18" height="13" rx="4"/><path d="M12 2v4M8 11h.01M16 11h.01M9 15h6"/></svg></div>
          <div class="bb-title-wrap">
            <span class="bb-main-title">Blitz Double</span>
            <span class="bb-sub-title">Bot Pro <small id="bb-user-badge" style="font-size:9px;color:#4ade80;margin-left:4px;"></small></span>
          </div>
        </div>
        <div class="bb-header-controls">
          <button class="bb-win-btn ${BB.state.algo2Mode ? "active" : ""}" id="bb-btn-algo2" style="width:auto !important;padding:0 7px !important;font-family:Orbitron,sans-serif;font-size:9.5px;font-weight:900;" title="ALGO 2">🧬 ALGO 2</button>
          <button class="bb-win-btn" id="bb-btn-history" title="Catalogador 600 Rodadas">📊</button>
          <button class="bb-win-btn" id="bb-btn-betlogs" title="Histórico de Apostas">📜</button>
          <button class="bb-win-btn" id="bb-btn-share-top" title="Compartilhar Gatilhos">🔗</button>
          <button class="bb-win-btn ${BB.state.infinityMode ? "active" : ""}" id="bb-btn-infinity" title="Gale Infinito">∞</button>
          <button class="bb-win-btn" id="bb-btn-reset-top" title="Resetar Sessão">↻</button>
          <div class="bb-theme-dots">
            <button class="bb-theme-dot" data-theme="blue"></button>
            <button class="bb-theme-dot" data-theme="black"></button>
            <button class="bb-theme-dot" data-theme="red"></button>
          </div>
          <button class="bb-win-btn ${BB.state.compactMode ? "active" : ""}" id="bb-btn-compact" title="Meia Tela">◫</button>
          <button class="bb-win-btn" id="bb-btn-min" title="Minimizar">−</button>
        </div>
      </div>

      <div id="blitz-bot-body" style="position:relative;">
        <div id="bb-lock-overlay" style="position:absolute;inset:0;background:rgba(3,9,20,0.97);z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:20px;text-align:center;">
          <div style="font-family:Orbitron,sans-serif;font-weight:900;font-size:15px;color:#ef4444;margin-bottom:8px;">ACESSO RESTRITO VIP</div>
          <div id="bb-lock-msg" style="font-size:12px;color:#cbd5e1;margin-bottom:14px;white-space:pre-line;">${BB.auth.reason}</div>
          <a href="https://flushtime.com.br?return_casino=${encodeURIComponent(window.location.href.split("#")[0])}" style="background:#0284c7;color:#fff;text-decoration:none;padding:10px 16px;border-radius:8px;font-weight:800;font-size:12px;">ABRIR PAINEL FLUSHTIME</a>
        </div>

        <!-- QUADRO ALGO 2 + CONTROLES PRINCIPAIS -->
        <div class="bb-col">
          <div class="bb-live-box">
            <div class="bb-live-left">
              <div class="bb-play-ring">▶</div>
              <div><div class="bb-live-label">ÚLTIMOS<br>GIROS</div><div class="bb-live-dot">● AO VIVO</div></div>
            </div>
            <div class="bb-live-stones" id="bb-live-stones"><span style="color:#64748b;font-size:11px;">Lendo...</span></div>
          </div>

          <div class="bb-algo-card" id="bb-algo2-card" style="display:${BB.state.algo2Mode ? "block" : "none"};">
            <div class="bb-algo-header">
              <span>🧬 ALGO 2 • V2 SYNC</span>
              <label style="font-size:11px;color:#a7f3d0;">Gale: <input type="number" id="bb-algo2-max-gale" min="0" max="5" value="${algo2GaleVal}" style="width:36px;background:#06281e;border:1px solid #10b981;color:#fff;border-radius:4px;text-align:center;"></label>
            </div>
            <div class="bb-algo-main-row">
              <div class="bb-orb-stage">
                <svg class="bb-timer-svg" viewBox="0 0 70 70"><circle class="bb-timer-track" cx="35" cy="35" r="30"></circle><circle class="bb-timer-progress" id="bb-timer-progress-2" cx="35" cy="35" r="30"></circle></svg>
                <div class="bb-number-orb" id="bb-number-orb-2"><span class="bb-orb-num" id="bb-orb-num-2">--</span><span class="bb-orb-sec-tag" id="bb-orb-sec-tag-2">30s</span></div>
              </div>
              <div class="bb-algo-side-info">
                <div class="bb-algo-color-badge" id="bb-algo2-color-badge">AGUARDANDO</div>
                <div class="bb-learn-top"><span>🎯 Eficácia V2</span><span class="bb-learn-pct">100%</span></div>
                <div class="bb-learn-track"><div class="bb-learn-fill"></div></div>
                <div class="bb-algo-mini-stats" id="bb-algo2-mini-stats"><span>Exatos: 0 | Cor: 0</span><span>Direto: ON</span></div>
              </div>
            </div>
            <div class="bb-algo-rt-bar" id="bb-algo2-rt-bar"><span>🟡 46.97%</span><span>⚫ 46.73%</span><span>⚪ 6.3%</span><span>P/I:47/46.7%</span></div>
            <div class="bb-algo-subtxt" id="bb-algo2-subtxt">ALGO 2 pronto • Modo direto</div>
          </div>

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

        <!-- CONFIGURAÇÕES DE VALORES, METAS E AGENDAMENTO -->
        <div class="bb-col">
          <div class="bb-ribbon-title"><span class="bb-ribbon-badge">💰 GESTÃO & METAS</span></div>
          <div class="bb-row">
            <div class="bb-field"><label>Entrada Cor (R$)</label><input type="number" id="bb-bet-color" step="0.1" value="${BB.state.betColorVal}"></div>
            <div class="bb-field"><label>Entrada Branco (R$)</label><input type="number" id="bb-bet-white" step="0.1" value="${BB.state.betWhiteVal}"></div>
          </div>
          <label class="bb-checkbox"><input type="checkbox" id="bb-cover-white" ${BB.state.coverWhite ? "checked" : ""}> Cobrir no Branco ao entrar na Cor</label>
          <div class="bb-row">
            <div class="bb-field"><label>Mult. Gale</label><input type="number" id="bb-gale-mult" step="0.1" value="${BB.state.galeMult}"></div>
            <div class="bb-field"><label>Stop Win (R$)</label><input type="number" id="bb-stop-win" step="1" value="${BB.state.stopWin}"></div>
            <div class="bb-field"><label>Stop Loss (R$)</label><input type="number" id="bb-stop-loss" step="1" value="${BB.state.stopLoss}"></div>
          </div>

          <div class="bb-sub-panel">
            <div class="bb-switch-header">
              <span class="bb-switch-title">Ligar Robô às (HH:MM)</span>
              <div style="display:flex;align-items:center;gap:6px;">
                <input type="text" id="bb-sched-start-time" value="${BB.state.scheduledStartTime || "14:00"}" style="width:58px;padding:2px 4px;font-size:12px;text-align:center;">
                <label class="bb-switch-control">
                  <span class="bb-switch-badge off" id="bb-sched-start-badge">DESLIGADO</span>
                  <span class="bb-toggle-pill"><input type="checkbox" id="bb-sched-start-enabled" ${BB.state.scheduledStartEnabled ? "checked" : ""}><span class="bb-toggle-slider"></span></span>
                </label>
              </div>
            </div>
            <div class="bb-switch-header" style="margin-top:5px;padding-top:5px;border-top:1px solid rgba(255,255,255,0.08);">
              <span class="bb-switch-title">Desligar Robô às (HH:MM)</span>
              <div style="display:flex;align-items:center;gap:6px;">
                <input type="text" id="bb-sched-stop-time" value="${BB.state.scheduledStopTime || "18:00"}" style="width:58px;padding:2px 4px;font-size:12px;text-align:center;">
                <label class="bb-switch-control">
                  <span class="bb-switch-badge off" id="bb-sched-stop-badge">DESLIGADO</span>
                  <span class="bb-toggle-pill"><input type="checkbox" id="bb-sched-stop-enabled" ${BB.state.scheduledStopEnabled ? "checked" : ""}><span class="bb-toggle-slider"></span></span>
                </label>
              </div>
            </div>
            <div class="bb-switch-header" style="margin-top:5px;padding-top:5px;border-top:1px solid rgba(255,255,255,0.08);">
              <span class="bb-switch-title">Reinício Auto Pós-Meta</span>
              <label class="bb-switch-control">
                <span class="bb-switch-badge off" id="bb-restart-status-badge">DESLIGADO</span>
                <span class="bb-toggle-pill"><input type="checkbox" id="bb-restart-enabled" ${BB.state.autoRestartEnabled ? "checked" : ""}><span class="bb-toggle-slider"></span></span>
              </label>
            </div>
            <div class="bb-row" style="margin-bottom:0;align-items:center;">
              <div class="bb-field" style="max-width:95px;"><input type="text" id="bb-restart-delay" value="${BB.state.autoRestartDelay || "2"}"></div>
              <label class="bb-checkbox" style="margin:0;flex:1;"><input type="checkbox" id="bb-restart-stoploss" ${BB.state.restartOnStopLoss ? "checked" : ""}> Também no Stop Loss</label>
            </div>
          </div>

          <div class="bb-sub-panel" style="margin-top:6px;">
            <label class="bb-checkbox" style="margin:0 0 4px;"><input type="checkbox" id="bb-auto-withdraw" ${BB.state.autoWithdrawOnWin !== false ? "checked" : ""}> 💸 Saque Auto no Stop Win</label>
            <div class="bb-row" style="margin-bottom:0;align-items:center;gap:5px;">
              <div class="bb-field" style="flex:1.1;"><select id="bb-withdraw-mode"><option value="percent" ${BB.state.withdrawMode !== "fixed" ? "selected" : ""}>% do Lucro</option><option value="fixed" ${BB.state.withdrawMode === "fixed" ? "selected" : ""}>Valor (R$)</option></select></div>
              <div class="bb-field" style="flex:0.85;"><input type="number" id="bb-withdraw-value" min="1" step="1" value="${BB.state.withdrawValue ?? 75}"></div>
              <div class="bb-field" style="flex:1.05;"><button class="bb-btn bb-btn-withdraw" id="bb-test-withdraw-btn">💸 SACAR</button></div>
            </div>
          </div>
        </div>

        <!-- ABA DE GATILHOS CONFIGURADOS -->
        <div class="bb-col">
          <div class="bb-ribbon-title"><span class="bb-ribbon-badge" id="bb-form-mode-badge">⚡ NOVO GATILHO</span></div>
          <div class="bb-trigger-box">
            <div class="bb-row">
              <div class="bb-field">
                <label>Tipo</label>
                <select id="bb-new-type">
                  <option value="seq">Sequência (A, P, B)</option>
                  <option value="combo">Núm + Cor (8+A, 13+P+P)</option>
                  <option value="num_slots">Padrão / Núm + Casas (14+20)</option>
                  <option value="num_min">Núm + Minuto (8+01,03,15)</option>
                  <option value="min_combo">Min + Cor [+Casas] (01+B)</option>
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
              <button class="bb-btn bb-btn-add" id="bb-add-trigger">+ Adicionar Gatilho</button>
              <button class="bb-btn bb-btn-cancel-edit" id="bb-cancel-edit-btn" style="display:none;max-width:92px;">Cancelar</button>
            </div>
            <div class="bb-btn-row">
              <button class="bb-btn bb-btn-share" id="bb-open-share-btn">🔗 Compartilhar / Importar Gatilhos</button>
            </div>
          </div>
          <div class="bb-ribbon-title"><span class="bb-ribbon-badge" id="bb-trig-count-badge">⚙️ Gatilhos Configurados (${BB.state.triggers.length})</span></div>
          <div id="bb-triggers-list"></div>
        </div>
      </div>
    `;
    document.body.appendChild(panel);
    BB.applyThemeClass(panel);
    BB.updateScheduleSwitchesUI();
    BB.renderAlgoritmo2CardUI();
    BB.renderTriggers();

    // Eventos
    const body = document.getElementById("blitz-bot-body");
    document.getElementById("bb-btn-compact").onclick = () => {
      BB.state.compactMode = !BB.state.compactMode;
      panel.classList.toggle("bb-compact", BB.state.compactMode);
      document.getElementById("bb-btn-compact").classList.toggle("active", BB.state.compactMode);
      BB.saveState();
    };
    document.getElementById("bb-btn-min").onclick = () => {
      const btn = document.getElementById("bb-btn-min");
      if (body.style.display === "none") { body.style.display = "block"; btn.textContent = "−"; }
      else { body.style.display = "none"; btn.textContent = "+"; }
    };
    document.getElementById("bb-btn-algo2").onclick = () => {
      BB.state.algo2Mode = !BB.state.algo2Mode;
      document.getElementById("bb-btn-algo2").classList.toggle("active", BB.state.algo2Mode);
      if (BB.state.algo2Mode) BB.generateSyncedAlgo2Prediction(BB.getStampedHistory(), true);
      else BB.renderAlgoritmo2CardUI();
      BB.saveState();
    };
    document.getElementById("bb-btn-history").onclick = () => { BB.historyModalOpen = true; document.getElementById("bb-history-modal").style.display = "flex"; BB.render600HistoryGrid(); };
    document.getElementById("bb-btn-betlogs").onclick = () => { BB.betLogsModalOpen = true; document.getElementById("bb-betlogs-modal").style.display = "flex"; BB.renderBetLogsModal(); };
    document.getElementById("bb-btn-share-top").onclick = () => BB.openShareModal(null);
    document.getElementById("bb-open-share-btn").onclick = () => BB.openShareModal(null);
    document.getElementById("bb-btn-infinity").onclick = () => {
      BB.state.infinityMode = !BB.state.infinityMode;
      document.getElementById("bb-btn-infinity").classList.toggle("active", BB.state.infinityMode);
      if (!BB.state.infinityMode) BB.session.carryoverGaleLevel = 0;
      BB.updateStatus(BB.state.infinityMode ? "∞ GALE INFINITO ATIVADO" : "GALE INFINITO DESATIVADO");
      BB.saveState();
    };
    panel.querySelectorAll(".bb-theme-dot").forEach(dot => dot.onclick = () => { BB.state.theme = dot.dataset.theme; BB.applyThemeClass(panel); BB.saveState(); });
    document.getElementById("bb-new-type").onchange = (e) => BB.updatePatternPlaceholder(e.target.value);
    document.getElementById("bb-cancel-edit-btn").onclick = () => BB.cancelEditTrigger();

    document.getElementById("bb-add-trigger").onclick = () => {
      if (!BB.auth.allowed) return;
      let type = document.getElementById("bb-new-type").value;
      const pattern = document.getElementById("bb-new-pattern").value.toUpperCase().replace(/\s+/g, "");
      const target = document.getElementById("bb-new-target").value;
      const maxGale = Math.min(5, Math.max(0, parseInt(document.getElementById("bb-new-gale").value) || 0));
      if (!pattern) return alert("Preencha o padrão ou os minutos!");
      if (/^\d{2}(,\d{2})*\+([APB]|\d{1,2})(,([APB]|\d{1,2}))*(\+\d{1,3})?$/.test(pattern)) type = "min_combo";
      if ((type === "seq" || type === "combo") && /^([APB]|\d{1,2})(,([APB]|\d{1,2}))*\+\d{1,3}$/.test(pattern)) type = "num_slots";
      if (type === "combo" && /^\d{1,2}\+\d{1,2}(,\d{1,2})+$/.test(pattern)) type = "num_min";

      if (BB.editingTriggerId !== null) {
        const trig = BB.state.triggers.find(x => x.id === BB.editingTriggerId);
        if (trig) { trig.type = type; trig.pattern = pattern; trig.target = target; trig.maxGale = maxGale; }
        BB.cancelEditTrigger(); BB.saveState(); BB.renderTriggers();
        BB.updateStatus(`✏️ GATILHO ${pattern} ATUALIZADO!`);
        return;
      }
      if (!BB.addTriggerUnique(type, pattern, target, maxGale)) { BB.updateStatus("⚠️ ESSE GATILHO JÁ EXISTE!"); return; }
      document.getElementById("bb-new-pattern").value = "";
      BB.saveState(); BB.renderTriggers();
      BB.updateStatus(`✅ GATILHO ${pattern} ADICIONADO!`);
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
      if (!isNaN(gMult) && gMult >= 1) BB.state.galeMult = gMult;
      if (!isNaN(sWin) && sWin >= 0) BB.state.stopWin = sWin;
      if (!isNaN(sLoss) && sLoss >= 0) BB.state.stopLoss = sLoss;
      BB.state.scheduledStartEnabled = document.getElementById("bb-sched-start-enabled").checked;
      BB.state.scheduledStartTime = document.getElementById("bb-sched-start-time").value.trim();
      BB.session.scheduledStartTargetMs = BB.state.scheduledStartEnabled ? BB.computeNextStartTimestampMs(BB.state.scheduledStartTime) : 0;
      BB.state.scheduledStopEnabled = document.getElementById("bb-sched-stop-enabled").checked;
      BB.state.scheduledStopTime = document.getElementById("bb-sched-stop-time").value.trim();
      BB.session.scheduledStopTargetMs = BB.state.scheduledStopEnabled ? BB.computeNextStartTimestampMs(BB.state.scheduledStopTime) : 0;
      BB.state.autoRestartEnabled = document.getElementById("bb-restart-enabled").checked;
      BB.state.autoRestartDelay = document.getElementById("bb-restart-delay").value.trim();
      BB.state.restartOnStopLoss = document.getElementById("bb-restart-stoploss").checked;
      BB.state.autoWithdrawOnWin = document.getElementById("bb-auto-withdraw").checked;
      BB.state.withdrawMode = document.getElementById("bb-withdraw-mode").value;
      const wdVal = parseFloat(document.getElementById("bb-withdraw-value").value);
      if (!isNaN(wdVal) && wdVal >= 0) BB.state.withdrawValue = wdVal;
      BB.updateScheduleSwitchesUI();
      BB.saveState();
    };
    ["bb-bet-color","bb-bet-white","bb-cover-white","bb-gale-mult","bb-stop-win","bb-stop-loss","bb-sched-start-enabled","bb-sched-start-time","bb-sched-stop-enabled","bb-sched-stop-time","bb-restart-enabled","bb-restart-delay","bb-restart-stoploss","bb-auto-withdraw","bb-withdraw-mode","bb-withdraw-value"].forEach(id => {
      const el = document.getElementById(id);
      if (el) { el.addEventListener("input", syncInputs); el.addEventListener("change", syncInputs); }
    });

    document.getElementById("bb-power-btn").onclick = () => {
      if (!BB.auth.allowed) return;
      if (BB.state.running) {
        BB.state.running = false; BB.session.activeBet = null;
        const btn = document.getElementById("bb-power-btn");
        btn.innerHTML = "▶ INICIAR ROBÔ"; btn.className = "bb-btn bb-btn-start";
        BB.updateStatus("---- ROBÔ PAUSADO ----");
      } else {
        BB.state.running = true; BB.session.activeBet = null; BB.session.betPlacedThisRound = false;
        const h = BB.getStampedHistory();
        if (h.length > 0) BB.session.lastProcessedKey = BB.getSpinFingerprint(h[0]);
        if (BB.state.algo2Mode) BB.generateSyncedAlgo2Prediction(h, true);
        const btn = document.getElementById("bb-power-btn");
        btn.innerHTML = "■ PARAR ROBÔ"; btn.className = "bb-btn bb-btn-stop";
        BB.updateStatus(BB.state.algo2Mode ? `🧬 ALGO 2 ATIVO • ALVO #${BB.algoritmo2.currentNum}` : "---- MONITORANDO GIROS ----");
      }
      BB.saveState();
    };

    document.getElementById("bb-test-btn").onclick = async () => {
      if (BB.auth.allowed && !BB.session.isExecuting) await BB.placeBets("A", 0, "TESTE");
    };
    const resetFn = () => {
      BB.session.profit = 0; BB.session.peakProfit = 0; BB.session.wins = 0; BB.session.losses = 0; BB.session.activeBet = null; BB.session.carryoverGaleLevel = 0;
      BB.saveSessionStats(); BB.updateStatsUI(); BB.updateStatus("↻ SESSÃO RESETADA!");
    };
    document.getElementById("bb-reset-btn").onclick = resetFn;
    document.getElementById("bb-btn-reset-top").onclick = resetFn;
    document.getElementById("bb-test-withdraw-btn").onclick = async () => {
      if (!BB.auth.allowed || BB.session.isWithdrawing) return;
      syncInputs();
      await BB.executeAutoWithdrawPix(BB.calculateWithdrawAmount(BB.session.profit > 0 ? BB.session.profit : BB.state.stopWin));
    };
  };

  // =========================================================================
  // 8. INICIALIZAÇÃO E LOOP PRINCIPAL
  // =========================================================================
  chrome.storage.local.get(["blitzBotState", "blitzBotSessionStats", "blitzBotBetLogs", "ft_auth_allowed", "ft_auth_user", "ft_auth_last_sync", "ft_auth_expires_at"], (res) => {
    if (res.blitzBotState) BB.state = { ...BB.state, ...res.blitzBotState, running: false };
    BB.loadSessionStats(res.blitzBotSessionStats);
    if (Array.isArray(res.blitzBotBetLogs)) BB.betHistoryLogs = res.blitzBotBetLogs;

    BB.buildUI();
    BB.updateStatsUI();
    BB.build600HistoryModal();
    BB.buildBetLogsModal();
    BB.buildShareModal();

    BB.directPollLatestRecords(true);
    setInterval(() => BB.directPollLatestRecords(false), 3500);
    if (BB.state.algo2Mode) BB.generateSyncedAlgo2Prediction(BB.getStampedHistory(), true);

    setInterval(async () => {
      chrome.storage.local.get(["ft_auth_allowed", "ft_auth_user", "ft_auth_last_sync", "ft_auth_expires_at"], (a) => {
        const now = Date.now(), exp = Number(a.ft_auth_expires_at) || 0;
        const fresh = exp > 0 ? now < exp : (now - (a.ft_auth_last_sync || 0)) < 86400000;
        BB.auth.allowed = !!(a.ft_auth_allowed && fresh);
        BB.auth.user = a.ft_auth_user || "VIP";
        BB.updateLockScreen();
      });

      const history = BB.getStampedHistory();
      if (history.length === 0) return;
      const nextSlot = BB.getNextSlotInfo(history);
      BB.updateLiveStonesUI(history);
      if (BB.state.algo2Mode) BB.renderAlgoritmo2CardUI();

      const betStatus = BB.getBettingStatus();
      if (betStatus.open && !BB.session.wasBettingOpen) BB.session.roundOpenedAtMs = Date.now();
      BB.session.wasBettingOpen = betStatus.open;

      if (!BB.auth.allowed || !BB.state.running || BB.session.isExecuting) return;

      const lastSpin = history[0];
      const currentKey = BB.getSpinFingerprint(lastSpin);

      if (currentKey !== BB.session.lastProcessedKey) {
        BB.session.lastProcessedKey = currentKey;
        const realColor = BB.mapServerColor(lastSpin.color, lastSpin.num);
        const realNum = Number(lastSpin.num);
        BB.session.betPlacedThisRound = false;

        if (BB.session.activeBet && currentKey !== BB.session.activeBet.placedAfterSpinKey) {
          const bet = BB.session.activeBet;
          const won = (bet.target === "B" && realColor === "B") || (bet.target !== "B" && (realColor === bet.target || (realColor === "B" && bet.coverWhite)));
          const spent = bet.target === "B" ? bet.wStake : (bet.cStake + (bet.coverWhite ? bet.wStake : 0));
          const net = Math.round((won ? (realColor === "B" ? (bet.wStake * 14) - spent : (bet.cStake * 2) - spent) : -spent) * 100) / 100;

          BB.recordBetLog({ pattern: bet.pattern, target: bet.target, coverWhite: bet.coverWhite, gale: bet.gale, stake: spent, resultColor: realColor, resultNum: realNum, won, net });
          BB.session.profit = Math.round((BB.session.profit + net) * 100) / 100;

          if (won) {
            BB.session.wins++; BB.session.activeBet = null; BB.session.carryoverGaleLevel = 0;
            BB.saveSessionStats(); BB.updateStatsUI();
            BB.updateStatus(`✅ GREEN! APOSTA ${bet.target} → CAIU ${realColor} (${lastSpin.num})`);
          } else {
            const maxG = bet.isAlgo2 ? BB.getAlgo2MaxGale() : bet.maxGale;
            if (bet.gale < bet.startGale + maxG) {
              bet.gale++; BB.session.betPlacedThisRound = false; BB.session.lastBetRoundKey = "";
              if (bet.followLastColor && (realColor === "A" || realColor === "P")) bet.target = realColor;
              BB.saveSessionStats(); BB.updateStatsUI();
              BB.updateStatus(`⚠️ ERROU ${bet.target} • PREPARANDO GALE ${bet.gale}...`);
            } else {
              BB.session.losses++; BB.session.carryoverGaleLevel = BB.state.infinityMode ? (bet.gale + 1) : 0; BB.session.activeBet = null;
              BB.saveSessionStats(); BB.updateStatsUI();
              BB.updateStatus(`❌ LOSS NO G${maxG}!`);
            }
          }
        }

        if (BB.state.algo2Mode) {
          BB.onRealBlitzSpinForAlgoritmo2({ ...lastSpin, color: realColor }, currentKey, history);
          if (BB.session.activeBet && BB.session.activeBet.isAlgo2 && BB.algoritmo2.currentColor) {
            const nt = BB.getStrictColorFromNumber(BB.algoritmo2.currentNum) || BB.algoritmo2.currentColor;
            if (nt !== "B" || BB.isCoverWhiteEnabled()) BB.session.activeBet.target = nt;
          }
        }
      }

      const isPendingGale = !!(BB.session.activeBet && BB.session.activeBet.gale > BB.session.activeBet.startGale);
      if (betStatus.open && betStatus.hasEnoughTime && betStatus.waitedOpenDelay && !BB.session.betPlacedThisRound && (Date.now() - BB.session.lastBetTimestampMs) > 2200 && (isPendingGale || currentKey !== BB.session.lastBetRoundKey)) {
        if (isPendingGale) {
          BB.session.betPlacedThisRound = true; BB.session.lastBetRoundKey = currentKey;
          const r = await BB.placeBets(BB.session.activeBet.target, BB.session.activeBet.gale, `${BB.session.activeBet.pattern} G${BB.session.activeBet.gale}`);
          if (r.ok) { BB.session.activeBet.placedAfterSpinKey = currentKey; BB.session.activeBet.cStake = r.cStake; BB.session.activeBet.wStake = r.wStake; BB.session.activeBet.coverWhite = r.coveredWhite; }
          else BB.session.betPlacedThisRound = false;
          return;
        }

        const initialGale = BB.state.infinityMode ? BB.session.carryoverGaleLevel : 0;

        if (BB.state.algo2Mode) {
          const entry = BB.consumeAlgoritmo2EntryIfReady();
          if (entry) {
            BB.session.betPlacedThisRound = true; BB.session.lastBetRoundKey = currentKey;
            const r = await BB.placeBets(entry.target, initialGale, entry.label);
            if (r.ok) {
              BB.session.activeBet = { pattern: entry.label, isAlgo2: true, followLastColor: false, target: entry.target, startGale: initialGale, gale: initialGale, maxGale: BB.getAlgo2MaxGale(), cStake: r.cStake, wStake: r.wStake, coverWhite: r.coveredWhite, placedAfterSpinKey: currentKey };
            } else { BB.session.betPlacedThisRound = false; BB.algoritmo2.betExecutedForCurrentSignal = false; }
            return;
          }
        }

        const colorHistory = history.map(x => x.color);
        for (const trig of BB.state.triggers) {
          if (!trig.active) continue;
          let isHit = false;
          if (trig.type === "seq") {
            const seqArr = trig.pattern.split(",").filter(Boolean);
            if (seqArr.length > 0 && colorHistory.length >= seqArr.length && colorHistory.slice(0, seqArr.length).reverse().join(",") === seqArr.join(",")) isHit = true;
          } else if (trig.type === "combo" && BB.matchComboAtLatest(history, BB.parseComboTokens(trig.pattern))) isHit = true;
          else if (trig.type === "num_slots" && BB.matchPatternSlotsTrigger(history, trig.pattern)) isHit = true;
          else if (trig.type === "num_min" && BB.matchNumMinTrigger(history, nextSlot, trig.pattern)) isHit = true;
          else if (trig.type === "min_combo" && BB.matchMinComboTrigger(history, nextSlot, trig.pattern)) isHit = true;
          else if (trig.type === "min" && nextSlot && nextSlot.mm) {
            const minArr = trig.pattern.split(",").filter(Boolean).map(m => m.padStart(2, "0"));
            if (minArr.includes(nextSlot.mm)) isHit = true;
          }

          if (isHit) {
            const followLastColor = trig.target === "FOLLOW";
            const entryTarget = followLastColor ? BB.resolveFollowLastColor(history) : trig.target;
            if (!entryTarget) continue;
            BB.session.betPlacedThisRound = true; BB.session.lastBetRoundKey = currentKey;
            const r = await BB.placeBets(entryTarget, initialGale, trig.pattern);
            if (r.ok) {
              BB.session.activeBet = { pattern: trig.pattern, isAlgo2: false, followLastColor, target: entryTarget, startGale: initialGale, gale: initialGale, maxGale: trig.maxGale, cStake: r.cStake, wStake: r.wStake, coverWhite: r.coveredWhite, placedAfterSpinKey: currentKey };
            } else BB.session.betPlacedThisRound = false;
            break;
          }
        }
      }
    }, 300);
  });
})();