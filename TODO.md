# Cose da fare

Questo è l'unico elenco di ciò che manca. **Chi implementa cancella da qui.**

## Come si usa

1. Quando Simo chiede di implementare nuove feature, si parte da questo file.
2. Se non dice quali, **prima la sezione 0**, poi la A, poi i blocchi della sezione C; si dichiara prima cosa si
   farà. Le voci delle altre sezioni restano in lista: vengono dopo, non si scartano.
3. Una voce si cancella solo quando è implementata **e verificata** (test e prova nel browser).
   Se è fatta a metà, la si riscrive lasciando solo ciò che manca.
4. Le nuove richieste di Simo si aggiungono qui.

## 0. Prossime implementazioni (priorità, chiesta il 30/12/2026)

**Che cosa vuole Simo.** Oltre a raccontare ciò che fa, il museo deve mostrare cose fighe di matematica che
capisca anche chi ne sa poca (per esempio i suoi studenti del tutorato): animazioni belle e parlanti, come nei
video e reel di divulgazione. Gli epicicli di Fourier sono l'esempio di ciò che gli piace. Meno simulazioni
che, da guardare, non dicono niente.

Criterio per ogni voce di questa sezione: si parte da una domanda comprensibile a chiunque, l'animazione la
racconta da sola con poche parole, si tocca qualcosa; formule e riferimenti stanno nella scheda.

- **Ingresso più premium:** l'animazione attuale non gli piace, con tutta quella luce gialla. Restano il portone
  di forma particolare, la citazione di Poincaré, la dissolvenza e la sensazione di entrare.
- **Principio di minima azione:** non «tutte le traiettorie fra due punti», ma traiettorie particolari e
  riconoscibili (per esempio un pallone che va a canestro): quelle immaginate accanto a quella vera, con un
  indicatore visivo che mostra che la natura sceglie la migliore.
  - *Precisione:* si minimizza l'**azione** ∫(T − V) dt, non l'energia, a estremi **e tempo di volo** fissati; in
    generale è solo stazionaria. Con gravità uniforme la parabola è il minimo globale:
    S[q + η] = S[q] + ∫ m|η̇|²/2 dt per η nulla agli estremi.
- **Il frattale delle radici:** gli zeri di Σₖ₌₀ᴺ ±xᵏ (polinomi di Littlewood) al crescere di N, con zoom sulle
  zone frattali e, toccando un punto, il «drago» del sistema di funzioni iterate che gli somiglia.
  - *Rif.:* J. C. Baez, J. D. Christensen, S. Derbyshire, *The Beauty of Roots*, Notices AMS, ottobre 2023
    (arXiv:2310.00326); A. M. Odlyzko, B. Poonen, L'Enseignement Math. 39 (1993) (coefficienti 0 e 1).
- **Ipotesi di Riemann, vista:** far capire *perché* conta. Si parte dalla scala dei numeri primi e si aggiungono
  uno a uno gli zeri di ζ, che la ricostruiscono come armoniche (formula esplicita); poi che cosa cambia se uno
  zero stesse fuori dalla retta Re s = 1/2 (errore più grande).
  - *Precisione:* l'ipotesi equivale a π(x) = Li(x) + O(√x log x) (H. von Koch, Acta Math. 24, 1901). È una
    congettura aperta; lo scenario con uno zero fuori retta va presentato come ipotetico.
