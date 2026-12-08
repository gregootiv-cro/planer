import { useEffect } from 'react';
import type { Dio } from './GlavniEkran';

/** Oznaka na <html> (i ime CSS boje) za svaki Dio. */
const OZNAKA: Record<Dio, string> = { Financije: 'financije', Planovi: 'planovi' };
/** Boja ruba sa satom; za Planove tamnija, da sat bude bijel (vidi stil.css). */
const BOJA_SATA: Record<Dio, string> = { Financije: '--financije', Planovi: '--planovi-sat' };

/**
 * Cijela stranica (i nijanse u stil.css) prati otvoreni Dio: oznaka na <html>,
 * pozadina iza stranice i područje sata na iPhoneu (theme-color).
 * Boje se čitaju iz stil.css, da su vlasnikove boje zapisane na jednom mjestu.
 */
export function useBojaStranice(otvoreno: Dio | null) {
  useEffect(() => {
    const html = document.documentElement;
    if (otvoreno) html.dataset.otvoreno = OZNAKA[otvoreno];
    else delete html.dataset.otvoreno;
    const boja = getComputedStyle(html).getPropertyValue(otvoreno ? BOJA_SATA[otvoreno] : '--bijela').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', boja);
  }, [otvoreno]);
}
