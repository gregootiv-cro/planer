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
  /** Stalni id: Stavke pamte njega, pa preimenovanje Kategorije ništa ne kvari. */
  readonly id: string;
  readonly naziv: string;
  readonly boja: string;
}

const POCETNE_KATEGORIJE_TROSKOVA: readonly Kategorija[] = [
  { id: 'hrana', naziv: 'Hrana', boja: '#e8590c' },
  { id: 'racuni', naziv: 'Računi', boja: '#495057' },
  { id: 'izlasci', naziv: 'Izlasci', boja: '#d6336c' },
  { id: 'auto', naziv: 'Auto', boja: '#1d45e0' },
  { id: 'kucanstvo', naziv: 'Kućanstvo', boja: '#2b8a3e' },
  { id: 'zdravlje', naziv: 'Zdravlje', boja: '#0c8599' },
  { id: 'odjeca', naziv: 'Odjeća', boja: '#7048e8' },
  { id: 'pretplate', naziv: 'Pretplate', boja: '#f08c00' },
  { id: 'razno', naziv: 'Razno', boja: '#868e96' },
];

export interface NoviTrosak {
  readonly iznos: Iznos;
  /** id Kategorije */
  readonly kategorija: string;
  readonly novcanik: Novcanik;
  readonly kada: Trenutak;
  /** Neobavezno, npr. „Ručak s kolegama“. */
  readonly opis?: string;
}

