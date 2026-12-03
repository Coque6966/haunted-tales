/* Haunted Tales — front end.
   Flow: pick options -> POST /api/story -> show beats, make a choice,
   repeat once more -> ending -> share to the gallery.
   If the backend is unreachable, three short stories bundled below keep
   the page working instead of showing an error. */

const FALLBACK_STORIES = [
  {
    title: "The Restless Ghost of the Abandoned Mansion",
    beats: [
      "The mansion on Hollow Hill had stood empty for forty years, its windows like blind eyes watching the road. Tonight, you pushed open the rusted gate and stepped inside.",
      "Dust covered everything in grey sheets, and the portraits on the walls seemed to follow every step.",
      "Then came the sound: a floorboard creaked upstairs, slow and deliberate, like a footstep that knew it was being heard.",
      "Out of the dim dark stepped a pale figure that drifted without touching the floor, its face half-finished, like a photograph left out in the rain.",
      "You stood your ground and faced it, heart pounding, and shouted the one thing it did not expect: its own name, spoken backwards. The thing folded into a puff of cold smoke, and dawn broke over the rooftops.",
      "And when you finally looked in the mirror, the reflection was still standing in the old place, waving goodbye."
    ],
    ending: "The Hunter's End"
  },
  {
    title: "The Grinning Clown of the Whispering Forest",
    beats: [
      "The forest outside town was called the Whispering Forest because the trees never stopped talking. You followed the old path in as the sun went down.",
      "The branches knotted together overhead until the sky was only a rumor, and the fog curled around the trunks like something alive.",
      "Then came the sound: a branch snapped somewhere behind the trees, too heavy to be a deer and too slow to be the wind.",
      "Out of the pitch black dark stepped a tall clown in a patched suit, its painted smile too wide for its face, juggling three black balloons that never moved.",
      "You turned and ran, and the whole forest seemed to run with you. You burst out into the cold night air just as the first grey light touched the horizon.",
      "To this day, you sometimes wake up and find the front door unlocked, though you locked it twice."
    ],
    ending: "The Narrow Escape"
  },
  {
    title: "The Hollow Witch of the Empty School",
    beats: [
      "The old school had closed the year the bell tower cracked, and no child had sat in its classrooms since. You slipped through the broken side door just as the streetlights came on.",
      "Chalk dust hung in the air, and every desk still held a notebook, open to the same unfinished page.",
      "Then came the sound: a desk scraped across the floor of the next classroom, and a small voice recited the alphabet backwards.",
      "Out of the swallowing black dark stepped an old woman with bark for skin and eyes like two burnt-out candles, stirring a pot that bubbled though no fire burned beneath it.",
      "Cornered and out of places to hide, you grabbed the nearest thing at hand and swung it with everything you had. The witch staggered, and for one frozen moment the dark thinned enough to see the way out.",
      "The story does not end there. It only waits for the next person curious enough to walk in."
    ],
    ending: "The Last Stand"
  }
];

const state = {
  name: "",   // EMPTY until the visitor types a name: there is no
              // default hero. Only a typed name may be saved/shared.
  place: null,
  monster: null,
  fear: 2,
  choices: [],
  current: null,   // last story response from the API (or fallback)
  shownBeats: 0,
  offline: false,
  shared: false    // this tale already shared to the gallery
};

const $ = (id) => document.getElementById(id);

