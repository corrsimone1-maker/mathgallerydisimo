/**
 * Il registro del museo: ogni sala è una voce. Per aprire un nuovo padiglione basta
 * passare open a true, dargli una route e un modulo di vista (vedi CLAUDE.md).
 */
import { drawStandardMap, drawChambers, drawStadium, drawCatMap, drawKapitza, drawHenon, drawLorenz, drawEight, drawBurrau, drawLagrange, drawAlpha, drawKozai, drawFput, drawSolitons, drawBrownian, drawDoppler, drawFractals, drawFern, drawPixels, drawSunflower, drawNewton, drawLogistic, drawHypercube, drawHairyBall, drawLife, drawFire, drawWaves, drawEpidemic, drawMaurer, drawHeatWave, drawVortices, drawRoute, drawHyperbolic, drawFifths, drawWallpaper, drawLeopard } from './covers.js';

export const HALLS = [
  {
    id: 'dinamica',
    room: 'Sala I',
    title: 'Sistemi dinamici',
    blurb: 'La mappa standard, le curve di Moser e la soglia oltre la quale si rompe l’ultimo toro.',
    open: true,
    route: '#/dinamica',
    cover: { draw: drawStandardMap, live: 'map' },
  },
  {
    id: 'superfici',
    room: 'Sala II',
    title: 'Curve e superfici',
    blurb: 'Coniche, cubiche, quadriche, singolarità: equazioni da esplorare, ruotare e deformare.',
    open: true,
    route: '#/superfici',
    cover: { surface: 'clebsch', live: 'surface' },
  },
  {
    id: 'celeste',
    room: 'Sala III',
    title: 'Meccanica celeste',
    blurb: 'Il problema dei tre corpi: coreografie, caos ed espulsioni.',
    open: true,
    route: '#/celeste',
    cover: { draw: drawEight, live: 'orbit' },
  },
  {
    id: 'statistica',
    room: 'Sala IV',
    title: 'Meccanica statistica',
    blurb: 'La ricorrenza di Fermi–Pasta–Ulam, i solitoni e gli atomi visti di riflesso.',
    open: true,
    route: '#/statistica',
    cover: { draw: drawChambers, live: 'chambers' },
  },
  {
    id: 'fluidi',
    room: 'Sala V',
    title: 'Fluidi e onde',
    blurb: 'Scie di vortici, sirene che passano e il cono del boom sonico.',
    open: true,
    route: '#/fluidi',
    cover: { draw: () => 'assets/covers/scia.png' },
  },
  {
    id: 'frattali',
    room: 'Sala VI',
    title: 'Geometria e frattali',
    blurb: 'Fiocchi di neve, triangoli bucati e una felce disegnata tirando a sorte.',
    open: true,
    route: '#/frattali',
    cover: { draw: drawFractals },
  },
  {
    id: 'calcolo',
    room: 'Sala VII',
    title: 'Matematica computazionale',
    blurb: 'Una foto è una matrice: filtrarla, comprimerla e scoprire cosa fa il JPEG.',
    open: true,
    route: '#/calcolo',
    cover: { draw: drawPixels },
  },
  {
    id: 'quantistica',
    room: 'Sala VIII',
    title: 'Meccanica quantistica',
    blurb: 'Un’onda che attraversa due fenditure e passa i muri.',
    open: true,
    route: '#/quantistica',
    cover: { draw: () => 'assets/covers/schrodinger.png' },
  },
  {
    id: 'fourier',
    room: 'Sala IX',
    title: 'Analisi di Fourier',
    blurb: 'Una curva qualunque, ricostruita da cerchi che girano.',
    open: true,
    route: '#/fourier',
    cover: { draw: () => 'assets/covers/epicicli.png' },
  },
  {
    id: 'idee',
    room: 'Sala X',
    title: 'Grandi idee',
    blurb: 'Domande che capiscono tutti, risposte che si guardano.',
    open: true,
    route: '#/idee',
    cover: { draw: () => 'assets/covers/azione.png' },
  },
  {
    id: 'universo',
    room: 'Sala XI',
    title: 'L’universo',
    blurb: 'Matematica guardando il cielo: quella che si sa e quella che manca.',
    open: true,
    route: '#/universo',
    cover: { draw: () => 'assets/covers/buconero.png' },
  },
];

