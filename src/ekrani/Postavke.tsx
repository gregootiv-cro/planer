import { useRef, useState } from 'react';
import type { PodaciJezgre } from '../jezgra';
import { GreskaKopije, procitajKopiju } from '../spremiste/kopija';
import { kratkiDatum } from './datum';
import { izveziPodatke } from './izvoz';
import type { Poruka } from './poruka';
import { Prozor } from './Prozor';

/** Postavke: sigurnosna kopija (Izvezi podatke / Uvezi podatke). */
export function Postavke({
  podaci,
  izvrsi,
  onPoruka,
  onZatvori,
}: {
  podaci: PodaciJezgre;
  izvrsi: (naredba: (p: PodaciJezgre) => PodaciJezgre) => Promise<PodaciJezgre>;
  onPoruka: (p: Poruka) => void;
  onZatvori: () => void;
}) {
  const odabir = useRef<HTMLInputElement>(null);
  /** Podaci iz odabrane datoteke, dok se čeka potvrda uvoza. */
  const [zaUvoz, setZaUvoz] = useState<PodaciJezgre | null>(null);
  const [greska, setGreska] = useState<string | null>(null);

  async function izvezi() {
    setGreska(null);
    try {
      if (await izveziPodatke(podaci, izvrsi)) onPoruka({ tekst: 'Podaci su izvezeni.' });
    } catch {
      setGreska('Izvoz nije uspio. Pokušaj ponovo.');
    }
  }

  async function procitaj(datoteka: File | undefined) {
    setGreska(null);
    if (!datoteka) return;
    try {
      setZaUvoz(procitajKopiju(await datoteka.text()));
    } catch (e) {
      setGreska(e instanceof GreskaKopije ? e.message : 'Datoteka se ne može pročitati.');
    } finally {
      if (odabir.current) odabir.current.value = ''; // ista datoteka se može odabrati ponovo
    }
  }

  async function uvezi(uvezeni: PodaciJezgre) {
    try {
      await izvrsi(() => uvezeni);
      onZatvori();
      onPoruka({ tekst: 'Podaci su uvezeni.' });
    } catch {
      setGreska('Uvoz nije uspio. Pokušaj ponovo.');
    }
  }

  return (
    <Prozor naslov="Postavke" onZatvori={onZatvori}>
      <h3 className="naslov-odjeljka">Sigurnosna kopija</h3>
      <p className="sitno">
        Podaci žive samo na ovom uređaju. Izvezi ih u jednu datoteku (npr. u iCloud Drive) da ih možeš vratiti.
      </p>
      <p className="sitno" aria-label="Zadnji izvoz">
        {podaci.zadnjiIzvoz
          ? `Zadnji izvoz: ${kratkiDatum(podaci.zadnjiIzvoz.slice(0, 10))}`
          : 'Još nisi izvezao podatke.'}
      </p>
      <button type="button" className="glavni" onClick={izvezi}>
        Izvezi podatke
      </button>

      {zaUvoz ? (
        <div className="potvrda-brisanja" role="group" aria-label="Potvrda uvoza">
          <span>
            Uvoz zamjenjuje sve sadašnje podatke kopijom
            {zaUvoz.zadnjiIzvoz ? ` od ${kratkiDatum(zaUvoz.zadnjiIzvoz.slice(0, 10))}` : '.'} Nastaviti?
          </span>
          <button type="button" className="poveznica" onClick={() => setZaUvoz(null)}>
            Ne uvozi
          </button>
          <button type="button" className="opasno" onClick={() => uvezi(zaUvoz)}>
            Da, uvezi
          </button>
        </div>
      ) : (
        <button type="button" className="sporedni uvoz" onClick={() => odabir.current?.click()}>
          Uvezi podatke
        </button>
      )}
      <input
        ref={odabir}
        type="file"
        accept="application/json,.json"
        aria-label="Datoteka sigurnosne kopije"
        hidden
        onChange={(e) => procitaj(e.target.files?.[0])}
      />
      {greska && (
        <p role="alert" className="greska">
          {greska}
        </p>
      )}
    </Prozor>
  );
}