- **Collega A–A, B–B, C–C:** gioco di collegare le coppie senza incroci. Sembra impossibile: si deforma il piano
  finché bastano segmenti dritti, li si traccia, si torna al piano di partenza. Si mostrano i due piani (uno
  curvo, l'altro no), la mappa e la transizione animata fra i due.
  - *Precisione:* per punti interni si può sempre (i diffeomorfismi di una superficie connessa sono
    n-transitivi). Se i punti stanno sul bordo di un disco e le coppie si alternano (A B A B) è impossibile
    (teorema di Jordan): vale la pena mostrarlo come controesempio.

### Matematica dell'universo (chieste da Simo, idee proposte da Claude)

Si parla dell'universo per mostrare matematica, **anche quella che nessuno conosce ancora**. Ogni scheda dice
chiaramente che cosa è dimostrato, che cosa è osservato e che cosa è aperto.

- **Che forma ha l'universo?** Si vola dentro un 3-toro e si vedono le proprie copie in tutte le direzioni,
  poi altre forme. *Aperto:* la topologia dell'universo non è nota.
  - *Rif.:* Y. Akrami et al. (COMPACT), Phys. Rev. Lett. 132 (2024), 171501 (arXiv:2210.11426).
- **La ragnatela cosmica:** punti lanciati in linea retta che si addensano in filamenti e nodi
  (approssimazione di Zel'dovich); le pieghe sono singolarità di mappe lagrangiane.
  - *Rif.:* Ya. B. Zel'dovich, A&A 5 (1970), 84; V. I. Arnold, S. F. Shandarin, Ya. B. Zel'dovich,
    Geophys. Astrophys. Fluid Dyn. 20 (1982), 111.
- **Il buco nero che piega la luce:** si trascina col dito un buco nero davanti al cielo stellato (anello di
  Einstein, ombra, disco di accrescimento). *Aperto:* che cosa succede alla singolarità.
  - *Rif.:* J.-P. Luminet, A&A 75 (1979), 228.
- **Espansione senza centro:** su una griglia che si dilata, da qualunque punto tutti gli altri si
  allontanano (v = H d). *Aperto:* il valore di H₀ misurato in modi diversi non torna; indizi (DESI, 2025),
  non ancora una scoperta, che l'energia oscura vari nel tempo.
- **Il Sistema Solare resterà così?** Tanti futuri quasi identici di Mercurio che si separano. *Aperto in senso
  probabilistico;* legame con il teorema di Arnold (KAM), che non copre il sistema reale.
  - *Rif.:* J. Laskar, M. Gastineau, Nature 459 (2009), 817.
- **La rosa di Venere:** il segmento Terra–Venere, tracciato nel tempo, disegna un fiore a cinque petali
  (8 anni terrestri ≈ 13 di Venere; quasi, non esattamente).
- **C'è sempre un punto della Terra senza vento** (teorema della palla pelosa) e **due punti antipodali con
  la stessa temperatura e pressione** (Borsuk–Ulam), da toccare su un globo.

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

## C. Nuove sale e attività (lista di Simo)

## Idee per Ampliare la Galleria Matematica

### Principio Trasversale: la "Scheda dell'Attività"
**Ogni** simulazione, grafo, gioco o indovinello deve includere una **scheda dedicata a scomparsa** pensata per incuriosire e far appassionare il visitatore, articolata su tre livelli brevi:
1. **La sfida / il gancio:** cos'è l'attività, come si gioca o si tocca e perché sorprende (es. "prova a battere il PC", "guarda un sistema ordinato spezzarsi").
2. **Il trucco / la strategia (o l'idea chiave):** svelata con un toggle *"Mostra il trucco"* nei giochi e negli enigmi (es. nim-sum in Nim, invariante di parità in Touch the Magic, cicli di permutazione nei 100 prigionieri), oppure subito visibile nelle simulazioni fisiche/dinamiche.
3. **Sotto il cofano (livello rigoroso):** la definizione/teorema esatto e i riferimenti chiave per chi vuole approfondire.

---

### 4. Trottole Matematiche & Meccanica Classica
- **Trottola di Lagrange (pesante assialsimmetrica, $I_1 = I_2 \neq I_3$):**
  - Punto fisso sull'asse di simmetria, baricentro a distanza $\ell$, gravità $\mathbf{g} = -g\mathbf{e}_z$.
  - **Integrali primi:** energia totale $E$ e momenti coniugati agli angoli ciclici $p_\varphi = M_z = I_1\dot\varphi\sin^2\theta + p_\psi\cos\theta$ e $p_\psi = M_3 = I_3(\dot\psi + \dot\varphi\cos\theta)$.
  - **Visualizzazione sincronizzata:** modello 3D della trottola + **traccia della punta dell'asse sulla sfera unitaria** + grafico del **polinomio cubico efficace** $f(u) = (\alpha - \beta u)(1 - u^2) - (a - bu)^2$ per $u = \cos\theta \in [-1, 1]$ (con $\dot u^2 = f(u)$ e velocità di precessione $\dot\varphi = \frac{a-bu}{1-u^2}$).
  - **Preset/slider dei regimi:** precessione monotona ondulata ($a/b$ esterno a $[u_1, u_2]$), **cappi/loop** ($u_1 < a/b < u_2$), **cuspidi** ($a/b = u_2$, es. rilascio da ferma in rotazione), e **trottola dormiente** verticale ($\theta = 0$) stabile sotto la condizione $I_3^2\omega_3^2 > 4 I_1 m g \ell$ (con stabilità non lineare persistente anche all'uguaglianza grazie al termine cubico $-\beta\varepsilon^3$).
  - *Scheda:* riduzione hamiltoniana a un moto 1D in $\cos\theta$, perché una trottola "sta dritta" solo sopra una soglia critica di spin, e nota rapida sulla **trottola di Kowalevski** ($I_1 = I_2 = 2I_3$, baricentro equatoriale) come terzo caso classico algebricamente integrabile.

### 5. Meccanica Quantistica, Elettromagnetismo, Relatività & Fluidi
#### Quantistica & Onde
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

### 6. Meccanica Statistica, Onde & Pattern
- **Diavoletto di Maxwell:** camera con particelle calde/fredde, porta selettiva manuale o automatica, contatori di entropia e bit memorizzati/cancellati.
  - *Scheda:* come il **principio di Landauer** ($\ge k_B T \ln 2$ per bit cancellato) salva il secondo principio della termodinamica.
- **Modello di Ising 2D:** slider temperatura attorno alla soglia critica di Onsager $T_c = \frac{2}{\ln(1+\sqrt{2})} \approx 2.269$ ($J = k_B = 1$).
  - *Scheda:* transizioni di fase al microscopio e cluster frattali esattamente a $T_c$.
- **Modello di Kuramoto:** oscillatori accoppiati su $S^1$ + parametro d'ordine $r(t)$.
  - *Scheda:* sincronizzazione spontanea di lucciole, metronomi e neuroni oltre l'accoppiamento critico.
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
- **Geodetiche sull'ellissoide (Jacobi):** punti ombelicali evidenziati e formazione di caustiche ellittiche/iperboliche.
  - *Scheda:* l'equivalente curvo del biliardo ellittico e il comportamento delle geodetiche vicino agli ombelichi.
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

### 16. Matematica Computazionale (nella sala VII, restano)
- **Pochi colori:** dithering di Floyd–Steinberg e quantizzazione con $k$-means.
- **Altre:** PageRank come autovettore, codici di Huffman.

## D. Idee non richieste (non implementare senza il suo ok)

- Cerchi di Villarceau sul toro.
- Rette di una cubica liscia generica calcolate numericamente.
- Esportazione dell'immagine corrente.
