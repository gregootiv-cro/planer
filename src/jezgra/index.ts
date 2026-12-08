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

/** Kategorije prihoda su stalne (korisnik ih ne dodaje). */
const KATEGORIJE_PRIHODA: readonly Kategorija[] = [
  { id: 'prihod-placa', naziv: 'Plaća', boja: '#2b8a3e' },
  { id: 'prihod-razno', naziv: 'Razno', boja: '#868e96' },
];

/** Prihod koji korisnik upiše sam nema izbor Kategorije: ide u Razno.
 *  Plaću kao Prihod upisuje potvrda plaće. */
export const KATEGORIJA_UPISANOG_PRIHODA = 'prihod-razno';

/** Ono što imaju sve Stavke s novcem. */
interface NovacUStavci {
  readonly iznos: Iznos;
  readonly kada: Trenutak;
  /** Neobavezno, npr. „Ručak s kolegama“. */
  readonly opis?: string;
}

export interface NoviTrosak extends NovacUStavci {
  readonly vrsta: 'Trošak';
  /** id Kategorije troškova */
  readonly kategorija: string;
  readonly novcanik: Novcanik;
}

export interface NoviPrihod extends NovacUStavci {
  readonly vrsta: 'Prihod';
  /** id Kategorije prihoda */
  readonly kategorija: string;
  readonly novcanik: Novcanik;
}

/** Prijenos nije ni Trošak ni Prihod; Prijenos u Štedni je Štednja. */
export interface NoviPrijenos extends NovacUStavci {
  readonly vrsta: 'Prijenos';
  readonly iz: Novcanik;
  readonly u: Novcanik;
}

export type NovaStavka = NoviTrosak | NoviPrihod | NoviPrijenos;

/** Vrste Stavki s novcem, redom kojim se nude u brzom unosu. */
export const VRSTE_NOVCA = ['Trošak', 'Prihod', 'Prijenos'] as const satisfies readonly NovaStavka['vrsta'][];
/** Vrste Stavki koje imaju Kategoriju. */
export type VrstaSKategorijom = 'Trošak' | 'Prihod';

type SaIdom<T> = T & { readonly id: string };
export type Trosak = SaIdom<NoviTrosak>;
export type Prihod = SaIdom<NoviPrihod>;
export type Prijenos = SaIdom<NoviPrijenos>;

/** Stavke s novcem. Obaveze su također Stavke, ali se drže zasebno (`obaveze`). */
export type Stavka = Trosak | Prihod | Prijenos;

/** Obaveza: nešto što treba napraviti, po želji do roka. */
export interface NovaObaveza {
  readonly naziv: string;
  /** Bez roka Obaveza nije vezana uz dan. */
  readonly rok?: Datum;
}

/** Događaj: nešto što se dogodi u određeno vrijeme (dan i sat, ili cijeli dan); nema kvačicu. */
export interface NoviDogadaj {
  readonly naziv: string;
  readonly dan: Datum;
  /** 'HH:MM'; bez sata Događaj traje cijeli dan. */
  readonly sat?: string;
}

export interface Dogadaj extends NoviDogadaj {
  readonly id: string;
}

/** Račun: iznos za platiti do roka. Živi samo u Financijama; plaćen postaje Trošak u Kategoriji Računi. */
export interface NoviRacun {
  readonly naziv: string;
  readonly iznos: Iznos;
  readonly rok: Datum;
}

export interface Racun extends NoviRacun {
  readonly id: string;
  /** id Troška kojim je plaćen; bez toga (ili ako je taj Trošak obrisan) još nije plaćen. */
  readonly placenTroskom?: string;
}

export const PONAVLJANJA_PRETPLATE = ['Mjesečno', 'Godišnje'] as const;

/** Pretplata: redoviti Trošak koji se plaća sam; upisuje ga potvrda plaće (#10). */
export type NovaPretplata = {
  readonly naziv: string;
  readonly iznos: Iznos;
  /** Dan u mjesecu (1–31). */
  readonly dan: number;
} & (
  | { readonly ponavljanje: 'Mjesečno' }
  | {
      readonly ponavljanje: 'Godišnje';
      /** Mjesec u godini (1–12). */
      readonly mjesec: number;
    }
);

export type Pretplata = NovaPretplata & { readonly id: string };

export interface Obaveza extends NovaObaveza {
  readonly id: string;
  /** Kad je označena kao gotova; bez toga još nije gotova. */
  readonly gotova?: Trenutak;
}

type BezVremena<T> = T extends unknown ? Omit<T, 'kada'> : never;
/** Što se kod Stavke može promijeniti; id, vrsta i vrijeme ostaju. */
export type PromjenaStavke = BezVremena<NovaStavka>;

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
  readonly obaveze?: readonly Obaveza[];
  readonly dogadaji?: readonly Dogadaj[];
  readonly racuni?: readonly Racun[];
  readonly pretplate?: readonly Pretplata[];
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

