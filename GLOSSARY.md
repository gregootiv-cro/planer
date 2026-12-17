# Osobni planer

Osobna aplikacija koja na jednom mjestu drži obaveze, događaje i novac jedne osobe, s ciljem pregleda i kontrole vremena i financija.

## Jezik

**Stavka**:
Svaki pojedinačni zapis u aplikaciji. Svaka stavka je točno jedna od vrsta: **Obaveza**, **Događaj**, **Trošak**, **Prihod** ili **Prijenos**.
_Izbjegavati_: unos, zapis, item

### Ekrani

**Glavni ekran**:
Jedini početni ekran aplikacije Otiv: kartice **Financije** i **Planovi** s glavnim brojkama i traka **Pregled** na dnu. Na njemu se ništa ne uređuje.
_Izbjegavati_: početna, dashboard

**Postavke**:
Prozor koji se otvara gumbom gore lijevo na **Glavnom ekranu**: plaća (iznos i dan u mjesecu; vrijedi od plaće koja se čeka), **Sigurnosna kopija** i „Kreni ispočetka s Financijama“ (briše sve **Troškove**, **Prihode** i **Prijenose**; sadašnja **Stanja** postaju **Početno stanje**, upisani **Računi** su Troškovi pa se i oni brišu, a **Planovi**, **Pretplate** i **Kategorije** ostaju; Pregled kreće od tog dana).
_Izbjegavati_: opcije, settings

**Sigurnosna kopija**:
Svi podaci aplikacije u jednoj datoteci s verzijom formata. **Izvezi podatke** je sprema (npr. u iCloud Drive), **Uvezi podatke** njome, uz potvrdu, zamjenjuje sve sadašnje podatke. Ako je zadnji izvoz (ili, bez njega, prvo pokretanje) stariji od 7 dana, **Glavni ekran** podsjeća na izvoz.
_Izbjegavati_: backup, rezervna kopija

**Financije**:
Dio aplikacije s **Troškovima**, **Prihodima**, **Prijenosima** i **Novčanicima**; otvara se preko cijelog ekrana u zelenoj boji.
_Izbjegavati_: Novac (kao naziv dijela aplikacije)

**Planovi**:
Dio aplikacije s **Obavezama** i **Događajima**; otvara se preko cijelog ekrana u tamnoplavoj boji.
_Izbjegavati_: Plan (kao naziv dijela aplikacije)

**Dio**:
**Financije** ili **Planovi** otvoreni preko cijelog ekrana, u svojoj boji; tek se u otvorenom Dijelu nešto dodaje, uređuje i briše.
_Izbjegavati_: strana, modul, sekcija

**Pregled**:
Sažetak **Financija** i **Planova** za Danas, Tjedan, **Mjesec** ili Godinu; traka na dnu **Glavnog ekrana** koja se povlači prema gore. Tjedan počinje u ponedjeljak, Godina je kalendarska, a za **Financije** je Mjesec **Plaćni mjesec**. U Godini se svaki **Plaćni mjesec** broji u kalendarskom mjesecu u kojem počinje (cijeli, i ako zađe u sljedeću godinu); **Konstantnost** se broji po kalendarskim mjesecima.
_Izbjegavati_: statistika, izvještaj

**Razdoblje**:
Ono što se u **Pregledu** bira: Danas, Tjedan, **Mjesec** ili Godina.
_Izbjegavati_: raspon, period

**Shopping lista**:
Popis stvari za kupiti, podijeljen po **Dućanima**; oblačić u **Planovima** između vremenske crte i Obaveza za napraviti koji se dodirom raširi (i skupi). Kupljeno se označi kvačicom (ide na kraj Dućana), a „Makni kupljeno“ ga briše. Nije **Stavka**.
_Izbjegavati_: popis za kupovinu, košarica

**Dućan**:
Mjesto kupnje na **Shopping listi** (npr. Konzum, IKEA) sa svojim **Artiklima**; naziv je jedinstven.

**Artikl**:
Jedna stvar za kupiti u jednom **Dućanu** (npr. mlijeko); ima kvačicu kupljeno.
_Izbjegavati_: namirnica (nije uvijek hrana), stavka

