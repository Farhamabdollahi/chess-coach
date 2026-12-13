
import { Chess } from "https://cdn.jsdelivr.net/npm/chess.js@1.4.0/+esm";

const $ = id => document.getElementById(id);

let game = new Chess();
let playerColor = "w";
let started = false;
let selected = null;
let legal = [];
let best = null;
let engine = null;
let engineReady = false;
let busy = false;
let lang = "en";

const glyph = {
  wk:"♔", wq:"♕", wr:"♖", wb:"♗", wn:"♘", wp:"♙",
  bk:"♚", bq:"♛", br:"♜", bb:"♝", bn:"♞", bp:"♟"
};

const dict = {
  en: {
    choose:"Choose a side to start",
    white:"Play White",
    black:"Play Black",
    new:"New",
    max:"Maximum Strength (no Elo limit)",
    depth:"Analysis depth",
    analyze:"Analyze",
    undo:"Undo",
    fen:"FEN position",
    load:"Load FEN",
    analysis:"Analysis",
    status:"Choose White or Black, then start.",
    wait:"Waiting for the engine…",
    done:"Analysis complete. Play the suggested move or any legal move.",
    whiteBottom:"White at bottom",
    blackBottom:"Black at bottom",
    engineLoading:"Engine loading…",
    engineReady:"Stockfish ready",
    engineFail:"Engine unavailable — check connection or engine files",
    needEngine:"Wait for Stockfish to load.",
    invalidFen:"Invalid FEN position.",
    gameOver:"Game over",
    toMove:"to move",
    notYourTurn:"Opponent to move. Your hint appears on your turn.",
    note:"The engine analyzes your turn and suggests a move. You make the move yourself."
  },
  fa: {
    choose:"برای شروع رنگ خود را انتخاب کن",
    white:"بازی با سفید",
    black:"بازی با سیاه",
    new:"بازی جدید",
    max:"حداکثر قدرت (بدون محدودیت Elo)",
    depth:"عمق تحلیل",
    analyze:"تحلیل",
    undo:"برگشت",
    fen:"موقعیت FEN",
    load:"بارگذاری FEN",
    analysis:"تحلیل",
    status:"سفید یا سیاه را انتخاب کن و شروع کن.",
    wait:"در انتظار موتور…",
    done:"تحلیل تمام شد. حرکت پیشنهادی یا هر حرکت قانونی را انجام بده.",
    whiteBottom:"سفید پایین صفحه",
    blackBottom:"سیاه پایین صفحه",
    engineLoading:"در حال بارگذاری موتور…",
    engineReady:"Stockfish آماده است",
    engineFail:"موتور در دسترس نیست — اتصال یا فایل‌های موتور را بررسی کن",
    needEngine:"منتظر بارگذاری Stockfish بمان.",
    invalidFen:"موقعیت FEN معتبر نیست.",
    gameOver:"پایان بازی",
    toMove:"نوبت حرکت",
    notYourTurn:"نوبت حریف است؛ راهنمایی در نوبت تو نمایش داده می‌شود.",
    note:"موتور نوبت تو را تحلیل و حرکت پیشنهادی را نمایش می‌دهد؛ حرکت را خودت انجام می‌دهی."
  }
};

const t = k => dict[lang][k] || dict.en[k];

function setLang() {
  document.documentElement.lang = lang;
  document.documentElement.dir = lang === "fa" ? "rtl" : "ltr";

  $("whiteBtn").textContent = t("white");
  $("blackBtn").textContent = t("black");
  $("newBtn").textContent = t("new");
  $("maxStrength").parentElement.lastChild.textContent = " " + t("max");
  $("analyzeBtn").textContent = t("analyze");
  $("undoBtn").textContent = t("undo");
  $("loadFenBtn").textContent = t("load");
  $("depth").previousElementSibling.textContent = t("depth");
  $("fen").previousElementSibling.textContent = t("fen");
  document.querySelector(".analysis h3").textContent = t("analysis");
  document.querySelector(".note").textContent = t("note");
  $("turnLabel").textContent = started ? turnText() : t("choose");
  $("orientation").textContent =
    playerColor === "w" ? t("whiteBottom") : t("blackBottom");

  render();
}

function turnText() {
  return (game.turn() === "w" ? "White" : "Black") + " " + t("toMove");
}

