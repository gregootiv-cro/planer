import { useId } from 'react';
import { createPortal } from 'react-dom';
import { usePovlacenje } from './povlacenje';

/** Prozor koji izlazi odozdo, s naslovom na vrhu; zatvara se povlačenjem vrha prema dolje ili tipkom Esc. */
export function Prozor({
  naslov,
  onZatvori,
  children,
}: {
  naslov: string;
  onZatvori: () => void;
  children: React.ReactNode;
}) {
  const { pomak, hvatiste } = usePovlacenje('dolje', onZatvori);
  const idNaslova = useId();
  // Iscrtava se na vrhu stranice, da ga ništa iz otvorenog Dijela (npr. gumb +) ne prekrije.
  return createPortal(
    <div className="pozadina">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={idNaslova}
        className="list"
        style={pomak ? { transform: `translateY(${pomak}px)`, transition: 'none' } : undefined}
        onKeyDown={(e) => e.key === 'Escape' && onZatvori()}
      >
        <div className="vrh" {...hvatiste}>
          <span className="rucica" aria-hidden="true" />
          <span id={idNaslova} className="naslov-lista">
            {naslov}
          </span>
        </div>
        {children}
      </div>
    </div>,
    document.body,
  );
}
