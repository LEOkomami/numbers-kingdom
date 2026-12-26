(function () {
'use strict';
if (document.documentElement.classList.contains('phone')) return;
const STORAGE_KEY = 'numbers_kingdom_v1';
const NUMBERS = Array.from({length: 11}, (_, i) => i);
const els = Object.fromEntries(Array.from(document.querySelectorAll("[id]"), el => [el.id, el]));

// Share the Kingdom GA4 stream. Keep local play and offline sessions independent
// of the tag. Only send game metadata, never profile names, IDs or answers.
function setupAnalytics() {
  if (location.origin !== 'https://leokomami.github.io' || !navigator.onLine) {
    return () => {};
  }
  const measurementId = 'G-R72F3FHJ8B';
  window.dataLayer = window.dataLayer || [];
  function gtag() { window.dataLayer.push(arguments); }
  window.gtag = gtag;
  gtag('js', new Date());
  gtag('config', measurementId, {
    allow_google_signals: false,
    allow_ad_personalization_signals: false,
    page_location: location.origin + location.pathname
  });

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://www.googletagmanager.com/gtag/js?id=' + measurementId;
  let available = true;
  script.onerror = () => { available = false; };
  document.head.append(script);
  return (name, params = {}) => {
    if (available && navigator.onLine) gtag('event', name, params);
  };
}

const track = setupAnalytics();

const animalPool = [
  { emoji: "🦊", id: "fox" },
  { emoji: "🐺", id: "wolf" },
  { emoji: "🦁", id: "lion" },
  { emoji: "🐯", id: "tiger" },
  { emoji: "🐻", id: "bear" },
  { emoji: "🦉", id: "owl" },
  { emoji: "🐲", id: "dragon" },
  { emoji: "🦄", id: "unicorn" },
  { emoji: "🐬", id: "dolphin" },
  { emoji: "🐴", id: "horse" },
  { emoji: "🦒", id: "giraffe" },
  { emoji: "🐼", id: "panda" },
  { emoji: "🦓", id: "zebra" },
  { emoji: "🦝", id: "raccoon" },
  { emoji: "🦔", id: "hedgehog" },
  { emoji: "🐰", id: "rabbit" },
  { emoji: "🦦", id: "otter" },
  { emoji: "🐸", id: "frog" },
  { emoji: "🦜", id: "parrot" },
  { emoji: "🦋", id: "butterfly" },
  { emoji: "🐨", id: "koala" },
  { emoji: "🦅", id: "eagle" },
  { emoji: "🦢", id: "swan" },
  { emoji: "🦚", id: "peacock" },
  { emoji: "🦩", id: "flamingo" },
  { emoji: "🐢", id: "turtle" },
  { emoji: "🐙", id: "octopus" },
  { emoji: "🦀", id: "crab" },
  { emoji: "🐋", id: "whale" },
  { emoji: "🦈", id: "shark" },
  { emoji: "🐆", id: "leopard" },
  { emoji: "🦌", id: "deer" },
  { emoji: "🐘", id: "elephant" },
  { emoji: "🦏", id: "rhino" },
  { emoji: "🦛", id: "hippo" },
  { emoji: "🐪", id: "camel" },
  { emoji: "🦘", id: "kangaroo" },
  { emoji: "🦥", id: "sloth" },
  { emoji: "🐧", id: "penguin" },
  { emoji: "🦭", id: "seal" },
  { emoji: "🦫", id: "beaver" },
  { emoji: "🐿️", id: "squirrel" },
  { emoji: "🦇", id: "bat" },
  { emoji: "🐝", id: "bee" },
];

const state = {
  activeProfileId: null,
  profiles: {},
  soundEnabled: true,
  lang: "he",

};

// ---------- Utils ----------

function now() { return Date.now(); }
function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
function shuffle(arr) {
  const a = arr.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function escapeHtml(s) {
  return String(s).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
}

function t(key, params = {}) {
  const lang = state.lang || "he";
  let str = (translations[lang] && translations[lang][key]) || key;
  for (const k in params) {
    str = str.replaceAll(`{${k}}`, params[k]);
  }
  return str;
}

// ---------- Profiles & persistence ----------

function defaultProfile(name, avatar) {
  return {
    id: "p_" + Math.random().toString(16).slice(2) + "_" + now(),
    name: (name || "אורח/ת").trim().slice(0, 20),
    avatar: avatar || "🦊",
    createdAt: now(),
    stats: { points: 0 },
    numbers: {},   // { "3": { l1: true, l2: false, l3: false } }
    animals: [],   // { emoji, id, key: "3:l1" }
    crowns: 0
  };
}

function getActiveProfile() {
  if (!state.activeProfileId) return null;
  return state.profiles[state.activeProfileId] || null;
}

function save() {
  const toSave = {
    activeProfileId: state.activeProfileId,
    profiles: state.profiles,
    soundEnabled: state.soundEnabled,
    lang: state.lang
  };
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(toSave)); } catch { /* Session only */ }
}

function load() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return;
    const saved = JSON.parse(raw);
    if (saved && typeof saved === "object") {
      state.activeProfileId = saved.activeProfileId || null;
      state.profiles = saved.profiles && typeof saved.profiles === "object" ? saved.profiles : {};
      if (typeof saved.soundEnabled === "boolean") {
        state.soundEnabled = saved.soundEnabled;
      }
      if (Object.hasOwn(translations,saved.lang)) state.lang = saved.lang;
    }
  } catch (e) { }
}

