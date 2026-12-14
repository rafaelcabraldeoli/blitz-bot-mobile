(function () {
  const BB = window.BlitzBot;
  if (!BB || !BB.active) return;

  const ALGO_CIRCLE_RADIUS = 30;
  const ALGO_CIRCLE_CIRCUMFERENCE = 2 * Math.PI * ALGO_CIRCLE_RADIUS;

  // Percentuais de referência observados nos padrões da Blitz Double (3.000 rodadas)
  const REFERENCE_PCT = {
    0: 6.30,
    1: 7.30, 2: 6.17, 3: 6.70, 4: 6.30, 5: 5.93, 6: 7.30, 7: 7.00,
    8: 6.63, 9: 6.97, 10: 7.23, 11: 6.20, 12: 6.70, 13: 6.40, 14: 6.70
  };

  // Mapeamento determinístico: 0 = Branco (B), 1..7 = Amarelo (A), 8..14 = Preto (P)
  BB.getStrictColorFromNumber = (roll) => {
    const n = Number(roll);
    if (isNaN(n) || n < 0 || n > 14) return "";
    if (n === 0) return "B";
    if (n >= 1 && n <= 7) return "A";
    return "P";
  };

  // Verifica em tempo real se a opção "Cobrir no Branco ao entrar na Cor" está ativa
  BB.isCoverWhiteEnabled = () => {
    const chk = document.getElementById("bb-cover-white");
    if (chk) return !!chk.checked;
    return !!BB.state.coverWhite;
  };

  BB.algoritmo = {
    currentNum: null,
    currentColor: "",
    cycleStartMs: 0,
    awaitingRealResult: false,
    generatedAfterSpinKey: "",
    lastEvaluatedSpinKey: "",
    pendingEntryForBot: false,
    betExecutedForCurrentSignal: false,
    lastHypothesis: "REALTIME_PATTERNS",
    lastFeatures: null,

    // Espelho oficial da aba PADRÕES da Blitz/Blaze (quando sincronizado via API ou DOM)
    officialPatterns: null,

    // Estatísticas combinadas (espelho oficial da aba PADRÕES + atualização por giro real)
    realtimeStats: {
      sampleSize: 0,
      colorPct: { B: 6.30, P: 46.73, A: 46.97 },
      parityPct: { even: 47.00, odd: 46.70 },
      highLowPct: { high: 6.47, low: 6.30 },
      roleDesde: {},
      numberPct: {},
      syncedWithBlitz: false
    },

    genStats: { A: 0, P: 0, B: 0, even: 0, odd: 0, total: 0 },

    exactHits: 0,
    colorHits: 0,
    misses: 0,
    totalEvaluated: 0,
    efficacy: 10,

    hypothesisWeights: {
      PARALLEL_BALANCE: 1.25,
      PARITY_EQUILIBRIUM: 1.15,
      ROLE_DESDE_DELAY: 1.20,
      TEMPORAL_HARMONIC: 1.15
    },
    learnedDeltas: {},
    learnedNumberBoost: {},
    reasoningLog: "Aguardando iniciar para sincronizar com o próximo giro..."
  };

  BB.getAlgoMaxGale = () => {
    const v = parseInt(BB.state.algoMaxGale, 10);
    if (isNaN(v)) return 1;
    return Math.min(5, Math.max(0, v));
  };

  BB.isAlgoAllowedToBet = () => {
    if (!BB.state.algoMode) return false;
    if (BB.state.algoForcePlay) return true;
    return (Number(BB.algoritmo.efficacy) || 10) >= 96;
  };

  // Aplica e persiste o espelho oficial vindo da aba PADRÕES da Blitz/Blaze
  BB.applyOfficialBlitzPatterns = (patternsPayload) => {
    if (!patternsPayload || typeof patternsPayload !== "object") return;
    const A = BB.algoritmo;
    const prev = A.officialPatterns || {};

    A.officialPatterns = {
      source: patternsPayload.source || prev.source || "blitz",
      updatedAt: Date.now(),
      sampleSize: Number(patternsPayload.sampleSize) || prev.sampleSize || 3000,
      colorPct: patternsPayload.colorPct || prev.colorPct || null,
      parityPct: patternsPayload.parityPct || prev.parityPct || null,
      highLowPct: patternsPayload.highLowPct || prev.highLowPct || null,
      roleDesde: { ...(prev.roleDesde || {}), ...(patternsPayload.roleDesde || {}) },
      numberPct: { ...(prev.numberPct || {}), ...(patternsPayload.numberPct || {}) }
    };

    try {
      localStorage.setItem("blitzOfficialPatternsMirror", JSON.stringify(A.officialPatterns));
    } catch (e) {}

    const hist = typeof BB.getStampedHistory === "function" ? BB.getStampedHistory() : [];
    BB.computeRealtimeBlitzPatterns(hist);
    BB.renderAlgoritmoCardUI();
  };

  // Calcula em paridade com a aba PADRÕES da Blitz (espelho oficial + ajuste pelos últimos giros)
  BB.computeRealtimeBlitzPatterns = (historyNewestFirst) => {
    const A = BB.algoritmo;
    const sample = Array.isArray(historyNewestFirst) ? historyNewestFirst.slice(0, 600) : [];
    const total = sample.length;
    const counts = {};
    const roleDesde = {};
    const numberPct = {};

    for (let i = 0; i <= 14; i++) {
      counts[i] = 0;
      roleDesde[i] = total;
      numberPct[i] = REFERENCE_PCT[i] || 6.66;
    }

    let cA = 0, cP = 0, cB = 0;
    let cEven = 0, cOdd = 0;
    let cHigh = 0, cLow = 0;
    const seenFirst = new Set();

    for (let idx = 0; idx < total; idx++) {
      const sp = sample[idx];
      const n = Number(sp.num);
      if (isNaN(n) || n < 0 || n > 14) continue;

      counts[n]++;
      if (!seenFirst.has(n)) {
        seenFirst.add(n);
        roleDesde[n] = idx;
      }

      if (n === 0) {
        cB++;
      } else if (n >= 1 && n <= 7) {
        cA++;
        cLow++;
      } else {
        cP++;
        cHigh++;
      }

      if (n !== 0) {
        if (n % 2 === 0) cEven++;
        else cOdd++;
      }
    }

    if (total > 0) {
      for (let i = 0; i <= 14; i++) {
        numberPct[i] = Math.round(((counts[i] / total) * 100) * 100) / 100;
      }
    }

    const mirror = A.officialPatterns;
    const hasFreshMirror = !!(mirror && mirror.colorPct && (Date.now() - (mirror.updatedAt || 0)) < 3600000);

    let finalColorPct = total > 0
      ? {
          B: Math.round(((cB / total) * 100) * 100) / 100,
          P: Math.round(((cP / total) * 100) * 100) / 100,
          A: Math.round(((cA / total) * 100) * 100) / 100
        }
      : { B: 6.30, P: 46.73, A: 46.97 };

    let finalParityPct = total > 0
      ? {
          even: Math.round(((cEven / total) * 100) * 100) / 100,
          odd: Math.round(((cOdd / total) * 100) * 100) / 100
        }
      : { even: 47.00, odd: 46.70 };

    let finalHighLowPct = total > 0
      ? {
          high: Math.round(((cHigh / (7 * total)) * 100) * 100) / 100,
          low: Math.round(((cLow / (7 * total)) * 100) * 100) / 100
        }
      : { high: 6.47, low: 6.30 };

    let finalSampleSize = total;

    if (hasFreshMirror) {
      finalColorPct = {
        B: Number(mirror.colorPct.B) || finalColorPct.B,
        P: Number(mirror.colorPct.P) || finalColorPct.P,
        A: Number(mirror.colorPct.A) || finalColorPct.A
      };
      if (mirror.parityPct) {
        finalParityPct = {
          even: Number(mirror.parityPct.even) || finalParityPct.even,
          odd: Number(mirror.parityPct.odd) || finalParityPct.odd
        };
      }
      if (mirror.highLowPct) {
        finalHighLowPct = {
          high: Number(mirror.highLowPct.high) || finalHighLowPct.high,
          low: Number(mirror.highLowPct.low) || finalHighLowPct.low
        };
      }
      if (mirror.roleDesde) {
        for (let i = 0; i <= 14; i++) {
          if (mirror.roleDesde[i] !== undefined) roleDesde[i] = Number(mirror.roleDesde[i]);
        }
      }
      if (mirror.numberPct) {
        for (let i = 0; i <= 14; i++) {
          if (mirror.numberPct[i] !== undefined) numberPct[i] = Number(mirror.numberPct[i]);
        }
      }
      finalSampleSize = Number(mirror.sampleSize) || 3000;
    }

    const stats = {
      sampleSize: finalSampleSize,
      colorPct: finalColorPct,
      parityPct: finalParityPct,
      highLowPct: finalHighLowPct,
      roleDesde,
      numberPct,
      syncedWithBlitz: hasFreshMirror
    };

    A.realtimeStats = stats;
    return stats;
  };

  BB.computeAlgoTimestampSeed = (tsMs, roundIndex = 0) => {
    const d = new Date(tsMs);
    const h = d.getHours();
    const m = d.getMinutes();
    const s = d.getSeconds();

    let x = ((h + 1) * 73856093) ^ ((m + 1) * 19349663) ^ ((s + 1) * 83492791) ^ ((roundIndex + 1) * 2654435761);
    x = Math.imul(x ^ (x >>> 15), 2246822507);
    x = Math.imul(x ^ (x >>> 13), 3266489909);
    const u01 = ((x ^ (x >>> 16)) >>> 0) / 4294967296;

    return { h, m, s, u01 };
  };

  BB.generateSyncedAlgoPrediction = (historyNewestFirst = [], forceNew = false) => {
    const A = BB.algoritmo;
    const allowWhiteSignal = BB.isCoverWhiteEnabled();

    // Se o usuário desmarcou "Cobrir no Branco" e o sinal atual era Branco (0), força troca para Cor
    if (!allowWhiteSignal && (A.currentColor === "B" || A.currentNum === 0)) {
      forceNew = true;
    }

    if (!forceNew && A.awaitingRealResult && A.currentNum !== null) {
      return { num: A.currentNum, color: A.currentColor };
    }

    const nowMs = Date.now();
    const latestSpin = Array.isArray(historyNewestFirst) && historyNewestFirst.length > 0 ? historyNewestFirst[0] : null;
    const latestKey = latestSpin && typeof BB.getSpinFingerprint === "function" ? BB.getSpinFingerprint(latestSpin) : "";

    const alignedStartMs = (latestSpin && latestSpin.ts > 0 && Math.abs(nowMs - latestSpin.ts) < 28000)
      ? latestSpin.ts
      : nowMs;

    const temp = BB.computeAlgoTimestampSeed(nowMs, A.totalEvaluated);
    const rt = BB.computeRealtimeBlitzPatterns(historyNewestFirst);
    const hw = A.hypothesisWeights;

    const hypSorted = Object.entries(hw).sort((a, b) => b[1] - a[1]);
    const activeHyp = hypSorted[0][0];
    A.lastHypothesis = activeHyp;

    const genTot = A.genStats.total;
    const genWhitePct = genTot > 0 ? (A.genStats.B / genTot) : 0.063;
    const realWhitePct = rt.sampleSize > 0 ? (rt.colorPct.B / 100) : 0.063;
    const whiteDelayFactor = rt.sampleSize > 0 ? Math.min(0.03, ((rt.roleDesde[0] || 0) / 14) * 0.015) : 0;

    let whiteProb = allowWhiteSignal
      ? (0.063 + ((0.063 - genWhitePct) * 0.35) + ((0.063 - realWhitePct) * 0.30) + whiteDelayFactor)
      : 0;
    if (allowWhiteSignal) {
      whiteProb = Math.min(0.10, Math.max(0.02, whiteProb));
    }

    const colorRoll = ((temp.u01 * 0.72) + (Math.random() * 0.28)) % 1;
    let chosenColor = "A";

    if (allowWhiteSignal && colorRoll < whiteProb && genTot >= 4) {
      chosenColor = "B";
    } else {
      const genYellowRatio = genTot > 0 ? (A.genStats.A / genTot) : 0.4697;
      const genBlackRatio = genTot > 0 ? (A.genStats.P / genTot) : 0.4673;
      const genDiffAP = genYellowRatio - genBlackRatio;

      const realYellowRatio = (rt.colorPct.A || 46.97) / 100;
      const realBlackRatio = (rt.colorPct.P || 46.73) / 100;
      const realDiffAP = realYellowRatio - realBlackRatio;

      const yellowThreshold = 0.50 - (genDiffAP * 0.75 * hw.PARALLEL_BALANCE) - (realDiffAP * 0.45 * hw.PARALLEL_BALANCE);
      const timeMix = (((temp.h * 19 + temp.m * 37 + temp.s * 13) % 100) / 100);
      const apRoll = (timeMix * 0.55) + (Math.random() * 0.45);
      chosenColor = apRoll < yellowThreshold ? "A" : "P";
    }

    if (chosenColor === "B" && allowWhiteSignal) {
      A.genStats.B++;
      A.genStats.even++;
      A.genStats.total++;
      A.currentNum = 0;
      A.currentColor = "B";
      A.cycleStartMs = alignedStartMs;
      A.awaitingRealResult = true;
      A.generatedAfterSpinKey = latestKey;
      A.pendingEntryForBot = true;
      A.betExecutedForCurrentSignal = false;
      A.lastFeatures = { h: temp.h, m: temp.m, s: temp.s, parity: "EVEN", delta: 0, num: 0, color: "B" };
      A.reasoningLog = `⚪ Sinal: Branco 0 (${rt.colorPct.B}% Blitz • atraso ${rt.roleDesde[0] || 0})`;
      BB.saveAlgoritmoState();
      BB.renderAlgoritmoCardUI();
      return { num: 0, color: "B" };
    }

    const candidates = chosenColor === "A" ? [1, 2, 3, 4, 5, 6, 7] : [8, 9, 10, 11, 12, 13, 14];
    const genEvenRatio = genTot > 0 ? (A.genStats.even / genTot) : 0.50;
    const realEvenAhead = (rt.parityPct.even || 47.0) > (rt.parityPct.odd || 46.7);
    const preferEven = genEvenRatio < 0.50 && !realEvenAhead;

    const lastRealNum = latestSpin ? Number(latestSpin.num) : ((temp.m + temp.s) % 15);
    const lastRealEven = (lastRealNum % 2 === 0);

    let bestNum = candidates[0];
    let bestScore = -Infinity;
    let chosenDelta = 0;

    candidates.forEach((cand) => {
      const isEven = (cand % 2 === 0);
      let score = 0;

      if (isEven === preferEven) {
        score += 2.1 * hw.PARITY_EQUILIBRIUM;
      }
      if (isEven !== lastRealEven) {
        score += 0.65 * hw.PARITY_EQUILIBRIUM;
      }

      if (rt.sampleSize >= 10) {
        const obsPct = rt.numberPct[cand] ?? 6.66;
        const refPct = REFERENCE_PCT[cand] ?? 6.66;
        const pctDeficit = refPct - obsPct;
        const delayRounds = Math.min(250, Number(rt.roleDesde[cand]) || 0);
        score += ((pctDeficit * 0.45) + (delayRounds * 0.015)) * hw.ROLE_DESDE_DELAY;
      }

      const timeSignal = ((temp.h * 5) + (temp.m * 11) + (temp.s * 17) + cand) % 14;
      const harmonic = 1 - (Math.abs(timeSignal - cand) / 14);
      score += harmonic * 2.3 * hw.TEMPORAL_HARMONIC;

      const delta = cand - lastRealNum;
      score += (Number(A.learnedDeltas[String(delta)]) || 0) * 1.3;
      score += (Number(A.learnedNumberBoost[String(cand)]) || 0) * 0.8;

      const microVar = (((temp.s * 7 + cand * 23 + temp.m * 3) % 31) / 31) * 1.05 + (Math.random() * 0.5);
      score += microVar;

      if (score > bestScore) {
        bestScore = score;
        bestNum = cand;
        chosenDelta = delta;
      }
    });

    const strictColor = BB.getStrictColorFromNumber(bestNum) || chosenColor;

    A.genStats[strictColor]++;
    if (bestNum % 2 === 0) A.genStats.even++;
    else A.genStats.odd++;
    A.genStats.total++;

    A.currentNum = bestNum;
    A.currentColor = strictColor;
    A.cycleStartMs = alignedStartMs;
    A.awaitingRealResult = true;
    A.generatedAfterSpinKey = latestKey;
    A.pendingEntryForBot = true;
    A.betExecutedForCurrentSignal = false;
    A.lastFeatures = {
      h: temp.h,
      m: temp.m,
      s: temp.s,
      parity: bestNum % 2 === 0 ? "EVEN" : "ODD",
      delta: chosenDelta,
      num: bestNum,
      color: strictColor
    };

    const cLabel = strictColor === "A" ? "Amarelo" : "Preto";
    const obsNumPct = rt.numberPct[bestNum] !== undefined ? `${rt.numberPct[bestNum]}%` : "-";
    const delayNum = rt.roleDesde[bestNum] !== undefined ? rt.roleDesde[bestNum] : "-";
    A.reasoningLog = `🧠 Sinal #${bestNum} ${cLabel} (${obsNumPct} • atraso ${delayNum}) [${activeHyp}]`;
    BB.saveAlgoritmoState();
    BB.renderAlgoritmoCardUI();
    return { num: bestNum, color: strictColor };
  };

  // Libera imediatamente o sinal atual para disparo no robô
  BB.armCurrentAlgoSignalForImmediateBet = (historyNewestFirst = []) => {
    const A = BB.algoritmo;
    if (!BB.state.algoMode) return;
    if (A.currentNum === null || !A.currentColor || (!BB.isCoverWhiteEnabled() && A.currentColor === "B")) {
      BB.generateSyncedAlgoPrediction(historyNewestFirst, true);
    } else {
      A.pendingEntryForBot = true;
      A.betExecutedForCurrentSignal = false;
      A.awaitingRealResult = true;
    }
    BB.renderAlgoritmoCardUI();
  };

  BB.onRealBlitzSpinForAlgoritmo = (realSpin, spinKey, historyNewestFirst = [], holdCurrentSignal = false) => {
    const A = BB.algoritmo;
    if (!BB.state.algoMode || !realSpin) return null;

    if (spinKey && spinKey === A.lastEvaluatedSpinKey) return null;
    if (spinKey) A.lastEvaluatedSpinKey = spinKey;

    const realNum = Number(realSpin.num);
    const realColor = BB.getStrictColorFromNumber(realNum) || realSpin.color;
    if (isNaN(realNum) || !realColor) return null;

    // Atualiza incrementalmente o espelho oficial se existir
    if (A.officialPatterns && A.officialPatterns.roleDesde) {
      for (let i = 0; i <= 14; i++) {
        if (i === realNum) A.officialPatterns.roleDesde[i] = 0;
        else if (A.officialPatterns.roleDesde[i] !== undefined) {
          A.officialPatterns.roleDesde[i] = Number(A.officialPatterns.roleDesde[i]) + 1;
        }
      }
    }

    let evalResult = null;

    if (A.awaitingRealResult && A.currentNum !== null && A.currentColor && spinKey !== A.generatedAfterSpinKey) {
      A.awaitingRealResult = false;
      A.totalEvaluated++;

      const predNum = Number(A.currentNum);
      const predColor = BB.getStrictColorFromNumber(predNum) || String(A.currentColor);
      const hyp = A.lastHypothesis || "PARALLEL_BALANCE";

      if (predNum === realNum) {
        A.exactHits++;
        A.colorHits++;
        A.hypothesisWeights[hyp] = Math.min(3.0, (A.hypothesisWeights[hyp] || 1.0) + 0.25);

        if (A.lastFeatures && A.lastFeatures.delta !== undefined) {
          const dKey = String(A.lastFeatures.delta);
          A.learnedDeltas[dKey] = Math.min(4.0, (Number(A.learnedDeltas[dKey]) || 0) + 0.70);
        }
        A.learnedNumberBoost[String(realNum)] = Math.min(3.5, (Number(A.learnedNumberBoost[String(realNum)]) || 0) + 0.50);

        A.efficacy = Math.min(100, Math.round(A.efficacy + 14));
        evalResult = {
          outcome: "EXACT",
          msg: `🎯 CRAVOU #${realNum}! Lógica [${hyp}] validada (${A.efficacy}%)`
        };
      } else if (predColor === realColor) {
        A.colorHits++;
        A.hypothesisWeights[hyp] = Math.min(2.8, (A.hypothesisWeights[hyp] || 1.0) + 0.14);

        const diffNum = realNum - predNum;
        const fixDelta = String((A.lastFeatures?.delta || 0) + diffNum);
        A.learnedDeltas[fixDelta] = Math.min(3.5, (Number(A.learnedDeltas[fixDelta]) || 0) + 0.35);

        if ((predNum % 2) !== (realNum % 2)) {
          A.hypothesisWeights.PARITY_EQUILIBRIUM = Math.max(0.6, A.hypothesisWeights.PARITY_EQUILIBRIUM - 0.06);
        }

        A.efficacy = Math.min(100, Math.round(A.efficacy + 8));
        evalResult = {
          outcome: "COLOR",
          msg: `✅ ACERTOU COR (previu #${predNum}, saiu #${realNum}) • Eficácia ${A.efficacy}%`
        };
      } else {
        A.misses++;
        A.efficacy = Math.max(10, Math.round(A.efficacy - 7));
        A.hypothesisWeights[hyp] = Math.max(0.5, (A.hypothesisWeights[hyp] || 1.0) - 0.18);

        let diagnosis = "";
        const predEven = (predNum % 2 === 0);
        const realEven = (realNum % 2 === 0);

        if (realColor === "B") {
          A.hypothesisWeights.ROLE_DESDE_DELAY = Math.min(2.8, A.hypothesisWeights.ROLE_DESDE_DELAY + 0.18);
          diagnosis = "Branco quebrou ciclo → reforçando atraso";
        } else if (predEven !== realEven) {
          A.hypothesisWeights.PARITY_EQUILIBRIUM = Math.min(2.8, A.hypothesisWeights.PARITY_EQUILIBRIUM + 0.22);
          diagnosis = `Inversão ${predEven ? "Par→Ímpar" : "Ímpar→Par"} → ajustando paridade`;
        } else {
          A.hypothesisWeights.PARALLEL_BALANCE = Math.min(2.8, A.hypothesisWeights.PARALLEL_BALANCE + 0.24);
          A.hypothesisWeights.TEMPORAL_HARMONIC = Math.min(2.8, A.hypothesisWeights.TEMPORAL_HARMONIC + 0.16);
          diagnosis = `Desvio ${predColor}→${realColor} → recalibrando paralelo`;
        }

        evalResult = {
          outcome: "MISS",
          msg: `⚠️ ERROU COR (previu #${predNum}, saiu #${realNum} • ${A.efficacy}%) • ${diagnosis}`
        };
      }
    }

    if (holdCurrentSignal) {
      A.cycleStartMs = Date.now();
      A.awaitingRealResult = true;
      A.generatedAfterSpinKey = spinKey;
      if (evalResult) {
        A.reasoningLog = `${evalResult.msg} • Mantendo sinal #${A.currentNum} no Gale...`;
      }
      BB.saveAlgoritmoState();
      BB.renderAlgoritmoCardUI();
      return evalResult;
    }

    const nextPred = BB.generateSyncedAlgoPrediction(historyNewestFirst, true);
    if (evalResult) {
      A.reasoningLog = `${evalResult.msg} → Próx: #${nextPred.num}`;
      BB.saveAlgoritmoState();
      BB.renderAlgoritmoCardUI();
    }

    return evalResult;
  };

  BB.consumeAlgoritmoEntryIfReady = () => {
    const A = BB.algoritmo;
    if (!BB.isAlgoAllowedToBet()) return null;
    if (A.currentColor === "" || A.currentNum === null) return null;
    if (A.betExecutedForCurrentSignal) return null;

    const strictTarget = BB.getStrictColorFromNumber(A.currentNum) || A.currentColor;
    // Se "Cobrir no Branco" estiver desmarcado, nunca permite entrada direta no Branco
    if (strictTarget === "B" && !BB.isCoverWhiteEnabled()) {
      BB.generateSyncedAlgoPrediction(typeof BB.getStampedHistory === "function" ? BB.getStampedHistory() : [], true);
      return null;
    }

    A.pendingEntryForBot = false;
    A.betExecutedForCurrentSignal = true;
    const cName = strictTarget === "B" ? "Branco" : strictTarget === "A" ? "Amarelo" : "Preto";
    return {
      target: strictTarget,
      num: A.currentNum,
      label: `🧬 ALGO #${A.currentNum} (${A.efficacy}%) → ${cName}`
    };
  };

  BB.renderAlgoritmoCardUI = () => {
    const card = document.getElementById("bb-algo-card");
    if (!card) return;

    if (!BB.state.algoMode) {
      card.style.display = "none";
      return;
    }

    card.style.display = "block";
    const A = BB.algoritmo;
    const rt = A.realtimeStats;

    let secLeft = 30;
    let isWaitingRoll = false;
    if (BB.state.running && A.cycleStartMs > 0) {
      const elapsed = (Date.now() - A.cycleStartMs) / 1000;
      if (elapsed >= 30) {
        secLeft = 0;
        isWaitingRoll = true;
      } else {
        secLeft = Math.max(0, 30 - elapsed);
      }
    }

    const orbEl = document.getElementById("bb-number-orb");
    const numEl = document.getElementById("bb-orb-num");
    const secEl = document.getElementById("bb-orb-sec-tag");
    const progEl = document.getElementById("bb-timer-progress");
    const colorBadgeEl = document.getElementById("bb-algo-color-badge");
    const pctEl = document.getElementById("bb-learn-pct");
    const fillEl = document.getElementById("bb-learn-fill");
    const statsEl = document.getElementById("bb-algo-mini-stats");
    const rtBarEl = document.getElementById("bb-algo-rt-bar");
    const subEl = document.getElementById("bb-algo-subtxt");
    const forceBtn = document.getElementById("bb-algo-force-btn");

    const displayColor = A.currentNum !== null ? (BB.getStrictColorFromNumber(A.currentNum) || A.currentColor) : "";

    if (progEl) {
      const ratio = BB.state.running ? (secLeft / 30) : 0;
      progEl.style.strokeDasharray = `${ALGO_CIRCLE_CIRCUMFERENCE}`;
      progEl.style.strokeDashoffset = `${ALGO_CIRCLE_CIRCUMFERENCE * (1 - ratio)}`;
      progEl.style.stroke = displayColor === "A" ? "#facc15" : displayColor === "B" ? "#ffffff" : "#00f0ff";
    }

    if (orbEl) {
      orbEl.classList.remove("A", "P", "B");
      if (displayColor) orbEl.classList.add(displayColor);
    }

    if (numEl) numEl.textContent = A.currentNum !== null ? String(A.currentNum) : "--";
    if (secEl) {
      if (!BB.state.running) secEl.textContent = "30s";
      else if (isWaitingRoll) secEl.textContent = "GIRO...";
      else secEl.textContent = `${Math.ceil(secLeft)}s`;
    }

    if (colorBadgeEl) {
      if (!displayColor || A.currentNum === null) colorBadgeEl.textContent = "AGUARDANDO";
      else if (displayColor === "B") colorBadgeEl.textContent = "⚪ BRANCO (0)";
      else if (displayColor === "A") colorBadgeEl.textContent = `🟡 AMARELO (${A.currentNum % 2 === 0 ? "PAR" : "ÍMPAR"})`;
      else colorBadgeEl.textContent = `⚫ PRETO (${A.currentNum % 2 === 0 ? "PAR" : "ÍMPAR"})`;
    }

    const pct = Math.min(100, Math.max(10, Number(A.efficacy) || 10));
    if (pctEl) {
      pctEl.textContent = `${pct}%`;
      pctEl.classList.toggle("optimal", pct >= 96);
    }
    if (fillEl) fillEl.style.width = `${pct}%`;

    if (forceBtn) {
      const isForced = !!BB.state.algoForcePlay;
      const isUnlocked = pct >= 96;
      if (isForced) {
        forceBtn.textContent = "⚡ JOGAR AGORA: LIGADO";
        forceBtn.className = "bb-algo-force-btn on";
      } else if (isUnlocked) {
        forceBtn.textContent = "✅ AUTO ≥96% LIBERADO";
        forceBtn.className = "bb-algo-force-btn on";
      } else {
        forceBtn.textContent = "⚡ JOGAR SEM 96%: OFF";
        forceBtn.className = "bb-algo-force-btn off";
      }
    }

    if (statsEl) {
      statsEl.innerHTML = `<span>Exatos: <b style="color:#4ade80;">${A.exactHits}</b> | Cor: <b style="color:#38bdf8;">${A.colorHits}</b></span><span>Par/Ímp: ${rt.parityPct.even}/${rt.parityPct.odd}%</span>`;
    }

    if (rtBarEl) {
      const syncTag = rt.syncedWithBlitz ? `${rt.sampleSize}r✓` : `${rt.sampleSize}r`;
      rtBarEl.innerHTML = `<span>🟡 ${rt.colorPct.A}%</span><span>⚫ ${rt.colorPct.P}%</span><span>⚪ ${rt.colorPct.B}%</span><span>(${syncTag})</span>`;
    }

    if (subEl) subEl.textContent = A.reasoningLog;
  };

  BB.saveAlgoritmoState = () => {
    const A = BB.algoritmo;
    const payload = {
      genStats: A.genStats,
      exactHits: A.exactHits,
      colorHits: A.colorHits,
      misses: A.misses,
      totalEvaluated: A.totalEvaluated,
      efficacy: Math.min(100, Math.max(10, Number(A.efficacy) || 10)),
      hypothesisWeights: A.hypothesisWeights,
      learnedDeltas: A.learnedDeltas,
      learnedNumberBoost: A.learnedNumberBoost
    };
    try {
      localStorage.setItem("blitzAlgoritmoV2", JSON.stringify(payload));
    } catch (e) {}
    chrome.storage.local.set({ blitzAlgoritmoState: payload });
  };

  BB.loadAlgoritmoState = (saved) => {
    try {
      const rawMirror = localStorage.getItem("blitzOfficialPatternsMirror");
      if (rawMirror) BB.algoritmo.officialPatterns = JSON.parse(rawMirror);
    } catch (e) {}

    let src = saved || null;
    if (!src) {
      try {
        const raw = localStorage.getItem("blitzAlgoritmoV2");
        if (raw) src = JSON.parse(raw);
      } catch (e) {}
    }
    if (!src || typeof src !== "object") return;
    const A = BB.algoritmo;
    if (src.genStats) A.genStats = { ...A.genStats, ...src.genStats };
    if (typeof src.exactHits === "number") A.exactHits = src.exactHits;
    if (typeof src.colorHits === "number") A.colorHits = src.colorHits;
    if (typeof src.misses === "number") A.misses = src.misses;
    if (typeof src.totalEvaluated === "number") A.totalEvaluated = src.totalEvaluated;
    if (typeof src.efficacy === "number") {
      A.efficacy = Math.min(100, Math.max(10, src.efficacy));
    }
    if (src.hypothesisWeights) A.hypothesisWeights = { ...A.hypothesisWeights, ...src.hypothesisWeights };
    if (src.learnedDeltas) A.learnedDeltas = { ...src.learnedDeltas };
    if (src.learnedNumberBoost) A.learnedNumberBoost = { ...src.learnedNumberBoost };
  };
})();