function show(viewId) {
  for (const id of ["setup-view", "story-view"]) {
    $(id).hidden = id !== viewId;
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- saving: nothing the visitor picks may ever be lost ----------
   WHY THIS EXISTS — the bug Jaraod found on his phone (01:16): "si le
   subes y le bajas se borra todo lo que seleccionas". The mechanism,
   verified by reading the code: there is NO scroll/resize handler in
   this file that resets anything (grep it: the only "scroll" here is
   the smooth scroll-to-top when changing views, and there is no
   "resize", "visualViewport" or "touchmove" listener at all). What
   erases the picks is Android Chrome's PULL-TO-REFRESH: sliding up
   while already at the top of the page makes the browser RELOAD the
   page — and a reload restarts this script from zero: loadOptions()
   rebuilds the pickers with no selection, state resets to its
   defaults, the name field is empty. Everything the visitor picked
   lived only in memory, so it was gone. Two fixes, belt and braces:
   1. overscroll-behavior-y: none in styles.css stops the browser
      from reloading on pull-to-refresh in the first place.
   2. This save: every pick, the name, the current story, the choices
      and the progress are written to localStorage on every change,
      and restored when the page loads — so even if the page IS
      reloaded (refresh, tab killed by the phone to save battery,
      crash), the visitor comes back to exactly what they had.
   localStorage can be unavailable (private mode): every access is
   wrapped in try/catch, so the page still works, just without saving. */

const SAVE_KEY = "haunted-tales-v2";
// v2: the v1 save could hold the old factory-default hero name,
// written before the visitor ever typed anything, so v1 saves are
// deliberately never read again — only a name the visitor actually
// typed is ever persisted under this key.

function saveProgress() {
  // This is also the beforeunload handler: it runs on every
  // navigation/reload, so it must NEVER write a default name.
  // state.name starts empty and is only ever set from the name the
  // visitor typed (see the hero-name input handler); when it is
  // empty, an empty string is saved, which restoreProgress ignores.
  try {
    const data = {
      name: state.name,
      place: state.place,
      monster: state.monster,
      fear: state.fear,
      choices: state.choices,
      current: state.current,
      shownBeats: state.shownBeats,
      shared: state.shared
    };
    localStorage.setItem(SAVE_KEY, JSON.stringify(data));
  } catch (err) { /* private mode: the page works, it just cannot save */ }
}

function loadProgress() {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const data = JSON.parse(raw);
    if (!data || typeof data !== "object") return null;
    return data;
  } catch (err) { return null; }
}

function markSelected(containerId, id) {
  const container = $(containerId);
  if (!container || id === null || id === undefined) return;
  container.querySelectorAll(".pick").forEach((b) => {
    b.classList.toggle("selected", b.dataset && String(b.dataset.pickId) === String(id));
  });
}

function restoreProgress() {
  const saved = loadProgress();
  if (!saved) return;
  if (typeof saved.name === "string" && saved.name.trim()) {
    state.name = saved.name.trim();
    const input = $("hero-name");
    if (input) input.value = state.name;
  }
  if (saved.place) state.place = saved.place;
  if (saved.monster) state.monster = saved.monster;
  if (saved.fear) {
    state.fear = saved.fear;
    updateFearDial(saved.fear);
  }
  markSelected("place-options", saved.place);
  markSelected("monster-options", saved.monster);
  markSelected("fear-options", saved.fear);
  // A story in progress: put the visitor back inside it, with the
  // beats already read shown at once (no re-typing) and the choice
  // or the ending waiting where they left it.
  const story = saved.current;
  if (story && Array.isArray(story.beats) && story.beats.length > 0) {
    state.current = story;
    state.choices = Array.isArray(saved.choices) ? saved.choices : [];
    state.shownBeats = Math.min(saved.shownBeats || 0, story.beats.length);
    state.shared = !!saved.shared;
    $("story-kicker").textContent = "A tale for " + state.name + " — told by candlelight";
    $("story-title").textContent = story.title;
    const target = $("story-text");
    target.innerHTML = "";
    for (let i = 0; i < state.shownBeats; i++) {
      const p = document.createElement("p");
      p.textContent = story.beats[i];
      target.appendChild(p);
    }
    show("story-view");
    if (story.ending) {
      renderEnding(story.ending);
      if (state.shared) {
        $("share-btn").disabled = true;
        $("share-status").textContent = "Your tale is on the wall. The next reader thanks you… probably.";
        $("share-status").hidden = false;
      }
    } else if (story.choice) {
      renderChoice(story.choice);
    }
  }
  updateSummonButton();
}

// Going back to the setup screen starts a fresh tale: keep the form
// picks (name, place, monster, fear) but drop the old story, so a
// later reload lands on the setup screen instead of an old tale.
function clearStoryProgress() {
  state.current = null;
  state.choices = [];
  state.shownBeats = 0;
  state.shared = false;
  saveProgress();
}

/* ---------- option pickers ---------- */

function buildPicker(containerId, items, onPick, selectedId) {
  const container = $(containerId);
  container.innerHTML = "";
  for (const item of items) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.pickId = item.id;
    btn.className = "pick" + (item.id === selectedId ? " selected" : "");
    btn.innerHTML = '<span class="emoji">' + item.emoji + "</span><span>" +
      item.label + (item.mood ? "<small>" + item.mood + "</small>" : "") + "</span>";
    btn.addEventListener("click", () => {
      container.querySelectorAll(".pick").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      onPick(item.id);
      saveProgress();   // every pick is saved the moment it is made
    });
    container.appendChild(btn);
  }
}

