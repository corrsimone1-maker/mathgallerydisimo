# Roadmap

## Come si aggiunge una sala

1. Una voce in `src/museum/registry.js`: `id`, `title`, `blurb`, `open: true`, `route`, `cover`.
2. Una cartella `src/<sala>/` con un modulo di vista che esponga `show()` e `hide()` e fermi ogni
   ciclo di animazione quando è nascosto.
3. Un ramo in `route()` (`src/app.js`) e la relativa `<section>` in `index.html`.

Vincolo da rispettare: **un solo contesto WebGL** in tutta l'app. Le sale 2D usano Canvas 2D;
una sala che abbia bisogno della GPU riusa `Renderer.canvas` e il suo contesto.

Le sale qui sotto sono **solo progettate**: nel museo compaiono chiuse, con copertine statiche.

## Sistemi dinamici

### Teoria KAM e curve di Moser
- Mappa standard `p' = p + K sin θ`, `θ' = θ + p'` (mod 2π), con slider `K` e condizioni iniziali
  scelte toccando il ritratto di fase.
- Contenuto: teorema twist di Moser (1962), numero di rotazione, condizione diofantea, rottura
  dell'ultima curva invariante rotazionale (numero di rotazione aureo) a `K ≈ 0.971635`
  (J. M. Greene, *J. Math. Phys.* 20, 1979).
- Architettura: iterazione in un Web Worker, accumulo su un canvas 2D; stima numerica del numero
  di rotazione e criterio dei residui di Greene sulle orbite periodiche approssimanti.

### Mappa del gatto di Arnold
- `A = [[2,1],[1,1]]` su 𝕋²: iperbolicità, direzioni stabile e instabile, mescolamento.
- I punti periodici sono esattamente i punti a coordinate razionali; sul reticolo `N × N` il
  periodo è al più `3N` (Dyson e Falk, *Amer. Math. Monthly* 99, 1992).
- Architettura: permutazione di pixel su `ImageData`, più la vista continua di un quadratino che
  si stira lungo la direzione instabile.

### Idee ulteriori
- **Pendolo di Kapitza**: sezione di Poincaré al variare di ampiezza e frequenza del forzante,
  soglia di stabilità della posizione rovesciata e tori invarianti attorno a essa.
- Biliardi (ellittico integrabile contro stadio di Bunimovich).

## Meccanica statistica e termodinamica

### Diavoletto di Maxwell
- Gas di dischi in due camere, porta comandata a mano o da una regola.
- Grafici di temperatura ed entropia; bilancio informativo secondo Landauer e Bennett: cancellare
  un bit costa almeno `k_B T ln 2`.
- Architettura: dinamica a eventi (urti elastici) in un Web Worker, disegno su canvas 2D.

## Superfici algebriche, possibili estensioni
- Cerchi di Villarceau sul toro.
- Rette di una cubica liscia generica calcolate numericamente.
- Esportazione dell'immagine corrente.
