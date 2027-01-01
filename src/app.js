/**
 * Avvio, navigazione (via hash, così funziona il tasto indietro e ogni superficie ha un link),
 * le due gallerie e le miniature.
 */
import { Coverflow } from './ui/coverflow.js';
import { lockPageZoom } from './ui/no-zoom.js';
import { HALLS, DYNAMICS, CELESTIAL, STATISTICAL, FLUIDS, FRACTALS, COMPUTING, QUANTUM, FOURIER, IDEAS, UNIVERSE } from './museum/registry.js';
import { LiveCover } from './museum/live.js';
import { Gate } from './museum/gate.js';
import { StandardMapLab } from './dynamics/view.js';
import { CatLab } from './dynamics/cat-view.js';
import { HenonLab } from './dynamics/henon-view.js';
import { FlipLab } from './dynamics/flip-view.js';
import { KapitzaLab } from './dynamics/kapitza-view.js';
import { AttractorLab } from './dynamics/attractors-view.js';
import { EightLab } from './celestial/eight-view.js';
import { BurrauLab } from './celestial/burrau-view.js';
import { LagrangeLab } from './celestial/lagrange-view.js';
import { AlphaLab } from './celestial/alpha-view.js';
import { KozaiLab } from './celestial/kozai-view.js';
import { EjectionLab } from './celestial/ejection-view.js';
import { FputLab } from './statmech/fput-view.js';
import { SolitonLab } from './statmech/kdv-view.js';
import { BrownianLab } from './statmech/brownian-view.js';
import { WakeLab } from './fluids/wake-view.js';
import { DopplerLab } from './fluids/doppler-view.js';
import { StepsLab, ChaosLab } from './fractals/fractals-view.js';
import { GrayScottLab } from './patterns/gray-scott-view.js';
import { PixelLab, FilterLab, SvdLab, JpegLab } from './computing/image-view.js';
import { SchrodingerLab } from './quantum/schrodinger-view.js';
import { EulerLab } from './tops/euler-view.js';
import { JuliaLab } from './fractals/julia-view.js';
import { HopfLab } from './fractals/hopf-view.js';
import { EpicyclesLab } from './fourier/epicycles-view.js';
import { ActionLab } from './ideas/action-view.js';
import { RootsLab } from './ideas/littlewood-view.js';
import { ConnectLab } from './ideas/connect-view.js';
import { RiemannLab } from './ideas/riemann-view.js';
import { BlackHoleLab } from './universe/blackhole-view.js';
import { WebLab } from './universe/web-view.js';
import { SunflowerLab } from './nature/sunflower-view.js';
import { NewtonLab } from './nature/newton-view.js';
import { LogisticLab } from './nature/logistic-view.js';
import { HypercubeLab } from './nature/hypercube-view.js';
import { SphereLab } from './nature/sphere-view.js';
import { LifeLab } from './nature/life-view.js';
import { FireLab } from './nature/fire-view.js';
import { WavesLab } from './nature/waves-view.js';
import { EpidemicLab } from './nature/epidemic-view.js';
import { RosesLab } from './nature/roses-view.js';
import { HeatWaveLab } from './nature/heatwave-view.js';
import { VortexLab } from './nature/vortices-view.js';
import { GeodesicLab } from './nature/geodesics-view.js';
import { HyperbolicLab } from './nature/hyperbolic-view.js';
import { FifthsLab } from './nature/fifths-view.js';
import { WallpaperLab } from './nature/wallpaper-view.js';
import { LeopardLab } from './nature/leopard-view.js';
import { SURFACES, CATEGORIES, getSurface, defaultValues, argumentFor } from './surfaces/dataset.js';
import { compileEquation } from './surfaces/parser.js';
import { Renderer } from './surfaces/renderer.js';
import { Studio, surfaceOverlays } from './surfaces/studio.js';
import { CURVES, CURVE_SECTION, getCurve } from './curves/data.js';
import { CurveLab, curveCover } from './curves/view.js';
import { BilliardLab } from './billiards/view.js';
import { VERSION } from './version.js';
import { bindShare } from './ui/share.js';