async function loadOptions() {
  try {
    const res = await fetch("/api/options");
    if (!res.ok) throw new Error("options failed");
    const data = await res.json();
    fearLevels = data.fear_levels;
    buildPicker("place-options", data.places, (id) => { state.place = id; }, null);
    buildPicker("monster-options", data.monsters, (id) => { state.monster = id; }, null);
    buildPicker("fear-options", data.fear_levels, (id) => { state.fear = id; updateFearDial(id); }, 2);
    updateFearDial(2);
  } catch (err) {
    // Offline mode: the form still works with a fixed set of choices.
    state.offline = true;
    buildPicker("place-options",
      [{ id: "mansion", label: "Abandoned Mansion", emoji: "🏚️" },
       { id: "forest", label: "Whispering Forest", emoji: "🌲" },
       { id: "school", label: "Empty School", emoji: "🏫" }],
      (id) => { state.place = id; }, null);
    buildPicker("monster-options",
      [{ id: "ghost", label: "Restless Ghost", emoji: "👻" },
       { id: "clown", label: "Grinning Clown", emoji: "🤡" },
       { id: "witch", label: "Hollow Witch", emoji: "🧙" }],
      (id) => { state.monster = id; }, null);
    fearLevels = [
      { id: 1, label: "Chills", emoji: "🕯️", mood: "spooky but gentle" },
      { id: 2, label: "Haunted", emoji: "👻", mood: "properly scary" },
      { id: 3, label: "Nightmare", emoji: "💀", mood: "dark and intense" }];
    buildPicker("fear-options", fearLevels,
      (id) => { state.fear = id; updateFearDial(id); }, 2);
    updateFearDial(2);
  }
}

/* ---------- fear dial: the segmented ring gauge ---------- */

let fearLevels = [];

function updateFearDial(id) {
  const ring = $("fear-dial");
  if (!ring) return;
  const found = fearLevels.find((f) => f.id === id) || {};
  const degrees = id === 1 ? 120 : id === 2 ? 240 : 360;
  ring.style.setProperty("--filldeg", degrees + "deg");
  const value = $("fear-dial-value");
  if (value) value.textContent = id;
  const name = $("fear-dial-name");
  if (name) name.textContent = found.label || "";
}

/* ---------- story flow ---------- */

// While a tale is being typed, the ambient ghosts pause on small
// screens so the phone's GPU spends its budget on the text.
let typingActive = false;
let typewriterCancel = null;

function typewriter(text, target) {
  return new Promise((resolve) => {
    const p = document.createElement("p");
    target.appendChild(p);
    // On a small screen, write in 12-char chunks every 24 ms instead
    // of 2 chars every 14 ms: same visible speed, far fewer layouts.
    const small = window.innerWidth < 600;
    const step = small ? 12 : 2;
    const delay = small ? 24 : 14;
    let i = 0;
    let done = false;
    const started = Date.now();
    const finish = (full) => {
      if (done) return;
      done = true;
      if (full) p.textContent = text;
      resolve();
    };
    typewriterCancel = () => finish(true);
    const tick = () => {
      if (done) return;
      // Watchdog: on a throttled phone the timers arrive late and the
      // beat would take forever. If we are far behind schedule, dump
      // the whole beat at once — the tale must ALWAYS appear.
      const elapsed = Date.now() - started;
      if (elapsed > 9000 || elapsed > text.length * 60) {
        finish(true);
        return;
      }
      // Append a text node instead of rewriting textContent: the
      // browser only lays out the new chunk, it does not re-lay out
      // the whole paragraph on every tick (the old code rewrote the
      // entire paragraph ~150 times per beat, each rewrite forcing a
      // full re-layout while the heavy effects fought for the GPU).
      p.appendChild(document.createTextNode(text.slice(i, i + step)));
      i += step;
      if (i < text.length) {
        setTimeout(tick, delay);
      } else {
        finish(false);
      }
    };
    tick();
  });
}

async function renderBeats(beats, fromIndex) {
  const target = $("story-text");
  typingActive = true;
  document.body.classList.add("typing");
  try {
    for (let i = fromIndex; i < beats.length; i++) {
      // Outer watchdog: if the typewriter ever stalls completely
      // (frozen timers on a throttled phone), do not leave a blank
      // page — after 12 s the beat appears in full and the tale
      // carries on. The cancel is captured per beat, so a late
      // watchdog can never dump a later beat early.
      const typed = typewriter(beats[i], target);
      const cancel = typewriterCancel;
      const watchdog = new Promise((resolve) => setTimeout(() => {
        cancel();
        resolve();
      }, 12000));
      await Promise.race([typed, watchdog]);
    }
  } finally {
    typingActive = false;
    document.body.classList.remove("typing");
  }
  state.shownBeats = beats.length;
}

