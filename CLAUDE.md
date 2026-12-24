# Mathgallery di Simo

Museo matematico interattivo. Sito statico senza compilazione, pubblicato con GitHub Pages dal
ramo `main`. Si usa soprattutto dall'iPhone (app sulla schermata Home) e dal Mac.

## Nuove feature

Quando Simo chiede di implementare nuove feature, apri `TODO.md` e segui la procedura scritta lì:
si implementa ciò che è elencato e si **cancella** ogni voce solo dopo averla verificata.

## Pubblicazione

Simo vuole che le modifiche vadano su `main` subito, senza chiedere conferma, una volta passati i
controlli qui sotto. Anche a metà lavoro: ogni volta che una parte è finita e verificata si pubblica,
senza aspettare la fine dell’intera richiesta.

A ogni pubblicazione su `main` si aumenta di uno `VERSION` in `src/version.js` (il «v…» in fondo
alla home).

## Controlli

- `node --test tests/*.test.mjs`
- prova nel browser (`python3 -m http.server`), a misura di telefono e di Mac, senza errori in console

## Vincoli

- Un solo contesto WebGL in tutta l'app. Le sale 2D usano Canvas 2D; una sala che abbia bisogno
  della GPU riusa `Renderer.canvas`.
- Niente `pow()` nello shader per le potenze intere.
- Testi in italiano; la matematica mostrata deve essere corretta (vedi sezione B di `TODO.md`).

## Aggiungere una sala

1. Una voce in `src/museum/registry.js`: `id`, `title`, `blurb`, `open: true`, `route`, `cover`.
2. Una cartella `src/<sala>/` con un modulo di vista che esponga `show()` e `hide()` e fermi ogni
   ciclo di animazione quando è nascosto.
3. Un ramo in `route()` (`src/app.js`) e la relativa `<section>` in `index.html`.

Per le opere dei sistemi dinamici basta estendere `Lab` (`src/dynamics/lab.js`), che costruisce la
sezione da sé, e aggiungerla a `works` in `src/app.js`.
