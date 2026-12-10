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
    const resp = await origFetch.apply(this, args);
    try {
      resp.clone().json().then((json) => {
        const found = [];
        deepCollectRecords(json, found);
        if (found.length > 0) {
          window.postMessage({ type: "BLITZ_OFFICIAL_HISTORY_LIST", records: found }, "*");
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