function renderChoice(choice) {
  const box = $("choice-box");
  $("choice-question").textContent = choice.question;
  const buttons = $("choice-buttons");
  buttons.innerHTML = "";
  for (const option of choice.options) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pick";
    btn.textContent = option.label;
    btn.addEventListener("click", () => makeChoice(option.id));
    buttons.appendChild(btn);
  }
  box.hidden = false;
  saveProgress();
}

function renderEnding(ending) {
  $("ending-box").hidden = true;
  $("choice-box").hidden = true;
  $("ending-title").textContent = ending;
  $("ending-box").hidden = false;
  // Only a named hero can share: a tale summoned without a typed
  // name must never reach the gallery (the server also rejects it).
  $("share-btn").disabled = !state.name;
  $("share-status").hidden = true;
  saveProgress();
}

async function fetchStory() {
  // The backend sleeps on the free tier: if it does not answer in
  // 15 s, give up and tell the offline tale instead of leaving the
  // visitor staring at a blank page forever.
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15000);
  try {
    const res = await fetch("/api/story", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: state.name,
        place: state.place,
        monster: state.monster,
        fear: state.fear,
        choices: state.choices
      }),
      signal: controller.signal
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.detail || "The house refused to answer.");
    }
    return res.json();
  } finally {
    clearTimeout(timer);
  }
}

function fallbackStory() {
  const pick = FALLBACK_STORIES[
    (state.place ? state.place.length : 0) % FALLBACK_STORIES.length];
  return { title: pick.title, beats: pick.beats, choice: null, ending: pick.ending };
}

async function summonStory() {
  // Defense in depth: the form already blocks an empty name, but a
  // story must never be summoned for an unnamed hero.
  if (!state.name) {
    const error = $("form-error");
    error.textContent = "Type your name first — the story needs a hero.";
    error.hidden = false;
    updateSummonButton();
    show("setup-view");
    return;
  }
  show("story-view");
  $("story-text").innerHTML = "";
  $("story-loading").hidden = false;
  $("choice-box").hidden = true;
  $("ending-box").hidden = true;
  state.shownBeats = 0;
  state.choices = [];
  state.shared = false;
  stopReading();
  scheduleScreams();

  try {
    const story = await fetchStory();
    $("story-loading").hidden = true;
    state.current = story;
    state.offline = false;
    saveProgress();
    $("story-kicker").textContent = "A tale for " + state.name + " — told by candlelight";
    $("story-title").textContent = story.title;
    await renderBeats(story.beats, 0);
    if (story.choice) renderChoice(story.choice);
    if (story.ending) renderEnding(story.ending);
  } catch (err) {
    // The backend is down: tell a bundled story instead of failing.
    $("story-loading").hidden = true;
    state.offline = true;
    const story = fallbackStory();
    state.current = story;
    saveProgress();
    $("story-kicker").textContent = "A tale for " + state.name +
      " — told from the old book by the fire (offline tale)";
    $("story-title").textContent = story.title;
    await renderBeats(story.beats, 0);
    renderEnding(story.ending);
  }
}

async function makeChoice(choiceId) {
  $("choice-box").hidden = true;
  state.choices.push(choiceId);
  try {
    const story = await fetchStory();
    state.current = story;
    saveProgress();
    await renderBeats(story.beats, state.shownBeats);
    if (story.choice) renderChoice(story.choice);
    if (story.ending) renderEnding(story.ending);
  } catch (err) {
    // The backend hiccuped mid-story: keep the tale the visitor is
    // already reading — never swap it for a canned one mid-way, that
    // threw away their choices and the beats they had already read.
    // Undo the push (the server never saw this choice: sending it
    // twice would overflow the 2-choice limit and break the tale),
    // show the choice again with a retry message, and let them pick.
    state.choices.pop();
    $("choice-question").textContent = "The house went quiet for a moment — the connection dropped. Your story is safe here. Pick again and the house will answer.";
    $("choice-box").hidden = false;
    saveProgress();
  }
}

/* ---------- narration (Web Speech API) ----------
   The voice of the house: low, slow, deep. We score every English
   voice the browser offers and take the deepest male one we can find,
   with a safe fallback chain — never crash if no voice matches. */

function pickScaryVoice(voices) {
  const english = voices.filter((v) => v.lang && v.lang.toLowerCase().startsWith("en"));
  if (english.length === 0) return null;
  const male = /male|daniel|david|fred|guy|ryan|christopher|eric|james|george|aaron|adam|benjamin|brian|nathan|oliver|peter|robert|thomas|alex|juan|jorge/i;
  const deep = /google uk english male|microsoft (guy|ryan|christopher|eric|davis)|daniel|fred/i;
  const female = /female|samantha|victoria|karen|moira|tessa|fiona|veena|zira|aria|jenny|sara|google us english|google uk english female/i;
  let best = null;
  let bestScore = -Infinity;
  for (const voice of english) {
    const name = voice.name || "";
    let score = 0;
    if (deep.test(name)) score += 10;
    if (male.test(name)) score += 6;
    if (female.test(name)) score -= 8;
    if (/en[-_]gb/i.test(voice.lang || "")) score += 3;
    if (voice.default) score += 1;
    if (score > bestScore) { bestScore = score; best = voice; }
  }
  return best || english[0];
}

