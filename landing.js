/* global document, window, URL, URLSearchParams, Blob, setTimeout, clearTimeout */
'use strict';

// Local time is only for display. All timers and calendar exports use this single instant.
const one = (selector) => document.querySelector(selector);
const all = (selector) => Array.from(document.querySelectorAll(selector));
const launch = new Date(one('#alpha time').dateTime);
const digits = all('#timer b');
const languageButtons = all('.languages button');
const calendarButton = one('.actions [data-open="calendar"]');
const labels = all('[data-en]').map((node) => [node, node.textContent]);
const sceneNames = [
  ['Orbite haute', 'High orbit'],
  ['Colonie', 'Colony'],
  ['Ceinture d’astéroïdes', 'Asteroid belt'],
  ['Avant-poste lunaire', 'Lunar outpost'],
];
const scenes = all('.scenes button');
const backdrops = all('.art');
const choices = all('.choices button');
const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
const gallery = one('#gallery');
let english = false;
let scene = 0;
let topic = 0;
let tick;
let calendarUrl;

function updateTime() {
  clearTimeout(tick);
  const remaining = launch.getTime() - Date.now();
  const started = remaining <= 0;
  one('#timer').hidden = started;
  one('#live').hidden = !started;
  calendarButton.hidden = started;
  if (started) {
    if (one('#calendar').open) one('#calendar').close();
    return;
  }
  const seconds = Math.ceil(remaining / 1000);
  const parts = [
    Math.floor(seconds / 86400),
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ];
  parts.forEach((part, index) => {
    const number = String(part).padStart(2, '0');
    if (digits[index].textContent !== number) digits[index].textContent = number;
  });
  // Align with the next second, even if a previous frame was throttled in a background tab.
  tick = setTimeout(updateTime, remaining % 1000 || 1000);
}

function makeReminder() {
  const stamp = (date) =>
    date
      .toISOString()
      .replace(/[-:]/g, '')
      .replace(/\.\d+Z$/, 'Z');
  const title = english ? 'NEBURON – Closed alpha opens' : 'NEBURON – Ouverture de l’alpha fermée';
  const url = one('link[rel="canonical"]').href;
  const start = stamp(launch);
  const end = stamp(new Date(launch.getTime() + 15 * 60000));
  const google = one('#google');
  google.textContent = english ? 'Google Calendar' : 'Google Agenda';
  google.href =
    'https://calendar.google.com/calendar/render?' +
    new URLSearchParams({
      action: 'TEMPLATE',
      text: title,
      dates: start + '/' + end,
      details: url,
    });
  const file = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//NEBURON//Alpha//EN',
    'BEGIN:VEVENT',
    'UID:alpha-20270402@neburon.space',
    'DTSTAMP:' + stamp(new Date()),
    'DTSTART:' + start,
    'DTEND:' + end,
    'SUMMARY:' + title,
    'URL:' + url,
    'BEGIN:VALARM',
    'TRIGGER:-PT15M',
    'ACTION:DISPLAY',
    'DESCRIPTION:' + title,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
    '',
  ].join('\r\n');
  if (calendarUrl) URL.revokeObjectURL(calendarUrl);
  calendarUrl = URL.createObjectURL(new Blob([file], { type: 'text/calendar;charset=utf-8' }));
  one('#ics').href = calendarUrl;
  one('.local-time').textContent =
    (english ? 'Your local time — ' : 'Chez vous — ') +
    launch.toLocaleString(english ? 'en-CA' : 'fr-CA', { dateStyle: 'long', timeStyle: 'short' });
}

function selectScene(index) {
  scene = (index + scenes.length) % scenes.length;
  scenes.forEach((button, i) => {
    button.setAttribute('aria-pressed', i === scene);
    button.title = button.firstElementChild.alt = sceneNames[i][Number(english)];
  });
  const thumb = scenes[scene].firstElementChild;
  if (!backdrops[scene].firstElementChild) backdrops[scene].append(thumb.cloneNode());
  backdrops.forEach((layer, i) => layer.classList.toggle('selected', i === scene));
  one('#scene-name').textContent = one('#art-title').textContent = thumb.alt;
  one('#gallery > img').src = thumb.src;
}

function showTopic(index) {
  topic = (index + choices.length) % choices.length;
  choices.forEach((button, i) => {
    button.setAttribute('aria-selected', i === topic);
    button.tabIndex = i === topic ? 0 : -1;
    one('#' + button.getAttribute('aria-controls')).setAttribute('aria-hidden', i !== topic);
  });
  const tab = choices[topic];
  const label = tab.textContent.trim();
  const shot = one('.screen img');
  shot.src = 'assets/' + tab.dataset.shot + '.jpg?v=2';
  const alt = (english ? 'Game screenshot — ' : 'Capture du jeu — ') + label;
  one('.screen').setAttribute(
    'aria-label',
    (english ? 'View in game — ' : 'Voir en jeu — ') + label,
  );
  one('#capture img').src = shot.src;
  one('#capture img').alt = alt;
  one('#capture').setAttribute('aria-label', alt);
}