export function dodajStavku(podaci: PodaciJezgre, nova: NovaStavka): PodaciJezgre {
  const id = (podaci.zadnjiId ?? 0) + 1;
  const dodana = provjerenaStavka(podaci, nova, String(id), nova.kada);
  return { ...podaci, stavke: [...podaci.stavke, dodana], zadnjiId: id };
}

export function urediStavku(podaci: PodaciJezgre, id: string, promjena: PromjenaStavke): PodaciJezgre {
  const stara = stavka(podaci, id);
  if (!stara) throw new Error(`Stavka ${id} ne postoji.`);
  if (stara.vrsta !== promjena.vrsta) throw new Error(`Stavka ${id} je ${stara.vrsta}, ne ${promjena.vrsta}.`);
  const nova = provjerenaStavka(podaci, promjena, id, stara.kada);
  return { ...podaci, stavke: podaci.stavke.map((s) => (s.id === id ? nova : s)) };
}

export function obrisiStavku(podaci: PodaciJezgre, id: string): PodaciJezgre {
  if (!stavka(podaci, id)) throw new Error(`Stavka ${id} ne postoji.`);
  return { ...podaci, stavke: podaci.stavke.filter((s) => s.id !== id) };
}

/** Vraća obrisanu Stavku točno kakva je bila (Poništi). */
export function vratiStavku(podaci: PodaciJezgre, obrisana: Stavka): PodaciJezgre {
  if (stavka(podaci, obrisana.id)) throw new Error(`Stavka ${obrisana.id} već postoji.`);
  const vracena = provjerenaStavka(podaci, obrisana, obrisana.id, obrisana.kada);
  return { ...podaci, stavke: [...podaci.stavke, vracena] };
}

function provjerenaStavka(podaci: PodaciJezgre, promjena: PromjenaStavke, id: string, kada: Trenutak): Stavka {
  // Sigurno: provjerenaPromjena vraća istu vrstu koju je primila, a id i kada su zajednički svim vrstama.
  return { ...provjerenaPromjena(podaci, promjena), id, kada } as Stavka;
}

/** Pravila za iznos, Kategoriju, Novčanike i Opis, ista pri dodavanju, uređivanju i vraćanju.
 *  Vraća samo poznata polja; prazan Opis se izostavlja. */