function storyFullText() {
  if (!state.current) return "";
  return state.current.beats.join(" ");
}

function readAloud() {
  if (!("speechSynthesis" in window)) {
    const note = $("voice-note");
    note.textContent = "Sorry — this browser does not support read-aloud narration. Try Chrome, Edge or Safari.";
    note.hidden = false;
    return;
  }
  stopReading();
  const utterance = new SpeechSynthesisUtterance(storyFullText());
  utterance.rate = 0.85;   // slow, like something speaking from the dark
  utterance.pitch = 0.5;   // as low as the API allows — the scary register
  utterance.volume = 1.0;
  const voice = pickScaryVoice(window.speechSynthesis.getVoices());
  if (voice) utterance.voice = voice;
  utterance.onend = () => {
    $("read-btn").disabled = false;
    $("stop-btn").disabled = true;
  };
  window.speechSynthesis.speak(utterance);
  $("read-btn").disabled = true;
  $("stop-btn").disabled = false;
}

function stopReading() {
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  $("read-btn").disabled = false;
  $("stop-btn").disabled = true;
}

/* ---------- thunder (Web Audio API, no audio files) ---------- */

let audioCtx = null;

function playThunder() {
  try {
    if (!audioCtx) audioCtx = new (window.AudioContext || window.webkitAudioContext)();
    const duration = 2.2;
    const buffer = audioCtx.createBuffer(1, audioCtx.sampleRate * duration, audioCtx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / data.length, 2.2);
    }
    const noise = audioCtx.createBufferSource();
    noise.buffer = buffer;
    const filter = audioCtx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(420, audioCtx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(90, audioCtx.currentTime + duration);
    const gain = audioCtx.createGain();
    gain.gain.setValueAtTime(0.5, audioCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    noise.connect(filter).connect(gain).connect(audioCtx.destination);
    noise.start();
    // Low oscillator: the deep rumble under the noise burst, sweeping
    // from ~55 Hz down to ~30 Hz as the thunder fades.
    const osc = audioCtx.createOscillator();
    osc.type = "sine";
    osc.frequency.setValueAtTime(55, audioCtx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(30, audioCtx.currentTime + duration);
    const oscGain = audioCtx.createGain();
    oscGain.gain.setValueAtTime(0.35, audioCtx.currentTime);
    oscGain.gain.exponentialRampToValueAtTime(0.001, audioCtx.currentTime + duration);
    osc.connect(oscGain).connect(audioCtx.destination);
    osc.start();
    osc.stop(audioCtx.currentTime + duration);
    const flash = document.createElement("div");
    flash.className = "lightning-flash";
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 350);
  } catch (err) {
    // Sound is a garnish, not the meal. Never break the page over it.
  }
}

/* ---------- flying ghosts + the sudden scream ----------
   Ghosts drift across the screen IN FRONT of the panels (z-index 65,
   pointer-events: none on the layer and on every ghost) so they are
   OBVIOUS on the phone — the first version hid them behind the panels
   and nobody could see them. The scream is a REAL recorded wail — a
   wordless woman's cry (static/scream.mp3), the "Scream" sound effect
   #523 from Mixkit (Mixkit free sound-effects license: free for
   commercial and personal use, no attribution required —
   https://mixkit.co/free-sound-effects/scream/), the loudest 2.5 s of
   the wail, amplified so it is clearly heard on a phone speaker. It
   says no words: no free source of a spoken "¡Ay, mis hijos!" existed,
   so the wail is wordless by design. Browsers only
   let sound START inside a user gesture, so the audio is primed MUTED
   and LOOPING on the first tap anywhere on the page (muted play is
   always allowed) and the wail fires 3 TIMES per story — first sudden
   at 3–8 s after the summon, then twice more later — out of nowhere,
   together with a ghost crossing and a short red flash. Each wail is
   just the loop being unmuted for a moment: no play() call outside a
   gesture, so the browser cannot refuse it. If the audio fails to
   load, the visual scare still happens and the page never breaks.
   Plus BURSTS of tiny faint ghosts (28–56 px, peak opacity ~0.45):
   3–6 at a time every 10–16 s, popping up one after another
   ("pum, pum, pum") — many little ones, pretty, never in the way.
   Some of them don't cross: they PEEK in from an edge or a corner,
   peek for a moment, then slide back out. */

let screamTimers = [];
let screamsFired = 0;
const SCREAMS_PER_STORY = 3;

// Never too many ghosts alive at once: 8 on a big screen, 4 on a
// small one — a throttled phone GPU never has to composite a crowd.
function maxGhostsAlive() {
  return window.innerWidth < 600 ? 4 : 8;
}

function spawnGhost(options) {
  const big = options && options.big;
  const tiny = options && options.tiny;
  const peek = options && options.peek;
  const layer = $("ghosts");
  if (!layer) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  if (layer.querySelectorAll(".ghost").length >= maxGhostsAlive()) return;
  const ghost = document.createElement("span");
  ghost.className = "ghost" + (big ? " ghost-scream" : tiny ? " ghost-tiny" : "");
  const small = window.innerWidth < 600;
  // Big and obvious on the phone: 100–160 px (was 56–84 px).
  // Tiny burst ghosts: 28–56 px, faint, quick.
  const min = tiny ? 28 : small ? 100 : 110;
  const max = tiny ? 56 : small ? 160 : 190;
  const size = big ? Math.round(Math.min(max * 1.5, 260)) : Math.round(min + Math.random() * (max - min));
  ghost.style.width = size + "px";
  ghost.style.height = Math.round(size * 1.2) + "px";
  const rtl = Math.random() < 0.35;
  let dur;
  if (peek) {
    // Peekers slide in from a random edge or corner, peek a moment,
    // then slide back out — they never cross the middle of the screen.
    const edge = ["left", "right", "top", "bottom"][Math.floor(Math.random() * 4)];
    if (edge === "left" || edge === "right") {
      ghost.style.top = (15 + Math.random() * 60).toFixed(1) + "%";
      ghost.style[edge] = "0px";
    } else {
      ghost.style.left = (10 + Math.random() * 70).toFixed(1) + "%";
      ghost.style[edge] = "0px";
    }
    ghost.style.animationName = "ghost-peek-" + edge;
    dur = 4 + Math.random() * 2;
  } else {
    // Wide band (5–50% of the screen) so they cross OVER the panels too.
    ghost.style.top = (big ? 8 + Math.random() * 22 : 5 + Math.random() * 45).toFixed(1) + "%";
    dur = big ? 5 + Math.random() : tiny ? 6 + Math.random() * 4 : 9 + Math.random() * 6;
    const base = tiny ? "ghost-fly-tiny-" : "ghost-fly-";
    ghost.style.animationName = rtl ? base + "rtl" : base + "ltr";
  }
  ghost.style.animationDuration = dur.toFixed(1) + "s";
  ghost.addEventListener("animationend", () => ghost.remove());
  layer.appendChild(ghost);
}

function scheduleGhosts() {
  // One ambient ghost every 14–22 s, forever, starting soon:
  // the first one shows up 2–4 s after the page loads.
  // On a small screen the ambient ghosts wait while a tale is being
  // typed, so the text gets the GPU all to itself.
  const next = () => {
    if (!typingActive || window.innerWidth >= 600) spawnGhost();
    setTimeout(next, 14000 + Math.random() * 8000);
  };
  setTimeout(next, 2000 + Math.random() * 2000);
}

// Bursts: every 10–16 s several TINY faint ghosts pop up at once,
// one after another ("pum, pum, pum"), cross the screen and fade out.
// Jaraod loved the single ghost and asked for MANY little ones.
function spawnBurst() {
  // 3–6 per burst on a big screen, exactly 3 on a small one.
  const count = window.innerWidth < 600 ? 3 : 3 + Math.floor(Math.random() * 4);
  for (let i = 0; i < count; i++) {
    // About a third of each burst peeks in from an edge or a corner
    // instead of flying across — they pop up, peek, and slip away.
    const peek = Math.random() < 0.35;
    setTimeout(() => spawnGhost({ tiny: true, peek }), i * (250 + Math.random() * 200));
  }
}

function scheduleBursts() {
  // Bursts wait while a tale is being typed on a small screen, same
  // as the ambient ghosts. (The scream bursts are NOT gated: they
  // are fired directly by fireScream, not by this timer.)
  const next = () => {
    if (!typingActive || window.innerWidth >= 600) spawnBurst();
    setTimeout(next, 10000 + Math.random() * 6000);
  };
  setTimeout(next, 5000 + Math.random() * 3000);
}

/* ---------- WHY THE SCREAM NEVER PLAYED (diagnosis, live test 00:35) ----------
   The wiring looked right: scheduleScream() ran after Summon, nothing
   cancelled the timer, the <audio> id matched — yet no sound for 20 s,
   while the unlock's play() DID leak a brief "Oh!" at the tap. The
   cause: the scream was a play() call fired from a setTimeout 3–8 s
   AFTER the tap. Browsers only let sound START inside (or thanks to)
   a user gesture, so the delayed play() was refused outside the
   gesture — on the cloud browser AND on the real phone — and the
   rejection was swallowed by the silent catch. The unlock's play()
   sounded because it ran INSIDE the tap.
   FIX: never call play() outside a gesture again. On the first tap
   (and on every Summon tap) we start the audio MUTED and LOOPING —
   muted play is always allowed — and keep it looping silently. When a
   wail is due we only SEEK to the start and UNMUTE: no play() call, no
   autoplay gate, the wail just comes out. A play() attempt stays as a
   fallback in case the loop ever died. The wail sounds 3 times per
   story and it all stops the moment the visitor goes back. */

function primeScreamAudio() {
  // Start the wail MUTED and LOOPING inside a user gesture. Safe to
  // call on every tap: it does nothing while the loop already plays,
  // so it can never mute a wail mid-cry.
  try {
    const audio = $("scream-audio");
    if (!audio) return;
    if (audio.paused) {
      audio.loop = true;
      audio.muted = true;
      audio.volume = 1.0;
      const p = audio.play();
      if (p && p.catch) p.catch(() => { /* a later tap re-primes */ });
    }
  } catch (err) { /* sound is a garnish, not the meal */ }
}

function fireScream(big) {
  if (screamsFired >= SCREAMS_PER_STORY) return;
  screamsFired++;
  // Red flash + a ghost crossing, even if the audio fails.
  try {
    const flash = document.createElement("div");
    flash.className = "scream-flash";
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 750);
  } catch (err) { /* never break the page over a scare */ }
  if (big) spawnGhost({ big: true });
  else spawnBurst();
  try {
    const audio = $("scream-audio");
    if (!audio) return;
    // The loop is already playing (muted) since the first tap: seek to
    // the start and unmute — the wail comes out with no play() call.
    audio.currentTime = 0;
    audio.muted = false;
    audio.volume = 1.0;
    // Fallback in case the loop died: one play() attempt, silent if refused.
    if (audio.paused) {
      const p = audio.play();
      if (p && p.catch) p.catch(() => {});
    }
    // Mute again when the wail is over so it never loops out loud.
    const ms = ((audio.duration && isFinite(audio.duration) ? audio.duration : 2) * 1000) + 300;
    setTimeout(() => { try { audio.muted = true; } catch (err) {} }, ms);
  } catch (err) { /* silent fallback: the visual scare already happened */ }
}

