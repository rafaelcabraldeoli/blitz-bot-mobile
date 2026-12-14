(function () {
  const BB = window.BlitzBot;
  if (!BB || !BB.active) return;

  const ALGO2_CIRCLE_RADIUS = 30;
  const ALGO2_CIRCLE_CIRCUMFERENCE = 2 * Math.PI * ALGO2_CIRCLE_RADIUS;

  const REFERENCE_PCT_V2 = {
    0: 6.30,
    1: 7.30, 2: 6.17, 3: 6.70, 4: 6.30, 5: 5.93, 6: 7.30, 7: 7.00,
    8: 6.63, 9: 6.97, 10: 7.23, 11: 6.20, 12: 6.70, 13: 6.40, 14: 6.70
  };

  BB.algoritmo2 = {
    currentNum: null,
    currentColor: "",
    cycleStartMs: 0,
    awaitingRealResult: false,
    generatedAfterSpinKey: "",
    generatedAtTs: 0,
    lastEvaluatedSpinKey: "",
    lastEvaluatedSignature: "",
    pendingEntryForBot: false,
    betExecutedForCurrentSignal: false,
    lastHypothesis: "FREQUENCY_DISPERSION",
    lastFeatures: null,

    // Memória de sinais para calibração por atraso de rodadas (ex: gerou #5 e saiu 3 rodadas depois)
    pendingSignals: [],
    lagWeights: { 0: 1.5, 1: 1.0, 2: 1.0, 3: 1.0, 4: 1.0, 5: 1.0, 6: 1.0 },
    activeLagOffset: 0,

    recentMissedNumbers: [],
    lastPredictedNum: null,

    genStats: { A: 0, P: 0, B: 0, even: 0, odd: 0, total: 0 },

    exactHits: 0,
    colorHits: 0,
    misses: 0,
    totalEvaluated: 0,
    efficacy: 10,

    hypothesisWeights: {
      PARALLEL_BALANCE: 1.25,
      PARITY_EQUILIBRIUM: 1.40,
      FREQUENCY_DISPERSION: 1.45,
      TEMPORAL_HARMONIC: 1.20
    },
    learnedDeltas: {},
    learnedNumberBoost: {},
    reasoningLog: "ALGO 2 pronto • Calibrando fase e número exato..."
  };

  BB.getAlgo2MaxGale = () => {
    const v = parseInt(BB.state.algo2MaxGale, 10);
    if (isNaN(v)) return 1;
    return Math.min(5, Math.max(0, v));
  };

  BB.isAlgo2AllowedToBet = () => {
    if (!BB.state.algo2Mode) return false;
    if (BB.state.algo2ForcePlay) return true;
    return (Number(BB.algoritmo2.efficacy) || 10) >= 96;
  };

  BB.generateSyncedAlgo2Prediction = (historyNewestFirst = [], forceNew = false) => {
    const A2 = BB.algoritmo2;
    const allowWhiteSignal = typeof BB.isCoverWhiteEnabled === "function"
      ? BB.isCoverWhiteEnabled()
      : !!BB.state.coverWhite;

    if (!allowWhiteSignal && (A2.currentColor === "B" || A2.currentNum === 0)) {
      forceNew = true;
    }

    if (!forceNew && A2.awaitingRealResult && A2.currentNum !== null) {
      return { num: A2.currentNum, color: A2.currentColor };
    }

    const nowMs = Date.now();
    const latestSpin = Array.isArray(historyNewestFirst) && historyNewestFirst.length > 0 ? historyNewestFirst[0] : null;
    const latestKey = latestSpin && typeof BB.getSpinFingerprint === "function" ? BB.getSpinFingerprint(latestSpin) : "";

    // Desloca a pedra de referência conforme o atraso de rodadas calibrado (activeLagOffset)
    const lagIdx = Math.min(Math.max(0, (historyNewestFirst?.length || 1) - 1), Number(A2.activeLagOffset) || 0);
    const referenceSpin = Array.isArray(historyNewestFirst) && historyNewestFirst.length > 0
      ? historyNewestFirst[lagIdx]
      : null;

    const alignedStartMs = (latestSpin && latestSpin.ts > 0 && Math.abs(nowMs - latestSpin.ts) < 28000)
      ? latestSpin.ts
      : nowMs;

    const temp = typeof BB.computeAlgoTimestampSeed === "function"
      ? BB.computeAlgoTimestampSeed(nowMs, A2.totalEvaluated + 77)
      : { h: new Date().getHours(), m: new Date().getMinutes(), s: new Date().getSeconds(), u01: Math.random() };

    const rt = typeof BB.computeRealtimeBlitzPatterns === "function"
      ? BB.computeRealtimeBlitzPatterns(historyNewestFirst)
      : (BB.algoritmo?.realtimeStats || {
          sampleSize: 0,
          colorPct: { B: 6.30, P: 46.73, A: 46.97 },
          parityPct: { even: 47.00, odd: 46.70 },
          highLowPct: { high: 7.20, low: 5.73 },
          roleDesde: {},
          numberPct: {}
        });

    const hw = A2.hypothesisWeights;
    const hypSorted = Object.entries(hw).sort((a, b) => b[1] - a[1]);
    const activeHyp = hypSorted[0][0];
    A2.lastHypothesis = activeHyp;

    // 1. Avaliação de Branco
    const genTot = A2.genStats.total;
    const genWhitePct = genTot > 0 ? (A2.genStats.B / genTot) : 0.063;
    const realWhitePct = rt.sampleSize > 0 ? (rt.colorPct.B / 100) : 0.063;
    const obsZeroPct = rt.numberPct[0] !== undefined ? Number(rt.numberPct[0]) : 6.30;
    const zeroDeficit = Math.max(-0.02, (6.67 - obsZeroPct) / 100);
    const zeroRecentlyMissed = A2.recentMissedNumbers.includes(0);

    let whiteProb = (allowWhiteSignal && !zeroRecentlyMissed)
      ? (0.063 + ((0.063 - genWhitePct) * 0.35) + ((0.063 - realWhitePct) * 0.30) + (zeroDeficit * 0.45))
      : 0;
    if (allowWhiteSignal && !zeroRecentlyMissed) {
      whiteProb = Math.min(0.10, Math.max(0.02, whiteProb));
    }

    const colorRoll = ((temp.u01 * 0.68) + (Math.random() * 0.32)) % 1;
    let chosenColor = "A";

    if (allowWhiteSignal && !zeroRecentlyMissed && colorRoll < whiteProb && genTot >= 4) {
      chosenColor = "B";
    } else {
      // 2. Escolha de Cor (Amarelo vs Preto)
      const genYellowRatio = genTot > 0 ? (A2.genStats.A / genTot) : 0.4697;
      const genBlackRatio = genTot > 0 ? (A2.genStats.P / genTot) : 0.4673;
      const genDiffAP = genYellowRatio - genBlackRatio;

      const realYellowRatio = (rt.colorPct.A || 46.97) / 100;
      const realBlackRatio = (rt.colorPct.P || 46.73) / 100;
      const realDiffAP = realYellowRatio - realBlackRatio;

      const yellowThreshold =
        0.50 -
        (genDiffAP * 0.72 * hw.PARALLEL_BALANCE) -
        (realDiffAP * 0.50 * hw.PARALLEL_BALANCE);

      const timeMix = (((temp.h * 23 + temp.m * 41 + temp.s * 17) % 100) / 100);
      const apRoll = (timeMix * 0.52) + (Math.random() * 0.48);
      chosenColor = apRoll < yellowThreshold ? "A" : "P";
    }

    if (chosenColor === "B" && allowWhiteSignal) {
      A2.genStats.B++;
      A2.genStats.even++;
      A2.genStats.total++;
      A2.currentNum = 0;
      A2.currentColor = "B";
      A2.lastPredictedNum = 0;
      A2.cycleStartMs = alignedStartMs;
      A2.awaitingRealResult = true;
      A2.generatedAfterSpinKey = latestKey;
      A2.generatedAtTs = nowMs;
      A2.pendingEntryForBot = true;
      A2.betExecutedForCurrentSignal = false;
      A2.lastFeatures = { h: temp.h, m: temp.m, s: temp.s, parity: "EVEN", delta: 0, num: 0, color: "B" };
      const lagTag = A2.activeLagOffset > 0 ? ` • Fase +${A2.activeLagOffset}c` : "";
      A2.reasoningLog = `⚪ Alvo Branco #0 (Blitz ${rt.colorPct.B}%${lagTag})`;
      BB.saveAlgoritmo2State();
      BB.renderAlgoritmo2CardUI();
      return { num: 0, color: "B" };
    }

    // 3. Seleção cirúrgica do número exato dentro da cor escolhida
    const candidates = chosenColor === "A" ? [1, 2, 3, 4, 5, 6, 7] : [8, 9, 10, 11, 12, 13, 14];

    const evenPct = Number(rt.parityPct?.even) || 47.00;
    const oddPct = Number(rt.parityPct?.odd) || 46.70;
    const genEvenRatio = genTot > 0 ? (A2.genStats.even / genTot) : 0.50;
    const preferEven = (evenPct < oddPct) || (evenPct === oddPct && genEvenRatio < 0.50);

    const maxStonePct = Number(rt.highLowPct?.high) || 7.20;
    const minStonePct = Number(rt.highLowPct?.low) || 5.73;
    const dispersionSpan = Math.max(0.5, Math.abs(maxStonePct - minStonePct));
    const dispersionScale = Math.min(2.2, Math.max(0.8, dispersionSpan / 1.2));

    const lastRealNum = referenceSpin ? Number(referenceSpin.num) : ((temp.m + temp.s) % 15);
    const lastRealEven = (lastRealNum % 2 === 0);

    let bestNum = candidates[0];
    let bestScore = -Infinity;
    let chosenDelta = 0;

    candidates.forEach((cand) => {
      const isEven = (cand % 2 === 0);
      let score = 0;

      if (isEven === preferEven) {
        score += 2.60 * hw.PARITY_EQUILIBRIUM;
      }
      if (isEven !== lastRealEven) {
        score += 0.65 * hw.PARITY_EQUILIBRIUM;
      }

      const obsPct = rt.numberPct[cand] !== undefined ? Number(rt.numberPct[cand]) : (REFERENCE_PCT_V2[cand] || 6.67);
      const pctDeficit = 6.67 - obsPct;
      score += (pctDeficit * 1.55 * dispersionScale) * hw.FREQUENCY_DISPERSION;

      const rawRoleVal = Number(rt.roleDesde[cand]);
      if (!isNaN(rawRoleVal) && rawRoleVal >= 0 && rawRoleVal <= 60) {
        score += Math.min(2.2, rawRoleVal * 0.08) * hw.FREQUENCY_DISPERSION;
      }

      const delta = cand - lastRealNum;
      score += (Number(A2.learnedDeltas[String(delta)]) || 0) * 1.65;
      score += (Number(A2.learnedNumberBoost[String(cand)]) || 0) * 1.35;

      const timeSignal = ((temp.h * 7) + (temp.m * 13) + (temp.s * 19) + cand) % 14;
      const harmonic = 1 - (Math.abs(timeSignal - cand) / 14);
      score += harmonic * 1.85 * hw.TEMPORAL_HARMONIC;

      const missIdx = A2.recentMissedNumbers.indexOf(cand);
      if (missIdx !== -1) {
        const recencyWeight = (A2.recentMissedNumbers.length - missIdx);
        score -= (5.0 * recencyWeight);
      }
      if (A2.lastPredictedNum === cand) {
        score -= 4.0;
      }

      const microVar = (((temp.s * 11 + cand * 29 + temp.m * 5) % 37) / 37) * 0.85 + (Math.random() * 0.40);
      score += microVar;

      if (score > bestScore) {
        bestScore = score;
        bestNum = cand;
        chosenDelta = delta;
      }
    });

    const strictColor = BB.getStrictColorFromNumber(bestNum) || chosenColor;

    A2.genStats[strictColor]++;
    if (bestNum % 2 === 0) A2.genStats.even++;
    else A2.genStats.odd++;
    A2.genStats.total++;

    A2.currentNum = bestNum;
    A2.currentColor = strictColor;
    A2.lastPredictedNum = bestNum;
    A2.cycleStartMs = alignedStartMs;
    A2.awaitingRealResult = true;
    A2.generatedAfterSpinKey = latestKey;
    A2.generatedAtTs = nowMs;
    A2.pendingEntryForBot = true;
    A2.betExecutedForCurrentSignal = false;
    A2.lastFeatures = {
      h: temp.h,
      m: temp.m,
      s: temp.s,
      parity: bestNum % 2 === 0 ? "EVEN" : "ODD",
      delta: chosenDelta,
      num: bestNum,
      color: strictColor
    };

    const cLabel = strictColor === "A" ? "Amarelo" : "Preto";
    const parLabel = bestNum % 2 === 0 ? "Par" : "Ímpar";
    const obsNumPct = rt.numberPct[bestNum] !== undefined ? `${rt.numberPct[bestNum]}%` : "-";
    const lagTag = A2.activeLagOffset > 0 ? ` • Fase +${A2.activeLagOffset}c` : "";
    A2.reasoningLog = `🎯 Alvo #${bestNum} ${cLabel} (${parLabel} • ${obsNumPct}${lagTag})`;
    BB.saveAlgoritmo2State();
    BB.renderAlgoritmo2CardUI();
    return { num: bestNum, color: strictColor };
  };

  BB.armCurrentAlgo2SignalForImmediateBet = (historyNewestFirst = []) => {
    const A2 = BB.algoritmo2;
    if (!BB.state.algo2Mode) return;
    const allowWhite = typeof BB.isCoverWhiteEnabled === "function" ? BB.isCoverWhiteEnabled() : !!BB.state.coverWhite;
    if (A2.currentNum === null || !A2.currentColor || (!allowWhite && A2.currentColor === "B")) {
      BB.generateSyncedAlgo2Prediction(historyNewestFirst, true);
    } else {
      A2.pendingEntryForBot = true;
      A2.betExecutedForCurrentSignal = false;
      A2.awaitingRealResult = true;
    }
    BB.renderAlgoritmo2CardUI();
  };

  BB.onRealBlitzSpinForAlgoritmo2 = (realSpin, spinKey, historyNewestFirst = [], holdCurrentSignal = false) => {
    const A2 = BB.algoritmo2;
    if (!BB.state.algo2Mode || !realSpin) return null;

    const realNum = Number(realSpin.num);
    const realColor = BB.getStrictColorFromNumber(realNum) || realSpin.color;
    if (isNaN(realNum) || !realColor) return null;

    const spinSig = `${realColor}_${realNum}_${realSpin.ts || Math.floor(Date.now() / 15000)}`;
    if ((spinKey && spinKey === A2.lastEvaluatedSpinKey) || spinSig === A2.lastEvaluatedSignature) {
      return null;
    }
    if (spinKey) A2.lastEvaluatedSpinKey = spinKey;
    A2.lastEvaluatedSignature = spinSig;

    // Guarda o sinal gerado na fila de observação (até 6 rodadas atrás) para detectar atraso de casas
    const hasActiveSignalToEval = !!(A2.awaitingRealResult && A2.currentNum !== null && A2.currentColor && spinKey !== A2.generatedAfterSpinKey);
    if (hasActiveSignalToEval) {
      A2.pendingSignals.unshift({
        num: Number(A2.currentNum),
        color: BB.getStrictColorFromNumber(A2.currentNum) || String(A2.currentColor),
        hyp: A2.lastHypothesis || "FREQUENCY_DISPERSION",
        age: 0
      });
      if (A2.pendingSignals.length > 6) A2.pendingSignals.length = 6;
    }

    // Incrementa a idade de cada sinal guardado e checa se o número que saiu agora estava previsto rodadas antes
    let delayedHitV2 = null;
    for (let i = 0; i < A2.pendingSignals.length; i++) {
      A2.pendingSignals[i].age++;
      if (A2.pendingSignals[i].num === realNum && A2.pendingSignals[i].age > 1 && !delayedHitV2) {
        delayedHitV2 = A2.pendingSignals[i];
      }
    }

    let evalResult = null;

    if (hasActiveSignalToEval) {
      A2.awaitingRealResult = false;
      A2.totalEvaluated++;

      const predNum = Number(A2.currentNum);
      const predColor = BB.getStrictColorFromNumber(predNum) || String(A2.currentColor);
      const hyp = A2.lastHypothesis || "FREQUENCY_DISPERSION";
      const predEven = (predNum % 2 === 0);
      const realEven = (realNum % 2 === 0);

      if (predNum === realNum) {
        A2.exactHits++;
        A2.colorHits++;
        A2.lagWeights[0] = Math.min(4.5, (Number(A2.lagWeights[0]) || 1.5) + 0.40);
        A2.hypothesisWeights[hyp] = Math.min(3.5, (A2.hypothesisWeights[hyp] || 1.0) + 0.30);
        A2.hypothesisWeights.FREQUENCY_DISPERSION = Math.min(3.5, A2.hypothesisWeights.FREQUENCY_DISPERSION + 0.20);
        A2.hypothesisWeights.PARITY_EQUILIBRIUM = Math.min(3.5, A2.hypothesisWeights.PARITY_EQUILIBRIUM + 0.15);

        A2.recentMissedNumbers = A2.recentMissedNumbers.filter(n => n !== predNum);
        A2.pendingSignals = A2.pendingSignals.filter(s => s.num !== realNum);

        if (A2.lastFeatures && A2.lastFeatures.delta !== undefined) {
          const dKey = String(A2.lastFeatures.delta);
          A2.learnedDeltas[dKey] = Math.min(4.5, (Number(A2.learnedDeltas[dKey]) || 0) + 0.85);
        }
        A2.learnedNumberBoost[String(realNum)] = Math.min(4.0, (Number(A2.learnedNumberBoost[String(realNum)]) || 0) + 0.65);

        A2.efficacy = Math.min(100, Math.round(A2.efficacy + 16));
        evalResult = {
          outcome: "EXACT",
          msg: `🎯 CRAVOU #${realNum} (${realColor}) [${A2.efficacy}%]`
        };
      } else {
        A2.recentMissedNumbers = [predNum, ...A2.recentMissedNumbers.filter(n => n !== predNum)].slice(0, 4);
        A2.learnedNumberBoost[String(predNum)] = Math.max(-3.0, (Number(A2.learnedNumberBoost[String(predNum)]) || 0) - 0.80);
        A2.learnedNumberBoost[String(realNum)] = Math.min(3.5, (Number(A2.learnedNumberBoost[String(realNum)]) || 0) + 0.35);

        const diffNum = realNum - predNum;
        const fixDelta = String((A2.lastFeatures?.delta || 0) + diffNum);
        A2.learnedDeltas[fixDelta] = Math.min(4.0, (Number(A2.learnedDeltas[fixDelta]) || 0) + 0.50);

        if (predColor === realColor) {
          A2.colorHits++;

          let intraColorFix = "";
          if (predEven !== realEven) {
            A2.hypothesisWeights.PARITY_EQUILIBRIUM = Math.min(3.5, A2.hypothesisWeights.PARITY_EQUILIBRIUM + 0.28);
            intraColorFix = predEven ? "Par→Ímpar" : "Ímpar→Par";
          } else {
            A2.hypothesisWeights.FREQUENCY_DISPERSION = Math.min(3.5, A2.hypothesisWeights.FREQUENCY_DISPERSION + 0.25);
            A2.hypothesisWeights.TEMPORAL_HARMONIC = Math.min(3.5, A2.hypothesisWeights.TEMPORAL_HARMONIC + 0.20);
            intraColorFix = `desvio ${diffNum > 0 ? "+" + diffNum : diffNum}`;
          }

          A2.efficacy = Math.min(95, Math.round(A2.efficacy + 4));
          evalResult = {
            outcome: "COLOR",
            msg: `✅ Cor ${realColor} OK (#${predNum}→#${realNum} • ${A2.efficacy}% • ${intraColorFix})`
          };
        } else {
          A2.misses++;
          A2.efficacy = Math.max(10, Math.round(A2.efficacy - 8));
          A2.hypothesisWeights[hyp] = Math.max(0.5, (A2.hypothesisWeights[hyp] || 1.0) - 0.20);

          let diagnosis = "";
          if (realColor === "B") {
            A2.hypothesisWeights.FREQUENCY_DISPERSION = Math.min(3.2, A2.hypothesisWeights.FREQUENCY_DISPERSION + 0.20);
            diagnosis = "Branco";
          } else if (predEven !== realEven) {
            A2.hypothesisWeights.PARITY_EQUILIBRIUM = Math.min(3.2, A2.hypothesisWeights.PARITY_EQUILIBRIUM + 0.26);
            diagnosis = predEven ? "Par→Ímpar" : "Ímpar→Par";
          } else {
            A2.hypothesisWeights.PARALLEL_BALANCE = Math.min(3.2, A2.hypothesisWeights.PARALLEL_BALANCE + 0.26);
            diagnosis = `${predColor}→${realColor}`;
          }

          evalResult = {
            outcome: "MISS",
            msg: `❌ ERROU (#${predNum}${predColor}→#${realNum}${realColor} • ${A2.efficacy}% • ${diagnosis})`
          };
        }
      }
    }

    // Calibração por latência: ex. gerou sinal #5 e o #5 apareceu 3 rodadas depois
    if (delayedHitV2) {
      const lag = delayedHitV2.age;
      A2.lagWeights[lag] = Math.min(4.5, (Number(A2.lagWeights[lag]) || 1.0) + 0.65);

      let bestLag = 0;
      let bestScore = -1;
      for (const [k, v] of Object.entries(A2.lagWeights)) {
        if (v > bestScore) {
          bestScore = v;
          bestLag = Number(k);
        }
      }
      A2.activeLagOffset = bestLag;

      // Remove a punição que tinha sido dada ao número e devolve boost positivo
      A2.recentMissedNumbers = A2.recentMissedNumbers.filter(n => n !== realNum);
      A2.learnedNumberBoost[String(realNum)] = Math.min(4.0, (Number(A2.learnedNumberBoost[String(realNum)]) || 0) + 0.55);
      A2.hypothesisWeights[delayedHitV2.hyp] = Math.min(3.5, (A2.hypothesisWeights[delayedHitV2.hyp] || 1.0) + 0.25);
      A2.efficacy = Math.min(100, Math.round(A2.efficacy + 9));

      A2.pendingSignals = A2.pendingSignals.filter(s => s !== delayedHitV2);

      evalResult = {
        outcome: "DELAYED_EXACT",
        msg: `⏱️ V2 CALIBRADO! #${realNum} saiu após ${lag} rodada(s) • Fase +${bestLag}c [${A2.efficacy}%]`
      };
    }

    const nextPred = BB.generateSyncedAlgo2Prediction(historyNewestFirst, true);
    if (evalResult) {
      A2.reasoningLog = `${evalResult.msg} | Próx: #${nextPred.num} (${nextPred.color})`;
      BB.saveAlgoritmo2State();
      BB.renderAlgoritmo2CardUI();
    }

    return evalResult;
  };

  BB.consumeAlgoritmo2EntryIfReady = () => {
    const A2 = BB.algoritmo2;
    if (!BB.isAlgo2AllowedToBet()) return null;
    if (A2.currentColor === "" || A2.currentNum === null) return null;
    if (A2.betExecutedForCurrentSignal) return null;

    const allowWhite = typeof BB.isCoverWhiteEnabled === "function" ? BB.isCoverWhiteEnabled() : !!BB.state.coverWhite;
    const strictTarget = BB.getStrictColorFromNumber(A2.currentNum) || A2.currentColor;
    if (strictTarget === "B" && !allowWhite) {
      BB.generateSyncedAlgo2Prediction(typeof BB.getStampedHistory === "function" ? BB.getStampedHistory() : [], true);
      return null;
    }

    A2.pendingEntryForBot = false;
    A2.betExecutedForCurrentSignal = true;
    const cName = strictTarget === "B" ? "Branco" : strictTarget === "A" ? "Amarelo" : "Preto";
    return {
      target: strictTarget,
      num: A2.currentNum,
      label: `🧬 ALGO2 #${A2.currentNum} (${A2.efficacy}%) → ${cName}`
    };
  };

  BB.renderAlgoritmo2CardUI = () => {
    const card = document.getElementById("bb-algo2-card");
    if (!card) return;

    if (!BB.state.algo2Mode) {
      card.style.display = "none";
      return;
    }

    card.style.display = "block";
    const A2 = BB.algoritmo2;
    const rt = BB.algoritmo?.realtimeStats || {
      sampleSize: 0,
      colorPct: { B: 6.30, P: 46.73, A: 46.97 },
      parityPct: { even: 47.00, odd: 46.70 },
      highLowPct: { high: 7.20, low: 5.73 },
      syncedWithBlitz: false
    };

    let secLeft = 30;
    let isWaitingRoll = false;
    if (BB.state.running && A2.cycleStartMs > 0) {
      const elapsed = (Date.now() - A2.cycleStartMs) / 1000;
      if (elapsed >= 30) {
        secLeft = 0;
        isWaitingRoll = true;
      } else {
        secLeft = Math.max(0, 30 - elapsed);
      }
    }

    const orbEl = document.getElementById("bb-number-orb-2");
    const numEl = document.getElementById("bb-orb-num-2");
    const secEl = document.getElementById("bb-orb-sec-tag-2");
    const progEl = document.getElementById("bb-timer-progress-2");
    const colorBadgeEl = document.getElementById("bb-algo2-color-badge");
    const pctEl = document.getElementById("bb-learn-pct-2");
    const fillEl = document.getElementById("bb-learn-fill-2");
    const statsEl = document.getElementById("bb-algo2-mini-stats");
    const rtBarEl = document.getElementById("bb-algo2-rt-bar");
    const subEl = document.getElementById("bb-algo2-subtxt");
    const forceBtn = document.getElementById("bb-algo2-force-btn");

    const displayColor = A2.currentNum !== null ? (BB.getStrictColorFromNumber(A2.currentNum) || A2.currentColor) : "";

    if (progEl) {
      const ratio = BB.state.running ? (secLeft / 30) : 0;
      progEl.style.strokeDasharray = `${ALGO2_CIRCLE_CIRCUMFERENCE}`;
      progEl.style.strokeDashoffset = `${ALGO2_CIRCLE_CIRCUMFERENCE * (1 - ratio)}`;
      progEl.style.stroke = displayColor === "A" ? "#facc15" : displayColor === "B" ? "#ffffff" : "#10b981";
    }

    if (orbEl) {
      orbEl.classList.remove("A", "P", "B");
      if (displayColor) orbEl.classList.add(displayColor);
    }

    if (numEl) numEl.textContent = A2.currentNum !== null ? String(A2.currentNum) : "--";
    if (secEl) {
      if (!BB.state.running) secEl.textContent = "30s";
      else if (isWaitingRoll) secEl.textContent = "GIRO...";
      else secEl.textContent = `${Math.ceil(secLeft)}s`;
    }

    if (colorBadgeEl) {
      if (!displayColor || A2.currentNum === null) colorBadgeEl.textContent = "AGUARDANDO";
      else if (displayColor === "B") colorBadgeEl.textContent = "⚪ BRANCO (0)";
      else {
        const par = A2.currentNum % 2 === 0 ? "PAR" : "ÍMPAR";
        colorBadgeEl.textContent = displayColor === "A"
          ? `🟡 AMARELO (${par})`
          : `⚫ PRETO (${par})`;
      }
    }

    const pct = Math.min(100, Math.max(10, Number(A2.efficacy) || 10));
    if (pctEl) {
      pctEl.textContent = `${pct}%`;
      pctEl.classList.toggle("optimal", pct >= 96);
    }
    if (fillEl) fillEl.style.width = `${pct}%`;

    if (forceBtn) {
      const isForced = !!BB.state.algo2ForcePlay;
      const isUnlocked = pct >= 96;
      if (isForced) {
        forceBtn.textContent = "⚡ JOGAR V2 AGORA: LIGADO";
        forceBtn.className = "bb-algo-force-btn on";
      } else if (isUnlocked) {
        forceBtn.textContent = "✅ V2 AUTO ≥96% LIBERADO";
        forceBtn.className = "bb-algo-force-btn on";
      } else {
        forceBtn.textContent = "⚡ JOGAR V2 SEM 96%: OFF";
        forceBtn.className = "bb-algo-force-btn off";
      }
    }

    if (statsEl) {
      statsEl.innerHTML = `<span>Exatos: <b style="color:#4ade80;">${A2.exactHits}</b> | Cor: <b style="color:#38bdf8;">${A2.colorHits}</b></span><span>Fase: +${A2.activeLagOffset}c</span>`;
    }

    if (rtBarEl) {
      rtBarEl.innerHTML = `<span>🟡 ${rt.colorPct.A}%</span><span>⚫ ${rt.colorPct.P}%</span><span>⚪ ${rt.colorPct.B}%</span><span>P/I:${rt.parityPct.even}/${rt.parityPct.odd}%</span>`;
    }

    if (subEl) subEl.textContent = A2.reasoningLog;
  };

  BB.saveAlgoritmo2State = () => {
    const A2 = BB.algoritmo2;
    const payload = {
      genStats: A2.genStats,
      exactHits: A2.exactHits,
      colorHits: A2.colorHits,
      misses: A2.misses,
      totalEvaluated: A2.totalEvaluated,
      efficacy: Math.min(100, Math.max(10, Number(A2.efficacy) || 10)),
      hypothesisWeights: A2.hypothesisWeights,
      learnedDeltas: A2.learnedDeltas,
      learnedNumberBoost: A2.learnedNumberBoost,
      lagWeights: A2.lagWeights,
      activeLagOffset: A2.activeLagOffset
    };
    try {
      localStorage.setItem("blitzAlgoritmo2V1", JSON.stringify(payload));
    } catch (e) {}
    chrome.storage.local.set({ blitzAlgoritmo2State: payload });
  };

  BB.loadAlgoritmo2State = (saved) => {
    let src = saved || null;
    if (!src) {
      try {
        const raw = localStorage.getItem("blitzAlgoritmo2V1");
        if (raw) src = JSON.parse(raw);
      } catch (e) {}
    }
    if (!src || typeof src !== "object") return;
    const A2 = BB.algoritmo2;
    if (src.genStats) A2.genStats = { ...A2.genStats, ...src.genStats };
    if (typeof src.exactHits === "number") A2.exactHits = src.exactHits;
    if (typeof src.colorHits === "number") A2.colorHits = src.colorHits;
    if (typeof src.misses === "number") A2.misses = src.misses;
    if (typeof src.totalEvaluated === "number") A2.totalEvaluated = src.totalEvaluated;
    if (typeof src.efficacy === "number") {
      A2.efficacy = Math.min(100, Math.max(10, src.efficacy));
    }
    if (src.hypothesisWeights) A2.hypothesisWeights = { ...A2.hypothesisWeights, ...src.hypothesisWeights };
    if (src.learnedDeltas) A2.learnedDeltas = { ...src.learnedDeltas };
    if (src.learnedNumberBoost) A2.learnedNumberBoost = { ...src.learnedNumberBoost };
    if (src.lagWeights) A2.lagWeights = { ...A2.lagWeights, ...src.lagWeights };
    if (typeof src.activeLagOffset === "number") A2.activeLagOffset = src.activeLagOffset;
  };
})();