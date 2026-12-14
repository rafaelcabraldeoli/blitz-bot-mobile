(async function () {
  if (window.__bbMobileLoading) return;
  window.__bbMobileLoading = true;
  window.__bbMobileLoaded = true;

  const BASE_URL = "https://rafaelcabraldeoli.github.io/blitz-bot-mobile";
  const cacheBust = "?v=" + Date.now();

  const showToast = (msg, isError = false) => {
    let el = document.getElementById("bb-loader-toast");
    if (!el) {
      el = document.createElement("div");
      el.id = "bb-loader-toast";
      el.style.cssText = [
        "position:fixed",
        "top:14px",
        "left:50%",
        "transform:translateX(-50%)",
        "z-index:2147483647",
        "padding:10px 16px",
        "border-radius:10px",
        "font-family:sans-serif",
        "font-weight:800",
        "font-size:12px",
        "color:#fff",
        "text-align:center",
        "max-width:92vw",
        "box-shadow:0 6px 20px rgba(0,0,0,0.8)"
      ].join(";");
      document.body.appendChild(el);
    }
    el.style.background = isError ? "#991b1b" : "#065f46";
    el.style.border = isError ? "1.5px solid #f87171" : "1.5px solid #34d399";
    el.textContent = msg;
    if (!isError) {
      setTimeout(() => { if (el) el.remove(); }, 3500);
    }
  };

  try {
    showToast("⏳ Carregando Blitz Bot Pro...");

    // 1. Injeta o CSS via fetch para garantir aplicação imediata no Safari iOS
    const cssResp = await fetch(BASE_URL + "/style.css" + cacheBust, { cache: "no-store" });
    if (cssResp.ok) {
      const cssText = await cssResp.text();
      let styleTag = document.getElementById("bb-mobile-style");
      if (!styleTag) {
        styleTag = document.createElement("style");
        styleTag.id = "bb-mobile-style";
        document.head.appendChild(styleTag);
      }
      styleTag.textContent = cssText;
    }

    // 2. Baixa e executa os 5 scripts na ordem obrigatória
    const files = [
      "blitz_hook.js",
      "ias.js",
      "algoritmo.js",
      "algoritmo2.js",
      "bot.js"
    ];

    for (const file of files) {
      const resp = await fetch(BASE_URL + "/" + file + cacheBust, { cache: "no-store" });
      if (!resp.ok) {
        throw new Error(`Arquivo não encontrado no GitHub: ${file} (HTTP ${resp.status})`);
      }
      const code = await resp.text();
      try {
        (0, eval)(code);
      } catch (syntaxErr) {
        throw new Error(`Erro de código dentro de ${file}: ${syntaxErr.message}`);
      }
    }

    // 3. Verifica se os módulos principais foram inicializados na página da Blitz
    if (window.BlitzBot && window.BlitzBot.active) {
      const okAlgo1 = typeof window.BlitzBot.generateSyncedAlgoPrediction === "function";
      const okAlgo2 = typeof window.BlitzBot.generateSyncedAlgo2Prediction === "function";
      if (!okAlgo1 || !okAlgo2) {
        throw new Error(`Módulos incompletos (ALGO1: ${okAlgo1}, ALGO2: ${okAlgo2})`);
      }
      showToast("✅ Blitz Bot + ALGO 1 & 2 carregados!");
    } else {
      const toast = document.getElementById("bb-loader-toast");
      if (toast) toast.remove();
    }
  } catch (err) {
    showToast("❌ FALHA: " + err.message, true);
  } finally {
    window.__bbMobileLoading = false;
  }
})();