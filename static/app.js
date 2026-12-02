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
  name: "Alex",
  place: null,
  monster: null,
  fear: 2,
  choices: [],
  current: null,   // last story response from the API (or fallback)
  shownBeats: 0,
  offline: false
};

const $ = (id) => document.getElementById(id);

function show(viewId) {
  for (const id of ["setup-view", "story-view"]) {
    $(id).hidden = id !== viewId;
  }
  window.scrollTo({ top: 0, behavior: "smooth" });
}

/* ---------- option pickers ---------- */

function buildPicker(containerId, items, onPick, selectedId) {
  const container = $(containerId);
  container.innerHTML = "";
  for (const item of items) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "pick" + (item.id === selectedId ? " selected" : "");
    btn.innerHTML = '<span class="emoji">' + item.emoji + "</span><span>" +
      item.label + (item.mood ? "<small>" + item.mood + "</small>" : "") + "</span>";
    btn.addEventListener("click", () => {
      container.querySelectorAll(".pick").forEach((b) => b.classList.remove("selected"));
      btn.classList.add("selected");
      onPick(item.id);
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

function typewriter(text, target) {
  return new Promise((resolve) => {
    const p = document.createElement("p");
    target.appendChild(p);
    let i = 0;
    const step = () => {
      i += 2;
      p.textContent = text.slice(0, i);
      if (i < text.length) {
        setTimeout(step, 14);
      } else {
        resolve();
      }
    };
    step();
  });
}

async function renderBeats(beats, fromIndex) {
  const target = $("story-text");
  for (let i = fromIndex; i < beats.length; i++) {
    await typewriter(beats[i], target);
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
}

function renderEnding(ending) {
  $("ending-box").hidden = true;
  $("choice-box").hidden = true;
  $("ending-title").textContent = ending;
  $("ending-box").hidden = false;
  $("share-btn").disabled = false;
  $("share-status").hidden = true;
}

async function fetchStory() {
  const res = await fetch("/api/story", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      name: state.name,
      place: state.place,
      monster: state.monster,
      fear: state.fear,
      choices: state.choices
    })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || "The house refused to answer.");
  }
  return res.json();
}

function fallbackStory() {
  const pick = FALLBACK_STORIES[
    (state.place ? state.place.length : 0) % FALLBACK_STORIES.length];
  return { title: pick.title, beats: pick.beats, choice: null, ending: pick.ending };
}

async function summonStory() {
  show("story-view");
  $("story-text").innerHTML = "";
  $("choice-box").hidden = true;
  $("ending-box").hidden = true;
  state.shownBeats = 0;
  state.choices = [];
  stopReading();
  scheduleScream();

  try {
    const story = await fetchStory();
    state.current = story;
    state.offline = false;
    $("story-kicker").textContent = "A tale for " + state.name + " — told by candlelight";
    $("story-title").textContent = story.title;
    await renderBeats(story.beats, 0);
    if (story.choice) renderChoice(story.choice);
    if (story.ending) renderEnding(story.ending);
  } catch (err) {
    // The backend is down: tell a bundled story instead of failing.
    state.offline = true;
    const story = fallbackStory();
    state.current = story;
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
    await renderBeats(story.beats, state.shownBeats);
    if (story.choice) renderChoice(story.choice);
    if (story.ending) renderEnding(story.ending);
  } catch (err) {
    const story = fallbackStory();
    state.current = story;
    await renderBeats(story.beats, state.shownBeats);
    renderEnding(story.ending);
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
   and nobody could see them. The scream is a REAL recorded scream —
   the Wilhelm scream, CC0 public domain (static/scream.mp3), amplified
   so it is clearly heard on a phone speaker. Browsers only allow sound
   after a user gesture, so the audio is primed on the FIRST tap
   anywhere on the page (not just on Summon) and the scream fires ONCE
   per story, 3–8 s after the summon, out of nowhere, together with one
   big ghost crossing and a short red flash. If the audio fails to load
   or play, the visual scare still happens and the page never breaks. */

let screamTimer = null;
let screamUsed = false;
let screamUnlocked = false;
let screamUnlockPromise = null;

function spawnGhost(options) {
  const big = options && options.big;
  const layer = $("ghosts");
  if (!layer) return;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const ghost = document.createElement("span");
  ghost.className = "ghost" + (big ? " ghost-scream" : "");
  const small = window.innerWidth < 600;
  // Big and obvious on the phone: 100–160 px (was 56–84 px).
  const min = small ? 100 : 110;
  const max = small ? 160 : 190;
  const size = big ? Math.round(Math.min(max * 1.5, 260)) : Math.round(min + Math.random() * (max - min));
  ghost.style.width = size + "px";
  ghost.style.height = Math.round(size * 1.2) + "px";
  // Wide band (5–50% of the screen) so they cross OVER the panels too.
  ghost.style.top = (big ? 8 + Math.random() * 22 : 5 + Math.random() * 45).toFixed(1) + "%";
  const rtl = Math.random() < 0.35;
  const dur = big ? 5 + Math.random() : 9 + Math.random() * 6;
  ghost.style.animationName = rtl ? "ghost-fly-rtl" : "ghost-fly-ltr";
  ghost.style.animationDuration = dur.toFixed(1) + "s";
  ghost.addEventListener("animationend", () => ghost.remove());
  layer.appendChild(ghost);
}

function scheduleGhosts() {
  // One ambient ghost every 14–22 s, forever, starting soon:
  // the first one shows up 2–4 s after the page loads.
  const next = () => {
    spawnGhost();
    setTimeout(next, 14000 + Math.random() * 8000);
  };
  setTimeout(next, 2000 + Math.random() * 2000);
}

async function doUnlockScreamAudio() {
  // Prime the <audio> inside a user gesture so the delayed scream is
  // allowed to play. We WAIT for play() to resolve before pausing:
  // pausing a still-pending play can leave mobile Chrome refusing the
  // next play — that is why the scream stayed silent on some phones.
  try {
    const audio = $("scream-audio");
    if (!audio) return;
    const p = audio.play();
    if (p && p.then) await p;
    audio.pause();
    audio.currentTime = 0;
    screamUnlocked = true;
  } catch (err) { /* sound is a garnish, not the meal */ }
}

function unlockScreamAudio() {
  // One shared attempt: concurrent calls reuse the same promise
  // instead of racing two play() calls on the same element.
  if (screamUnlocked) return Promise.resolve();
  if (!screamUnlockPromise) screamUnlockPromise = doUnlockScreamAudio();
  return screamUnlockPromise;
}

function tryPlayScream(attempt) {
  const audio = $("scream-audio");
  if (!audio) return;
  audio.currentTime = 0;
  audio.volume = 1.0;
  const p = audio.play();
  if (p && p.catch) {
    // If the browser still refuses (unlock lost), try once more a
    // second later instead of giving up silently.
    p.catch(() => { if (attempt < 1) setTimeout(() => tryPlayScream(attempt + 1), 1000); });
  }
}

function playScream() {
  if (screamUsed) return;
  screamUsed = true;
  // Red flash + one big ghost crossing, even if the audio fails.
  try {
    const flash = document.createElement("div");
    flash.className = "scream-flash";
    document.body.appendChild(flash);
    setTimeout(() => flash.remove(), 750);
  } catch (err) { /* never break the page over a scare */ }
  spawnGhost({ big: true });
  try { tryPlayScream(0); } catch (err) { /* silent fallback: the visual scare already happened */ }
}

function scheduleScream() {
  cancelScream();
  screamUsed = false;
  // The scare lands 3–8 s after the summon, out of nowhere.
  screamTimer = setTimeout(playScream, 3000 + Math.random() * 5000);
}

function cancelScream() {
  if (screamTimer) { clearTimeout(screamTimer); screamTimer = null; }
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
    $("share-status").textContent = "Your tale is on the wall. The next reader thanks you… probably.";
    $("share-status").hidden = false;
    loadGallery();
  } catch (err) {
    $("share-status").textContent = "The gallery door would not open. Your story is safe here — try sharing again in a moment.";
    $("share-status").hidden = false;
    btn.disabled = false;
  }
}

/* ---------- wiring ---------- */

// The very first tap anywhere on the page primes the scream audio:
// mobile browsers only allow sound after a gesture, and waiting for
// the Summon tap alone proved unreliable on some phones.
document.addEventListener("pointerdown", unlockScreamAudio, { once: true });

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
  unlockScreamAudio();
  summonStory();
});

$("read-btn").addEventListener("click", readAloud);
$("stop-btn").addEventListener("click", stopReading);
$("thunder-btn").addEventListener("click", playThunder);
$("share-btn").addEventListener("click", shareStory);
$("refresh-gallery").addEventListener("click", loadGallery);
$("again-btn").addEventListener("click", () => { cancelScream(); stopReading(); show("setup-view"); });
$("back-btn").addEventListener("click", () => { cancelScream(); stopReading(); show("setup-view"); });

/* ---------- embers: rising sparks over the page ---------- */

function spawnEmbers() {
  const layer = $("embers");
  if (!layer) return;
  const count = window.innerWidth < 600 ? 8 : 16;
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
loadOptions();
loadGallery();
