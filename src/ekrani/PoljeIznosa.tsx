import type { Iznos } from '../jezgra';
import { procitajIznos } from './iznos';

/** Iznos u eurima, s tipkovnicom za brojeve. */
export function PoljeIznosa({
  tekst,
  onChange,
  onEnter,
  autoFocus = false,
}: {
  tekst: string;
  onChange: (tekst: string) => void;
  onEnter: () => void;
  autoFocus?: boolean;
}) {
  return (
    <div className="polje-iznosa">
      <input
        className="polje-opis broj"
        aria-label="Iznos"
        inputMode="decimal"
        placeholder="0"
        value={tekst}
        autoComplete="off"
        autoFocus={autoFocus}
        onChange={(e) => procitajIznos(bezZadnjegZareza(e.target.value)) !== null && onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && onEnter()}
      />
      <span aria-hidden="true">€</span>
    </div>
  );
}

/** Upisani tekst iznosa u centima („12,“ dok se tek upisuje je 12 €). */
export function iznosIzTeksta(tekst: string): Iznos {
  return procitajIznos(bezZadnjegZareza(tekst)) ?? 0;
}

/** „12,“ dok se tek upisuje čita se kao „12“. */
const bezZadnjegZareza = (tekst: string) => tekst.replace(/[.,]$/, '');
