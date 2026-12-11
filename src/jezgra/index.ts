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
/** Kategorija Razno među troškovima (zadnja u popisu; u nju ide i Usklađivanje). */
export const KATEGORIJA_RAZNO_TROSKA = 'razno';

/** Ono što imaju sve Stavke s novcem. */
interface NovacUStavci {
  readonly iznos: Iznos;
  readonly kada: Trenutak;
  /** Neobavezno, npr. „Ručak s kolegama“. */
  readonly opis?: string;
}

/** Trošak ili Prihod nastao Usklađivanjem Novčanika. */
interface MozeBitiUskladivanje {
  readonly uskladivanje?: boolean;
}

export interface NoviTrosak extends NovacUStavci, MozeBitiUskladivanje {
  readonly vrsta: 'Trošak';
  /** id Kategorije troškova */
  readonly kategorija: string;
  readonly novcanik: Novcanik;
}

export interface NoviPrihod extends NovacUStavci, MozeBitiUskladivanje {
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

/** Dan u tjednu: 1 je ponedjeljak, 7 nedjelja. */
export type DanUTjednu = 1 | 2 | 3 | 4 | 5 | 6 | 7;

export const VRSTE_PONAVLJANJA = ['Dnevno', 'Tjedno', 'Mjesečno', 'Godišnje'] as const;
export type VrstaPonavljanja = (typeof VRSTE_PONAVLJANJA)[number];

/** Pravilo po kojem se računaju termini Ponavljajuće stavke. Mjesečno i godišnje pamte dan
 *  (i mjesec) prvog termina; dan kojeg u mjesecu nema postaje zadnji dan tog mjeseca. */
export type Ponavljanje =
  | { readonly vrsta: 'Dnevno' }
  | { readonly vrsta: 'Tjedno'; readonly dani: readonly DanUTjednu[] }
  | { readonly vrsta: 'Mjesečno'; readonly dan: number }
  | { readonly vrsta: 'Godišnje'; readonly dan: number; readonly mjesec: number };

/** Obaveza: nešto što treba napraviti, po želji do roka. */
export interface NovaObaveza {
  readonly naziv: string;
  /** Bez roka Obaveza nije vezana uz dan. */
  readonly rok?: Datum;
  /** Ponavljajuća Obaveza (mora imati rok): kad se označi gotovom, stvara se sljedeća. */
  readonly ponavljanje?: Ponavljanje;
  /** Ulazi u Konstantnost (prekidač „Prati Konstantnost“). */
  readonly pratiKonstantnost?: boolean;
}

/** Događaj: nešto što se dogodi u određeno vrijeme (dan i sat, ili cijeli dan); nema kvačicu. */
export interface NoviDogadaj {
  readonly naziv: string;
  readonly dan: Datum;
  /** 'HH:MM'; bez sata Događaj traje cijeli dan. */
  readonly sat?: string;
  /** Ponavljajući Događaj: `dan` je prvi termin, ostali se računaju iz pravila. */
  readonly ponavljanje?: Ponavljanje;
  /** Ulazi u Konstantnost (prekidač „Prati Konstantnost“): nakon svog vremena dobiva Ishod. */
  readonly pratiKonstantnost?: boolean;
}

export interface Dogadaj extends NoviDogadaj {
  readonly id: string;
  /** Termini Ponavljajućeg Događaja koji su obrisani ili zamijenjeni zasebnim Događajem. */
  readonly iznimke?: readonly Datum[];
  /** Označeni Ishodi termina Ponavljajućeg Događaja; termin kojeg tu nema je neoznačen. */
  readonly ishodi?: Readonly<Record<Datum, OznacenIshod>>;
  /** Ranija pravila Ponavljajućeg Događaja, svako od svog dana do početka sljedećeg (ili `dan`);
   *  pamte se da prošli termini i Konstantnost ostanu kakvi su bili kad se promijene svi termini. */
  readonly ranije?: readonly { readonly dan: Datum; readonly ponavljanje: Ponavljanje }[];
}

export const ISHODI = ['odrađeno', 'propušteno', 'neoznačeno'] as const;
/** Ishod jednog termina praćenog Događaja. Neoznačeno nije propušteno. */
export type Ishod = (typeof ISHODI)[number];
type OznacenIshod = Exclude<Ishod, 'neoznačeno'>;

/** Račun: iznos za platiti do roka. Živi samo u Financijama; plaćen postaje Trošak u Kategoriji Računi. */
export interface NoviRacun {
  readonly naziv: string;
  readonly iznos: Iznos;
  readonly rok: Datum;
  /** Ponavljajući Račun: kad se plati, stvara se sljedeći sa zadnjim plaćenim iznosom. */
  readonly ponavljanje?: Ponavljanje;
}

export interface Racun extends NoviRacun {
  readonly id: string;
  /** Ponavljajući: sljedeći Račun stvoren plaćanjem ovoga (Poništi ga miče). */
  readonly sljedeci?: string;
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
  /** Ponavljajuća: sljedeća Obaveza stvorena kvačicom na ovoj (Poništi je miče). */
  readonly sljedeca?: string;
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
  /** Novi naziv i boja početnih Kategorija troškova koje je korisnik uredio (po id-u). */
  readonly uredjenePocetneKategorije?: Readonly<Record<string, NazivIBoja>>;
  readonly obaveze?: readonly Obaveza[];
  readonly dogadaji?: readonly Dogadaj[];
  readonly racuni?: readonly Racun[];
  readonly pretplate?: readonly Pretplata[];
  readonly dugovanja?: readonly Dugovanje[];
  /** Shopping lista: Dućani, svaki sa svojim Artiklima. */
  readonly ducani?: readonly Ducan[];
  /** Kada je zadnji put napravljena sigurnosna kopija (Izvezi podatke). */
  readonly zadnjiIzvoz?: Trenutak;
  /** Dan prvog pokretanja: prva Očekivana plaća je prvi dan plaće od tada. */
  readonly zapoceto?: Datum;
  /** Zadnji iznos prebačen u Štednju; nudi se pri sljedećoj potvrdi plaće. */
  readonly redovitaStednja?: Iznos;
}

export function noviPodaci(): PodaciJezgre {
  return { stavke: [] };
}

// ── Naredbe ──

/** Pravilo Jezgre je prekršeno; poruka je za korisnika. */
export class GreskaJezgre extends Error {}

/** Prvo pokretanje: Početno stanje svakog Novčanika (nije Prihod) i postavke plaće. */
export function zapocni(podaci: PodaciJezgre, prvo: PrvoPokretanje, danas?: Datum): PodaciJezgre {
  const { iznos, dan } = prvo.placa;
  if (!Number.isInteger(dan) || dan < 1 || dan > 31) throw new GreskaJezgre('Dan plaće mora biti od 1 do 31.');
  if (!(iznos > 0)) throw new GreskaJezgre('Upiši iznos plaće.');
  return {
    ...podaci,
    pocetnaStanja: { ...prvo.pocetnaStanja },
    placa: { iznos, dan },
    ...(danas ? { zapoceto: danas } : {}),
  };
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
  // Usklađivanje ostaje usklađivanje i kad mu se promijeni iznos ili Novčanik.
  const uskladivanje = stara.vrsta !== 'Prijenos' && stara.uskladivanje;
  const nova = provjerenaStavka(
    podaci,
    uskladivanje && promjena.vrsta !== 'Prijenos' ? { ...promjena, uskladivanje } : promjena,
    id,
    stara.kada,
  );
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

/** Usklađivanje: Stanje Novčanika postaje stvarno stanje. Razlika se upisuje kao Trošak (manje)
 *  ili Prihod (više) u Kategoriji Razno, označen kao usklađivanje. */
export function uskladiNovcanik(
  podaci: PodaciJezgre,
  novcanik: Novcanik,
  stvarno: Iznos,
  kada: Trenutak,
): PodaciJezgre {
  if (!Number.isInteger(stvarno)) throw new GreskaJezgre('Upiši stanje.');
  const razlika = razlikaUskladivanja(podaci, novcanik, stvarno);
  if (!razlika) throw new GreskaJezgre(`${novcanik} je već usklađen.`);
  const kategorija = razlika.vrsta === 'Trošak' ? KATEGORIJA_RAZNO_TROSKA : KATEGORIJA_UPISANOG_PRIHODA;
  return dodajStavku(podaci, { ...razlika, kategorija, novcanik, kada, uskladivanje: true });
}

/** Što bi Usklađivanje upisalo: Trošak ako je stvarno manje, Prihod ako je više; bez razlike ništa. */
export function razlikaUskladivanja(
  podaci: PodaciJezgre,
  novcanik: Novcanik,
  stvarno: Iznos,
): { readonly vrsta: VrstaSKategorijom; readonly iznos: Iznos } | undefined {
  const razlika = stvarno - stanje(podaci, novcanik);
  if (razlika === 0) return undefined;
  return razlika < 0 ? { vrsta: 'Trošak', iznos: -razlika } : { vrsta: 'Prihod', iznos: razlika };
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
  return { vrsta, kategorija, novcanik, ...zajednicko, ...(promjena.uskladivanje ? { uskladivanje: true } : {}) };
}

export const NAJDULJI_NAZIV_KATEGORIJE = 20;

/** Ono što korisnik upisuje za Kategoriju (novu ili postojeću). */
export type NazivIBoja = Omit<Kategorija, 'id'>;
export type NovaKategorija = NazivIBoja;

/** „  Ho   bi “ → „Ho bi“ */
function srediNaziv(naziv: string): string {
  return naziv.trim().replace(/\s+/g, ' ');
}

/** Dodaje Kategoriju troškova iza postojećih. Naziv mora biti jedinstven (bez obzira na velika i mala slova). */
export function dodajKategoriju(podaci: PodaciJezgre, nova: NovaKategorija): PodaciJezgre {
  const naziv = provjereniNazivKategorije(podaci, nova.naziv);
  const id = (podaci.zadnjiId ?? 0) + 1;
  const kategorija: Kategorija = { id: `k${id}`, naziv, boja: nova.boja };
  return { ...podaci, dodaneKategorije: [...(podaci.dodaneKategorije ?? []), kategorija], zadnjiId: id };
}

/** Razno, Računi i Pretplate pune se same (Usklađivanje, plaćanje Računa, potvrda plaće), pa zadržavaju naziv. */
export function smijeSePreimenovati(idKategorije: string): boolean {
  return ![KATEGORIJA_RAZNO_TROSKA, KATEGORIJA_RACUNA, KATEGORIJA_PRETPLATA].includes(idKategorije);
}

/** Novi naziv i boja Kategorije troškova; Stavke pamte id, pa ostaju u njoj. */
export function urediKategoriju(podaci: PodaciJezgre, id: string, promjena: NazivIBoja): PodaciJezgre {
  const stara = kategorijeTroskova(podaci).find((k) => k.id === id);
  if (!stara) throw new Error(`Kategorija ${id} ne postoji.`);
  const naziv = provjereniNazivKategorije(podaci, promjena.naziv, id);
  if (!smijeSePreimenovati(id) && naziv !== stara.naziv) {
    throw new GreskaJezgre(`${stara.naziv} se ne može preimenovati.`);
  }
  const uredjena = { naziv, boja: promjena.boja };
  const dodane = podaci.dodaneKategorije ?? [];
  return dodane.some((k) => k.id === id)
    ? { ...podaci, dodaneKategorije: dodane.map((k) => (k.id === id ? { id, ...uredjena } : k)) }
    : { ...podaci, uredjenePocetneKategorije: { ...podaci.uredjenePocetneKategorije, [id]: uredjena } };
}

/** Sređen naziv Kategorije: upisan, ne predug i ne tuđi (vlastiti, uz `id`, smije ostati). */
function provjereniNazivKategorije(podaci: PodaciJezgre, upisan: string, id?: string): string {
  const naziv = srediNaziv(upisan);
  if (!naziv) throw new GreskaJezgre('Upiši naziv Kategorije.');
  if (naziv.length > NAJDULJI_NAZIV_KATEGORIJE) {
    throw new GreskaJezgre(`Naziv Kategorije može imati najviše ${NAJDULJI_NAZIV_KATEGORIJE} znakova.`);
  }
  const postojeca = kategorijaPoNazivu(podaci, naziv);
  if (postojeca && postojeca.id !== id) throw new GreskaJezgre(`Kategorija ${postojeca.naziv} već postoji.`);
  return naziv;
}

/**
 * Kreni ispočetka s Financijama: brišu se svi Troškovi, Prihodi i Prijenosi, a sadašnja Stanja postaju
 * Početna stanja (novac na računima ostaje isti). Pregled kreće od `danas`. Plaćeni Računi se brišu
 * (njihov je Trošak obrisan); neplaćeni Računi, Pretplate, Planovi i Kategorije ostaju.
 */
export function kreniIspocetkaSFinancijama(podaci: PodaciJezgre, danas: Datum): PodaciJezgre {
  const pocetnaStanja = Object.fromEntries(NOVCANICI.map((n) => [n, stanje(podaci, n)])) as Record<Novcanik, Iznos>;
  return {
    ...podaci,
    pocetnaStanja,
    stavke: [],
    racuni: popis(podaci, 'racuni').filter((r) => !trosakPlacanja(podaci, r)),
    zapoceto: danas,
  };
}

// ── Shopping lista ──

/** Nešto što treba kupiti, u jednom Dućanu. */
export interface Artikl {
  readonly id: string;
  readonly naziv: string;
  readonly kupljeno?: boolean;
}

/** Dućan na Shopping listi i Artikli koje u njemu treba kupiti. */
export interface Ducan {
  readonly id: string;
  readonly naziv: string;
  readonly artikli: readonly Artikl[];
}

export interface ShoppingLista {
  /** Dućani redom kojim su dodani; u svakom kupljeni Artikli idu na kraj. */
  readonly ducani: readonly (Ducan & { readonly artikli: readonly (Artikl & { readonly kupljeno: boolean })[] })[];
  /** Koliko Artikala još nije kupljeno. */
  readonly zaKupiti: number;
}

export const NAJDULJI_NAZIV_DUCANA = 30;
export const NAJDULJI_NAZIV_ARTIKLA = 60;

function ducani(podaci: PodaciJezgre): readonly Ducan[] {
  return podaci.ducani ?? [];
}

export function shoppingLista(podaci: PodaciJezgre): ShoppingLista {
  const sviDucani = ducani(podaci).map((d) => {
    const artikli = d.artikli.map((a) => ({ ...a, kupljeno: a.kupljeno === true }));
    return { ...d, artikli: [...artikli.filter((a) => !a.kupljeno), ...artikli.filter((a) => a.kupljeno)] };
  });
  const zaKupiti = sviDucani.reduce((n, d) => n + d.artikli.filter((a) => !a.kupljeno).length, 0);
  return { ducani: sviDucani, zaKupiti };
}

export function dodajDucan(podaci: PodaciJezgre, upisan: string): PodaciJezgre {
  const naziv = srediNaziv(upisan);
  if (!naziv) throw new GreskaJezgre('Upiši naziv Dućana.');
  if (naziv.length > NAJDULJI_NAZIV_DUCANA) {
    throw new GreskaJezgre(`Naziv Dućana može imati najviše ${NAJDULJI_NAZIV_DUCANA} znakova.`);
  }
  const isti = ducani(podaci).find((d) => d.naziv.toLocaleLowerCase('hr') === naziv.toLocaleLowerCase('hr'));
  if (isti) throw new GreskaJezgre(`Dućan ${isti.naziv} već postoji.`);
  const id = (podaci.zadnjiId ?? 0) + 1;
  return { ...podaci, ducani: [...ducani(podaci), { id: `d${id}`, naziv, artikli: [] }], zadnjiId: id };
}

export function obrisiDucan(podaci: PodaciJezgre, id: string): PodaciJezgre {
  if (!ducani(podaci).some((d) => d.id === id)) throw new Error(`Dućan ${id} ne postoji.`);
  return { ...podaci, ducani: ducani(podaci).filter((d) => d.id !== id) };
}

/** Poništi brisanja: Dućan se vraća sa svim Artiklima na isto mjesto. */
export function vratiDucan(podaci: PodaciJezgre, obrisan: Ducan, mjesto: number): PodaciJezgre {
  if (ducani(podaci).some((d) => d.id === obrisan.id)) throw new Error(`Dućan ${obrisan.id} već postoji.`);
  const popis = [...ducani(podaci)];
  popis.splice(mjesto, 0, obrisan);
  return { ...podaci, ducani: popis };
}

export function dodajArtikl(podaci: PodaciJezgre, idDucana: string, upisan: string): PodaciJezgre {
  const naziv = srediNaziv(upisan);
  if (!naziv) throw new GreskaJezgre('Upiši što trebaš kupiti.');
  if (naziv.length > NAJDULJI_NAZIV_ARTIKLA) {
    throw new GreskaJezgre(`Može imati najviše ${NAJDULJI_NAZIV_ARTIKLA} znakova.`);
  }
  if (!ducani(podaci).some((d) => d.id === idDucana)) throw new Error(`Dućan ${idDucana} ne postoji.`);
  const id = (podaci.zadnjiId ?? 0) + 1;
  return {
    ...promijeniArtikle(podaci, (d) => (d.id === idDucana ? [...d.artikli, { id: `a${id}`, naziv }] : d.artikli)),
    zadnjiId: id,
  };
}

export function oznaciKupljeno(podaci: PodaciJezgre, idArtikla: string, kupljeno: boolean): PodaciJezgre {
  return promijeniArtikle(podaci, (d) =>
    d.artikli.map((a) => (a.id === idArtikla ? { id: a.id, naziv: a.naziv, ...(kupljeno && { kupljeno }) } : a)),
  );
}

export function obrisiArtikl(podaci: PodaciJezgre, idArtikla: string): PodaciJezgre {
  return promijeniArtikle(podaci, (d) => d.artikli.filter((a) => a.id !== idArtikla));
}

/** Makni kupljeno: briše sve kupljene Artikle iz svih Dućana. */
export function obrisiKupljeno(podaci: PodaciJezgre): PodaciJezgre {
  return promijeniArtikle(podaci, (d) => d.artikli.filter((a) => !a.kupljeno));
}

function promijeniArtikle(podaci: PodaciJezgre, novi: (d: Ducan) => readonly Artikl[]): PodaciJezgre {
  return { ...podaci, ducani: ducani(podaci).map((d) => ({ ...d, artikli: novi(d) })) };
}

/** Bilježi izvoz (sigurnosnu kopiju); kopija se radi od podataka s tim zapisom, pa uvoz vraća isto stanje. */
export function zabiljeziIzvoz(podaci: PodaciJezgre, sada: Trenutak): PodaciJezgre {
  return { ...podaci, zadnjiIzvoz: sada };
}

/** Koliko dana smije proći od zadnjeg izvoza (ili od prvog pokretanja) prije podsjetnika. */
const DANA_DO_PODSJETNIKA_NA_IZVOZ = 7;

/** Podsjetnik na izvoz: zadnji izvoz (ili, bez njega, prvo pokretanje) stariji je od 7 dana. */
export function trebaPodsjetitiNaIzvoz(podaci: PodaciJezgre, danas: Datum): boolean {
  const od = podaci.zadnjiIzvoz ? datumTrenutka(podaci.zadnjiIzvoz) : podaci.zapoceto;
  return !od || dodajDane(od, DANA_DO_PODSJETNIKA_NA_IZVOZ) < danas;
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
  return promijeniObavezu(podaci, id, ({ rok: _, ponavljanje: __, pratiKonstantnost: ___, ...o }) => ({
    ...o,
    ...nova,
  }));
}

export function obrisiObavezu(podaci: PodaciJezgre, id: string): PodaciJezgre {
  if (!obaveze(podaci).some((o) => o.id === id)) throw new Error(`Obaveza ${id} ne postoji.`);
  return { ...podaci, obaveze: obaveze(podaci).filter((o) => o.id !== id) };
}

/** Vraća obrisanu Obavezu točno kakva je bila (Poništi). */
export function vratiObavezu(podaci: PodaciJezgre, obrisana: Obaveza | ObavezaZaPrikaz): PodaciJezgre {
  if (obaveze(podaci).some((o) => o.id === obrisana.id)) throw new Error(`Obaveza ${obrisana.id} već postoji.`);
  // Iz popisa stiže s izračunatim „kasni“; sprema se samo ono što Obaveza jest.
  const { kasni: _, ...obaveza } = obrisana as ObavezaZaPrikaz;
  return { ...podaci, obaveze: [...obaveze(podaci), obaveza] };
}

/** Pravila za naziv i rok, ista pri dodavanju i uređivanju. */
function provjerenaObaveza(nova: NovaObaveza): NovaObaveza {
  const naziv = srediNaziv(nova.naziv);
  if (!naziv) throw new GreskaJezgre('Upiši naziv Obaveze.');
  if (naziv.length > NAJDULJI_NAZIV_OBAVEZE) {
    throw new GreskaJezgre(`Naziv Obaveze može imati najviše ${NAJDULJI_NAZIV_OBAVEZE} znakova.`);
  }
  if (nova.ponavljanje && !nova.rok) throw new GreskaJezgre('Ponavljajuća Obaveza treba rok.');
  return {
    naziv,
    ...(nova.rok ? { rok: nova.rok } : {}),
    ...(nova.ponavljanje ? { ponavljanje: provjerenoPravilo(nova.ponavljanje) } : {}),
    ...(nova.pratiKonstantnost ? { pratiKonstantnost: true } : {}),
  };
}

export function dodajDogadaj(podaci: PodaciJezgre, novi: NoviDogadaj): PodaciJezgre {
  const id = (podaci.zadnjiId ?? 0) + 1;
  const dogadaj: Dogadaj = { id: String(id), ...provjereniDogadaj(novi) };
  return { ...podaci, dogadaji: [...dogadaji(podaci), dogadaj], zadnjiId: id };
}

/** Novi naziv, dan i sat (bez sata: cijeli dan). */
export function urediDogadaj(podaci: PodaciJezgre, id: string, promjena: NoviDogadaj): PodaciJezgre {
  const novi = provjereniDogadaj(promjena);
  // Izuzeti termini i označeni Ishodi ostaju i kad se promijene svi ostali.
  return promijeniDogadaj(podaci, id, (d) => ({
    id,
    ...novi,
    ...(d.iznimke ? { iznimke: d.iznimke } : {}),
    ...(d.ishodi ? { ishodi: d.ishodi } : {}),
    ...(d.ranije && novi.ponavljanje ? { ranije: d.ranije } : {}),
  }));
}

/** Promjena svih termina Ponavljajućeg Događaja, otvorenog na jednom terminu. Ako dan nije
 *  promijenjen, prvi termin i dan u mjesecu (ili godini) ostaju kakvi su bili; bez ponavljanja
 *  ostaje jedan Događaj na otvorenom terminu. */
export function urediSveTermine(podaci: PodaciJezgre, id: string, termin: Datum, promjena: NoviDogadaj): PodaciJezgre {
  const postojeci = dogadaji(podaci).find((d) => d.id === id);
  if (!postojeci) throw new Error(`Događaj ${id} ne postoji.`);
  const { ponavljanje } = promjena;
  const staro = postojeci.ponavljanje;
  if (!ponavljanje || !staro) return urediDogadaj(podaci, id, promjena);
  const prvi = postojeci.dan;
  const istoPravilo =
    ponavljanje.vrsta === staro.vrsta &&
    (ponavljanje.vrsta !== 'Tjedno' || String(ponavljanje.dani) === String((staro as typeof ponavljanje).dani));
  if (promjena.dan === termin && istoPravilo) {
    // Isti raspored (npr. drugi sat): mjesečno i godišnje ostaju vezani uz dan prvog termina.
    const pravilo = ponavljanje.vrsta === 'Mjesečno' || ponavljanje.vrsta === 'Godišnje' ? staro : ponavljanje;
    return urediDogadaj(podaci, id, { ...promjena, dan: prvi, ponavljanje: pravilo });
  }
  // Novi raspored vrijedi od novog početka; dotadašnji se pamti za prošle termine.
  const novi = urediDogadaj(podaci, id, promjena);
  if (promjena.dan <= prvi) return novi;
  return promijeniDogadaj(novi, id, (d) => ({
    ...d,
    ranije: [...(d.ranije ?? []), { dan: prvi, ponavljanje: staro }],
  }));
}

/** Jedan termin Ponavljajućeg Događaja postaje zaseban Događaj; ostali termini ostaju isti. */
export function urediTermin(podaci: PodaciJezgre, id: string, termin: Datum, promjena: NoviDogadaj): PodaciJezgre {
  const { ponavljanje: _, ...samoOvaj } = promjena;
  const ishod = dogadaj(podaci, id)?.ishodi?.[termin];
  const s = dodajDogadaj(obrisiTermin(podaci, id, termin), samoOvaj);
  // Označen Ishod ide s terminom.
  return ishod ? promijeniDogadaj(s, String(s.zadnjiId), (d) => ({ ...d, ishodi: { [d.dan]: ishod } })) : s;
}

/** Briše samo jedan termin Ponavljajućeg Događaja. */
export function obrisiTermin(podaci: PodaciJezgre, id: string, termin: Datum): PodaciJezgre {
  return promijeniDogadaj(podaci, id, (d) => {
    if (!d.ponavljanje) throw new Error(`Događaj ${id} nije Ponavljajući.`);
    return { ...d, iznimke: [...(d.iznimke ?? []), termin] };
  });
}

/** Vraća obrisani termin (Poništi). */
export function vratiTermin(podaci: PodaciJezgre, id: string, termin: Datum): PodaciJezgre {
  return promijeniDogadaj(podaci, id, ({ iznimke = [], ...d }) => {
    const ostale = iznimke.filter((x) => x !== termin);
    return ostale.length ? { ...d, iznimke: ostale } : d;
  });
}

/** Ishod termina praćenog Događaja kojemu je vrijeme prošlo; „neoznačeno“ briše oznaku. */
export function oznaciIshod(
  podaci: PodaciJezgre,
  id: string,
  termin: Datum,
  ishod: Ishod,
  sada: Trenutak,
): PodaciJezgre {
  const d = dogadaj(podaci, id);
  if (!d || terminiSaIshodom(d, termin, termin).length === 0) {
    throw new Error(`${termin} nije termin praćenog Događaja ${id}.`);
  }
  if (!jeProsao({ ...d, dan: termin }, sada)) throw new GreskaJezgre('Ishod se označava nakon vremena termina.');
  return promijeniDogadaj(podaci, id, ({ ishodi = {}, ...x }) => {
    const { [termin]: _, ...ostali } = ishodi;
    const novi = ishod === 'neoznačeno' ? ostali : { ...ostali, [termin]: ishod };
    return Object.keys(novi).length ? { ...x, ishodi: novi } : x;
  });
}

/** Termini praćenog Događaja od..do: oni dobivaju Ishod i ulaze u Konstantnost. */
function terminiSaIshodom(d: Dogadaj, od: Datum, do_: Datum): Dogadaj[] {
  if (!d.pratiKonstantnost) return [];
  if (!d.ponavljanje) return terminiDogadaja(d, od, do_);
  // Prošli termini po ranijim pravilima, svaki do početka sljedećeg.
  const pocetci = [...(d.ranije ?? []).map((r) => r.dan), d.dan];
  const poRanijim = (d.ranije ?? []).flatMap((r, i) => {
    const doKraja = dodajDane(pocetci[i + 1], -1);
    return terminiDogadaja({ ...d, ...r }, od, doKraja < do_ ? doKraja : do_);
  });
  // Označen dan ostaje termin i kad se pravilo ili početak promijene: bitno je da je taj dan odrađen.
  const poPravilu = [...poRanijim, ...terminiDogadaja(d, od, do_)];
  const oznaceni = Object.keys(d.ishodi ?? {})
    .filter((dan) => dan >= od && dan <= do_ && !d.iznimke?.includes(dan) && !poPravilu.some((t) => t.dan === dan))
    .map((dan) => ({ ...d, dan }));
  return poVremenu([...poPravilu, ...oznaceni]);
}

/** Termin je prošao kad mu je došao sat; Događaj za cijeli dan prolazi na početku dana (kao na crti). */
function jeProsao(d: { dan: Datum; sat?: string }, sada: Trenutak): boolean {
  const danas = datumTrenutka(sada);
  return d.dan < danas || (d.dan === danas && (d.sat ?? '') <= sada.slice(11, 16));
}

function promijeniDogadaj(podaci: PodaciJezgre, id: string, promjena: (d: Dogadaj) => Dogadaj): PodaciJezgre {
  if (!dogadaji(podaci).some((d) => d.id === id)) throw new Error(`Događaj ${id} ne postoji.`);
  return { ...podaci, dogadaji: dogadaji(podaci).map((d) => (d.id === id ? promjena(d) : d)) };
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
  return {
    naziv,
    dan: novi.dan,
    ...(novi.sat ? { sat: novi.sat } : {}),
    ...(novi.ponavljanje ? { ponavljanje: provjerenoPravilo(novi.ponavljanje) } : {}),
    ...(novi.pratiKonstantnost ? { pratiKonstantnost: true } : {}),
  };
}

/** Događaj kakav je spremljen (Ponavljajući sa svim terminima i iznimkama). */
export function dogadaj(podaci: PodaciJezgre, id: string): Dogadaj | undefined {
  return dogadaji(podaci).find((d) => d.id === id);
}

function dogadaji(podaci: PodaciJezgre): readonly Dogadaj[] {
  return podaci.dogadaji ?? [];
}

// Računi i Pretplate: popisi sa stalnim id-om (isti obrazac dodaj, uredi, obriši, vrati).

/** Popisi u podacima koji se uređuju po id-u. */
interface Popisi {
  readonly racuni: Racun;
  readonly pretplate: Pretplata;
  readonly dugovanja: Dugovanje;
}
const IME_POPISA = { racuni: 'Račun', pretplate: 'Pretplata', dugovanja: 'Dugovanje' } as const;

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

// ── Dugovanja ──

/** Moje: ja dugujem nekome. Meni: netko duguje meni. */
export const SMJEROVI_DUGOVANJA = ['Moje', 'Meni'] as const;
export type SmjerDugovanja = (typeof SMJEROVI_DUGOVANJA)[number];

/** Novac koji dugujem nekome ili netko meni; ne mijenja Stanja (samo podsjetnik). */
export interface NovoDugovanje {
  readonly smjer: SmjerDugovanja;
  readonly osoba: string;
  readonly iznos: Iznos;
  readonly opis?: string;
}

export interface Dugovanje extends NovoDugovanje {
  readonly id: string;
}

export interface DugovanjaPopis {
  readonly moja: readonly Dugovanje[];
  readonly meni: readonly Dugovanje[];
  readonly ukupnoMoja: Iznos;
  readonly ukupnoMeni: Iznos;
}

export const NAJDULJE_IME_OSOBE = 40;

export function dugovanja(podaci: PodaciJezgre): DugovanjaPopis {
  const sva = popis(podaci, 'dugovanja');
  const moja = sva.filter((d) => d.smjer === 'Moje');
  const meni = sva.filter((d) => d.smjer === 'Meni');
  const zbrojDugovanja = (popisDugovanja: readonly Dugovanje[]) => popisDugovanja.reduce((u, d) => u + d.iznos, 0);
  return { moja, meni, ukupnoMoja: zbrojDugovanja(moja), ukupnoMeni: zbrojDugovanja(meni) };
}

export function dodajDugovanje(podaci: PodaciJezgre, novo: NovoDugovanje): PodaciJezgre {
  return dodajUPopis(podaci, 'dugovanja', provjerenoDugovanje(novo));
}

export function urediDugovanje(podaci: PodaciJezgre, id: string, promjena: NovoDugovanje): PodaciJezgre {
  const novo = provjerenoDugovanje(promjena);
  return promijeniUPopisu(podaci, 'dugovanja', id, () => ({ id, ...novo }));
}

/** Vraćeno ili obrisano: miče se s popisa. */
export function obrisiDugovanje(podaci: PodaciJezgre, id: string): PodaciJezgre {
  return obrisiIzPopisa(podaci, 'dugovanja', id);
}

export function vratiDugovanje(podaci: PodaciJezgre, obrisano: Dugovanje): PodaciJezgre {
  return vratiUPopis(podaci, 'dugovanja', obrisano);
}

function provjerenoDugovanje({ smjer, osoba: upisana, iznos, opis: upisan }: NovoDugovanje): NovoDugovanje {
  const osoba = srediNaziv(upisana);
  if (!osoba) throw new GreskaJezgre(smjer === 'Moje' ? 'Upiši komu duguješ.' : 'Upiši tko ti duguje.');
  if (osoba.length > NAJDULJE_IME_OSOBE)
    throw new GreskaJezgre(`Ime može imati najviše ${NAJDULJE_IME_OSOBE} znakova.`);
  if (!Number.isInteger(iznos) || iznos <= 0) throw new GreskaJezgre('Upiši iznos.');
  const opis = upisan?.trim();
  if (opis && opis.length > NAJDULJI_OPIS) throw new GreskaJezgre(`Opis može imati najviše ${NAJDULJI_OPIS} znakova.`);
  return { smjer, osoba, iznos, ...(opis ? { opis } : {}) };
}

export const NAJDULJI_NAZIV_RACUNA = 40;

export function dodajRacun(podaci: PodaciJezgre, novi: NoviRacun): PodaciJezgre {
  return dodajUPopis(podaci, 'racuni', provjereniRacun(novi));
}

/** Novi naziv, iznos i rok; plaćenost ostaje kakva je bila. */
export function urediRacun(podaci: PodaciJezgre, id: string, promjena: NoviRacun): PodaciJezgre {
  const novi = provjereniRacun(promjena);
  return promijeniUPopisu(podaci, 'racuni', id, ({ ponavljanje: _, ...r }) => ({ ...r, ...novi }));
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
  const placen = promijeniUPopisu(sTroskom, 'racuni', id, (r) => ({ ...r, placenTroskom: String(sTroskom.zadnjiId) }));
  // Sljedeći već postoji (npr. Trošak prvog plaćanja je obrisan, pa se plaća ponovo).
  if (!racun.ponavljanje || popis(podaci, 'racuni').some((x) => x.id === racun.sljedeci)) return placen;
  // Ponavljajući: odmah sljedeći, s upravo plaćenim iznosom.
  const { naziv, ponavljanje } = racun;
  const saSljedecim = dodajRacun(placen, { naziv, iznos, rok: sljedeciTermin(ponavljanje, racun.rok), ponavljanje });
  return promijeniUPopisu(saSljedecim, 'racuni', id, (r) => ({ ...r, sljedeci: String(saSljedecim.zadnjiId) }));
}

/** Račun opet nije plaćen: Trošak plaćanja se briše. */
export function ponistiPlacanje(podaci: PodaciJezgre, id: string): PodaciJezgre {
  const racun = popis(podaci, 'racuni').find((r) => r.id === id);
  if (!racun) throw new Error(`Račun ${id} ne postoji.`);
  const trosak = trosakPlacanja(podaci, racun);
  const bezTroska = trosak ? obrisiStavku(podaci, trosak.id) : podaci;
  // Sljedeći Račun stvoren ovim plaćanjem miče se ako je još neplaćen i nepromijenjen.
  const sljedeci = popis(bezTroska, 'racuni').find((x) => x.id === racun.sljedeci);
  const nepromijenjen =
    sljedeci &&
    racun.ponavljanje &&
    !trosakPlacanja(bezTroska, sljedeci) &&
    sljedeci.naziv === racun.naziv &&
    sljedeci.rok === sljedeciTermin(racun.ponavljanje, racun.rok) &&
    (!trosak || sljedeci.iznos === trosak.iznos);
  const bezSljedeceg = nepromijenjen ? obrisiIzPopisa(bezTroska, 'racuni', sljedeci.id) : bezTroska;
  return promijeniUPopisu(bezSljedeceg, 'racuni', id, ({ placenTroskom: _, sljedeci: __, ...r }) => r);
}

/** Kategorija troškova u koju ide plaćeni Račun. */
const KATEGORIJA_RACUNA = 'racuni';

function provjereniRacun(novi: NoviRacun): NoviRacun {
  const naziv = provjereniNaziv(novi.naziv, 'Računa', NAJDULJI_NAZIV_RACUNA);
  const iznos = provjereniIznos(novi.iznos);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(novi.rok)) throw new GreskaJezgre('Odaberi rok.');
  return {
    naziv,
    iznos,
    rok: novi.rok,
    ...(novi.ponavljanje ? { ponavljanje: provjerenoPravilo(novi.ponavljanje) } : {}),
  };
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
  const o = obaveze(podaci).find((x) => x.id === id);
  if (!o?.ponavljanje || !o.rok || o.gotova) return promijeniObavezu(podaci, id, (x) => ({ ...x, gotova: kada }));
  const rok = rokSljedece(o.ponavljanje, o.rok, kada);
  const { naziv, ponavljanje, pratiKonstantnost } = o;
  const saSljedecom = dodajObavezu(podaci, { naziv, rok, ponavljanje, pratiKonstantnost });
  return promijeniObavezu(saSljedecom, id, (x) => ({ ...x, gotova: kada, sljedeca: String(saSljedecom.zadnjiId) }));
}

/** Kvačica još jednom: Obaveza opet nije gotova. */
export function ponistiGotovo(podaci: PodaciJezgre, id: string): PodaciJezgre {
  const o = obaveze(podaci).find((x) => x.id === id);
  // Sljedeća stvorena kvačicom miče se ako još nije gotova i nije promijenjena.
  const sljedeca = obaveze(podaci).find((x) => x.id === o?.sljedeca);
  const nepromijenjena =
    o?.ponavljanje &&
    o.rok &&
    o.gotova &&
    sljedeca &&
    !sljedeca.gotova &&
    sljedeca.naziv === o.naziv &&
    sljedeca.rok === rokSljedece(o.ponavljanje, o.rok, o.gotova);
  const bezSljedece = nepromijenjena ? obrisiObavezu(podaci, sljedeca.id) : podaci;
  return promijeniObavezu(bezSljedece, id, ({ gotova: _, sljedeca: __, ...x }) => x);
}

/** Rok sljedeće Ponavljajuće Obaveze: prvi termin iza roka i iza dana kad je napravljena. */
function rokSljedece(p: Ponavljanje, rok: Datum, napravljena: Trenutak): Datum {
  const dan = napravljena.slice(0, 10);
  return sljedeciTermin(p, dan > rok ? dan : rok);
}

// ── Ponavljanje ──

/** Pravilo iz datuma prvog termina; tjedno bez odabranih dana ponavlja se na dan u tjednu tog datuma. */
export function praviloZa(vrsta: VrstaPonavljanja, prvi: Datum, dani?: readonly DanUTjednu[]): Ponavljanje {
  const [, m, d] = prvi.split('-').map(Number);
  switch (vrsta) {
    case 'Dnevno':
      return { vrsta };
    case 'Tjedno':
      return { vrsta, dani: dani?.length ? [...dani].sort() : [danUTjednu(prvi)] };
    case 'Mjesečno':
      return { vrsta, dan: d };
    case 'Godišnje':
      return { vrsta, dan: d, mjesec: m };
  }
}

/** Prvi termin pravila poslije zadanog dana. */
export function sljedeciTermin(p: Ponavljanje, poslije: Datum): Datum {
  switch (p.vrsta) {
    case 'Dnevno':
      return dodajDane(poslije, 1);
    case 'Tjedno': {
      for (let i = 1; i <= 7; i++) {
        const dan = dodajDane(poslije, i);
        if (p.dani.includes(danUTjednu(dan))) return dan;
      }
      throw new Error('Tjedno ponavljanje bez dana.');
    }
    case 'Mjesečno': {
      const ovaj = danUMjesecu(poslije, 0, p.dan);
      return ovaj > poslije ? ovaj : danUMjesecu(poslije, 1, p.dan);
    }
    case 'Godišnje': {
      const ove = danUMjesecu(`${poslije.slice(0, 4)}-01-01`, p.mjesec - 1, p.dan);
      return ove > poslije ? ove : danUMjesecu(`${poslije.slice(0, 4)}-01-01`, p.mjesec + 11, p.dan);
    }
  }
}

/** Svi termini pravila od..do (uključivo). */
export function terminiOdDo(p: Ponavljanje, od: Datum, do_: Datum): Datum[] {
  const termini: Datum[] = [];
  for (let t = sljedeciTermin(p, dodajDane(od, -1)); t <= do_; t = sljedeciTermin(p, t)) termini.push(t);
  return termini;
}

function provjerenoPravilo(p: Ponavljanje): Ponavljanje {
  const dobarDan = (d: number) => Number.isInteger(d) && d >= 1 && d <= 31;
  switch (p.vrsta) {
    case 'Dnevno':
      return { vrsta: 'Dnevno' };
    case 'Tjedno': {
      const dani = [...new Set(p.dani)].sort();
      if (dani.length === 0 || dani.some((d) => !Number.isInteger(d) || d < 1 || d > 7)) {
        throw new GreskaJezgre('Odaberi barem jedan dan u tjednu.');
      }
      return { vrsta: 'Tjedno', dani };
    }
    case 'Mjesečno':
      if (!dobarDan(p.dan)) throw new Error('Dan mjesečnog ponavljanja mora biti od 1 do 31.');
      return { vrsta: 'Mjesečno', dan: p.dan };
    case 'Godišnje':
      if (!dobarDan(p.dan) || !(p.mjesec >= 1 && p.mjesec <= 12)) throw new Error('Neispravan datum ponavljanja.');
      return { vrsta: 'Godišnje', dan: p.dan, mjesec: p.mjesec };
  }
}

/** Termini Događaja od..do (uključivo), svaki kao Događaj na svoj dan. Ponavljajući: termini
 *  pravila od `dan` nadalje (sam `dan` samo ako odgovara pravilu), osim izuzetih. */
function terminiDogadaja(d: Dogadaj, od: Datum, do_: Datum): Dogadaj[] {
  if (!d.ponavljanje) return d.dan >= od && d.dan <= do_ ? [d] : [];
  return terminiOdDo(d.ponavljanje, od > d.dan ? od : d.dan, do_)
    .filter((dan) => !d.iznimke?.includes(dan))
    .map((dan) => ({ ...d, dan }));
}

/** Prvi neizuzeti termin Ponavljajućeg Događaja poslije zadanog dana. */
function sljedeciTerminDogadaja(d: Dogadaj & { ponavljanje: Ponavljanje }, poslije: Datum): Dogadaj | undefined {
  let dan = sljedeciTermin(d.ponavljanje, d.dan > poslije ? dodajDane(d.dan, -1) : poslije);
  for (let i = 0; i < 1000 && d.iznimke?.includes(dan); i++) dan = sljedeciTermin(d.ponavljanje, dan);
  return d.iznimke?.includes(dan) ? undefined : { ...d, dan };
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
  const uredjene = podaci.uredjenePocetneKategorije ?? {};
  return [
    ...POCETNE_KATEGORIJE_TROSKOVA.map((k) => (uredjene[k.id] ? { id: k.id, ...uredjene[k.id] } : k)),
    ...(podaci.dodaneKategorije ?? []),
  ];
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
  /** Datum Očekivane plaće (prošao, ako plaća kasni). */
  readonly datumPlace: Datum;
  readonly daniDoPlace: number;
  /** Slobodno / dani do plaće, zaokruženo naniže na cijele eure. Na dan plaće: cijelo Slobodno. */
  readonly poDanu: Iznos;
  /** Dio puta od prošle do sljedeće plaće koji je prošao (0–1), za traku. */
  readonly proteklo: number;
  /** Datum plaće je prošao, a plaća nije potvrđena. */
  readonly placaKasni: boolean;
}

const EURO = 100;

export function slobodno(podaci: PodaciJezgre, danas: Datum): Slobodno {
  const { pocetak, ocekivana: datumPlace } = placniMjesec(podaci, danas);
  // Dok plaća kasni, oduzimaju se i Računi dospjeli u međuvremenu.
  const doPlace = danas > datumPlace ? danas : datumPlace;
  const iznos = stanje(podaci, 'Tekući') + stanje(podaci, 'Gotovina') - zbroj(neplaceniDo(podaci, doPlace));
  // Dok plaća kasni, prethodni Plaćni mjesec traje dalje: 0 dana do plaće, traka puna.
  const daniDoPlace = Math.max(razlikaDana(danas, datumPlace), 0);
  const ukupnoDana = razlikaDana(pocetak, datumPlace);
  return {
    iznos,
    datumPlace,
    daniDoPlace,
    poDanu: Math.floor(iznos / Math.max(daniDoPlace, 1) / EURO) * EURO,
    proteklo: ukupnoDana > 0 ? Math.min(razlikaDana(pocetak, danas) / ukupnoDana, 1) : 1,
    placaKasni: danas > datumPlace,
  };
}

/** Plaća koja se čeka, od svog dana dok se ne potvrdi. */
export interface OcekivanaPlaca {
  readonly datum: Datum;
  /** Iznos iz postavki; pri potvrdi se može ispraviti. */
  readonly iznos: Iznos;
  /** Datum je prošao, a plaća nije potvrđena. */
  readonly kasni: boolean;
}

/** Očekivana plaća, ako je danas njezin dan ili kasnije (inače još nije tu). */
export function ocekivanaPlaca(podaci: PodaciJezgre, danas: Datum): OcekivanaPlaca | undefined {
  const datum = placniMjesec(podaci, danas).ocekivana;
  if (danas < datum) return undefined;
  return { datum, iznos: postavljeno(podaci).placa.iznos, kasni: danas > datum };
}

/** Kategorija Prihoda za potvrđenu plaću. */
const KATEGORIJA_PLACE = 'prihod-placa';
/** Kategorija Troškova za upisane Pretplate. */
const KATEGORIJA_PRETPLATA = 'pretplate';

/**
 * Potvrda plaće: Prihod u Kategoriji Plaća na Tekući (iznos se može ispraviti) započinje novi
 * Plaćni mjesec na dan potvrde (ADR 0001) i upisuje Pretplate tog Plaćnog mjeseca kao Troškove
 * s Tekućeg: mjesečne svaki put, godišnje samo ako dospijevaju prije sljedeće plaće.
 */
export function potvrdiPlacu(podaci: PodaciJezgre, iznos: Iznos, kada: Trenutak): PodaciJezgre {
  const zaPretplate = pretplateZaPotvrdu(podaci, datumTrenutka(kada));
  const sPlacom = dodajStavku(podaci, {
    vrsta: 'Prihod',
    iznos: provjereniIznos(iznos),
    kategorija: KATEGORIJA_PLACE,
    novcanik: 'Tekući',
    kada,
  });
  return zaPretplate.reduce(
    (p, x) =>
      dodajStavku(p, {
        vrsta: 'Trošak',
        iznos: x.iznos,
        kategorija: KATEGORIJA_PRETPLATA,
        novcanik: 'Tekući',
        opis: x.naziv,
        kada,
      }),
    sPlacom,
  );
}

/** Pretplate koje će sljedeća potvrda plaće upisati: mjesečne, i godišnje koje dospijevaju u
 *  Plaćnom mjesecu te plaće (od njezina dana plaće do idućeg, bez obzira na dan potvrde, pa se
 *  nijedna ne preskoči ni ne upiše dvaput). */
export function pretplateZaPotvrdu(podaci: PodaciJezgre, danas: Datum): readonly Pretplata[] {
  const od = placniMjesec(podaci, danas).ocekivana;
  const do_ = danUMjesecu(od, 1, postavljeno(podaci).placa.dan);
  return pretplate(podaci).popis.filter(
    (x) =>
      x.ponavljanje === 'Mjesečno' ||
      sljedeciTermin({ vrsta: 'Godišnje', dan: x.dan, mjesec: x.mjesec }, dodajDane(od, -1)) < do_,
  );
}

/** Poništi potvrdu plaće iz trenutka `kada`: miče Plaću, Pretplate i Štednju upisane tom potvrdom. */
export function ponistiPotvrduPlace(podaci: PodaciJezgre, kada: Trenutak): PodaciJezgre {
  const izPotvrde = (s: Stavka) =>
    s.kada === kada &&
    ((s.vrsta === 'Prihod' && s.kategorija === KATEGORIJA_PLACE) ||
      (s.vrsta === 'Trošak' && s.kategorija === KATEGORIJA_PRETPLATA) ||
      jeStednja(s));
  return { ...podaci, stavke: podaci.stavke.filter((s) => !izPotvrde(s)) };
}

/** Iznos koji se nudi za Štednju nakon potvrde plaće: zadnji prebačeni. */
export function prijedlogStednje(podaci: PodaciJezgre): Iznos | undefined {
  return podaci.redovitaStednja;
}

/** Štednja: Prijenos s Tekućeg na Štedni; iznos se pamti kao prijedlog za sljedeći put.
 *  Uz potvrdu plaće `kada` je trenutak potvrde, pa je Poništi potvrde miče zajedno s njom. */
export function uStednju(podaci: PodaciJezgre, iznos: Iznos, kada: Trenutak): PodaciJezgre {
  const p = dodajStavku(podaci, { vrsta: 'Prijenos', iznos: provjereniIznos(iznos), iz: 'Tekući', u: 'Štedni', kada });
  return { ...p, redovitaStednja: iznos };
}

interface PlacniMjesec {
  /** Prvi dan: dan zadnje potvrde, a prije prve potvrde dan plaće prije Očekivane. */
  readonly pocetak: Datum;
  /** Dan plaće koja se čeka (prošao, ako plaća kasni). */
  readonly ocekivana: Datum;
  /** Početak prošlog Plaćnog mjeseca; nema ga prije prve potvrde plaće. */
  readonly prosliPocetak?: Datum;
}

/**
 * Plaćni mjesec u kojem je `danas` (ADR 0001). Plaće se čekaju redom po danu plaće: prva je prvi
 * dan plaće od prvog pokretanja (ili najranije Stavke), a svaka potvrda, ma kad stigla (ranije ili
 * kasnije), potvrđuje plaću koja se čekala, pa se sljedeća čeka idući mjesec.
 */
function placniMjesec(podaci: PodaciJezgre, danas: Datum): PlacniMjesec {
  const pocetci = pocetciPlacnihMjeseci(podaci, danas);
  const { dan } = postavljeno(podaci).placa;
  return {
    pocetak: pocetci[pocetci.length - 1],
    ocekivana: danUMjesecu(pocetci[0], pocetci.length, dan),
    ...(pocetci.length > 1 ? { prosliPocetak: pocetci[pocetci.length - 2] } : {}),
  };
}

/** Početci svih Plaćnih mjeseci od prvog pokretanja: dan plaće prije prve Očekivane, pa dan svake potvrde. */
function pocetciPlacnihMjeseci(podaci: PodaciJezgre, danas: Datum): Datum[] {
  const { dan } = postavljeno(podaci).placa;
  const najranija = podaci.stavke.map(datumStavke).sort()[0];
  const prvaOcekivana = sljedeciDanPlace(podaci.zapoceto ?? najranija ?? danas, dan);
  return [danUMjesecu(prvaOcekivana, -1, dan), ...potvrdePlace(podaci)];
}

/** Dani potvrđenih plaća (Prihodi u Kategoriji Plaća), od najranije. */
function potvrdePlace(podaci: PodaciJezgre): Datum[] {
  return podaci.stavke
    .filter((s) => s.vrsta === 'Prihod' && s.kategorija === KATEGORIJA_PLACE)
    .map(datumStavke)
    .sort();
}

function racunZaPrikaz(podaci: PodaciJezgre, r: Racun, danas: Datum): RacunZaPrikaz {
  const t = trosakPlacanja(podaci, r);
  return t ? { ...r, kasni: false, placeno: { iznos: t.iznos, kada: t.kada } } : { ...r, kasni: r.rok < danas };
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
  /** Računi plaćeni prije prošle plaće, po mjesecu plaćanja; najnoviji mjesec i Račun prvi. */
  readonly ranijePlaceni: readonly PlaceniUMjesecu[];
}

export interface PlaceniUMjesecu {
  readonly mjesec: Mjesec;
  readonly racuni: readonly RacunZaPrikaz[];
}

export function racuni(podaci: PodaciJezgre, danas: Datum): RacuniDoPlace {
  const { ocekivana } = placniMjesec(podaci, danas);
  const doPlace = neplaceniDo(podaci, danas > ocekivana ? danas : ocekivana);
  const odPlace = placniMjesec(podaci, danas).pocetak;
  const sve = popis(podaci, 'racuni').map((r) => racunZaPrikaz(podaci, r, danas));
  const placeni = sve.filter((r) => r.placeno).sort((a, b) => b.placeno!.kada.localeCompare(a.placeno!.kada));
  const odOvePlace = (r: RacunZaPrikaz) => datumTrenutka(r.placeno!.kada) >= odPlace;
  const ranijePlaceni: PlaceniUMjesecu[] = [];
  for (const r of placeni.filter((x) => !odOvePlace(x))) {
    const mjesec = r.placeno!.kada.slice(0, 7);
    const zadnji = ranijePlaceni.at(-1);
    if (zadnji?.mjesec === mjesec) (zadnji.racuni as RacunZaPrikaz[]).push(r);
    else ranijePlaceni.push({ mjesec, racuni: [r] });
  }
  return {
    zaPlatiti: sve.filter((r) => !r.placeno).sort((a, b) => a.rok.localeCompare(b.rok)),
    doPlace: zbroj(doPlace),
    brojDoPlace: doPlace.length,
    placeni: placeni.filter(odOvePlace),
    ranijePlaceni,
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
  return { slobodno: slobodno(podaci, danas).iznos, ...zbrojevi(stavkeOdDo(podaci, od, danas)) };
}

/** Potrošeno, prihodi i Štednja u nekom razdoblju. */
export interface Zbrojevi {
  /** Zbroj Troškova (Prijenosi se ne broje). */
  readonly potroseno: Iznos;
  /** Zbroj Prihoda (Prijenosi se ne broje). */
  readonly prihodi: Iznos;
  /** Zbroj Prijenosa u Štedni. */
  readonly stednja: Iznos;
}

function zbrojevi(stavke: readonly Stavka[]): Zbrojevi {
  return {
    potroseno: zbroj(stavke.filter((s) => s.vrsta === 'Trošak')),
    prihodi: zbroj(stavke.filter((s) => s.vrsta === 'Prihod')),
    stednja: zbroj(stavke.filter(jeStednja)),
  };
}

/** Stavke s novcem od..do (uključivo). */
function stavkeOdDo(podaci: PodaciJezgre, od: Datum, do_: Datum): Stavka[] {
  return podaci.stavke.filter((s) => datumStavke(s) >= od && datumStavke(s) <= do_);
}

/** Mjesec u Financijama: ovaj Plaćni mjesec do danas, usporedba s cijelim prošlim i potrošnja po Kategorijama. */
export interface MjesecFinancija extends Zbrojevi {
  /** Prvi i zadnji dan ovog Plaćnog mjeseca (zadnji je dan prije Očekivane plaće, ili danas ako plaća kasni). */
  readonly od: Datum;
  readonly do: Datum;
  readonly ocekivanaPlaca: Datum;
  readonly prosli?: Zbrojevi & { readonly od: Datum; readonly do: Datum };
  /** Troškovi ovog Plaćnog mjeseca po Kategorijama, od najveće. */
  readonly poKategorijama: readonly IznosKategorije[];
  /** Kategorije (Troškova i Prihoda) koje se pojavljuju ovaj Plaćni mjesec, za filtar Stavki. */
  readonly kategorije: readonly KategorijaStavke[];
}

export interface KategorijaStavke {
  readonly vrsta: VrstaSKategorijom;
  readonly kategorija: Kategorija;
}

export function mjesecFinancija(podaci: PodaciJezgre, danas: Datum): MjesecFinancija {
  const { pocetak, ocekivana, prosliPocetak } = placniMjesec(podaci, danas);
  const ovaj = stavkeOdDo(podaci, pocetak, danas);
  const doProslog = dodajDane(pocetak, -1);
  // Prošli Plaćni mjesec počinje najranije danom prvog pokretanja (prije toga ga u aplikaciji nema).
  const odProslog =
    prosliPocetak && podaci.zapoceto && podaci.zapoceto > prosliPocetak ? podaci.zapoceto : prosliPocetak;
  const doOvog = dodajDane(ocekivana, -1);
  const kategorije = new Map<string, KategorijaStavke>();
  for (const s of ovaj.map((x) => zaPrikaz(podaci, x))) {
    if (s.vrsta !== 'Prijenos') kategorije.set(s.kategorija.id, { vrsta: s.vrsta, kategorija: s.kategorija });
  }
  return {
    od: pocetak,
    do: doOvog > danas ? doOvog : danas,
    ocekivanaPlaca: ocekivana,
    ...zbrojevi(ovaj),
    ...(odProslog
      ? { prosli: { od: odProslog, do: doProslog, ...zbrojevi(stavkeOdDo(podaci, odProslog, doProslog)) } }
      : {}),
    poKategorijama: poKategorijama(podaci, ovaj),
    kategorije: [...kategorije.values()],
  };
}

/** Kalendarski mjesec, 'GGGG-MM'. */
export type Mjesec = string;

/** Jedan od 12 mjeseci Godine u Financijama: Plaćni mjeseci koji u njemu počinju. */
export interface MjesecGodine {
  readonly mjesec: Mjesec;
  readonly potroseno: Iznos;
  readonly stednja: Iznos;
  /** Koliko Plaćnih mjeseci počinje u tom mjesecu (0: nijedan, npr. prije prvog pokretanja ili u budućnosti). */
  readonly brojPlacnihMjeseci: number;
}

export interface Godina {
  /** 12 mjeseci tekuće godine, redom; redovi Financija i kućice Konstantnosti idu istim redom. */
  readonly mjeseci: readonly Mjesec[];
  readonly financije: {
    readonly mjeseci: readonly MjesecGodine[];
    /** Zbroj svih 12 redova. */
    readonly potroseno: Iznos;
    readonly stednja: Iznos;
    /** Troškovi istih Plaćnih mjeseci po Kategorijama, od najveće. */
    readonly poKategorijama: readonly IznosKategorije[];
  };
  /** Konstantnost svake praćene stavke po kalendarskim mjesecima; prazno gdje nema termina ili još nije došlo. */
  readonly konstantnost: readonly {
    readonly naziv: string;
    readonly mjeseci: readonly (OdradenoOdPlaniranih | undefined)[];
  }[];
}

/** Godina od `sada`: Financije po Plaćnim mjesecima (svaki u mjesecu u kojem počinje), Planovi po kalendarskim. */
export function godina(podaci: PodaciJezgre, sada: Trenutak): Godina {
  const danas = datumTrenutka(sada);
  const g = danas.slice(0, 4);
  const mjeseci: Mjesec[] = Array.from({ length: 12 }, (_, i) => `${g}-${String(i + 1).padStart(2, '0')}`);
  const pocetci = pocetciPlacnihMjeseci(podaci, danas);
  // Plaćni mjesec traje od svog početka do dana prije sljedećeg; zadnji je otvoren.
  const placni = pocetci.map((od, i) => ({
    od,
    stavke: podaci.stavke.filter(
      (s) => datumStavke(s) >= od && (i + 1 === pocetci.length || datumStavke(s) < pocetci[i + 1]),
    ),
  }));
  const redovi = mjeseci.map((mjesec) => {
    const uMjesecu = placni.filter((pm) => pm.od.startsWith(mjesec));
    const { potroseno, stednja } = zbrojevi(uMjesecu.flatMap((pm) => pm.stavke));
    return { mjesec, potroseno, stednja, brojPlacnihMjeseci: uMjesecu.length };
  });
  const stavke = placni.filter((pm) => pm.od.startsWith(g)).flatMap((pm) => pm.stavke);
  return {
    mjeseci,
    financije: {
      mjeseci: redovi,
      potroseno: redovi.reduce((u, r) => u + r.potroseno, 0),
      stednja: redovi.reduce((u, r) => u + r.stednja, 0),
      poKategorijama: poKategorijama(podaci, stavke),
    },
    konstantnost: terminiPoNazivu(podaci, danUMjesecu(danas, 0, 31), sada)
      .map(({ naziv, termini }) => ({
        naziv,
        mjeseci: mjeseci.map((m) => {
          const uMjesecu = termini.filter((t) => t.dan.startsWith(m));
          return uMjesecu.length ? odradenoOd(uMjesecu) : undefined;
        }),
      }))
      .filter((k) => k.mjeseci.some(Boolean)),
  };
}

/** Koliko je potrošeno u jednoj Kategoriji. */
export interface IznosKategorije {
  readonly kategorija: Kategorija;
  readonly iznos: Iznos;
}

/** Troškovi među `stavke` po Kategorijama, od najveće (bez Kategorija bez Troškova). */
function poKategorijama(podaci: PodaciJezgre, stavke: readonly Stavka[]): IznosKategorije[] {
  return kategorijeTroskova(podaci)
    .map((kategorija) => ({
      kategorija,
      iznos: zbroj(stavke.filter((s) => s.vrsta === 'Trošak' && s.kategorija === kategorija.id)),
    }))
    .filter((k) => k.iznos > 0)
    .sort((a, b) => b.iznos - a.iznos);
}

/** Filtar popisa Stavki: bez polja znači „sve“. */
export interface FiltarStavki {
  /** id Kategorije (Troška ili Prihoda); Prijenosi tada ne prolaze. */
  readonly kategorija?: string;
  /** Prijenos pripada i Novčaniku iz kojeg i onom u koji ide. */
  readonly novcanik?: Novcanik;
}

/** Sve Stavke ovog Plaćnog mjeseca do danas, od najnovije, po filtru. */
export function stavkeMjeseca(podaci: PodaciJezgre, danas: Datum, filtar: FiltarStavki): readonly StavkaZaPrikaz[] {
  const { kategorija, novcanik } = filtar;
  return stavkeOdDo(podaci, placniMjesec(podaci, danas).pocetak, danas)
    .filter((s) => kategorija === undefined || (s.vrsta !== 'Prijenos' && s.kategorija === kategorija))
    .filter(
      (s) =>
        novcanik === undefined ||
        (s.vrsta === 'Prijenos' ? s.iz === novcanik || s.u === novcanik : s.novcanik === novcanik),
    )
    .sort((a, b) => b.kada.localeCompare(a.kada))
    .map((s) => zaPrikaz(podaci, s));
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
      return ponedjeljak(danas);
    case 'Mjesec':
      return za === 'Financije' ? placniMjesec(podaci, danas).pocetak : `${danas.slice(0, 7)}-01`;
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
    .map((o) => zaPrikazObaveze(o, danas))
    .sort((a, b) => (a.rok ?? '').localeCompare(b.rok ?? ''));
  const zaNapraviti = vidljive.filter((o) => o.rok !== undefined && o.rok <= danas);
  // Buduće Stavke po datumu: na isti dan prvo Događaji (po satu), pa Obaveze.
  const zadnjiBlizi = dodajDane(danas, SLJEDECIH_DANA);
  // Ponavljajući Događaj: svi termini u sljedećim danima, a u Kasnije samo prvi idući.
  const buduciDogadaji = dogadaji(podaci).flatMap((d) => {
    if (!d.ponavljanje) return d.dan > danas ? [d] : [];
    const kasniji = sljedeciTerminDogadaja({ ...d, ponavljanje: d.ponavljanje }, zadnjiBlizi);
    return [...terminiDogadaja(d, dodajDane(danas, 1), zadnjiBlizi), ...(kasniji ? [kasniji] : [])];
  });
  const buduce: { dan: Datum; stavka: StavkaPlana }[] = [
    ...poVremenu(buduciDogadaji).map((dogadaj) => ({
      dan: dogadaj.dan,
      stavka: { vrsta: 'Događaj', dogadaj } as const,
    })),
    ...vidljive
      .filter((o) => o.rok !== undefined && o.rok > danas)
      .map((obaveza) => ({ dan: obaveza.rok!, stavka: { vrsta: 'Obaveza', obaveza } as const })),
  ].sort((a, b) => a.dan.localeCompare(b.dan)); // stabilno: unutar dana ostaje redoslijed gore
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

/** Oznaka termina u redu Konstantnosti: Ishod, ili „dolazi“ dok termin još nije došao. */
export type OznakaTermina = Ishod | 'dolazi';

export interface TerminKonstantnosti {
  readonly dan: Datum;
  readonly oznaka: OznakaTermina;
  /** Kod prošlog termina Događaja: id Događaja kojemu se Ishod mijenja (oznaciIshod). Obaveza se odrađuje kvačicom. */
  readonly ishodZa?: string;
}

export interface OdradenoOdPlaniranih {
  readonly odradeno: number;
  /** Svi termini u Mjesecu, i oni koji tek dolaze. */
  readonly planirano: number;
}

/** Konstantnost jedne praćene stavke (po nazivu) u kalendarskom Mjesecu. */
export interface Konstantnost extends OdradenoOdPlaniranih {
  /** Sve praćene Obaveze i Događaji istog naziva čine jedan red. */
  readonly naziv: string;
  /** Red oznaka: svaki termin ovog Mjeseca. */
  readonly termini: readonly TerminKonstantnosti[];
  /** Uzastopno odrađeni termini do sada; neoznačeni ga ne prekidaju, propušteni da. */
  readonly niz: number;
  /** Isto za prošli Mjesec, ako je stavka tada imala termina. */
  readonly prosliMjesec?: OdradenoOdPlaniranih;
}

/** Konstantnost praćenih Obaveza i Događaja koji imaju termina u Mjesecu od `sada`, po nazivu.
 *  Bitan je dan, ne sat: više praćenih stavki istog naziva u jednom danu čini jedan termin. */
export function konstantnost(podaci: PodaciJezgre, sada: Trenutak): readonly Konstantnost[] {
  const danas = datumTrenutka(sada);
  const pocetak = danUMjesecu(danas, 0, 1);
  const kraj = danUMjesecu(danas, 0, 31);
  const prosli = (t: TerminKonstantnosti) => t.dan >= danUMjesecu(danas, -1, 1) && t.dan < pocetak;
  return terminiPoNazivu(podaci, kraj, sada).flatMap(({ naziv, termini }) => {
    const ovaj = termini.filter((t) => t.dan >= pocetak);
    if (ovaj.length === 0) return [];
    const uProslom = termini.filter(prosli);
    return [
      {
        naziv,
        ...odradenoOd(ovaj),
        termini: ovaj,
        niz: nizOdradenih(termini.filter((t) => t.dan <= danas)),
        ...(uProslom.length ? { prosliMjesec: odradenoOd(uProslom) } : {}),
      },
    ];
  });
}

/** Termini praćenih stavki do `do_`, po nazivu (naziv najnovije stavke), jedan po danu i po redu. */
function terminiPoNazivu(
  podaci: PodaciJezgre,
  do_: Datum,
  sada: Trenutak,
): { readonly naziv: string; readonly termini: TerminKonstantnosti[] }[] {
  const danas = datumTrenutka(sada);
  /** Po ključu naziva: naziv najnovije stavke (po id-u) i svi njezini termini. */
  const poNazivu = new Map<string, { naziv: string; id: number; termini: TerminKonstantnosti[] }>();
  const dodaj = (stavka: { id: string; naziv: string }, termini: readonly TerminKonstantnosti[]) => {
    if (termini.length === 0) return;
    const kljuc = kljucNaziva(stavka.naziv);
    const prije = poNazivu.get(kljuc);
    const id = Number(stavka.id);
    const novija = !prije || id > prije.id;
    poNazivu.set(kljuc, {
      naziv: novija ? stavka.naziv : prije.naziv,
      id: novija ? id : prije.id,
      termini: [...(prije?.termini ?? []), ...termini],
    });
  };
  for (const d of dogadaji(podaci)) dodaj(d, terminiPracenogDogadaja(d, do_, sada));
  for (const o of obaveze(podaci)) if (o.pratiKonstantnost) dodaj(o, terminiPraceneObaveze(o, do_, danas));
  return [...poNazivu.values()].map(({ naziv, termini }) => ({ naziv, termini: poDanu(termini) }));
}

/** Termini praćenog Događaja do `do_` (i po ranijim pravilima i označeni dani), s Ishodom. */
function terminiPracenogDogadaja(d: Dogadaj, do_: Datum, sada: Trenutak): TerminKonstantnosti[] {
  const prvi = [d.dan, ...(d.ranije ?? []).map((r) => r.dan), ...Object.keys(d.ishodi ?? {})].sort()[0];
  return terminiSaIshodom(d, prvi, do_).map((t) => ({
    dan: t.dan,
    oznaka: t.ishodi?.[t.dan] ?? bezIshoda(jeProsao(t, sada)),
    ...(jeProsao(t, sada) ? { ishodZa: t.id } : {}),
  }));
}

/** Praćena Obaveza: gotova je odrađena na dan kad je napravljena; negotova čeka na roku (bez roka se
 *  ne broji). Negotova Ponavljajuća planira i daljnje termine pravila do `do_`. */
function terminiPraceneObaveze(o: Obaveza, do_: Datum, danas: Datum): TerminKonstantnosti[] {
  if (o.gotova) return [{ dan: datumGotove(o)!, oznaka: 'odrađeno' }];
  if (!o.rok) return [];
  const daljnji = o.ponavljanje ? terminiOdDo(o.ponavljanje, dodajDane(o.rok, 1), do_) : [];
  return [o.rok, ...daljnji].filter((dan) => dan <= do_).map((dan) => ({ dan, oznaka: bezIshoda(dan < danas) }));
}

/** Jedan termin po danu: odrađeno ako je išta tog dana odrađeno, pa propušteno, neoznačeno, dolazi. */
function poDanu(termini: readonly TerminKonstantnosti[]): TerminKonstantnosti[] {
  const prednost: readonly OznakaTermina[] = ['odrađeno', 'propušteno', 'neoznačeno', 'dolazi'];
  const najvazniji = new Map<Datum, TerminKonstantnosti>();
  for (const t of termini) {
    const prije = najvazniji.get(t.dan);
    const vazniji = !prije || prednost.indexOf(t.oznaka) < prednost.indexOf(prije.oznaka);
    const izabran = vazniji ? t : prije;
    // Ishod se mijenja na Događaju tog dana, i kad je dan odrađen kvačicom na Obavezi.
    const ishodZa = izabran.ishodZa ?? (vazniji ? prije?.ishodZa : t.ishodZa);
    najvazniji.set(t.dan, { ...izabran, ...(ishodZa ? { ishodZa } : {}) });
  }
  return [...najvazniji.values()].sort((a, b) => a.dan.localeCompare(b.dan));
}

/** Isti naziv bez obzira na velika slova i razmake na rubovima. */
function kljucNaziva(naziv: string): string {
  return srediNaziv(naziv).toLocaleLowerCase('hr');
}

/** Je li zadnja Obaveza ili zadnji Događaj tog naziva bio praćen: prijedlog za prekidač pri novom upisu. */
export function pratiSeKonstantnost(podaci: PodaciJezgre, naziv: string): boolean {
  const kljuc = kljucNaziva(naziv);
  if (!kljuc) return false;
  const zadnja = [...obaveze(podaci), ...dogadaji(podaci)]
    .filter((x) => kljucNaziva(x.naziv) === kljuc)
    .sort((a, b) => Number(b.id) - Number(a.id))[0];
  return !!zadnja?.pratiKonstantnost;
}

function odradenoOd(termini: readonly TerminKonstantnosti[]): OdradenoOdPlaniranih {
  return { odradeno: termini.filter((t) => t.oznaka === 'odrađeno').length, planirano: termini.length };
}

function nizOdradenih(termini: readonly TerminKonstantnosti[]): number {
  let niz = 0;
  for (const t of [...termini].reverse()) {
    if (t.oznaka === 'propušteno') break;
    if (t.oznaka === 'odrađeno') niz++;
  }
  return niz;
}

/** Termin bez Ishoda: neoznačen kad je prošao, inače dolazi. */
function bezIshoda(prosao: boolean): OznakaTermina {
  return prosao ? 'neoznačeno' : 'dolazi';
}

/** Jedan dan Tjedna u Pregledu. */
export interface DanTjedna {
  readonly dan: Datum;
  /** Zbroj Troškova tog dana (Prihodi i Prijenosi se ne broje). */
  readonly potroseno: Iznos;
  /** Događaji po satu (cijeli dan prvi), pa Obaveze s rokom tog dana. */
  readonly stavke: readonly StavkaPlana[];
}

/** Tjedan od ponedjeljka do nedjelje: Obaveze bez roka na vrhu, Planovi i potrošnja po danima. */
export interface Tjedan {
  /** Obaveze bez roka koje nisu gotove ili su gotove ovaj Tjedan (u Planovima danas: samo danas). */
  readonly bezRoka: readonly ObavezaZaPrikaz[];
  /** Obaveze s rokom prije ovog Tjedna koje još nisu gotove. */
  readonly kasneOdPrije: readonly ObavezaZaPrikaz[];
  readonly dani: readonly DanTjedna[];
}

export function tjedan(podaci: PodaciJezgre, danas: Datum): Tjedan {
  const od = ponedjeljak(danas);
  const nedjelja = dodajDane(od, 6);
  const sve = obaveze(podaci);
  const planovi = planoviPoDanu(podaci, od, nedjelja, danas);
  const troskovi = podaci.stavke.filter((s) => s.vrsta === 'Trošak');
  const zaPrikaz = (o: Obaveza) => zaPrikazObaveze(o, danas);
  return {
    bezRoka: sve.filter((o) => o.rok === undefined && (!o.gotova || datumGotove(o)! >= od)).map(zaPrikaz),
    kasneOdPrije: sve.filter((o) => !o.gotova && o.rok !== undefined && o.rok < od).map(zaPrikaz),
    dani: Array.from({ length: 7 }, (_, i) => {
      const dan = dodajDane(od, i);
      return {
        dan,
        potroseno: zbroj(troskovi.filter((s) => datumStavke(s) === dan)),
        stavke: planovi(dan),
      };
    }),
  };
}

/** Za svaki dan od..do: Događaji po satu (i termini Ponavljajućih), pa Obaveze s rokom tog dana. */
function planoviPoDanu(podaci: PodaciJezgre, od: Datum, do_: Datum, danas: Datum): (dan: Datum) => StavkaPlana[] {
  const termini = poVremenu(dogadaji(podaci).flatMap((d) => terminiDogadaja(d, od, do_)));
  const sObavezom = obaveze(podaci).filter((o) => o.rok !== undefined && o.rok >= od && o.rok <= do_);
  return (dan) => [
    ...termini.filter((d) => d.dan === dan).map((dogadaj) => ({ vrsta: 'Događaj', dogadaj }) as const),
    ...sObavezom
      .filter((o) => o.rok === dan)
      .map((o) => ({ vrsta: 'Obaveza', obaveza: zaPrikazObaveze(o, danas) }) as const),
  ];
}

/** Stavka u kalendaru Mjeseca: Događaj, Obaveza ili Račun. */
export type StavkaKalendara = StavkaPlana | { readonly vrsta: 'Račun'; readonly racun: RacunZaPrikaz };

export interface DanKalendara {
  readonly dan: Datum;
  /** Dan u tjednu (1 ponedjeljak … 7 nedjelja), za mrežu od ponedjeljka. */
  readonly danUTjednu: DanUTjednu;
  /** Događaji po satu, pa Obaveze, pa Računi s rokom tog dana. */
  readonly stavke: readonly StavkaKalendara[];
}

/** Svaki dan kalendarskog Mjeseca u kojem je `danas`, sa svim Obavezama, Računima i Događajima. */
export function kalendarMjeseca(podaci: PodaciJezgre, danas: Datum): readonly DanKalendara[] {
  const od = danUMjesecu(danas, 0, 1);
  const do_ = danUMjesecu(danas, 0, 31);
  const planovi = planoviPoDanu(podaci, od, do_, danas);
  const racuniMjeseca = popis(podaci, 'racuni').filter((r) => r.rok >= od && r.rok <= do_);
  // Ponavljajuća Obaveza koja još nije gotova dolazi i na daljnje termine pravila u Mjesecu.
  const daljnje = obaveze(podaci).flatMap((o) =>
    o.ponavljanje && o.rok && !o.gotova
      ? terminiOdDo(o.ponavljanje, o.rok >= od ? dodajDane(o.rok, 1) : od, do_).map((rok) =>
          zaPrikazObaveze({ ...o, rok }, danas),
        )
      : [],
  );
  return Array.from({ length: razlikaDana(od, do_) + 1 }, (_, i) => {
    const dan = dodajDane(od, i);
    return {
      dan,
      danUTjednu: danUTjednu(dan),
      stavke: [
        ...planovi(dan),
        ...daljnje.filter((o) => o.rok === dan).map((obaveza) => ({ vrsta: 'Obaveza', obaveza }) as const),
        ...racuniMjeseca
          .filter((r) => r.rok === dan)
          .map((r) => ({ vrsta: 'Račun', racun: racunZaPrikaz(podaci, r, danas) }) as const),
      ],
    };
  });
}

/** Obaveza za prikaz: kasni kad joj je rok prošao, a nije gotova. */
function zaPrikazObaveze(o: Obaveza, danas: Datum): ObavezaZaPrikaz {
  return { ...o, kasni: !o.gotova && o.rok !== undefined && o.rok < danas };
}

/** Ponedjeljak Tjedna u kojem je `dan`. */
function ponedjeljak(dan: Datum): Datum {
  return dodajDane(dan, 1 - danUTjednu(dan));
}

/** Red na današnjoj vremenskoj crti: Događaj ili oznaka „sada“. */
export type StavkaCrte =
  | {
      readonly vrsta: 'Događaj';
      readonly dogadaj: Dogadaj;
      /** Samo prošli termin praćenog Događaja: pitanje „Odrađeno?“ i njegov Ishod. */
      readonly ishod?: Ishod;
    }
  | { readonly vrsta: 'sada' };

/** Današnji Događaji po vremenu (cijeli dan prvi) s oznakom „sada“ iza onih kojima je sat prošao.
 *  Bez današnjih Događaja crta je prazna. */
export function crtaDanas(podaci: PodaciJezgre, sada: Trenutak): readonly StavkaCrte[] {
  const danas = sada.slice(0, 10);
  const sat = sada.slice(11, 16);
  const danasnji = poVremenu(dogadaji(podaci).flatMap((d) => terminiDogadaja(d, danas, danas)));
  if (danasnji.length === 0) return [];
  const prosli = danasnji.filter((d) => d.sat === undefined || d.sat <= sat);
  const buduci = danasnji.filter((d) => d.sat !== undefined && d.sat > sat);
  const naCrti = (dogadaj: Dogadaj) => ({ vrsta: 'Događaj', dogadaj }) as const;
  const sIshodom = (dogadaj: Dogadaj) =>
    terminiSaIshodom(dogadaj, danas, danas).length
      ? ({ vrsta: 'Događaj', dogadaj, ishod: dogadaj.ishodi?.[danas] ?? 'neoznačeno' } as const)
      : naCrti(dogadaj);
  return [...prosli.map(sIshodom), { vrsta: 'sada' }, ...buduci.map(naCrti)];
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
  return datumTrenutka(s.kada);
}

export function datumTrenutka(t: Trenutak): Datum {
  return t.slice(0, 10);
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

function danUTjednu(datum: Datum): DanUTjednu {
  return (((uUtc(datum).getUTCDay() + 6) % 7) + 1) as DanUTjednu;
}

function razlikaDana(od: Datum, do_: Datum): number {
  return (uUtc(do_).getTime() - uUtc(od).getTime()) / DAN_MS;
}

/** Datum `dana` dana poslije (ili prije, ako je negativno). */
export function dodajDane(datum: Datum, dana: number): Datum {
  return new Date(uUtc(datum).getTime() + dana * DAN_MS).toISOString().slice(0, 10);
}

/** Prvi dan plaće danas ili kasnije. */
function sljedeciDanPlace(danas: Datum, danPlace: number): Datum {
  const ovajMjesec = danUMjesecu(danas, 0, danPlace);
  return danas <= ovajMjesec ? ovajMjesec : danUMjesecu(danas, 1, danPlace);
}

/** Dan `dan` u mjesecu pomaknutom za `pomak` od mjeseca zadanog datuma (plaća, ponavljanje).
 *  Dan kojeg u kraćem mjesecu nema postaje zadnji dan tog mjeseca. */
function danUMjesecu(datum: Datum, pomak: number, dan: number): Datum {
  const t = uUtc(datum);
  const godina = t.getUTCFullYear();
  const mjesec = t.getUTCMonth() + pomak;
  const zadnjiDan = new Date(Date.UTC(godina, mjesec + 1, 0)).getUTCDate();
  return new Date(Date.UTC(godina, mjesec, Math.min(dan, zadnjiDan))).toISOString().slice(0, 10);
}
