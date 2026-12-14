(function () {
  if (window.__blitzOfficialHookLoaded) return;
  window.__blitzOfficialHookLoaded = true;

  const normalizeGameRecord = (g) => {
    if (!g || typeof g !== "object") return null;
    if (g.roll === undefined || g.roll === null || g.roll === "") return null;
    const numRoll = Number(g.roll);
    if (isNaN(numRoll) || numRoll < 0 || numRoll > 14) return null;

    const officialIso = g.created_at || g.createdAt || g.rolled_at || g.started_at || g.updated_at || g.updatedAt;
    if (!officialIso) return null;

    const ts = typeof officialIso === "number" ? officialIso : Date.parse(officialIso);
    if (isNaN(ts) || ts < 1700000000000) return null;

    return {
      id: g.id ? String(g.id) : `${ts}_${numRoll}`,
      roll: numRoll,
      color: g.color,
      status: g.status || "complete",
      ts
    };
  };

  const deepCollectRecords = (node, acc, depth = 0) => {
    if (!node || depth > 5 || acc.length > 700) return;
    if (Array.isArray(node)) {
      for (let i = 0; i < node.length; i++) {
        deepCollectRecords(node[i], acc, depth + 1);
      }
      return;
    }
    if (typeof node === "object") {
      const rec = normalizeGameRecord(node);
      if (rec) acc.push(rec);
      for (const k of Object.keys(node)) {
        const v = node[k];
        if (v && typeof v === "object") {
          deepCollectRecords(v, acc, depth + 1);
        }
      }
    }
  };

  // Captura payload oficial de estatísticas/padrões da Blitz (ex.: 3000 rodadas, Role desde, Número percentual)
  const extractOfficialPatternsPayload = (json, urlStr = "") => {
    if (!json || typeof json !== "object") return null;
    const uLower = String(urlStr || "").toLowerCase();
    const isPatternEndpoint = uLower.includes("pattern") || uLower.includes("stat") || uLower.includes("history-v2") || uLower.includes("analytics");

    const parseNode = (obj, depth = 0) => {
      if (!obj || typeof obj !== "object" || depth > 4) return null;

      // Verifica se possui distribuição por cores ou números (0..14)
      const colorsObj = obj.colors || obj.color_percentages || obj.colorPercentages || obj.colorStats || null;
      const rollsArr = Array.isArray(obj.rolls) ? obj.rolls : (Array.isArray(obj.numbers) ? obj.numbers : (Array.isArray(obj.items) ? obj.items : null));

      if (colorsObj || rollsArr || isPatternEndpoint) {
        const out = {
          source: "api",
          updatedAt: Date.now(),
          sampleSize: Number(obj.total || obj.count || obj.rounds || 3000) || 3000,
          colorPct: null,
          parityPct: null,
          highLowPct: null,
          roleDesde: {},
          numberPct: {}
        };

        if (colorsObj && typeof colorsObj === "object") {
          const bVal = Number(colorsObj.white ?? colorsObj.B ?? colorsObj[0]);
          const pVal = Number(colorsObj.black ?? colorsObj.P ?? colorsObj[2]);
          const aVal = Number(colorsObj.red ?? colorsObj.yellow ?? colorsObj.A ?? colorsObj[1]);
          if (!isNaN(bVal) && !isNaN(pVal) && !isNaN(aVal)) {
            out.colorPct = { B: bVal, P: pVal, A: aVal };
          }
        }

        if (obj.even !== undefined && obj.odd !== undefined) {
          const ev = Number(obj.even);
          const od = Number(obj.odd);
          if (!isNaN(ev) && !isNaN(od)) out.parityPct = { even: ev, odd: od };
        }

        if (Array.isArray(rollsArr) && rollsArr.length >= 15) {
          let validNums = 0;
          rollsArr.forEach((item) => {
            if (!item || typeof item !== "object") return;
            const n = Number(item.roll ?? item.number ?? item.num);
            if (!isNaN(n) && n >= 0 && n <= 14) {
              validNums++;
              const pct = Number(item.percentage ?? item.pct ?? item.percent);
              const since = Number(item.since ?? item.delay ?? item.rolls_since ?? item.roleDesde);
              if (!isNaN(pct)) out.numberPct[n] = pct;
              if (!isNaN(since)) out.roleDesde[n] = since;
            }
          });
          if (validNums >= 10) return out;
        }

        if (out.colorPct) return out;
      }

      for (const k of Object.keys(obj)) {
        const v = obj[k];
        if (v && typeof v === "object" && !Array.isArray(v)) {
          const nested = parseNode(v, depth + 1);
          if (nested) return nested;
        }
      }
      return null;
    };

    return parseNode(json, 0);
  };

  // Lê os dados diretamente do DOM da aba PADRÕES da Blitz quando o modal estiver aberto
  const scanBlitzPatternsDom = () => {
    const container = document.querySelector(".patterns_container, [class*='patterns_container']");
    if (!container) return;

    const parseBrFloat = (txt) => {
      if (!txt) return NaN;
      const cleaned = String(txt).replace("%", "").replace(/\s+/g, "").replace(",", ".");
      return parseFloat(cleaned);
    };

    // 1. Gráfico de cores (Branco, Preto, Amarelo) nos ticks do Recharts
    const ticks = Array.from(container.querySelectorAll(".recharts-cartesian-axis-tick text"));
    const colorPcts = ticks
      .map(t => parseBrFloat(t.textContent))
      .filter(v => !isNaN(v) && v >= 0 && v <= 100);

    // 2. Barras Chance/Par e Alto/Baixo
    let evenPct = NaN, oddPct = NaN, highPct = NaN, lowPct = NaN;
    const barContainers = Array.from(container.querySelectorAll(".chart_bar_container, [class*='chart_bar_container']"));
    barContainers.forEach(bc => {
      const titleEl = bc.querySelector("[class*='chart_bar_title']");
      const valEl = bc.querySelector("[class*='chart_bar_value']");
      if (!titleEl || !valEl) return;
      const label = (titleEl.textContent || "").toLowerCase();
      const val = parseBrFloat(valEl.textContent);
      if (isNaN(val)) return;
      if (label.includes("par")) evenPct = val;
      else if (label.includes("impar") || label.includes("ímpar")) oddPct = val;
      else if (label.includes("alto")) highPct = val;
      else if (label.includes("baixo")) lowPct = val;
    });

    // 3. Blocos "Role desde" e "Número percentual"
    const roleDesde = {};
    const numberPct = {};
    const rollSections = Array.from(container.querySelectorAll(".roll, [class*='roll__']"));
    rollSections.forEach(sec => {
      const prevTitle = sec.previousElementSibling ? (sec.previousElementSibling.textContent || "").toLowerCase() : "";
      const isPercentSection = prevTitle.includes("percentual") || (sec.textContent || "").includes("%");
      const items = Array.from(sec.querySelectorAll(".roll_container, [class*='roll_container']"));
      items.forEach(item => {
        const sq = item.querySelector(".roll_square, [class*='roll_square']");
        const pEl = item.querySelector("p");
        if (!sq || !pEl) return;
        const num = Number((sq.textContent || "").trim());
        if (isNaN(num) || num < 0 || num > 14) return;
        const rawVal = (pEl.textContent || "").trim();
        if (isPercentSection || rawVal.includes("%")) {
          const pct = parseBrFloat(rawVal);
          if (!isNaN(pct)) numberPct[num] = pct;
        } else {
          const since = parseInt(rawVal, 10);
          if (!isNaN(since)) roleDesde[num] = since;
        }
      });
    });

    if (colorPcts.length >= 3 || Object.keys(numberPct).length >= 10 || Object.keys(roleDesde).length >= 10) {
      const payload = {
        source: "dom_patterns",
        updatedAt: Date.now(),
        sampleSize: 3000,
        colorPct: colorPcts.length >= 3 ? { B: colorPcts[0], P: colorPcts[1], A: colorPcts[2] } : null,
        parityPct: (!isNaN(evenPct) && !isNaN(oddPct)) ? { even: evenPct, odd: oddPct } : null,
        highLowPct: (!isNaN(highPct) && !isNaN(lowPct)) ? { high: highPct, low: lowPct } : null,
        roleDesde,
        numberPct
      };
      window.postMessage({ type: "BLITZ_OFFICIAL_PATTERNS_SYNC", patterns: payload }, "*");
    }
  };

  const extractGamesArrayFromProps = (obj, depth = 0) => {
    if (!obj || typeof obj !== "object" || depth > 5) return null;

    if (Array.isArray(obj) && obj.length > 0) {
      const first = obj[0];
      if (first && typeof first === "object" && ("roll" in first) && ("created_at" in first || "updated_at" in first)) {
        return obj;
      }
    }

    for (const k of Object.keys(obj)) {
      if (k === "children" || k === "_owner" || k === "stateNode") continue;
      const val = obj[k];
      if (Array.isArray(val) && val.length > 0) {
        const first = val[0];
        if (first && typeof first === "object" && ("roll" in first) && ("created_at" in first || "updated_at" in first)) {
          return val;
        }
      } else if (val && typeof val === "object" && depth < 3) {
        const found = extractGamesArrayFromProps(val, depth + 1);
        if (found) return found;
      }
    }
    return null;
  };

  const origFetch = window.fetch;
  window.fetch = async function (...args) {
    const reqUrl = typeof args[0] === "string" ? args[0] : (args[0]?.url || "");
    const resp = await origFetch.apply(this, args);
    try {
      resp.clone().json().then((json) => {
        const found = [];
        deepCollectRecords(json, found);
        if (found.length > 0) {
          window.postMessage({ type: "BLITZ_OFFICIAL_HISTORY_LIST", records: found }, "*");
        }
        const patternsData = extractOfficialPatternsPayload(json, reqUrl);
        if (patternsData) {
          window.postMessage({ type: "BLITZ_OFFICIAL_PATTERNS_SYNC", patterns: patternsData }, "*");
        }
      }).catch(() => {});
    } catch (e) {}
    return resp;
  };

  let isFetching600 = false;
  async function fetchInitial600History() {
    if (isFetching600) return;
    isFetching600 = true;

    try {
      const collectedMap = new Map();
      const addBatch = (json) => {
        const batch = [];
        deepCollectRecords(json, batch);
        let newCount = 0;
        batch.forEach(item => {
          if (!collectedMap.has(item.id)) {
            collectedMap.set(item.id, item);
            newCount++;
          }
        });
        return newCount;
      };

      const directUrls = [
        "/api/singleplayer-originals/originals/roulette_games/recent/history/1?limit=600",
        "/api/roulette_games/recent/history?limit=600"
      ];

      for (const u of directUrls) {
        try {
          const r = await origFetch(u);
          if (r.ok) {
            const j = await r.json();
            addBatch(j);
            if (collectedMap.size >= 550) break;
          }
        } catch (e) {}
      }

      if (collectedMap.size < 600) {
        let emptyStreak = 0;
        for (let page = 1; page <= 35; page++) {
          if (collectedMap.size >= 600) break;
          const pageUrls = [
            `/api/singleplayer-originals/originals/roulette_games/recent/history/${page}`,
            `/api/roulette_games/recent/history?page=${page}`
          ];

          let addedThisPage = 0;
          for (const pUrl of pageUrls) {
            try {
              const r = await origFetch(pUrl);
              if (r.ok) {
                const j = await r.json();
                addedThisPage += addBatch(j);
                if (addedThisPage > 0) break;
              }
            } catch (e) {}
          }

          if (collectedMap.size > 0) {
            window.postMessage({
              type: "BLITZ_OFFICIAL_HISTORY_LIST",
              records: Array.from(collectedMap.values()).slice(0, 600)
            }, "*");
          }

          if (addedThisPage === 0) {
            emptyStreak++;
            if (emptyStreak >= 3) break;
          } else {
            emptyStreak = 0;
          }
          await new Promise(res => setTimeout(res, 160));
        }
      }

      if (collectedMap.size > 0) {
        window.postMessage({
          type: "BLITZ_OFFICIAL_HISTORY_LIST",
          records: Array.from(collectedMap.values()).slice(0, 600)
        }, "*");
      }
    } finally {
      isFetching600 = false;
    }
  }

  async function pollLatestApiPage() {
    if (isFetching600) return;
    const urls = [
      "/api/singleplayer-originals/originals/roulette_games/recent/history/1",
      "/api/roulette_games/recent/history?page=1"
    ];
    for (const u of urls) {
      try {
        const r = await origFetch(u);
        if (r.ok) {
          const j = await r.json();
          const batch = [];
          deepCollectRecords(j, batch);
          if (batch.length > 0) {
            window.postMessage({ type: "BLITZ_OFFICIAL_HISTORY_LIST", records: batch }, "*");
            break;
          }
        }
      } catch (e) {}
    }
  }

  window.addEventListener("message", (event) => {
    if (event && event.data && event.data.type === "BLITZ_REFRESH_600_HISTORY") {
      fetchInitial600History();
    }
  });

  setTimeout(fetchInitial600History, 800);
  setInterval(pollLatestApiPage, 7000);
  setInterval(scanBlitzPatternsDom, 1200);

  const scanReactHistoryBar = () => {
    const entryEl = document.querySelector(".roulette-previous .entries.main .entry");
    if (!entryEl) return;

    const fKey = Object.keys(entryEl).find(k => k.startsWith("__reactFiber$") || k.startsWith("__reactProps$"));
    if (!fKey) return;

    let node = entryEl[fKey];
    let hops = 0;
    let gamesList = null;

    while (node && hops < 12 && !gamesList) {
      if (node.memoizedProps) {
        gamesList = extractGamesArrayFromProps(node.memoizedProps);
      }
      if (!gamesList && node.memoizedState) {
        gamesList = extractGamesArrayFromProps(node.memoizedState);
      }
      node = node.return;
      hops++;
    }

    if (Array.isArray(gamesList) && gamesList.length > 0) {
      const cleanRecords = gamesList
        .map(normalizeGameRecord)
        .filter(Boolean);

      if (cleanRecords.length > 0) {
        window.postMessage({
          type: "BLITZ_OFFICIAL_HISTORY_LIST",
          records: cleanRecords
        }, "*");
      }
    }
  };

  setInterval(scanReactHistoryBar, 500);
})();