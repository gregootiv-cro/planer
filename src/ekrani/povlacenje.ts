import { useRef, useState, type PointerEvent } from 'react';

/** Koliko piksela treba povući da povlačenje uspije. */
const DOVOLJNO = 80;

/**
 * Povlačenje prema dolje (zatvaranje prozora) ili prema gore (otvaranje trake): element prati prst,
 * a pušten nakon dovoljno dugog povlačenja javlja `onPovuceno`. Kraće povlačenje ga vraća na mjesto.
 */
export function usePovlacenje(smjer: 'dolje' | 'gore', onPovuceno: () => void) {
  const [pomak, setPomak] = useState(0);
  const pocetak = useRef<number | null>(null);
  const predznak = smjer === 'dolje' ? 1 : -1;

  const pusti = () => {
    if (pocetak.current === null) return;
    pocetak.current = null;
    setPomak(0);
    if (pomak * predznak >= DOVOLJNO) onPovuceno();
  };

  return {
    /** Pomak elementa (negativan prema gore), za style.transform. */
    pomak,
    /** Za element za koji se hvata (vrh prozora, traka). */
    hvatiste: {
      onPointerDown: (e: PointerEvent<HTMLElement>) => {
        // Gumb unutar hvatišta (npr. „otiv“) ostaje gumb: hvatanje bi mu oduzelo dodir.
        const gumb = (e.target as Element).closest('button');
        if (gumb && gumb !== e.currentTarget) return;
        pocetak.current = e.clientY;
        e.currentTarget.setPointerCapture?.(e.pointerId);
      },
      onPointerMove: (e: PointerEvent<HTMLElement>) => {
        if (pocetak.current !== null) setPomak(predznak * Math.max(0, predznak * (e.clientY - pocetak.current)));
      },
      onPointerUp: pusti,
      onPointerCancel: () => {
        pocetak.current = null;
        setPomak(0);
      },
    },
  };
}