function ensureAtLeastOneProfile() {
  if (Object.keys(state.profiles).length > 0) return;
  const p = defaultProfile(t('playerOne'), "🦊");
  p.defaultPlayer = true;
  state.profiles[p.id] = p;
  state.activeProfileId = p.id;
  save();
}

// ---------- Progress helpers ----------

function numberState(p, number) {
  return (p && p.numbers && p.numbers[number]) || {};
}

function levelDone(p, number, n) {
  return !!numberState(p, number)["l" + n];
}

function numberCompleted(p, number) {
  const ls = numberState(p, number);
  return !!(ls.l1 || ls.l2 || ls.l3);
}

function numbersCompletedCount(p) {
  if (!p) return 0;
  return NUMBERS.filter(L => numberCompleted(p, L)).length;
}

function getNextAnimalFor(key) {
  const p = getActiveProfile();
  if (!p) return { ...animalPool[0], key };
  const owned = new Set(p.animals.map(a => a.emoji));
  let next = pick(animalPool.filter(a => !owned.has(a.emoji)));
  if (!next) next = pick(animalPool);
  return { ...next, key };
}

function getAnimalName(animal) {
  if (!animal) return "";
  if (animal.id) return t("animal_" + animal.id);
  return animal.name || "";
}

// ---------- Language ----------

function setLanguage(lang) {
  if (!translations[lang]) return;
  if (lang !== state.lang) numberAudio.pause();
  state.lang = lang;
  for (const p of Object.values(state.profiles)) {
    if (p.defaultPlayer) p.name = t('playerOne');
  }
  save();

  document.documentElement.lang = lang;
  document.documentElement.dir = translations[lang].dir;
  document.title = translations[lang].title;

  document.querySelectorAll("[data-t]").forEach(el => {
    const key = el.getAttribute("data-t");
    if (translations[lang][key]) el.innerHTML = translations[lang][key];
  });

  document.querySelectorAll("[data-t-placeholder]").forEach(el => {
    const key = el.getAttribute("data-t-placeholder");
    if (translations[lang][key]) el.placeholder = translations[lang][key];
  });

  if (els.langSelect) els.langSelect.value = lang;
  if (els.welcomeLangSelect) els.welcomeLangSelect.value = lang;

  els.toggleSoundBtn.title = t("sound");
  els.helpBtn.title = els.qHelpBtn.title = t("helpTitle");
  buildGrid();
  updateUI();
}