function render() {
  const b = $("board");
  b.innerHTML = "";

  for (let r = 0; r < 8; r++) {
    for (let c = 0; c < 8; c++) {
      const file = playerColor === "w" ? c : 7 - c;
      const rank = playerColor === "w" ? 7 - r : r;
      const sq = "abcdefgh"[file] + (rank + 1);
      const p = game.get(sq);
      const el = document.createElement("div");

      el.className = "square " + ((r + c) % 2 === 0 ? "light" : "dark");
      el.dataset.square = sq;

      if (p) {
        el.textContent = glyph[p.color + p.type];
        el.classList.add(p.color === "w" ? "white-piece" : "black-piece");
      }

      if (selected === sq) el.classList.add("selected");
      if (legal.includes(sq)) el.classList.add(p ? "capture" : "target");

      if (best && game.turn() === playerColor && best.from === sq)
        el.classList.add("hint-from");

      if (best && game.turn() === playerColor && best.to === sq)
        el.classList.add("hint-to");

      el.addEventListener("click", () => tap(sq));
      b.appendChild(el);
    }
  }

  $("turnLabel").textContent = started ? turnText() : t("choose");
  $("orientation").textContent =
    playerColor === "w" ? t("whiteBottom") : t("blackBottom");

  $("gameState").textContent = game.isGameOver() ? t("gameOver") : "";
}

function tap(sq) {
  if (busy || !started || game.isGameOver()) return;

  if (selected && legal.includes(sq)) {
    try {
      game.move({ from: selected, to: sq, promotion: "q" });
    } catch (e) {}

    selected = null;
    legal = [];
    best = null;
    render();
    afterMove();
    return;
  }

  const p = game.get(sq);

  if (p && p.color === game.turn()) {
    selected = sq;
    legal = game.moves({ square: sq, verbose: true }).map(m => m.to);
  } else {
    selected = null;
    legal = [];
  }

  render();
}

function afterMove() {
  if (game.isGameOver()) {
    $("status").textContent = t("gameOver") + " — " +
      (game.isDraw() ? "Draw" :
       game.isCheckmate() ? "Checkmate" :
       game.isStalemate() ? "Stalemate" : "Finished");
    return;
  }

  if (game.turn() === playerColor) analyze();
  else $("status").textContent = t("notYourTurn");
}

function start(color) {
  playerColor = color;
  game = new Chess();
  started = true;
  selected = null;
  legal = [];
  best = null;

  $("bestMove").textContent = "—";
  $("evaluation").textContent = "—";
  $("lines").textContent = "";
  $("status").textContent = t("status");

  render();

  if (game.turn() === playerColor) analyze();
  else $("status").textContent = t("notYourTurn");
}

/* STOCKFISH ENGINE */

let currentLines = [];

function createEngine() {
  const wasmBase =
    "https://cdn.jsdelivr.net/npm/stockfish@17.1.0/src/";

  const engineScript =
    wasmBase + "stockfish-17.1-lite-single-03e3232.js";

  const workerCode =
    `var Module={locateFile:(p)=>${JSON.stringify(wasmBase)}+p};` +
    `importScripts(${JSON.stringify(engineScript)});`;

  try {
    const blob = new Blob(
      [workerCode],
      { type: "text/javascript" }
    );

    const workerUrl = URL.createObjectURL(blob);

    engine = new Worker(workerUrl);

    engine.onmessage = e => {
      onEngineLine(String(e.data));
    };

    engine.onerror = e => {
      console.error("Stockfish worker error:", e);
      $("engineState").textContent = t("engineFail");
      $("engineState").classList.add("error");
    };

    engine.postMessage("uci");

  } catch (e) {
    console.error("Could not start Stockfish:", e);
    $("engineState").textContent = t("engineFail");
    $("engineState").classList.add("error");
  }
}

function onEngineLine(line) {
  if (line === "uciok") {
    engine.postMessage("setoption name MultiPV value 3");
    engine.postMessage("isready");
  }

  if (line === "readyok") {
    engineReady = true;
    $("engineState").textContent = t("engineReady");
    $("engineState").classList.remove("error");
  }

  if (line.startsWith("info") && line.includes(" pv "))
    currentLines.push(line);

  if (line.startsWith("bestmove")) {
    busy = false;

    const lines = currentLines.slice();
    currentLines = [];

    if (!lines.length) {
      $("status").textContent = "No analysis returned.";
      return;
    }

    displayAnalysis(lines);
  }
}