function scheduleScreams() {
  cancelScreams();
  screamsFired = 0;
  // The wail comes 3 times per story, out of nowhere: first sudden at
  // 3–8 s, then again later — sudden, not annoying.
  screamTimers.push(setTimeout(() => fireScream(true), 3000 + Math.random() * 5000));
  screamTimers.push(setTimeout(() => fireScream(false), 14000 + Math.random() * 6000));
  screamTimers.push(setTimeout(() => fireScream(false), 28000 + Math.random() * 8000));
}

function cancelScreams() {
  for (const t of screamTimers) clearTimeout(t);
  screamTimers = [];
  try {
    const audio = $("scream-audio");
    if (audio) audio.muted = true;
  } catch (err) { /* never break the page over a scare */ }
}

/* ---------- gallery ---------- */

async function loadGallery() {
  const list = $("gallery-list");
  try {
    const res = await fetch("/api/gallery");
    if (!res.ok) throw new Error("gallery failed");
    const data = await res.json();
    if (data.stories.length === 0) {
      list.innerHTML = "<p class=\"intro\">No tales yet. Yours could be the first one on the wall.</p>";
      return;
    }
    list.innerHTML = "";
    for (const story of data.stories) {
      const card = document.createElement("article");
      card.className = "gallery-card";
      const title = document.createElement("h3");
      title.textContent = story.title;
      const meta = document.createElement("p");
      meta.className = "meta";
      meta.textContent = "Starring " + story.hero + " · " + story.ending +
        " · fear level " + story.fear;
      const excerpt = document.createElement("p");
      excerpt.textContent = story.excerpt;
      card.append(title, meta, excerpt);
      list.appendChild(card);
    }
  } catch (err) {
    list.innerHTML = "<p class=\"intro\">The gallery is asleep right now — the stories on the wall could not be woken. Try again in a moment.</p>";
  }
}

