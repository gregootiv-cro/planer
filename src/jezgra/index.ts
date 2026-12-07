// Jezgra: sva pravila domene, čisti TypeScript bez React-a i preglednika.
// Prema ostatku aplikacije izlaže samo naredbe i upite.
// Datum „danas“ uvijek dolazi izvana, nikad iz sata unutar Jezgre.
// (Ne zvati sve podatke „stanje“: Stanje je u rječniku iznos u jednom Novčaniku.)

/** Iznos u centima (cijeli broj), da nema grešaka zaokruživanja. */
export type Iznos = number;

/** Datum kao 'GGGG-MM-DD'. */
export type Datum = string;

export const NOVCANICI = ['Tekući', 'Gotovina', 'Štedni'] as const;
export type Novcanik = (typeof NOVCANICI)[number];

export interface PostavkePlace {
  readonly iznos: Iznos;
  /** Dan u mjesecu kad plaća stiže (1–31). */
  readonly dan: number;
}

/** Datum i vrijeme kao 'GGGG-MM-DDTHH:MM' (lokalno vrijeme korisnika). */
export type Trenutak = string;

export interface Kategorija {
  readonly naziv: string;
  readonly boja: string;
}

const POCETNE_KATEGORIJE_TROSKOVA: readonly Kategorija[] = [
  { naziv: 'Hrana', boja: '#e8590c' },
  { naziv: 'Računi', boja: '#495057' },
  { naziv: 'Izlasci', boja: '#d6336c' },
  { naziv: 'Auto', boja: '#1d45e0' },
  { naziv: 'Kućanstvo', boja: '#2b8a3e' },
  { naziv: 'Zdravlje', boja: '#0c8599' },
  { naziv: 'Odjeća', boja: '#7048e8' },
  { naziv: 'Pretplate', boja: '#f08c00' },
  { naziv: 'Razno', boja: '#868e96' },
];

export interface Trosak {
  readonly id: string;
  readonly vrsta: 'Trošak';
  readonly iznos: Iznos;
  readonly kategorija: string;
  readonly novcanik: Novcanik;
  readonly kada: Trenutak;
}

/** Za sada je jedina vrsta Stavke Trošak; ostale stižu u sljedećim zadacima. */
export type Stavka = Trosak;

/** Ono što korisnik upiše pri prvom pokretanju. */
export interface PrvoPokretanje {
  readonly pocetnaStanja: Readonly<Record<Novcanik, Iznos>>;
  readonly placa: PostavkePlace;
}

export interface PodaciJezgre extends Partial<PrvoPokretanje> {
  readonly stavke: readonly Stavka[];
  /** Zadnji dodijeljeni id Stavke. */
  readonly zadnjiId?: number;
}

export function noviPodaci(): PodaciJezgre {
  return { stavke: [] };
}

// ── Naredbe ──

/** Pravilo Jezgre je prekršeno; poruka je za korisnika. */
export class GreskaJezgre extends Error {}

/** Prvo pokretanje: Početno stanje svakog Novčanika (nije Prihod) i postavke plaće. */
export function zapocni(podaci: PodaciJezgre, prvo: PrvoPokretanje): PodaciJezgre {
  const { iznos, dan } = prvo.placa;
  if (!Number.isInteger(dan) || dan < 1 || dan > 31) throw new GreskaJezgre('Dan plaće mora biti od 1 do 31.');
  if (!(iznos > 0)) throw new GreskaJezgre('Upiši iznos plaće.');
  return { ...podaci, pocetnaStanja: { ...prvo.pocetnaStanja }, placa: { iznos, dan } };
}

export interface NoviTrosak {
  readonly iznos: Iznos;
  readonly kategorija: string;
  readonly novcanik: Novcanik;
  readonly kada: Trenutak;
}

export function dodajTrosak(podaci: PodaciJezgre, trosak: NoviTrosak): PodaciJezgre {
  postavljeno(podaci);
  if (!Number.isInteger(trosak.iznos) || trosak.iznos <= 0) throw new GreskaJezgre('Upiši iznos.');
  if (!kategorijeTroskova(podaci).some((k) => k.naziv === trosak.kategorija)) throw new GreskaJezgre('Odaberi Kategoriju.');
  const id = (podaci.zadnjiId ?? 0) + 1;
  const stavka: Trosak = { id: String(id), vrsta: 'Trošak', ...trosak };
  return { ...podaci, stavke: [...podaci.stavke, stavka], zadnjiId: id };
}

