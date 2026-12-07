// Spremište: čitanje i spremanje podataka Jezgre.
// Izvedbe: IndexedDB u aplikaciji i u memoriji za testove.
import type { PodaciJezgre } from '../jezgra';

export interface Spremiste {
  ucitaj(): Promise<PodaciJezgre | null>;
  spremi(podaci: PodaciJezgre): Promise<void>;
}

export function memorijskoSpremiste(): Spremiste {
  let spremljeno: string | null = null;
  return {
    async ucitaj() {
      return spremljeno === null ? null : (JSON.parse(spremljeno) as PodaciJezgre);
    },
    async spremi(podaci) {
      spremljeno = JSON.stringify(podaci);
    },
  };
}

const TABLICA = 'podaci';
const KLJUC = 'jezgra';

function obecanje<T>(zahtjev: IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    zahtjev.onsuccess = () => resolve(zahtjev.result);
    zahtjev.onerror = () => reject(zahtjev.error);
  });
}

export function indexedDbSpremiste(imeBaze = 'planer'): Spremiste {
  let baza: Promise<IDBDatabase> | null = null;
  const otvori = () => {
    if (!baza) {
      const zahtjev = indexedDB.open(imeBaze, 1);
      zahtjev.onupgradeneeded = () => zahtjev.result.createObjectStore(TABLICA);
      baza = obecanje(zahtjev);
    }
    return baza;
  };

  return {
    async ucitaj() {
      const db = await otvori();
      const podaci = await obecanje(db.transaction(TABLICA).objectStore(TABLICA).get(KLJUC));
      return (podaci as PodaciJezgre | undefined) ?? null;
    },
    async spremi(podaci) {
      const db = await otvori();
      const upis = db.transaction(TABLICA, 'readwrite');
      upis.objectStore(TABLICA).put(podaci, KLJUC);
      await new Promise<void>((resolve, reject) => {
        upis.oncomplete = () => resolve();
        upis.onerror = upis.onabort = () => reject(upis.error);
      });
    },
  };
}
