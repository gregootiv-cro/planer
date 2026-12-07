// Spremište: čitanje i spremanje stanja Jezgre.
// Izvedbe: IndexedDB u aplikaciji i u memoriji za testove.
import type { StanjeJezgre } from '../jezgra';

export interface Spremiste {
  ucitaj(): Promise<StanjeJezgre | null>;
  spremi(stanje: StanjeJezgre): Promise<void>;
}

export function memorijskoSpremiste(): Spremiste {
  let spremljeno: string | null = null;
  return {
    async ucitaj() {
      return spremljeno === null ? null : (JSON.parse(spremljeno) as StanjeJezgre);
    },
    async spremi(stanje) {
      spremljeno = JSON.stringify(stanje);
    },
  };
}

const TABLICA = 'stanje';
const KLJUC = 'jezgra';

export function indexedDbSpremiste(imeBaze = 'planer'): Spremiste {
  let baza: Promise<IDBDatabase> | null = null;
  const otvori = () =>
    (baza ??= new Promise((resolve, reject) => {
      const zahtjev = indexedDB.open(imeBaze, 1);
      zahtjev.onupgradeneeded = () => zahtjev.result.createObjectStore(TABLICA);
      zahtjev.onsuccess = () => resolve(zahtjev.result);
      zahtjev.onerror = () => reject(zahtjev.error);
    }));

  return {
    async ucitaj() {
      const db = await otvori();
      return new Promise((resolve, reject) => {
        const zahtjev = db.transaction(TABLICA).objectStore(TABLICA).get(KLJUC);
        zahtjev.onsuccess = () => resolve((zahtjev.result as StanjeJezgre | undefined) ?? null);
        zahtjev.onerror = () => reject(zahtjev.error);
      });
    },
    async spremi(stanje) {
      const db = await otvori();
      return new Promise((resolve, reject) => {
        const transakcija = db.transaction(TABLICA, 'readwrite');
        transakcija.objectStore(TABLICA).put(stanje, KLJUC);
        transakcija.oncomplete = () => resolve();
        transakcija.onerror = () => reject(transakcija.error);
      });
    },
  };
}