async function shareStory() {
  const story = state.current;
  if (!story || !story.ending) return;
  // Client gate (the server also rejects an empty hero with a 422):
  // only the name the visitor actually typed may be shared.
  if (!state.name) {
    $("share-status").textContent = "Type your name first — only a named hero can join the gallery.";
    $("share-status").hidden = false;
    return;
  }
  const btn = $("share-btn");
  btn.disabled = true;
  try {
    const res = await fetch("/api/gallery/share", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: story.title,
        place: state.place || "mansion",
        monster: state.monster || "ghost",
        fear: state.fear,
        ending: story.ending,
        excerpt: story.beats[0].slice(0, 200),
        hero: state.name
      })
    });
    if (!res.ok) throw new Error("share failed");
    state.shared = true;
    saveProgress();
    $("share-status").textContent = "Your tale is on the wall. The next reader thanks you… probably.";
    $("share-status").hidden = false;
    loadGallery();
  } catch (err) {
    $("share-status").textContent = "The gallery door would not open. Your story is safe here — try sharing again in a moment.";
    $("share-status").hidden = false;
    btn.disabled = !state.name;
  }
}

/* ---------- wiring ---------- */

// Every tap re-primes the scream audio (muted loop): priming is
// idempotent and safe, so a dead loop restarts on the next tap.
document.addEventListener("pointerdown", primeScreamAudio);

