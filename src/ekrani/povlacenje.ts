import { useRef, useState, type PointerEvent } from 'react';

/** Koliko piksela prema dolje treba povući da se prozor zatvori. */
const DOVOLJNO = 80;

/**
 * Povlačenje prozora prema dolje: prozor prati prst, a pušten nakon dovoljno dugog
 * povlačenja se zatvara. Kraće povlačenje ga vraća na mjesto (ništa se ne gubi).
 */
export function usePovlacenjeDolje(onZatvori: () => void) {
  const [pomak, setPomak] = useState(0);
  const pocetak = useRef<number | null>(null);

  const pusti = () => {
    if (pocetak.current === null) return;
    pocetak.current = null;
    if (pomak >= DOVOLJNO) onZatvori();
    else setPomak(0);
  };

  return {
    /** Pomak prozora, za style.transform. */
    pomak,
    /** Za element za koji se prozor hvata (vrh prozora). */
    hvatiste: {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        pocetak.current = e.clientY;
        e.currentTarget.setPointerCapture?.(e.pointerId);
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        if (pocetak.current !== null) setPomak(Math.max(0, e.clientY - pocetak.current));
      },
      onPointerUp: pusti,
      onPointerCancel: () => {
        pocetak.current = null;
        setPomak(0);
      },
    },
  };
}
