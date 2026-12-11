# Gitaarlingo

Een spelletjes-app waarin een ouder (volwassene, grote gitaar) en een dochter
van 6 jaar (kleine gitaar) samen gitaar leren op hun ÉCHTE gitaren.
De app is de gitaarleraar: hij legt uit (met stem), luistert via de microfoon
en geeft feedback. Claude helpt daarnaast in het gesprek als leraar en bouwt
nieuwe lessen. Eerst op de laptop (Edge, Windows), later op een tablet.
Geen AI/externe dienst in de app zelf.

## Over de gebruiker
- De ontwikkelaar is een beginner zonder programmeerervaring en wil leren.
- Leg elke stap kort en eenvoudig uit, in het Nederlands.
- Teksten in de app zijn Nederlands.

## Techniek
- Alleen gewone HTML, CSS en JavaScript. Geen frameworks, geen build-stap.
- Bestanden: `index.html` (structuur), `style.css` (uiterlijk), `script.js` (gedrag),
  `microfoon.js` (luisteren + toonherkenning met het YIN-recept).
- `microfoon.js` heeft drie "oren": `zoekToon` (één toon, YIN), `toonKleuren`
  (welke 12 toonnamen klinken samen → akkoorden) en `nieuweSnaren` (welke snaar
  kwam er NIEUW bij bij de laatste aanslag, ook als een andere nog naklinkt).
  `vergeetAanslag()` wist een aanslag die "gemist" werd terwijl de app zelf geluid maakte.
- Microfoon via getUserMedia, alles lokaal. Terwijl de app zelf geluid maakt of
  praat luistert hij niet (`stilVoor`), anders hoort hij zichzelf.
- Stem: `zeg(tekst, daarna)` met de ingebouwde voorleesstem (liefst een lokale nl-stem).
  `daarna` gebeurt als de zin klaar is (niet als je intussen terug ging: `stopPraten`).
- Geluid via de Web Audio API van de browser (geen geluidsbestanden nodig).
- Plaatjes zijn emoji's of eigen SVG; niets van externe servers laden.
- Voortgang wordt alleen lokaal bewaard (localStorage op het apparaat zelf):
  `gitaarlingo-v2` (eilanden, sterren, huisdier-groei, dagen op rij) en
  `gitaarlingo-spelers` (namen, plaatjes, doet de jongste mee).
- Code met duidelijke Nederlandse uitleg-commentaar, zodat de beginner het kan volgen.

- Lettertype Fredoka staat lokaal in `lettertype/` (Open Font License).
- Kleuren staan als variabelen bovenaan `style.css` (`:root`).

## Laptop en toetsenbord
- Eerst testen op de laptop; de tablet blijft ook werken.
- Toetsen: Enter = spelen/luisteren/verder, Esc = terug,
  1–6 = snaren (testen zonder gitaar, Regenboogsnaren en Liedjesstrand),
  spatie = tokkelen (Palmritme), ← → = blij/sip,
  m / e / l = doen alsof je Em / E / een losse snaar speelt (Akkoordkasteel).
- Toetsplaatjes (`<kbd class="toets">`) zijn alleen zichtbaar als er een muis is.

## Ontwerpregels
- Kindvriendelijk: grote knoppen, felle vrolijke kleuren, weinig tekst.
- Werkt met aanraken (tablet) en ook met muis.
- Geen reclame, geen tracking, geen externe diensten, geen accounts.

## Spelopzet
- Kronkelpad met 5 eilanden. Alleen het eerste is open. Ster = volgende eiland open.
- Spelers (`SPELERS`, aan te passen met de 👥-knop op de kaart: naam en plaatje):
  0 = Fedde (grote gitaar), 1 = Fika (kleine gitaar) (doen altijd mee),
  2 = Cis, de jongste (3,5 jaar; doet mee als je dat aanzet). Om de beurt via `volgendeSpeler`.
  Gitaren: standaardstemming E A D G B E (ook de kleine gitaar).