function provjerenaPromjena(podaci: PodaciJezgre, promjena: PromjenaStavke): PromjenaStavke {
  postavljeno(podaci);
  const { iznos } = promjena;
  if (!Number.isInteger(iznos) || iznos <= 0) throw new GreskaJezgre('Upiši iznos.');
  const opis = promjena.opis?.trim();
  if (opis && opis.length > NAJDULJI_OPIS) {
    throw new GreskaJezgre(`Opis može imati najviše ${NAJDULJI_OPIS} znakova.`);
  }
  const zajednicko = { iznos, ...(opis ? { opis } : {}) };

  if (promjena.vrsta === 'Prijenos') {
    const { iz, u } = promjena;
    if (iz === u) throw new GreskaJezgre('Odaberi dva različita Novčanika.');
    return { vrsta: 'Prijenos', iz, u, ...zajednicko };
  }
  const { vrsta, kategorija, novcanik } = promjena;
  if (!kategorijeVrste(podaci, vrsta).some((k) => k.id === kategorija)) throw new GreskaJezgre('Odaberi Kategoriju.');
  return { vrsta, kategorija, novcanik, ...zajednicko };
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

export const NAJDULJI_NAZIV_OBAVEZE = 60;

export function dodajObavezu(podaci: PodaciJezgre, nova: NovaObaveza): PodaciJezgre {
  const id = (podaci.zadnjiId ?? 0) + 1;
  const obaveza: Obaveza = { id: String(id), ...provjerenaObaveza(nova) };
  return { ...podaci, obaveze: [...obaveze(podaci), obaveza], zadnjiId: id };
}

/** Novi naziv i rok (bez roka: `rok` izostavljen); gotovost ostaje kakva je bila. */
export function urediObavezu(podaci: PodaciJezgre, id: string, promjena: NovaObaveza): PodaciJezgre {
  const nova = provjerenaObaveza(promjena);
  return promijeniObavezu(podaci, id, ({ rok: _, ...o }) => ({ ...o, ...nova }));
}

export function obrisiObavezu(podaci: PodaciJezgre, id: string): PodaciJezgre {
  if (!obaveze(podaci).some((o) => o.id === id)) throw new Error(`Obaveza ${id} ne postoji.`);
  return { ...podaci, obaveze: obaveze(podaci).filter((o) => o.id !== id) };
}

/** Vraća obrisanu Obavezu točno kakva je bila (Poništi). */
export function vratiObavezu(podaci: PodaciJezgre, obrisana: Obaveza): PodaciJezgre {
  if (obaveze(podaci).some((o) => o.id === obrisana.id)) throw new Error(`Obaveza ${obrisana.id} već postoji.`);
  return { ...podaci, obaveze: [...obaveze(podaci), obrisana] };
}

/** Pravila za naziv i rok, ista pri dodavanju i uređivanju. */
function provjerenaObaveza(nova: NovaObaveza): NovaObaveza {
  const naziv = srediNaziv(nova.naziv);
  if (!naziv) throw new GreskaJezgre('Upiši naziv Obaveze.');
  if (naziv.length > NAJDULJI_NAZIV_OBAVEZE) {
    throw new GreskaJezgre(`Naziv Obaveze može imati najviše ${NAJDULJI_NAZIV_OBAVEZE} znakova.`);
  }
  return { naziv, ...(nova.rok ? { rok: nova.rok } : {}) };
}

export function dodajDogadaj(podaci: PodaciJezgre, novi: NoviDogadaj): PodaciJezgre {
  const id = (podaci.zadnjiId ?? 0) + 1;
  const dogadaj: Dogadaj = { id: String(id), ...provjereniDogadaj(novi) };
  return { ...podaci, dogadaji: [...dogadaji(podaci), dogadaj], zadnjiId: id };
}

/** Novi naziv, dan i sat (bez sata: cijeli dan). */
export function urediDogadaj(podaci: PodaciJezgre, id: string, promjena: NoviDogadaj): PodaciJezgre {
  if (!dogadaji(podaci).some((d) => d.id === id)) throw new Error(`Događaj ${id} ne postoji.`);
  const novi = provjereniDogadaj(promjena);
  return { ...podaci, dogadaji: dogadaji(podaci).map((d) => (d.id === id ? { id, ...novi } : d)) };
}

export function obrisiDogadaj(podaci: PodaciJezgre, id: string): PodaciJezgre {
  if (!dogadaji(podaci).some((d) => d.id === id)) throw new Error(`Događaj ${id} ne postoji.`);
  return { ...podaci, dogadaji: dogadaji(podaci).filter((d) => d.id !== id) };
}

/** Vraća obrisani Događaj točno kakav je bio (Poništi). */
export function vratiDogadaj(podaci: PodaciJezgre, obrisan: Dogadaj): PodaciJezgre {
  if (dogadaji(podaci).some((d) => d.id === obrisan.id)) throw new Error(`Događaj ${obrisan.id} već postoji.`);
  return { ...podaci, dogadaji: [...dogadaji(podaci), obrisan] };
}

export const NAJDULJI_NAZIV_DOGADAJA = 60;

/** Pravila za naziv, dan i sat, ista pri dodavanju i uređivanju. */
function provjereniDogadaj(novi: NoviDogadaj): NoviDogadaj {
  const naziv = srediNaziv(novi.naziv);
  if (!naziv) throw new GreskaJezgre('Upiši naziv Događaja.');
  if (naziv.length > NAJDULJI_NAZIV_DOGADAJA) {
    throw new GreskaJezgre(`Naziv Događaja može imati najviše ${NAJDULJI_NAZIV_DOGADAJA} znakova.`);
  }
  if (novi.sat !== undefined && !/^([01]\d|2[0-3]):[0-5]\d$/.test(novi.sat))
    throw new GreskaJezgre('Upiši sat kao 18:30.');
  return { naziv, dan: novi.dan, ...(novi.sat ? { sat: novi.sat } : {}) };
}

function dogadaji(podaci: PodaciJezgre): readonly Dogadaj[] {
  return podaci.dogadaji ?? [];
}

// Računi i Pretplate: popisi sa stalnim id-om (isti obrazac dodaj, uredi, obriši, vrati).

/** Popisi u podacima koji se uređuju po id-u. */
interface Popisi {
  readonly racuni: Racun;
  readonly pretplate: Pretplata;
}
const IME_POPISA = { racuni: 'Račun', pretplate: 'Pretplata' } as const;

function popis<K extends keyof Popisi>(podaci: PodaciJezgre, kljuc: K): readonly Popisi[K][] {
  return (podaci[kljuc] ?? []) as readonly Popisi[K][];
}

function dodajUPopis<K extends keyof Popisi>(
  podaci: PodaciJezgre,
  kljuc: K,
  novo: Omit<Popisi[K], 'id'>,
): PodaciJezgre {
  const id = (podaci.zadnjiId ?? 0) + 1;
  return { ...podaci, [kljuc]: [...popis(podaci, kljuc), { id: String(id), ...novo }], zadnjiId: id };
}

function promijeniUPopisu<K extends keyof Popisi>(
  podaci: PodaciJezgre,
  kljuc: K,
  id: string,
  promjena: (stari: Popisi[K]) => Popisi[K],
): PodaciJezgre {
  if (!popis(podaci, kljuc).some((x) => x.id === id)) throw new Error(`${IME_POPISA[kljuc]} ${id} ne postoji.`);
  return { ...podaci, [kljuc]: popis(podaci, kljuc).map((x) => (x.id === id ? promjena(x) : x)) };
}

function obrisiIzPopisa<K extends keyof Popisi>(podaci: PodaciJezgre, kljuc: K, id: string): PodaciJezgre {
  if (!popis(podaci, kljuc).some((x) => x.id === id)) throw new Error(`${IME_POPISA[kljuc]} ${id} ne postoji.`);
  return { ...podaci, [kljuc]: popis(podaci, kljuc).filter((x) => x.id !== id) };
}

/** Vraća obrisano točno kakvo je bilo (Poništi). */
function vratiUPopis<K extends keyof Popisi>(podaci: PodaciJezgre, kljuc: K, obrisano: Popisi[K]): PodaciJezgre {
  if (popis(podaci, kljuc).some((x) => x.id === obrisano.id)) {
    throw new Error(`${IME_POPISA[kljuc]} ${obrisano.id} već postoji.`);
  }
  return { ...podaci, [kljuc]: [...popis(podaci, kljuc), obrisano] };
}

export const NAJDULJI_NAZIV_RACUNA = 40;

export function dodajRacun(podaci: PodaciJezgre, novi: NoviRacun): PodaciJezgre {
  return dodajUPopis(podaci, 'racuni', provjereniRacun(novi));
}

/** Novi naziv, iznos i rok; plaćenost ostaje kakva je bila. */
export function urediRacun(podaci: PodaciJezgre, id: string, promjena: NoviRacun): PodaciJezgre {
  const novi = provjereniRacun(promjena);
  return promijeniUPopisu(podaci, 'racuni', id, (r) => ({ ...r, ...novi }));
}

export function obrisiRacun(podaci: PodaciJezgre, id: string): PodaciJezgre {
  return obrisiIzPopisa(podaci, 'racuni', id);
}

export function vratiRacun(podaci: PodaciJezgre, obrisan: Racun): PodaciJezgre {
  return vratiUPopis(podaci, 'racuni', obrisan);
}

/** Plaćanje: upisuje Trošak (iznos se može razlikovati od Računa) u Kategoriji Računi s Tekućeg. */
export function platiRacun(podaci: PodaciJezgre, id: string, iznos: Iznos, kada: Trenutak): PodaciJezgre {
  const racun = popis(podaci, 'racuni').find((r) => r.id === id);
  if (!racun) throw new Error(`Račun ${id} ne postoji.`);
  if (trosakPlacanja(podaci, racun)) throw new Error(`Račun ${id} je već plaćen.`);
  const sTroskom = dodajStavku(podaci, {
    vrsta: 'Trošak',
    iznos,
    kada,
    kategorija: KATEGORIJA_RACUNA,
    novcanik: 'Tekući',
    opis: racun.naziv,
  });
  return promijeniUPopisu(sTroskom, 'racuni', id, (r) => ({ ...r, placenTroskom: String(sTroskom.zadnjiId) }));
}

/** Račun opet nije plaćen: Trošak plaćanja se briše. */
export function ponistiPlacanje(podaci: PodaciJezgre, id: string): PodaciJezgre {
  const racun = popis(podaci, 'racuni').find((r) => r.id === id);
  if (!racun) throw new Error(`Račun ${id} ne postoji.`);
  const trosak = trosakPlacanja(podaci, racun);
  const bezTroska = trosak ? obrisiStavku(podaci, trosak.id) : podaci;
  return promijeniUPopisu(bezTroska, 'racuni', id, ({ placenTroskom: _, ...r }) => r);
}

/** Kategorija troškova u koju ide plaćeni Račun. */
const KATEGORIJA_RACUNA = 'racuni';

function provjereniRacun(novi: NoviRacun): NoviRacun {
  const naziv = provjereniNaziv(novi.naziv, 'Računa', NAJDULJI_NAZIV_RACUNA);
  const iznos = provjereniIznos(novi.iznos);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(novi.rok)) throw new GreskaJezgre('Odaberi rok.');
  return { naziv, iznos, rok: novi.rok };
}

