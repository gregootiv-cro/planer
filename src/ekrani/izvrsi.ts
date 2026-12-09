import type { PodaciJezgre } from '../jezgra';

/** Izvrši naredbu Jezgre, spremi rezultat i prikaži ga (vidi App). Greške Jezgre idu pozivatelju. */
export type Izvrsi = (naredba: (p: PodaciJezgre) => PodaciJezgre) => Promise<PodaciJezgre>;