/** Le opere della sala dei sistemi dinamici: card rettangolari, come nella galleria delle superfici. */
export const DYNAMICS = [
  {
    id: 'conigli',
    title: 'I conigli che impazziscono',
    formula: '<i>x</i>′ = <i>r x</i> (1 − <i>x</i>)',
    blurb: 'Una regola di una riga, e a un certo punto il futuro diventa imprevedibile.',
    open: true,
    draw: drawLogistic,
  },
  {
    id: 'standard',
    title: 'Mappa standard',
    formula: '<i>p</i>′ = <i>p</i> + <i>K</i> sin <i>q</i>',
    blurb: 'Curve di Moser, isole di risonanza e il criterio di Greene.',
    open: true,
    draw: drawStandardMap,
  },
  {
    id: 'gatto',
    title: 'Gatto di Arnold',
    formula: '(<i>x, y</i>) ↦ (2<i>x</i> + <i>y</i>, <i>x</i> + <i>y</i>)',
    blurb: 'Un’immagine che si distrugge e poi ritorna.',
    open: true,
    draw: drawCatMap,
  },
  {
    id: 'biliardi',
    title: 'Biliardi',
    formula: '(<i>s</i>, cos φ) ↦ (<i>s</i>′, cos φ′)',
    blurb: 'Ellisse, stadio, fungo, L, Sinai: la forma del tavolo decide il destino.',
    open: true,
    draw: drawStadium,
  },
  {
    id: 'henon',
    title: 'Hénon–Heiles',
    formula: '<i>V</i> = (<i>x</i><sup>2</sup> + <i>y</i><sup>2</sup>)/2 + <i>x</i><sup>2</sup><i>y</i> − <i>y</i><sup>3</sup>/3',
    blurb: 'Dalle stelle di una galassia al caos, fino alla soglia di fuga.',
    open: true,
    draw: drawHenon,
  },
  {
    id: 'doppio',
    title: 'Pendolo doppio',
    formula: '(θ<sub>1</sub>, θ<sub>2</sub>) ↦ <i>t</i> del primo giro',
    blurb: 'Una mappa frattale: ogni punto è un pendolo, il colore il suo destino.',
    open: true,
    draw: () => 'assets/covers/pendolo-doppio.png',
  },
  {
    id: 'kapitza',
    title: 'Pendolo di Kapitza',
    formula: 'ℓ θ″ = (<i>g</i> − <i>aω</i><sup>2</sup> cos <i>ωt</i>) sin θ',
    blurb: 'Vibrare in fretta per restare in piedi.',
    open: true,
    draw: drawKapitza,
  },
  {
    id: 'attrattori',
    title: 'Attrattori strani',
    formula: 'Lorenz · Thomas · Aizawa',
    blurb: '150 punti vicinissimi, stirati e ripiegati per sempre.',
    open: true,
    draw: drawLorenz,
  },
  {
    id: 'trottola',
    title: 'Effetto Džanibekov',
    formula: '<i>Ṁ</i> = <i>M</i> × ω',
    blurb: 'La maniglia che si capovolge da sola.',
    open: true,
    draw: () => 'assets/covers/trottola.png',
  },
];

/** Le opere della sala di meccanica celeste. */
export const CELESTIAL = [
  {
    id: 'otto',
    title: 'Figura a otto',
    formula: 'tre masse, una sola curva',
    blurb: 'La coreografia di Moore, Chenciner e Montgomery.',
    open: true,
    draw: drawEight,
  },
  {
    id: 'burrau',
    title: 'Triangolo di Burrau',
    formula: 'masse 3, 4, 5',
    blurb: 'Partono ferme: una di loro non resterà.',
    open: true,
    draw: drawBurrau,
  },
  {
    id: 'lagrange',
    title: 'Punti di Lagrange',
    formula: 'L<sub>1</sub> … L<sub>5</sub>',
    blurb: 'Cinque parcheggi nello spazio, e solo due possono essere stabili.',
    open: true,
    draw: drawLagrange,
  },
  {
    id: 'alfa',
    title: 'α Centauri',
    formula: '<i>a</i><sub>out</sub> ≫ <i>a</i><sub>in</sub>',
    blurb: 'Tre soli veri: perché non sono caotici, e quando lo diventerebbero.',
    open: true,
    draw: drawAlpha,
  },
  {
    id: 'kozai',
    title: 'Kozai–Lidov',
    formula: '<i>e</i> ⇄ <i>i</i>',
    blurb: 'Oltre i 39°, un cerchio diventa un ago e torna cerchio.',
    open: true,
    draw: drawKozai,
  },
  {
    id: 'espulsione',
    title: 'Tempo di espulsione',
    formula: '(<i>x, y</i>) ↦ <i>t</i>',
    blurb: 'Tutti i triangoli in un colpo: quanto dura ciascuno.',
    open: true,
    draw: () => 'assets/covers/espulsione.png',
  },
];

