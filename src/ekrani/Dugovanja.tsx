import { useState } from 'react';
import {
  dodajDugovanje,
  dugovanja,
  GreskaJezgre,
  NAJDULJE_IME_OSOBE,
  NAJDULJI_OPIS,
  obrisiDugovanje,
  obrisiStavku,
  podmiriDugovanje,
  SMJEROVI_DUGOVANJA,
  urediDugovanje,
  vratiDugovanje,
  type Dugovanje,
  type Novcanik,
  type NovoDugovanje,
  type PodaciJezgre,
  type SmjerDugovanja,
} from '../jezgra';
import { Brisanje } from './Brisanje';
import { trenutniTrenutak } from './datum';
import { prikaziIznos, tekstIznosa } from './iznos';
import type { Izvrsi } from './izvrsi';
import { iznosIzTeksta, PoljeIznosa } from './PoljeIznosa';
import type { Poruka } from './poruka';
import { Prozor } from './Prozor';

/** Nazivi dviju strana Dugovanja. */
const NAZIV_SMJERA: Record<SmjerDugovanja, string> = { Moje: 'Moja dugovanja', Meni: 'Dugovanja meni' };

type OtvoreniProzor =
  | { readonly prozor: 'Dugovanja'; readonly smjer: SmjerDugovanja }
  | { readonly prozor: 'Dugovanje'; readonly smjer: SmjerDugovanja; readonly dugovanje?: Dugovanje };

/**
 * U Financijama, između Stanja i Računa/Pretplata: prozorčić Dugovanja. Dodir otvara popis s dvije strane
 * (Moja dugovanja / Dugovanja meni) u kojem se dodaje, uređuje i briše. Samo Dugovanje ne mijenja Stanja;
 * kad se označi vraćenim, upisuje se Trošak (moje) ili Prihod (meni) u Kategoriji Dugovanja.
 */
export function Dugovanja({
  podaci,
  izvrsi,
  onPoruka,
}: {
  podaci: PodaciJezgre;
  izvrsi: Izvrsi;
  onPoruka: (p: Poruka) => void;
}) {
  const [otvoreno, setOtvoreno] = useState<OtvoreniProzor | null>(null);
  const d = dugovanja(podaci);
  const naPopis = (smjer: SmjerDugovanja) => setOtvoreno({ prozor: 'Dugovanja', smjer });

  return (
    <>
      <button type="button" className="prozorcic prozorcic-dugovanja" onClick={() => naPopis('Moje')}>
        <span className="naslov-prozorcica">Dugovanja</span>
        <span className="dvije-strane">
          <span>
            <span className="iznos-prozorcica broj">{prikaziIznos(d.ukupnoMoja)}</span>
            <span className="sitno">ja dugujem</span>
          </span>
          <span>
            <span className="iznos-prozorcica broj">{prikaziIznos(d.ukupnoMeni)}</span>
            <span className="sitno">duguju meni</span>
          </span>
        </span>
      </button>

      {otvoreno?.prozor === 'Dugovanja' && (
        <Prozor naslov="Dugovanja" onZatvori={() => setOtvoreno(null)}>
          <div role="radiogroup" aria-label="Strana" className="novcanici vrste-plana">
            {SMJEROVI_DUGOVANJA.map((s) => (
              <button key={s} type="button" role="radio" aria-checked={s === otvoreno.smjer} onClick={() => naPopis(s)}>
                {NAZIV_SMJERA[s]}
              </button>
            ))}
          </div>
          <PopisDugovanja
            smjer={otvoreno.smjer}
            popis={otvoreno.smjer === 'Moje' ? d.moja : d.meni}
            ukupno={otvoreno.smjer === 'Moje' ? d.ukupnoMoja : d.ukupnoMeni}
            onUredi={(dugovanje) => setOtvoreno({ prozor: 'Dugovanje', smjer: otvoreno.smjer, dugovanje })}
          />
          <button
            type="button"
            className="glavni"
            onClick={() => setOtvoreno({ prozor: 'Dugovanje', smjer: otvoreno.smjer })}
          >
            {otvoreno.smjer === 'Moje' ? 'Dodaj moje dugovanje' : 'Dodaj dugovanje meni'}
          </button>
        </Prozor>
      )}

      {otvoreno?.prozor === 'Dugovanje' && (
        <UnosDugovanja
          smjer={otvoreno.smjer}
          pocetno={otvoreno.dugovanje}
          onZatvori={() => naPopis(otvoreno.smjer)}
          onSpremi={async (novo) => {
            const id = otvoreno.dugovanje?.id;
            await izvrsi((p) => (id ? urediDugovanje(p, id, novo) : dodajDugovanje(p, novo)));
            naPopis(novo.smjer);
          }}
          onVraceno={
            otvoreno.dugovanje &&
            (async (novcanik) => {
              const vraceno = otvoreno.dugovanje!;
              let idStavke = '';
              await izvrsi((p) => {
                const podmireno = podmiriDugovanje(p, vraceno.id, novcanik, trenutniTrenutak());
                idStavke = podmireno.stavke.at(-1)!.id;
                return podmireno;
              });
              naPopis(vraceno.smjer);
              onPoruka({
                tekst: `Vraćeno: ${vraceno.osoba} ${prikaziIznos(vraceno.iznos)}`,
                ponisti: () => izvrsi((p) => obrisiStavku(vratiDugovanje(p, vraceno), idStavke)),
              });
            })
          }
          onObrisi={
            otvoreno.dugovanje &&
            (async () => {
              const obrisano = otvoreno.dugovanje!;
              await izvrsi((p) => obrisiDugovanje(p, obrisano.id));
              naPopis(obrisano.smjer);
              onPoruka({
                tekst: `Obrisano: ${obrisano.osoba}`,
                ponisti: () => izvrsi((p) => vratiDugovanje(p, obrisano)),
              });
            })
          }
        />
      )}
    </>
  );
}

