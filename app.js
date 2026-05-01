const puzzlePool = [
  { type: "anagram", clue: "Unscramble the word.", prompt: "EKAC", answer: "CAKE", hint: "Sweet slice." },
  { type: "anagram", clue: "Unscramble the word.", prompt: "ALMP", answer: "LAMP", hint: "It gives light." },
  { type: "anagram", clue: "Unscramble the word.", prompt: "NTALI", answer: "TRAIN", hint: "Runs on tracks." },
  { type: "anagram", clue: "Unscramble the word.", prompt: "NEOPH", answer: "PHONE", hint: "You call with it." },
  { type: "anagram", clue: "Unscramble the word.", prompt: "RGDAEN", answer: "GARDEN", hint: "Plants grow here." },
  { type: "missing", clue: "Complete the word: B _ _ K", answer: "BOOK", hint: "You read it." },
  { type: "missing", clue: "Complete the word: S T _ R", answer: "STAR", hint: "It shines at night." },
  { type: "missing", clue: "Complete the word: M _ S _ C", answer: "MUSIC", hint: "You listen to it." },
  { type: "missing", clue: "Complete the word: W _ T _ R", answer: "WATER", hint: "You drink it." },
  { type: "missing", clue: "Complete the word: C _ O _ D", answer: "CLOUD", hint: "Floats in the sky." },
  { type: "choice", clue: "Which is a real word?", answer: "BRAVE", options: ["BRAVE", "BRAVOZ", "BRAVEN"], hint: "It means not afraid." },
  { type: "choice", clue: "Which is a real word?", answer: "SMILE", options: ["SMILE", "SMEEL", "SMAIL"], hint: "Happy face." },
  { type: "choice", clue: "Which is a real word?", answer: "RIVER", options: ["RIVER", "RIVAR", "RIVETT"], hint: "Water flows through it." },
  { type: "choice", clue: "Which is a real word?", answer: "MAGIC", options: ["MAGIC", "MAJIK", "MAGIKK"], hint: "A trick can feel like this." },
  { type: "choice", clue: "Which is a real word?", answer: "BRIDGE", options: ["BRIDGE", "BRIDJE", "BRIGE"], hint: "It crosses a gap." },
  { type: "hidden", clue: "Find the hidden word: 'The gold key glows.'", answer: "KEY", hint: "It opens locks." },
  { type: "hidden", clue: "Find the hidden word: 'A bright moon rose.'", answer: "MOON", hint: "Night sky." },
  { type: "hidden", clue: "Find the hidden word: 'The stone path bends.'", answer: "STONE", hint: "Hard rock." },
  { type: "hidden", clue: "Find the hidden word: 'The silver coin spins.'", answer: "COIN", hint: "Small money." },
  { type: "hidden", clue: "Find the hidden word: 'A quiet door opens.'", answer: "DOOR", hint: "You walk through it." },
  { type: "input", clue: "Opposite of cold.", answer: "HOT", hint: "Very warm." },
  { type: "input", clue: "A fast run is a...", answer: "SPRINT", hint: "Short and quick." },
  { type: "input", clue: "A place to sleep.", answer: "BED", hint: "Bedroom item." },
  { type: "input", clue: "A bright color like the sun.", answer: "YELLOW", hint: "Bananas are often this." },
  { type: "input", clue: "A puzzle answer that opens a lock.", answer: "CODE", hint: "Four letters." }
];

const bossPool = [
  { type: "boss", clue: "Boss lock: Four-letter vault word.", answer: "GOLD", hint: "Treasure metal." },
  { type: "boss", clue: "Boss lock: Four-letter opening tool.", answer: "KEYS", hint: "They unlock doors." },
  { type: "boss", clue: "Boss lock: Four-letter secret.", answer: "CODE", hint: "A password can be one." },
  { type: "boss", clue: "Boss lock: Four-letter strong box.", answer: "SAFE", hint: "This game has one." },
  { type: "boss", clue: "Boss lock: Four-letter win word.", answer: "OPEN", hint: "What the vault should do." }
];

const rankTitles = [
  { min: 0, title: "Rookie Solver" },
  { min: 700, title: "Quick Thinker" },
  { min: 1600, title: "Word Agent" },
  { min: 2800, title: "Vault Master" },
  { min: 4300, title: "Word Genius" }
];

const messages = ["Nice unlock!", "Sharp mind!", "Fast solve!", "Great streak!", "Vault cracked!"];
const $ = (selector) => document.querySelector(selector);
const storageKey = "word-lock-simple-vault";
const maxPuzzles = 5;