function setLanguage(lang) {
  english = lang === 'en';
  document.documentElement.lang = lang;
  document.title = english
    ? 'NEBURON — Closed alpha on April 2, 2027'
    : one('[property="og:title"]').content;
  labels.forEach(([node, french]) => {
    node.textContent = english ? node.dataset.en : french;
  });
  all('.close').forEach((button) =>
    button.setAttribute('aria-label', english ? 'Close' : 'Fermer'),
  );
  one('#previous').setAttribute(
    'aria-label',
    english ? 'Previous artwork' : 'Illustration précédente',
  );
  one('#next').setAttribute('aria-label', english ? 'Next artwork' : 'Illustration suivante');
  one('#sound').setAttribute('aria-label', english ? 'Music' : 'Musique');
  languageButtons.forEach((button) => button.setAttribute('aria-pressed', button.lang === lang));
  selectScene(scene);
  if (one('#game').open) showTopic(topic);
}

all('[data-open]').forEach((button) => {
  button.setAttribute('aria-haspopup', 'dialog');
  button.addEventListener('click', () => {
    const id = button.dataset.open;
    if (id === 'calendar') makeReminder();
    if (id === 'game') showTopic(topic);
    const dialog = one('#' + id);
    dialog.showModal();
    dialog.querySelector('.panel-content')?.scrollTo(0, 0);
  });
});
all('dialog').forEach((dialog) => {
  dialog.querySelector('.close').addEventListener('click', () => dialog.close());
  dialog.addEventListener('click', (event) => {
    if (event.target !== dialog) return;
    const rect = dialog.getBoundingClientRect();
    if (
      event.clientX < rect.left ||
      event.clientX > rect.right ||
      event.clientY < rect.top ||
      event.clientY > rect.bottom
    )
      dialog.close();
  });
});
languageButtons.forEach((button) =>
  button.addEventListener('click', () => setLanguage(button.lang)),
);
choices.forEach((button, i) => button.addEventListener('click', () => showTopic(i)));
one('#game').addEventListener('keydown', (event) => {
  if (event.altKey || event.metaKey || event.ctrlKey) return;
  const keys = { ArrowLeft: topic - 1, ArrowRight: topic + 1, Home: 0, End: choices.length - 1 };
  if (!Object.hasOwn(keys, event.key)) return;
  event.preventDefault();
  showTopic(keys[event.key]);
  choices[topic].focus();
});
scenes.forEach((button, i) => button.addEventListener('click', () => selectScene(i)));
one('#previous').addEventListener('click', () => selectScene(scene - 1));
one('#next').addEventListener('click', () => selectScene(scene + 1));
gallery.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowLeft') selectScene(scene - 1);
  if (event.key === 'ArrowRight') selectScene(scene + 1);
});
let startX;
gallery.addEventListener(
  'touchstart',
  (event) => {
    startX = event.touches[0].clientX;
  },
  { passive: true },
);
gallery.addEventListener('touchend', (event) => {
  const travel = startX - event.changedTouches[0].clientX;
  if (Math.abs(travel) > 55) selectScene(scene + Math.sign(travel));
});

const music = one('audio');
const sound = one('#sound');
music.volume = 0.4;
sound.addEventListener('click', async () => {
  if (!music.paused) return music.pause();
  try {
    await music.play();
  } catch {
    const error = one('#error');
    error.textContent = english
      ? 'Music playback unavailable.'
      : 'Lecture de la musique indisponible.';
    error.hidden = false;
    setTimeout(() => {
      error.hidden = true;
    }, 4000);
  }
});
music.addEventListener('play', () => sound.setAttribute('aria-pressed', true));
music.addEventListener('pause', () => sound.setAttribute('aria-pressed', false));

// Keep the game's highlight inside its control, including in the dialog top layer.
const light = document.createElement('span');
light.className = 'button-highlight';
light.setAttribute('aria-hidden', 'true');
function moveLight(event) {
  const rect = event.currentTarget.getBoundingClientRect();
  light.style.setProperty(
    '--spot',
    event.clientX - rect.left + 'px ' + (event.clientY - rect.top) + 'px',
  );
}
all('.hud-button, .choices button, .screen, .square, summary').forEach((control) => {
  control.addEventListener('pointerenter', (event) => {
    if (event.pointerType !== 'mouse' || motion.matches) return;
    moveLight(event);
    control.append(light);
  });
  control.addEventListener('pointermove', (event) => {
    if (control.contains(light)) moveLight(event);
  });
  control.addEventListener('pointerleave', () => {
    if (control.contains(light)) light.remove();
  });
});
function setMotion() {
  document.body.dataset.motion = motion.matches ? 'reduced' : 'full';
}
const stars = one('.stars');
for (let i = 0; i < 85; i++) {
  const star = document.createElement('i');
  star.style.left = Math.random() * 100 + '%';
  star.style.top = Math.random() * 100 + '%';
  star.style.scale = Math.random() + 0.25;
  star.style.animationDelay = -Math.random() * 10 + 's';
  stars.append(star);
}
motion.addEventListener('change', setMotion);
setMotion();
setLanguage('fr');
document.addEventListener('visibilitychange', updateTime);
window.addEventListener('pageshow', updateTime);
updateTime();