export const NAJDULJI_NAZIV_PRETPLATE = 40;

export function dodajPretplatu(podaci: PodaciJezgre, nova: NovaPretplata): PodaciJezgre {
  return dodajUPopis(podaci, 'pretplate', provjerenaPretplata(nova));
}

export function urediPretplatu(podaci: PodaciJezgre, id: string, promjena: NovaPretplata): PodaciJezgre {
  const nova = provjerenaPretplata(promjena);
  return promijeniUPopisu(podaci, 'pretplate', id, () => ({ id, ...nova }));
}

export function obrisiPretplatu(podaci: PodaciJezgre, id: string): PodaciJezgre {
  return obrisiIzPopisa(podaci, 'pretplate', id);
}

export function vratiPretplatu(podaci: PodaciJezgre, obrisana: Pretplata): PodaciJezgre {
  return vratiUPopis(podaci, 'pretplate', obrisana);
}

function provjerenaPretplata(nova: NovaPretplata): NovaPretplata {
  const naziv = provjereniNaziv(nova.naziv, 'Pretplate', NAJDULJI_NAZIV_PRETPLATE);
  const iznos = provjereniIznos(nova.iznos);
  const { dan } = nova;
  if (!Number.isInteger(dan) || dan < 1 || dan > 31) throw new GreskaJezgre('Dan mora biti od 1 do 31.');
  if (nova.ponavljanje === 'Mjesečno') return { naziv, iznos, ponavljanje: 'Mjesečno', dan };
  const { mjesec } = nova;
  if (!Number.isInteger(mjesec) || mjesec < 1 || mjesec > 12) throw new GreskaJezgre('Odaberi mjesec.');
  return { naziv, iznos, ponavljanje: 'Godišnje', dan, mjesec };
}

