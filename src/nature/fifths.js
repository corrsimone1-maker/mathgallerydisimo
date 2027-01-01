/** Quinte (×3/2) riportate in un’ottava. */

export const FIFTH = Math.log2(1.5);

/** Posizione nell’ottava, in [0, 1), dopo k quinte. */
export const position = (k) => (((k * FIFTH) % 1) + 1) % 1;

/** Scarto in cent dalla nota di partenza, fra −600 e 600. */
export const gap = (k) => 1200 * (k * FIFTH - Math.round(k * FIFTH));

/** Frequenza della nota dopo k quinte. */
export const frequency = (k, base = 440) => base * 2 ** position(k);

const LETTERS = ['La', 'Mi', 'Si', 'Fa', 'Do', 'Sol', 'Re'];
/** Nome della nota partendo dal La: ogni sette quinte si aggiunge un diesis. */
export const noteName = (k) => LETTERS[k % 7] + '♯'.repeat(Math.floor((k + 4) / 7));
