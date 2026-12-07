// Jezgra: sva pravila domene, čisti TypeScript bez React-a i preglednika.
// Prema ostatku aplikacije izlaže samo naredbe i upite.
// Datum „danas“ uvijek dolazi izvana, nikad iz sata unutar Jezgre.
// (Ne zvati sve podatke „stanje“: Stanje je u rječniku iznos u jednom Novčaniku.)

/** Iznos u centima (cijeli broj), da nema grešaka zaokruživanja. */
export type Iznos = number;

export const NOVCANICI = ['Tekući', 'Gotovina', 'Štedni'] as const;
export type Novcanik = (typeof NOVCANICI)[number];

export interface PostavkePlace {
  readonly iznos: Iznos;
  /** Dan u mjesecu kad plaća stiže (1–31). */
  readonly dan: number;
}

export interface Stavka {
  readonly id: string;
}

export interface PodaciJezgre {
  readonly stavke: readonly Stavka[];
  /** Nema ih dok korisnik ne prođe prvo pokretanje. */
  readonly pocetnaStanja?: Readonly<Record<Novcanik, Iznos>>;
  readonly placa?: PostavkePlace;
}

export interface Pocetak {
  readonly pocetnaStanja: Readonly<Record<Novcanik, Iznos>>;
  readonly placa: PostavkePlace;
}

export function noviPodaci(): PodaciJezgre {
  return { stavke: [] };
}

// ── Naredbe ──

/** Prvo pokretanje: Početno stanje svakog Novčanika (nije Prihod) i postavke plaće. */
export function zapocni(podaci: PodaciJezgre, pocetak: Pocetak): PodaciJezgre {
  return { ...podaci, pocetnaStanja: { ...pocetak.pocetnaStanja }, placa: { ...pocetak.placa } };
}

// ── Upiti ──

export function jePostavljeno(podaci: PodaciJezgre): boolean {
  return podaci.pocetnaStanja !== undefined && podaci.placa !== undefined;
}

export function stanje(podaci: PodaciJezgre, novcanik: Novcanik): Iznos {
  return postavljeno(podaci).pocetnaStanja[novcanik];
}

/** Datum kao 'GGGG-MM-DD'. */
export type Datum = string;

export interface Slobodno {
  /** Stanje Tekućeg i Gotovine (Štedni se ne dira). */
  readonly iznos: Iznos;
  /** Datum sljedeće Očekivane plaće (danas ili kasnije). */
  readonly datumPlace: Datum;
  readonly daniDoPlace: number;
  /** Slobodno / dani do plaće, zaokruženo naniže na cijele eure. Na dan plaće: cijelo Slobodno. */
  readonly poDanu: Iznos;
  /** Dio puta od prošle do sljedeće plaće koji je prošao (0–1), za traku. */
  readonly proteklo: number;
}

export function slobodno(podaci: PodaciJezgre, danas: Datum): Slobodno {
  const { placa } = postavljeno(podaci);
  const iznos = stanje(podaci, 'Tekući') + stanje(podaci, 'Gotovina');
  const datumPlace = sljedeciDanPlace(danas, placa.dan);
  const daniDoPlace = razlikaDana(danas, datumPlace);
  const proslaPlaca = prethodniDanPlace(datumPlace, placa.dan);
  const EURO = 100;
  return {
    iznos,
    datumPlace,
    daniDoPlace,
    poDanu: Math.floor(iznos / Math.max(daniDoPlace, 1) / EURO) * EURO,
    proteklo: razlikaDana(proslaPlaca, danas) / razlikaDana(proslaPlaca, datumPlace),
  };
}

// ── Datumi (računaju se u UTC-u da ljetno vrijeme ne pomakne dan) ──

const DAN_MS = 86_400_000;

function uDane(datum: Datum): number {
  const [g, m, d] = datum.split('-').map(Number);
  return Date.UTC(g, m - 1, d) / DAN_MS;
}

function razlikaDana(od: Datum, do_: Datum): number {
  return uDane(do_) - uDane(od);
}

function sljedeciDanPlace(danas: Datum, danPlace: number): Datum {
  const [g, m, d] = danas.split('-').map(Number);
  return d <= danPlaceU(g, m, danPlace) ? datum(g, m, danPlaceU(g, m, danPlace)) : datum(g, m + 1, danPlaceU(g, m + 1, danPlace));
}

/** Dan plaće mjesec prije zadanog dana plaće. */
function prethodniDanPlace(datumPlace: Datum, danPlace: number): Datum {
  const [g, m] = datumPlace.split('-').map(Number);
  return datum(g, m - 1, danPlaceU(g, m - 1, danPlace));
}

/** Plaća 31. u kraćem mjesecu stiže zadnji dan tog mjeseca. */
function danPlaceU(godina: number, mjesec: number, danPlace: number): number {
  const zadnjiDan = new Date(Date.UTC(godina, mjesec, 0)).getUTCDate();
  return Math.min(danPlace, zadnjiDan);
}

function datum(godina: number, mjesec: number, dan: number): Datum {
  const t = new Date(Date.UTC(godina, mjesec - 1, dan));
  return t.toISOString().slice(0, 10);
}

function postavljeno(podaci: PodaciJezgre): Required<PodaciJezgre> {
  if (!jePostavljeno(podaci)) throw new Error('Jezgra još nije postavljena (prvo pokretanje).');
  return podaci as Required<PodaciJezgre>;
}