/** Sređeni naziv; prazan ili predug je greška („Upiši naziv Računa.“). */
function provjereniNaziv(naziv: string, cega: string, najdulji: number): string {
  const sredeni = srediNaziv(naziv);
  if (!sredeni) throw new GreskaJezgre(`Upiši naziv ${cega}.`);
  if (sredeni.length > najdulji) throw new GreskaJezgre(`Naziv ${cega} može imati najviše ${najdulji} znakova.`);
  return sredeni;
}

function provjereniIznos(iznos: Iznos): Iznos {
  if (!Number.isInteger(iznos) || iznos <= 0) throw new GreskaJezgre('Upiši iznos.');
  return iznos;
}

/** Kvačica: Obaveza je gotova u trenutku `kada`. */
export function oznaciGotovom(podaci: PodaciJezgre, id: string, kada: Trenutak): PodaciJezgre {
  return promijeniObavezu(podaci, id, (o) => ({ ...o, gotova: kada }));
}

/** Kvačica još jednom: Obaveza opet nije gotova. */
export function ponistiGotovo(podaci: PodaciJezgre, id: string): PodaciJezgre {
  return promijeniObavezu(podaci, id, ({ gotova: _, ...o }) => o);
}

function promijeniObavezu(podaci: PodaciJezgre, id: string, promjena: (o: Obaveza) => Obaveza): PodaciJezgre {
  if (!obaveze(podaci).some((o) => o.id === id)) throw new Error(`Obaveza ${id} ne postoji.`);
  return { ...podaci, obaveze: obaveze(podaci).map((o) => (o.id === id ? promjena(o) : o)) };
}

function obaveze(podaci: PodaciJezgre): readonly Obaveza[] {
  return podaci.obaveze ?? [];
}

// ── Upiti ──

export function kategorijeTroskova(podaci: PodaciJezgre): readonly Kategorija[] {
  return [...POCETNE_KATEGORIJE_TROSKOVA, ...(podaci.dodaneKategorije ?? [])];
}

/** Kategorije koje se nude za Trošak (početne i dodane) ili Prihod (Plaća i Razno). */
export function kategorijeVrste(podaci: PodaciJezgre, vrsta: VrstaSKategorijom): readonly Kategorija[] {
  return vrsta === 'Trošak' ? kategorijeTroskova(podaci) : KATEGORIJE_PRIHODA;
}

/** Kategorija troškova s tim nazivom, bez obzira na velika i mala slova i višak razmaka. */
export function kategorijaPoNazivu(podaci: PodaciJezgre, naziv: string): Kategorija | undefined {
  const trazeni = srediNaziv(naziv).toLocaleLowerCase('hr');
  return kategorijeTroskova(podaci).find((k) => k.naziv.toLocaleLowerCase('hr') === trazeni);
}

export function jePostavljeno(podaci: PodaciJezgre): podaci is PodaciJezgre & PrvoPokretanje {
  return podaci.pocetnaStanja !== undefined && podaci.placa !== undefined;
}

/** Početno stanje uvećano i umanjeno za sve Stavke koje diraju taj Novčanik. */
export function stanje(podaci: PodaciJezgre, novcanik: Novcanik): Iznos {
  const pocetno = postavljeno(podaci).pocetnaStanja[novcanik];
  return podaci.stavke.reduce((ukupno, s) => ukupno + ucinak(s, novcanik), pocetno);
}

/** Koliko Stavka mijenja Stanje Novčanika. */
function ucinak(s: Stavka, novcanik: Novcanik): Iznos {
  switch (s.vrsta) {
    case 'Trošak':
      return s.novcanik === novcanik ? -s.iznos : 0;
    case 'Prihod':
      return s.novcanik === novcanik ? s.iznos : 0;
    case 'Prijenos':
      return (s.u === novcanik ? s.iznos : 0) - (s.iz === novcanik ? s.iznos : 0);
  }
}

export interface Slobodno {
  /** Stanje Tekućeg i Gotovine (Štedni se ne dira) minus neplaćeni Računi do plaće. */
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
  const datumPlace = sljedeciDanPlace(danas, placa.dan);
  const iznos = stanje(podaci, 'Tekući') + stanje(podaci, 'Gotovina') - zbroj(neplaceniDo(podaci, datumPlace));
  const prosla = proslaPlaca(danas, placa.dan);
  const daniDoPlace = razlikaDana(danas, datumPlace);
  return {
    iznos,
    datumPlace,
    daniDoPlace,
    poDanu: Math.floor(iznos / Math.max(daniDoPlace, 1) / EURO) * EURO,
    proteklo: razlikaDana(prosla, danas) / razlikaDana(prosla, datumPlace),
  };
}

/** Neplaćeni Računi s rokom do (uključivo) zadanog dana, i oni koji kasne. */
function neplaceniDo(podaci: PodaciJezgre, dan: Datum): readonly Racun[] {
  return popis(podaci, 'racuni').filter((r) => !trosakPlacanja(podaci, r) && r.rok <= dan);
}