lockPageZoom();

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

const lab = new StandardMapLab();
const cat = new CatLab();
const curves = new CurveLab();
const billiards = new BilliardLab();
/* le opere costruite sull'ossatura comune (dynamics/lab.js), per id della card */
const works = { henon: new HenonLab(), doppio: new FlipLab(), kapitza: new KapitzaLab(), attrattori: new AttractorLab(), otto: new EightLab(), burrau: new BurrauLab(), lagrange: new LagrangeLab(), alfa: new AlphaLab(), kozai: new KozaiLab(), espulsione: new EjectionLab(), fput: new FputLab(), solitoni: new SolitonLab(), browniano: new BrownianLab(), scia: new WakeLab(), doppler: new DopplerLab(), passi: new StepsLab(), caos: new ChaosLab(), matrice: new PixelLab(), filtri: new FilterLab(), svd: new SvdLab(), jpeg: new JpegLab(), reazione: new GrayScottLab(), schrodinger: new SchrodingerLab(), trottola: new EulerLab(), julia: new JuliaLab(), hopf: new HopfLab(), epicicli: new EpicyclesLab(), azione: new ActionLab(), radici: new RootsLab(), collega: new ConnectLab(), riemann: new RiemannLab(), buconero: new BlackHoleLab(), ragnatela: new WebLab(), girasole: new SunflowerLab(), newton: new NewtonLab(), conigli: new LogisticLab(), ipercubo: new HypercubeLab(), pettine: new SphereLab(), vita: new LifeLab(), incendio: new FireLab(), stagno: new WavesLab(), contagio: new EpidemicLab(), rose: new RosesLab(), destini: new HeatWaveLab(), vortici: new VortexLab(), rotta: new GeodesicLab(), iperbolico: new HyperbolicLab(), dodici: new FifthsLab(), parati: new WallpaperLab(), leopardo: new LeopardLab() };
$('version').textContent = `v${VERSION}`;
bindShare($('share'));
const live = new LiveCover(renderer);

/* ───────────── il portone ───────────── */

/* mentre il portone è chiuso, quello che sta dietro non si tocca e non si muove */
const behind = [document.querySelector('.masthead'), document.querySelector('main')];
const setBehind = (inert) => behind.forEach((element) => (element.inert = inert));
const gate = new Gate($('gate'), {
  onEnter: () => clearTimeout(thumbnailTimer), // niente miniature durante il cammino
  onReveal: () => {
    setBehind(false);
    for (const element of behind) {
      element.animate([{ opacity: 0, transform: 'scale(1.09)' }, { opacity: 1, transform: 'none' }], { duration: 1100, easing: 'cubic-bezier(0.2, 0.7, 0.1, 1)' });
    }
    if (document.body.dataset.view !== 'lobby') return;
    live.start(lobbyFlow.items[lobbyFlow.index], HALLS[lobbyFlow.index].cover.live);
    lobbyFlow.items[lobbyFlow.index]?.focus({ preventScroll: true });
    scheduleThumbnails(1200);
  },
});
function showGate() {
  gate.show();
  setBehind(true);
  live.stop();
}

/* ───────────── miniature: un solo contesto WebGL, un disegno per volta ───────────── */

const thumbnails = new Map();
/* prima le copertine: l'ingresso, poi le sezioni, poi tutto il resto */
let queue = [...new Set(['clebsch', ...CATEGORIES.map((c) => c.cover), ...SURFACES.map((s) => s.id)])];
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
  const params = defaultValues(surface);
  const R = surface.view.boundRadius;
  const { segments, points } = surfaceOverlays(surface, argumentFor(surface, params), R, {
    lines: surface.lines?.on,
    extras: surface.extras?.on,
    points: false,
  });
  return renderer.snapshot(
    {
      equation: compileEquation(surface.equation),
      R,
      params,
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
      live.redraw(); // stesso canvas della sala in movimento all'ingresso
    } catch (error) {
      console.warn(`Miniatura non disponibile per ${id}:`, error.message);
    }
    scheduleThumbnails();
  }, delay);
}

