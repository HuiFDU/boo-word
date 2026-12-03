(() => {
  "use strict";

  const chapters = [
    { title: "Santa Claus", type: "letters", activity: "Missing Letters", mark: "Aa",
      story: "Some letters are missing from Santa’s list for the trip. Listen to each word, fill the glowing letter slots, and help the sleigh take off!",
      ending: "The first lantern glows. Santa and his reindeer take the little prince to the castle gate in their sleigh." },
    { title: "Magic Castle", type: "sentence", activity: "Choose the Word", mark: "“ ”",
      story: "The door opens when it hears six complete sentences. Fit the missing word into each sentence to warm the hall with candlelight.",
      ending: "All six candles shine, and the second lantern glows. The door opens. The prince sees the stairs to the Star Tower." },
    { title: "Star Tower", type: "reading", activity: "Read the Clues", mark: "§",
      story: "Three clue pages float down from the princess’s tower window. Read each page closely—you will need her secrets to unlock the tower door!",
      ending: "The third lantern shines, and Lumi lights the tower steps." }
  ];
  const roomArt = [
    { arrival: "santa-festive", fallback: "santa-workshop", practice: "letter-loft" },
    { arrival: "sentence-hall", practice: "sentence-hall" },
    { arrival: "star-halloween", fallback: "star-tower", practice: "reading-room" }
  ];
  const propSecrets = [
    { file: "christmas-ornament", cls: "room-prop ornament", cue: "ornament", label: "🔔 Jingle! Santa’s sleigh bell rings in the snow!" },
    { file: "castle-key", cls: "room-prop castle-key", cue: "key-glint", label: "🗝️ The brass key hums softly beside the Listening Door!" },
    { file: "halloween-pumpkin", cls: "room-prop pumpkin", cue: "pumpkin", label: "🎃 Boo’s starry pumpkin winks back at you!" }
  ];

  const main = document.querySelector("#main");
  const storageNote = document.querySelector("#storage-note");
  const keys = {
    solved: "boo-word.v1.solved",
    mistakes: "boo-word.v1.mistakes",
    mastered: "boo-word.v3.mastered",
    meta: "boo-word.v3.meta",
    fresh: "boo-word.v4.fresh"
  };

  const byId = new Map();
  const shelves = chapters.map(() => []);
  const source = Array.isArray(window.BOO_QUESTIONS) ? window.BOO_QUESTIONS : [];
  for (const entry of source) {
    if (!entry || !["string", "number"].includes(typeof entry.id)) continue;
    const id = String(entry.id);
    const chapter = Number(entry.chapter) - 1;
    if (!id.trim() || byId.has(id) || !chapters[chapter] || chapters[chapter].type !== entry.type ||
        typeof entry.prompt !== "string" || !entry.prompt.trim() || typeof entry.explanation !== "string" ||
        !Array.isArray(entry.options) || entry.options.length < 2 ||
        !entry.options.every(option => typeof option === "string" && option.trim()) ||
        !Number.isInteger(entry.answer) || entry.answer < 0 || entry.answer >= entry.options.length) continue;
    const question = { ...entry, id, chapter };
    shelves[chapter].push(question);
    byId.set(id, question);
  }

  const pairBySource = new Map();
  const sourceOfFresh = new Map();
  const practiceSource = Array.isArray(window.BOO_PRACTICE_PAIRS) ? window.BOO_PRACTICE_PAIRS : [];
  for (const entry of practiceSource) {
    if (!entry || typeof entry.id !== "string" || typeof entry.sourceId !== "string") continue;
    const base = byId.get(entry.sourceId);
    if (!base || pairBySource.has(base.id) || byId.has(entry.id) || sourceOfFresh.has(entry.id) ||
        Number(entry.chapter) - 1 !== base.chapter || entry.type !== base.type ||
        typeof entry.prompt !== "string" || !entry.prompt.trim() || typeof entry.explanation !== "string" ||
        !Array.isArray(entry.options) || entry.options.length < 2 ||
        !entry.options.every(option => typeof option === "string" && option.trim()) ||
        !Number.isInteger(entry.answer) || entry.answer < 0 || entry.answer >= entry.options.length) continue;
    if (base.type === "reading" && (typeof entry.passage !== "string" || !entry.passage.trim())) continue;
    pairBySource.set(base.id, { ...entry, chapter: base.chapter, fresh: true });
    sourceOfFresh.set(entry.id, base.id);
  }
  function cardId(q) { return q.sourceId || q.id; }
  function hasFresh(q) { return pairBySource.has(q.id); }
  function isCardDone(q) { return hasFresh(q) ? freshMastered.has(q.id) : mastered.has(q.id); }

  function storageWarning() {
    storageNote.textContent = "Your browser could not access its save data. You can keep playing in this tab.";
  }
  function readIds(key) {
    try {
      const data = JSON.parse(localStorage.getItem(key) || "[]");
      return new Set(Array.isArray(data) ? data.filter(id => typeof id === "string") : []);
    } catch {
      storageWarning();
      return new Set();
    }
  }
  const solved = readIds(keys.solved);
  const mistakes = readIds(keys.mistakes);
  const mastered = readIds(keys.mastered);
  const freshMastered = readIds(keys.fresh);

  function readMeta() {
    const fallback = { bestStreak: 0, stars: [0, 0, 0], doorOpened: false };
    try {
      const parsed = JSON.parse(localStorage.getItem(keys.meta) || "null");
      if (!parsed || typeof parsed !== "object") return fallback;
      const stars = Array.isArray(parsed.stars)
        ? [0, 1, 2].map(i => Math.max(0, Math.min(3, Number(parsed.stars[i]) || 0)))
        : [0, 0, 0];
      return {
        bestStreak: Math.max(0, Number(parsed.bestStreak) || 0),
        stars,
        doorOpened: Boolean(parsed.doorOpened)
      };
    } catch {
      storageWarning();
      return fallback;
    }
  }
  const meta = readMeta();
  let streak = 0;

  function saveSet(key, collection) {
    try { localStorage.setItem(key, JSON.stringify([...collection])); }
    catch { storageWarning(); }
  }
  function remember(key, collection, id) {
    for (const existing of readIds(key)) collection.add(existing);
    collection.add(id);
    saveSet(key, collection);
  }
  function forget(key, collection, id) {
    for (const existing of readIds(key)) collection.add(existing);
    collection.delete(id);
    saveSet(key, collection);
  }
  function saveMeta() {
    try { localStorage.setItem(keys.meta, JSON.stringify(meta)); }
    catch { storageWarning(); }
  }

  const libraryNav = document.querySelector("#library-nav");
  const bookNav = document.querySelector("#book-nav");
  const petNav = document.querySelector("#pet-nav");
  const companions = window.BOO_COMPANIONS?.({ solved, element, art, button, label, storageWarning });
  petNav.hidden = !companions;
  const soundButton = document.querySelector("#sound-toggle");
  const audio = window.BOO_AUDIO;
  const soundKey = "boo-word.v2.sound";
  const hasAudio = typeof audio?.setEnabled === "function" && !!(window.AudioContext || window.webkitAudioContext);
  const canSpeak = Boolean(audio?.canSpeak?.());
  let wantsSound = true;
  try { wantsSound = localStorage.getItem(soundKey) !== "off"; }
  catch { storageWarning(); }
  const welcome = document.querySelector("#sound-welcome");
  let soundOn = false;
  let soundPending = false;
  let audioFailed = false;
  let soundRequest = 0;
  let startResult = Promise.resolve(false);

  function showSound() {
    soundButton.disabled = !hasAudio;
    soundButton.setAttribute("aria-pressed", String(soundOn || soundPending));
    soundButton.textContent = soundPending ? "Starting · Mute" : soundOn ? "Sound on" : audioFailed && wantsSound ? "Retry sound" : "Sound off";
    soundButton.title = !hasAudio ? "Audio is unavailable in this browser."
      : soundPending ? "Cancel music startup and stay muted." : soundOn ? "Mute music and answer sounds." : "Turn on music and answer sounds.";
    soundButton.setAttribute("aria-label", soundButton.textContent + ". " + soundButton.title);
  }
  function muteEngine() {
    try { Promise.resolve(audio?.setEnabled(false)).catch(() => {}); }
    catch { /* A lost audio device need not interrupt the game. */ }
  }
  function keepPreference(enabled) {
    wantsSound = enabled;
    try { localStorage.setItem(soundKey, enabled ? "on" : "off"); }
    catch { storageWarning(); }
  }
  async function activateSound(request) {
    let timer;
    let active = false;
    try {
      active = await Promise.race([audio.setEnabled(true), new Promise(resolve => {
        timer = setTimeout(() => resolve(false), 1200);
      })]);
    } catch { /* The game can continue in silence. */ }
    finally { clearTimeout(timer); }
    if (request !== soundRequest) return false;
    soundPending = false;
    soundOn = !!active && wantsSound;
    audioFailed = !soundOn;
    if (!soundOn) muteEngine();
    showSound();
    return soundOn;
  }
  function turnOn() {
    if (soundPending) return startResult;
    soundPending = true;
    audioFailed = false;
    showSound();
    startResult = activateSound(++soundRequest);
    return startResult;
  }
  function turnOff() {
    ++soundRequest;
    soundPending = false;
    soundOn = false;
    audioFailed = false;
    keepPreference(false);
    muteEngine();
    showSound();
  }
  function closeWelcome() {
    welcome.close();
    main.querySelector(".station-button:enabled")?.focus();
  }
  document.querySelector("#start-audible").addEventListener("click", () => {
    keepPreference(true);
    turnOn();
    closeWelcome();
  });
  document.querySelector("#start-muted").addEventListener("click", () => { turnOff(); closeWelcome(); });
  welcome.addEventListener("cancel", event => { event.preventDefault(); turnOff(); closeWelcome(); });
  soundButton.addEventListener("click", () => {
    if (soundOn || soundPending) turnOff();
    else { keepPreference(true); turnOn(); }
  });
  function openWithMusic() {
    if (!hasAudio || !wantsSound) return;
    const result = turnOn();
    const openingRequest = soundRequest;
    result.then(active => {
      if (active || !wantsSound || openingRequest !== soundRequest || typeof welcome.showModal !== "function") return;
      welcome.showModal();
      document.querySelector("#start-audible").focus();
    });
  }
  function playCue(cue, detail = 1, anchor = null) {
    if (!hasAudio || !wantsSound) return;
    const run = () => {
      if (!soundOn || (anchor && !anchor.isConnected)) return;
      try { Promise.resolve(audio.play(cue, detail)).catch(() => {}); }
      catch { /* Audio is optional during play. */ }
    };
    if (soundOn) run();
    else startResult.then(run);
  }

  let view = "home";
  let session = null;

  function element(tag, cls, content) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (content !== undefined) node.textContent = content;
    return node;
  }
  function button(labelText, cls, run) {
    const node = element("button", cls, labelText);
    node.type = "button";
    node.addEventListener("click", run);
    return node;
  }
  function primary(labelText, run) {
    const node = button(labelText, "primary", run);
    const arrow = element("span", "arrow", "→");
    arrow.setAttribute("aria-hidden", "true");
    node.append(arrow);
    return node;
  }
  function speakButton(textLabel, spokenText, rate = 0.9) {
    if (!canSpeak || !spokenText) return null;
    const btn = button("🔊 " + textLabel, "speak-btn", () => {
      btn.classList.remove("speaking");
      void btn.offsetWidth;
      btn.classList.add("speaking");
      audio.speak(spokenText, { rate });
      setTimeout(() => btn.classList.remove("speaking"), 1200);
    });
    return btn;
  }
  function art(file, cls) {
    const image = element("img", cls);
    image.alt = "";
    image.hidden = true;
    image.addEventListener("load", () => { image.hidden = false; }, { once: true });
    image.src = "./assets/" + file + ".webp";
    return image;
  }

  function label(text) { return element("p", "eyebrow", text); }
  function chapterName(i) { return "Chapter " + ["I", "II", "III"][i]; }
  function count(i) { return shelves[i].filter(q => solved.has(q.id)).length; }
  function finished(i) { return shelves[i].length > 0 && count(i) === shelves[i].length; }

  function chapterStars(i) {
    if (meta.stars[i] > 0) return meta.stars[i];
    if (!finished(i)) return 0;
    const missedInChapter = shelves[i].filter(q => mistakes.has(q.id)).length;
    const clean = shelves[i].length - missedInChapter;
    return clean === shelves[i].length ? 3 : clean >= 4 ? 2 : 1;
  }
  function starBadge(stars, compact = false) {
    const wrap = element("span", compact ? "star-row compact" : "star-row");
    const text = [1, 2, 3].map(n => n <= stars ? "★" : "☆").join("");
    wrap.textContent = text;
    wrap.setAttribute("aria-label", stars + " of 3 chapter stars");
    if (stars === 3) wrap.dataset.perfect = "true";
    return wrap;
  }

  function roomAtmosphere(i, toastHost) {
    const effects = element("div", "room-atmosphere theme-" + i);
    effects.setAttribute("aria-hidden", "true");
    const lightTotal = i === 1 ? 3 + count(1) : [9, 4, 4][i];
    for (let n = 0; n < lightTotal; n++) {
      const light = element("i", "ambient-light");
      light.style.left = (8 + (n * 29) % 82) + "%";
      light.style.top = (9 + (n * 23) % 57) + "%";
      light.style.setProperty("--phase", (-n * .83) + "s");
      effects.append(light);
    }
    const secret = propSecrets[i];
    if (secret) {
      const propBtn = element("button", "prop-button " + secret.cls);
      propBtn.type = "button";
      propBtn.tabIndex = -1;
      propBtn.setAttribute("aria-hidden", "true");
      propBtn.append(art(secret.file, "prop-img"));
      propBtn.addEventListener("click", () => {
        propBtn.classList.remove("prop-pop");
        void propBtn.offsetWidth;
        propBtn.classList.add("prop-pop");
        playCue(secret.cue, 1, propBtn);
        if (toastHost) {
          toastHost.querySelector(".scene-toast")?.remove();
          const toast = element("span", "scene-toast", secret.label);
          toastHost.append(toast);
          setTimeout(() => toast.remove(), 2400);
        }
      });
      effects.append(propBtn);
    }
    return effects;
  }

  function buildCompanionSlot() {
    if (!companions || !session) return null;
    const host = element("div", "companion-slot");
    updateCompanionSlot(host);
    return host;
  }

  function updateCompanionSlot(host = main.querySelector(".companion-slot")) {
    if (!host || !companions || !session) return;
    const card = companions.roomCard({
      chargesLeft: session.petCharges,
      usedThisTurn: session.petUsedOnIndex === session.index,
      answered: session.pick !== null,
      shielded: session.shield,
      mood: session.petMood || "idle",
      customLine: session.petLine || "",
      onUseSkill: pet => useCompanionSkill(pet)
    });
    if (card) host.replaceChildren(card);
    else host.replaceChildren();
  }

  function roomSpread(i, panel, playing = false) {
    const spread = element("div", playing ? "room-spread playing" : "room-spread");
    const scene = element("figure", "room-view");
    const room = roomArt[i];
    const review = playing && session?.mode !== "story";
    const sources = review ? [room.practice] : [...new Set([room.arrival, room.fallback, room.practice].filter(Boolean))];
    const image = art(sources.shift(), "room-painting");
    image.alt = chapters[i].title + (playing ? " practice room" : " chapter scene");
    image.addEventListener("error", () => {
      if (sources.length) image.src = "./assets/" + sources.shift() + ".webp";
      else spread.classList.add("scene-missing");
    });
    const landscape = element("div", "room-landscape");
    const progressRatio = shelves[i].length ? count(i) / shelves[i].length : 1;
    landscape.style.setProperty("--lit-progress", progressRatio.toFixed(2));
    landscape.dataset.chapter = String(i);
    landscape.append(image, roomAtmosphere(i, landscape));
    scene.append(landscape);
    if (playing) {
      const caption = element("figcaption", "room-caption");
      const topRow = element("div", "room-caption-row");
      topRow.append(element("span", "eyebrow", chapterName(i)), starBadge(chapterStars(i), true));
      caption.append(topRow, element("span", "room-name", chapters[i].title));
      scene.append(caption);
      const petSlot = buildCompanionSlot();
      if (petSlot) scene.append(petSlot);
    }
    spread.append(scene, panel);
    return spread;
  }

  function doorCandles() {
    const lights = element("div", "door-candles");
    const total = shelves[1].length;
    const lit = count(1);
    const marks = element("span", "candle-marks");
    marks.setAttribute("aria-hidden", "true");
    for (let i = 0; i < total; i++) marks.append(element("i", i < lit ? "lit" : ""));
    lights.append(marks, element("span", "", lit + " of " + total + " hall candles lit" + (lit === total && total > 0 ? " · Door unlocked!" : "")));
    return lights;
  }

  function streakMeter() {
    const wrap = element("span", "streak-pill");
    if (streak >= 3) wrap.dataset.hot = "true";
    const shieldText = session?.shield ? " · 🍀 Shield" : "";
    if (streak > 0) {
      const rank = streak >= 6 ? "Starlight Blaze" : streak >= 3 ? "Bright Lantern" : "Warm Spark";
      wrap.textContent = "✦ Streak " + streak + " · " + rank + shieldText;
    } else if (session?.shield) {
      wrap.textContent = "🍀 Lucky Shield ready";
    } else {
      wrap.textContent = "✦ Lumi’s Lantern ready";
      wrap.dataset.idle = "true";
    }
    return wrap;
  }

  function nextChapter() { return chapters.findIndex((_, i) => !finished(i)); }
  function savedQuestions() {
    const seen = new Set();
    const cards = [];
    for (const raw of mistakes) {
      const id = sourceOfFresh.get(raw) || raw;
      const card = byId.get(id);
      if (card && !seen.has(id)) { seen.add(id); cards.push(card); }
    }
    return cards;
  }
  function unmasteredQuestions() { return savedQuestions().filter(q => !isCardDone(q)); }

  function updateNav() {
    const isBook = view === "book" || ((view === "quiz" || view === "review-end") && session?.mode === "book");
    const active = view === "companions" ? petNav : isBook ? bookNav : libraryNav;
    for (const item of [libraryNav, bookNav, petNav]) {
      if (item === active) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
    }
    const saved = savedQuestions();
    const pending = unmasteredQuestions();
    const badge = document.querySelector("#book-count");
    badge.textContent = !saved.length ? "0" : pending.length ? String(pending.length) : "★";
    badge.dataset.allMastered = String(saved.length > 0 && pending.length === 0);
  }

  function show(name, sceneKey, ...nodes) {
    audio?.stopSpeech?.();
    audio?.setScene?.(sceneKey);
    view = name;
    main.replaceChildren(...nodes);
    updateNav();
  }
  function focusOn(node) {
    if (!node) return;
    node.tabIndex = -1;
    node.focus();
  }
  function headingFocus() { focusOn(main.querySelector("h1")); }

  function lampCount() {
    const total = chapters.filter((_, i) => finished(i)).length;
    const meter = element("div", "lamps");
    const marks = element("span", "lamp-marks");
    marks.setAttribute("aria-hidden", "true");
    chapters.forEach((_, i) => marks.append(element("i", finished(i) ? "lit" : "")));
    const totalStars = [0, 1, 2].reduce((sum, i) => sum + chapterStars(i), 0);
    meter.append(
      marks,
      element("span", "", total + " of 3 lanterns lit"),
      element("span", "lamp-divider", "·"),
      element("span", "total-stars", "★ " + totalStars + "/9 stars")
    );
    return meter;
  }

  function home(moveFocus = true) {
    session = null;
    const map = element("section", "story-map");
    const heading = element("h1", "", "The Three ");
    heading.append(element("em", "", "Lost Lights"));
    const next = nextChapter();
    const copy = element("div", "map-copy");
    copy.append(label("Star Tower Castle · Story map"), heading);
    const description = !byId.size ? "The shelves are empty. Add the question bank to begin."
      : next < 0 ? "The three lanterns shine again! Unlock the Star Tower door with the princess’s clues, or revisit any room to earn all 9 golden stars."
      : "On Christmas Eve, the winter wind blows out three lanterns. The little princess is trapped in the Star Tower. You are the little prince. Santa and his reindeer will take you to the castle gate.";
    copy.append(element("p", "map-story", description));
    if (byId.size && next >= 0) copy.append(element("p", "map-story", "Boo keeps your tricky cards. Lumi and your animal friends light your way."));
    copy.append(lampCount());
    if (document.querySelector("#prologue canvas")) {
      copy.append(button("▶ Watch the intro", "text-btn intro-replay", () => playPrologue()));
    }
    const badges = element("div", "map-badges");
    const friend = companions?.badge();
    if (friend) badges.append(friend);
    if (meta.bestStreak >= 2) {
      badges.append(element("div", "pet-badge streak-record", "✦ Best streak · " + meta.bestStreak));
    }
    if (badges.childElementCount) copy.append(badges);
    if (next < 0) {
      const endActions = element("div", "actions map-end-actions");
      endActions.append(
        primary(meta.doorOpened ? "Read the ending" : "Unlock the Tower Door", () => meta.doorOpened ? storyEnd() : towerDoorFinale()),
        button("Replay Tower Door lock", "secondary", towerDoorFinale)
      );
      copy.append(endActions);
    }

    const route = element("ol", "map-route");
    route.setAttribute("aria-label", "Route through the library");
    chapters.forEach((chapter, i) => {
      const done = finished(i);
      const locked = next >= 0 && i > next;
      const ready = shelves[i].length > 0;
      const stop = element("li", "station");
      stop.dataset.state = !ready || locked ? "locked" : done ? "lit" : "open";
      const enter = button("", "station-button", () => startChapter(i));
      enter.disabled = locked || !ready;
      const pin = element("span", "map-pin", String(i + 1));
      pin.setAttribute("aria-hidden", "true");
      const sign = element("span", "station-sign");
      const status = !ready ? "Awaiting questions" : locked ? "Locked · Light lantern " + i :
        done ? "Lantern lit · Replay for ★" : count(i) ? "Continue puzzles" : "Enter this room";
      const progress = count(i) + "/" + shelves[i].length + " solved";
      sign.append(
        element("span", "station-title", chapter.title),
        element("span", "station-activity", chapter.activity),
        element("span", "station-status", status),
        element("span", "station-progress", progress + (i === 0 && ready && !done ? " · Solve all to light" : ""))
      );
      if (done) sign.append(starBadge(chapterStars(i), true));
      enter.setAttribute("aria-label", chapterName(i) + ", " + chapter.title + ", " + chapter.activity + ", " + status + ", " + progress);
      enter.append(pin, sign);
      stop.append(enter);
      route.append(stop);
    });
    const cover = art("castle-arrival", "map-scene");
    cover.addEventListener("error", () => { cover.src = "./assets/scene.webp"; }, { once: true });
    map.append(cover, copy, route);
    show("home", "map", map);
    if (moveFocus) headingFocus();
  }

  function shuffleArray(items) {
    const arr = [...items];
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [arr[i], arr[j]] = [arr[j], arr[i]];
    }
    return arr;
  }

  function cloneWithShuffledOptions(q) {
    const pairs = q.options.map((opt, idx) => ({ opt, right: idx === q.answer }));
    const mixed = shuffleArray(pairs);
    return {
      ...q,
      options: mixed.map(p => p.opt),
      answer: mixed.findIndex(p => p.right)
    };
  }

  function prepareQueue(mode, rawQueue) {
    if (mode !== "replay") return [...rawQueue];
    const ch = rawQueue[0]?.chapter;
    let ordered = [...rawQueue];
    if (ch === 2) {
      // Preserve passage page order so the three letters read in story sequence.
      ordered = [...rawQueue];
    } else {
      ordered = shuffleArray(rawQueue);
    }
    return ordered.map(cloneWithShuffledOptions);
  }

  function startChapter(i) {
    const next = nextChapter();
    if (i < 0 || !shelves[i]?.length || (next >= 0 && i > next)) return;
    const replay = finished(i);
    const queue = replay ? shelves[i] : shelves[i].filter(q => !solved.has(q.id));
    const chapter = chapters[i];
    const panel = element("section", "panel story-page chapter-intro");
    const topMeta = element("div", "intro-meta");
    topMeta.append(label(chapterName(i) + " · " + chapter.activity));
    if (replay) topMeta.append(starBadge(chapterStars(i)));
    panel.append(topMeta, element("h1", "", chapter.title));
    if (i === 1) panel.append(element("h2", "door-title", "The Door That Listens"));
    panel.append(element("p", "story-line", chapter.story));
    if (replay) {
      panel.append(element("p", "quiet", "Replay shuffles answer positions—solve all 6 on your first try to earn ★★★!"));
    }
    if (i === 1) panel.append(doorCandles());
    const actions = element("div", "actions");
    actions.append(
      primary(replay ? "Replay for ★★★" : count(i) ? "Continue puzzles" : "Start puzzles", () => begin(replay ? "replay" : "story", queue)),
      button("Back to map", "text-btn", home)
    );
    panel.append(actions);
    show("chapter-intro", i, roomSpread(i, panel));
    headingFocus();
  }

  function begin(mode, rawQueue) {
    if (!rawQueue.length) return;
    const queue = prepareQueue(mode, mode === "book"
      ? rawQueue.map(q => pairBySource.has(q.id) ? cloneWithShuffledOptions(pairBySource.get(q.id)) : q)
      : rawQueue);
    session = {
      mode,
      queue,
      index: 0,
      pick: null,
      tried: new Set(),
      hadMistake: false,
      cleanCount: 0,
      typed: "",
      clueRevealed: false,
      petCharges: 2,
      petUsedOnIndex: -1,
      shield: false,
      petMood: "idle",
      petLine: ""
    };
    quiz();
  }

  const bookTitles = ["Two Doors", "At the Top of the Steps", "On the Other Side"];
  const passages = [...new Set(shelves[2].map(q => q.passage))];
  function current() { return session.queue[session.index]; }

  function appendHighlightedText(container, fullText, highlightText, cls) {
    if (!highlightText) {
      container.append(document.createTextNode(fullText));
      return;
    }
    const lowerFull = fullText.toLowerCase();
    const lowerNeedle = highlightText.toLowerCase();
    const pos = lowerFull.indexOf(lowerNeedle);
    if (pos < 0) {
      container.append(document.createTextNode(fullText));
      return;
    }
    if (pos > 0) container.append(document.createTextNode(fullText.slice(0, pos)));
    const mark = element("mark", cls, fullText.slice(pos, pos + highlightText.length));
    container.append(mark);
    const rest = fullText.slice(pos + highlightText.length);
    if (rest) container.append(document.createTextNode(rest));
  }

  function parseLetterWord(promptText) {
    const match = /\b([A-Za-z]+)(_+)([A-Za-z]+)\b/.exec(promptText);
    if (!match) return null;
    return {
      fullMatch: match[0],
      prefix: match[1],
      gapLen: match[2].length,
      suffix: match[3]
    };
  }

  function buildLetterStage(q) {
    const parsed = parseLetterWord(q.prompt);
    if (!parsed) return null;
    const box = element("div", "word-forge");
    const row = element("div", "word-forge-row");
    const tiles = element("div", "word-tiles");
    tiles.setAttribute("aria-label", "Word builder");

    for (const ch of parsed.prefix) tiles.append(element("span", "letter-tile fixed", ch));
    const slots = [];
    for (let n = 0; n < parsed.gapLen; n++) {
      const slot = element("span", "letter-tile slot", "_");
      slots.push(slot);
      tiles.append(slot);
    }
    for (const ch of parsed.suffix) tiles.append(element("span", "letter-tile fixed", ch));
    row.append(tiles);

    if (q.word) {
      const hear = speakButton("Hear word", q.word, 0.84);
      if (hear) row.append(hear);
    }
    const tip = element("p", "forge-tip", "Click a choice, press 1–" + q.options.length + ", or type the missing " + (parsed.gapLen === 1 ? "letter" : "letters") + " on your keyboard!");
    box.append(row, tip);

    box.updateSlots = (chars = "", mode = "empty") => {
      slots.forEach((slot, idx) => {
        const ch = chars[idx] || "_";
        slot.textContent = ch;
        slot.dataset.state = chars[idx] ? mode : "empty";
      });
    };
    return box;
  }

  function renderPromptHeading(q) {
    const h1 = element("h1", "lines prompt-heading");
    const highlightWord = session.clueRevealed ? q.keyword : "";

    if (q.type === "sentence" && q.prompt.includes("___")) {
      const [before, after] = q.prompt.split("___");
      appendHighlightedText(h1, before, highlightWord, "keyword-glow");
      const blank = element("span", "sentence-slot", "___");
      blank.dataset.state = "empty";
      h1.append(blank);
      appendHighlightedText(h1, after, highlightWord, "keyword-glow");
      return h1;
    }

    appendHighlightedText(h1, q.prompt, highlightWord, "keyword-glow");
    return h1;
  }

  // 句子空格先按最长选项定宽：悬停预览或填入答案时句子不再换行，按钮不会在鼠标下跳走
  function lockSlotWidth(q) {
    const slot = main.querySelector(".prompt-heading .sentence-slot");
    if (!slot || q.type !== "sentence") return;
    const shown = slot.textContent;
    slot.style.minWidth = "";
    let widest = 0;
    for (const option of ["___", ...q.options]) {
      slot.textContent = option;
      widest = Math.max(widest, slot.offsetWidth);
    }
    slot.textContent = shown;
    if (widest > 0) slot.style.minWidth = (widest + 1) + "px";
  }

  function refreshClueHighlights() {
    const q = current();
    const panel = main.querySelector(".panel");
    if (!panel) return;
    const oldH1 = panel.querySelector(".prompt-heading");
    if (oldH1) {
      const nextH1 = renderPromptHeading(q);
      if (session.pick === q.answer && q.type === "sentence") {
        const slot = nextH1.querySelector(".sentence-slot");
        if (slot) {
          slot.textContent = q.options[q.answer];
          slot.dataset.state = "filled";
        }
      }
      oldH1.replaceWith(nextH1);
      lockSlotWidth(q);
    }
    if (q.passage) {
      const passageNode = panel.querySelector(".passage");
      if (passageNode) {
        passageNode.textContent = "";
        appendHighlightedText(passageNode, q.passage, (session.clueRevealed || session.pick === q.answer) ? q.evidence : "", "clue-highlight");
      }
      const badge = panel.querySelector(".clue-badge");
      if (badge) badge.hidden = !(session.clueRevealed || session.pick === q.answer);
    }
  }

  function eliminateOneWrong() {
    const q = current();
    const candidates = q.options
      .map((opt, idx) => idx)
      .filter(idx => idx !== q.answer && !session.tried.has(idx));
    if (candidates.length === 0) return null;
    const target = candidates[Math.floor(Math.random() * candidates.length)];
    session.tried.add(target);
    const choiceBtns = main.querySelectorAll(".choice");
    if (choiceBtns[target]) {
      choiceBtns[target].disabled = true;
      choiceBtns[target].dataset.result = "sniffed";
    }
    return q.options[target];
  }

  function useCompanionSkill(pet) {
    if (!session || view !== "quiz" || session.pick !== null || session.petCharges <= 0 || session.petUsedOnIndex === session.index) return;
    const q = current();
    session.petCharges--;
    session.petUsedOnIndex = session.index;
    session.petMood = "skill";
    playCue("pet", pet.id);

    if (pet.id === "dog") {
      const removed = eliminateOneWrong();
      session.petLine = removed ? "Woof! Not “" + removed + "”—sniffed it right out!" : pet.quotes.skill;
    } else if (pet.id === "owl") {
      session.clueRevealed = true;
      refreshClueHighlights();
      session.petLine = "Hoo! " + (q.clue || pet.quotes.skill);
    } else if (pet.id === "rabbit") {
      session.shield = true;
      const removed = eliminateOneWrong();
      session.petLine = removed ? "Boing! Streak shield ready, and “" + removed + "” hopped away!" : pet.quotes.skill;
      main.querySelector(".streak-pill")?.replaceWith(streakMeter());
    } else if (pet.id === "fox") {
      session.clueRevealed = true;
      refreshClueHighlights();
      eliminateOneWrong();
      const glossDetails = main.querySelector(".gloss-details");
      if (glossDetails) glossDetails.open = true;
      session.petLine = "Foxfire! " + (q.clue || pet.quotes.skill);
    }
    updateCompanionSlot();
  }

  function quiz() {
    const q = current();
    const bookMode = session.mode === "book";
    const bar = element("div", "game-bar room-bar");
    const barRight = element("div", "game-bar-right");
    barRight.append(streakMeter(), element("span", "counter", bookMode ? (q.fresh ? "Fresh practice" : "Mistake practice") : session.mode === "replay" ? chapterName(q.chapter) + " · Replay" : chapterName(q.chapter)));
    bar.append(button(bookMode ? "← Mistake book" : "← Story map", "text-btn", bookMode ? notebook : home), barRight);

    const panel = element("section", "panel");
    const origQuestion = byId.get(q.id) || q;
    const index = session.mode === "story" ? shelves[q.chapter].indexOf(origQuestion) : session.index;
    const total = session.mode === "story" ? shelves[q.chapter].length : session.queue.length;
    const track = element("div", "track");
    track.setAttribute("aria-hidden", "true");
    const fill = element("span");
    fill.style.width = (index / total * 100) + "%";
    track.append(fill);

    const topRow = element("div", "quiz-top-row");
    topRow.append(label(chapters[q.chapter].title + " · Question " + (index + 1) + " of " + total));
    if (q.storyTag) topRow.append(element("span", "story-tag", q.storyTag));
    panel.append(topRow, track);

    if (q.chapter === 1) panel.append(doorCandles());

    if (q.passage) {
      const page = passages.indexOf(q.passage);
      const related = shelves[2].filter(item => item.passage === q.passage);
      const relIdx = related.findIndex(item => item.id === q.id);
      const book = element("section", "book-page");
      const bookHead = element("div", "book-page-head");
      bookHead.append(label(q.fresh ? "The princess’s clues · A fresh letter" : "The princess’s clues · Page " + (page + 1) + " of " + passages.length));
      const readAloud = speakButton("Read letter", q.passage, 0.9);
      if (readAloud) bookHead.append(readAloud);
      const passageQuote = element("blockquote", "passage lines");
      appendHighlightedText(passageQuote, q.passage, session.clueRevealed ? q.evidence : "", "clue-highlight");
      const clueBadge = element("span", "clue-badge", "✦ Lumi lit the clue sentence in the letter!");
      clueBadge.hidden = !session.clueRevealed;
      book.append(
        bookHead,
        element("h2", "", q.fresh ? "A New Letter" : (bookTitles[page] || "A library story")),
        passageQuote,
        clueBadge,
        element("p", "page-count", q.fresh ? "Fresh practice · same reading skill, new letter" : "On this page · Question " + (relIdx + 1) + " of " + related.length)
      );
      panel.append(book);
    }

    const promptRow = element("div", "prompt-row");
    promptRow.append(renderPromptHeading(q));
    if (q.type === "sentence") {
      const spokenPrompt = q.prompt.replace("___", " ... ");
      const hearSentence = speakButton("Hear sentence", spokenPrompt, 0.9);
      if (hearSentence) promptRow.append(hearSentence);
    } else if (q.type === "reading") {
      const hearQ = speakButton("Hear question", q.prompt, 0.92);
      if (hearQ) promptRow.append(hearQ);
    }
    panel.append(promptRow);

    let letterStage = null;
    if (q.type === "letters") {
      letterStage = buildLetterStage(q);
      if (letterStage) panel.append(letterStage);
    }

    if (q.gloss) {
      const details = element("details", "gloss-details");
      // 答对前只给不含答案的点拨；完整点拨（含答案词）答对后再换上
      const gloss = element("p", "quiet lines gloss-text", q.hintGloss || q.gloss);
      gloss.lang = "zh";
      details.append(element("summary", "", "Chinese gloss · 中文点拨"), gloss);
      panel.append(details);
    }

    const previewOption = optionText => {
      if (session.pick !== null) return;
      if (letterStage) letterStage.updateSlots(optionText, "preview");
      if (q.type === "sentence") {
        const slot = panel.querySelector(".sentence-slot");
        if (slot) {
          slot.textContent = optionText || "___";
          slot.dataset.state = optionText ? "preview" : "empty";
        }
      }
    };
    const clearPreview = () => {
      if (session.pick !== null) return;
      if (letterStage) {
        letterStage.updateSlots(session.typed, session.typed ? "typed" : "empty");
      }
      if (q.type === "sentence") {
        const slot = panel.querySelector(".sentence-slot");
        if (slot) {
          slot.textContent = "___";
          slot.dataset.state = "empty";
        }
      }
    };

    const choices = element("div", "choices");
    choices.setAttribute("role", "group");
    choices.setAttribute("aria-label", "Answer choices");
    q.options.forEach((option, i) => {
      const choice = button("", "choice", () => answer(i));
      const number = element("span", "key", String(i + 1).padStart(2, "0"));
      choice.append(number, element("span", "", option));
      if (session.tried.has(i)) {
        choice.disabled = true;
        choice.dataset.result = "tried";
      }
      choice.addEventListener("mouseenter", () => previewOption(option));
      choice.addEventListener("mouseleave", clearPreview);
      choice.addEventListener("focus", () => previewOption(option));
      choice.addEventListener("blur", clearPreview);
      choices.append(choice);
    });
    panel.append(choices);

    show("quiz", q.chapter, bar, roomSpread(q.chapter, panel, true));
    lockSlotWidth(q);
    // 字体晚到时宽度会变，等字体就绪再量一次（只在仍是这道题时）
    document.fonts?.ready?.then(() => { if (view === "quiz" && session && current() === q) lockSlotWidth(q); });
    if (q.passage) focusOn(panel.querySelector(".passage"));
    else headingFocus();
  }

  function feedbackArt(right, mark, currentStreak) {
    const stage = element("div", "feedback-art " + (right ? "celebration" : "delivery"));
    if (right && currentStreak >= 3) stage.dataset.blazing = "true";
    stage.setAttribute("aria-hidden", "true");
    if (right) {
      stage.append(art("lumi", "happy-lumi"));
      const points = currentStreak >= 3
        ? [[-68,-10],[-52,-36],[-18,-42],[14,-40],[38,-34],[66,-16],[60,18],[24,28],[-28,26],[-60,20]]
        : [[-63,-9],[-48,-34],[-12,-38],[32,-35],[62,-16],[57,15],[-57,21]];
      for (const [x, y] of points) {
        const spark = element("span", "spark", currentStreak >= 5 ? "★" : "✦");
        spark.style.setProperty("--dx", x + "px");
        spark.style.setProperty("--dy", y + "px");
        stage.append(spark);
      }
    } else {
      stage.append(art("ghost", "courier"), art("notebook", "receiving-book"),
        element("span", "flying-card", mark), element("span", "book-check", "✓"));
    }
    return stage;
  }

  function answer(i) {
    if (view !== "quiz" || session.pick !== null || session.tried.has(i) || !Number.isInteger(i) || i < 0 || i >= current().options.length) return;
    const q = current();
    session.pick = i;
    const right = i === q.answer;
    const solvedBefore = solved.size;
    let shieldSaved = false;
    let newlyMastered = false;

    if (!right) {
      session.hadMistake = true;
      session.tried.add(i);
      remember(keys.mistakes, mistakes, cardId(q));
      if (q.fresh) {
        if (freshMastered.has(cardId(q))) forget(keys.fresh, freshMastered, cardId(q));
      } else if (mastered.has(q.id)) forget(keys.mastered, mastered, q.id);
      if (session.mode !== "book") {
        if (session.shield && streak > 0) {
          session.shield = false;
          shieldSaved = true;
        } else {
          streak = 0;
        }
      }
      if (session.tried.size >= 2 && !q.fresh) {
        session.clueRevealed = true;
      }
      session.petMood = "comfort";
      session.petLine = "";
    } else {
      if (!session.hadMistake) {
        session.cleanCount++;
        if (session.mode !== "book") {
          streak++;
          if (streak > meta.bestStreak) {
            meta.bestStreak = streak;
            saveMeta();
          }
        }
        if (session.mode === "book" && q.fresh && mistakes.has(cardId(q)) && !freshMastered.has(cardId(q))) {
          remember(keys.fresh, freshMastered, cardId(q));
          newlyMastered = true;
        } else if (session.mode === "book" && !q.fresh && mistakes.has(q.id) && !mastered.has(q.id)) {
          remember(keys.mastered, mastered, q.id);
          newlyMastered = true;
        }
      }
      if (session.mode === "story") {
        const wasSolved = solved.has(q.id);
        remember(keys.solved, solved, q.id);
        if (q.chapter === 1) {
          main.querySelector(".door-candles")?.replaceWith(doorCandles());
          const landscape = main.querySelector(".room-landscape");
          if (landscape) {
            landscape.style.setProperty("--lit-progress", (count(1) / Math.max(1, shelves[1].length)).toFixed(2));
          }
          if (!wasSolved) {
            playCue(count(1) === shelves[1].length ? "door-open" : "candle", 1);
          }
        }
      }
      session.petMood = "happy";
      session.petLine = "";
    }

    // Update interactive stages on answer
    const panel = main.querySelector(".panel");
    const letterStage = panel?.querySelector(".word-forge");
    if (letterStage?.updateSlots) {
      letterStage.updateSlots(q.options[i], right ? "filled" : "wrong");
    }
    if (q.type === "sentence") {
      const slot = panel?.querySelector(".sentence-slot");
      if (slot) {
        slot.textContent = q.options[i];
        slot.dataset.state = right ? "filled" : "wrong";
      }
    }
    if (right || session.clueRevealed) {
      refreshClueHighlights();
    }
    if (right && q.hintGloss) {
      const glossText = panel?.querySelector(".gloss-text");
      if (glossText) glossText.textContent = q.gloss;
    }

    main.querySelector(".streak-pill")?.replaceWith(streakMeter());
    updateCompanionSlot();
    updateNav();

    const choices = main.querySelectorAll(".choice");
    choices.forEach(choice => { choice.disabled = true; });
    choices[i].dataset.result = right ? "right" : "wrong";

    const feedback = element("div", right ? "feedback right-feedback" : "feedback wrong-feedback");
    const body = element("div", "feedback-copy");
    const rightHeading = right && streak >= 3 ? "Lumi’s lantern blazes! (" + streak + " in a row!)" : "Lumi brings a spark!";
    const title = element("h2", "", right ? rightHeading : "Boo saved your card.");
    const hints = {
      letters: "Tap “🔊 Hear word” and say the whole word slowly. Listen closely to the middle sound.",
      sentence: "Read the words on both sides of the gap. Which choice makes the whole sentence make sense?",
      reading: "Find the person or thing in the question on this page. Read the sentence before and after it."
    };
    const hintText = !right && (q.fresh || session.tried.size >= 2) && q.clue ? q.clue : hints[q.type];
    const explanation = element("p", "lines", right ? q.explanation : hintText);
    title.id = "feedback-title";
    explanation.id = "feedback-explanation";
    feedback.setAttribute("role", "group");
    feedback.setAttribute("aria-labelledby", title.id);
    feedback.setAttribute("aria-describedby", explanation.id);
    body.append(title, explanation);

    if (shieldSaved) {
      body.append(element("p", "pet-unlock", "🍀 Clover’s Lucky Shield protected your " + streak + "-spark streak!"));
    }
    if (newlyMastered) {
      body.append(element("p", "pet-unlock", q.fresh
        ? "★ Fresh practice mastered! Lumi stamped a golden star after you used the skill on a new question."
        : "★ Mastered! Lumi stamped a golden star on this Mistake Book card!"));
    }
    if (right && session.mode === "story" && companions) {
      for (const pet of companions.unlockedSince(solvedBefore)) {
        body.append(element("p", "pet-unlock", "🐾 " + pet.name + " joined your Companions!"));
      }
    }
    if (!right) body.append(element("p", "quiet", "Wrong choices stay crossed out so you can think clearly and try again."));

    const last = session.index === session.queue.length - 1;
    const actions = element("div", "actions");
    const action = right
      ? primary(last ? "Finish" : "Next question", advance)
      : button("Try again", "secondary", () => {
          session.pick = null;
          session.typed = "";
          session.petMood = "idle";
          feedback.remove();
          if (letterStage?.updateSlots) letterStage.updateSlots("", "empty");
          if (q.type === "sentence") {
            const slot = panel.querySelector(".sentence-slot");
            if (slot) {
              slot.textContent = "___";
              slot.dataset.state = "empty";
            }
          }
          let firstEnabled = null;
          choices.forEach((choice, idx) => {
            if (session.tried.has(idx)) {
              choice.disabled = true;
              choice.dataset.result = "tried";
            } else {
              choice.disabled = false;
              delete choice.dataset.result;
              if (!firstEnabled) firstEnabled = choice;
            }
          });
          updateCompanionSlot();
          firstEnabled?.focus();
        });
    actions.append(action);

    if (right && canSpeak) {
      const fullSpoken = q.type === "letters"
        ? (q.word ? q.word + ". " + (q.speakSentence || "") : q.speakSentence)
        : q.type === "sentence"
        ? q.prompt.replace("___", q.options[q.answer])
        : q.explanation;
      const hearComplete = speakButton(q.type === "reading" ? "Hear explanation" : "Hear complete sentence", fullSpoken, 0.9);
      if (hearComplete) actions.append(hearComplete);
    }

    body.append(actions);
    feedback.append(feedbackArt(right, chapters[q.chapter].mark, streak), body);
    panel.append(feedback);
    focusOn(feedback);
    playCue(right ? "correct" : "wrong", right ? streak : 1, feedback);
  }

  function recordChapterStars(ch) {
    if (ch < 0 || ch > 2 || !finished(ch)) return 0;
    let earned = 1;
    if (session && session.queue.length === shelves[ch].length) {
      earned = session.cleanCount === shelves[ch].length ? 3 : session.cleanCount >= 4 ? 2 : 1;
    } else {
      earned = chapterStars(ch);
    }
    if (earned > meta.stars[ch]) {
      meta.stars[ch] = earned;
      saveMeta();
    }
    return meta.stars[ch];
  }

  function advance() {
    if (session.pick !== current().answer) return;
    session.index++;
    session.pick = null;
    session.tried = new Set();
    session.hadMistake = false;
    session.typed = "";
    session.clueRevealed = false;
    session.petMood = "idle";
    session.petLine = "";
    if (session.index < session.queue.length) return quiz();

    const ch = session.queue[0].chapter;
    if (session.mode === "replay") recordChapterStars(ch);
    if (session.mode !== "story") return reviewEnd();

    const stars = recordChapterStars(ch);
    playCue("fanfare", 1);
    if (nextChapter() === -1) return towerDoorFinale();

    const panel = element("section", "panel story-page");
    const head = element("div", "intro-meta");
    head.append(label(chapterName(ch) + " complete"), starBadge(stars));
    panel.append(
      head,
      element("h1", "", "Lantern " + (ch + 1) + " is lit!"),
      element("p", "story-line", chapters[ch].ending),
      lampCount()
    );
    const next = nextChapter();
    const actions = element("div", "actions");
    if (shelves[next].length) actions.append(primary("Enter " + chapters[next].title, () => startChapter(next)));
    else panel.append(element("p", "quiet", "The next shelf is waiting for its questions."));
    actions.append(button("Back to map", "secondary", home));
    panel.append(actions);
    show("chapter-end", ch, roomSpread(ch, panel));
    headingFocus();
  }

  function towerDoorFinale() {
    session = null;
    const state = { keyUnlocked: false, latchHeld: false, knocks: 0, opened: false };
    const panel = element("section", "panel story-page door-finale");
    panel.append(
      label("Chapter III · Interactive Finale"),
      element("h1", "", "The Star Tower Door"),
      element("p", "story-line", "You have reached the top of the narrow steps! Use the three secrets from the princess’s letters to open the heavy oak door together.")
    );

    const statusMsg = element("p", "finale-status", "Step 1: Lumi shines her lamp into the wooden box. Choose the princess’s tower key!");
    statusMsg.setAttribute("role", "status");

    // Step 1: Choose Key
    const step1 = element("div", "finale-step");
    step1.dataset.active = "true";
    step1.append(element("h2", "finale-step-title", "1. Choose the Silver Key"));
    const keyRow = element("div", "actions");
    const moonBtn = button("🌙 Silver Moon Key", "secondary key-choice", () => {
      if (state.keyUnlocked) return;
      state.keyUnlocked = true;
      moonBtn.dataset.picked = "right";
      moonBtn.disabled = true;
      starBtn.disabled = true;
      step1.dataset.done = "true";
      step2.dataset.active = "true";
      holdBtn.disabled = false;
      playCue("latch", 1);
      statusMsg.textContent = "✓ Click! The Moon Key turns smoothly. Step 2: Lift and hold up the falling latch!";
      holdBtn.focus();
    });
    const starBtn = button("⭐ Silver Star Key", "secondary key-choice", () => {
      if (state.keyUnlocked) return;
      starBtn.dataset.picked = "wrong";
      playCue("wrong", 1);
      statusMsg.textContent = "Wait—Page 2 said: “My tower key has the moon.” Try the Moon Key!";
    });
    keyRow.append(moonBtn, starBtn);
    step1.append(keyRow);

    // Step 2: Lift & Hold Latch
    const step2 = element("div", "finale-step");
    step2.append(element("h2", "finale-step-title", "2. Lift & Hold the Brass Latch"));
    const latchRow = element("div", "actions");
    const holdBtn = button("🔒 Lift and hold the latch", "secondary", () => {
      if (!state.keyUnlocked || state.opened) return;
      state.latchHeld = true;
      holdBtn.textContent = "🔓 Holding latch up steady!";
      holdBtn.dataset.picked = "right";
      holdBtn.disabled = true;
      letGoBtn.hidden = false;
      step2.dataset.done = "true";
      step3.dataset.active = "true";
      knockBtn.disabled = false;
      playCue("latch", 1);
      statusMsg.textContent = "✓ You are holding the latch bar up! Step 3: Knock twice so the princess pushes from inside!";
      knockBtn.focus();
    });
    holdBtn.disabled = true;

    const letGoBtn = button("Let go of latch", "text-btn", () => {
      if (state.opened) return;
      state.latchHeld = false;
      state.knocks = 0;
      holdBtn.textContent = "🔒 Lift and hold the latch";
      delete holdBtn.dataset.picked;
      holdBtn.disabled = false;
      letGoBtn.hidden = true;
      delete step2.dataset.done;
      delete step3.dataset.active;
      knockBtn.disabled = true;
      knockBtn.textContent = "✊ Knock on the door (0 / 2)";
      playCue("tile", 1);
      statusMsg.textContent = "Clack! Just like Page 3 warned, the latch fell back down! Lift and hold it up again.";
      holdBtn.focus();
    });
    letGoBtn.hidden = true;
    latchRow.append(holdBtn, letGoBtn);
    step2.append(latchRow);

    // Step 3: Knock Twice
    const step3 = element("div", "finale-step");
    step3.append(element("h2", "finale-step-title", "3. Give the Secret Signal"));
    const knockRow = element("div", "actions");
    const knockBtn = button("✊ Knock on the door (0 / 2)", "primary", () => {
      if (!state.latchHeld || state.opened) return;
      state.knocks++;
      playCue("knock", 1);
      panel.classList.remove("door-knock-pulse");
      void panel.offsetWidth;
      panel.classList.add("door-knock-pulse");

      if (state.knocks === 1) {
        knockBtn.textContent = "✊ Knock once more! (1 / 2)";
        statusMsg.textContent = "Knock! One echo rings inside the tower... knock one more time!";
      } else if (state.knocks >= 2) {
        state.opened = true;
        meta.doorOpened = true;
        saveMeta();
        knockBtn.disabled = true;
        letGoBtn.hidden = true;
        knockBtn.textContent = "✨ The Tower Door swings open! (2 / 2)";
        step3.dataset.done = "true";
        statusMsg.textContent = "✨ Knock, knock! The princess hears your signal and pushes the door wide open!";
        setTimeout(() => playCue("door-open", 1), 220);
        setTimeout(() => playCue("fanfare", 1), 520);
        const enterBtn = primary("Meet the Princess", storyEnd);
        celebrateRow.replaceChildren(enterBtn);
        enterBtn.focus();
      }
    });
    knockBtn.disabled = true;
    knockRow.append(knockBtn);
    step3.append(knockRow);

    const celebrateRow = element("div", "actions finale-footer");
    celebrateRow.append(button("Skip to ending", "text-btn", () => {
      meta.doorOpened = true;
      saveMeta();
      storyEnd();
    }));

    panel.append(statusMsg, step1, step2, step3, celebrateRow);
    show("finale", 2, roomSpread(2, panel));
    headingFocus();
  }

  function notebook() {
    session = null;
    const saved = savedQuestions();
    const pending = unmasteredQuestions();
    const masteredCount = saved.length - pending.length;
    const panel = element("section", "panel");
    const cover = element("div", "book-art");
    cover.append(art("notebook"));
    panel.append(cover, label("Your collection"), element("h1", "", "Mistake book"));
    if (!saved.length) {
      panel.append(
        element("p", "quiet", mistakes.size
          ? "Your saved questions will appear when their question bank is available."
          : "No cards yet. When a question is tricky, Boo keeps the card here so you can practice together and earn golden stars."),
        primary("Back to map", home)
      );
    } else {
      const summary = pending.length === 0
        ? "All " + saved.length + " saved cards are stamped with Lumi’s ★ golden star! You can still revisit any card below."
        : pending.length + " to master · ★ " + masteredCount + " of " + saved.length + " stamped gold. Solve a card on your first try here to earn Lumi’s star!";
      panel.append(element("p", "quiet", summary));
      const topActions = element("div", "actions");
      if (pending.length > 0) {
        topActions.append(primary("Practice tricky cards (" + pending.length + ")", () => begin("book", pending)));
        topActions.append(button("Practice all (" + saved.length + ")", "secondary", () => begin("book", saved)));
      } else {
        topActions.append(primary("Practice all (" + saved.length + ")", () => begin("book", saved)));
      }
      panel.append(topActions);

      const list = element("ul", "saved-list");
      saved.forEach(q => {
        const paired = hasFresh(q);
        const isMastered = isCardDone(q);
        let pillClass = isMastered ? "mastery-pill gold" : "mastery-pill";
        let pillText = isMastered ? "★ Mastered" : "Needs practice";
        if (paired) {
          if (isMastered) pillText = "★ Fresh practice mastered";
          else if (mastered.has(q.id)) { pillClass = "mastery-pill earlier"; pillText = "Earlier ★ · try fresh practice"; }
          else { pillClass = "mastery-pill fresh"; pillText = "Fresh practice ready"; }
        }
        const li = element("li");
        const row = button("", "saved-row", () => begin("book", [q]));
        row.dataset.mastered = String(isMastered);
        const metaRow = element("div", "saved-row-head");
        metaRow.append(
          element("small", "", chapterName(q.chapter) + " · " + chapters[q.chapter].activity),
          element("span", pillClass, pillText)
        );
        row.append(metaRow, element("span", "", q.prompt));
        li.append(row);
        list.append(li);
      });
      panel.append(list);
    }
    show("book", "map", panel);
    headingFocus();
  }

  function reviewEnd() {
    const book = session.mode === "book";
    const panel = element("section", "panel");
    const total = session.queue.length;
    const ch = session.queue[0]?.chapter ?? 0;
    panel.append(label(book ? "Mistake book" : "Chapter replay"), element("h1", "", "Practice complete"));
    if (!book && finished(ch)) {
      panel.append(starBadge(chapterStars(ch)));
    }
    panel.append(
      element("p", "quiet", "You solved " + total + (total === 1 ? " question" : " questions") + " (" + session.cleanCount + " clean on the first try)."),
      primary(book ? "Back to mistake book" : "Back to map", book ? notebook : home)
    );
    show("review-end", book ? "map" : ch, panel);
    headingFocus();
  }

  function storyEnd() {
    const panel = element("section", "panel story-page");
    panel.append(
      label("The final page"),
      element("h1", "", "The princess is free!"),
      element("p", "story-line", chapters[2].ending + " The little prince turns the silver moon key, holds up the brass latch, and knocks twice. The princess pushes from inside, and together they swing open the Star Tower door. Santa, Lumi, Boo, and the reindeer cheer in the starlight!"),
      lampCount()
    );
    const list = element("ul", "summary-list");
    chapters.forEach((chapter, i) => {
      const li = element("li", "summary-row");
      li.append(
        element("span", "", chapter.title + " · " + count(i) + " / " + shelves[i].length + " solved"),
        starBadge(chapterStars(i), true)
      );
      list.append(li);
    });
    const pendingCount = unmasteredQuestions().length;
    const actions = element("div", "actions");
    actions.append(
      primary("Open mistake book", notebook),
      button("Replay Tower Door lock", "secondary", towerDoorFinale),
      button("Back to map", "secondary", home)
    );
    panel.append(
      list,
      element("p", "quiet", "Mistake book · " + mistakes.size + " saved (" + (mistakes.size - pendingCount) + " ★ mastered) · Best streak · " + meta.bestStreak),
      actions
    );
    show("ending", 2, roomSpread(2, panel));
    headingFocus();
  }

  function openCompanions(keepFocus) {
    if (!companions) return;
    session = null;
    const panel = companions.gallery(openCompanions);
    show("companions", "map", panel);
    if (keepFocus) panel.querySelector(`[data-pet="${keepFocus}"]`)?.focus();
    else headingFocus();
  }

  petNav.addEventListener("click", () => openCompanions());
  libraryNav.addEventListener("click", home);
  bookNav.addEventListener("click", notebook);
  document.querySelector("#brand").addEventListener("click", event => { event.preventDefault(); home(); });

  document.addEventListener("keydown", event => {
    if (welcome.open || view !== "quiz" || !session || session.pick !== null || event.defaultPrevented || event.repeat || event.altKey || event.ctrlKey || event.metaKey) return;
    const q = current();

    // Numeric choice shortcuts 1-9
    if (/^[1-9]$/.test(event.key)) {
      const i = Number(event.key) - 1;
      if (i < q.options.length && !session.tried.has(i)) {
        event.preventDefault();
        answer(i);
      }
      return;
    }

    // Chapter I direct keyboard letter typing into word-forge slots
    if (q.type === "letters") {
      const parsed = parseLetterWord(q.prompt);
      const stage = main.querySelector(".word-forge");
      if (!parsed || !stage?.updateSlots) return;

      if (event.key === "Backspace" && session.typed.length > 0) {
        event.preventDefault();
        session.typed = session.typed.slice(0, -1);
        stage.updateSlots(session.typed, session.typed ? "typed" : "empty");
        playCue("tile", 1);
        return;
      }

      if (/^[a-zA-Z]$/.test(event.key)) {
        event.preventDefault();
        if (session.typed.length >= parsed.gapLen) return;
        session.typed += event.key.toLowerCase();
        stage.updateSlots(session.typed, "typed");
        playCue("tile", 1);

        if (session.typed.length === parsed.gapLen) {
          const matchIdx = q.options.findIndex((opt, idx) => !session.tried.has(idx) && opt.toLowerCase() === session.typed);
          if (matchIdx >= 0) {
            answer(matchIdx);
          } else {
            stage.classList.remove("forge-shake");
            void stage.offsetWidth;
            stage.classList.add("forge-shake");
            const tip = stage.querySelector(".forge-tip");
            if (tip) tip.textContent = "“" + session.typed + "” isn’t one of the listed choices—try another sound!";
            setTimeout(() => {
              if (session?.pick === null) {
                session.typed = "";
                stage.updateSlots("", "empty");
              }
            }, 520);
          }
        }
      }
    }
  });

  // 开头像素动画：第一次打开时先播一遍，看完或跳过后才进入声音选择
  const prologue = document.querySelector("#prologue");
  const prologueCanvas = prologue?.querySelector("canvas");
  // 换成像素动画后用新键名：看过旧视频的人也会再看一次新动画
  const prologueKey = "boo-word.v6.pixel-prologue";
  let afterPrologue = null;
  let stopPrologue = null;
  function closePrologue() {
    if (prologue?.open) prologue.close();
  }
  function playPrologue(then) {
    if (!prologue || !prologueCanvas || !window.BOO_PROLOGUE || typeof prologue.showModal !== "function") { then?.(); return; }
    afterPrologue = then || null;
    stopPrologue?.();
    prologue.showModal();
    document.querySelector("#skip-prologue").focus();
    try {
      stopPrologue = window.BOO_PROLOGUE.play({
        canvas: prologueCanvas,
        caption: prologue.querySelector(".prologue-caption"),
        title: prologue.querySelector(".prologue-title"),
        onDone: closePrologue
      });
    } catch { closePrologue(); }
  }
  if (prologue && prologueCanvas) {
    document.querySelector("#skip-prologue").addEventListener("click", closePrologue);
    prologue.addEventListener("close", () => {
      stopPrologue?.();
      stopPrologue = null;
      try { localStorage.setItem(prologueKey, "seen"); } catch { storageWarning(); }
      const next = afterPrologue;
      afterPrologue = null;
      if (next) next();
      if (view === "home" && !welcome.open) headingFocus();
    });
  }

  showSound();
  home(false);
  let seenPrologue = false;
  try { seenPrologue = localStorage.getItem(prologueKey) === "seen"; } catch { storageWarning(); }
  const calm = window.matchMedia?.("(prefers-reduced-motion: reduce)").matches;
  if (!seenPrologue && !calm) playPrologue(openWithMusic);
  else openWithMusic();
})();
