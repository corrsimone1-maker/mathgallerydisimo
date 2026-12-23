# Cose da fare

Questo è l'unico elenco di ciò che manca. **Chi implementa cancella da qui.**

## Come si usa

1. Quando Simo chiede di implementare nuove feature, si parte da questo file.
2. Se non dice quali, prima la sezione A, poi i blocchi della sezione C; si dichiara prima cosa si farà.
3. Una voce si cancella solo quando è implementata **e verificata** (test e prova nel browser).
   Se è fatta a metà, la si riscrive lasciando solo ciò che manca.
4. Le nuove richieste di Simo si aggiungono qui.

## A. Modifiche richieste all'app (priorità)

- **Icona nuova.** Quella attuale è brutta e confusa. La vuole «da museo», non basata sulle
  superfici algebriche (saranno solo una delle sale).
- **Home molto più elegante.** Ora sembra un po' cheap: forse le scritte, i tasti o il colore.
  La vuole «mega gasing». Non è obbligatorio usare il verde petrolio ovunque (e quello attuale
  sembra più un verde acqua).
- **Tutto più elegante e premium**, in generale: qualcosa non lo convince. Conviene proporre
  un paio di direzioni visive da confrontare prima di rifare tutto.
- **Tastierino per le equazioni**, come quello di GeoGebra, apribile con un tasto quando si scrive
  o si modifica un'equazione.
