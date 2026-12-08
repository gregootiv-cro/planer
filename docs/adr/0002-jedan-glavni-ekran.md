# Jedan Glavni ekran umjesto ekrana po vremenu

Aplikacija se zove **Otiv**. Umjesto četiri ekrana (Danas, Tjedan, Mjesec, Godina) s prekidačem Plan | Novac, postoji jedan **Glavni ekran** s dvije kartice, **Financije** i **Planovi**, i trakom **Pregled** na dnu. Kartice na Glavnom ekranu samo pokazuju glavne brojke; dodir otvara karticu preko cijelog ekrana u njenoj boji i tek se tamo nešto dodaje, uređuje i briše. Pregled se povlači prema gore i daje sažetak za Danas, Tjedan, Mjesec ili Godinu. Vlasnik je izgled odabrao nakon tri kruga prototipa (grana `prototip/otiv-glavni-ekran`): jedan pogled na ono bitno, a uređivanje odvojeno da se ništa ne promijeni slučajnim dodirom.

## Posljedice

- Ekrani Tjedan, Mjesec i Godina (#12–#14) postaju sažetak u Pregledu i detaljniji pregledi, a ne zasebni ekrani.
- Boje su vlasnikove: pozadina `#F5F1ED` (vlasnik ju je odabrao kao HEX), tekst na bojama P 1-1 C (`#FFFEF9`), Financije P 138-7 C (`#006B51`), Planovi tamnoplava `#052F5F` (vlasnik ju je odabrao kao HEX), Pregled i tamni tekst P 179-16 C (`#231F20`). HEX vrijednosti su približne (Pantone ih ne objavljuje javno).
- Izgled je samo svijetli (nema tamnog načina): tako ga je vlasnik zamislio.
- Iznimka od „samo boje vlasnika“ su boje Kategorija: one su podaci koje korisnik bira i ostaju šarene, da se Kategorije razlikuju na vremenskoj crti.
- Ime „otiv“ i velike brojke pisane su fontom Outfit, koji je u paketu aplikacije (radi bez interneta).
- Kod i testovi još govore Plan, Novac i Danas/Tjedan/Mjesec/Godina; usklađuju se s rječnikom u #23 i #24.
- Adresa aplikacije ostaje `/planer/`, da ikona na početnom zaslonu i podaci na uređaju rade dalje.