// ---------- Sound ----------
const tap = new Audio('tap.wav');
tap.volume = 0.55;
const numberAudio = new Audio();

function pop() {
  if (!state.soundEnabled) return;
  tap.currentTime = 0;
  tap.play().catch(() => {});
}

// Reuse one player so a fast second tap always replaces the previous word.
function speakNumber(number) {
  if (!state.soundEnabled || state.lang !== 'he') return;
  numberAudio.pause();
  numberAudio.src = 'sounds/he-' + number + '.mp3';
  numberAudio.play().catch(() => {});
}

// Only make visible digits replayable. A question mark never speaks the answer.
function showNumbers(container, text) {
  if (!state.soundEnabled || state.lang !== 'he') {
    container.textContent = text;
    return;
  }
  container.replaceChildren();
  for (const part of String(text).split(/(\d+)/)) {
    if (!/^\d+$/.test(part)) {
      container.append(part);
      continue;
    }
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'readNumber';
    button.textContent = part;
    button.setAttribute('aria-label', 'השמעת המספר ' + word(Number(part)));
    button.onclick = () => speakNumber(Number(part));
    container.append(button);
  }
}

// ---------- Screens ----------
let activePanel = null;
function showPanel(panel) {
  if (activePanel) {
    activePanel.querySelectorAll('.confetti').forEach(bit => bit.remove());
    if (activePanel.contains(document.activeElement)) document.activeElement.blur();
    activePanel.style.display = 'none';
    activePanel.setAttribute('aria-hidden', 'true');
  }
  activePanel = panel;
  for (const el of document.querySelectorAll('body > header, body > main, body > footer')) {
    el.inert = !!panel;
  }
  if (!panel) return;
  panel.style.display = 'flex';
  panel.setAttribute('aria-hidden', 'false');
  const dialog = panel.querySelector('.modal') || panel;
  dialog.tabIndex = -1;
  dialog.focus({preventScroll: true});
  dialog.scrollTop = 0;
}

function closePanel() { showPanel(null); }

function showWelcome() {
  try {
    if (localStorage.getItem(STORAGE_KEY + '_skipWelcome') === 'true') {
      openProfilesModal();
      return;
    }
  } catch { /* Storage is optional. */ }
  showPanel(els.welcomeModal);
}

function closeWelcome() {
  track('tutorial_begin');
  if (els.skipWelcome.checked) {
    try { localStorage.setItem(STORAGE_KEY + '_skipWelcome', 'true'); } catch {}
  }
  openProfilesModal();
}

// ---------- Number board ----------
const icons = ['🍎','🍓','🐠','🌻','🍋','🐥','🥕','🐢','🍊','🦋','🍉'];
const signs = ['', '🔢', '➕', '➖'];
function word(n) { return translations[state.lang].words[n]; }

function dots(n) {
  const frame = document.createElement('span');
  frame.className = 'tenFrame';
  frame.setAttribute('aria-hidden','true');
  for (let i = 0; i < 10; i++) {
    const dot = document.createElement('i');
    if (i < n) dot.className = 'full';
    frame.append(dot);
  }
  return frame;
}

function buildGrid() {
  const p = getActiveProfile();
  els.grid.replaceChildren();
  for (const number of NUMBERS) {
    const stars = [1,2,3].filter(level => levelDone(p,number,level)).length;
    const tile = document.createElement('button');
    tile.className = 'cell work' + (stars ? ' done' : '');
    tile.dataset.number = number;
    tile.innerHTML = `<span class="digit">${number}</span><span dir="auto" class="word">${word(number)}</span>
      <span class="stars">${'★'.repeat(stars)}${'☆'.repeat(3-stars)}</span>`;
    tile.insertBefore(dots(number), tile.lastElementChild);
    tile.onclick = () => {
      track('select_content', {content_type: 'number', item_id: String(number)});
      speakNumber(number);
      openNumberModal(number);
    };
    els.grid.append(tile);
  }
  const mix = document.createElement('button');
  mix.className = 'cell work mix';
  mix.innerHTML = `<span class="digit">🎲</span><span dir="auto">${t('mixed')}</span><span>+ &nbsp; −</span>`;
  mix.onclick = () => startLevel(null, 0);
  els.grid.append(mix);
}

