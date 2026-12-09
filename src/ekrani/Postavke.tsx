import { useRef, useState } from 'react';
import { datumTrenutka, kreniIspocetkaSFinancijama, type PodaciJezgre } from '../jezgra';
import { GreskaKopije, procitajKopiju } from '../spremiste/kopija';
import { danasnjiDatum, kratkiDatum, trenutniTrenutak } from './datum';
import type { Izvrsi } from './izvrsi';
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
  izvrsi: Izvrsi;
  onPoruka: (p: Poruka) => void;
  onZatvori: () => void;
}) {
  const odabir = useRef<HTMLInputElement>(null);
  /** Podaci iz odabrane datoteke, dok se čeka potvrda uvoza. */
  const [zaUvoz, setZaUvoz] = useState<PodaciJezgre | null>(null);
  const [greska, setGreska] = useState<string | null>(null);
  const [potvrdaIspocetka, setPotvrdaIspocetka] = useState(false);

  function izvezi() {
    setGreska(null);
    return izveziPodatke(podaci, { sada: trenutniTrenutak(), danas: danasnjiDatum() }, izvrsi, (tekst) =>
      onPoruka({ tekst }),
    );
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

  async function kreniIspocetka() {
    try {
      const prije = podaci;
      await izvrsi((p) => kreniIspocetkaSFinancijama(p, danasnjiDatum()));
      onZatvori();
      onPoruka({ tekst: 'Financije kreću ispočetka.', ponisti: () => izvrsi(() => prije) });
    } catch {
      setGreska('Nije uspjelo. Pokušaj ponovo.');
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
          ? `Zadnji izvoz: ${kratkiDatum(datumTrenutka(podaci.zadnjiIzvoz))}`
          : 'Još nisi izvezao podatke.'}
      </p>
      <button type="button" className="glavni" onClick={izvezi}>
        Izvezi podatke
      </button>

      {zaUvoz ? (
        <div className="potvrda" role="group" aria-label="Potvrda uvoza">
          <span>
            Uvoz zamjenjuje sve sadašnje podatke kopijom
            {zaUvoz.zadnjiIzvoz ? ` od ${kratkiDatum(datumTrenutka(zaUvoz.zadnjiIzvoz))}` : '.'} Nastaviti?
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

      <h3 className="naslov-odjeljka odvojeno">Financije ispočetka</h3>
      <p className="sitno">
        Briše sve Troškove, Prihode i Prijenose, pa Pregled kreće od nule od danas. Stanja Novčanika ostaju ista.
        Planovi, Računi koji čekaju plaćanje, Pretplate i Kategorije ostaju.
      </p>
      {potvrdaIspocetka ? (
        <div className="potvrda" role="group" aria-label="Potvrda: Financije ispočetka">
          <span>Obrisati sve Troškove, Prihode i Prijenose?</span>
          <button type="button" className="poveznica" onClick={() => setPotvrdaIspocetka(false)}>
            Ne briši
          </button>
          <button type="button" className="opasno" onClick={kreniIspocetka}>
            Da, obriši
          </button>
        </div>
      ) : (
        <button type="button" className="obrisi" onClick={() => setPotvrdaIspocetka(true)}>
          Kreni ispočetka s Financijama
        </button>
      )}
      {greska && (
        <p role="alert" className="greska">
          {greska}
        </p>
      )}
    </Prozor>
  );
}
