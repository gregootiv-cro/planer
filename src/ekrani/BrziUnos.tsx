import { useState } from 'react';
import {
  GreskaJezgre,
  KATEGORIJA_UPISANOG_PRIHODA,
  kategorijeTroskova,
  NAJDULJI_OPIS,
  NOVCANICI,
  VRSTE_NOVCA,
  type Kategorija,
  type NovaKategorija,
  type Novcanik,
  type PodaciJezgre,
  type PromjenaStavke,
} from '../jezgra';
import { procitajIznos, tekstIznosa } from './iznos';
import { Brisanje } from './Brisanje';
import { ObrazacKategorije } from './ObrazacKategorije';
import { usePovlacenje } from './povlacenje';
import { pritisni, TIPKE, type Tipka } from './tipkovnica';

const NAZIV_TIPKE: Partial<Record<string, string>> = {
  ',': 'Zarez',
  '⌫': 'Obriši zadnji znak',
};

type Vrsta = (typeof VRSTE_NOVCA)[number];

/**
 * Brzi unos u Financije: Trošak (zadano), Prihod ili Prijenos. Iznos, dodir na Kategoriju, Spremi.
 * Prihod nema izbor Kategorije (ide u Razno), samo Opis.
 * Novčanik je Tekući dok se ne promijeni; Prijenos je zadano s Tekućeg u Štedni.
 * S `pocetno` isti prozor služi za uređivanje postojeće Stavke (vrsta se tada ne mijenja).
 */