function openNumberModal(number) {
  els.numberModalPill.textContent = word(number);
  showNumbers(els.numberModalChar, number);
  els.numberPreview.replaceChildren(dots(number));
  els.levelsList.replaceChildren();
  const p = getActiveProfile();
  for (let n = 1; n <= 3; n++) {
    const done = levelDone(p, number, n);
    const locked = n > 1 && !levelDone(p, number, n - 1);
    const row = document.createElement('button');
    row.className = 'levelRow' + (locked ? ' locked' : done ? ' done' : '');
    row.disabled = locked;
    row.innerHTML = `<span class="symbol">${signs[n]}</span>
      <span class="levelText"><span class="lvName">${t(`level${n}Title`)}</span>
      <span class="lvPts">${done ? '✓ '+ t('doneLabel') : t('levelPts', {n:n*10})}</span></span>
      <span class="btn ${locked || done ? '' : 'primary'}">${locked ? '🔒' : done ? '↻ '+ t('replayLabel') : '▶ '+ t('playLabel')}</span>`;
    row.onclick = () => startLevel(number, n);
    els.levelsList.append(row);
  }
  showPanel(els.numberModal);
}

// ---------- Play ----------
let session = null;
let lastOperation = null;
function startLevel(number, level) {
  const questions = level ? Questions.lesson(number,level) : Questions.practice();
  const levelName = level ? number + '_l' + level : 'mixed_practice';
  session = {number, level, levelName, questions, index:0, icons: shuffle(icons)};
  const operation = level === 2 ? 'add' : level === 3 ? 'subtract' : null;
  if (operation && lastOperation && operation !== lastOperation) {
    track('change_operation', {operation});
  }
  lastOperation = operation;
  track('level_start', {level_name: levelName});
  els.levelTitle.textContent = level ? `${signs[level]} ${t('level'+level+'Title')}` : '🎲 '+ t('mixed');
  els.qHelpContent.style.display = 'none';
  showPanel(els.levelModal);
  renderQuestion();
}

function leaveLevel() {
  const {number, timer} = session;
  clearTimeout(timer);
  session = null;
  if (number === null) closePanel();
  else openNumberModal(number);
}