function PopisDugovanja({
  smjer,
  popis,
  ukupno,
  onUredi,
}: {
  smjer: SmjerDugovanja;
  popis: readonly Dugovanje[];
  ukupno: number;
  onUredi: (d: Dugovanje) => void;
}) {
  if (popis.length === 0) {
    return <p className="napomena">{smjer === 'Moje' ? 'Nikome ništa ne duguješ.' : 'Nitko ti ništa ne duguje.'}</p>;
  }
  return (
    <>
      <p className="zbroj-pretplata">
        <span>
          Ukupno <b className="broj">{prikaziIznos(ukupno)}</b>
        </span>
      </p>
      <ul aria-label={NAZIV_SMJERA[smjer]} className="obaveze-popis">
        {popis.map((d) => (
          <li key={d.id} className="obaveza racun">
            <button type="button" className="obaveza-red" onClick={() => onUredi(d)}>
              <span className="naziv-obaveze">
                {d.osoba}
                {d.opis && <span className="opis-stavke">{d.opis}</span>}
              </span>
              <span className="broj">{prikaziIznos(d.iznos)}</span>
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}

/**
 * Novo Dugovanje ili uređivanje: strana, osoba, iznos i Opis. Postojeće se može označiti vraćenim
 * (uz izbor Novčanika; upisuje se novac) ili obrisati (ništa se ne upisuje).
 */
function UnosDugovanja({
  smjer: pocetnaStrana,
  pocetno,
  onSpremi,
  onVraceno,
  onObrisi,
  onZatvori,
}: {
  smjer: SmjerDugovanja;
  pocetno?: Dugovanje;
  onSpremi: (d: NovoDugovanje) => Promise<void>;
  onVraceno?: (novcanik: Novcanik) => Promise<void>;
  onObrisi?: () => Promise<void>;
  onZatvori: () => void;
}) {
  const [smjer, setSmjer] = useState<SmjerDugovanja>(pocetno?.smjer ?? pocetnaStrana);
  const [osoba, setOsoba] = useState(pocetno?.osoba ?? '');
  const [tekst, setTekst] = useState(pocetno ? tekstIznosa(pocetno.iznos) : '');
  const [opis, setOpis] = useState(pocetno?.opis ?? '');
  const [greska, setGreska] = useState<string | null>(null);
  const iznos = iznosIzTeksta(tekst);
  const spremno = osoba.trim() !== '' && iznos > 0;

  async function spremi() {
    if (!spremno) return;
    try {
      await onSpremi({ smjer, osoba, iznos, opis });
    } catch (e) {
      setGreska(e instanceof GreskaJezgre ? e.message : 'Spremanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  return (
    <Prozor naslov={pocetno ? 'Uredi Dugovanje' : 'Novo Dugovanje'} onZatvori={onZatvori}>
      <div role="radiogroup" aria-label="Strana" className="novcanici vrste-plana">
        {SMJEROVI_DUGOVANJA.map((s) => (
          <button key={s} type="button" role="radio" aria-checked={s === smjer} onClick={() => setSmjer(s)}>
            {s === 'Moje' ? 'Ja dugujem' : 'Duguju meni'}
          </button>
        ))}
      </div>
      <input
        className="polje-opis"
        aria-label={smjer === 'Moje' ? 'Komu dugujem' : 'Tko mi duguje'}
        placeholder={smjer === 'Moje' ? 'Komu dugujem' : 'Tko mi duguje'}
        value={osoba}
        maxLength={NAJDULJE_IME_OSOBE}
        autoComplete="off"
        autoFocus={!pocetno}
        onChange={(e) => setOsoba(e.target.value)}
      />
      <PoljeIznosa tekst={tekst} onChange={setTekst} onEnter={spremi} />
      <input
        className="polje-opis"
        aria-label="Opis"
        placeholder="Opis (za što)"
        value={opis}
        maxLength={NAJDULJI_OPIS}
        autoComplete="off"
        onChange={(e) => setOpis(e.target.value)}
      />
      {greska && (
        <p role="alert" className="greska">
          {greska}
        </p>
      )}
      <button type="button" className="glavni" disabled={!spremno} onClick={spremi}>
        Spremi
      </button>
      {onVraceno && pocetno && <Vraceno smjer={pocetno.smjer} onVraceno={onVraceno} onGreska={setGreska} />}
      {onObrisi && (
        <Brisanje sto="Obriši Dugovanje" pitanje="Obrisati bez upisa novca?" onObrisi={onObrisi} onGreska={setGreska} />
      )}
    </Prozor>
  );
}

/** „Vraćeno“: s kojeg (ili na koji) Novčanika je novac išao, pa potvrda. */
function Vraceno({
  smjer,
  onVraceno,
  onGreska,
}: {
  smjer: SmjerDugovanja;
  onVraceno: (novcanik: Novcanik) => Promise<void>;
  onGreska: (poruka: string) => void;
}) {
  const [pita, setPita] = useState(false);
  const [novcanik, setNovcanik] = useState<Novcanik>('Tekući');
  const [radi, setRadi] = useState(false);

  async function potvrdi() {
    if (radi) return;
    setRadi(true);
    try {
      await onVraceno(novcanik);
    } catch {
      setRadi(false);
      onGreska('Nije uspjelo. Pokušaj ponovo.');
    }
  }

  if (!pita) {
    return (
      <button type="button" className="sporedni vraceno" onClick={() => setPita(true)}>
        Vraćeno
      </button>
    );
  }
  return (
    <div className="potvrda u-stupcu" role="group" aria-label="Potvrda: vraćeno">
      <span>
        {smjer === 'Moje'
          ? 'Upisat će se Trošak u Kategoriji Dugovanja. S kojeg Novčanika?'
          : 'Upisat će se Prihod u Kategoriji Dugovanja. Na koji Novčanik?'}
      </span>
      <div role="radiogroup" aria-label="Novčanik" className="novcanici dva">
        {(['Tekući', 'Gotovina'] as const).map((n) => (
          <button key={n} type="button" role="radio" aria-checked={n === novcanik} onClick={() => setNovcanik(n)}>
            {n}
          </button>
        ))}
      </div>
      <div className="gumbi-potvrde">
        <button type="button" className="poveznica" onClick={() => setPita(false)}>
          Odustani
        </button>
        <button type="button" className="glavni" disabled={radi} onClick={potvrdi}>
          Da, vraćeno
        </button>
      </div>
    </div>
  );
}
