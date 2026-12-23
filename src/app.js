/**
 * Avvio, navigazione (via hash, così funziona il tasto indietro e ogni superficie ha un link),
 * le due gallerie e le miniature.
 */
import { Coverflow } from './ui/coverflow.js';
import { HALLS } from './museum/registry.js';
import { SURFACES, CATEGORIES, getSurface } from './surfaces/dataset.js';
import { compileEquation } from './surfaces/parser.js';
import { Renderer } from './surfaces/renderer.js';
import { Studio, surfaceOverlays } from './surfaces/studio.js';

const $ = (id) => document.getElementById(id);
const html = (markup) => {
  const template = document.createElement('template');
  template.innerHTML = markup.trim();
  return template.content.firstElementChild;
};

const renderer = new Renderer();
const studio = new Studio(renderer, {
  onOpenCalculator: (equation) => {
    location.hash = `#/calcolatore/${encodeURIComponent(equation)}`;
  },
});

/* ───────────── miniature: un solo contesto WebGL, un disegno per volta ───────────── */

const thumbnails = new Map();
let queue = SURFACES.map((s) => s.id);
queue = ['clebsch', ...queue.filter((id) => id !== 'clebsch')];
let thumbnailTimer = 0;

function paintThumbnails() {
  for (const img of document.querySelectorAll('img[data-surface]')) {
    const url = thumbnails.get(img.dataset.surface);
    if (url && img.getAttribute('src') !== url) {
      img.src = url;
      img.closest('.card')?.classList.add('has-art');
    }
  }
}

/* risoluzione delle miniature in base a quanto saranno grandi sullo schermo (Retina compresi) */
const thumbnailWidth = Math.round(
  Math.min(960, Math.max(480, Math.min(innerWidth * 0.64, innerHeight * 0.4, 500) * Math.min(devicePixelRatio || 1, 2))),
);

function renderThumbnail(surface) {
  const c = surface.param?.default ?? 0;
  const R = surface.view.boundRadius;
  const { segments, points } = surfaceOverlays(surface, c, R, {
    lines: surface.lines?.on,
    extras: surface.extras?.on,
    points: false,
  });
  return renderer.snapshot(
    {
      equation: compileEquation(surface.equation),
      R,
      c,
      yaw: surface.view.yaw,
      pitch: surface.view.pitch,
      dist: surface.view.camDistance * 0.96,
      maxSteps: surface.view.maxSteps,
      stepScale: surface.view.stepScale,
      segments,
      points,
    },
    thumbnailWidth,
    Math.round((thumbnailWidth * 13) / 12),
  );
}

function scheduleThumbnails(delay = 40) {
  clearTimeout(thumbnailTimer);
  if (!renderer.available || !queue.length || studio.open || renderer.lost) return;
  thumbnailTimer = setTimeout(() => {
    if (studio.open) return;
    const id = queue.shift();
    try {
      thumbnails.set(id, renderThumbnail(getSurface(id)));
      paintThumbnails();
    } catch (error) {
      console.warn(`Miniatura non disponibile per ${id}:`, error.message);
    }
    scheduleThumbnails();
  }, delay);
}

/* ───────────── Livello 1: l'ingresso ───────────── */

// la sala aperta sta al centro, con le altre ai due lati
const halls = [HALLS[1], HALLS[0], ...HALLS.slice(2)];

const lobbyFlow = new Coverflow($('lobby-flow'), {
  onOpen: (i) => {
    if (halls[i].open) location.hash = halls[i].route;
  },
  onChange: (i) => {
    const hall = halls[i];
    $('lobby-title').textContent = hall.title;
    $('lobby-blurb').textContent = hall.blurb;
    const enter = $('lobby-enter');
    enter.textContent = hall.open ? 'Entra nella sala' : 'In arrivo';
    enter.disabled = !hall.open;
  },
});

lobbyFlow.setItems(
  halls.map((hall) => {
    const art = hall.cover.surface
      ? `<img alt="" draggable="false" data-surface="${hall.cover.surface}">`
      : `<img alt="" draggable="false" src="${hall.cover.draw()}">`;
    return html(`
      <button type="button" class="card card--hall ${hall.open ? '' : 'card--locked'}" aria-label="${hall.title}${hall.open ? '' : ', in arrivo'}">
        <span class="card-art">${art}</span>
        <span class="card-name">${hall.title}</span>
        ${hall.open ? '' : '<span class="card-status">In arrivo</span>'}
      </button>`);
  }),
  halls.findIndex((hall) => hall.open),
);
$('lobby-enter').addEventListener('click', () => lobbyFlow.onOpen(lobbyFlow.index));

/* ───────────── Livello 2: Superfici algebriche ───────────── */

let visible = SURFACES;
let category = 'tutte';

