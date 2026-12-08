import { useEffect } from 'react';
import type { Dio } from './GlavniEkran';

/** Što je otvoreno preko cijelog ekrana: Dio ili Pregled. */
type PrekoEkrana = Dio | 'Pregled';

/** Oznaka na <html> (i ime CSS boje) za svaki Dio i Pregled. */
const OZNAKA: Record<PrekoEkrana, string> = { Financije: 'financije', Planovi: 'planovi', Pregled: 'pregled' };

/**
 * Cijela stranica (i nijanse u stil.css) prati otvoreni Dio: oznaka na <html>,
 * pozadina iza stranice i područje sata na iPhoneu (theme-color).
 * Boje se čitaju iz stil.css, da su vlasnikove boje zapisane na jednom mjestu.
 */
export function useBojaStranice(otvoreno: PrekoEkrana | null) {
  useEffect(() => {
    const html = document.documentElement;
    if (otvoreno) html.dataset.otvoreno = OZNAKA[otvoreno];
    else delete html.dataset.otvoreno;
    const boja = getComputedStyle(html).getPropertyValue(otvoreno ? `--${OZNAKA[otvoreno]}` : '--pozadina').trim();
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', boja);
  }, [otvoreno]);
}
