// Tattoos for a back that is beautiful again.

import type { Text } from '../i18n';

export const MOTIFS = ['schmetterling', 'rose', 'herz', 'mond', 'katze', 'schaedel'] as const;
export type Motif = (typeof MOTIFS)[number];

/** `thanks`: what she says when she sees it. */
export const MOTIF_INFO: Record<Motif, { name: Text; thanks: Text }> = {
  schmetterling: { name: 'Schmetterling', thanks: 'Vom Pickel zum Schmetterling!' },
  rose: { name: 'Rose', thanks: 'Eine Rose! Und der Stachel ist endlich raus.' },
  herz: { name: 'Herz', thanks: 'Mama wird weinen. Vor Freude!' },
  mond: { name: 'Mond', thanks: 'Ein Mond! Krater hatte ich ja schon.' },
  katze: { name: 'Katze', thanks: 'Endlich eine Katze, die nicht haart!' },
  schaedel: { name: 'Totenkopf', thanks: 'Jetzt haben die Pickel Angst vor MIR!' },
};