let store = loadStore();
let game = null;
let tick = null;
let audioCtx = null;

function loadStore() {
  const fallback = { runs: [], best: null, badges: [] };
  try {
    return { ...fallback, ...JSON.parse(localStorage.getItem(storageKey)) };
  } catch {
    return fallback;
  }
}

function saveStore() {
  localStorage.setItem(storageKey, JSON.stringify(store));
  renderHome();
}

function showScreen(id) {
  document.querySelectorAll(".screen").forEach((screen) => screen.classList.toggle("active", screen.id === id));
}

function shuffle(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swapIndex]] = [copy[swapIndex], copy[index]];
  }
  return copy;
}

function makePuzzleSet(seedDaily = false) {
  if (!seedDaily) return [...shuffle(puzzlePool).slice(0, maxPuzzles - 1), shuffle(bossPool)[0]];
  const day = Math.floor(Date.now() / 86400000);
  const rotated = [...puzzlePool].sort((a, b) => ((a.answer.charCodeAt(0) + day) % 17) - ((b.answer.charCodeAt(0) + day) % 17));
  return [...rotated.slice(0, maxPuzzles - 1), bossPool[day % bossPool.length]];
}

function playTone(kind) {
  try {
    audioCtx ||= new (window.AudioContext || window.webkitAudioContext)();
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.type = kind === "bad" ? "sawtooth" : "sine";
    osc.frequency.value = kind === "bad" ? 140 : 680;
    gain.gain.setValueAtTime(0.001, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.08, audioCtx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + 0.16);
    osc.start();
    osc.stop(audioCtx.currentTime + 0.18);
  } catch {}
}

function rankFor(score) {
  return rankTitles.reduce((current, rank) => (score >= rank.min ? rank.title : current), rankTitles[0].title);
}

function bestScore() {
  return store.runs.reduce((best, run) => Math.max(best, run.score), 0);
}

function renderHome() {
  $("#homeBest").textContent = bestScore();
  $("#homeTitle").textContent = rankFor(bestScore());
}

function startGame(daily = false) {
  clearInterval(tick);
  game = {
    puzzles: makePuzzleSet(daily),
    mode: daily ? "Daily Vault" : "Random Vault",
    index: 0,
    time: 60,
    maxTime: 60,
    score: 0,
    correct: 0,
    wrong: 0,
    streak: 0,
    bestStreak: 0,
    hints: 0,
    startedAt: Date.now()
  };
  $("#safe").className = "safe";
  $("#storyCard").textContent = daily
    ? "Today’s vault has five fixed locks. Beat it once, then chase a faster score."
    : "Five random word locks loaded. Crack them quickly and beat your best score.";
  $("#vaultIcon").textContent = "WL";
  $("#vaultName").textContent = game.mode;
  $("#ghostScore").textContent = store.best ? `Best: ${store.best.time}s` : "Best: --";
  showScreen("gameScreen");
  renderPuzzle();
  updateTimer();
  tick = setInterval(() => {
    game.time = Math.max(0, game.time - 1);
    updateTimer();
    if (game.time <= 0) finishGame(false);
  }, 1000);
}

function updateTimer() {
  const pct = Math.max(0, (game.time / game.maxTime) * 100);
  const color = game.time <= 10 ? "var(--red)" : game.time <= 20 ? "var(--gold)" : "var(--blue)";
  $("#timerText").textContent = Math.ceil(game.time);
  $("#timerHalo").style.setProperty("--timer", `${pct}%`);
  $("#timerHalo").style.setProperty("--timer-color", color);
}

function renderPuzzle() {
  const puzzle = game.puzzles[game.index];
  $("#puzzleCount").textContent = `Lock ${game.index + 1}/5`;
  $("#feedback").textContent = "";
  $("#feedback").className = "feedback";

  const typeLabel = puzzle.type === "boss" ? "Final Lock" : puzzle.type;
  if (puzzle.type === "anagram") {
    renderAnagram(puzzle, typeLabel);
  } else if (puzzle.type === "choice") {
    renderChoice(puzzle, typeLabel);
  } else {
    renderInput(puzzle, typeLabel);
  }
}

function cardHeader(puzzle, typeLabel) {
  return `<span class="puzzle-type">${typeLabel}</span><p class="clue">${puzzle.clue}</p>`;
}

