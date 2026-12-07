// Jezgra: sva pravila domene, čisti TypeScript bez React-a i preglednika.
// Prema ostatku aplikacije izlaže samo naredbe i upite.
// Datum „danas“ uvijek dolazi izvana, nikad iz sata unutar Jezgre.
// (Ne zvati ovo „stanje“: Stanje je u rječniku iznos u jednom Novčaniku.)

export interface Stavka {
  readonly id: string;
}

export interface PodaciJezgre {
  readonly stavke: readonly Stavka[];
}

export function noviPodaci(): PodaciJezgre {
  return { stavke: [] };
}