function renderQuestion() {
  const run = session;
  const {kind, a, b, answer} = run.questions[run.index];
  const math = kind === 'add' || kind === 'take';
  const expr = math ? `${a} ${kind === 'add' ? '+' : '−'} ${b} = ` : '';
  const picture = run.icons[run.index];
  const board = els.levelContainer;
  let solved = false;
  let counted = 0;
  els.qHelpText.textContent = t('help_level' + (math ? kind === 'add' ? 2 : 3 : 1));
  showNumbers(els.levelNumberChar, math ? expr + '?' : kind === 'count' ? '?' : answer);
  els.levelInstruction.textContent = t(kind);
  els.levelProgressPill.textContent = `${run.index + 1} / ${run.questions.length}`;
  board.innerHTML = `<div class="scene"></div><div class="answers"></div><div class="hint" dir="auto" role="status"></div>`;
  const [scene, answers, hint] = board.children;

  function correct() {
    solved = true;
    showNumbers(els.levelNumberChar, expr + answer);
    hint.textContent = `✓ ${word(answer)}`;
    board.classList.add('solved');
    for (const button of board.querySelectorAll('button')) button.disabled = true;
    run.timer = setTimeout(() => {
      if (session !== run) return;
      board.classList.remove('solved');
      run.index++;
      if (run.index === run.questions.length) finishLevel();
      else renderQuestion();
    }, 950);
  }

  function group(total, removed = 0) {
    const tray = document.createElement('div');
    tray.className = 'tray';
    tray.style.setProperty('--cols', Math.min(5, total || 1));
    if (total === 0) {
      tray.classList.add('empty');
      tray.setAttribute('aria-label', word(0));
    }
    for (let i = 0; i < total; i++) {
      const gone = i >= total - removed;
      const item = document.createElement(gone ? 'span' : 'button');
      item.className = 'picture' + (gone ? ' gone' : '');
      item.textContent = picture;
      if (gone) item.setAttribute('aria-hidden', 'true');
      else item.onclick = () => {
        if (solved || item.disabled) return;
        item.disabled = true;
        item.classList.add('counted');
        item.dataset.count = ++counted;
        if (state.lang === 'he') speakNumber(counted);
        else pop();
        if (kind === 'touch') {
          answers.textContent = `${counted} / ${answer}`;
          if (counted === answer) correct();
        }
      };
      tray.append(item);
    }
    scene.append(tray);
  }

  board.classList.remove('solved');
  if (kind === 'match') {
    scene.append(dots(answer));
  } else if (kind === 'add') {
    group(a);
    const plus = document.createElement('strong');
    plus.textContent = '+';
    scene.append(plus);
    group(b);
  } else if (kind === 'take') {
    group(a,b);
  } else {
    group(answer);
  }
  if (kind === 'touch') {
    answers.textContent = `0 / ${answer}`;
    hint.textContent = '👆';
    return;
  }
  if (kind !== 'match' && answer > 0) hint.textContent = t('tapHint');
  for (const value of Questions.choices(answer)) {
    const choice = document.createElement('button');
    choice.className = 'answer';
    choice.textContent = value;
    choice.onclick = () => {
      if (solved) return;
      speakNumber(value);
      if (value !== answer) {
        choice.classList.add('retry');
        hint.textContent = t('again');
        return;
      }
      if (state.lang !== 'he') pop();
      choice.classList.add('right');
      correct();
    };
    answers.append(choice);
  }
}

// ---------- Rewards ----------
function finishLevel() {
  const {number, level, levelName} = session;
  const p = getActiveProfile();
  session = null;
  const first = !!level && !levelDone(p,number,level);
  const crown = first && level === 1 && numbersCompletedCount(p) === NUMBERS.length - 1;
  els.successAnimal.style.display = first ? 'block' : 'none';
  if (first) {
    const record = p.numbers[number] ||= {};
    record['l'+level] = true;
    const animal = getNextAnimalFor(`${number}:l${level}`);
    p.animals.push(animal);
    const earned = 10 * level;
    p.stats.points += earned;
    track('earn_virtual_currency', {value: earned, virtual_currency_name: 'points'});
    track('unlock_animal', {item_id: animal.emoji, item_name: getAnimalName(animal)});
    if (crown) {
      track('unlock_achievement', {achievement_id: 'numbers_complete', crowns_before: p.crowns});
      p.crowns++;
    }
    save();
    buildGrid();
    updateUI();
    els.successAnimalEmoji.textContent = animal.emoji;
    els.successAnimalName.textContent = getAnimalName(animal);
  }
  track('level_end', {level_name: levelName, success: true, first_time: first});
  els.successOverlayExpr.textContent = crown ? t('crownEarned') :
    level ? `${number} · ${t('level'+level+'Title')}` : '🎲';
  els.successOverlayPoints.textContent = first ? t('successPoints',{n:10*level}) : t('practiceMsg');
  els.rewardActions.hidden = crown;
  els.prestigeSection.style.display = crown ? 'block' : 'none';
  els.nextBtn.textContent = level && level < 3 ? signs[level+1] + ' ' + t('next') : '↻ ' + t('replayLabel');
  els.nextBtn.onclick = () => startLevel(number, level && level < 3 ? level + 1 : level);
  showPanel(els.successOverlay);
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    for (let i=0; i<38; i++) {
      const bit = document.createElement('i');
      bit.className = 'confetti';
      bit.style.left = Math.random()*100 + '%';
      bit.style.background = pick(['#ffd166','#49e998','#bc99ff','#75cafa','#ff8099']);
      bit.style.animationDelay = Math.random()*0.55 + 's';
      bit.onanimationend = () => bit.remove();
      els.successOverlay.append(bit);
    }
  }
}