function renderInput(puzzle, typeLabel) {
  $("#puzzleCard").innerHTML = `
    ${cardHeader(puzzle, typeLabel)}
    <form class="answer-form" id="answerForm">
      <input class="answer-input" id="answerInput" autocomplete="off" inputmode="text" maxlength="12" placeholder="ANSWER" />
      <button class="unlock-button" type="submit">Unlock</button>
    </form>
  `;
  $("#answerInput").focus({ preventScroll: true });
  $("#answerForm").addEventListener("submit", (event) => {
    event.preventDefault();
    checkAnswer($("#answerInput").value);
  });
}

function renderChoice(puzzle, typeLabel) {
  $("#puzzleCard").innerHTML = `
    ${cardHeader(puzzle, typeLabel)}
    <div class="choice-list">
      ${shuffle(puzzle.options).map((option) => `<button class="choice-button" data-answer="${option}">${option}</button>`).join("")}
    </div>
  `;
  document.querySelectorAll(".choice-button").forEach((button) => {
    button.addEventListener("click", () => checkAnswer(button.dataset.answer));
  });
}

function renderAnagram(puzzle, typeLabel) {
  const letters = puzzle.prompt.split("");
  $("#puzzleCard").innerHTML = `
    ${cardHeader(puzzle, typeLabel)}
    <div id="builtAnswer" class="built-answer">Tap letters</div>
    <div class="tile-rack">
      ${letters.map((letter, index) => `<button class="letter-tile" data-index="${index}" data-letter="${letter}">${letter}</button>`).join("")}
    </div>
    <div class="mini-row" style="gap:10px;margin-top:10px">
      <button id="clearTiles" class="secondary-button" style="flex:1">Clear</button>
      <button id="submitTiles" class="unlock-button" style="flex:1">Unlock</button>
    </div>
  `;
  const built = [];
  document.querySelectorAll(".letter-tile").forEach((button) => {
    button.addEventListener("click", () => {
      if (button.classList.contains("used")) return;
      button.classList.add("used");
      built.push(button.dataset.letter);
      $("#builtAnswer").textContent = built.join("");
    });
  });
  $("#clearTiles").addEventListener("click", () => {
    built.length = 0;
    $("#builtAnswer").textContent = "Tap letters";
    document.querySelectorAll(".letter-tile").forEach((button) => button.classList.remove("used"));
  });
  $("#submitTiles").addEventListener("click", () => checkAnswer(built.join("")));
}

function normalize(value) {
  return String(value).trim().toUpperCase().replace(/[^A-Z]/g, "");
}

function checkAnswer(value) {
  const puzzle = game.puzzles[game.index];
  normalize(value) === puzzle.answer ? handleCorrect() : handleWrong();
}

function handleCorrect() {
  const quick = game.time / game.maxTime;
  game.correct += 1;
  game.streak += 1;
  game.bestStreak = Math.max(game.bestStreak, game.streak);
  game.time = Math.min(game.maxTime + 10, game.time + 3);
  game.score += Math.round(120 + quick * 90 + Math.max(0, game.streak - 1) * 35);
  if (game.streak === 3) game.score += 180;
  $("#safe").classList.add(`unlocked-${game.index + 1}`, "pulse");
  $("#safe .dial").style.transform = `rotate(${(game.index + 1) * 54}deg)`;
  setFeedback(game.streak === 3 ? "Combo x2!" : messages[Math.floor(Math.random() * messages.length)], true);
  playTone("good");
  setTimeout(() => $("#safe").classList.remove("pulse"), 380);
  game.index += 1;
  if (game.index >= game.puzzles.length) {
    setTimeout(() => finishGame(true), 650);
  } else {
    setTimeout(renderPuzzle, 650);
  }
}

function handleWrong() {
  game.wrong += 1;
  game.streak = 0;
  game.time = Math.max(0, game.time - 5);
  $("#gameStage").classList.add("shake");
  document.body.classList.add("flash");
  setFeedback("Try again. -5 seconds", false);
  playTone("bad");
  setTimeout(() => {
    $("#gameStage").classList.remove("shake");
    document.body.classList.remove("flash");
  }, 280);
  updateTimer();
  if (game.time <= 0) finishGame(false);
}

function setFeedback(text, good) {
  $("#feedback").textContent = text;
  $("#feedback").className = good ? "feedback" : "feedback bad";
}

function useHint() {
  if (!game) return;
  const puzzle = game.puzzles[game.index];
  game.hints += 1;
  game.score = Math.max(0, game.score - 45);
  setFeedback(`Hint: ${puzzle.hint}`, true);
}

