import { useEffect } from 'react';
import type { Dio } from './GlavniEkran';

const BOJA: Record<Dio, string> = { Financije: '--financije', Planovi: '--planovi' };

/**
 * Cijela stranica (i nijanse u stil.css) prati otvoreni Dio: oznaka na <html>,
 * pozadina iza stranice i područje sata na iPhoneu (theme-color).
 */
export function useBojaStranice(otvoreno: Dio | null) {
  useEffect(() => {
    const html = document.documentElement;
    if (otvoreno) html.dataset.otvoreno = otvoreno === 'Financije' ? 'financije' : 'planovi';
    else delete html.dataset.otvoreno;
    const boja = getComputedStyle(html).getPropertyValue(otvoreno ? BOJA[otvoreno] : '--bijela').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', boja);
  }, [otvoreno]);
}
