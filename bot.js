(function () {
  const BB = window.BlitzBot;
  if (!BB || !BB.active) return;

  // =========================================================================
  // UTILITÁRIOS E LEITURA DO HISTÓRICO REAL DA BLITZ
  // =========================================================================
  BB.mapServerColor = (c, roll) => {
    if (c === 1 || c === "red" || c === "yellow" || c === "A") return "A";
    if (c === 2 || c === "black" || c === "P") return "P";
    if (c === 0 || c === "white" || c === "B") return "B";
    const n = Number(roll);
    if (!isNaN(n)) {
      if (n === 0) return "B";
      if (n >= 1 && n <= 7) return "A";
      if (n >= 8 && n <= 14) return "P";
    }
    return "";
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

  BB.getLatestRealSpins = () => {
    if (BB.officialBlitzList.length > 0) return BB.officialBlitzList;

    const boxes = document.querySelectorAll(".roulette-previous .entries.main .entry .sm-box");
    if (!boxes || boxes.length === 0) return [];

    const domList = [];
    for (let i = 0; i < Math.min(boxes.length, 20); i++) {
      const box = boxes[i];
      let color = "";
      if (box.classList.contains("red")) color = "A";
      else if (box.classList.contains("black")) color = "P";
      else if (box.classList.contains("white") || box.querySelector("svg")) color = "B";

      const numEl = box.querySelector(".number");
      let num = numEl ? numEl.textContent.trim() : (color === "B" ? "0" : "");
      if (color === "B" && !num) num = "0";
      if (color && num !== "") {
        domList.push({ id: "", color, num: Number(num), ts: 0 });
      }
    }
    return domList;
  };

  BB.mergeOfficialRecords = (rawList) => {
    if (!Array.isArray(rawList) || rawList.length === 0) return;

    const mapById = new Map();
    BB.officialBlitzList.forEach(item => {
      if (String(item.id).startsWith("live_")) return;
      const key = item.id ? String(item.id) : `${Math.floor(item.ts / 1000)}_${item.num}`;
      mapById.set(key, item);
    });

    let added = false;
    rawList.forEach(r => {
      if (!r || String(r.id || "").startsWith("live_")) return;
      const color = BB.mapServerColor(r.color, r.roll);
      const num = Number(r.roll);
      if (!color || isNaN(num) || !r.ts) return;

      const key = r.id ? String(r.id) : `${Math.floor(r.ts / 1000)}_${num}`;
      if (!mapById.has(key)) {
        for (const val of mapById.values()) {
          if (val.num === num && Math.abs(val.ts - r.ts) < 12000) return;
        }
        mapById.set(key, { id: key, num, color, ts: r.ts });
        added = true;
      }
    });

    if (added) {
      const merged = Array.from(mapById.values());
      merged.sort((a, b) => b.ts - a.ts);
      if (merged.length > 200) merged.length = 200;
      BB.officialBlitzList = merged;
    }
  };

  window.addEventListener("message", (event) => {
    if (!event || !event.data || event.data.type !== "BLITZ_OFFICIAL_HISTORY_LIST") return;
    BB.mergeOfficialRecords(event.data.records);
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

  // =========================================================================
  // AUTENTICAÇÃO VIP FLUSHTIME
  // =========================================================================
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
        : "ABRA E FAÇA LOGIN COM SUA CONTA VIP NO PAINEL FLUSHTIME PARA LIBERAR O GERADOR";
    } else if (!res.ft_auth_allowed) {
      BB.auth.allowed = false;
      BB.auth.reason = "ACESSO EXCLUSIVO PARA CLIENTES VIP FLUSHTIME";
    } else {
      BB.auth.allowed = true;
      BB.auth.user = res.ft_auth_user || "ATIVO";
      BB.auth.reason = "";
    }

    if (!BB.auth.allowed && BB.state.running) {
      BB.stopGenerator("🔒 BLOQUEADO PELO PAINEL");
    }
  };

  BB.updateLockScreen = () => {
    const lockOverlay = document.getElementById("bb-lock-overlay");
    const lockMsg = document.getElementById("bb-lock-msg");
    const userBadge = document.getElementById("bb-user-badge");
    const openLink = document.getElementById("bb-open-ft-link");
    if (!lockOverlay) return;

    if (openLink) {
      const baseFt = (BB.auth.panelUrl || "https://flushtime.com.br").split("?")[0].split("#")[0];
      if (BB.isMobileScript) {
        const retUrl = encodeURIComponent(window.location.href.split("#")[0]);
        openLink.href = `${baseFt}?return_casino=${retUrl}`;
        openLink.target = "_self";
      } else {
        openLink.href = baseFt;
        openLink.target = "_blank";
      }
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

  // =========================================================================
  // INTERFACE MODERNA E MINIMALISTA (CÍRCULO CENTRAL + BARRA 30S + APRENDIZADO)
  // =========================================================================
  const CIRCLE_RADIUS = 68;
  const CIRCLE_CIRCUMFERENCE = 2 * Math.PI * CIRCLE_RADIUS;

  BB.updateStatus = (msg) => {
    const el = document.getElementById("bb-status");
    if (el && el.textContent !== msg) el.textContent = msg;
  };

  BB.renderOrbUI = (remainingSec = 30) => {
    const p = BB.predictor;
    const orbEl = document.getElementById("bb-number-orb");
    const numEl = document.getElementById("bb-orb-num");
    const colorTagEl = document.getElementById("bb-orb-color-tag");
    const secTagEl = document.getElementById("bb-orb-sec-tag");
    const progressEl = document.getElementById("bb-timer-progress");

    if (progressEl) {
      const clamped = Math.min(30, Math.max(0, remainingSec));
      const ratio = BB.state.running ? (clamped / 30) : 0;
      const offset = CIRCLE_CIRCUMFERENCE * (1 - ratio);
      progressEl.style.strokeDasharray = `${CIRCLE_CIRCUMFERENCE}`;
      progressEl.style.strokeDashoffset = `${offset}`;

      if (p.currentColor === "A") progressEl.style.stroke = "#facc15";
      else if (p.currentColor === "B") progressEl.style.stroke = "#ffffff";
      else if (p.currentColor === "P") progressEl.style.stroke = "#38bdf8";
      else progressEl.style.stroke = "#00f0ff";
    }

    if (orbEl) {
      orbEl.classList.remove("A", "P", "B");
      if (BB.state.running && p.currentColor) {
        orbEl.classList.add(p.currentColor);
      }
    }

    if (numEl) {
      if (!BB.state.running || p.currentNum === null) {
        numEl.textContent = "--";
      } else {
        numEl.textContent = String(p.currentNum);
      }
    }

    if (colorTagEl) {
      if (!BB.state.running || !p.currentColor) {
        colorTagEl.textContent = "AGUARDANDO";
      } else if (p.currentColor === "B") {
        colorTagEl.textContent = "BRANCO • 0";
      } else if (p.currentColor === "A") {
        colorTagEl.textContent = p.currentNum % 2 === 0 ? "AMARELO • PAR" : "AMARELO • ÍMPAR";
      } else {
        colorTagEl.textContent = p.currentNum % 2 === 0 ? "PRETO • PAR" : "PRETO • ÍMPAR";
      }
    }

    if (secTagEl) {
      secTagEl.textContent = BB.state.running ? `${Math.ceil(remainingSec)}s` : "30s";
    }
  };

  BB.renderLearningAndMetricsUI = () => {
    const p = BB.predictor;
    const pct = Math.min(100, Math.max(10, Number(p.learningScore) || 10));

    const pctEl = document.getElementById("bb-learn-pct");
    const fillEl = document.getElementById("bb-learn-fill");
    const labelEl = document.getElementById("bb-learn-label");
    if (pctEl) {
      pctEl.textContent = `${pct}%`;
      pctEl.classList.toggle("optimal", pct >= 100);
    }
    if (fillEl) {
      fillEl.style.width = `${pct}%`;
    }
    if (labelEl) {
      labelEl.textContent = pct >= 100 ? "🧠 APRENDIZADO (DESEMPENHO ÓTIMO)" : "🧠 NÍVEL DE APRENDIZADO";
    }

    const exactEl = document.getElementById("bb-stat-exact");
    const colorEl = document.getElementById("bb-stat-color");
    const balanceEl = document.getElementById("bb-stat-balance");

    if (exactEl) exactEl.textContent = String(p.exactHits);
    if (colorEl) colorEl.textContent = String(p.colorHits);

    if (balanceEl) {
      const tot = p.genCounts.total || 1;
      const pctA = Math.round((p.genCounts.A / tot) * 100);
      const pctP = Math.round((p.genCounts.P / tot) * 100);
      const pctB = Math.round((p.genCounts.B / tot) * 100);
      balanceEl.textContent = p.genCounts.total > 0 ? `${pctA}/${pctP}/${pctB}%` : "47/47/6%";
    }
  };

  BB.buildUI = () => {
    const panel = document.createElement("div");
    panel.id = "blitz-bot-panel";

    const recheckBtnHtml = BB.isMobileScript
      ? ""
      : `<button id="bb-recheck-auth-btn" style="background:linear-gradient(180deg,#16a34a,#15803d);color:#fff;padding:8px 12px;border-radius:8px;font-weight:800;font-size:11.5px;border:1px solid #4ade80;cursor:pointer;">↻ JÁ FIZ LOGIN</button>`;

    panel.innerHTML = `
      <div id="blitz-bot-header">
        <div class="bb-header-left">
          <div class="bb-robot-avatar">
            <svg viewBox="0 0 24 24" fill="none" stroke-width="2.2">
              <circle cx="12" cy="12" r="9"/>
              <path d="M12 7v5l3 3"/>
            </svg>
          </div>
          <div class="bb-title-wrap">
            <span class="bb-main-title">Blitz Predictor</span>
            <span class="bb-sub-title">IA 30s <small id="bb-user-badge" style="font-size:9px;color:#4ade80;font-family:Rajdhani,sans-serif;margin-left:4px;"></small></span>
          </div>
        </div>
        <div class="bb-header-controls">
          <button class="bb-win-btn" id="bb-btn-min" title="Minimizar / Expandir">−</button>
          <button class="bb-win-btn" id="bb-btn-close" title="Ocultar / Mostrar">×</button>
        </div>
      </div>

      <div id="blitz-bot-body">
        <div id="bb-lock-overlay" style="position:absolute;inset:0;background:rgba(3,9,20,0.96);backdrop-filter:blur(6px);z-index:50;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:18px;text-align:center;">
          <div style="font-family:Orbitron,sans-serif;font-weight:900;font-size:14px;color:#ef4444;margin-bottom:8px;">ACESSO RESTRITO VIP</div>
          <div id="bb-lock-msg" style="font-size:12px;color:#cbd5e1;line-height:1.4;margin-bottom:14px;font-weight:600;white-space:pre-line;">
            AGUARDANDO PAINEL FLUSHTIME...
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;">
            <a id="bb-open-ft-link" href="https://flushtime.com.br" target="_blank" style="background:linear-gradient(180deg,#0284c7,#0369a1);color:#fff;text-decoration:none;padding:8px 14px;border-radius:8px;font-weight:800;font-size:11.5px;border:1px solid #38bdf8;">
              ABRIR PAINEL FLUSHTIME
            </a>
            ${recheckBtnHtml}
          </div>
        </div>

        <div class="bb-orb-stage">
          <svg class="bb-timer-svg" viewBox="0 0 152 152">
            <circle class="bb-timer-track" cx="76" cy="76" r="${CIRCLE_RADIUS}"></circle>
            <circle class="bb-timer-progress" id="bb-timer-progress" cx="76" cy="76" r="${CIRCLE_RADIUS}"></circle>
          </svg>
          <div class="bb-number-orb" id="bb-number-orb">
            <span class="bb-orb-num" id="bb-orb-num">--</span>
            <span class="bb-orb-color-tag" id="bb-orb-color-tag">AGUARDANDO</span>
            <span class="bb-orb-sec-tag" id="bb-orb-sec-tag">30s</span>
          </div>
        </div>

        <div class="bb-learn-card">
          <div class="bb-learn-top">
            <span id="bb-learn-label">🧠 NÍVEL DE APRENDIZADO</span>
            <span class="bb-learn-pct" id="bb-learn-pct">10%</span>
          </div>
          <div class="bb-learn-track">
            <div class="bb-learn-fill" id="bb-learn-fill"></div>
          </div>
        </div>

        <div class="bb-metrics-row">
          <div class="bb-metric-pill">
            <span>Exatos</span>
            <b id="bb-stat-exact" style="color:#4ade80;">0</b>
          </div>
          <div class="bb-metric-pill">
            <span>Cores</span>
            <b id="bb-stat-color" style="color:#38bdf8;">0</b>
          </div>
          <div class="bb-metric-pill">
            <span>A / P / B</span>
            <b id="bb-stat-balance">47/47/6%</b>
          </div>
        </div>

        <button class="bb-btn-power start" id="bb-power-btn">▶ INICIAR</button>

        <div class="bb-status-line" id="bb-status">CLIQUE EM INICIAR PARA GERAR</div>
      </div>
    `;

    document.body.appendChild(panel);
    BB.makeDraggable(panel, document.getElementById("blitz-bot-header"));
    BB.bindEvents();
    BB.renderOrbUI(30);
    BB.renderLearningAndMetricsUI();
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

  BB.startGenerator = () => {
    if (!BB.auth.allowed) return;
    BB.state.running = true;

    const latestSpins = BB.getLatestRealSpins();
    if (latestSpins.length > 0) {
      BB.predictor.lastProcessedSpinKey = BB.getSpinFingerprint(latestSpins[0]);
    }

    const res = BB.generateNextPrediction(Date.now());
    const colorLabel = res.color === "B" ? "BRANCO" : res.color === "A" ? "AMARELO" : "PRETO";

    const btn = document.getElementById("bb-power-btn");
    if (btn) {
      btn.textContent = "■ PARAR";
      btn.className = "bb-btn-power stop";
    }
    BB.renderOrbUI(30);
    BB.renderLearningAndMetricsUI();
    BB.updateStatus(`GERADO: ${res.num} (${colorLabel}) • PRÓXIMO EM 30s`);
  };

  BB.stopGenerator = (customMsg = "GERADOR PAUSADO") => {
    BB.state.running = false;
    const btn = document.getElementById("bb-power-btn");
    if (btn) {
      btn.textContent = "▶ INICIAR";
      btn.className = "bb-btn-power start";
    }
    BB.renderOrbUI(30);
    BB.updateStatus(customMsg);
  };

  BB.bindEvents = () => {
    const body = document.getElementById("blitz-bot-body");
    const minBtn = document.getElementById("bb-btn-min");
    const closeBtn = document.getElementById("bb-btn-close");
    const powerBtn = document.getElementById("bb-power-btn");
    const recheckAuthBtn = document.getElementById("bb-recheck-auth-btn");

    if (powerBtn) {
      powerBtn.onclick = () => {
        if (!BB.auth.allowed) return;
        if (BB.state.running) BB.stopGenerator("GERADOR PAUSADO");
        else BB.startGenerator();
      };
    }

    if (minBtn) {
      minBtn.onclick = () => {
        if (body.style.display === "none") {
          body.style.display = "flex";
          minBtn.textContent = "−";
        } else {
          body.style.display = "none";
          minBtn.textContent = "+";
        }
      };
    }

    if (closeBtn) {
      closeBtn.onclick = () => {
        body.style.display = body.style.display === "none" ? "flex" : "none";
      };
    }

    if (recheckAuthBtn) {
      recheckAuthBtn.onclick = () => {
        chrome.storage.local.get(["ft_auth_allowed", "ft_auth_user", "ft_auth_url", "ft_auth_last_sync", "ft_auth_expires_at"], (res) => {
          BB.evaluateAuth(res);
          BB.updateLockScreen();
        });
      };
    }
  };

  // =========================================================================
  // LOOP DE 30 SEGUNDOS E INTERAÇÃO CONTÍNUA COM A BLITZ REAL
  // =========================================================================
  BB.startEngine = () => {
    window.postMessage({ type: "BLITZ_REFRESH_600_HISTORY" }, "*");
    BB.directPollLatestRecords();
    setInterval(BB.directPollLatestRecords, 3500);

    const loopTimer = setInterval(() => {
      try {
        if (!chrome.runtime || !chrome.runtime.id) {
          clearInterval(loopTimer);
          return;
        }

        chrome.storage.local.get(["ft_auth_allowed", "ft_auth_user", "ft_auth_url", "ft_auth_last_sync", "ft_auth_expires_at"], (res) => {
          if (chrome.runtime.lastError) return;
          BB.evaluateAuth(res);
          BB.updateLockScreen();
        });

        if (!BB.auth.allowed || !BB.state.running) return;

        // 1. Verifica se saiu uma pedra nova real na Blitz para avaliar e aprender
        const realSpins = BB.getLatestRealSpins();
        if (realSpins.length > 0) {
          const latest = realSpins[0];
          const key = BB.getSpinFingerprint(latest);
          if (key && key !== BB.predictor.lastProcessedSpinKey) {
            BB.predictor.lastProcessedSpinKey = key;
            const feedback = BB.evaluateAgainstRealSpin(latest);
            if (feedback) {
              BB.renderLearningAndMetricsUI();
              BB.updateStatus(feedback.msg);
            }
          }
        }

        // 2. Atualiza a barra circular de 30 segundos e gera novo número ao zerar
        const nowMs = Date.now();
        const elapsedSec = (nowMs - BB.predictor.generatedAtMs) / 1000;
        if (elapsedSec >= 30) {
          const next = BB.generateNextPrediction(nowMs);
          const colorLabel = next.color === "B" ? "BRANCO" : next.color === "A" ? "AMARELO" : "PRETO";
          BB.renderOrbUI(30);
          BB.renderLearningAndMetricsUI();
          BB.updateStatus(`NOVO CICLO 30s: ${next.num} (${colorLabel})`);
        } else {
          BB.renderOrbUI(30 - elapsedSec);
        }
      } catch (e) {
        clearInterval(loopTimer);
      }
    }, 250);
  };

  chrome.storage.local.get([
    "blitzPredictorLearning",
    "ft_auth_allowed", "ft_auth_user", "ft_auth_url", "ft_auth_last_sync", "ft_auth_expires_at"
  ], (res) => {
    BB.loadPredictorState(res.blitzPredictorLearning);
    BB.evaluateAuth(res);
    BB.buildUI();
    BB.updateLockScreen();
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