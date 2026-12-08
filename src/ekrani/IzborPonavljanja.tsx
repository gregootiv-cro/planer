import { useState } from 'react';
import { praviloZa, type Datum, type DanUTjednu, type Ponavljanje, type VrstaPonavljanja } from '../jezgra';

const DANI: readonly { dan: DanUTjednu; kratko: string; ime: string }[] = [
  { dan: 1, kratko: 'P', ime: 'ponedjeljak' },
  { dan: 2, kratko: 'U', ime: 'utorak' },
  { dan: 3, kratko: 'S', ime: 'srijeda' },
  { dan: 4, kratko: 'Č', ime: 'četvrtak' },
  { dan: 5, kratko: 'P', ime: 'petak' },
  { dan: 6, kratko: 'S', ime: 'subota' },
  { dan: 7, kratko: 'N', ime: 'nedjelja' },
];

/** Odabrano ponavljanje: vrsta (null = ne ponavlja se) i, za tjedno, dani. */
export interface OdabranoPonavljanje {
  readonly vrsta: VrstaPonavljanja | null;
  readonly dani: readonly DanUTjednu[];
}

/** Stanje izbora, početno iz postojećeg pravila. */
export function usePonavljanje(pocetno?: Ponavljanje) {
  return useState<OdabranoPonavljanje>({
    vrsta: pocetno?.vrsta ?? null,
    dani: pocetno?.vrsta === 'Tjedno' ? pocetno.dani : [],
  });
}

/** Pravilo za spremanje; mjesečno i godišnje se vežu uz datum prvog termina. */
export function praviloIzOdabira(o: OdabranoPonavljanje, prvi: Datum): Ponavljanje | undefined {
  return o.vrsta ? praviloZa(o.vrsta, prvi, o.dani) : undefined;
}

/** „Ponavlja se“: Ne, Dnevno, Tjedno (s danima), Mjesečno, Godišnje (ili samo dio njih). */
export function IzborPonavljanja({
  odabrano,
  onChange,
  vrste,
  prvi,
}: {
  odabrano: OdabranoPonavljanje;
  onChange: (o: OdabranoPonavljanje) => void;
  vrste: readonly VrstaPonavljanja[];
  /** Datum prvog termina: tjedno se zadano ponavlja na njegov dan u tjednu. */
  prvi?: Datum;
}) {
  const izbori = [null, ...vrste] as const;
  const { dani } = odabrano;
  return (
    <>
      <div
        role="radiogroup"
        aria-label="Ponavljanje"
        className="novcanici ponavljanje"
        style={{ gridTemplateColumns: `repeat(${izbori.length}, 1fr)` }}
      >
        {izbori.map((v) => (
          <button
            key={v ?? 'ne'}
            type="button"
            role="radio"
            aria-checked={odabrano.vrsta === v}
            onClick={() =>
              // Tjedno počinje s danom u tjednu prvog termina.
              onChange({ vrsta: v, dani: v === 'Tjedno' && !dani.length && prvi ? daniPrvog(prvi) : dani })
            }
          >
            {v ?? 'Jednom'}
          </button>
        ))}
      </div>
      {odabrano.vrsta === 'Tjedno' && (
        <div className="dani-tjedna" aria-label="Dani u tjednu">
          {DANI.map(({ dan, kratko, ime }) => (
            <button
              key={dan}
              type="button"
              aria-pressed={dani.includes(dan)}
              aria-label={ime}
              onClick={() =>
                onChange({
                  ...odabrano,
                  dani: dani.includes(dan) ? dani.filter((d) => d !== dan) : [...dani, dan],
                })
              }
            >
              {kratko}
            </button>
          ))}
        </div>
      )}
    </>
  );
}

/** Dan u tjednu prvog termina (zadano za tjedno ponavljanje). */
function daniPrvog(prvi: Datum): readonly DanUTjednu[] {
  const p = praviloZa('Tjedno', prvi);
  return p.vrsta === 'Tjedno' ? p.dani : [];
}

const OPIS_PONAVLJANJA: Record<VrstaPonavljanja, string> = {
  Dnevno: 'svaki dan',
  Tjedno: 'svaki tjedan',
  Mjesečno: 'svaki mjesec',
  Godišnje: 'svake godine',
};

/** ↻ uz naziv Ponavljajuće stavke (čitač ekrana čuje „ponavlja se svaki tjedan“). */
export function OznakaPonavljanja({ stavka }: { stavka: { readonly ponavljanje?: Ponavljanje } }) {
  if (!stavka.ponavljanje) return null;
  return (
    <span className="ponavlja-se" role="img" aria-label={`ponavlja se ${OPIS_PONAVLJANJA[stavka.ponavljanje.vrsta]}`}>
      ↻
    </span>
  );
}