export interface Trosak extends NoviTrosak {
  readonly id: string;
  readonly vrsta: 'Trošak';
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
  /** Zadnji dodijeljeni id (Stavke i Kategorije). */
  readonly zadnjiId?: number;
  /** Kategorije troškova koje je korisnik dodao; žive samo na uređaju. */
  readonly dodaneKategorije?: readonly Kategorija[];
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

export const NAJDULJI_OPIS = 80;

export function dodajTrosak(podaci: PodaciJezgre, novi: NoviTrosak): PodaciJezgre {
  const id = (podaci.zadnjiId ?? 0) + 1;
  const stavka: Trosak = { id: String(id), vrsta: 'Trošak', kada: novi.kada, ...provjerenaPromjena(podaci, novi) };
  return { ...podaci, stavke: [...podaci.stavke, stavka], zadnjiId: id };
}

/** Što se kod Troška može promijeniti; id i vrijeme ostaju. */
export type PromjenaTroska = Omit<NoviTrosak, 'kada'>;

export function urediTrosak(podaci: PodaciJezgre, id: string, promjena: PromjenaTroska): PodaciJezgre {
  const stari = trosak(podaci, id);
  if (!stari) throw new Error(`Trošak ${id} ne postoji.`);
  const novi: Trosak = { id, vrsta: 'Trošak', kada: stari.kada, ...provjerenaPromjena(podaci, promjena) };
  return { ...podaci, stavke: podaci.stavke.map((s) => (s.id === id ? novi : s)) };
}

export function obrisiTrosak(podaci: PodaciJezgre, id: string): PodaciJezgre {
  if (!trosak(podaci, id)) throw new Error(`Trošak ${id} ne postoji.`);
  return { ...podaci, stavke: podaci.stavke.filter((s) => s.id !== id) };
}

/** Vraća obrisani Trošak točno kakav je bio (Poništi). */
export function vratiTrosak(podaci: PodaciJezgre, obrisani: Trosak): PodaciJezgre {
  if (podaci.stavke.some((s) => s.id === obrisani.id)) throw new Error(`Stavka ${obrisani.id} već postoji.`);
  const { id, kada } = obrisani;
  const vraceni: Trosak = { id, vrsta: 'Trošak', kada, ...provjerenaPromjena(podaci, obrisani) };
  return { ...podaci, stavke: [...podaci.stavke, vraceni] };
}

/** Pravila za iznos, Kategoriju i Opis, ista pri dodavanju i uređivanju. Prazan Opis se izostavlja. */
function provjerenaPromjena(podaci: PodaciJezgre, promjena: PromjenaTroska): PromjenaTroska {
  postavljeno(podaci);
  const { iznos, kategorija, novcanik } = promjena;
  if (!Number.isInteger(iznos) || iznos <= 0) throw new GreskaJezgre('Upiši iznos.');
  if (!kategorijeTroskova(podaci).some((k) => k.id === kategorija)) throw new GreskaJezgre('Odaberi Kategoriju.');
  const opis = promjena.opis?.trim();
  if (opis && opis.length > NAJDULJI_OPIS) {
    throw new GreskaJezgre(`Opis može imati najviše ${NAJDULJI_OPIS} znakova.`);
  }
  return { iznos, kategorija, novcanik, ...(opis ? { opis } : {}) };
}

export const NAJDULJI_NAZIV_KATEGORIJE = 20;

export type NovaKategorija = Omit<Kategorija, 'id'>;

/** „  Ho   bi “ → „Ho bi“ */
function srediNaziv(naziv: string): string {
  return naziv.trim().replace(/\s+/g, ' ');
}

/** Dodaje Kategoriju troškova iza postojećih. Naziv mora biti jedinstven (bez obzira na velika i mala slova). */
export function dodajKategoriju(podaci: PodaciJezgre, nova: NovaKategorija): PodaciJezgre {
  const naziv = srediNaziv(nova.naziv);
  if (!naziv) throw new GreskaJezgre('Upiši naziv Kategorije.');
  if (naziv.length > NAJDULJI_NAZIV_KATEGORIJE) {
    throw new GreskaJezgre(`Naziv Kategorije može imati najviše ${NAJDULJI_NAZIV_KATEGORIJE} znakova.`);
  }
  const postojeca = kategorijaPoNazivu(podaci, naziv);
  if (postojeca) throw new GreskaJezgre(`Kategorija ${postojeca.naziv} već postoji.`);

  const id = (podaci.zadnjiId ?? 0) + 1;
  const kategorija: Kategorija = { id: `k${id}`, naziv, boja: nova.boja };
  return { ...podaci, dodaneKategorije: [...(podaci.dodaneKategorije ?? []), kategorija], zadnjiId: id };
}

// ── Upiti ──

export function kategorijeTroskova(podaci: PodaciJezgre): readonly Kategorija[] {
  return [...POCETNE_KATEGORIJE_TROSKOVA, ...(podaci.dodaneKategorije ?? [])];
}

/** Kategorija troškova s tim nazivom, bez obzira na velika i mala slova i višak razmaka. */
export function kategorijaPoNazivu(podaci: PodaciJezgre, naziv: string): Kategorija | undefined {
  const trazeni = srediNaziv(naziv).toLocaleLowerCase('hr');
  return kategorijeTroskova(podaci).find((k) => k.naziv.toLocaleLowerCase('hr') === trazeni);
}

export function jePostavljeno(podaci: PodaciJezgre): podaci is PodaciJezgre & PrvoPokretanje {
  return podaci.pocetnaStanja !== undefined && podaci.placa !== undefined;
}

export function stanje(podaci: PodaciJezgre, novcanik: Novcanik): Iznos {
  const sNovcanika = troskovi(podaci).filter((t) => t.novcanik === novcanik);
  return postavljeno(podaci).pocetnaStanja[novcanik] - zbroj(sNovcanika);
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

export interface TrosakZaPrikaz extends Omit<Trosak, 'kategorija'> {
  readonly kategorija: Kategorija;
}

export interface DanasNovac {
  /** Današnji Troškovi, od najranijeg. */
  readonly troskovi: readonly TrosakZaPrikaz[];
  readonly potroseno: Iznos;
}

export function danasNovac(podaci: PodaciJezgre, danas: Datum): DanasNovac {
  const kategorije = kategorijeTroskova(podaci);
  const razno = kategorije.find((k) => k.id === 'razno')!;
  const danasnji = troskovi(podaci)
    .filter((t) => t.kada.startsWith(`${danas}T`))
    .sort((a, b) => a.kada.localeCompare(b.kada));
  return {
    troskovi: danasnji.map((t) => ({ ...t, kategorija: kategorije.find((k) => k.id === t.kategorija) ?? razno })),
    potroseno: zbroj(danasnji),
  };
}

export function trosak(podaci: PodaciJezgre, id: string): Trosak | undefined {
  return troskovi(podaci).find((t) => t.id === id);
}

function troskovi(podaci: PodaciJezgre): readonly Trosak[] {
  return podaci.stavke.filter((s): s is Trosak => s.vrsta === 'Trošak');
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