/* ───────────── Livello 1: l'ingresso ───────────── */

/* la galleria delle sale, con la sua targa sotto */
function exhibitFlow(prefix, list, { onSelect } = {}) {
  const flow = new Coverflow($(`${prefix}-flow`), {
    onOpen: (i) => {
      if (list[i].open) location.hash = list[i].route;
    },
    onChange: (i, element) => {
      const item = list[i];
      $(`${prefix}-title`).textContent = item.title;
      $(`${prefix}-blurb`).textContent = item.blurb;
      const enter = $(`${prefix}-enter`);
      enter.textContent = item.open ? (item.cover ? 'Entra' : 'Apri') : 'In preparazione';
      enter.disabled = !item.open;
      onSelect?.(item, element);
    },
  });
  $(`${prefix}-enter`).addEventListener('click', () => flow.onOpen(flow.index));
  return flow;
}

function arch(item) {
  const art = item.cover.surface
    ? `<img alt="" draggable="false" data-surface="${item.cover.surface}">`
    : `<img alt="" draggable="false" src="${item.cover.draw()}">`;
  const label = item.room || (item.open ? '' : 'in preparazione');
  return html(`
    <button type="button" class="card card--hall ${item.cover.draw ? 'card--window' : ''} ${item.open ? '' : 'card--locked'}" aria-label="${item.title}${item.open ? '' : ', in preparazione'}">
      <span class="card-art">${art}</span>
      ${label ? `<span class="${item.room ? 'card-room' : 'card-status'}">${label}</span>` : ''}
    </button>`);
}

const animate = (item, element) => {
  if (document.body.dataset.view === 'lobby' && !gate.open) live.start(element, item.cover.live);
};
const lobbyFlow = exhibitFlow('lobby', HALLS, { onSelect: animate });
lobbyFlow.setItems(HALLS.map(arch), HALLS.findIndex((hall) => hall.id === 'superfici'));

/* ───────────── Livello 2: Sistemi dinamici ───────────── */

const workCard = (w) =>
  html(`
    <button type="button" class="card card--work ${w.open ? '' : 'card--locked'}" aria-label="${w.title}${w.open ? '' : ', in preparazione'}">
      <span class="card-art"><img alt="" draggable="false" src="${w.draw()}"></span>
      <span class="card-name">${w.title}</span>
      <span class="card-formula">${w.formula}</span>
      <span class="card-degree">${w.open ? 'tocca per aprire' : 'in preparazione'}</span>
    </button>`);

/* una sala di opere: card rettangolari, con la frase sotto */
function workFlow(prefix, section, list) {
  const flow = new Coverflow($(`${prefix}-flow`), {
    onOpen: (i) => {
      if (list[i].open) location.hash = `#/${section}/${list[i].id}`;
    },
    onChange: (i) => {
      $(`${prefix}-position`).textContent = list[i].blurb;
    },
  });
  flow.setItems(list.map(workCard), 0);
  return flow;
}
const dynamicsFlow = workFlow('dynamics', 'dinamica', DYNAMICS);
const celestialFlow = workFlow('celeste', 'celeste', CELESTIAL);
const statisticalFlow = workFlow('statistica', 'statistica', STATISTICAL);
const fluidFlow = workFlow('fluidi', 'fluidi', FLUIDS);
const fractalFlow = workFlow('frattali', 'frattali', FRACTALS);
const computingFlow = workFlow('calcolo', 'calcolo', COMPUTING);
const quantisticaFlow = workFlow('quantistica', 'quantistica', QUANTUM);
const fourierFlow = workFlow('fourier', 'fourier', FOURIER);
const ideeFlow = workFlow('idee', 'idee', IDEAS);
const universoFlow = workFlow('universo', 'universo', UNIVERSE);

/* ───────────── Livello 2: Superfici algebriche (le sezioni) ───────────── */

