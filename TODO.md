# Cose da fare

Questo è l'unico elenco di ciò che manca. **Chi implementa cancella da qui.**

## Come si usa

1. Quando Simo chiede di implementare nuove feature, si parte da questo file.
2. Se non dice quali, prima la sezione A, poi i blocchi della sezione C; si dichiara prima cosa si farà.
3. Una voce si cancella solo quando è implementata **e verificata** (test e prova nel browser).
   Se è fatta a metà, la si riscrive lasciando solo ciò che manca.
4. Le nuove richieste di Simo si aggiungono qui.

## A. Modifiche richieste all'app (priorità)

- **Tutto più elegante e premium**: la direzione scelta è «Notte» (quella online). Restano
  i ritocchi che Simo segnala.
- **Qualità delle superfici**: alzata la risoluzione sul telefono (da fermi e in movimento);
  da confermare con Simo sull’iPhone. Nel browser di prova il ray marching coincide con un
  riferimento molto più fine, quindi se sgrana ancora servono screenshot, superficie e valore
  del parametro.

## B. Correzioni alla lista, da rispettare quando si implementa

Il testo della sezione C è quello di Simo, lasciato com'è. In questi punti va corretto:

- **Bottiglia magnetica:** sfuggono le particelle con angolo di pitch **sotto** la soglia del cono
  di perdita (sin²α < B_min/B_max, con α misurato dove il campo è minimo), non sopra.
- **Catenoide e dischi di Goldschmidt:** per d/R ≳ 1,055 sono i **due dischi** ad avere area minore;
  la catenoide resta solo un minimo locale, fino a d/R ≈ 1,3255.
- **Figure di Chladni:** il Laplaciano descrive le membrane. Una piastra libera (Kirchhoff–Love)
  obbedisce al bilaplaciano Δ²; le combinazioni di coseni sono un'approssimazione.
- **Curva di Gosper:** riempie l'«isola di Gosper», regione dal bordo frattale, non un quadrato.
- **Superficie di Costa:** non è solo immersa, è propriamente embedded (senza autointersezioni).

Avvertenze di implementazione:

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
- **Frattali costruiti per iterazione** (slider o tasto «un passo in più», dal segmento/triangolo di partenza fino al limite):
  - **Triangolo di Sierpiński** (togli il triangolo centrale) + la stessa figura dal **gioco del caos** (punto che salta a metà strada verso un vertice scelto a caso).
  - **Fiocco di neve di Koch** con perimetro $(4/3)^n \to \infty$ e area che converge a $8/5$ di quella iniziale.
  - **Insieme di Cantor**, **tappeto di Sierpiński**, **felce di Barnsley**; contatore della dimensione ($\log 3/\log 2$, $\log 4/\log 3$, $\log 2/\log 3$, $\log 8/\log 3$).
  - *Scheda:* sistemi di funzioni iterate, teorema di Hutchinson (l'attrattore è il punto fisso di una contrazione nella metrica di Hausdorff) e dimensione di autosomiglianza.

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

### 15. Matematica e Musica
- **Corda vibrante e armoniche:** pizzichi la corda, ascolti e vedi i modi $\sin(k\pi x/L)$ e lo spettro.
- **Scale e temperamenti:** perché 12 quinte $(3/2)^{12}$ non chiudono 7 ottave (comma pitagorico), temperamento equabile $2^{1/12}$, frazioni continue di $\log_2 3$.
- **Spettro in diretta:** Fourier di un suono (sintetizzato o dal microfono).
- **Simmetrie:** trasposizione, inversione e retrogrado come azioni di gruppo; Tonnetz sul toro; ritmi euclidei.
- **Si può sentire la forma di un tamburo?** (Kac 1966; controesempio di Gordon–Webb–Wolpert 1992).

### 16. La citazione sul muro dell'ingresso
- In home, una citazione che sembri **scritta sul muro dell'ingresso** del museo (incisa o dipinta, non un banner).
- Candidata: Galileo, *Il Saggiatore* (1623), «[l'universo] è scritto in lingua matematica». In alternativa Hilbert, «Wir müssen wissen, wir werden wissen». Sceglie Simo.

### 17. Matematica Computazionale
- **Un'immagine è una matrice:** griglia di pixel modificabile col dito, con i numeri accanto; rotazioni, riflessioni e trasposta come operazioni sulla matrice; il colore come tre matrici.
- **Filtri = convoluzioni:** sfocatura, nitidezza, bordi (Sobel), con il nucleo $3\times 3$ modificabile.
- **Compressione con la SVD:** slider sul rango $k$ (Eckart–Young), numeri memorizzati $k(m+n+1)$ contro $mn$.
- **Come funziona il JPEG:** blocchi $8\times 8$, trasformata coseno discreta, quantizzazione; confronto con le wavelet di Haar.
- **Pochi colori:** dithering di Floyd–Steinberg e quantizzazione con $k$-means.
- **Altre:** PageRank come autovettore, codici di Huffman.

## D. Idee non richieste (non implementare senza il suo ok)

- Cerchi di Villarceau sul toro.
- Rette di una cubica liscia generica calcolate numericamente.
- Esportazione dell'immagine corrente.