// ── Upiti ──

export function kategorijeTroskova(_podaci: PodaciJezgre): readonly Kategorija[] {
  return POCETNE_KATEGORIJE_TROSKOVA;
}

export function jePostavljeno(podaci: PodaciJezgre): podaci is PodaciJezgre & PrvoPokretanje {
  return podaci.pocetnaStanja !== undefined && podaci.placa !== undefined;
}

export function stanje(podaci: PodaciJezgre, novcanik: Novcanik): Iznos {
  const troskovi = podaci.stavke.filter((s) => s.vrsta === 'Trošak' && s.novcanik === novcanik);
  return postavljeno(podaci).pocetnaStanja[novcanik] - zbroj(troskovi);
}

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

const EURO = 100;

// PRIVREMENO (do potvrde plaće, #10): datum plaće računa se samo iz kalendara,
// pa se dan nakon dana plaće prelazi na sljedeći mjesec. Prema ADR 0001
// Plaćni mjesec počinje potvrdom plaće, a dok plaća nije potvrđena prethodni
// traje dalje i plaća je „kasni“. #10 to mora zamijeniti.
export function slobodno(podaci: PodaciJezgre, danas: Datum): Slobodno {
  const { placa } = postavljeno(podaci);
  const iznos = stanje(podaci, 'Tekući') + stanje(podaci, 'Gotovina');
  const datumPlace = sljedeciDanPlace(danas, placa.dan);
  const proslaPlaca = danPlaceUMjesecu(datumPlace, -1, placa.dan);
  const daniDoPlace = razlikaDana(danas, datumPlace);
  return {
    iznos,
    datumPlace,
    daniDoPlace,
    poDanu: Math.floor(iznos / Math.max(daniDoPlace, 1) / EURO) * EURO,
    proteklo: razlikaDana(proslaPlaca, danas) / razlikaDana(proslaPlaca, datumPlace),
  };
}

export interface DanasNovac {
  /** Današnji Troškovi, od najranijeg. */
  readonly troskovi: readonly Trosak[];
  readonly potroseno: Iznos;
}

export function danasNovac(podaci: PodaciJezgre, danas: Datum): DanasNovac {
  const troskovi = podaci.stavke
    .filter((s) => s.vrsta === 'Trošak' && s.kada.startsWith(`${danas}T`))
    .sort((a, b) => a.kada.localeCompare(b.kada));
  return { troskovi, potroseno: zbroj(troskovi) };
}

function zbroj(stavke: readonly { iznos: Iznos }[]): Iznos {
  return stavke.reduce((ukupno, s) => ukupno + s.iznos, 0);
}

function postavljeno(podaci: PodaciJezgre): PodaciJezgre & PrvoPokretanje {
  if (!jePostavljeno(podaci)) throw new Error('Jezgra još nije postavljena (prvo pokretanje).');
  return podaci;
}

// ── Datumi (računaju se u UTC-u da ljetno vrijeme ne pomakne dan) ──

const DAN_MS = 86_400_000;

function uUtc(datum: Datum): Date {
  const [g, m, d] = datum.split('-').map(Number);
  return new Date(Date.UTC(g, m - 1, d));
}

function razlikaDana(od: Datum, do_: Datum): number {
  return (uUtc(do_).getTime() - uUtc(od).getTime()) / DAN_MS;
}

function sljedeciDanPlace(danas: Datum, danPlace: number): Datum {
  const ovajMjesec = danPlaceUMjesecu(danas, 0, danPlace);
  return danas <= ovajMjesec ? ovajMjesec : danPlaceUMjesecu(danas, 1, danPlace);
}

/** Dan plaće u mjesecu pomaknutom za `pomak` od mjeseca zadanog datuma.
 *  Plaća 31. u kraćem mjesecu stiže zadnji dan tog mjeseca. */
function danPlaceUMjesecu(datum: Datum, pomak: number, danPlace: number): Datum {
  const t = uUtc(datum);
  const godina = t.getUTCFullYear();
  const mjesec = t.getUTCMonth() + pomak;
  const zadnjiDan = new Date(Date.UTC(godina, mjesec + 1, 0)).getUTCDate();
  return new Date(Date.UTC(godina, mjesec, Math.min(danPlace, zadnjiDan))).toISOString().slice(0, 10);
}