/** Le opere della sala di meccanica statistica. */
export const STATISTICAL = [
  {
    id: 'incendio',
    title: 'L’incendio nel bosco',
    formula: '<i>p<sub>c</sub></i> ≈ 0,5927',
    blurb: 'Un albero in più, e il fuoco attraversa tutto.',
    open: true,
    draw: drawFire,
  },
  {
    id: 'contagio',
    title: 'Il contagio',
    formula: '<i>R</i> &gt; 1 oppure &lt; 1',
    blurb: 'Appiattire la curva, e quanti vaccini servono.',
    open: true,
    draw: drawEpidemic,
  },
  {
    id: 'fput',
    title: 'Fermi–Pasta–Ulam',
    formula: '<i>r</i> + α<i>r</i><sup>2</sup> + β<i>r</i><sup>3</sup>',
    blurb: 'L’energia che doveva sparpagliarsi, e invece torna.',
    open: true,
    draw: drawFput,
  },
  {
    id: 'solitoni',
    title: 'Solitoni di KdV',
    formula: '<i>u<sub>t</sub></i> + 6<i>uu<sub>x</sub></i> + <i>u<sub>xxx</sub></i> = 0',
    blurb: 'Due onde si urtano e ne escono identiche, solo un po’ spostate.',
    open: true,
    draw: drawSolitons,
  },
  {
    id: 'browniano',
    title: 'Moto browniano',
    formula: '⟨<i>r</i><sup>2</sup>⟩ → 4<i>Dt</i>',
    blurb: 'Un granello spinto da urti che non si vedono.',
    open: true,
    draw: drawBrownian,
  },
  {
    id: 'reazione',
    title: 'Reazione e diffusione',
    formula: '<i>U</i> + 2<i>V</i> → 3<i>V</i>',
    blurb: 'Coralli, cellule e labirinti che crescono sotto il dito.',
    open: true,
    draw: () => 'assets/covers/reazione.png',
  },
];

/** Le opere della sala dei fluidi. */
export const FLUIDS = [
  {
    id: 'stagno',
    title: 'Due sassi nello stagno',
    formula: '<i>u</i> = <i>u</i><sub>1</sub> + <i>u</i><sub>2</sub>',
    blurb: 'Onda più onda, e in certi punti non si muove niente.',
    open: true,
    draw: drawWaves,
  },
  {
    id: 'vortici',
    title: 'La danza dei vortici',
    formula: 'Γ<sub>k</sub> <i>ż<sub>k</sub></i> = <i>J</i> ∇<sub>k</sub><i>H</i>',
    blurb: 'Gorghi che si rincorrono, si scavalcano e mescolano l’inchiostro.',
    open: true,
    draw: drawVortices,
  },
  {
    id: 'destini',
    title: 'Calore e onde',
    formula: '<i>u<sub>t</sub></i> = <i>u<sub>xx</sub></i> · <i>u<sub>tt</sub></i> = <i>u<sub>xx</sub></i>',
    blurb: 'Lo stesso disegno, due destini: uno si può riavvolgere, l’altro no.',
    open: true,
    draw: drawHeatWave,
  },
  {
    id: 'scia',
    title: 'Scia di von Kármán',
    formula: 'Re = <i>UD</i>/ν',
    blurb: 'Dietro un ostacolo, vortici che si staccano a turno.',
    open: true,
    draw: () => 'assets/covers/scia.png',
  },
  {
    id: 'doppler',
    title: 'Doppler e cono di Mach',
    formula: 'sin μ = <i>c</i>/<i>v</i>',
    blurb: 'La sirena che cambia nota, e cosa succede oltre il muro del suono.',
    open: true,
    draw: drawDoppler,
  },
];

