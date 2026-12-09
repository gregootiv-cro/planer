import { zabiljeziIzvoz, type Datum, type PodaciJezgre, type Trenutak } from '../jezgra';
import { imeDatotekeKopije, sigurnosnaKopija } from '../spremiste/kopija';
import type { Izvrsi } from './izvrsi';

/**
 * Izvezi podatke: jedna datoteka sigurnosne kopije. Na iPhoneu se otvara izbornik dijeljenja
 * („Spremi u Datoteke“, npr. iCloud Drive); drugdje se datoteka preuzme.
 * Izvoz se bilježi (i javlja) samo ako korisnik nije odustao.
 */
export async function izveziPodatke(
  podaci: PodaciJezgre,
  { sada, danas }: { sada: Trenutak; danas: Datum },
  izvrsi: Izvrsi,
  javi: (tekst: string) => void,
): Promise<void> {
  try {
    // Kopija već sadrži zapis o ovom izvozu, pa uvoz vraća točno ovo stanje.
    const tekst = sigurnosnaKopija(zabiljeziIzvoz(podaci, sada));
    const datoteka = new File([tekst], imeDatotekeKopije(danas), { type: 'application/json' });
    if (!(await spremiDatoteku(datoteka))) return;
    await izvrsi((p) => zabiljeziIzvoz(p, sada));
    javi('Podaci su izvezeni.');
  } catch {
    javi('Izvoz nije uspio. Pokušaj ponovo.');
  }
}

/** Izbornik dijeljenja ako ga ima, inače preuzimanje. False: korisnik je odustao. */
async function spremiDatoteku(datoteka: File): Promise<boolean> {
  if (navigator.canShare?.({ files: [datoteka] })) {
    try {
      await navigator.share({ files: [datoteka] });
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
      throw e;
    }
    return true;
  }
  const poveznica = document.createElement('a');
  poveznica.href = URL.createObjectURL(datoteka);
  poveznica.download = datoteka.name;
  poveznica.click();
  setTimeout(() => URL.revokeObjectURL(poveznica.href), 10_000);
  return true;
}