/** Trošak kojim je Račun plaćen, ako postoji. */
function trosakPlacanja(podaci: PodaciJezgre, r: Racun): Stavka | undefined {
  return r.placenTroskom === undefined ? undefined : stavka(podaci, r.placenTroskom);
}

export type RacunZaPrikaz = Racun & {
  /** Rok je prošao, a Račun nije plaćen. */
  readonly kasni: boolean;
  /** Plaćeni: koliko je plaćeno i kada. */
  readonly placeno?: { readonly iznos: Iznos; readonly kada: Trenutak };
};

export interface RacuniDoPlace {
  /** Svi neplaćeni Računi, po roku. */
  readonly zaPlatiti: readonly RacunZaPrikaz[];
  /** Zbroj neplaćenih Računa s rokom do plaće (oduzima se od Slobodnog). */
  readonly doPlace: Iznos;
  readonly brojDoPlace: number;
  /** Računi plaćeni od prošle plaće, zadnji plaćeni prvi. */
  readonly placeni: readonly RacunZaPrikaz[];
}

export function racuni(podaci: PodaciJezgre, danas: Datum): RacuniDoPlace {
  const { placa } = postavljeno(podaci);
  const doPlace = neplaceniDo(podaci, sljedeciDanPlace(danas, placa.dan));
  // PRIVREMENO (do potvrde plaće, #10): „od plaće“ je od kalendarskog dana plaće.
  const odPlace = proslaPlaca(danas, placa.dan);
  const sve = popis(podaci, 'racuni').map((r): RacunZaPrikaz => {
    const t = trosakPlacanja(podaci, r);
    return t ? { ...r, kasni: false, placeno: { iznos: t.iznos, kada: t.kada } } : { ...r, kasni: r.rok < danas };
  });
  return {
    zaPlatiti: sve.filter((r) => !r.placeno).sort((a, b) => a.rok.localeCompare(b.rok)),
    doPlace: zbroj(doPlace),
    brojDoPlace: doPlace.length,
    placeni: sve
      .filter((r) => r.placeno && r.placeno.kada.slice(0, 10) >= odPlace)
      .sort((a, b) => b.placeno!.kada.localeCompare(a.placeno!.kada)),
  };
}

export interface PretplatePopis {
  /** Prvo mjesečne, pa godišnje; unutar toga po danu u godini. */
  readonly popis: readonly Pretplata[];
  /** Zbroj mjesečnih Pretplata. */
  readonly mjesecno: Iznos;
  /** Zbroj godišnjih Pretplata. */
  readonly godisnje: Iznos;
  /** Koliko Pretplate u prosjeku stoje mjesečno: mjesečne i dvanaestina godišnjih (zaokruženo na cent). */
  readonly prosjekMjesecno: Iznos;
}

export function pretplate(podaci: PodaciJezgre): PretplatePopis {
  const kljuc = (x: Pretplata) => (x.ponavljanje === 'Mjesečno' ? 0 : x.mjesec * 100) + x.dan;
  const sve = [...popis(podaci, 'pretplate')].sort((a, b) => kljuc(a) - kljuc(b));
  const mjesecno = zbroj(sve.filter((x) => x.ponavljanje === 'Mjesečno'));
  const godisnje = zbroj(sve.filter((x) => x.ponavljanje === 'Godišnje'));
  return { popis: sve, mjesecno, godisnje, prosjekMjesecno: mjesecno + Math.round(godisnje / 12) };
}

/** Trošak ili Prihod s cijelom Kategorijom umjesto id-a. */
export type TrosakZaPrikaz = Omit<Trosak, 'kategorija'> & { readonly kategorija: Kategorija };
export type PrihodZaPrikaz = Omit<Prihod, 'kategorija'> & { readonly kategorija: Kategorija };
export type PrijenosZaPrikaz = Prijenos & { readonly stednja: boolean };
export type StavkaZaPrikaz = TrosakZaPrikaz | PrihodZaPrikaz | PrijenosZaPrikaz;

export interface DanasFinancije {
  /** Današnji Troškovi, Prihodi i Prijenosi, od najranijeg. */
  readonly stavke: readonly StavkaZaPrikaz[];
  /** Zbroj današnjih Troškova (Prijenosi se ne broje). */
  readonly potroseno: Iznos;
}

export function danasFinancije(podaci: PodaciJezgre, danas: Datum): DanasFinancije {
  const danasnje = podaci.stavke.filter((s) => datumStavke(s) === danas).sort((a, b) => a.kada.localeCompare(b.kada));
  return {
    stavke: danasnje.map((s) => zaPrikaz(podaci, s)),
    potroseno: zbroj(danasnje.filter((s) => s.vrsta === 'Trošak')),
  };
}

/** Razdoblja Pregleda. */
export const RAZDOBLJA = ['Danas', 'Tjedan', 'Mjesec', 'Godina'] as const;
export type Razdoblje = (typeof RAZDOBLJA)[number];