const plusCard = () =>
  html(`
    <button type="button" class="card card--plus" aria-label="Calcolatore libero: scrivi la tua equazione">
      <span class="card-art">
        <span class="plus" aria-hidden="true"><span class="plus-body">${Array.from({ length: 13 }, (_, i) => `<i style="--k:${i}"></i>`).join('')}</span></span>
      </span>
      <span class="card-name">Calcolatore libero</span>
      <span class="card-formula"><i>F</i>(<i>x, y, z</i>) = 0</span>
    </button>`);

const inCategory = (id) => SURFACES.filter((s) => s.category === id);
const counted = (n) => `${n} ${n === 1 ? 'superficie' : 'superfici'}`;

const countOf = (id) => (id === CURVE_SECTION.id ? `${CURVES.length} curve` : counted(inCategory(id).length));

/* le sezioni della sala: prima le curve piane, poi le superfici per grado */
const SECTIONS = [{ ...CURVE_SECTION, image: curveCover(getCurve('trott')) }, ...CATEGORIES];
const getSection = (id) => SECTIONS.find((c) => c.id === id) || null;

const sectionCard = (c) =>
  html(`
    <button type="button" class="card card--surface card--section" aria-label="${c.label}, ${countOf(c.id)}">
      <span class="card-art"><img alt="" draggable="false" ${c.image ? `src="${c.image}"` : `data-surface="${c.cover}"`}></span>
      <span class="card-name">${c.label}</span>
      <span class="card-formula">${c.note}</span>
      <span class="card-degree">${countOf(c.id)}</span>
    </button>`);

const hallFlow = new Coverflow($('hall-flow'), {
  onOpen: (i) => {
    location.hash = i === 0 ? '#/calcolatore' : `#/superfici/${SECTIONS[i - 1].id}`;
  },
  onChange: (i) => {
    $('hall-position').textContent = i === 0 ? 'La tua equazione' : `Sezione ${i} di ${SECTIONS.length}`;
  },
});
hallFlow.setItems([plusCard(), ...SECTIONS.map(sectionCard)], 1);

/* ───────────── Livello 3: le opere di una sezione ───────────── */

let visible = [];
let openCategory = '';

const collectionFlow = new Coverflow($('collection-flow'), {
  onOpen: (i) => {
    location.hash = openCategory === CURVE_SECTION.id ? `#/curve/${visible[i].id}` : `#/superfici/${visible[i].id}`;
  },
  onChange: (i) => {
    $('collection-position').textContent = `${i + 1} di ${visible.length}`;
  },
});

const surfaceCard = (s) =>
  html(`
    <button type="button" class="card card--surface" aria-label="${s.name}${s.degree ? `, grado ${s.degree}` : ''}">
      <span class="card-art"><img alt="" draggable="false" data-surface="${s.id}"></span>
      <span class="card-name">${s.shortName || s.name}</span>
      <span class="card-formula">${s.formula}</span>
      <span class="card-degree">${s.degree ? `grado ${s.degree}` : 'non algebrica'}</span>
    </button>`);

const curveCard = (c) =>
  html(`
    <button type="button" class="card card--surface" aria-label="${c.name}, grado ${c.degree}">
      <span class="card-art"><img alt="" draggable="false" src="${curveCover(c)}"></span>
      <span class="card-name">${c.shortName || c.name}</span>
      <span class="card-formula">${c.formula}</span>
      <span class="card-degree">grado ${c.degree}</span>
    </button>`);

/** Costruisce la galleria di una sezione; se è già quella, lascia la card dov'era. */
function showCategory(id) {
  if (openCategory === id) return;
  openCategory = id;
  const flat = id === CURVE_SECTION.id;
  visible = flat ? CURVES : inCategory(id);
  $('collection').setAttribute('aria-label', getSection(id).label);
  $('collection-title').textContent = getSection(id).label;
  collectionFlow.setItems(visible.map(flat ? curveCard : surfaceCard), 0);
  paintThumbnails();
}

/* ───────────── navigazione ───────────── */