### Vrijeme

**Obaveza**:
**Stavka** koju treba napraviti do nekog roka i koja se označava kao gotova.
_Izbjegavati_: zadatak, task, to-do

**Račun**:
Plaćeni račun (npr. struja) za jedan mjesec, upisan u prozorčiću Računi u **Financijama**: vrsta (Struja, Plin, Holding i pričuva, A1 ili nova), mjesec na koji se odnosi (nudi se prošli) i iznos. Nema rok. Upisom postaje **Trošak** u **Kategoriji** Računi s Tekućeg. Ispod upisa su svi Računi po mjesecima, sa zbrojem; tu su i **Troškovi** upisani na + u Kategoriju Računi (po mjesecu upisa).
_Izbjegavati_: režija, uplatnica

**Događaj**:
**Stavka** koja se dogodi u određeno vrijeme i nema stanje „gotovo“; **praćeni** Događaj nakon svog vremena dobiva **Ishod**.
_Izbjegavati_: termin, sastanak (kao opći naziv)

**Vremenska crta**:
Današnji **Događaji** u otvorenim **Planovima**, poredani po satu (cijeli dan prvi), s oznakom „sada“ između prošlih i budućih.
_Izbjegavati_: raspored, kalendar

**Kalendar Mjeseca**:
Mreža dana kalendarskog **Mjeseca** (od ponedjeljka) u **Pregledu**, sa svim **Obavezama** i **Događajima**; dodir na dan pokazuje njegove stavke.
_Izbjegavati_: kalendar (za Vremensku crtu)

**Ponavljajući**:
Svojstvo **Obaveze** ili **Događaja** koji se redovito ponavlja (dnevno, tjedno na odabrane dane, mjesečno ili godišnje; npr. teretana pon/sri/pet). Svako pojavljivanje je jedan termin. Ponavljajuća Obaveza dobiva sljedeću kad se označi gotovom. Jedan termin Događaja može se promijeniti ili obrisati bez ostalih.
_Izbjegavati_: navika (kao naziv stavke), rutina

**Praćena**:
Obaveza ili Događaj s uključenim prekidačem „Prati Konstantnost“ (ponavljao se ili ne); ulazi u **Konstantnost**. Pri novom upisu prekidač se postavi kao kod zadnje stavke istog naziva.
_Izbjegavati_: navika, cilj

**Ishod**:
Ono što se dogodilo s jednim terminom **praćenog** Događaja: odrađeno, propušteno ili neoznačeno. Neoznačeno nije propušteno. Praćena Obaveza je odrađena kad je gotova; dok nije, neoznačena je.
_Izbjegavati_: status, rezultat

**Konstantnost**:
Koliko je termina **praćenih** Obaveza i Događaja istog naziva odrađeno od planiranih u kalendarskom mjesecu (npr. Teretana 9/12, bez obzira na dane i sate), uz niz uzastopno odrađenih. Bitan je dan: više praćenih stavki istog naziva u jednom danu je jedan termin, a gotova Obaveza broji se na dan kad je napravljena. Označen dan se uvijek broji, i kad se poslije promijene sat, dani ili raspored; promjena svih termina vrijedi od tog termina nadalje.
_Izbjegavati_: uspješnost, score, streak (kao glavni naziv)

**Mjesec**:
Kalendarski mjesec; jedinica pregleda za plan i **Konstantnost**. Za novac se koristi **Plaćni mjesec**.
_Izbjegavati_: razdoblje (kao naziv za Mjesec; **Razdoblje** je izbor u **Pregledu**)

### Novac

**Trošak**:
**Stavka** koja bilježi novac koji je izašao.
_Izbjegavati_: izdatak, rashod, transakcija

**Pretplata**:
Redoviti **Trošak** koji se plaća sam, bez **Obaveze**; bilježi se automatski kad se potvrdi plaća, u **Kategoriji** Pretplate.
_Izbjegavati_: članarina, subscription

**Plaćni mjesec**:
Razdoblje od potvrđene plaće do sljedeće; osnovna jedinica svih financijskih pregleda, nazvana po mjesecu u kojem počinje.
_Izbjegavati_: mjesec (kad se misli na kalendarski), ciklus, period