/** Le opere della sala di geometria e frattali. */
export const FRACTALS = [
  {
    id: 'pettine',
    title: 'Pettinare il mondo',
    formula: 'Σ indici = 2',
    blurb: 'Sulla Terra c’è sempre un posto senza vento. E due antipodi con lo stesso tempo.',
    open: true,
    draw: drawHairyBall,
  },
  {
    id: 'ipercubo',
    title: 'La quarta dimensione',
    formula: '16 vertici · 32 spigoli',
    blurb: 'Costruisci un ipercubo e guardalo attraversare il nostro spazio.',
    open: true,
    draw: drawHypercube,
  },
  {
    id: 'newton',
    title: 'Dove portano le tangenti',
    formula: '<i>z</i> ↦ <i>z</i> − <i>p</i>/<i>p</i>′',
    blurb: 'Un modo per risolvere le equazioni che, dove è incerto, disegna un merletto.',
    open: true,
    draw: drawNewton,
  },
  {
    id: 'passi',
    title: 'Un passo alla volta',
    formula: 'Koch · Sierpiński · Cantor',
    blurb: 'La stessa mossa ripetuta, fino al limite.',
    open: true,
    draw: drawFractals,
  },
  {
    id: 'caos',
    title: 'Gioco del caos',
    formula: '<i>x</i> ↦ <i>f<sub>i</sub></i>(<i>x</i>), <i>i</i> a caso',
    blurb: 'Salti tirati a sorte che disegnano sempre la stessa figura.',
    open: true,
    draw: drawFern,
  },
  {
    id: 'julia',
    title: 'Mandelbrot e Julia',
    formula: '<i>z</i> ↦ <i>z</i><sup>2</sup> + <i>c</i>',
    blurb: 'Trascina un punto e cambia un intero frattale.',
    open: true,
    draw: () => 'assets/covers/julia.png',
  },
  {
    id: 'hopf',
    title: 'Fibrazione di Hopf',
    formula: 'S<sup>1</sup> → S<sup>3</sup> → S<sup>2</sup>',
    blurb: 'La sfera a quattro dimensioni fatta di anelli intrecciati.',
    open: true,
    draw: () => 'assets/covers/hopf.png',
  },
  {
    id: 'iperbolico',
    title: 'Più spazio',
    formula: '<i>ds</i> = 2|<i>dz</i>| / (1 − |<i>z</i>|<sup>2</sup>)',
    blurb: 'Il disco di Poincaré: si cammina fra infinite piastrelle a sette lati.',
    open: true,
    draw: drawHyperbolic,
  },
  {
    id: 'parati',
    title: 'Carta da parati',
    formula: '17 gruppi',
    blurb: 'Disegni un segno e si ripete: i modi possibili sono esattamente diciassette.',
    open: true,
    draw: drawWallpaper,
  },
];

/** Le opere della sala di matematica computazionale. */
export const COMPUTING = [
  { id: 'vita', title: 'Il gioco della vita', formula: 'tre regole', blurb: 'Disegna cellule e guarda cosa combinano.', open: true, draw: drawLife },
  { id: 'matrice', title: 'Un’immagine è una matrice', formula: '<i>A</i> = (<i>a<sub>ij</sub></i>)', blurb: 'Disegna col dito e guarda i numeri.', open: true, draw: drawPixels },
  { id: 'filtri', title: 'Filtri', formula: '<i>b</i> = <i>k</i> ∗ <i>a</i>', blurb: 'Nove pesi per sfocare, affilare, trovare i contorni.', open: true, draw: () => 'assets/covers/filtri.png' },
  { id: 'svd', title: 'Compressione con la SVD', formula: '<i>A</i> ≈ Σ σ<sub><i>r</i></sub> <i>u<sub>r</sub> v<sub>r</sub></i><sup>T</sup>', blurb: 'La stessa casa con pochi strati.', open: true, draw: () => 'assets/covers/svd.png' },
  { id: 'jpeg', title: 'Come funziona il JPEG', formula: 'DCT · quantizzazione', blurb: 'Blocchi 8 × 8, onde e arrotondamenti.', open: true, draw: () => 'assets/covers/jpeg.png' },
];

/** Le opere della sala «Meccanica quantistica». */
export const QUANTUM = [
  {
    id: 'schrodinger',
    title: 'Pacchetto d’onda',
    formula: '<i>i ∂<sub>t</sub>ψ</i> = <i>Hψ</i>',
    blurb: 'Tunnel e doppia fenditura, con muri disegnati da te.',
    open: true,
    draw: () => 'assets/covers/schrodinger.png',
  },
];

