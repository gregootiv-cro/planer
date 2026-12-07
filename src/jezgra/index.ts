// Jezgra: sva pravila domene, čisti TypeScript bez React-a i preglednika.
// Prema ostatku aplikacije izlaže samo naredbe i upite.
// Datum „danas“ uvijek dolazi izvana, nikad iz sata unutar Jezgre.

export interface Stavka {
  readonly id: string;
}

export interface StanjeJezgre {
  readonly stavke: readonly Stavka[];
}

export function novoStanje(): StanjeJezgre {
  return { stavke: [] };
}