function startNewAdventure() {
  const p = getActiveProfile();
  if (numbersCompletedCount(p) !== NUMBERS.length || !confirm(t('confirmBoard'))) return;
  track('prestige', {crowns_count: p.crowns});
  p.numbers = {};
  p.animals = [];
  save();
  buildGrid();
  updateUI();
  closePanel();
}

// ---------- Collection & kingdom ----------

function renderCollection() {
  const p = getActiveProfile();
  els.collection.innerHTML = "";
  if (!p) return;

  const list = p.animals.slice(-8).reverse();
  if (list.length === 0) {
    const d = document.createElement("div");
    d.className = "note";
    d.textContent = t('noAnimals');
    els.collection.appendChild(d);
    return;
  }

  for (const a of list) {
    const b = document.createElement("div");
    b.className = "badge";
    b.innerHTML = `<div style="font-size:18px;">${a.emoji}</div><div>${getAnimalName(a)}</div>`;
    els.collection.appendChild(b);
  }
}

function openKingdomModal() {
  track('view_item_list', {item_list_name: 'Kingdom'});
  showPanel(els.kingdomModal);

  renderKingdomModal();
}

function closeKingdomModal() {
  closePanel();
}

// Animal keys look like "3:l2" -> caption "3 · שלב 2"
function animalFact(a) {
  if (!a.key || a.key.indexOf(":l") === -1) return "";
  const [number, lvl] = a.key.split(":l");
  return `${number} · ${t('levelLabel', { n: lvl })}`;
}

function renderKingdomModal() {
  const p = getActiveProfile();
  els.kingdomGrid.innerHTML = "";
  if (!p) return;

  if (p.animals.length === 0) {
    els.kingdomGrid.innerHTML = `<div class='note'>${t('kingdomEmpty')}</div>`;
    return;
  }

  for (const a of p.animals) {
    const d = document.createElement("div");
    d.className = "kCell";
    d.innerHTML = `
      <div class="kEmoji">${a.emoji}</div>
      <div class="kName">${getAnimalName(a)}</div>
      <div class="kFact">${animalFact(a)}</div>
    `;
    els.kingdomGrid.appendChild(d);
  }
}

// ---------- UI ----------

function updateUI() {
  const p = getActiveProfile();

  els.activeProfileName.textContent = p ? (p.avatar + " " + p.name) : "-";
  els.progressCount.textContent = `${numbersCompletedCount(p)}/${NUMBERS.length}`;
  els.totalPoints.textContent = p ? String(p.stats.points || 0) : "0";
  els.animalsCount.textContent = p ? String(p.animals.length) : "0";
  if (p && p.crowns > 0) {
    els.crownsStat.style.display = "flex";
    els.crownsCount.textContent = String(p.crowns);
  } else {
    els.crownsStat.style.display = "none";
  }

  els.newBoardBtn.hidden = numbersCompletedCount(p) !== NUMBERS.length;
  els.toggleSoundBtn.textContent = state.soundEnabled ? "🔊" : "🔇";

  renderCollection();
}

// ---------- Profiles UI ----------

function openProfilesModal() {
  showPanel(els.modalBack);
  renderProfilesModal();
}

function closeProfilesModal() {
  closePanel();
}