/** Financije u Pregledu: Slobodno sada, a potrošeno, prihodi i Štednja u odabranom razdoblju. */
export interface PregledFinancija {
  readonly slobodno: Iznos;
  /** Zbroj Troškova (Prijenosi se ne broje). */
  readonly potroseno: Iznos;
  /** Zbroj Prihoda (Prijenosi se ne broje). */
  readonly prihodi: Iznos;
  /** Zbroj Prijenosa u Štedni. */
  readonly stednja: Iznos;
}

export function pregledFinancija(podaci: PodaciJezgre, danas: Datum, razdoblje: Razdoblje): PregledFinancija {
  const od = pocetakRazdoblja(podaci, danas, razdoblje, 'Financije');
  const uRazdoblju = podaci.stavke.filter((s) => datumStavke(s) >= od && datumStavke(s) <= danas);
  return {
    slobodno: slobodno(podaci, danas).iznos,
    potroseno: zbroj(uRazdoblju.filter((s) => s.vrsta === 'Trošak')),
    prihodi: zbroj(uRazdoblju.filter((s) => s.vrsta === 'Prihod')),
    stednja: zbroj(uRazdoblju.filter(jeStednja)),
  };
}

/** Obaveze u Pregledu: gotove u odabranom razdoblju i one koje sada kasne. */
export interface PregledPlanova {
  readonly gotovo: number;
  readonly kasni: number;
}

export function pregledPlanova(podaci: PodaciJezgre, danas: Datum, razdoblje: Razdoblje): PregledPlanova {
  const od = pocetakRazdoblja(podaci, danas, razdoblje, 'Planovi');
  return {
    gotovo: obaveze(podaci).filter((o) => {
      const dan = datumGotove(o);
      return dan !== undefined && dan >= od && dan <= danas;
    }).length,
    kasni: planoviDanas(podaci, danas).kasni,
  };
}

/** Prvi dan razdoblja (uključivo). Mjesec je za Financije Plaćni mjesec (ADR 0001),
 *  a za Planove kalendarski (rječnik: Mjesec). */
function pocetakRazdoblja(
  podaci: PodaciJezgre,
  danas: Datum,
  razdoblje: Razdoblje,
  za: 'Financije' | 'Planovi',
): Datum {
  switch (razdoblje) {
    case 'Danas':
      return danas;
    case 'Tjedan':
      return dodajDane(danas, -((uUtc(danas).getUTCDay() + 6) % 7)); // od ponedjeljka
    case 'Mjesec':
      return za === 'Financije' ? proslaPlaca(danas, postavljeno(podaci).placa.dan) : `${danas.slice(0, 7)}-01`;
    case 'Godina':
      return `${danas.slice(0, 4)}-01-01`;
  }
}

export type ObavezaZaPrikaz = Obaveza & {
  /** Rok je prošao, a Obaveza još nije gotova. */
  readonly kasni: boolean;
};

/** Događaj ili Obaveza u popisu dana. */
export type StavkaPlana =
  | { readonly vrsta: 'Događaj'; readonly dogadaj: Dogadaj }
  | { readonly vrsta: 'Obaveza'; readonly obaveza: ObavezaZaPrikaz };

export interface DanPlana {
  readonly dan: Datum;
  /** Prvo Događaji po satu, pa Obaveze. */
  readonly stavke: readonly StavkaPlana[];
}

/** Koliko se dana nakon današnjeg pokazuje pojedinačno. */
const SLJEDECIH_DANA = 3;

/** Planovi: Obaveze za napraviti danas (i one koje kasne), Obaveze bez roka i što dolazi u sljedećim danima. */
export interface PlanoviDanas {
  /** Rok danas ili ranije: prvo one koje kasne, pa današnje; gotove danas ostaju (s kvačicom). */
  readonly zaNapraviti: readonly ObavezaZaPrikaz[];
  /** Obaveze bez roka koje nisu gotove (ili su gotove danas). */
  readonly bezRoka: readonly ObavezaZaPrikaz[];
  /** Sljedeća tri dana s Događajima i Obavezama (dani bez ičega se preskaču). */
  readonly sljedeciDani: readonly DanPlana[];
  /** Sve poslije sljedeća tri dana, po datumu. */
  readonly kasnije: readonly StavkaPlana[];
  /** Koliko je Obaveza iz „Za napraviti“ gotovo. */
  readonly gotovo: number;
  /** Koliko Obaveza kasni. */
  readonly kasni: number;
}

