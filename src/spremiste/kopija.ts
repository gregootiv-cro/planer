// Sigurnosna kopija: svi podaci Jezgre u jednoj datoteci, s oznakom i verzijom formata.
import { jePostavljeno, type Datum, type PodaciJezgre } from '../jezgra';

const FORMAT_KOPIJE = 'otiv-kopija';
/** Raste kad se promijeni oblik podataka u datoteci (tada procitajKopiju dobiva prijelaz sa starije verzije). */
export const VERZIJA_KOPIJE = 1;

/** Datoteka ne može biti uvezena; poruka je za korisnika. */
export class GreskaKopije extends Error {}

interface Kopija {
  readonly format: typeof FORMAT_KOPIJE;
  readonly verzija: number;
  readonly podaci: PodaciJezgre;
}

/** Sadržaj datoteke sigurnosne kopije. */
export function sigurnosnaKopija(podaci: PodaciJezgre): string {
  const kopija: Kopija = { format: FORMAT_KOPIJE, verzija: VERZIJA_KOPIJE, podaci };
  return JSON.stringify(kopija);
}

/** Podaci iz datoteke sigurnosne kopije; nepoznatu ili oštećenu datoteku odbija. */
export function procitajKopiju(tekst: string): PodaciJezgre {
  const nijeKopija = new GreskaKopije('Ovo nije sigurnosna kopija Otiva.');
  let kopija: Partial<Kopija>;
  try {
    kopija = JSON.parse(tekst);
  } catch {
    throw nijeKopija;
  }
  if (kopija?.format !== FORMAT_KOPIJE || typeof kopija.verzija !== 'number') throw nijeKopija;
  if (kopija.verzija > VERZIJA_KOPIJE) {
    throw new GreskaKopije('Kopija je iz novije verzije aplikacije. Osvježi aplikaciju pa pokušaj ponovo.');
  }
  const { podaci } = kopija;
  const popisi = [podaci?.stavke, podaci?.obaveze, podaci?.dogadaji, podaci?.racuni, podaci?.pretplate];
  if (!podaci || !Array.isArray(podaci.stavke) || popisi.some((p) => p !== undefined && !Array.isArray(p))) {
    throw nijeKopija;
  }
  if (!jePostavljeno(podaci)) throw nijeKopija;
  return podaci;
}

/** Ime datoteke: „otiv-kopija-2026-12-09.json“. */
export function imeDatotekeKopije(danas: Datum): string {
  return `${FORMAT_KOPIJE}-${danas}.json`;
}