function renderProfilesModal() {
  els.profilesList.innerHTML = "";

  const ids = Object.keys(state.profiles).sort((a, b) => {
    return (state.profiles[b].createdAt || 0) - (state.profiles[a].createdAt || 0);
  });

  for (const id of ids) {
    const p = state.profiles[id];
    const completed = numbersCompletedCount(p);

    const card = document.createElement("div");
    card.className = "profileCard";
    card.innerHTML = `
      <div class="pLeft">
        <div class="avatar">${p.avatar || "🦊"}</div>
        <div>
          <div class="pName">${escapeHtml(p.name || t('player'))}</div>
          <div class="pMeta">${completed}/${NUMBERS.length} ${t('numbersLabel')}, ${p.stats?.points || 0} ${t('scorePoints')}, ${p.animals?.length || 0} ${t('scoreAnimals')}</div>
        </div>
      </div>
      <div class="pActions">
        <button class="btn" data-action="select" data-id="${id}" type="button">${t('select')}</button>
        <button class="btn danger" data-action="delete" data-id="${id}" type="button">${t('delete')}</button>
      </div>
    `;
    card.onclick = e => { if (!e.target.closest("button")) card.querySelector("button").click(); };
    els.profilesList.appendChild(card);
  }

  els.profilesList.querySelectorAll("button[data-action]").forEach(btn => {
    btn.addEventListener("click", (e) => {
      const action = e.currentTarget.dataset.action;
      const id = e.currentTarget.dataset.id;

      if (action === "select") {
        state.activeProfileId = id;
        track('select_profile', {method: 'existing_profile'});

        save();
        closeProfilesModal();
        buildGrid();
        updateUI();
      }

      if (action === "delete") {
        const p = state.profiles[id];
        if (!p) return;
        const ok = confirm(t('confirmDelete', { name: p.name }));
        if (!ok) return;

        track('delete_profile');
        delete state.profiles[id];
        if (state.activeProfileId === id) {
          state.activeProfileId = Object.keys(state.profiles)[0] || null;
        }
        ensureAtLeastOneProfile();
        save();
        renderProfilesModal();
        buildGrid();
        updateUI();
      }
    });
  });
}

function createProfile() {
  const name = (els.newProfileName.value || "").trim();
  const avatar = els.newProfileAvatar.value || "🦊";

  if (!name) {
    alert(t('profileNameRequired'));
    return;
  }

  const p = defaultProfile(name, avatar);
  state.profiles[p.id] = p;
  state.activeProfileId = p.id;
  track('sign_up', {method: 'profile_creation'});

  els.newProfileName.value = "";
  save();

  renderProfilesModal();
  closeProfilesModal();

  buildGrid();
  updateUI();
}

function resetActiveProfile() {
  const p = getActiveProfile();
  if (!p) return;
  const ok = confirm(t('confirmReset'));
  if (!ok) return;

  track('reset_progress', {numbers_completed: numbersCompletedCount(p)});
  p.numbers = {};
  p.animals = [];
  p.stats = { points: 0 };

  save();
  buildGrid();
  updateUI();
}

// ---------- Leaderboard ----------

function openLeaderboard() {
  showPanel(els.leaderboardModal);
  renderLeaderboard();
}

function closeLeaderboard() {
  closePanel();
}

function renderLeaderboard() {
  const sorted = Object.values(state.profiles).sort((a, b) => (b.stats.points || 0) - (a.stats.points || 0));
  els.leaderboardList.innerHTML = "";
  sorted.forEach((p, i) => {
    const d = document.createElement("div");
    d.className = "profileCard";
    d.style.cursor = "default";
    d.innerHTML = `
      <div class="pLeft">
        <div style="font-size:20px; font-weight:900; width:30px; color:var(--accent); text-align:center;">${i + 1}</div>
        <div class="avatar">${p.avatar}</div>
        <div>
          <div class="pName">${escapeHtml(p.name)}${p.crowns > 0 ? " " + "👑".repeat(Math.min(p.crowns, 5)) : ""}</div>
          <div class="pMeta">${p.animals.length} ${t('scoreAnimals')} | ${numbersCompletedCount(p)}/${NUMBERS.length} ${t('numbersLabel')}</div>
        </div>
      </div>
      <div style="font-size:22px; font-weight:1000; color:var(--good);">${p.stats.points || 0} ${t('pointsShort')}</div>
    `;
    els.leaderboardList.appendChild(d);
  });
}

