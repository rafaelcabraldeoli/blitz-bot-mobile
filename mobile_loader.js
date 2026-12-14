(async function () {
  if (window.__bbMobileLoading) return;
  window.__bbMobileLoading = true;
  window.__bbMobileLoaded = true;

  const BASE_URL = "https://rafaelcabraldeoli.github.io/blitz-bot-mobile";
  const cacheBust = "?v=" + Date.now();

  // 1. Injeta o CSS
  if (!document.getElementById("bb-mobile-css")) {
    const link = document.createElement("link");
    link.id = "bb-mobile-css";
    link.rel = "stylesheet";
    link.href = BASE_URL + "/style.css" + cacheBust;
    document.head.appendChild(link);
  }

  // 2. Carrega cada script em ordem estrita (aguardando terminar antes do próximo)
  const loadScriptSequential = (file) => new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = BASE_URL + "/" + file + cacheBust;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });

  const files = [
    "blitz_hook.js",
    "ias.js",
    "algoritmo.js",
    "algoritmo2.js",
    "bot.js"
  ];

  for (const f of files) {
    await loadScriptSequential(f);
  }

  window.__bbMobileLoading = false;
})();