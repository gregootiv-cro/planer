# Planer

Osobna aplikacija za iPhone (PWA) koja na jednom mjestu drži obaveze, događaje i novac.

Adresa: https://gregootiv-cro.github.io/planer/ (u Safariju: Dijeli → Dodaj na početni zaslon).

- `GLOSSARY.md` – rječnik pojmova projekta
- `docs/adr/` – zapisi važnih odluka
- `.claude/skills/` – radni postupci za Claude (Matt Pocock, MIT licenca)

Osobni podaci korisnika spremaju se samo na uređaju i nikad nisu dio ovog repozitorija.

## Za razvoj

- `src/jezgra/` – Jezgra: pravila domene, čisti TypeScript
- `src/spremiste/` – Spremište: IndexedDB u aplikaciji, memorija u testovima
- `src/ekrani/` – Ekrani (React)
- `npm run dev` – pokreni lokalno
- `npm run typecheck`, `npm test` (Vitest), `npm run test:e2e` (Playwright na veličini iPhonea)

Svaka promjena na `main` pokreće testove, a ako prođu, objavu na GitHub Pages (`.github/workflows/objava.yml`).