// ---------- Welcome & help ----------

function toggleQHelp() {
  const isHidden = els.qHelpContent.style.display === "none";
  els.qHelpContent.style.display = isHidden ? "block" : "none";
}

function openHelpModal() {
  track('view_help');
  showPanel(els.helpModal);
}

function closeHelpModal() {
  closePanel();
}

function toggleSound() {
  state.soundEnabled = !state.soundEnabled;
  track('toggle_sound', {enabled: state.soundEnabled});
  if (!state.soundEnabled) {
    tap.pause();
    numberAudio.pause();
  }

  updateUI();
  save();
}

// ---------- Wiring ----------

function wire() {
  els.resetProfileBtn.addEventListener("click", resetActiveProfile);

  els.profilesBtn.addEventListener("click", openProfilesModal);
  els.closeModalBtn.addEventListener("click", closeProfilesModal);
  els.modalBack.addEventListener("click", (e) => {
    if (e.target === els.modalBack) closeProfilesModal();
  });

  els.toggleSoundBtn.addEventListener("click", toggleSound);
  els.openKingdomBtn.addEventListener("click", openKingdomModal);
  els.closeKingdomBtn.addEventListener("click", closeKingdomModal);
  els.kingdomModal.addEventListener("click", (e) => {
    if (e.target === els.kingdomModal) closeKingdomModal();
  });

  els.leaderboardBtn.addEventListener("click", openLeaderboard);
  els.closeLeaderboardBtn.addEventListener("click", closeLeaderboard);
  els.leaderboardModal.addEventListener("click", (e) => {
    if (e.target === els.leaderboardModal) closeLeaderboard();
  });

  els.createProfileBtn.addEventListener("click", createProfile);
  els.newProfileName.addEventListener("keydown", (e) => {
    if (e.key === "Enter") createProfile();
  });

  els.closeNumberBtn.addEventListener("click", closePanel);
  els.numberModal.addEventListener("click", (e) => {
    if (e.target === els.numberModal) closePanel();
  });
  els.closeLevelBtn.onclick = leaveLevel;
  els.startGameBtn.onclick = closeWelcome;
  els.boardBtn.onclick = closePanel;
  els.newBoardBtn.onclick = startNewAdventure;
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape' || !activePanel) return;
    if (activePanel === els.levelModal) leaveLevel();
    else if (activePanel !== els.welcomeModal) closePanel();
  });
  els.helpBtn.addEventListener("click", openHelpModal);
  els.closeHelpBtn.addEventListener("click", closeHelpModal);
  els.helpModal.addEventListener("click", (e) => {
    if (e.target === els.helpModal) closeHelpModal();
  });

  els.qHelpBtn.addEventListener("click", toggleQHelp);

  els.prestigeBtn.addEventListener("click", startNewAdventure);
  els.keepPlayingBtn.addEventListener("click", closePanel);

  const onLangChange = (e) => {
    setLanguage(e.target.value);
    track('change_language', {language: state.lang});
  };
  if (els.langSelect) els.langSelect.addEventListener("change", onLangChange);
  if (els.welcomeLangSelect) els.welcomeLangSelect.addEventListener("change", onLangChange);
}

// ---------- Init ----------

function init() {
  load();
  ensureAtLeastOneProfile();

  if (!state.activeProfileId || !state.profiles[state.activeProfileId]) {
    state.activeProfileId = Object.keys(state.profiles)[0] || null;
  }

  wire();
  setLanguage(state.lang || "he");

  showWelcome();
}

init();
if ('serviceWorker' in navigator && location.protocol !== 'file:') {
  navigator.serviceWorker.register('./sw.js').catch(console.warn);
}
})();
