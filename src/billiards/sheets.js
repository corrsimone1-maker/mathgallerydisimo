/** Le schede dei tavoli, sui tre livelli: sfida, idea chiave, sotto il cofano. */
const BOOKS = [
  'S. Tabachnikov, <i>Geometry and Billiards</i>, AMS (2005).',
  'N. Chernov, R. Markarian, <i>Chaotic Billiards</i>, AMS (2006).',
];

export const SHEETS = {
  ellisse: {
    title: 'Il tavolo che non dimentica',
    challenge: 'Lancia la pallina dove vuoi: riesci a ottenere un’orbita disordinata?',
    idea: 'Le corde restano tutte tangenti a una stessa conica con i fuochi del tavolo: un’ellisse se la traiettoria passa fuori dai fuochi, un’iperbole se passa in mezzo. Per i fuochi c’è la separatrice. La forma del tavolo rende la traiettoria prevedibile per sempre.',
    hood: 'Il prodotto dei momenti angolari rispetto ai due fuochi, <i>M</i><sub>1</sub><i>M</i><sub>2</sub>, è un integrale primo: positivo per le caustiche ellittiche, negativo per le iperboliche, nullo sulla separatrice. Nella mappa di Birkhoff le orbite stanno sulle sue curve di livello. La <em>congettura di Birkhoff</em> dice che tra i tavoli convessi lisci solo le ellissi sono integrabili: è aperta, con dimostrazioni locali vicino a cerchi ed ellissi.',
    refs: ['A. Avila, J. De Simoi, V. Kaloshin, Ann. of Math. 184 (2016), 527.', 'V. Kaloshin, A. Sorrentino, Ann. of Math. 188 (2018), 315.', ...BOOKS],
  },
  stadio: {
    title: 'Caos senza pareti dispersive',
    challenge: 'Accendi il ventaglio: trenta palline lanciate quasi insieme. Per quanto restano unite?',
    idea: 'I semicerchi concentrano i raggi, non li aprono. Ma dopo il fuoco il fascio si riallarga, e il tratto di strada fino al rimbalzo successivo è abbastanza lungo perché l’allargamento vinca: è il <em>defocusing</em>.',
    hood: 'Lo stadio di Bunimovich è ergodico e mescolante per ogni lunghezza positiva dei tratti rettilinei. Restano orbite verticali fra i due lati diritti («bouncing ball»), non isolate ma di misura nulla. Senza tratti rettilinei il tavolo è un cerchio, integrabile.',
    refs: ['L. A. Bunimovich, Comm. Math. Phys. 65 (1979), 295.', ...BOOKS],
  },
  fungo: {
    title: 'Ordine e caos, separati col bisturi',
    challenge: 'Trova un lancio che non scenda mai nel gambo, poi uno che ci scenda.',
    idea: 'Nel cappello si conserva la distanza della corda dal centro. Se supera la semiampiezza <i>w</i> del gambo, la pallina non può imboccarlo e si comporta come in un cerchio. Altrimenti prima o poi scende, e il moto diventa caotico.',
    hood: 'Lo spazio delle fasi è misto in modo esplicito: l’isola integrabile è {|<i>M</i>| > <i>w</i>}, il resto è una sola componente caotica ergodica. Sul semicerchio di raggio 1 si ha |<i>M</i>| = |cos φ|, quindi la frontiera nella mappa di Birkhoff è la retta |cos φ| = <i>w</i> (tratteggiata).',
    refs: ['L. A. Bunimovich, Chaos 11 (2001), 802.', ...BOOKS],
  },
  elle: {
    title: 'Una retta travestita',
    challenge: 'Premi «Srotola»: invece di riflettere la pallina, rifletti il tavolo. Che cosa diventa la traiettoria?',
    idea: 'Una retta. Ogni rimbalzo su un tavolo equivale a proseguire diritto nella sua copia specchiata. Con pareti orizzontali e verticali le direzioni possibili sono solo quattro.',
    hood: 'Incollando quattro copie riflesse si ottiene una superficie di traslazione di genere 2, con un solo punto conico di angolo 6π (lo spigolo rientrante). Questa L è fatta di tre quadrati, quindi vale la dicotomia di Veech: con pendenza razionale ogni orbita regolare è periodica, con pendenza irrazionale è equidistribuita. L’entropia è nulla: non è caos.',
    refs: ['A. N. Zemlyakov, A. B. Katok, Math. Notes 18 (1975), 760.', 'W. A. Veech, Invent. Math. 97 (1989), 553.', ...BOOKS],
  },
  sinai: {
    title: 'Il gas più piccolo del mondo',
    challenge: 'Un disco in mezzo a un quadrato con i lati opposti incollati. Basta questo per avere il caos?',
    idea: 'Sì. Il disco è convesso visto da fuori: due raggi vicini ne escono più aperti di come sono arrivati, a ogni urto. Gli errori crescono in modo esponenziale.',
    hood: 'Sinai dimostrò che il biliardo è ergodico ed è un K-sistema. Due dischi rigidi su un toro si riducono, nel baricentro, a un punto che urta un disco: è il ponte con il gas di sfere dure della meccanica statistica. Qui l’orizzonte è infinito: lungo certe direzioni razionali si può volare senza urtare mai. La mappa di Birkhoff è presa sul bordo del disco.',
    refs: ['Ya. G. Sinai, Russian Math. Surveys 25 (1970), 137.', ...BOOKS],
  },
};
