import { useState } from 'react';
import {
  GreskaJezgre,
  ponistiPotvrduPlace,
  potvrdiPlacu,
  pretplateZaPotvrdu,
  prijedlogStednje,
  uStednju,
  ocekivanaPlaca,
  type Datum,
  type Iznos,
  type PodaciJezgre,
  type Trenutak,
} from '../jezgra';
import { kratkiDatum, trenutniTrenutak } from './datum';
import { prikaziIznos, tekstIznosa } from './iznos';
import { iznosIzTeksta, PoljeIznosa } from './PoljeIznosa';
import type { Poruka } from './poruka';
import { Prozor } from './Prozor';

type Korak = { readonly korak: 'potvrda' } | { readonly korak: 'štednja'; readonly potvrdeno: Trenutak };

/**
 * Očekivana plaća u Financijama, od svog dana dok se ne potvrdi („kasni“ nakon datuma). Potvrda
 * upisuje plaću i Pretplate, pa nudi Štednju (iznos se može promijeniti ili preskočiti).
 */
export function OcekivanaPlacaBlok({
  podaci,
  danas,
  izvrsi,
  onPoruka,
}: {
  podaci: PodaciJezgre;
  danas: Datum;
  izvrsi: (naredba: (p: PodaciJezgre) => PodaciJezgre) => Promise<PodaciJezgre>;
  onPoruka: (p: Poruka) => void;
}) {
  const [korak, setKorak] = useState<Korak | null>(null);
  const placa = ocekivanaPlaca(podaci, danas);

  /** Kraj: poruka s Poništi koja miče potvrdu (i Štednju prebačenu uz nju). */
  const zavrsi = (potvrdeno: Trenutak) => {
    setKorak(null);
    onPoruka({ tekst: 'Plaća je potvrđena', ponisti: () => izvrsi((p) => ponistiPotvrduPlace(p, potvrdeno)) });
  };

  return (
    <>
      {placa && (
        <section className={placa.kasni ? 'placa kasni-placa' : 'placa'} aria-label="Očekivana plaća">
          <span>
            <b>Plaća {prikaziIznos(placa.iznos)}</b>
            <span className="sitno">{placa.kasni ? `kasni · ${kratkiDatum(placa.datum)}` : 'stiže danas'}</span>
          </span>
          <button type="button" className="mali-gumb" onClick={() => setKorak({ korak: 'potvrda' })}>
            Potvrdi
          </button>
        </section>
      )}
      {korak?.korak === 'potvrda' && placa && (
        <PotvrdaPlace
          iznos={placa.iznos}
          pretplate={pretplateZaPotvrdu(podaci, danas).map((x) => `${x.naziv} ${prikaziIznos(x.iznos)}`)}
          onZatvori={() => setKorak(null)}
          onPotvrdi={async (iznos) => {
            const kada = trenutniTrenutak();
            await izvrsi((p) => potvrdiPlacu(p, iznos, kada));
            setKorak({ korak: 'štednja', potvrdeno: kada });
          }}
        />
      )}
      {korak?.korak === 'štednja' && (
        <PrijedlogStednje
          prijedlog={prijedlogStednje(podaci)}
          onPreskoci={() => zavrsi(korak.potvrdeno)}
          onPrebaci={async (iznos) => {
            await izvrsi((p) => uStednju(p, iznos, korak.potvrdeno));
            zavrsi(korak.potvrdeno);
          }}
        />
      )}
    </>
  );
}

function PotvrdaPlace({
  iznos,
  pretplate,
  onPotvrdi,
  onZatvori,
}: {
  iznos: Iznos;
  /** „Mobitel 15,99 €“ za svaku Pretplatu koja će se upisati. */
  pretplate: readonly string[];
  onPotvrdi: (iznos: Iznos) => Promise<void>;
  onZatvori: () => void;
}) {
  return (
    <Prozor naslov="Potvrdi plaću" onZatvori={onZatvori}>
      <p className="napomena">Plaća ulazi na Tekući i od danas počinje novi Plaćni mjesec.</p>
      <UnosIznosa
        pocetni={iznos}
        gumb="Potvrdi"
        greskaNeuspjeha="Potvrda nije uspjela. Pokušaj ponovo."
        onPotvrdi={onPotvrdi}
      >
        {pretplate.length > 0 && <p className="napomena sitno">Upisat će se i Pretplate: {pretplate.join(', ')}.</p>}
      </UnosIznosa>
    </Prozor>
  );
}

function PrijedlogStednje({
  prijedlog,
  onPrebaci,
  onPreskoci,
}: {
  prijedlog?: Iznos;
  onPrebaci: (iznos: Iznos) => Promise<void>;
  onPreskoci: () => void;
}) {
  return (
    <Prozor naslov="Štednja" onZatvori={onPreskoci}>
      <p className="napomena">Prebaciti dio plaće s Tekućeg na Štedni?</p>
      <UnosIznosa
        pocetni={prijedlog}
        gumb="Prebaci"
        greskaNeuspjeha="Prijenos nije uspio. Pokušaj ponovo."
        onPotvrdi={onPrebaci}
      />
      <button type="button" className="glavni drugi" onClick={onPreskoci}>
        Preskoči
      </button>
    </Prozor>
  );
}

/** Polje iznosa i gumb „Potvrdi 1.350 €“; dok se sprema, gumb je ugašen (dvostruki dodir upisuje jednom). */
function UnosIznosa({
  pocetni,
  gumb,
  greskaNeuspjeha,
  onPotvrdi,
  children,
}: {
  pocetni?: Iznos;
  gumb: string;
  greskaNeuspjeha: string;
  onPotvrdi: (iznos: Iznos) => Promise<void>;
  children?: React.ReactNode;
}) {
  const [tekst, setTekst] = useState(pocetni ? tekstIznosa(pocetni) : '');
  const [greska, setGreska] = useState<string | null>(null);
  const [salje, setSalje] = useState(false);
  const iznos = iznosIzTeksta(tekst);

  async function potvrdi() {
    if (iznos <= 0 || salje) return;
    setSalje(true);
    try {
      await onPotvrdi(iznos);
    } catch (e) {
      setSalje(false);
      setGreska(e instanceof GreskaJezgre ? e.message : greskaNeuspjeha);
    }
  }

  return (
    <>
      <PoljeIznosa tekst={tekst} onChange={setTekst} onEnter={potvrdi} autoFocus />
      {children}
      {greska && (
        <p role="alert" className="greska">
          {greska}
        </p>
      )}
      <button type="button" className="glavni" disabled={iznos <= 0 || salje} onClick={potvrdi}>
        {gumb} {iznos > 0 ? prikaziIznos(iznos) : ''}
      </button>
    </>
  );
}
