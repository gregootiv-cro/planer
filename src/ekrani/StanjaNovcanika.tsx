import { useState } from 'react';
import {
  GreskaJezgre,
  NOVCANICI,
  obrisiStavku,
  razlikaUskladivanja,
  stanje,
  uskladiNovcanik,
  type Iznos,
  type Novcanik,
  type PodaciJezgre,
} from '../jezgra';
import { trenutniTrenutak } from './datum';
import { prikaziIznos, tekstIznosa } from './iznos';
import { iznosIzTeksta, PoljeIznosa } from './PoljeIznosa';
import type { Poruka } from './poruka';
import { Prozor } from './Prozor';

/** Stanje svakog Novčanika (Tekući, Gotovina, Štedni), u Financijama ispod Slobodnog. Dodir otvara Usklađivanje. */
export function StanjaNovcanika({
  podaci,
  izvrsi,
  onPoruka,
}: {
  podaci: PodaciJezgre;
  izvrsi: (naredba: (p: PodaciJezgre) => PodaciJezgre) => Promise<PodaciJezgre>;
  onPoruka: (p: Poruka) => void;
}) {
  const [uskladuje, setUskladuje] = useState<Novcanik | null>(null);
  return (
    <>
      <ul className="stanja" aria-label="Stanja Novčanika">
        {NOVCANICI.map((n) => (
          <li key={n}>
            <button type="button" aria-label={`Uskladi ${n}`} onClick={() => setUskladuje(n)}>
              <span className="sitno">{n}</span>
              <b className="broj">{prikaziIznos(stanje(podaci, n))}</b>
            </button>
          </li>
        ))}
      </ul>
      {uskladuje && (
        <Uskladivanje
          podaci={podaci}
          novcanik={uskladuje}
          onZatvori={() => setUskladuje(null)}
          onUskladi={async (stvarno) => {
            const nakon = await izvrsi((p) => uskladiNovcanik(p, uskladuje, stvarno, trenutniTrenutak()));
            const id = String(nakon.zadnjiId);
            setUskladuje(null);
            onPoruka({ tekst: `${uskladuje} je usklađen`, ponisti: () => izvrsi((p) => obrisiStavku(p, id)) });
          }}
        />
      )}
    </>
  );
}

/** Upis stvarnog stanja Novčanika; razlika postaje Trošak ili Prihod u Kategoriji Razno. */
function Uskladivanje({
  podaci,
  novcanik,
  onZatvori,
  onUskladi,
}: {
  podaci: PodaciJezgre;
  novcanik: Novcanik;
  onZatvori: () => void;
  onUskladi: (stvarno: Iznos) => Promise<void>;
}) {
  const uAplikaciji = stanje(podaci, novcanik);
  const [tekst, setTekst] = useState(tekstIznosa(Math.abs(uAplikaciji)));
  const [uMinusu, setUMinusu] = useState(uAplikaciji < 0);
  const [greska, setGreska] = useState<string | null>(null);
  const stvarno = (uMinusu ? -1 : 1) * iznosIzTeksta(tekst);
  const razlika = razlikaUskladivanja(podaci, novcanik, stvarno);

  async function uskladi() {
    if (!razlika) return;
    try {
      await onUskladi(stvarno);
    } catch (e) {
      setGreska(e instanceof GreskaJezgre ? e.message : 'Usklađivanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  return (
    <Prozor naslov={`Uskladi ${novcanik}`} onZatvori={onZatvori}>
      <p className="napomena">
        U aplikaciji: <b className="broj">{prikaziIznos(uAplikaciji)}</b>. Upiši koliko stvarno imaš.
      </p>
      <PoljeIznosa tekst={tekst} onChange={setTekst} onEnter={uskladi} autoFocus />
      <label className="cijeli-dan-izbor u-minusu">
        <input type="checkbox" checked={uMinusu} onChange={(e) => setUMinusu(e.target.checked)} />U minusu
      </label>
      <p className="sitno" aria-live="polite">
        {razlika
          ? `Upisat će se ${razlika.vrsta} ${prikaziIznos(razlika.iznos)} (Razno).`
          : 'Stanje je točno, nema razlike.'}
      </p>
      {greska && (
        <p role="alert" className="greska">
          {greska}
        </p>
      )}
      <button type="button" className="glavni" disabled={!razlika} onClick={uskladi}>
        Uskladi
      </button>
    </Prozor>
  );
}
