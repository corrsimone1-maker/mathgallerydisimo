# Mathgallery di Simo

Un museo interattivo di forme matematiche. Sito statico, nessuna compilazione. Sale aperte:

- **Sistemi dinamici**: mappa standard, gatto di Arnold, Hénon–Heiles, pendolo doppio, pendolo di Kapitza, attrattori strani,
  trottola di Eulero (effetto Džanibekov e costruzione di Poinsot);
- **Curve e superfici**: curve piane in Canvas 2D, superfici disegnate pixel per pixel con ray marching implicito in WebGL1;
- **Biliardi**: cinque tavoli con la mappa di Birkhoff;
- **Meccanica celeste**: problema dei tre corpi;
- **Meccanica statistica**: Fermi–Pasta–Ulam–Tsingou, solitoni di KdV, moto browniano, reazione–diffusione di Gray–Scott;
- **Fluidi e onde**: scia di von Kármán, Doppler e cono di Mach;
- **Geometria e frattali**: Koch, Sierpiński, Cantor, gioco del caos, Mandelbrot e Julia, fibrazione di Hopf;
- **Matematica computazionale**: immagini come matrici, filtri, SVD, JPEG;
- **Meccanica quantistica**: pacchetto d’onda di Schrödinger in due dimensioni;
- **Analisi di Fourier**: epicicli che ricostruiscono un disegno;
- **Grandi idee**: minima azione, il frattale delle radici di ±1, collegare A–A, B–B, C–C stirando il piano,
  la scala dei primi ricostruita dagli zeri di ζ;
- **L’universo**: la luce attorno a un buco nero, la ragnatela cosmica.

Distribuite fra le sale, le opere «da raccontare»: il girasole e l’angolo aureo, i fiori in coordinate polari e
di Venere, il frattale di Newton, la mappa logistica, l’ipercubo, la palla pelosa, il gioco della vita,
l’incendio (percolazione), il contagio, l’interferenza.

## Provarlo in locale

```bash
python3 -m http.server 8000
# poi apri http://localhost:8000
```

Serve un server: aprendo `index.html` da file i moduli ES non si caricano.

## Pubblicarlo con GitHub Pages

Settings → Pages → *Deploy from a branch* → `main`, cartella `/ (root)`.
Il sito sarà su `https://corrsimone1-maker.github.io/mathgallerydisimo/`.

## Struttura

| File | Cosa fa |
| --- | --- |
| `index.html`, `styles/main.css` | pagina e stile |
| `src/app.js` | navigazione, gallerie, miniature |
| `src/ui/coverflow.js` | galleria orizzontale in prospettiva |
| `src/museum/` | il portone (con la tassellazione del disco di Poincaré), registro delle sale, copertine, animazione all’ingresso (`passage.js`) |
| `src/dynamics/` | mappa standard e gatto di Arnold: matematica e viste |
| `src/dynamics/lab.js` | ossatura comune delle opere dinamiche |
| `src/celestial/` | tre corpi: integratore (`nbody.js`), vista comune (`orbit-lab.js`) e opere |
| `src/dynamics/{henon,flip,kapitza,attractors}*.js` | matematica e viste delle quattro opere |
| `src/statmech/` | catena FPUT, due solitoni e Zabusky–Kruskal, disco browniano nel gas: matematica e viste |
| `src/fluids/` | Boltzmann su reticolo (D2Q9) e Doppler: matematica e viste |
| `src/fractals/` | funzioni iterate, gioco del caos, Mandelbrot e Julia, fibrazione di Hopf |
| `src/tops/` | trottola di Eulero: equazioni, quaternioni, polodie |
| `src/patterns/` | reazione–diffusione di Gray–Scott |
| `src/quantum/` | Schrödinger 2D con split-step e FFT |
| `src/fourier/` | coefficienti di Fourier ed epicicli |
| `src/nature/` | girasole, rose, Newton, mappa logistica, ipercubo, sfera, vita, incendio, onde, contagio, vortici, calore, geodetiche, piano iperbolico, quinte, carta da parati, leopardo: matematica e viste |
| `src/ideas/` | grandi idee: minima azione, radici di Littlewood, deformazioni del piano, zeri di ζ |
| `src/universe/` | geodetiche di Schwarzschild e cielo, approssimazione di Zel’dovich |
| `src/ui/raster.js` | campi scalari su canvas e trascinamento |
| `src/ui/painting.js` | immagini che si affinano a blocchi mentre si calcolano |
| `src/computing/` | immagini come matrici: filtri, SVD, DCT e Haar |
| `src/curves/` | curve piane: catalogo, tracciamento, vista e bitangenti |
| `src/billiards/` | tavoli, urti in forma chiusa, mappa di Birkhoff e schede |
| `src/ui/no-zoom.js` | blocca lo zoom della pagina |
| `src/ui/share.js`, `src/version.js` | «Condividi» e numero di versione in fondo alla home |
| `src/surfaces/parser.js` | equazione → albero → derivate esatte → GLSL, JS, formula |
| `src/surfaces/dataset.js` | catalogo delle superfici e schede |
| `src/surfaces/geometry.js` | rette in forma esatta, ricerca numerica dei nodi |
| `src/surfaces/renderer.js` | ray marcher |
| `src/surfaces/studio.js` | vista 3D, gesti, controlli, calcolatore |
| `src/surfaces/keypad.js` | tastierino per le equazioni |
| `tests/*.test.mjs` | controlli matematici: `node --test tests/*.test.mjs` |

## Aggiungere una superficie

Una voce in `SURFACES` (`src/surfaces/dataset.js`), con `category` uguale a una delle sezioni di
`CATEGORIES` (per grado, più «Non algebriche»): basta l'equazione, lo shader e le derivate si
generano da soli. Se dichiari rette o punti singolari, i test verificano che stiano davvero sulla
superficie.

## Limiti noti

- Il ray marching cattura i **cambi di segno** di `F`: zeri di molteplicità pari, curve e punti
  reali isolati non compaiono da soli (nel catalogo sono aggiunti a parte).
- Vicino a singolarità molto sottili può mancare qualche pixel.

Caratteri: Marcellus, EB Garamond, STIX Two Text (SIL Open Font License, vedi
`assets/fonts/LICENSES.txt`). Le cose da fare sono in [TODO.md](TODO.md).