- De jongste: klapt mee bij Palmritme en Liedjesstrand, krijgt bij Regenboogsnaren
  alleen rood/geel/blauw, en doet mee met luisteren in het Akkoordkasteel. Niet bij stemmen.
- Eiland 0 "Stemhut" 🔧 (echte gitaar): eerst grote, dan kleine gitaar stemmen,
  snaar voor snaar, met een meter (te laag / goed / te hoog). Beide klaar = ster.
  Een getekende gitaar (SVG, `tekenStemGitaar` + `STEM_TEKENING`) laat zien welke
  snaar en welk stemknopje aan de beurt zijn (3 knopjes boven, 3 onder);
  gestemde snaren krijgen ✅ in hun knopje. Tik op snaar/knopje = die snaar kiezen.
- Eiland 1 "Regenboogsnaren" 🌈 (echte gitaar): de leraar noemt een kleur,
  je speelt die losse snaar; 4 goed (om de beurt) = ster.
- Eiland 2 "Palmritme" 🌴 (echte gitaar): de app tokkelt een ritme (2–4 keer),
  jij tokkelt het na; de microfoon telt de aanslagen. Tik/spatie kan ook. 3 goed = ster.
- Eiland 3 "Akkoordkasteel" 🏰: 2× luisteren (blij E of sip Em?), daarna zelf
  spelen op de echte gitaar: 2× Em, 2× E (`kasteelPlan`). De greep wordt getekend
  (`GREPEN`), de app herkent het akkoord met `welkAkkoord` en geeft tips
  (losse snaar / vinger op groen erbij of eraf). ⏭ = overslaan.
- Eiland 4 "Liedjesstrand" 🎵: liedjes staan in `LIEDJES` (regels → blokjes:
  tekst, bas-snaar, melodie). Blokje licht op → speel die snaar → de app speelt
  dat stukje melodie. Om de beurt een regel; 6 regels = ster.
  Eerste liedje: "Altijd is Kortjakje ziek" (in E: bas op rood, oranje, blauw).
- Huisdiertje 🥚→🐣→🐥→🐦→🦜→🦚 rechtsboven op de kaart (`HUISDIER`):
  groeit +1 per goed opdrachtje, +5 per ster. Slaapt 💤 als er vandaag nog niet
  geoefend is. 🔥 = aantal dagen op rij geoefend.
- ↺ Opnieuw beginnen (met eigen ✅/❌-vraag) zet alleen de eilanden terug;
  huisdier en dagen blijven.
- Alle eilanden staan in de lijst `EILANDEN` bovenin script.js (scherm, start,
  luister, opdrachten). Gedeelde regels: `startEiland`, `opdrachtGoed`, `opdrachtFout`.

## Ideeën voor later
- Liedjes-editor (ouder voert zelf blokjes en tekst in → `LIEDJES`).
- Meer akkoorden (Am, A, D, G) en wisselen tussen twee akkoorden op de maat.
- Op de tablet als app (PWA via GitHub Pages), later de app stores.

## Testen
- Zonder gitaar: op Regenboogsnaren doen toetsen 1–6 alsof je die snaar speelt.
- Automatisch testen kan met een nep-microfoon in Playwright (getUserMedia
  vervangen door een MediaStreamDestination met nep-getokkelde snaren via
  Karplus-Strong; let op: bij akkoordwissels de oude snaren stoppen, zoals een
  echte hand dempt). Zo zijn Palmritme, Akkoordkasteel en Liedjesstrand getest.
- Herkenning nog afstellen op de echte gitaren? Drempels staan in `welkAkkoord`
  (script.js) en `NIEUWE_SNAAR_DREMPEL` (microfoon.js).
- Open `index.html` in een browser, of start een simpele server:
  `python3 -m http.server 8000` en ga naar http://localhost:8000
