# Jedan Glavni ekran umjesto ekrana po vremenu

Aplikacija se zove **Otiv**. Umjesto četiri ekrana (Danas, Tjedan, Mjesec, Godina) s prekidačem Plan | Novac, postoji jedan **Glavni ekran** s dvije kartice, **Financije** i **Planovi**, i trakom **Pregled** na dnu. Kartice na Glavnom ekranu samo pokazuju glavne brojke; dodir otvara karticu preko cijelog ekrana u njenoj boji i tek se tamo nešto dodaje, uređuje i briše. Pregled se povlači prema gore i daje sažetak za Danas, Tjedan, Mjesec ili Godinu. Vlasnik je izgled odabrao nakon tri kruga prototipa (grana `prototip/otiv-glavni-ekran`): jedan pogled na ono bitno, a uređivanje odvojeno da se ništa ne promijeni slučajnim dodirom.

## Posljedice

- Ekrani Tjedan, Mjesec i Godina (#12–#14) postaju sažetak u Pregledu i detaljniji pregledi, a ne zasebni ekrani.
- Boje su vlasnikove: pozadina P 1-1 C (`#FFFEF9`), Financije P 138-7 C (`#006B51`), Planovi P 59-5 C (`#F27178`), Pregled i tamni tekst P 179-16 C (`#231F20`). HEX vrijednosti su približne (Pantone ih ne objavljuje javno).
- Adresa aplikacije ostaje `/planer/`, da ikona na početnom zaslonu i podaci na uređaju rade dalje.