function finishGame(won) {
  clearInterval(tick);
  if (!game) return;
  const elapsed = Math.max(1, Math.round((Date.now() - game.startedAt) / 1000));
  const accuracy = game.correct / Math.max(1, game.correct + game.wrong);
  const perfectBonus = won && game.correct === 5 && game.wrong === 0 ? 500 : 0;
  const finalScore = won
    ? Math.max(0, game.score + Math.round(game.time * 15) + Math.round(accuracy * 260) + perfectBonus - game.hints * 30)
    : Math.max(0, Math.round(game.score * 0.35));
  const run = {
    id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now()),
    mode: game.mode,
    won,
    score: finalScore,
    time: elapsed,
    accuracy,
    date: new Date().toISOString()
  };
  store.runs.unshift(run);
  store.runs = store.runs.slice(0, 60);
  if (won && (!store.best || elapsed < store.best.time || finalScore > store.best.score)) {
    store.best = { time: elapsed, score: finalScore };
  }
  if (won && !store.badges.includes("Vault Cracked")) store.badges.push("Vault Cracked");
  if (perfectBonus > 0 && !store.badges.includes("Perfect Vault")) store.badges.push("Perfect Vault");
  if (won) $("#safe").classList.add("open");
  saveStore();
  renderResult(run, perfectBonus > 0);
  showScreen("resultScreen");
}

function renderResult(run, perfect) {
  const title = run.won ? "Vault cracked!" : "Almost there";
  const body = run.won
    ? `You unlocked the ${run.mode} in ${run.time} seconds.`
    : "Almost there. Try again and beat your last score.";
  const stars = run.won ? (perfect ? "***" : run.accuracy > 0.8 ? "**" : "*") : "-";
  const share = `I unlocked Word Lock in ${run.time} seconds. Can you beat me?`;
  $("#resultPanel").innerHTML = `
    <div class="result-badge">${run.won ? "*" : "!"}</div>
    <p class="eyebrow">${stars}</p>
    <h2>${title}</h2>
    <p class="muted">${body}</p>
    <div class="result-score">${run.score}</div>
    <p class="muted">${rankFor(bestScore())}</p>
    <div class="reward-grid">
      <div class="reward-chip">Speed<br />${run.time}s</div>
      <div class="reward-chip">Accuracy<br />${Math.round(run.accuracy * 100)}%</div>
      <div class="reward-chip">Badges<br />${store.badges.length}</div>
    </div>
    <div class="result-actions">
      <button class="primary-button" id="retryBtn">Play Again</button>
      <button class="secondary-button" id="homeBtn">Home</button>
      <button class="secondary-button" id="shareBtn">Share Result</button>
    </div>
  `;
  $("#retryBtn").addEventListener("click", () => startGame(false));
  $("#homeBtn").addEventListener("click", () => showScreen("homeScreen"));
  $("#shareBtn").addEventListener("click", async () => {
    if (navigator.share) {
      await navigator.share({ title: "Word Lock: Vault", text: share });
    } else {
      await navigator.clipboard.writeText(share);
      $("#shareBtn").textContent = "Copied";
    }
  });
}

function renderLeaderboard() {
  const weekAgo = Date.now() - 7 * 86400000;
  const runs = store.runs
    .filter((run) => new Date(run.date).getTime() >= weekAgo)
    .sort((a, b) => b.score - a.score)
    .slice(0, 10);
  $("#leaderboardList").innerHTML = runs.length ? runs.map((run, index) => `
    <div class="leader-row">
      <span class="rank-dot">${index + 1}</span>
      <span>
        <strong>${run.mode}</strong><br />
        <span class="muted">${run.won ? "Unlocked" : "Attempt"} - ${run.time}s - ${Math.round(run.accuracy * 100)}%</span>
      </span>
      <strong>${run.score}</strong>
    </div>
  `).join("") : `<div class="leader-row"><span class="rank-dot">1</span><span><strong>No runs yet</strong><br /><span class="muted">Crack the vault to claim the board.</span></span><strong>0</strong></div>`;
}

function bindEvents() {
  $("#playBtn").addEventListener("click", () => startGame(false));
  $("#dailyBtn").addEventListener("click", () => startGame(true));
  $("#leaderboardBtn").addEventListener("click", () => {
    renderLeaderboard();
    showScreen("leaderboardScreen");
  });
  $("#quitBtn").addEventListener("click", () => {
    clearInterval(tick);
    showScreen("homeScreen");
  });
  $("#hintBtn").addEventListener("click", useHint);
  $("#resetScoresBtn").addEventListener("click", () => {
    store = { runs: [], best: null, badges: [] };
    saveStore();
    renderLeaderboard();
  });
  document.querySelectorAll("[data-go]").forEach((button) => {
    button.addEventListener("click", () => showScreen(button.dataset.go));
  });
}

bindEvents();
renderHome();