const hallFlow = new Coverflow($('hall-flow'), {
  onOpen: (i) => {
    location.hash = i === 0 ? '#/calcolatore' : `#/superfici/${visible[i - 1].id}`;
  },
  onChange: (i) => {
    const surface = visible[i - 1];
    $('hall-position').textContent = surface ? `${i} di ${visible.length}` : 'La tua equazione';
  },
});

const plusCard = () =>
  html(`
    <button type="button" class="card card--plus" aria-label="Calcolatore libero: scrivi la tua equazione">
      <span class="card-art">
        <span class="plus" aria-hidden="true"><span class="plus-body">${Array.from({ length: 13 }, (_, i) => `<i style="--k:${i}"></i>`).join('')}</span></span>
      </span>
      <span class="card-name">Calcolatore libero</span>
      <span class="card-formula"><i>F</i>(<i>x, y, z</i>) = 0</span>
    </button>`);

const surfaceCard = (s) =>
  html(`
    <button type="button" class="card card--surface" aria-label="${s.name}, grado ${s.degree}">
      <span class="card-art"><img alt="" draggable="false" data-surface="${s.id}"></span>
      <span class="card-name">${s.shortName || s.name}</span>
      <span class="card-formula">${s.formula}</span>
      <span class="card-degree">grado ${s.degree}</span>
    </button>`);

function showCategory(id) {
  category = id;
  visible = id === 'tutte' ? SURFACES : SURFACES.filter((s) => s.category === id);
  for (const pill of $('filters').children) pill.setAttribute('aria-pressed', String(pill.dataset.category === id));
  hallFlow.setItems([plusCard(), ...visible.map(surfaceCard)], 1);
  paintThumbnails();
}

$('filters').replaceChildren(
  ...CATEGORIES.map(({ id, label }) => {
    const pill = html(`<button type="button" class="pill" data-category="${id}">${label}</button>`);
    pill.addEventListener('click', () => {
      if (category !== id) showCategory(id);
    });
    return pill;
  }),
);
showCategory('tutte');

/* ───────────── navigazione ───────────── */

function route() {
  const [, section, ...rest] = location.hash.split('/');
  const argument = rest.join('/');
  const surface = section === 'superfici' && argument ? getSurface(argument) : null;
  const calculator = section === 'calcolatore';
  const inStudio = Boolean(surface) || calculator;
  const view = inStudio ? 'studio' : section === 'superfici' ? 'hall' : 'lobby';
  const previous = document.body.dataset.view;

  document.body.dataset.view = view;
  $('lobby').hidden = view !== 'lobby';
  $('hall').hidden = view !== 'hall';
  $('crumb').hidden = view !== 'hall';

  if (inStudio) {
    clearTimeout(thumbnailTimer);
    if (surface) {
      studio.showSurface(surface);
      document.title = `${surface.name} | Mathgallery`;
    } else {
      let equation = '';
      try {
        equation = decodeURIComponent(argument);
      } catch {
        equation = '';
      }
      studio.showCalculator(equation);
      document.title = 'Calcolatore | Mathgallery';
    }
    $('studio-back').focus({ preventScroll: true });
    return;
  }

  if (studio.open) studio.hide();
  document.title = view === 'hall' ? 'Superfici algebriche | Mathgallery' : 'Mathgallery di Simo';
  const flow = view === 'hall' ? hallFlow : lobbyFlow;
  flow.layout();
  if (previous && previous !== view) flow.items[flow.index]?.focus({ preventScroll: true });
  scheduleThumbnails(previous ? 40 : 250);
}

/* «Indietro» nell'app coincide col tasto indietro del browser quando si è arrivati dal livello sopra. */
function goUp(parent) {
  if (history.state?.from === parent) history.back();
  else location.hash = parent;
}

window.addEventListener('hashchange', (event) => {
  if (!history.state) history.replaceState({ from: new URL(event.oldURL).hash || '#/' }, '');
  route();
});
$('studio-back').addEventListener('click', () => goUp('#/superfici'));
$('crumb').addEventListener('click', (e) => {
  e.preventDefault();
  goUp('#/');
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  if (studio.open) {
    if (!$('sheet').hidden) studio.setSheet(false);
    else goUp('#/superfici');
  } else if (document.body.dataset.view === 'hall') goUp('#/');
});

/* frecce e Invio funzionano anche senza aver prima cliccato sulla galleria */
document.addEventListener('keydown', (e) => {
  if (studio.open || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
  const flow = document.body.dataset.view === 'hall' ? hallFlow : lobbyFlow;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    flow.next(e.key === 'ArrowLeft' ? -1 : 1);
    flow.items[flow.index]?.focus({ preventScroll: true });
  } else if (e.key === 'Enter' && e.target === document.body) {
    flow.onOpen(flow.index);
  }
});

document.fonts?.ready.then(() => {
  lobbyFlow.layout();
  hallFlow.layout();
});

route();
