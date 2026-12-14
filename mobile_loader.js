(async function () {
  if (window.__bbMobileLoading) return;
  window.__bbMobileLoading = true;
  window.__bbMobileLoaded = true;

  const BASE = "https://rafaelcabraldeoli.github.io/blitz-bot-mobile";
  const v = "?v=" + Date.now();

  if (!document.getElementById("bb-mobile-style")) {
    const css = document.createElement("link");
    css.id = "bb-mobile-style";
    css.rel = "stylesheet";
    css.href = BASE + "/style.css" + v;
    document.head.appendChild(css);
  }

  const loadInOrder = (file) => new Promise((resolve) => {
    const s = document.createElement("script");
    s.src = BASE + "/" + file + v;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });

  for (const f of ["blitz_hook.js", "ias.js", "algoritmo.js", "algoritmo2.js", "bot.js"]) {
    await loadInOrder(f);
  }

  window.__bbMobileLoading = false;
})();