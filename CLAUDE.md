# Planer

Osobna iPhone aplikacija (PWA) koja na jednom mjestu drži obaveze, događaje i novac jedne osobe. Vlasnik projekta nije programer: s njim se razgovara na hrvatskom, jednostavnim jezikom, a tehničke odluke donosi Claude i ukratko ih objasni.

- Pojmovi: `GLOSSARY.md` (koristi točno te nazive u kodu, testovima i zadacima).
- Odluke: `docs/adr/`.
- Osobni podaci korisnika žive samo na uređaju; nikad ih ne stavljaj u repozitorij.

## Agent skills

### Issue tracker

Zadaci i specifikacije su GitHub Issues u `gregootiv-cro/planer`, kroz REST API (`gh api`). See `docs/agents/issue-tracker.md`.

### Domain docs

Single-context: `GLOSSARY.md` i `docs/adr/` u korijenu. See `docs/agents/domain.md`.