function parseInfo(line, fen) {
  const tokens = line.split(/\s+/);
  const idx = tokens.indexOf("pv");
  const scoreAt = tokens.indexOf("score");
  const depthAt = tokens.indexOf("depth");

  let cp = null;
  let mate = null;

  if (scoreAt >= 0) {
    if (tokens[scoreAt + 1] === "cp")
      cp = Number(tokens[scoreAt + 2]);

    if (tokens[scoreAt + 1] === "mate")
      mate = Number(tokens[scoreAt + 2]);
  }

  const pv = idx >= 0 ? tokens.slice(idx + 1) : [];
  let san = [];

  try {
    const clone = new Chess(fen);

    for (const u of pv.slice(0, 8)) {
      if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(u))
        break;

      const m = clone.move({
        from: u.slice(0, 2),
        to: u.slice(2, 4),
        promotion: u[4] || "q"
      });

      if (!m) break;
      san.push(m.san);
    }
  } catch (e) {}

  return {
    cp,
    mate,
    depth: depthAt >= 0 ? tokens[depthAt + 1] : "?",
    pv,
    san
  };
}

function displayAnalysis(lines) {
  const fen = game.fen();

  const parsed = lines
    .map(x => parseInfo(x, fen))
    .filter(x => x.pv.length);

  if (!parsed.length) return;

  const first = parsed[0];
  const cp = first.cp;

  let ev = first.mate !== null
    ? "Mate in " + first.mate
    : (cp === null ? "—" :
      ((game.turn() === "w" ? cp : -cp) / 100).toFixed(2));

  $("evaluation").textContent = ev;

  const u = first.pv[0];

  best = u
    ? { from: u.slice(0, 2), to: u.slice(2, 4) }
    : null;

  $("bestMove").textContent = first.san[0] || u || "—";

  $("lines").textContent = parsed.slice(0, 3)
    .map((x, i) =>
      `${i + 1}. ${x.san.join(" ") || x.pv.join(" ")} (d${x.depth})`
    )
    .join("\n");

  $("status").textContent = t("done");
  render();
}

function analyze() {
  if (!engineReady) {
    $("status").textContent = t("needEngine");
    return;
  }

  if (!started || game.isGameOver() || game.turn() !== playerColor)
    return;

  const fen = game.fen();
  const elo = Number($("elo").value);
  const depth = Math.max(
    8,
    Math.min(30, Number($("depth").value) || 14)
  );

  busy = true;
  currentLines = [];
  best = null;

  $("status").textContent = t("wait");
  $("bestMove").textContent = "…";
  render();

  if (!$("maxStrength").checked) {
    engine.postMessage("setoption name UCI_LimitStrength value true");
    engine.postMessage(
      "setoption name UCI_Elo value " +
      Math.max(1320, Math.min(3190, elo))
    );
    engine.postMessage(
      "setoption name Skill Level value " +
      (elo < 1320
        ? Math.max(0, Math.min(5, Math.round((elo - 600) / 144)))
        : 20)
    );
  } else {
    engine.postMessage("setoption name UCI_LimitStrength value false");
  }

  engine.postMessage("position fen " + fen);
  engine.postMessage("go depth " + depth);
}

/* BUTTONS AND CONTROLS */

$("whiteBtn").onclick = () => start("w");
$("blackBtn").onclick = () => start("b");
$("newBtn").onclick = () => start(playerColor);

$("analyzeBtn").onclick = analyze;

$("undoBtn").onclick = () => {
  if (busy) return;

  try {
    game.undo();
    selected = null;
    legal = [];
    best = null;
    render();

    if (started && game.turn() === playerColor)
      analyze();

  } catch (e) {}
};

$("loadFenBtn").onclick = () => {
  try {
    const candidate = new Chess($("fen").value.trim());

    game = candidate;
    started = true;
    selected = null;
    legal = [];
    best = null;

    render();

    if (game.turn() === playerColor)
      analyze();
    else
      $("status").textContent = t("notYourTurn");

  } catch (e) {
    $("status").textContent = t("invalidFen");
  }
};

$("elo").oninput = () => {
  $("eloValue").textContent = $("elo").value + " Elo";

  if (started && game.turn() === playerColor)
    analyze();
};

$("maxStrength").onchange = () => {
  if (started && game.turn() === playerColor)
    analyze();
};

$("langBtn").onclick = () => {
  lang = lang === "en" ? "fa" : "en";
  setLang();
};

/* SERVICE WORKER */

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch(() => {});
  });
}

setLang();
createEngine();