// Reverted 3 Dec on Jaraod's order ("regresa, como estaba"):
// the Summon button is ALWAYS tappable, like the earlier version
// that worked. Tapping it without a name shows the error under the
// form (the submit handler below), instead of the button sitting
// greyed-out and dead so a tap does nothing.
function updateSummonButton() {
  const btn = $("summon-btn");
  if (btn) btn.disabled = false;
  const hint = $("name-hint");
  if (hint) hint.hidden = true;
}

// The name is saved as it is typed, so a reload never eats it —
// and only what was typed: an empty field saves an empty name,
// never a made-up default hero.
$("hero-name").addEventListener("input", () => {
  state.name = $("hero-name").value.trim();
  updateSummonButton();
  saveProgress();
});

$("story-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const error = $("form-error");
  const name = $("hero-name").value.trim();
  if (!name) {
    error.textContent = "The story needs a hero. Give it a name first.";
    error.hidden = false;
    return;
  }
  if (!state.place || !state.monster) {
    error.textContent = "Pick a place and a monster — the house will not guess for you.";
    error.hidden = false;
    return;
  }
  error.hidden = true;
  state.name = name;
  primeScreamAudio();
  summonStory();
});

$("read-btn").addEventListener("click", readAloud);
$("stop-btn").addEventListener("click", stopReading);
$("thunder-btn").addEventListener("click", playThunder);
$("share-btn").addEventListener("click", shareStory);
$("refresh-gallery").addEventListener("click", loadGallery);
$("again-btn").addEventListener("click", () => { cancelScreams(); stopReading(); clearStoryProgress(); show("setup-view"); });
$("back-btn").addEventListener("click", () => { cancelScreams(); stopReading(); clearStoryProgress(); show("setup-view"); });

// The button is always enabled (reverted 3 Dec): tapping it without
// a name shows the form error, like the earlier version that worked.
updateSummonButton();

// Last-chance save: if the phone kills the tab or the page reloads,
// the picks and the tale are already stored. saveProgress only ever
// writes the name the visitor typed — an empty name stays empty,
// so navigating away can never resurrect a default hero.
window.addEventListener("beforeunload", saveProgress);

/* ---------- embers: rising sparks over the page ---------- */

function spawnEmbers() {
  const layer = $("embers");
  if (!layer) return;
  const count = window.innerWidth < 600 ? 5 : 16;
  for (let i = 0; i < count; i++) {
    const ember = document.createElement("span");
    ember.className = "ember";
    const size = 2 + Math.random() * 4;
    ember.style.width = size + "px";
    ember.style.height = size + "px";
    ember.style.left = (Math.random() * 100).toFixed(2) + "%";
    ember.style.animationDuration = (9 + Math.random() * 9).toFixed(1) + "s";
    ember.style.animationDelay = (-Math.random() * 18).toFixed(1) + "s";
    layer.appendChild(ember);
  }
}

if ("speechSynthesis" in window) {
  // Warm the voice list; some browsers only fill it after this event.
  window.speechSynthesis.getVoices();
  window.speechSynthesis.addEventListener("voiceschanged", () => {
    window.speechSynthesis.getVoices();
  });
}

spawnEmbers();
scheduleGhosts();
scheduleBursts();
loadOptions().then(restoreProgress);
loadGallery();
