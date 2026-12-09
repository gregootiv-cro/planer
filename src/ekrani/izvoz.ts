import { zabiljeziIzvoz, type PodaciJezgre } from '../jezgra';
import { imeDatotekeKopije, sigurnosnaKopija } from '../spremiste/kopija';
import { danasnjiDatum, trenutniTrenutak } from './datum';

type Izvrsi = (naredba: (p: PodaciJezgre) => PodaciJezgre) => Promise<PodaciJezgre>;

/**
 * Izvezi podatke: jedna datoteka sigurnosne kopije. Na iPhoneu se otvara izbornik dijeljenja
 * („Spremi u Datoteke“, npr. iCloud Drive); drugdje se datoteka preuzme.
 * Vraća false ako je korisnik odustao (tada se izvoz ne bilježi).
 */
export async function izveziPodatke(podaci: PodaciJezgre, izvrsi: Izvrsi): Promise<boolean> {
  const sada = trenutniTrenutak();
  // Kopija već sadrži zapis o ovom izvozu, pa uvoz vraća točno ovo stanje.
  const tekst = sigurnosnaKopija(zabiljeziIzvoz(podaci, sada));
  const datoteka = new File([tekst], imeDatotekeKopije(danasnjiDatum()), { type: 'application/json' });
  if (navigator.canShare?.({ files: [datoteka] })) {
    try {
      await navigator.share({ files: [datoteka] });
    } catch (e) {
      if (e instanceof DOMException && e.name === 'AbortError') return false;
      throw e;
    }
  } else {
    const poveznica = document.createElement('a');
    poveznica.href = URL.createObjectURL(datoteka);
    poveznica.download = datoteka.name;
    poveznica.click();
    setTimeout(() => URL.revokeObjectURL(poveznica.href), 10_000);
  }
  await izvrsi((p) => zabiljeziIzvoz(p, sada));
  return true;
}