export function BrziUnos({
  pocetno,
  podaci,
  onSpremi,
  onObrisi,
  onDodajKategoriju,
  onUrediKategoriju,
  onZatvori,
}: {
  pocetno?: PromjenaStavke;
  /** Za ponudu Kategorija (i onih koje je korisnik dodao). */
  podaci: PodaciJezgre;
  onSpremi: (promjena: PromjenaStavke) => Promise<void>;
  /** Samo pri uređivanju: briše Stavku (nakon potvrde). */
  onObrisi?: () => Promise<void>;
  /** Vraća id nove Kategorije. */
  onDodajKategoriju: (nova: NovaKategorija) => Promise<string>;
  onUrediKategoriju: (id: string, promjena: NovaKategorija) => Promise<void>;
  onZatvori: () => void;
}) {
  const [tekst, setTekst] = useState(pocetno ? tekstIznosa(pocetno.iznos) : '');
  // Pri uređivanju prva tipka zamjenjuje stari iznos (⌫ ga ipak briše znak po znak).
  const [zamijeniIznos, setZamijeniIznos] = useState(pocetno !== undefined);

  function tipka(t: Tipka) {
    setTekst((x) => pritisni(zamijeniIznos && t !== '⌫' ? '' : x, t));
    setZamijeniIznos(false);
  }
  const [vrsta, setVrsta] = useState<Vrsta>(pocetno?.vrsta ?? 'Trošak');
  const [kategorija, setKategorija] = useState<string | null>(
    pocetno && pocetno.vrsta !== 'Prijenos' ? pocetno.kategorija : null,
  );
  const [novcanik, setNovcanik] = useState<Novcanik>(
    pocetno && pocetno.vrsta !== 'Prijenos' ? pocetno.novcanik : 'Tekući',
  );
  const [iz, setIz] = useState<Novcanik>(pocetno?.vrsta === 'Prijenos' ? pocetno.iz : 'Tekući');
  const [u, setU] = useState<Novcanik>(pocetno?.vrsta === 'Prijenos' ? pocetno.u : 'Štedni');
  const [opis, setOpis] = useState(pocetno?.opis ?? '');
  const [greska, setGreska] = useState<string | null>(null);
  // Ispod Kategorija: obrazac za novu ili za uređivanje postojeće; „Uredi“ pretvara čipove u gumbe za uređivanje.
  const [obrazac, setObrazac] = useState<null | 'nova' | Kategorija>(null);
  const [uredjujeKategorije, setUredjujeKategorije] = useState(false);
  const { pomak, hvatiste } = usePovlacenje('dolje', onZatvori);

  async function dodajKategoriju(nova: NovaKategorija) {
    setKategorija(await onDodajKategoriju(nova)); // greške prikazuje obrazac
    setObrazac(null);
  }

  async function urediKategoriju(id: string, promjena: NovaKategorija) {
    await onUrediKategoriju(id, promjena); // greške prikazuje obrazac
    setObrazac(null);
  }

  function promijeniVrstu(nova: Vrsta) {
    setVrsta(nova);
    setKategorija(nova === 'Prihod' ? KATEGORIJA_UPISANOG_PRIHODA : null);
    setGreska(null);
  }

  // „2,“ se čita kao 2 €: zarez na kraju još čeka decimale.
  const iznos = procitajIznos(tekst.replace(/,$/, '')) ?? 0;
  const promjena: PromjenaStavke | null =
    vrsta === 'Prijenos'
      ? iz === u
        ? null
        : { vrsta, iznos, iz, u, opis }
      : kategorija === null
        ? null
        : { vrsta, iznos, kategorija, novcanik, opis };
  const spremno = iznos > 0 && promjena !== null;
  const naslov = `${pocetno ? 'Uredi' : 'Novi'} ${vrsta}`;

  async function spremi() {
    if (!spremno || !promjena) return;
    try {
      await onSpremi(promjena);
    } catch (e) {
      setGreska(e instanceof GreskaJezgre ? e.message : 'Spremanje nije uspjelo. Pokušaj ponovo.');
    }
  }

  return (
    // Ne zatvara se na dodir izvan prozora, da slučajan dodir ne obriše upisani iznos.
    <div className="pozadina">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="brzi-unos-naslov"
        className="list"
        style={pomak ? { transform: `translateY(${pomak}px)`, transition: 'none' } : undefined}
        onKeyDown={(e) => e.key === 'Escape' && onZatvori()}
      >
        {/* Zatvara se povlačenjem vrha prozora prema dolje (nema gumba Odustani). */}
        <div className="vrh" {...hvatiste}>
          <span className="rucica" aria-hidden="true" />
          <span id="brzi-unos-naslov" className="naslov-lista">
            {naslov}
          </span>
        </div>

        {!pocetno && (
          <div role="radiogroup" aria-label="Vrsta" className="novcanici vrste">
            {VRSTE_NOVCA.map((v) => (
              <button key={v} type="button" role="radio" aria-checked={v === vrsta} onClick={() => promijeniVrstu(v)}>
                {v}
              </button>
            ))}
          </div>
        )}

        <output aria-label="Iznos" className={zamijeniIznos ? 'iznos broj zamjena' : 'iznos broj'}>
          {tekst || '0'} €
        </output>

        {vrsta === 'Prijenos' ? (
          <>
            <IzborNovcanika naziv="Iz" vidljivNaziv odabran={iz} onOdaberi={setIz} />
            <IzborNovcanika naziv="U" vidljivNaziv odabran={u} onOdaberi={setU} />
            <p className="napomena-prijenosa">
              {iz === u ? 'Odaberi dva različita Novčanika.' : u === 'Štedni' ? 'Ovo je Štednja.' : '\u00a0'}
            </p>
          </>
        ) : vrsta === 'Trošak' ? (
          <>
            <div role="radiogroup" aria-label="Kategorija" className="cipovi">
              {kategorijeTroskova(podaci).map((k) =>
                uredjujeKategorije ? (
                  <button
                    key={k.id}
                    type="button"
                    aria-label={`Uredi ${k.naziv}`}
                    aria-pressed={obrazac !== null && obrazac !== 'nova' && obrazac.id === k.id}
                    className="cip uredi"
                    onClick={() => setObrazac(k)}
                  >
                    <i style={{ background: k.boja }} aria-hidden="true" />
                    {k.naziv}
                  </button>
                ) : (
                  <button
                    key={k.id}
                    type="button"
                    role="radio"
                    aria-checked={k.id === kategorija}
                    className="cip"
                    onClick={() => setKategorija(k.id)}
                  >
                    <i style={{ background: k.boja }} aria-hidden="true" />
                    {k.naziv}
                  </button>
                ),
              )}
              {uredjujeKategorije ? (
                <button
                  type="button"
                  className="cip nova"
                  onClick={() => {
                    setUredjujeKategorije(false);
                    setObrazac(null);
                  }}
                >
                  Gotovo
                </button>
              ) : (
                obrazac === null && (
                  <>
                    <button type="button" className="cip nova" onClick={() => setObrazac('nova')}>
                      + Nova
                    </button>
                    <button type="button" className="cip nova" onClick={() => setUredjujeKategorije(true)}>
                      Uredi
                    </button>
                  </>
                )
              )}
            </div>

            {uredjujeKategorije && obrazac === null && (
              <p className="sitno">Dodirni Kategoriju koju želiš preimenovati ili obojati.</p>
            )}
            {obrazac === 'nova' && <ObrazacKategorije onSpremi={dodajKategoriju} onOdustani={() => setObrazac(null)} />}
            {obrazac !== null && obrazac !== 'nova' && (
              <ObrazacKategorije
                key={obrazac.id}
                uredjena={obrazac}
                onSpremi={(promjena) => urediKategoriju(obrazac.id, promjena)}
                onOdustani={() => setObrazac(null)}
              />
            )}
          </>
        ) : null}

        <input
          className="polje-opis"
          aria-label="Opis"
          placeholder="Opis"
          value={opis}
          maxLength={NAJDULJI_OPIS}
          autoComplete="off"
          enterKeyHint="done"
          onChange={(e) => setOpis(e.target.value)}
        />

        <div className="tipke">
          {TIPKE.map((t) => (
            <button key={t} type="button" aria-label={NAZIV_TIPKE[t]} onClick={() => tipka(t)}>
              {t}
            </button>
          ))}
        </div>

        {vrsta !== 'Prijenos' && <IzborNovcanika naziv="Novčanik" odabran={novcanik} onOdaberi={setNovcanik} />}

        {greska && (
          <p role="alert" className="greska">
            {greska}
          </p>
        )}
        <button type="button" className="glavni" disabled={!spremno} onClick={spremi}>
          Spremi
        </button>

        {onObrisi && (
          <Brisanje
            sto={`Obriši ${vrsta}`}
            pitanje={`Obrisati ovaj ${vrsta}?`}
            onObrisi={onObrisi}
            onGreska={setGreska}
          />
        )}
      </div>
    </div>
  );
}

function IzborNovcanika({
  naziv,
  vidljivNaziv = false,
  odabran,
  onOdaberi,
}: {
  naziv: string;
  /** Za Prijenos: „Iz“ i „U“ moraju se vidjeti, „Novčanik“ je jasan i bez natpisa. */
  vidljivNaziv?: boolean;
  odabran: Novcanik;
  onOdaberi: (n: Novcanik) => void;
}) {
  return (
    <div role="radiogroup" aria-label={naziv} className={vidljivNaziv ? 'novcanici s-nazivom' : 'novcanici'}>
      {vidljivNaziv && (
        <span className="naziv-izbora" aria-hidden="true">
          {naziv}
        </span>
      )}
      {NOVCANICI.map((n) => (
        <button key={n} type="button" role="radio" aria-checked={n === odabran} onClick={() => onOdaberi(n)}>
          {n}
        </button>
      ))}
    </div>
  );
}