export function planoviDanas(podaci: PodaciJezgre, danas: Datum): PlanoviDanas {
  const vidljive = obaveze(podaci)
    .filter((o) => !o.gotova || datumGotove(o) === danas)
    .map((o) => ({ ...o, kasni: !o.gotova && o.rok !== undefined && o.rok < danas }))
    .sort((a, b) => (a.rok ?? '').localeCompare(b.rok ?? ''));
  const zaNapraviti = vidljive.filter((o) => o.rok !== undefined && o.rok <= danas);
  // Buduće Stavke po datumu: na isti dan prvo Događaji (po satu), pa Obaveze.
  const buduce: { dan: Datum; stavka: StavkaPlana }[] = [
    ...poVremenu(dogadaji(podaci).filter((d) => d.dan > danas)).map((dogadaj) => ({
      dan: dogadaj.dan,
      stavka: { vrsta: 'Događaj', dogadaj } as const,
    })),
    ...vidljive
      .filter((o) => o.rok !== undefined && o.rok > danas)
      .map((obaveza) => ({ dan: obaveza.rok!, stavka: { vrsta: 'Obaveza', obaveza } as const })),
  ].sort((a, b) => a.dan.localeCompare(b.dan)); // stabilno: unutar dana ostaje redoslijed gore
  const zadnjiBlizi = dodajDane(danas, SLJEDECIH_DANA);
  const sljedeciDani = Array.from({ length: SLJEDECIH_DANA }, (_, i) => dodajDane(danas, i + 1))
    .map((dan) => ({ dan, stavke: buduce.filter((b) => b.dan === dan).map((b) => b.stavka) }))
    .filter((d) => d.stavke.length > 0);
  return {
    zaNapraviti,
    bezRoka: vidljive.filter((o) => o.rok === undefined),
    sljedeciDani,
    kasnije: buduce.filter((b) => b.dan > zadnjiBlizi).map((b) => b.stavka),
    gotovo: zaNapraviti.filter((o) => o.gotova).length,
    kasni: zaNapraviti.filter((o) => o.kasni).length,
  };
}

/** Red na današnjoj vremenskoj crti: Događaj ili oznaka „sada“. */
export type StavkaCrte = { readonly vrsta: 'Događaj'; readonly dogadaj: Dogadaj } | { readonly vrsta: 'sada' };

/** Današnji Događaji po vremenu (cijeli dan prvi) s oznakom „sada“ iza onih kojima je sat prošao.
 *  Bez današnjih Događaja crta je prazna. */
export function crtaDanas(podaci: PodaciJezgre, sada: Trenutak): readonly StavkaCrte[] {
  const danas = sada.slice(0, 10);
  const sat = sada.slice(11, 16);
  const danasnji = poVremenu(dogadaji(podaci).filter((d) => d.dan === danas));
  if (danasnji.length === 0) return [];
  const prosli = danasnji.filter((d) => d.sat === undefined || d.sat <= sat);
  const buduci = danasnji.filter((d) => d.sat !== undefined && d.sat > sat);
  const naCrti = (dogadaj: Dogadaj) => ({ vrsta: 'Događaj', dogadaj }) as const;
  return [...prosli.map(naCrti), { vrsta: 'sada' }, ...buduci.map(naCrti)];
}

/** Prvi današnji Događaj iza oznake „sada“ (za karticu Planovi). */
export function sljedeciDogadajDanas(podaci: PodaciJezgre, sada: Trenutak): Dogadaj | undefined {
  const crta = crtaDanas(podaci, sada);
  const iza = crta.slice(crta.findIndex((s) => s.vrsta === 'sada') + 1);
  return iza.find((s) => s.vrsta === 'Događaj')?.dogadaj;
}

/** Događaji po danu i satu; cijeli dan ide prije onih sa satom. */
function poVremenu(d: readonly Dogadaj[]): Dogadaj[] {
  return [...d].sort((a, b) => a.dan.localeCompare(b.dan) || (a.sat ?? '').localeCompare(b.sat ?? ''));
}

function zaPrikaz(podaci: PodaciJezgre, s: Stavka): StavkaZaPrikaz {
  if (s.vrsta === 'Prijenos') return { ...s, stednja: jeStednja(s) };
  // Nepoznata Kategorija (ne bi se smjelo dogoditi) prikazuje se kao Razno, koje je zadnje u popisu.
  const kategorije = kategorijeVrste(podaci, s.vrsta);
  return { ...s, kategorija: kategorije.find((k) => k.id === s.kategorija) ?? razno(kategorije) };
}

/** Štednja je Prijenos u Štedni Novčanik. */
function jeStednja(s: Stavka): boolean {
  return s.vrsta === 'Prijenos' && s.u === 'Štedni';
}

/** Dan kad je Obaveza označena kao gotova. */
function datumGotove(o: Obaveza): Datum | undefined {
  return o.gotova?.slice(0, 10);
}

/** Dan kad se Stavka dogodila. */
function datumStavke(s: Stavka): Datum {
  return s.kada.slice(0, 10);
}

function razno(kategorije: readonly Kategorija[]): Kategorija {
  return kategorije.find((k) => k.naziv === 'Razno')!;
}

export function stavka(podaci: PodaciJezgre, id: string): Stavka | undefined {
  return podaci.stavke.find((s) => s.id === id);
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

/** Datum `dana` dana poslije (ili prije, ako je negativno). */
export function dodajDane(datum: Datum, dana: number): Datum {
  return new Date(uUtc(datum).getTime() + dana * DAN_MS).toISOString().slice(0, 10);
}

/** Dan plaće prije sljedeće (PRIVREMENO do #10: iz kalendara, kao sljedeciDanPlace). */
function proslaPlaca(danas: Datum, danPlace: number): Datum {
  return danPlaceUMjesecu(sljedeciDanPlace(danas, danPlace), -1, danPlace);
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