/** Le opere della sala «Analisi di Fourier». */
export const FOURIER = [
  {
    id: 'epicicli',
    title: 'Epicicli di Fourier',
    formula: '<i>z</i>(<i>t</i>) = Σ <i>c<sub>k</sub></i> e<sup>2π<i>ikt</i></sup>',
    blurb: 'Disegna una curva: la rifanno dei cerchi.',
    open: true,
    draw: () => 'assets/covers/epicicli.png',
  },
];

/** Le opere della sala «Grandi idee». */
export const IDEAS = [
  {
    id: 'rose',
    title: 'Fiori con una formula',
    formula: '<i>r</i> = cos(<i>kθ</i>)',
    blurb: 'Petali in coordinate polari, e il fiore che disegna Venere.',
    open: true,
    draw: drawMaurer,
  },
  {
    id: 'girasole',
    title: 'Il girasole',
    formula: '137,5° · 8, 13, 21, 34…',
    blurb: 'Di quanto deve girare una pianta fra un seme e l’altro?',
    open: true,
    draw: drawSunflower,
  },
  {
    id: 'azione',
    title: 'La strada che la natura sceglie',
    formula: '<i>S</i> = ∫ (<i>T</i> − <i>V</i>) d<i>t</i>',
    blurb: 'Un tiro a canestro e il principio di minima azione.',
    open: true,
    draw: () => 'assets/covers/azione.png',
  },
  {
    id: 'radici',
    title: 'Il frattale delle radici',
    formula: '±1 ± <i>x</i> ± <i>x</i><sup>2</sup> ± … = 0',
    blurb: 'Equazioni con soli +1 e −1: le soluzioni disegnano merletti.',
    open: true,
    draw: () => 'assets/covers/radici.png',
  },
  {
    id: 'collega',
    title: 'Collega A–A, B–B, C–C',
    formula: 'φ⁻¹(segmenti)',
    blurb: 'Tre linee che non si toccano: sembra impossibile, finché non stiri il piano',
    open: true,
    draw: () => 'assets/covers/collega.png',
  },
  {
    id: 'riemann',
    title: 'La musica dei primi',
    formula: 'ψ(x) = x − Σ x^ρ/ρ − …',
    blurb: 'La scala dei numeri primi ricostruita con le onde degli zeri di ζ: l’ipotesi di Riemann, vista',
    open: true,
    draw: () => 'assets/covers/riemann.png',
  },
  {
    id: 'rotta',
    title: 'La rotta per New York',
    formula: '<i>ds</i><sup>2</sup> = <i>dφ</i><sup>2</sup> + cos<sup>2</sup><i>φ</i> <i>dλ</i><sup>2</sup>',
    blurb: 'Perché l’aereo va verso nord: la strada più breve non è quella dritta sulla carta.',
    open: true,
    draw: drawRoute,
  },
  {
    id: 'dodici',
    title: 'Perché dodici tasti?',
    formula: '(3/2)<sup>12</sup> ≈ 2<sup>7</sup>',
    blurb: 'La spirale delle quinte non si chiude mai. Si vede, e si sente.',
    open: true,
    draw: drawFifths,
  },
  {
    id: 'leopardo',
    title: 'Le macchie del leopardo',
    formula: '<i>u<sub>t</sub></i> = Δ<i>u</i> + γ<i>f</i>(<i>u</i>, <i>v</i>)',
    blurb: 'Macchie sul dorso, anelli in punta alla coda: la stessa equazione, pelli diverse.',
    open: true,
    draw: drawLeopard,
  },
];

/** Le opere della sala «L’universo». */
export const UNIVERSE = [
  {
    id: 'buconero',
    title: 'Il buco nero',
    formula: 'u″ + u = 3Mu²',
    blurb: 'Accendi la gravità e guarda la luce piegarsi: l’anello si solleva sopra l’ombra',
    open: true,
    draw: () => 'assets/covers/buconero.png',
  },
  {
    id: 'ragnatela',
    title: 'La ragnatela cosmica',
    formula: 'x = q + D ψ(q)',
    blurb: 'Materia quasi uniforme che, andando dritta, diventa filamenti e nodi',
    open: true,
    draw: () => 'assets/covers/ragnatela.png',
  },
];