**Prihod**:
**Stavka** koja bilježi novac koji je ušao. Redoviti prihod (npr. plaća) je prvo **Očekivan**, a u **Stanje** ulazi tek kad je potvrđen.
_Izbjegavati_: primitak, uplata

**Očekivan**:
Stanje **Prihoda** koji bi trebao stići na određeni datum, ali još nije potvrđen. Očekivana plaća pojavi se u **Financijama** na svoj dan; nakon datuma je „kasni“ i ništa se ne upisuje samo. Potvrda je upisuje kao **Prihod** na Tekući, započinje novi **Plaćni mjesec**, upisuje **Pretplate** i nudi **Štednju**.
_Izbjegavati_: planiran, najavljen

**Slobodno**:
Iznos koji se može potrošiti do sljedeće plaće: **Stanje** Tekućeg i Gotovine. Informacija, ne ograničenje.
_Izbjegavati_: budžet, limit, raspoloživo

**Novčanik**:
Mjesto gdje novac stoji i ima svoje **Stanje**: Tekući, Gotovina, Štedni.
_Izbjegavati_: račun (to je plaćeni **Račun**), konto, wallet

**Prijenos**:
**Stavka** koja premješta novac iz jednog **Novčanika** u drugi; nije ni **Trošak** ni **Prihod**.
_Izbjegavati_: transfer, prebacivanje

**Štednja**:
**Prijenos** u Štedni **Novčanik**, posebno označen kako bi se zbrajao kao ušteđeno.
_Izbjegavati_: ostatak, višak (to je razlika prihoda i troškova, ne štednja)

**Stanje**:
Koliko novca trenutno ima u jednom **Novčaniku**, prema aplikaciji. Počinje od **Početnog stanja**.
_Izbjegavati_: saldo

**Početno stanje**:
Iznos upisan pri stvaranju **Novčanika**; nije **Prihod** i ne ulazi u statistiku.
_Izbjegavati_: polog

**Dugovanje**:
Novac koji ja dugujem nekome (Moja dugovanja) ili netko meni (Dugovanja meni), s osobom, iznosom i **Opisom**. Prozorčić u **Financijama** između **Stanja** i **Računa**/**Pretplata**. Samo po sebi ne mijenja **Stanja**. Kad se označi „Vraćeno“ (uz izbor Tekući ili Gotovina), miče se s popisa i upisuje se novac u **Kategoriji** Dugovanja: moje vraćeno kao **Trošak**, vraćeno meni kao **Prihod** (Poništi vraća oboje). Pogrešno upisano Dugovanje briše se bez upisa novca.
_Izbjegavati_: dug, posudba

**Usklađivanje**:
Ispravak **Stanja** na stvarni iznos; razlika se bilježi kao **Trošak** (manjak) ili **Prihod** (višak) u **Kategoriji** Razno, označen kao usklađivanje. Pokreće se dodirom na Novčanik u otvorenim Financijama.
_Izbjegavati_: korekcija

**Kategorija**:
Skupina kojoj pripada **Trošak** ili **Prihod** (npr. Hrana, Auto, Pretplate, Razno). Razno je jedina kategorija za sve što ne pripada drugdje; postoji jedna za Troškove i jedna za Prihode. Kategoriju bira korisnik samo za **Trošak**; **Prihod** koji sam upiše ide u Razno (opisuje ga **Opisom**), a Plaću upisuje potvrda plaće; Kategorija Dugovanja postoji i za Troškove i za Prihode (puni je „Vraćeno“ kod **Dugovanja**). Kategorije **Troškova** korisnik može dodavati, preimenovati i bojati (Razno, Računi, Pretplate i Dugovanja pune se same, pa ih se samo boja); **Stavke** ostaju u svojoj Kategoriji.
_Izbjegavati_: tag, oznaka, Ostalo

**Opis**:
Neobavezan kratki tekst uz **Trošak**, **Prihod** ili **Prijenos** koji pobliže kaže o kojem je novcu riječ (npr. **Kategorija** Hrana, Opis „Ručak s kolegama“). Ne zamjenjuje **Kategoriju**.
_Izbjegavati_: bilješka, napomena, komentar