const flows = { lobby: lobbyFlow, hall: hallFlow, collection: collectionFlow, dynamics: dynamicsFlow, celeste: celestialFlow, statistica: statisticalFlow, fluidi: fluidFlow, frattali: fractalFlow, calcolo: computingFlow, quantistica: quantisticaFlow, fourier: fourierFlow, idee: ideeFlow, universo: universoFlow };
/* le sale di sole opere: la vista ha lo stesso nome della sezione nell'indirizzo */
const ROOMS = ['celeste', 'statistica', 'fluidi', 'frattali', 'calcolo', 'quantistica', 'fourier', 'idee', 'universo'];

/* dove porta «indietro» da una superficie: alla sua sezione */
let studioParent = '#/superfici';

function route() {
  const [, section, ...rest] = location.hash.split('/');
  const argument = rest.join('/');
  const surface = section === 'superfici' && argument ? getSurface(argument) : null;
  const calculator = section === 'calcolatore';
  const curve = section === 'curve' ? getCurve(argument) : null;
  let view = 'lobby';
  if (surface || calculator) view = 'studio';
  else if (curve) view = 'curve';
  else if (section === 'superfici') view = getSection(argument) ? 'collection' : 'hall';
  else if (works[argument]?.parent === `#/${section}`) view = 'work';
  else if (ROOMS.includes(section)) view = section;
  else if (section === 'dinamica') view = { standard: 'lab', gatto: 'cat', biliardi: 'billiards' }[argument] || 'dynamics';
  const previous = document.body.dataset.view;

  document.body.dataset.view = view;
  $('lobby').hidden = view !== 'lobby';
  $('hall').hidden = view !== 'hall';
  $('collection').hidden = view !== 'collection';
  $('dynamics').hidden = view !== 'dynamics';
  for (const room of ROOMS) $(room).hidden = view !== room;
  $('crumb').hidden = !['hall', 'dynamics', 'collection', ...ROOMS].includes(view);
  $('crumb').textContent = view === 'collection' ? 'Torna alle sezioni' : 'Torna all’ingresso';
  $('crumb').setAttribute('href', view === 'collection' ? '#/superfici' : '#/');
  if (view === 'collection') showCategory(argument);
  if (view !== 'lobby') live.stop();
  if (view !== 'studio' && studio.open) studio.hide();
  if (view !== 'lab' && lab.open) lab.hide();
  if (view !== 'cat' && cat.open) cat.hide();
  if (view !== 'curve' && curves.open) curves.hide();
  if (view !== 'billiards' && billiards.open) billiards.hide();
  const work = view === 'work' ? works[argument] : null;
  for (const other of Object.values(works)) if (other !== work && other.open) other.hide();

  if (work) {
    clearTimeout(thumbnailTimer);
    if (!work.open) work.show();
    document.title = `${work.title} | Mathgallery`;
    work.backButton.focus({ preventScroll: true });
    return;
  }

  if (view === 'curve') {
    clearTimeout(thumbnailTimer);
    curves.show(curve);
    document.title = `${curve.name} | Mathgallery`;
    $('curve-back').focus({ preventScroll: true });
    return;
  }
  if (view === 'billiards') {
    clearTimeout(thumbnailTimer);
    billiards.show();
    document.title = 'Biliardi | Mathgallery';
    $('bill-back').focus({ preventScroll: true });
    return;
  }

  if (view === 'studio') {
    clearTimeout(thumbnailTimer);
    studioParent = surface ? `#/superfici/${surface.category}` : '#/superfici';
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
  if (view === 'lab') {
    clearTimeout(thumbnailTimer);
    lab.show();
    document.title = 'Mappa standard | Mathgallery';
    $('lab-back').focus({ preventScroll: true });
    return;
  }
  if (view === 'cat') {
    clearTimeout(thumbnailTimer);
    cat.show();
    document.title = 'Gatto di Arnold | Mathgallery';
    $('cat-exit').focus({ preventScroll: true });
    return;
  }

  document.title = {
    lobby: 'Mathgallery di Simo',
    hall: 'Curve e superfici | Mathgallery',
    collection: `${getSection(openCategory)?.label} | Mathgallery`,
    dynamics: 'Sistemi dinamici | Mathgallery',
    celeste: 'Meccanica celeste | Mathgallery',
    statistica: 'Meccanica statistica | Mathgallery',
    fluidi: 'Fluidi e onde | Mathgallery',
    frattali: 'Geometria e frattali | Mathgallery',
    calcolo: 'Matematica computazionale | Mathgallery',
    universo: 'L’universo | Mathgallery',
    idee: 'Grandi idee | Mathgallery',
    fourier: 'Analisi di Fourier | Mathgallery',
    quantistica: 'Meccanica quantistica | Mathgallery',
  }[view];
  const flow = flows[view];
  flow.layout();
  if (previous && previous !== view) flow.items[flow.index]?.focus({ preventScroll: true });
  if (view === 'lobby' && !gate.open) live.start(flow.items[flow.index], HALLS[flow.index].cover.live);
  scheduleThumbnails(previous ? 40 : 250);
}

/* «Indietro» nell'app coincide col tasto indietro del browser quando si è arrivati dal livello sopra. */
function goUp(parent) {
  if (history.state?.from === parent) history.back();
  else location.hash = parent;
}

window.addEventListener('hashchange', (event) => {
  if (!history.state) history.replaceState({ from: new URL(event.oldURL).hash || '#/' }, '');
  if (gate.open) {
    gate.close();
    setBehind(false);
  }
  route();
});
/* all'ingresso, il nome del museo riporta davanti al portone */
document.querySelector('.brand').addEventListener('click', (e) => {
  if (document.body.dataset.view !== 'lobby') return;
  e.preventDefault();
  showGate();
});
$('studio-back').addEventListener('click', () => goUp(studioParent));
$('lab-back').addEventListener('click', () => goUp('#/dinamica'));
$('cat-exit').addEventListener('click', () => goUp('#/dinamica'));
$('curve-back').addEventListener('click', () => goUp('#/superfici/curve'));
$('bill-back').addEventListener('click', () => goUp('#/dinamica'));
for (const work of Object.values(works)) work.backButton.addEventListener('click', () => goUp(work.parent));
$('crumb').addEventListener('click', (e) => {
  e.preventDefault();
  goUp(e.currentTarget.getAttribute('href'));
});
document.addEventListener('keydown', (e) => {
  if (e.key !== 'Escape') return;
  const work = Object.values(works).find((w) => w.open);
  if (work) {
    if (!work.sheet.hidden) work.setSheet(false);
    else goUp(work.parent);
  } else if (studio.open) {
    if (studio.keypad.open) studio.keypad.close();
    else if (!$('sheet').hidden) studio.setSheet(false);
    else goUp(studioParent);
  } else if (lab.open) {
    if (!$('lab-sheet').hidden) lab.setSheet(false);
    else goUp('#/dinamica');
  } else if (cat.open) {
    if (!$('cat-sheet').hidden) cat.setSheet(false);
    else goUp('#/dinamica');
  } else if (curves.open) {
    if (!$('curve-sheet').hidden) curves.setSheet(false);
    else goUp('#/superfici/curve');
  } else if (billiards.open) {
    if (!$('bill-sheet').hidden) billiards.setSheet(false);
    else goUp('#/dinamica');
  } else if (document.body.dataset.view !== 'lobby') goUp($('crumb').getAttribute('href'));
});

/* frecce e Invio funzionano anche senza aver prima cliccato sulla galleria */
document.addEventListener('keydown', (e) => {
  const flow = flows[document.body.dataset.view];
  if (!flow || gate.open || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
    e.preventDefault();
    flow.next(e.key === 'ArrowLeft' ? -1 : 1);
    flow.items[flow.index]?.focus({ preventScroll: true });
  } else if (e.key === 'Enter' && e.target === document.body) {
    flow.onOpen(flow.index);
  }
});

document.fonts?.ready.then(() => Object.values(flows).forEach((flow) => flow.layout()));

/* il portone si vede quando si apre il museo dall'inizio, non dai collegamenti diretti */
if (/^(#\/?)?$/.test(location.hash)) showGate();
else gate.close();
document.documentElement.classList.remove('no-gate');
route();