- **Equazioni generiche in galleria**: per esempio x²/a² + y²/b² + z²/c² = 1 invece dei numeri,
  anche se la figura è disegnata con valori particolari. Vale per tutte le superfici.
  (Nota: oggi il parser accetta un solo parametro; per muovere a, b, c ne servono più d'uno.)
- **Galleria divisa in sezioni**: accanto a «Calcolatore libero» una card per le quadriche, una
  per le cubiche, ecc.; cliccando si apre la galleria di quella sezione. Ciò che non è
  catalogabile va in una sezione a parte.
- **Esempi del calcolatore** (Cuore di Taubin, Giroide, Con un polo, Tanglecube): Simo non capiva
  perché compaiano lì e non in galleria. Sono solo equazioni di prova. Dar loro una card nella
  sezione adatta e, nel calcolatore, intitolare i tasti «Esempi». «Con un polo» è la stessa
  superficie della «Cubica delle tangenti» (z = (x+y)/(xy−1) equivale a x+y+z = xyz).
  Il giroide non è algebrico.
- **Qualità delle superfici**: per alcuni valori di c è tutto liscio, per altri sgrana.
  Da riprodurre e diagnosticare. Cause possibili (non verificate): risoluzione ridotta mentre si
  muove un cursore, ray marching vicino ai punti singolari, tetto alla risoluzione da fermi.
- **Curve in galleria**, non solo superfici.

## B. Correzioni alla lista, da rispettare quando si implementa

Il testo della sezione C è quello di Simo, lasciato com'è. In questi punti va corretto:

- **Bottiglia magnetica:** sfuggono le particelle con angolo di pitch **sotto** la soglia del cono
  di perdita (sin²α < B_min/B_max, con α misurato dove il campo è minimo), non sopra.
- **Catenoide e dischi di Goldschmidt:** per d/R ≳ 1,055 sono i **due dischi** ad avere area minore;
  la catenoide resta solo un minimo locale, fino a d/R ≈ 1,3255.
- **Figure di Chladni:** il Laplaciano descrive le membrane. Una piastra libera (Kirchhoff–Love)
  obbedisce al bilaplaciano Δ²; le combinazioni di coseni sono un'approssimazione.
- **Stadio di Bunimovich:** caos senza pareti **dispersive** (i semicerchi sono focalizzanti).
- **Curva di Gosper:** riempie l'«isola di Gosper», regione dal bordo frattale, non un quadrato.
- **Superficie di Costa:** non è solo immersa, è propriamente embedded (senza autointersezioni).

Avvertenze di implementazione:

- α Centauri: il criterio di Mardling–Aarseth riguarda r_p,out / a_in (qui la soglia è circa 3,9),
  quindi con e_out = 0,5 la soglia in a_out / a_in è circa 8.
- Scia di von Kármán: *Stable Fluids* è molto dissipativo e il distacco dei vortici potrebbe non
  comparire; valutare lattice Boltzmann (ipotesi da verificare).

## C. Nuove sale e attività (lista di Simo)

## Idee per Ampliare la Galleria Matematica

### Principio Trasversale: la "Scheda dell'Attività"
**Ogni** simulazione, grafo, gioco o indovinello deve includere una **scheda dedicata a scomparsa** pensata per incuriosire e far appassionare il visitatore, articolata su tre livelli brevi:
1. **La sfida / il gancio:** cos'è l'attività, come si gioca o si tocca e perché sorprende (es. "prova a battere il PC", "guarda un sistema ordinato spezzarsi").
2. **Il trucco / la strategia (o l'idea chiave):** svelata con un toggle *"Mostra il trucco"* nei giochi e negli enigmi (es. nim-sum in Nim, invariante di parità in Touch the Magic, cicli di permutazione nei 100 prigionieri), oppure subito visibile nelle simulazioni fisiche/dinamiche.
3. **Sotto il cofano (livello rigoroso):** la definizione/teorema esatto e i riferimenti chiave per chi vuole approfondire.

---

### 1. Biliardi Dinamici
*Vista doppia sincronizzata: tavolo fisico + **mappa di Birkhoff** $(s, \cos\varphi)$ (preserva l'area $\mathrm{d}s\,\mathrm{d}(\cos\varphi)$).*
- **Biliardo ellittico (integrabile):** fasci di raggi, caustiche confocali ellittiche/iperboliche, separatrice per i fuochi e cambio di segno del prodotto dei momenti angolari $M_1 M_2$ rispetto ai fuochi.
  - *Scheda:* perché la forma del tavolo decide se una traiettoria è "prevedibile per sempre" — richiamo alla **congettura di Birkhoff**.
- **Stadio di Bunimovich (caotico per *defocusing*):** lancio simultaneo di 30 particelle sfalsate di $10^{-4}$ con sfumature di colore.
  - *Scheda:* come si genera caos puro **senza** pareti curve convesse (dispersione ritardata dopo il passaggio per il fuoco).
- **Fungo di Bunimovich (spazio delle fasi misto):** semicerchio sopra un rettangolo.
  - *Scheda:* la frontiera "tagliata col bisturi" nella mappa di Birkhoff tra orbite regolari intrappolate nel cappello e mare ergodico nel gambo.
- **Biliardo a L + *unfolding*:** riflessione del tavolo a ogni rimbalzo.
  - *Scheda:* perché un percorso spezzato apparentemente complicato è in realtà una **retta** su una superficie di traslazione di genere 2 (unica singolarità conica di angolo $6\pi$ sullo spigolo rientrante).
- **Biliardo di Sinai:** toro piatto $\mathbb{T}^2$ con disco centrale dispersivo.
  - *Scheda:* il ponte storico tra biliardi caotici e gas di sfere dure in meccanica statistica.

### 2. Sistemi Dinamici & Hamiltoniani
- **Teoria KAM & Curva di Moser:** teorema *twist* di Moser e sopravvivenza/rottura delle curve invarianti al crescere della perturbazione.
  - *Scheda:* perché i moti quasi-periodici non crollano al minimo disturbo — il ruolo dei numeri "più irrazionali" (sezione aurea).
- **Mappa standard di Chirikov–Taylor** ($p' = p + K\sin q,\; q' = q + p' \pmod{2\pi}$): isole risonanti di Poincaré–Birkhoff e soglia critica di Greene per l'ultimo toro aureo ($K_c \approx 0.971635$).
  - *Scheda:* come leggere una sezione di Poincaré e riconoscere il momento in cui si apre la "porta" al caos globale.
- **Mappa del gatto di Arnold** su $\mathbb{T}^2$: azione iperbolica, stiramento/ripiegamento, mescolamento e periodicità razionale su griglie discrete $N \times N$ (con immagine/pattern personalizzabile).
  - *Scheda:* perché un'immagine distrutta in 2 mosse torna miracolosamente intera dopo un numero finito di iterazioni su una griglia discreta.
- **Sistema di Hénon–Heiles:** $V(x,y) = \frac{1}{2}(x^2+y^2) + x^2y - \frac{1}{3}y^3$, slider sull'energia da $E=0$ alla soglia di fuga $E = 1/6$ + sezione di Poincaré a $x = 0$.
  - *Scheda:* nato per modellare il moto delle stelle in una galassia — dal moto ordinato alla fuga oltre i tre punti di sella.
- **Mappa del *flip time* del pendolo doppio:** quadro frattale su $(\theta_1, \theta_2)$ colorato per tempo al primo giro completo; tocchi un pixel e parte il pendolo corrispondente.
  - *Scheda:* cosa significa davvero sensibilità alle condizioni iniziali guardando due pixel adiacenti con destini opposti.
- **Pendolo di Kapitza** (inverso forzato verticalmente): stabilizzazione dinamica, potenziale efficace mediato e zone di risonanza parametrica (equazione di Mathieu).
  - *Scheda:* come una vibrazione verticale veloce trasforma un equilibrio instabile in una buca di potenziale stabile.
- **Attrattori strani 3D** (Lorenz, Thomas, Aizawa): rilascio di una nuvola di 150 punti vicini.
  - *Scheda:* dimensione frattale e dinamica di stiramento + ripiegamento nel caos deterministico.

### 3. Problema dei 3 Corpi (3BP) & Meccanica Celeste
- **Sistema α Centauri + Proxima Centauri (gerarchico reale):**
  - Binaria stretta $\alpha$ Centauri A ($\sim 1.1\,M_\odot$) e B ($\sim 0.9\,M_\odot$) con $a_{\text{in}} \approx 23.4\text{ UA}$, $e_{\text{in}} \approx 0.52$, $P_{\text{in}} \approx 80$ anni; Proxima ($\sim 0.12\,M_\odot$) orbita il baricentro A+B con $a_{\text{out}} \approx 8\,700\text{ UA}$, $e_{\text{out}} \approx 0.50$, $P_{\text{out}} \approx 550\,000$ anni (rapporto $a_{\text{out}}/a_{\text{in}} \approx 372$, al periastro $r_{p,\text{out}}/a_{\text{in}} \approx 186$; legame gravitazionale confermato da Kervella et al., 2017).
  - **Soluzione visiva:** **inset zoomato** su A–B sincronizzato con la vista esterna + **slider sulla distanza di Proxima** ($a_{\text{out}}/a_{\text{in}}$): si parte dal sistema reale stabile e la si avvicina finché oltrepassa il criterio di stabilità gerarchica di **Mardling–Aarseth (2001)** (ordine di poche unità per masse/eccentricità comparabili) e scoppia il caos fino all'espulsione.
  - *Scheda:* perché la premessa caotica di *Trisolaris* non descrive la vera Alpha Centauri (nella realtà sul lungo periodo pesano più le maree galattiche e i passaggi stellari che il termine quadrupolare di A+B).
- **Coreografia a 8** (Moore 1993; Chenciner–Montgomery 2000): tre masse uguali che si rincorrono sulla stessa curva $\infty$ (con minuscola isola di stabilità ellittica nei dintorni).
- **Triangolo pitagorico di Burrau** (masse $3, 4, 5$ ferme ai vertici di un triangolo $3\text{--}4\text{--}5$; Szebehely & Peters 1967): incontri ravvicinati fino all'espulsione definitiva della massa $3$ *(richiede timestep adattivo o regolarizzazione tipo Levi-Civita)*.
- **Problema ristretto circolare (CR3BP) & Punti di Lagrange $L_1,\dots,L_5$:** curve di zero velocità di Hill e stabilità lineare di $L_4, L_5$ regolata dal **criterio di Routh** $\mu < \mu_R = \frac{1}{2}\!\left(1 - \sqrt{23/27}\right) \approx 0.03852$ (Sole–Giove $\mu \approx 9.5\times 10^{-4}$, Terra–Luna $\mu \approx 0.0122$).
- **Oscillazioni di Kozai–Lidov:** orbita esterna inclinata oltre $i_0 \gtrsim 39.23^\circ$ ($\cos^2 i_0 < 3/5$, limite di quadrupolo con orbita interna circolare) con scambio periodico tra eccentricità e inclinazione.
- **Mappa del tempo di espulsione:** mappa frattale stile *flip time* che separa isole stabili da regioni di rapida espulsione.

### 4. Trottole Matematiche & Meccanica Classica
- **Trottola di Eulero (caso libero, $I_1 < I_2 < I_3$) & Effetto Dzhanibekov:**
  - Corpo rigido a T (o parallelepipedo) in rotazione libera retto dalle equazioni di Eulero $I_1\dot\omega_1 = (I_2 - I_3)\omega_2\omega_3$ (cicliche), con **integrali primi** $H = \frac{1}{2}\sum M_i^2/I_i = E$ e $\|\mathbf{M}\|^2 = c^2$ (Casimir su $\mathfrak{so}(3)^*$).
  - **Doppia vista sincronizzata:**
    1. **Sfera del momento angolare** $\|\mathbf{M}\| = c$ nel sistema solidale tagliata dall'ellissoide dell'energia: si vedono le *polhode*, i centri stabili su $I_1, I_3$, le selle su $I_2$ e le **4 separatrici eterocline** che causano il ribaltamento periodico di $\approx 180^\circ$ (teorema della racchetta da tennis / Dzhanibekov).
    2. **Costruzione geometrica di Poinsot:** l'ellissoide d'inerzia $\boldsymbol{\omega}\cdot I\boldsymbol{\omega} = 2E$ che rotola senza strisciare sul piano invariabile $\boldsymbol{\omega}\cdot\mathbf{M}_{\text{sp}} = 2E$, tracciando *polhode* ed *herpolhode* (soluzioni analitiche in funzioni ellittiche di Jacobi $\mathrm{sn}, \mathrm{cn}, \mathrm{dn}$ e iperboliche sulle separatrici).
  - *Scheda:* perché la geometria della sfera e dell'ellissoide rende inevitabile il "flip" spontaneo lungo l'asse intermedio — e come si risolve un sistema su $\mathfrak{so}(3)^*$.
- **Trottola di Lagrange (pesante assialsimmetrica, $I_1 = I_2 \neq I_3$):**
  - Punto fisso sull'asse di simmetria, baricentro a distanza $\ell$, gravità $\mathbf{g} = -g\mathbf{e}_z$.
  - **Integrali primi:** energia totale $E$ e momenti coniugati agli angoli ciclici $p_\varphi = M_z = I_1\dot\varphi\sin^2\theta + p_\psi\cos\theta$ e $p_\psi = M_3 = I_3(\dot\psi + \dot\varphi\cos\theta)$.
  - **Visualizzazione sincronizzata:** modello 3D della trottola + **traccia della punta dell'asse sulla sfera unitaria** + grafico del **polinomio cubico efficace** $f(u) = (\alpha - \beta u)(1 - u^2) - (a - bu)^2$ per $u = \cos\theta \in [-1, 1]$ (con $\dot u^2 = f(u)$ e velocità di precessione $\dot\varphi = \frac{a-bu}{1-u^2}$).
  - **Preset/slider dei regimi:** precessione monotona ondulata ($a/b$ esterno a $[u_1, u_2]$), **cappi/loop** ($u_1 < a/b < u_2$), **cuspidi** ($a/b = u_2$, es. rilascio da ferma in rotazione), e **trottola dormiente** verticale ($\theta = 0$) stabile sotto la condizione $I_3^2\omega_3^2 > 4 I_1 m g \ell$ (con stabilità non lineare persistente anche all'uguaglianza grazie al termine cubico $-\beta\varepsilon^3$).
  - *Scheda:* riduzione hamiltoniana a un moto 1D in $\cos\theta$, perché una trottola "sta dritta" solo sopra una soglia critica di spin, e nota rapida sulla **trottola di Kowalevski** ($I_1 = I_2 = 2I_3$, baricentro equatoriale) come terzo caso classico algebricamente integrabile.

### 5. Meccanica Quantistica, Elettromagnetismo, Relatività & Fluidi
#### Quantistica & Onde
- **Pacchetto d'onda di Schrödinger 2D:** risoluzione unitaria (*split-step* FFT o Crank–Nicolson, conserva $\|\psi\|^2 = 1$), luminosità su $|\psi|^2$ e tinta su $\arg(\psi)$; l'utente disegna barriere col dito per osservare **effetto tunnel** e **doppia fenditura**.
  - *Scheda:* come interferenza di fase e unitarietà producono i pattern tipici della meccanica quantistica.
- **Cicatrici quantistiche (*Quantum Scars*, Heller 1984) nello stadio di Bunimovich:** autofunzioni ad alta energia di $-\Delta\psi = E\psi$ precalcolate in Python e servite come texture leggere, sovrapposte alle orbite periodiche instabili classiche.
  - *Scheda:* il ponte diretto con la Sala Biliardi — perché alcune onde "ricordano" traiettorie classiche instabili invece di spalmarsi ovunque.
- **Orbitali atomici dell'idrogeno $\psi_{n,l,m}$:** ray marching volumetrico di $|\psi_{n,l,m}(r,\theta,\varphi)|^2$ con fase codificata nel colore e selettori su $(n,l,m)$.
  - *Scheda:* geometria degli armonici sferici e significato dei piani nodali.

#### Elettromagnetismo, Plasmi & Relatività
- **Specchio / Bottiglia magnetica:** moto elicoidale di una carica in un campo $\mathbf{B}$ non uniforme (fasce di Van Allen / tokamak), slider sull'angolo di *pitch*, conservazione dell'invariante adiabatico $\mu = \frac{m v_\perp^2}{2B}$ e **cono di perdita** (*loss cone*).
  - *Scheda:* come un campo magnetico senza pareti intrappola particelle — e perché sopra un certo angolo scappano producendo le aurore.
- **Lente gravitazionale di Schwarzschild:** fotoni deviati da un buco nero ($r_s = 2GM/c^2$), **sfera fotonica instabile** a $r = \frac{3}{2}r_s$ e parametro d'impatto critico dell'ombra $b_c = \frac{3\sqrt{3}}{2}r_s \approx 2.598\,r_s$.
  - *Scheda:* come la curvatura dello spaziotempo trasforma un orbita circolare di luce in una soglia tra cattura e fuga.
- **Dipolo oscillante (Hertz) & linee di campo / equipotenziali interattive:** trascini cariche col dito o osservi l'irradiazione dell'onda elettromagnetica.
  - *Scheda:* come nascono onde trasversali quando una carica accelera.

#### Fluidi, Diffusione & Acustica
- **Fluidi 2D (Navier–Stokes / *Stable Fluids*) & Scia di von Kármán:** iniezione col dito di fumo verde petrolio intorno a un cilindro + slider sul numero di Reynolds $Re$ (laminare → vortici alternati → turbolenza).
  - *Scheda:* la rottura di simmetria che genera le scie di vortici dietro ostacoli e isole.
- **Effetto Doppler & Cono di Mach:** trascini la sorgente d'onde col dito; superata $v/c = 1$ emerge il cono $\sin\theta = c/v$.
  - *Scheda:* l'inviluppo costruttivo di fronti d'onda circolari e il boom sonico.
- **Moto browniano (Einstein–Smoluchowski):** particella pesante urtata da sfere leggere + grafico live dello scarto quadratico medio $\langle r^2(t)\rangle$ convergente alla retta $4Dt$ in 2D.
  - *Scheda:* la firma statistica che permise di misurare l'esistenza reale degli atomi.

### 6. Meccanica Statistica, Onde & Pattern
- **Paradosso di Fermi–Pasta–Ulam–Tsingou (FPUT) — scheda dedicata:**
  - Catena a estremi fissi affiancata al grafico live delle energie nei modi normali $E_k(t)$ con frequenze esatte $\omega_k = 2\sin\!\left(\frac{\pi k}{2(N+1)}\right)$ ($k = 1,\dots,N$), usando un **integratore simplettico** (*Velocity Verlet* o *Ruth–Forest*) per evitare derive numeriche di energia.
  - Switch **$\alpha$-FPUT** (forza quadratica $r + \alpha r^2$) vs **$\beta$-FPUT** (cubica $r + \beta r^3$) + slider sull'energia iniziale $E$ (dalla ricorrenza quasi totale del modo 1 fino al collasso verso l'equipartizione oltre la soglia di stocasticità di Izrailev–Chirikov).
  - *Scheda:* primo grande esperimento numerico (1955), lettura via limite continuo **KdV / solitoni** (Zabusky & Kruskal, 1965), perspective dei *$q$-breather* (Flach et al., 2005) e distinzione cruciale tra **metastabilità** e integrabilità.
- **Diavoletto di Maxwell:** camera con particelle calde/fredde, porta selettiva manuale o automatica, contatori di entropia e bit memorizzati/cancellati.
  - *Scheda:* come il **principio di Landauer** ($\ge k_B T \ln 2$ per bit cancellato) salva il secondo principio della termodinamica.
- **Solitoni di KdV:** collisione elastica tra due solitoni di altezze diverse con *sfasamento* residuo visibile.
  - *Scheda:* perché due onde non lineari si attraversano senza distruggersi — il mistero di John Scott Russell (1834).
- **Modello di Ising 2D:** slider temperatura attorno alla soglia critica di Onsager $T_c = \frac{2}{\ln(1+\sqrt{2})} \approx 2.269$ ($J = k_B = 1$).
  - *Scheda:* transizioni di fase al microscopio e cluster frattali esattamente a $T_c$.
- **Modello di Kuramoto:** oscillatori accoppiati su $S^1$ + parametro d'ordine $r(t)$.
  - *Scheda:* sincronizzazione spontanea di lucciole, metronomi e neuroni oltre l'accoppiamento critico.
- **Reazione–diffusione di Gray–Scott** (pattern di Turing): simulazione interattiva al tocco.
  - *Scheda:* come due sole sostanze che diffondono a velocità diverse producono macchie, coralli e labirinti.

### 7. Bolle di Sapone & Superfici Minime
- **Laboratorio "Telaio → Film di sapone":**
  - Due anelli coassiali (raggio $R$, distanza $d = 2h$): transizione **Catenoide ↔ due dischi di Goldschmidt** (area inferiore ai dischi già per $d/R \gtrsim 1.055$; limite di esistenza della catenoide a $d/R \approx 1.3255$).
  - Telai poliedrici (tetraedro, cubo, prisma) per le **leggi di Plateau**: 3 lamine a $120^\circ$ e 4 spigoli ad angolo tetraedrico $\arccos(-1/3) \approx 109.47^\circ$.
  - *Scheda:* la tensione superficiale come "calcolatore analogico" che risolve problemi variazionali di area minima.
- **Galleria delle superfici minime classiche:**
  - **Catenoide ↔ Elicoide** (famiglia associata isometrica di Bonnet, slider continuo).
  - **Superficie di Enneper** (parametrica di Weierstrass–Enneper, autointersezioni).
  - **Superficie di Scherk** ($e^z \cos x = \cos y$, doppiamente periodica).
  - **Superficie di Costa** (minima completa immersa di genere 1 con 3 *ends*).
  - **TPMS (Superfici Minime Triplamente Periodiche):** Giroide ($\sin x\cos y + \sin y\cos z + \sin z\cos x = 0$), Schwarz P ($\cos x + \cos y + \cos z = 0$) e Schwarz D *(esplicitando che le formule trigonometriche sono approssimazioni nodali, non hanno $H=0$ esatto ovunque)*.
  - *Scheda:* curvatura media $H = 0$, significato geometrico dei punti a sella, isometria locale di Bonnet e legami con strutture naturali/metamateriali.

### 8. Geometria, Topologia & Frattali
- **Fibrazione di Hopf** ($\mathbb{S}^3 \to \mathbb{R}^3$ via proiezione stereografica): cerchi concatenati organizzati su tori annidati.
  - *Scheda:* come visualizzare $\mathbb{S}^3$ affettandola in cerchi mutuamente concatenati.
- **Geodetiche sull'ellissoide (Jacobi):** punti ombelicali evidenziati e formazione di caustiche ellittiche/iperboliche.
  - *Scheda:* l'equivalente curvo del biliardo ellittico e il comportamento delle geodetiche vicino agli ombelichi.
- **Mandelbrot ↔ Julia accoppiati:** tocchi/trascini su Mandelbrot e si rimodella all'istante il corrispondente Julia $z \mapsto z^2 + c$.
  - *Scheda:* Mandelbrot come mappa di connessione degli insiemi di Julia (connesso vs polvere di Cantor).
- **Teoria dei nodi:** nodi toroidali $(p,q)$, mosse di Reidemeister e **3-colorabilità di Fox** (trifoglio sì; nodo banale e figura otto no).
  - *Scheda:* il "trucco del colore" che dimostra in 10 secondi che il trifoglio non si può sciogliere senza tagliarlo.
- **Curve *space-filling*:** costruzione iterativa di **Hilbert**, **Peano** e **Gosper** con slider sull'ordine.
  - *Scheda:* come una curva continua 1D riempie un quadrato 2D e perché si usa ancora nell'indicizzazione spaziale.

### 9. Galleria dei Grafi
- **Editor / Analizzatore libero:** disegni nodi e archi e calcola matrice di adiacenza, sequenza dei gradi, bipartito/2-colorabile, $\chi(G)$ (per $n$ piccolo), euleriano, hamiltoniano (per $n$ piccolo), planare e spettro del Laplaciano.
  - *Scheda:* come un oggetto puramente combinatorio nasconde proprietà geometriche, algebriche e spettrali.
- **Grafi Hamiltoniani vs Euleriani:**
  - Sfida trova-ciclo + criteri di **Dirac** ($\delta \ge n/2$, $n \ge 3$) e **Ore** ($\deg u + \deg v \ge n$ per non adiacenti, $n \ge 3$), più $K_{m,n}$ (hamiltoniano $\iff m=n\ge 2$).
  - **Grafo di Petersen** (10 vertici, 15 spigoli, ipohamiltoniano, $\chi=3$, $\chi'=4$).
  - **Grafo di Tutte** (46 vertici, 69 spigoli, planare, cubico, 3-connesso, non hamiltoniano).
  - **Grafo di Grötzsch** (11 vertici, 20 spigoli, *triangle-free*, $\chi=4$, hamiltoniano).
  - **Solidi platonici** (incluso il dodecaedro / gioco Icosian di Hamilton).
  - *Scheda:* perché visitare ogni *arco* (Euleriano) è facile mentre visitare ogni *vertice* (Hamiltoniano) è NP-completo — e i controesempi celebri.
- **Classici & Algoritmi:**
  - **Planarità** (ostruzioni di Kuratowski $K_5$ e $K_{3,3}$ + puzzle "districa gli archi").
  - **Ponti di Königsberg / cammini euleriani**.
  - **MST** (Kruskal vs Prim) e cammini minimi (**Dijkstra / A\***).
  - **Flusso massimo / Taglio minimo** (Ford–Fulkerson visualizzato).
  - **Ramsey $R(3,3) = 6$** ($K_6$ bicromatico: triangolo monocromatico garantito).
  - **Embedding spettrale** (autovettori del Laplaciano di Fiedler).
  - *Scheda:* una mini-storia per ciascuno (da Eulero a Königsberg alla "teoria del disordine impossibile" di Ramsey).

### 10. Giochi Matematici & Indovinelli Logici
#### Giochi strategici e trucchi di prestigio
- **Nim contro il PC** (modalità *normal* e *misère*):
  - *Scheda + toggle "Raggi X":* trucco imbattibile del **nim-sum** (XOR binario $n_1 \oplus \dots \oplus n_k = 0$), teorema di Sprague–Grundy ed eccezione finale del *misère* (quando dopo la mossa restano solo mucchi da 1, lasciarne un numero dispari).
- **Touch the Magic** (9 carte francesi `A=1 .. 9`; modalità *Vs PC*, *Modalità Mago* e *Raggi X* che evidenzia l'insieme $S_t$ delle carte possibili):
  - **Layout:** **fila lineare** $P_9$ (`D1 P2 D3 P4 D5 P6 D7 P8 D9`, con inversione libera agli estremi) oppure **griglia $3\times 3$** $P_3 \square P_3$ con parità a scacchiera (`1 2 3 / 4 5 6 / 7 8 9`), senza saltare buchi di carte tolte.
  - **Meccanica:** partendo da una carta segreta si eseguono passi sulle carte adiacenti rimaste (*"valore della tua carta"* oppure *"$k$ passi"*); a ogni giro si eliminano le carte certamente vuote finché ne rimane una sola.
  - *Scheda + toggle "Svela il trucco":* invariante su **grafo bipartito** $V = V_0 \sqcup V_1$ (pari in $V_0$, dispari in $V_1$):
    - *"Valore della carta"* forza tutti in $V_0$ (pari + pari = pari; dispari + dispari = pari).
    - *"$k$ passi"* preserva le classi per $k$ pari e le inverte per $k$ dispari (anche con cambi di direzione/rimbalzi).
    - **Potatura:** su $P_9$ si tagliano entrambi gli estremi a ogni cambio (9 → 7 → 5 → 3 → 1, rimane `5`); su $3\times 3$ da `{2,4,6,8}` si tolgono i 4 angoli `{1,3,7,9}` e con 1 passo si forza il centro `5` (o si pota asimmetricamente per forzare una carta scelta).
    - **Bonus teorico:** perché in **cerchio ($C_9$)** il trucco si rompe (ciclo dispari $\implies$ grafo non più bipartito).
- **2 / 3 / 4-Colorazioni di grafi** (puzzle manuale + solver backtracking / DSATUR su bipartiti, Petersen, Grötzsch e mappe planari).
  - *Scheda:* numero cromatico $\chi(G)$, 2-colorabilità e **teorema dei quattro colori**.
- **SET — Gioco & Simulatore:** modalità partita + **scelta del numero di carte $k$** con % esatta / Monte Carlo di trovare almeno un SET.
  - *Scheda:* il mazzo come $\mathbb{F}_3^4$ (81 carte), un SET come **retta affine** ($a+b+c=0$), e il perché del **21** (teorema di Pellegrino: cap massima senza SET = 20 $\implies$ con 21 carte probabilità 100%; variante ridotta $\mathbb{F}_3^3$, 27 carte, cap massima = 9).
- **Bonus rapidi:** **Hex**, **Chomp**, **Lights Out** (su $\mathbb{F}_2$), **Sim** su $K_6$ e **Dots and Boxes**.
  - *Scheda:* *strategy stealing* in Chomp, algebra lineare mod 2 in Lights Out, regola del *double-cross* in Dots and Boxes, legame Hex–Brouwer.

#### Indovinelli logici & puzzle deterministici
- **Puzzle deterministici con solver che spiega il passo deduttivo:** **Takuzu / 0h h1**, **Star Battle / Queens**, **Campo Minato logico** (zero fortuna), **Slitherlink / Nonogram**.
  - *Scheda:* vincoli locali e propagazione logica per risolvere senza tirare a indovinare.
- **Enigmi classici interattivi** (*"Prova prima"* → *"Svela il trucco"*):
  - **100 prigionieri e le scatole:** strategia dei cicli di permutazione ($\approx 31.18\% = 1 - \sum_{k=51}^{100}\frac{1}{k}$ vs $(1/2)^{100}$ casuale).
  - **Cappelli dei prigionieri:** parità e varianti legate al **codice di Hamming**.
  - **Le 12 monete false:** bilancia in 3 pesate (albero ternario: $3^3 = 27$ esiti per 24 casi).
  - **Cavalieri e Furfanti (Smullyan):** enigmi booleani con tavola di verità a comparsa.
  - **Torre di Hanoi:** con mappa simultanea sul **grafo di Hanoi** (converge al triangolo di Sierpiński).
  - **Monty Hall generalizzato a $N$ porte** (presentatore che apre $1$ porta vs $N-2$ porte) + paradosso dei due bambini.

### 11. Teoria dei Numeri & Aritmetica Visiva
- **Frazioni continue, albero di Stern–Brocot & cerchi di Ford:** migliori approssimazioni razionali di $\varphi, \sqrt{2}, \pi$ e **teorema dei tre gap** per $n\alpha \pmod 1$.
  - *Scheda:* perché $\varphi$ è il numero più difficile da approssimare con frazioni (legame coi tori KAM).
- **Tabelline modulari sul cerchio:** corde $k \mapsto m \cdot k \pmod N$ (cardioide $m=2$, nefroide $m=3$, epicicloidi superiori).
  - *Scheda:* l'aritmetica dell'orologio che genera le stesse caustiche di una tazzina da caffè.
- **Spirale di Ulam & Spirale di Sacks:** allineamento dei primi lungo polinomi quadratici (es. $n^2 + n + 41$).
  - *Scheda:* perché compaiono diagonali ricche di numeri primi.
- **Albero di Collatz:** ramificazione delle traiettorie $3n+1$.
  - *Scheda:* la congettura più semplice da enunciare e ancora irrisolta.

### 12. Probabilità, Paradossi & Processi Stocastici
- **Tavola di Galton:** caduta di palline e convergenza alla gaussiana.
  - *Scheda:* il **Teorema del Limite Centrale** in azione.
- **Passeggiate aleatorie di Pólya (1D / 2D / 3D):** ricorrenza in $d=1,2$ (ritorno con prob. $1$) e transienza in $d=3$ (prob. di ritorno $\approx 0.3405$).
  - *Scheda:* il detto di Kakutani ("un ubriaco torna sempre a casa, un uccello ubriaco può perdersi per sempre").
- **Percolazione su griglia 2D:** di legame ($p_c = 1/2$ esatta) e di sito ($p_c \approx 0.5927$).
  - *Scheda:* la nascita improvvisa del cluster gigante attorno alla soglia critica.
- **Paradosso di Bertrand:** confronto visivo dei 3 metodi di scelta della corda casuale ($1/3$, $1/2$, $1/4$).
  - *Scheda:* perché "a caso" nel continuo richiede di fissare la misura di probabilità.
- **Catene di Markov:** evoluzione verso la distribuzione stazionaria $\pi$, *mixing time* e stati assorbenti.
  - *Scheda:* perdita di memoria e legami con algoritmi di ranking e simulazioni fisiche.

### 13. Analisi, Fourier & Curve Classiche
- **Epicicli di Fourier interattivi:** disegni una curva chiusa e la catena di cerchi la ricostruisce con slider sulle armoniche.
  - *Scheda:* scomposizione di un moto periodico in rotazioni uniformi.
- **Brachistocrona vs Tautocrona:** gara simultanea su retta, parabola, arco di cerchio e cicloide.
  - *Scheda:* perché la curva più veloce non è la più breve e la dimostrazione ottica di Bernoulli (legge di Snell).
- **Figure di Lissajous:** rapporti razionali (orbite chiuse) vs irrazionali (orbite dense su $\mathbb{T}^2$).
  - *Scheda:* ponte visivo verso la dinamica sui tori invarianti e le risonanze.
- **Figure di Chladni:** linee nodali delle autofunzioni del Laplaciano al variare dei modi $(m,n)$.
  - *Scheda:* cosa disegna davvero la sabbia su una piastra vibrante.

### 14. Ottimizzazione & Geometria Computazionale
- **Diagramma di Voronoi ↔ Triangolazione di Delaunay:** trascini i generatori dal vivo osservando dualità e proprietà del cerchio vuoto.
  - *Scheda:* dal bar più vicino alle mesh 3D e ai pattern naturali.
- **Problema del Commesso Viaggiatore (TSP):** piazzi i punti e confronti *nearest neighbor*, 2-opt e *simulated annealing*.
  - *Scheda:* esplosione fattoriale dei percorsi e limiti dell'euristica greedy.

## D. Idee non richieste (non implementare senza il suo ok)

- Cerchi di Villarceau sul toro.
- Rette di una cubica liscia generica calcolate numericamente.
- Esportazione dell'immagine corrente.
