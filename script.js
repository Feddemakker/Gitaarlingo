// =====================================================================
//  Gitaarlingo – het "brein" van de app
//  Regels die beginnen met // zijn uitleg; de computer slaat ze over.
// =====================================================================


// ---------- 1. De zes snaren ----------
// Van dik (laag) naar dun (hoog), zoals in standaardstemming.
// freq = hoe snel de snaar trilt (Hertz). Hoger getal = hogere toon.
// kleurnaam en plek gebruikt de "leraar-stem" om de snaar aan te wijzen.
// Houd je de gitaar gewoon vast, dan zit de dikste snaar het dichtst bij je gezicht.
const SNAREN = [
  { naam: "E", freq: 82.41,  kleur: "#ff1f4b", dikte: 34, kleurnaam: "rode",   plek: "de dikste" },
  { naam: "A", freq: 110.00, kleur: "#ff8a00", dikte: 29, kleurnaam: "oranje", plek: "de tweede" },
  { naam: "D", freq: 146.83, kleur: "#ffd000", dikte: 25, kleurnaam: "gele",   plek: "de derde" },
  { naam: "G", freq: 196.00, kleur: "#00c853", dikte: 21, kleurnaam: "groene", plek: "de vierde" },
  { naam: "B", freq: 246.94, kleur: "#2979ff", dikte: 17, kleurnaam: "blauwe", plek: "de vijfde" },
  { naam: "e", freq: 329.63, kleur: "#b620e0", dikte: 14, kleurnaam: "paarse", plek: "de dunste" },
];

// Alle snaren los (zonder vingers) samen = een vrolijke strum
const LOSSE_SNAREN = SNAREN.map(s => s.freq);

// Twee akkoorden die maar één toon verschillen (de G-snaar):
//  E  = blij   (G-snaar op de 1e fret: G#)
//  Em = sip    (G-snaar los: G)
const AKKOORDEN = {
  blij: [82.41, 123.47, 164.81, 207.65, 246.94, 329.63], // E
  sip:  [82.41, 123.47, 164.81, 196.00, 246.94, 329.63], // Em
};

// Waar zet je je vingers? snaar = 0 (dikste) t/m 5, vakje = 1, 2 of 3, vinger = welke vinger
const GREPEN = {
  Em: [ { snaar: 1, vakje: 2, vinger: 2 }, { snaar: 2, vakje: 2, vinger: 3 } ],
  E:  [ { snaar: 3, vakje: 1, vinger: 1 }, { snaar: 1, vakje: 2, vinger: 2 },
        { snaar: 2, vakje: 2, vinger: 3 } ],
};

// Alle eilanden op een rij. Per eiland:
//  scherm     = de id van het scherm in index.html
//  start      = wat er gebeurt als je het eiland opent
//  luister    = wat de 🔊- of 👂-knop laat horen
//  opdrachten = hoeveel opdrachtjes goed voor een ster
const EILANDEN = [
  { scherm: "stemhut",   start: () => startStemhut(),
    luister: () => speelToon(SNAREN[stemSnaar].freq) },
  { scherm: "regenboog", start: () => startRegenboog(), opdrachten: 4,
    luister: () => speelToon(SNAREN[doelSnaar].freq) },
  { scherm: "palm",      start: () => startPalm(), opdrachten: 3,
    luister: () => { if (!wachten) speelPalmVoorbeeld(); } },
  { scherm: "kasteel",   start: () => startKasteel(), opdrachten: 6,
    luister: () => luisterKasteel() },
  { scherm: "strand",    start: () => startStrand(), opdrachten: 6,
    luister: () => { if (!wachten) speelRegel(); } },
];


// ---------- 2. De spelers ----------
// Speler 0 en 1 hebben elk een gitaar en doen altijd mee.
// Speler 2 is de jongste: die doet mee als je dat aanzet (klappen, één snaar).
// Namen en plaatjes kun je veranderen met de 👥-knop op de kaart.
const STANDAARD_SPELERS = [
  { emoji: "👨", naam: "Fedde", mee: true },  // grote gitaar
  { emoji: "👧", naam: "Fika",  mee: true },  // kleine gitaar
  { emoji: "🧒", naam: "Cis",   mee: false, klein: true },  // de jongste
];

// Plaatjes waaruit je kunt kiezen (tik op het plaatje om te wisselen)
const PLAATJES = ["🧑", "👨", "👩", "👧", "🧒", "👦", "🦄", "🐯", "🐸", "🦊", "🐼", "🦁"];

function laadSpelers() {
  try {
    const opgeslagen = JSON.parse(localStorage.getItem("gitaarlingo-spelers"));
    if (opgeslagen) {
      // Combineer: wat er bewaard is wint, de rest komt van de standaard
      return STANDAARD_SPELERS.map((s, i) => ({ ...s, ...opgeslagen[i], klein: s.klein }));
    }
  } catch (e) { /* lukt het niet, dan gewoon de standaard */ }
  return STANDAARD_SPELERS.map(s => ({ ...s }));
}

function bewaarSpelers() {
  try {
    localStorage.setItem("gitaarlingo-spelers", JSON.stringify(SPELERS));
  } catch (e) { /* geen ramp */ }
}

let SPELERS = laadSpelers();

// Wie doen er nu mee? Geeft een rijtje nummers, bv. [0, 1] of [0, 1, 2]
function actieveSpelers() {
  return SPELERS.map((s, nr) => nr).filter(nr => nr < 2 || SPELERS[nr].mee);
}

// Wie is er na speler "nu" aan de beurt?
function volgendeSpeler(nu) {
  const rij = actieveSpelers();
  return rij[(rij.indexOf(nu) + 1) % rij.length];
}


// ---------- 3. Voortgang onthouden ----------
// We bewaren alleen op dit apparaat (localStorage). Niets gaat naar internet.
//  open   = hoeveel eilanden open zijn       klaar = welke eilanden een ster hebben
//  groei  = groeipunten van het huisdiertje  reeks = hoeveel dagen op rij geoefend
function laadVoortgang() {
  const leeg = { open: 1, klaar: [], groei: 0, reeks: 0, laatsteDag: null, huisdierGezien: 0 };
  try {
    // "-v2": het pad met 5 eilanden
    const opgeslagen = JSON.parse(localStorage.getItem("gitaarlingo-v2"));
    if (opgeslagen) return { ...leeg, ...opgeslagen }; // oude voortgang blijft bewaard
  } catch (e) { /* lukt het niet, dan beginnen we gewoon opnieuw */ }
  return leeg;
}

function bewaarVoortgang() {
  try {
    localStorage.setItem("gitaarlingo-v2", JSON.stringify(voortgang));
  } catch (e) { /* geen ramp: dan onthouden we het alleen nu even */ }
}

let voortgang = laadVoortgang();


// ---------- 4. Geluid maken ----------
// De browser heeft een ingebouwde "geluidsmachine" (Web Audio).
// Die mag pas starten nadat iemand ergens op tikt.
let geluid = null;

function geluidsmachine() {
  if (!geluid) geluid = new (window.AudioContext || window.webkitAudioContext)();
  if (geluid.state === "suspended") geluid.resume();
  return geluid;
}

// Speel één getokkelde snaar: hard begin, daarna langzaam zachter.
// sterkte = hoe hard (0 tot 1)
function speelToon(freq, duur = 2.0, sterkte = 0.5) {
  const ctx = geluidsmachine();
  const nu = ctx.currentTime;
  stilVoor(duur * 1000); // de microfoon mag de app zelf niet horen

  // Volumeknop die we laten wegsterven
  const volume = ctx.createGain();
  volume.gain.setValueAtTime(0.0001, nu);
  volume.gain.exponentialRampToValueAtTime(sterkte, nu + 0.01); // tok!
  volume.gain.exponentialRampToValueAtTime(0.0001, nu + duur);  // uitsterven

  // Filter maakt de klank zachter en warmer, net als een echte snaar
  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.frequency.setValueAtTime(freq * 8, nu);
  filter.frequency.exponentialRampToValueAtTime(freq * 2, nu + 0.5);

  // Een paar trillingen samen: de grondtoon en zachtere boventonen
  [[1, "triangle", 1], [2, "sine", 0.4], [3, "sine", 0.15]].forEach(([keer, vorm, kracht]) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = vorm;
    osc.frequency.value = freq * keer;
    g.gain.value = kracht;
    osc.connect(g).connect(filter);
    osc.start(nu);
    osc.stop(nu + duur);
  });

  filter.connect(volume).connect(ctx.destination);
}

// Speel een akkoord: alle tonen vlak na elkaar, zoals een strum met je duim.
// duur = hoe lang het nagalmt (korter = de microfoon mag eerder weer luisteren)
function speelAkkoord(tonen, duur = 2.5) {
  tonen.forEach((freq, i) => setTimeout(() => speelToon(freq, duur, 0.18), i * 30));
}

// Vrolijk deuntje bij een goed antwoord
function speelJippie() {
  [523, 659, 784].forEach((f, i) => setTimeout(() => speelToon(f, 0.5), i * 110));
}

// Zacht "boing" bij een fout (niet eng, gewoon "probeer nog eens")
function speelBoing() {
  const ctx = geluidsmachine();
  const nu = ctx.currentTime;
  stilVoor(500);
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "sine";
  osc.frequency.setValueAtTime(300, nu);
  osc.frequency.exponentialRampToValueAtTime(150, nu + 0.3);
  g.gain.setValueAtTime(0.25, nu);
  g.gain.exponentialRampToValueAtTime(0.0001, nu + 0.35);
  osc.connect(g).connect(ctx.destination);
  osc.start(nu);
  osc.stop(nu + 0.4);
}

// Een muzieknoot als naam ("E4", "C#5") omrekenen naar Hertz.
// A4 = 440 Hz; elke halve toon hoger = keer 1,0595 (twaalf stapjes = twee keer zo hoog).
function noot(naam) {
  const delen = naam.match(/^([A-G]#?)(\d)$/);
  const stap = TOONNAMEN.indexOf(delen[1]);     // TOONNAMEN staat in microfoon.js
  const octaaf = Number(delen[2]);
  const halveTonenVanA4 = stap - 9 + (octaaf - 4) * 12;
  return 440 * Math.pow(2, halveTonenVanA4 / 12);
}


// ---------- 4b. De leraar praat ----------
// De browser heeft een ingebouwde voorleesstem. We kiezen een Nederlandse.
// daarna = (mag weg) wat er moet gebeuren als de zin is uitgesproken.
let zegNummer = 0; // elke zin krijgt een nummer; zo weten we welke zin de laatste is

function zeg(tekst, daarna) {
  const mijnNummer = ++zegNummer;
  // "klaar" mag maar één keer iets doen, en alleen als er intussen niets nieuws gezegd is
  const klaar = () => {
    if (mijnNummer !== zegNummer || !daarna) return;
    const doe = daarna;
    daarna = null;
    doe();
  };

  if (!window.speechSynthesis) { // deze browser kan niet praten
    setTimeout(klaar, 300);
    return;
  }
  speechSynthesis.cancel();            // stop wat er nog gezegd werd
  const zin = new SpeechSynthesisUtterance(tekst);
  zin.lang = "nl-NL";
  // Liefst een Nederlandse stem die óp de computer zelf werkt (localService),
  // zodat er geen tekst naar internet gaat.
  const stemmen = speechSynthesis.getVoices().filter(s => s.lang.toLowerCase().startsWith("nl"));
  const stem = stemmen.find(s => s.localService) || stemmen[0];
  if (stem) zin.voice = stem;
  zin.rate = 0.95;  // iets rustiger praten
  zin.pitch = 1.1;  // iets vrolijker
  zin.onend = klaar;
  zin.onerror = klaar;
  // Voor de zekerheid: sommige browsers vergeten te melden dat ze klaar zijn
  setTimeout(klaar, 1500 + tekst.length * 90);
  speechSynthesis.speak(zin);
}

function stopPraten() {
  zegNummer++; // een "daarna" van een oude zin gebeurt dan niet meer
  if (window.speechSynthesis) speechSynthesis.cancel();
}


// ---------- 5. Schermen wisselen en kleine hulpjes ----------
function toonScherm(id) {
  document.querySelectorAll(".scherm").forEach(s => s.classList.remove("actief"));
  document.getElementById(id).classList.add("actief");
}

// Start een animatie (opnieuw), ook als hij net al liep
function animeer(element, naam) {
  element.classList.remove(naam);
  void element.offsetWidth; // trucje: de browser "vergeet" de oude animatie
  element.classList.add(naam);
}

// Korte melding in beeld
function toonMelding(tekst) {
  const m = document.createElement("div");
  m.textContent = tekst;
  m.className = "melding";
  document.body.appendChild(m);
  setTimeout(() => m.remove(), 1500);
}

// Een willekeurig ding uit een lijstje
function kies(lijst) {
  return lijst[Math.floor(Math.random() * lijst.length)];
}


// ---------- 6. Het huisdiertje en de reeks dagen ----------
// Elke keer dat jullie iets goed doen, groeit het huisdiertje een beetje.
// vanaf = zoveel groeipunten nodig voor dit plaatje
const HUISDIER = [
  { vanaf: 0,   emoji: "🥚" },
  { vanaf: 5,   emoji: "🐣" },
  { vanaf: 20,  emoji: "🐥" },
  { vanaf: 45,  emoji: "🐦" },
  { vanaf: 80,  emoji: "🦜" },
  { vanaf: 130, emoji: "🦚" },
];

const HUISDIER_ZINNETJES = [
  "Ik heb zin om te spelen!",
  "Pak je gitaar, dan groei ik!",
  "Tokkel tokkel, ik word groot!",
  "Wat klinken jullie mooi!",
];

// De datum van vandaag als tekst, bv. "2026-12-10"
function datumTekst(datum) {
  const d = datum || new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

function gisteren() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return datumTekst(d);
}

// Hoeveel dagen op rij? Was de laatste keer eergisteren of eerder, dan is de reeks voorbij.
function huidigeReeks() {
  const laatst = voortgang.laatsteDag;
  return (laatst === datumTekst() || laatst === gisteren()) ? voortgang.reeks : 0;
}

// Er is geoefend! Geef groeipunten en houd de reeks dagen bij.
function groei(punten) {
  const vandaag = datumTekst();
  if (voortgang.laatsteDag !== vandaag) {
    voortgang.reeks = voortgang.laatsteDag === gisteren() ? voortgang.reeks + 1 : 1;
    voortgang.laatsteDag = vandaag;
  }
  voortgang.groei += punten;
  bewaarVoortgang();
}

// Welk plaatje hoort bij de groeipunten? (nummer in de lijst HUISDIER)
function huisdierStap() {
  let stap = 0;
  HUISDIER.forEach((h, nr) => { if (voortgang.groei >= h.vanaf) stap = nr; });
  return stap;
}

const huisdierKnop = document.getElementById("huisdier");

function tekenHuisdier() {
  const stap = huisdierStap();
  document.getElementById("huisdier-plaatje").textContent = HUISDIER[stap].emoji;

  // Het balkje: hoe ver ben je naar het volgende plaatje?
  const volgende = HUISDIER[stap + 1];
  const procent = volgende
    ? (voortgang.groei - HUISDIER[stap].vanaf) / (volgende.vanaf - HUISDIER[stap].vanaf) * 100
    : 100;
  document.getElementById("huisdier-vulling").style.width = procent + "%";

  // Vandaag nog niet geoefend? Dan slaapt het huisdiertje 💤
  huisdierKnop.classList.toggle("slaapt", voortgang.laatsteDag !== datumTekst());

  // Is het gegroeid sinds de vorige keer? Feestje!
  if (stap > voortgang.huisdierGezien) {
    voortgang.huisdierGezien = stap;
    bewaarVoortgang();
    animeer(huisdierKnop, "groeit");
    setTimeout(() => zeg("Kijk! Jullie huisdiertje is gegroeid!"), 1600);
  }
}

huisdierKnop.addEventListener("click", () => {
  geluidsmachine();
  animeer(huisdierKnop, "hupje");
  speelJippie();
  zeg(voortgang.laatsteDag === datumTekst() ? kies(HUISDIER_ZINNETJES) : "Ik ben nog moe. Maak me wakker met je gitaar!");
});


// ---------- 7. De kaart ----------
const eilandKnoppen = document.querySelectorAll(".eiland");
const poppetje = document.getElementById("poppetje");

// Zet de eilanden op open/dicht/klaar en het poppetje op de goede plek
function tekenKaart() {
  eilandKnoppen.forEach((knop, nr) => {
    knop.classList.toggle("open", nr < voortgang.open);
    knop.classList.toggle("dicht", nr >= voortgang.open);
    knop.classList.toggle("klaar", voortgang.klaar.includes(nr));
  });
  document.getElementById("aantal-sterren").textContent = voortgang.klaar.length;
  document.getElementById("aantal-dagen").textContent = huidigeReeks();
  zetPoppetje(voortgang.open - 1);
  tekenHuisdier();
}

// Poppetje staat bij het eiland met nummer nr
function zetPoppetje(nr) {
  const eiland = eilandKnoppen[nr];
  poppetje.style.left = eiland.style.left;
  poppetje.style.top = eiland.style.top;
}

// Poppetje huppelt naar een nieuw eiland
function loopNaar(nr) {
  poppetje.classList.add("loopt");
  zetPoppetje(nr);
  setTimeout(() => {
    poppetje.classList.remove("loopt");
    tekenKaart(); // nu pas gaat het nieuwe eiland zichtbaar open
    speelJippie();
  }, 1500);
}

// Wat gebeurt er als je op een eiland tikt?
eilandKnoppen.forEach((knop, nr) => {
  knop.addEventListener("click", () => {
    geluidsmachine(); // geluid "wakker maken" bij de eerste tik
    if (nr >= voortgang.open) {
      speelBoing(); // dit eiland is nog dicht
      return;
    }
    startEiland(nr);
  });
});

// Opnieuw beginnen: eerst een eigen vraag-venster (met grote ✅ en ❌)
const opnieuwVraag = document.getElementById("opnieuw-vraag");

document.getElementById("opnieuw").addEventListener("click", () => {
  opnieuwVraag.classList.remove("verborgen");
});

function opnieuwBeginnen(ja) {
  opnieuwVraag.classList.add("verborgen");
  if (!ja) return;
  // Alleen de eilanden gaan weer dicht. Het huisdiertje en de reeks blijven.
  voortgang.open = 1;
  voortgang.klaar = [];
  bewaarVoortgang();
  tekenKaart();
}

document.getElementById("opnieuw-ja").addEventListener("click", () => opnieuwBeginnen(true));
document.getElementById("opnieuw-nee").addEventListener("click", () => opnieuwBeginnen(false));


// ---------- 8. Wie doen er mee? (spelers-scherm) ----------
const spelersLijst = document.getElementById("spelers-lijst");

function tekenSpelers() {
  spelersLijst.innerHTML = "";
  SPELERS.forEach((speler, nr) => {
    const kaart = document.createElement("div");
    kaart.className = "speler-kaart" + (speler.mee || nr < 2 ? "" : " doet-niet-mee");

    // Plaatje: tik erop om een ander plaatje te kiezen
    const plaatje = document.createElement("button");
    plaatje.className = "speler-plaatje";
    plaatje.textContent = speler.emoji;
    plaatje.title = "Ander plaatje";
    plaatje.addEventListener("click", () => {
      speler.emoji = PLAATJES[(PLAATJES.indexOf(speler.emoji) + 1) % PLAATJES.length];
      bewaarSpelers();
      tekenSpelers();
    });

    // Naam: een tekstvakje
    const naam = document.createElement("input");
    naam.className = "speler-naam";
    naam.value = speler.naam;
    naam.maxLength = 14;
    naam.addEventListener("input", () => {
      speler.naam = naam.value.trim() || STANDAARD_SPELERS[nr].naam;
      bewaarSpelers();
    });

    // Wat doet deze speler? (een klein uitleg-plaatje)
    const rol = document.createElement("span");
    rol.className = "speler-rol";
    rol.textContent = nr === 0 ? "🎸 groot" : nr === 1 ? "🎸 klein" : "👏 klappen";

    kaart.append(plaatje, naam, rol);

    // De jongste: aan- en uitzetten
    if (speler.klein) {
      const schakelaar = document.createElement("button");
      schakelaar.className = "speler-mee";
      schakelaar.textContent = speler.mee ? "✅" : "➕";
      schakelaar.title = speler.mee ? "Doet mee" : "Laat meedoen";
      schakelaar.addEventListener("click", () => {
        speler.mee = !speler.mee;
        bewaarSpelers();
        tekenSpelers();
        if (speler.mee) zeg(`Hoera, ${speler.naam} doet mee!`);
      });
      kaart.append(schakelaar);
    }
    spelersLijst.appendChild(kaart);
  });
}

document.getElementById("spelers-knop").addEventListener("click", () => {
  geluidsmachine();
  tekenSpelers();
  toonScherm("spelers");
});


// ---------- 9. Regels die voor ALLE eilanden gelden ----------
let huidigEiland = null; // op welk eiland ben je nu (0 t/m 4)
let goed = 0;            // hoeveel opdrachtjes al goed
let wachten = false;     // even niet tikken tijdens het "goed!"-moment

function startEiland(nr) {
  const eiland = EILANDEN[nr];
  huidigEiland = nr;
  goed = 0;
  wachten = false;
  toonScherm(eiland.scherm);
  tekenBollen();
  eiland.start();
}

// De bolletjes bovenin het scherm van het huidige eiland bijwerken
function tekenBollen() {
  const eiland = EILANDEN[huidigEiland];
  const vak = document.querySelector(`#${eiland.scherm} .voortgang`);
  if (!vak) return; // dit eiland heeft geen bolletjes

  // Nog niet genoeg bolletjes? Maak ze aan.
  if (vak.children.length !== eiland.opdrachten) {
    vak.innerHTML = "";
    for (let i = 0; i < eiland.opdrachten; i++) {
      const bol = document.createElement("span");
      bol.className = "bol";
      vak.appendChild(bol);
    }
  }
  [...vak.children].forEach((bol, i) => bol.classList.toggle("vol", i < goed));
}

// Laat zien wie er aan de beurt is (in het huidige scherm)
function toonBeurt(speler) {
  const vak = document.querySelector(`#${EILANDEN[huidigEiland].scherm} .beurt`);
  vak.textContent = `${SPELERS[speler].emoji} ${SPELERS[speler].naam}`;
}

// Zet de microfoon aan. Lukt dat niet, dan zie je uitleg hoe je het oplost.
async function zetMicrofoonAan() {
  const gelukt = await startMicrofoon();
  if (!gelukt) document.getElementById("mic-fout").classList.remove("verborgen");
  return gelukt;
}

document.getElementById("mic-terug").addEventListener("click", () => {
  document.getElementById("mic-fout").classList.add("verborgen");
  gaTerugNaarKaart();
});

// Een opdrachtje is goed! Daarna: volgende opdracht, of een ster.
function opdrachtGoed(volgendeOpdracht) {
  goed++;
  groei(1); // het huisdiertje groeit een beetje
  tekenBollen();
  wachten = true;
  setTimeout(speelJippie, 400);
  setTimeout(() => {
    wachten = false;
    if (goed >= EILANDEN[huidigEiland].opdrachten) {
      verdienSter(huidigEiland);
    } else {
      volgendeOpdracht();
    }
  }, 1300);
}

// Niet goed: iets schudt "nee" en je mag het nog eens proberen
function opdrachtFout(element) {
  animeer(element, "fout");
  setTimeout(speelBoing, 250);
}

// Alle terug-knoppen: stop wat er nog speelt en ga naar de kaart
function gaTerugNaarKaart() {
  stopPalm();
  stopStrand();
  stopPraten();
  luisterNaar(null); // de microfoon hoeft niet meer te luisteren
  toonScherm("kaart");
  tekenKaart();
}

document.querySelectorAll(".terug-knop").forEach(knop => {
  knop.addEventListener("click", gaTerugNaarKaart);
});


// ---------- 10. Hulpjes voor het luisteren naar de echte gitaar ----------
// Hoeveel "centen" zit toon a naast toon b? 100 centen = 1 halve toon.
function centen(a, b) {
  return 1200 * Math.log2(a / b);
}

// Welke losse snaar is dit? Geeft 0 t/m 5 terug, of null als het geen snaar is.
function welkeSnaar(freq) {
  let beste = null;
  let kleinsteAfstand = 200; // verder dan 2 halve tonen weg = geen snaar
  SNAREN.forEach((snaar, nr) => {
    const afstand = Math.abs(centen(freq, snaar.freq));
    if (afstand < kleinsteAfstand) {
      kleinsteAfstand = afstand;
      beste = nr;
    }
  });
  return beste;
}

// Het middelste getal uit een rijtje (handig: één rare meting telt dan niet)
function mediaan(rij) {
  const gesorteerd = [...rij].sort((a, b) => a - b);
  return gesorteerd[Math.floor(gesorteerd.length / 2)];
}


// ---------- 11. Eiland 0: Stemhut ----------
// Stem eerst de grote, dan de kleine gitaar. Snaar voor snaar.
const stemSnarenVak = document.getElementById("stem-snaren");
const naald = document.getElementById("naald");
const stemHint = document.getElementById("stem-hint");
const gitaarBadges = document.querySelectorAll(".gitaar-badge");

let stemGitaar = 0;      // 0 = grote gitaar, 1 = kleine gitaar
let stemSnaar = 0;       // welke snaar stemmen we nu (0 t/m 5)
let stemGoedTeller = 0;  // hoe lang klinkt de snaar al goed?
let stemMetingen = [];   // de laatste paar metingen
let laatsteTip = 0;      // wanneer zei de leraar voor het laatst een tip?
let gestemd = [];        // welke snaren zijn klaar (true/false)

const ZUIVER = 7;        // binnen 7 centen = goed gestemd
const VASTHOUDEN = 12;   // zo vaak achter elkaar goed (±0,6 seconde)

// ---- De getekende gitaar ----
// We tekenen een gitaar met SVG: een plaatje dat uit vormen bestaat (lijnen, rondjes).
// Het tekenvel is 1000 breed en 300 hoog. Links de kop met stemknopjes,
// in het midden de hals, rechts een stukje van de klankkast.
// Net als bij Regenboogsnaren zit de dikste (rode) snaar bovenaan.
//
// Per snaar: y = hoogte op de hals, knopX = waar het stemknopje zit,
// boven = zit het knopje aan de bovenkant (dikke snaren) of de onderkant (dunne)?
// (Zo zit het ook op een echte akoestische gitaar: 3 knopjes boven, 3 onder.
//  De snaar die het verst van de hals zit, gaat naar het knopje dat het verst weg zit.)
const STEM_TEKENING = [
  { y: 108, knopX: 70,  boven: true  }, // E (rood)
  { y: 125, knopX: 130, boven: true  }, // A (oranje)
  { y: 142, knopX: 190, boven: true  }, // D (geel)
  { y: 158, knopX: 190, boven: false }, // G (groen)
  { y: 175, knopX: 130, boven: false }, // B (blauw)
  { y: 192, knopX: 70,  boven: false }, // e (paars)
];

// Plekken van de fretjes (de metalen streepjes op de hals)
const FRETJES = [318, 382, 442, 498, 550, 598, 642, 684, 722];

function tekenStemGitaar() {
  // De vaste delen: klankkast, klankgat, kam, hals, fretjes, kop, topkam
  let svg = `
    <svg viewBox="0 0 1000 300" class="stem-gitaar" role="img" aria-label="Gitaar">
      <ellipse cx="1010" cy="150" rx="290" ry="185" fill="#e0a85a" stroke="#7a3e10" stroke-width="8"/>
      <circle cx="800" cy="150" r="62" fill="#3b1d08" stroke="#7a3e10" stroke-width="10"/>
      <rect x="880" y="92" width="26" height="116" rx="8" fill="#5c2a08"/>
      <rect x="250" y="98" width="500" height="104" fill="#6b3412"/>
      ${FRETJES.map(x => `<rect x="${x}" y="98" width="5" height="104" fill="#d9d9d9"/>`).join("")}
      <path d="M252,98 L70,68 Q22,62 22,108 L22,192 Q22,238 70,232 L252,202 Z" fill="#4a230a"/>
      <rect x="244" y="96" width="12" height="108" rx="3" fill="#fff6dd"/>`;

  // Per snaar: een groepje met de lijn, het stemknopje, de letter en een vinkje
  // (is de snaar gestemd, dan staat er ✅ in het knopje in plaats van de letter)
  SNAREN.forEach((snaar, nr) => {
    const t = STEM_TEKENING[nr];
    const paalY = t.boven ? 92 : 208;   // het paaltje waar de snaar omheen zit
    const knopY = t.boven ? 36 : 264;   // het knopje waaraan je draait
    const dikte = Math.max(2.5, snaar.dikte / 5);
    svg += `
      <g class="stem-groep" data-nr="${nr}">
        <line x1="${t.knopX}" y1="${paalY}" x2="${t.knopX}" y2="${knopY}" stroke="#bbb" stroke-width="8"/>
        <polyline class="stem-lijn" points="900,${t.y} 250,${t.y} ${t.knopX},${paalY}"
                  fill="none" stroke="${snaar.kleur}" stroke-width="${dikte}" stroke-linecap="round"/>
        <circle cx="${t.knopX}" cy="${paalY}" r="7" fill="#eee"/>
        <ellipse class="stem-knopje" cx="${t.knopX}" cy="${knopY}" rx="22" ry="28"
                 fill="${snaar.kleur}" stroke="#fff" stroke-width="5"/>
        <text x="${t.knopX}" y="${knopY + 9}" class="stem-letter">${snaar.naam}</text>
        <text x="${t.knopX}" y="${knopY + 10}" class="stem-vink">✅</text>
        <line class="stem-raak" x1="250" y1="${t.y}" x2="900" y2="${t.y}" stroke="transparent" stroke-width="16"/>
      </g>`;
  });
  svg += `</svg>`;
  stemSnarenVak.innerHTML = svg;

  // Tik op een snaar of een knopje = die snaar stemmen
  stemSnarenVak.querySelectorAll(".stem-groep").forEach(groep => {
    groep.addEventListener("click", () => kiesStemSnaar(Number(groep.dataset.nr)));
  });
}

tekenStemGitaar();

// Alle 6 snaar-groepjes, zodat we ze kunnen laten oplichten (nr 0 t/m 5)
const stemGroepen = [...stemSnarenVak.querySelectorAll(".stem-groep")];

async function startStemhut() {
  stemGitaar = 0;
  gestemd = [false, false, false, false, false, false];
  tekenGitaren();
  toonBeurt(stemGitaar);
  if (!(await zetMicrofoonAan())) return;
  luisterNaar(stemLuister);
  kiesStemSnaar(0);
}

function tekenGitaren() {
  gitaarBadges.forEach((badge, nr) => {
    badge.textContent = SPELERS[nr].emoji + "🎸";
    badge.classList.toggle("nu", nr === stemGitaar);
    badge.classList.toggle("klaar", nr < stemGitaar);
  });
}

function kiesStemSnaar(nr) {
  stemSnaar = nr;
  stemGoedTeller = 0;
  stemMetingen = [];
  stemSnarenVak.classList.add("heeft-doel"); // de andere snaren worden dan wat lichter
  stemGroepen.forEach((groep, i) => {
    groep.classList.toggle("nu", i === nr);
    groep.classList.toggle("gestemd", gestemd[i]);
  });
  toonNaald(null);
  const snaar = SNAREN[nr];
  stemHint.textContent = "🎸 ?";
  zeg(`${SPELERS[stemGitaar].naam}. Speel de ${snaar.kleurnaam} snaar. Dat is ${snaar.plek}.`);
}

// Zet de naald op de meter. centen = null: geen toon, naald in het midden.
function toonNaald(cent) {
  naald.classList.toggle("weg", cent === null);
  const plek = cent === null ? 0 : Math.max(-50, Math.min(50, cent)); // -50 tot +50
  naald.style.left = 50 + plek + "%";
}

// Dit gebeurt elke keer als de microfoon iets hoort
function stemLuister({ freq }) {
  if (wachten) return;
  if (!freq) {            // stilte: opnieuw beginnen met tellen
    stemMetingen = [];
    return;
  }

  // Hoeveel zit deze toon naast de toon die het moet zijn?
  let cent = centen(freq, SNAREN[stemSnaar].freq);
  // Een octaaf (1200 centen) hoger of lager is dezelfde toon: die tellen we mee
  while (cent > 600) cent -= 1200;
  while (cent < -600) cent += 1200;

  stemMetingen.push(cent);
  if (stemMetingen.length > 5) stemMetingen.shift(); // alleen de laatste 5
  if (stemMetingen.length < 3) return;               // eerst even luisteren

  const midden = mediaan(stemMetingen);
  toonNaald(midden);

  if (Math.abs(midden) <= ZUIVER) {
    stemHint.textContent = "✅ Goed zo!";
    stemGoedTeller++;
    if (stemGoedTeller >= VASTHOUDEN) snaarGestemd();
  } else {
    stemGoedTeller = Math.max(0, stemGoedTeller - 1);
    const teLaag = midden < 0;
    stemHint.textContent = teLaag ? "⬆️ Te laag: draai strakker" : "⬇️ Te hoog: draai losser";
    // De leraar zegt het hardop, maar niet te vaak
    if (performance.now() - laatsteTip > 7000) {
      laatsteTip = performance.now();
      zeg(teLaag ? "Een beetje te laag. Draai het knopje zo dat de snaar strakker wordt."
                 : "Een beetje te hoog. Draai het knopje zo dat de snaar losser wordt.");
    }
  }
}

function snaarGestemd() {
  wachten = true;
  gestemd[stemSnaar] = true;
  stemGroepen[stemSnaar].classList.add("gestemd");
  speelJippie();
  setTimeout(() => {
    wachten = false;
    volgendeStemSnaar();
  }, 1200);
}

// Door naar de volgende snaar, of naar de volgende gitaar
function volgendeStemSnaar() {
  const nogTeDoen = gestemd.findIndex((klaar, i) => !klaar && i > stemSnaar);
  if (nogTeDoen !== -1) {
    kiesStemSnaar(nogTeDoen);
  } else {
    gitaarKlaar();
  }
}

function gitaarKlaar() {
  if (stemGitaar === 0) {
    // Grote gitaar klaar: nu de kleine
    stemGitaar = 1;
    gestemd = [false, false, false, false, false, false];
    tekenGitaren();
    toonBeurt(stemGitaar);
    zeg("Super! De grote gitaar is gestemd. Nu de kleine gitaar.");
    wachten = true;
    setTimeout(() => { wachten = false; kiesStemSnaar(0); }, 3500);
  } else {
    // Allebei gestemd: ster!
    luisterNaar(null);
    groei(3);
    zeg("Hoera! Allebei de gitaren zijn gestemd.");
    verdienSter(huidigEiland);
  }
}

// ⏭ Lukt een snaar niet? Dan mag je hem overslaan.
document.getElementById("stem-overslaan").addEventListener("click", () => {
  if (!wachten) volgendeStemSnaar();
});


// ---------- 12. Eiland 1: Regenboogsnaren ----------
// Speel op je échte gitaar de snaar met dezelfde kleur als de stip.
// De jongste krijgt alleen rood, geel of blauw (die kleuren kent ze al).
const snarenVak = document.getElementById("snaren");
const doelStip = document.getElementById("doel-stip");
let doelSnaar = null;       // welke snaar moet je spelen (0 t/m 5)
let regenBeurt = 0;         // wie is er aan de beurt
let laatstGehoord = null;   // de snaar die we net hoorden (klinkt misschien nog na)
let nieuweAanslag = false;  // is er sindsdien opnieuw een snaar aangeslagen?
let gehoordReeks = [];      // de laatste snaren die de microfoon hoorde

const KLEINTJE_SNAREN = [0, 2, 4]; // rood, geel, blauw

// Maak de 6 snaren één keer aan. Tik erop = hoor hoe die snaar moet klinken.
SNAREN.forEach((snaar, nr) => {
  const knop = document.createElement("button");
  knop.className = "snaar";
  knop.innerHTML = `<div class="lijn" style="height:${snaar.dikte}px; background:${snaar.kleur}"></div>`;
  knop.addEventListener("pointerdown", () => {
    speelToon(snaar.freq);
    animeer(knop, "trilt");
  });
  snarenVak.appendChild(knop);
});

async function startRegenboog() {
  regenBeurt = 0;
  doelSnaar = null;
  laatstGehoord = null;
  if (!(await zetMicrofoonAan())) return;
  luisterNaar(regenboogLuister);
  nieuweRegenboogOpdracht();
}

// Kies een willekeurige snaar (niet dezelfde als net)
function nieuweRegenboogOpdracht() {
  const keuzes = SPELERS[regenBeurt].klein ? KLEINTJE_SNAREN : SNAREN.map((s, nr) => nr);
  let nieuw;
  do {
    nieuw = kies(keuzes);
  } while (nieuw === doelSnaar);
  doelSnaar = nieuw;
  gehoordReeks = [];

  doelStip.style.background = SNAREN[doelSnaar].kleur;
  snarenVak.classList.add("heeft-doel");
  [...snarenVak.children].forEach((knop, i) => knop.classList.toggle("doel", i === doelSnaar));
  toonBeurt(regenBeurt);
  const snaar = SNAREN[doelSnaar];
  zeg(`${SPELERS[regenBeurt].naam}. Speel de ${snaar.kleurnaam} snaar. Dat is ${snaar.plek}.`);
}

// Dit gebeurt elke keer als de microfoon iets hoort
function regenboogLuister({ freq, aanslag }) {
  if (wachten) return;
  if (aanslag) {
    nieuweAanslag = true;
    gehoordReeks = [];
  }
  if (!freq) return;

  const nr = welkeSnaar(freq);
  if (nr === null) return;

  // Klinkt de vorige snaar nog na, en is er niet opnieuw aangeslagen? Niet meetellen.
  if (nr === laatstGehoord && !nieuweAanslag) return;

  // Pas als we 3 keer achter elkaar dezelfde snaar horen, weten we het zeker
  gehoordReeks.push(nr);
  const laatste3 = gehoordReeks.slice(-3);
  if (laatste3.length === 3 && laatste3.every(n => n === nr)) {
    hoorSnaar(nr);
  }
}

// De app heeft snaar nr gehoord. Was dat de goede?
function hoorSnaar(nr) {
  if (wachten) return;
  laatstGehoord = nr;
  nieuweAanslag = false;
  gehoordReeks = [];
  const knop = snarenVak.children[nr];
  animeer(knop, "trilt");
  knop.classList.add("gehoord");
  setTimeout(() => knop.classList.remove("gehoord"), 1300);

  if (nr === doelSnaar) {
    opdrachtGoed(() => {
      regenBeurt = volgendeSpeler(regenBeurt); // nu is de volgende aan de beurt
      nieuweRegenboogOpdracht();
    });
  } else {
    opdrachtFout(knop);
    setTimeout(() => zeg(`Dat was de ${SNAREN[nr].kleurnaam} snaar. Probeer het nog een keer.`), 500);
  }
}


// ---------- 13. Eiland 2: Palmritme ----------
// De gitaar van de app doet een ritme voor (elke tokkel = een kokosnoot).
// Daarna tokkel jij het na op je ÉCHTE gitaar. De microfoon telt mee.
// De jongste mag klappen in plaats van tokkelen. Geen microfoon? Tik dan op de knop.
const kokosVak = document.getElementById("kokosnoten");
const tokkelKnop = document.getElementById("tokkel");

let palmRitme = [];    // wachttijden tussen de tokkels, bv. [0, 400, 800]
let palmTeller = 0;    // hoe vaak heb jij al getokkeld
let palmBeurt = false; // mag jij nu tokkelen?
let palmKlok = null;   // wekker: "is de speler klaar met tokkelen?"
let palmTimers = [];   // alle geplande tokkels van het voorbeeld
let palmSpeler = 0;    // wie is er aan de beurt
let palmLaatsteTel = 0; // wanneer telden we de laatste tokkel?

const PALM_WACHT = 1800; // zo lang niks gehoord = klaar met tokkelen

async function startPalm() {
  palmSpeler = 0;
  palmRitme = [];
  // Lukt de microfoon niet? Geen ramp: dan tik je op de grote knop.
  await startMicrofoon();
  luisterNaar(palmLuister);
  nieuwePalmOpdracht();
}

function nieuwePalmOpdracht() {
  // Kies 2, 3 of 4 tokkels (niet hetzelfde aantal als net)
  let aantal;
  do {
    aantal = 2 + Math.floor(Math.random() * 3);
  } while (aantal === palmRitme.length);

  // Maak een ritme: tussen de tokkels soms kort (0,4 s) en soms lang (0,8 s) wachten
  palmRitme = [];
  for (let i = 0; i < aantal; i++) {
    palmRitme.push(i === 0 ? 0 : (Math.random() < 0.5 ? 400 : 800));
  }

  // Zet het juiste aantal kokosnoten neer
  kokosVak.innerHTML = "";
  palmRitme.forEach(() => {
    const noot = document.createElement("span");
    noot.className = "kokosnoot";
    noot.textContent = "🥥";
    kokosVak.appendChild(noot);
  });

  // Wie is er aan de beurt, en wat doet die: tokkelen of klappen?
  const speler = SPELERS[palmSpeler];
  toonBeurt(palmSpeler);
  tokkelKnop.firstChild.textContent = speler.klein ? "👏" : "🎸";
  stopPalm();
  palmBeurt = false;
  tokkelKnop.classList.remove("jouw-beurt");
  zeg(`${speler.naam}. Luister goed, en ${speler.klein ? "klap" : "tokkel"} het daarna na.`,
      speelPalmVoorbeeld);
}

// De gitaar doet het ritme voor; elke tokkel laat een kokosnoot springen
function speelPalmVoorbeeld() {
  stopPalm();
  palmBeurt = false;
  palmTeller = 0;
  tokkelKnop.classList.remove("jouw-beurt");
  const noten = kokosVak.querySelectorAll(".kokosnoot");
  noten.forEach(n => n.classList.remove("aan"));

  let tijd = 400; // even wachten voor we beginnen
  palmRitme.forEach((wacht, i) => {
    tijd += wacht;
    palmTimers.push(setTimeout(() => {
      speelAkkoord(LOSSE_SNAREN, 0.8); // kort, zodat de microfoon snel weer luistert
      springKokosnoot(noten[i]);
    }, tijd));
  });

  // Klaar met voordoen: nu ben jij aan de beurt
  palmTimers.push(setTimeout(() => {
    palmBeurt = true;
    vergeetAanslag(); // de tokkels van de app zelf tellen niet mee
    tokkelKnop.classList.add("jouw-beurt");
  }, tijd + 1100));
}

// Kokosnoot springt even op en wordt daarna weer dof
function springKokosnoot(noot) {
  noot.classList.add("aan");
  setTimeout(() => noot.classList.remove("aan"), 250);
}

// Stop alle geplande geluiden van Palmritme (bv. als je terug gaat)
function stopPalm() {
  palmTimers.forEach(clearTimeout);
  palmTimers = [];
  clearTimeout(palmKlok);
}

// De microfoon hoort iets. Is het een nieuwe tokkel (of klap)? Dan tellen we hem.
function palmLuister({ aanslag }) {
  if (!aanslag || !palmBeurt || wachten) return;
  // Eén strum kan twee keer "harder" worden; binnen 0,2 seconde telt maar één keer
  if (performance.now() - palmLaatsteTel < 200) return;
  telTokkel();
}

// Op de knop tikken (of de spatiebalk): dan maakt de app zelf het geluid
tokkelKnop.addEventListener("pointerdown", tokkel);

function tokkel() {
  speelAkkoord(LOSSE_SNAREN, 0.6);
  if (!palmBeurt || wachten) return;
  telTokkel();
}

// Eén tokkel erbij: de volgende kokosnoot gaat aan
function telTokkel() {
  palmLaatsteTel = performance.now();
  palmTeller++;
  const noten = kokosVak.querySelectorAll(".kokosnoot");
  if (palmTeller <= noten.length) {
    noten[palmTeller - 1].classList.add("aan"); // blijft aan: zo zie je hoe ver je bent
  }
  animeer(tokkelKnop, "tik");

  // Na elke tokkel zetten we de wekker opnieuw.
  // Gaat hij af (even niks gehoord)? Dan kijken we of het klopt.
  clearTimeout(palmKlok);
  palmKlok = setTimeout(controleerPalm, PALM_WACHT);
}

function controleerPalm() {
  palmBeurt = false;
  tokkelKnop.classList.remove("jouw-beurt");

  if (palmTeller === palmRitme.length) {
    opdrachtGoed(() => {
      palmSpeler = volgendeSpeler(palmSpeler);
      nieuwePalmOpdracht();
    });
  } else {
    opdrachtFout(kokosVak);
    const moest = palmRitme.length;
    setTimeout(() => zeg(`Jij deed er ${palmTeller}. Het moesten er ${moest} zijn. Luister nog eens.`,
                         speelPalmVoorbeeld), 700);
  }
}


// ---------- 14. Eiland 3: Akkoordkasteel ----------
// Eerst luisteren: klinkt het akkoord blij (E) of sip (Em)?
// Daarna zelf spelen op de echte gitaar: eerst Em (2 vingers), dan E (3 vingers).
// Het plan hieronder zegt per opdrachtje wat je doet en wie er aan de beurt is.
const kasteelScherm = document.getElementById("kasteel");
const gripVak = document.getElementById("grip");
const akkoordHint = document.getElementById("akkoord-hint");

let kasteelPlan = [];     // bv. [{ soort: "luister", speler: 0 }, { soort: "Em", speler: 1 }, ...]
let kasteelDoel = null;   // luisteren: "blij" of "sip"
let metingStart = null;   // wanneer werd er aangeslagen?
let metingen = [];        // een paar metingen van de tonen die samen klinken
let laatsteAkkoordTip = 0;

const AKKOORD_UITLEG = {
  Em: "Nu zelf spelen! Zet twee vingers in het tweede vakje: op de oranje en de gele snaar. Tokkel dan alle snaren.",
  E:  "Nu het blije akkoord. Zet er nog een vinger bij: op de groene snaar, in het eerste vakje.",
};
const AKKOORD_NAAM = { Em: "het sippe akkoord", E: "het blije akkoord" };

async function startKasteel() {
  // Bij het luisteren mag de jongste ook meedoen
  const luisteraars = SPELERS[2].mee ? [2, 1] : [0, 1];
  kasteelPlan = [
    { soort: "luister", speler: luisteraars[0] },
    { soort: "luister", speler: luisteraars[1] },
    { soort: "Em", speler: 0 }, { soort: "Em", speler: 1 },
    { soort: "E",  speler: 0 }, { soort: "E",  speler: 1 },
  ];
  kasteelDoel = null;
  startMicrofoon(); // vast aanzetten voor straks (zonder te wachten)
  luisterNaar(kasteelLuister);
  nieuweKasteelOpdracht();
}

function nieuweKasteelOpdracht() {
  const stap = kasteelPlan[goed];
  toonBeurt(stap.speler);
  const spelen = stap.soort !== "luister";
  kasteelScherm.classList.toggle("speel-stap", spelen);

  if (!spelen) {
    kasteelDoel = Math.random() < 0.5 ? "blij" : "sip";
    zeg(`${SPELERS[stap.speler].naam}. Klinkt dit blij of sip?`,
        () => speelAkkoord(AKKOORDEN[kasteelDoel]));
    return;
  }
  startAkkoordSpelen(stap);
}

document.querySelectorAll(".keuze").forEach(knop => {
  knop.addEventListener("click", () => kiesAkkoord(knop));
});

// Je kiest blij of sip (met de vinger, de muis of de pijltjestoetsen)
function kiesAkkoord(knop) {
  if (wachten || kasteelScherm.classList.contains("speel-stap")) return;
  const gekozen = knop.dataset.soort; // "blij" of "sip"

  if (gekozen === kasteelDoel) {
    knop.classList.add("goed");
    setTimeout(() => knop.classList.remove("goed"), 1300);
    opdrachtGoed(nieuweKasteelOpdracht);
  } else {
    // Laat horen hoe jouw keuze klinkt, zodat je het verschil leert
    speelAkkoord(AKKOORDEN[gekozen]);
    opdrachtFout(knop);
  }
}

// De 🔊-knop: laat horen hoe het moet klinken
function luisterKasteel() {
  const stap = kasteelPlan[goed];
  if (!stap) return;
  if (stap.soort === "luister") speelAkkoord(AKKOORDEN[kasteelDoel]);
  else speelAkkoord(AKKOORDEN[stap.soort === "Em" ? "sip" : "blij"]);
}

// Teken waar de vingers moeten staan: 6 snaren, 3 vakjes, met rondjes voor de vingers
function tekenGrip(akkoord) {
  gripVak.innerHTML = "";
  SNAREN.forEach((snaar, nr) => {
    const rij = document.createElement("div");
    rij.className = "grip-rij";
    rij.style.setProperty("--kleur", snaar.kleur);
    rij.style.setProperty("--dikte", Math.round(snaar.dikte / 3) + "px");
    for (let vakje = 1; vakje <= 3; vakje++) {
      const vak = document.createElement("span");
      vak.className = "grip-vak";
      const vinger = GREPEN[akkoord].find(g => g.snaar === nr && g.vakje === vakje);
      if (vinger) vak.innerHTML = `<span class="vinger" style="border-color:${snaar.kleur}">${vinger.vinger}</span>`;
      rij.appendChild(vak);
    }
    gripVak.appendChild(rij);
  });
  document.getElementById("akkoord-naam").textContent = akkoord === "Em" ? "Em 😢" : "E 😊";
}

async function startAkkoordSpelen(stap) {
  tekenGrip(stap.soort);
  metingStart = null;
  akkoordHint.textContent = "🎸 ?";
  if (!(await zetMicrofoonAan())) return;
  // Is dit de eerste keer met dit akkoord? Dan legt de leraar het helemaal uit.
  const eersteKeer = kasteelPlan.findIndex(s => s.soort === stap.soort) === goed;
  const naam = SPELERS[stap.speler].naam;
  zeg(eersteKeer ? `${naam}. ${AKKOORD_UITLEG[stap.soort]}` : `${naam}, nu jij. Speel ${AKKOORD_NAAM[stap.soort]}.`,
      vergeetAanslag);
}

// De microfoon hoort iets. Na een aanslag meten we 4 keer welke tonen samen klinken.
function kasteelLuister({ aanslag }) {
  const stap = kasteelPlan[goed];
  if (wachten || !stap || stap.soort === "luister") return;
  if (aanslag) {                 // nieuwe strum: opnieuw beginnen met meten
    metingStart = performance.now();
    metingen = [];
    return;
  }
  if (metingStart === null) return;
  if (performance.now() - metingStart < 250) return; // eerst even laten klinken

  const kleuren = toonKleuren();
  if (kleuren) metingen.push(kleuren);
  if (metingen.length < 4) return;

  // Gemiddelde van de 4 metingen
  const gemiddeld = metingen[0].map((k, i) => metingen.reduce((som, m) => som + m[i], 0) / metingen.length);
  metingStart = null;
  beoordeelAkkoord(welkAkkoord(gemiddeld), stap.soort);
}

// Welk akkoord klonk er? Gebruikt de 12 toonnamen uit toonKleuren():
//  4 = E, 7 = G, 8 = G#, 9 = A, 11 = B
// Geeft "Em", "E", "los" (er klinkt een snaar zonder vinger) of null (geen akkoord).
function welkAkkoord(k) {
  if (k[4] < 0.3 || k[11] < 0.3) return null;  // geen E en B: dit is niet ons akkoord
  if (k[9] > 0.25) return "los";               // A klinkt: oranje of gele snaar zonder vinger
  if (k[7] < 0.25 && k[8] > 0.35) return "E";  // G# en (bijna) geen G: blij
  if (k[7] >= 0.25) return "Em";               // G klinkt: sip
  return null;
}

function beoordeelAkkoord(gehoord, doel) {
  if (gehoord === null) return; // niks duidelijks gehoord: gewoon nog eens proberen

  if (gehoord === doel) {
    akkoordHint.textContent = "✅ Goed zo!";
    zeg(kies(["Wauw, mooi!", "Goed gespeeld!", "Ja, dat is hem!"]));
    opdrachtGoed(nieuweKasteelOpdracht);
    return;
  }

  let tip;
  if (gehoord === "los") {
    akkoordHint.textContent = "👆 Druk je vingers goed aan";
    tip = "Ik hoor nog een losse snaar. Druk je vingers stevig op de oranje en de gele snaar.";
  } else if (doel === "E") {
    akkoordHint.textContent = "👆 Nog een vinger op groen";
    tip = "Bijna! Dat was sip. Zet ook een vinger op de groene snaar, in het eerste vakje.";
  } else {
    akkoordHint.textContent = "👆 Haal je vinger van groen";
    tip = "Dat klonk blij. Haal je vinger van de groene snaar, dan wordt het sip.";
  }
  opdrachtFout(gripVak);
  // De leraar zegt de tip, maar niet elke keer (anders wordt het een kletskous)
  if (performance.now() - laatsteAkkoordTip > 6000) {
    laatsteAkkoordTip = performance.now();
    setTimeout(() => zeg(tip), 500);
  }
}

// ⏭ Lukt het echt niet? Dan mag je verder.
document.getElementById("akkoord-overslaan").addEventListener("click", () => {
  if (!wachten && kasteelScherm.classList.contains("speel-stap")) opdrachtGoed(nieuweKasteelOpdracht);
});


// ---------- 15. Eiland 4: Liedjesstrand ----------
// De app speelt de melodie, jij speelt de gekleurde snaar eronder (de "bas").
// Licht een blokje op? Speel die snaar. Dan zingt de app dat stukje van het liedje.
// Om de beurt een regel. De jongste klapt als het blokje oplicht.
//
// Een liedje bestaat uit regels; een regel uit blokjes: [tekst, snaar, melodie]
//  snaar   = welke losse snaar je speelt (0 = rood ... 5 = paars)
//  melodie = de noten die de app daarbij speelt; "-" = een tel langer
// (Later kunnen we hier makkelijk liedjes bijzetten, of een liedjes-editor maken.)
const LIEDJES = [
  {
    naam: "Altijd is Kortjakje ziek",
    tel: 420, // zoveel milliseconden duurt één tel
    regels: [
      [["Al-tijd", 0, "E4 E4"], ["is Kort-", 0, "B4 B4"], ["ja-kje", 1, "C#5 C#5"], ["ziek,", 0, "B4-"]],
      [["mid-den in de", 1, "A4 A4"], ["week maar", 0, "G#4 G#4"], ["'s zon-dags", 4, "F#4 F#4"], ["niet.", 0, "E4-"]],
      [["'s Zon-dags", 0, "B4 B4"], ["gaat zij", 1, "A4 A4"], ["naar de", 0, "G#4 G#4"], ["kerk,", 4, "F#4-"]],
      [["met haar", 0, "B4 B4"], ["boek vol", 1, "A4 A4"], ["zil-ver-", 0, "G#4 G#4"], ["werk.", 4, "F#4-"]],
      [["Al-tijd", 0, "E4 E4"], ["is Kort-", 0, "B4 B4"], ["ja-kje", 1, "C#5 C#5"], ["ziek,", 0, "B4-"]],
      [["mid-den in de", 1, "A4 A4"], ["week maar", 0, "G#4 G#4"], ["'s zon-dags", 4, "F#4 F#4"], ["niet.", 0, "E4-"]],
    ],
  },
];

const liedRegelVak = document.getElementById("liedregel");
let lied = LIEDJES[0];
let liedSpeler = 0;     // wie speelt deze regel
let blokNr = 0;         // welk blokje is nu aan de beurt (0 t/m 3)
let blokLuistert = false; // wacht de app op jouw snaar?
let strandTimers = [];
let strandTip = 0;

async function startStrand() {
  liedSpeler = 0;
  document.getElementById("lied-naam").textContent = "⭐ " + lied.naam;
  if (!(await zetMicrofoonAan())) return;
  luisterNaar(strandLuister);
  nieuweRegel(true);
}

function stopStrand() {
  strandTimers.forEach(clearTimeout);
  strandTimers = [];
  blokLuistert = false;
}

// Teken de blokjes van de regel die nu aan de beurt is
function nieuweRegel(eersteKeer = false) {
  stopStrand();
  blokNr = 0;
  const regel = lied.regels[goed];
  liedRegelVak.innerHTML = "";
  regel.forEach(([tekst, snaar]) => {
    const blok = document.createElement("div");
    blok.className = "lied-blok";
    blok.innerHTML = `<span class="lied-kleur" style="background:${SNAREN[snaar].kleur}"></span>` +
                     `<span class="lied-tekst">${tekst}</span>`;
    liedRegelVak.appendChild(blok);
  });

  const speler = SPELERS[liedSpeler];
  toonBeurt(liedSpeler);
  let uitleg = speler.klein
    ? `${speler.naam}, jij bent! Klap als het blokje oplicht.`
    : `${speler.naam}, jij bent! Speel de snaar als het blokje oplicht.`;
  if (eersteKeer) uitleg = "We spelen samen een liedje. Ik speel de melodie, jullie de gekleurde snaren. " + uitleg;
  zeg(uitleg, lichtBlok);
}

// Het volgende blokje licht op: nu mag je spelen
function lichtBlok() {
  [...liedRegelVak.children].forEach((blok, i) => blok.classList.toggle("nu", i === blokNr));
  blokLuistert = true;
  nieuweAanslag = false;
  vergeetAanslag(); // alleen wat je NA het oplichten speelt telt
}

// Dit gebeurt elke keer als de microfoon iets hoort.
// In een liedje klinkt de vorige snaar vaak nog na. Daarom kijken we niet "welke
// toon hoor ik?", maar "welke snaar kwam er bij de aanslag NIEUW bij?" (nieuweSnaren).
let aanslagTijd = 0;

function strandLuister({ aanslag }) {
  if (!blokLuistert || wachten) return;
  const regel = lied.regels[goed];
  // Moet je dezelfde snaar nóg een keer spelen? Dan is elke nieuwe aanslag goed.
  // (Hij klinkt nog na, dus "welke snaar is nieuw" is dan lastig te horen.)
  const zelfdeAlsNet = blokNr > 0 && regel[blokNr - 1][1] === regel[blokNr][1];
  if (aanslag) {
    if (SPELERS[liedSpeler].klein || zelfdeAlsNet) { blokGespeeld(); return; } // klappen is ook goed!
    nieuweAanslag = true;
    aanslagTijd = performance.now();
    return;
  }
  // Na een aanslag nog even (0,25 s) laten klinken, dan kijken welke snaar het was
  if (!nieuweAanslag || performance.now() - aanslagTijd < 250) return;
  nieuweAanslag = false;
  const nieuw = nieuweSnaren(SNAREN);
  if (nieuw.length === 0) return;
  const doel = lied.regels[goed][blokNr][1];
  strandSnaar(nieuw.includes(doel) ? doel : nieuw[0]);
}

// Snaar nr is gespeeld (gehoord door de microfoon, of toets 1–6 om te testen)
function strandSnaar(nr) {
  if (!blokLuistert || wachten) return;
  const doel = lied.regels[goed][blokNr][1];
  if (SPELERS[liedSpeler].klein || nr === doel) {
    blokGespeeld();
    return;
  }
  // Andere snaar: blokje schudt even, en soms een tip
  opdrachtFout(liedRegelVak.children[blokNr]);
  if (performance.now() - strandTip > 6000) {
    strandTip = performance.now();
    setTimeout(() => zeg(`Zoek de ${SNAREN[doel].kleurnaam} snaar.`), 500);
  }
}

// Goed! De app speelt het stukje melodie en gaat door naar het volgende blokje.
function blokGespeeld() {
  blokLuistert = false;
  const blok = liedRegelVak.children[blokNr];
  blok.classList.remove("nu");
  blok.classList.add("gespeeld");
  const duur = speelMelodie(lied.regels[goed][blokNr][2]);

  strandTimers.push(setTimeout(() => {
    blokNr++;
    if (blokNr < lied.regels[goed].length) {
      lichtBlok();
    } else {
      opdrachtGoed(() => {               // regel klaar!
        liedSpeler = volgendeSpeler(liedSpeler);
        nieuweRegel();
      });
    }
  }, duur));
}

// Speel een stukje melodie, bv. "E4 E4" of "B4-". Geeft terug hoe lang het duurt (ms).
function speelMelodie(tekst) {
  let tijd = 0;
  tekst.split(" ").forEach(stukje => {
    const tellen = 1 + (stukje.match(/-/g) || []).length;   // elk streepje = een tel langer
    const naam = stukje.replace(/-/g, "");
    const lengte = tellen * lied.tel;
    strandTimers.push(setTimeout(() => speelToon(noot(naam), lengte / 1000 + 0.15, 0.35), tijd));
    tijd += lengte;
  });
  return tijd;
}

// De 🔊-knop: speel de hele regel voor
function speelRegel() {
  if (!lied.regels[goed]) return;
  stopStrand();
  let tijd = 0;
  lied.regels[goed].forEach(([, snaar, melodie], i) => {
    strandTimers.push(setTimeout(() => {
      speelToon(SNAREN[snaar].freq, 1.0, 0.3); // de bas
      speelMelodie(melodie);
      [...liedRegelVak.children].forEach((b, j) => b.classList.toggle("voorbeeld", j === i));
    }, tijd));
    tijd += melodie.split(" ").reduce((som, s) => som + (1 + (s.match(/-/g) || []).length), 0) * lied.tel;
  });
  strandTimers.push(setTimeout(() => {
    [...liedRegelVak.children].forEach(b => b.classList.remove("voorbeeld"));
    lichtBlok();
  }, tijd + 300));
}


// ---------- Luisterknoppen (👂 en 🔊) ----------
// Wat je hoort, hangt af van het eiland (zie "luister" in EILANDEN bovenaan).
document.querySelectorAll(".luister-knop").forEach(knop => {
  knop.addEventListener("click", () => EILANDEN[huidigEiland].luister());
});


// ---------- 16. Ster verdienen ----------
let nieuwEiland = null; // naar welk eiland loopt het poppetje straks

function verdienSter(eilandNr) {
  if (!voortgang.klaar.includes(eilandNr)) voortgang.klaar.push(eilandNr);
  groei(5); // een ster is extra goed voor het huisdiertje

  // Volgende eiland openen (als dat er is en nog dicht was)
  nieuwEiland = null;
  const volgende = eilandNr + 1;
  if (volgende < EILANDEN.length && voortgang.open <= volgende) {
    voortgang.open = volgende + 1;
    nieuwEiland = volgende;
  }
  bewaarVoortgang();

  // Alle eilanden klaar? Dan een beker in plaats van alleen "Super!"
  const allesKlaar = voortgang.klaar.length === EILANDEN.length;
  document.querySelector("#feest p").textContent = allesKlaar ? "🏆 Kampioen!" : "Super!";

  luisterNaar(null);
  document.getElementById("feest").classList.remove("verborgen");
  speelJippie();
  setTimeout(speelJippie, 400);
}

// Op de groene pijl tikken: terug naar de kaart, poppetje gaat lopen
document.getElementById("verder").addEventListener("click", () => {
  document.getElementById("feest").classList.add("verborgen");
  stopPraten();
  toonScherm("kaart");
  if (nieuwEiland !== null) {
    // Eerst de kaart tekenen alsof het nieuwe eiland nog dicht is,
    // daarna laten we het poppetje ernaartoe lopen.
    voortgang.open--;
    tekenKaart();
    voortgang.open++;
    setTimeout(() => loopNaar(nieuwEiland), 400);
  } else {
    tekenKaart();
  }
});


// ---------- 17. Toetsenbord (voor op de laptop) ----------
// Laat een knop er even "ingedrukt" uitzien, alsof je erop klikte
function drukIn(knop) {
  knop.classList.add("ingedrukt");
  setTimeout(() => knop.classList.remove("ingedrukt"), 150);
}

// Welk scherm is nu zichtbaar? (bv. "kaart" of "palm")
function actiefScherm() {
  return document.querySelector(".scherm.actief").id;
}

// "keydown" = er wordt een toets ingedrukt. e.key zegt welke.
document.addEventListener("keydown", (e) => {
  if (e.repeat) return; // toets ingedrukt houden telt maar één keer

  const scherm = actiefScherm();
  const toets = e.key;

  // Typ je een naam? Dan doen de toetsen niets anders (behalve Enter = klaar)
  if (e.target.tagName === "INPUT") {
    if (toets === "Enter" || toets === "Escape") e.target.blur();
    return;
  }

  geluidsmachine();     // geluid "wakker maken"
  // Zorg dat de browser niet óók nog iets doet met de toets
  // (spatie zou anders de pagina laten scrollen).
  if (document.activeElement) document.activeElement.blur();

  // "Opnieuw beginnen?" in beeld: Enter = ja, Esc = nee
  if (!opnieuwVraag.classList.contains("verborgen")) {
    if (toets === "Enter") opnieuwBeginnen(true);
    if (toets === "Escape") opnieuwBeginnen(false);
    return;
  }

  // Feestje in beeld? Enter of spatie = verder
  if (!document.getElementById("feest").classList.contains("verborgen")) {
    if (toets === "Enter" || toets === " ") {
      e.preventDefault();
      const knop = document.getElementById("verder");
      drukIn(knop);
      knop.click();
    }
    return;
  }

  // Op de kaart: Enter = speel het eiland waar het poppetje staat
  if (scherm === "kaart") {
    if (toets === "Enter" || toets === " ") {
      e.preventDefault();
      startEiland(voortgang.open - 1);
    }
    return;
  }

  // Op elk eiland: Esc = terug, Enter = luisteren
  const knopIn = (klasse) => document.querySelector(`#${scherm} .${klasse}`);
  if (toets === "Escape") {
    drukIn(knopIn("terug-knop"));
    knopIn("terug-knop").click();
    return;
  }
  if (toets === "Enter" && knopIn("luister-knop")) {
    e.preventDefault();
    drukIn(knopIn("luister-knop"));
    knopIn("luister-knop").click();
    return;
  }

  // Toetsen die per eiland verschillen
  // Testen zonder gitaar: toets 1 t/m 6 = doen alsof je die snaar speelt
  if (scherm === "regenboog" && /^[1-6]$/.test(toets)) { // is het een cijfer 1 t/m 6?
    hoorSnaar(Number(toets) - 1);                         // toets "1" = snaar 0
  }
  if (scherm === "strand" && /^[1-6]$/.test(toets)) {
    strandSnaar(Number(toets) - 1);
  }
  if (scherm === "palm" && toets === " ") {
    e.preventDefault();
    drukIn(tokkelKnop);
    tokkel();
  }
  if (scherm === "kasteel" && (toets === "ArrowLeft" || toets === "ArrowRight")) {
    e.preventDefault();
    const knop = document.querySelector(toets === "ArrowLeft" ? '.keuze[data-soort="blij"]'
                                                               : '.keuze[data-soort="sip"]');
    drukIn(knop);
    kiesAkkoord(knop);
  }
  // Testen zonder gitaar in het kasteel: m = Em, e = E, l = losse snaar
  if (scherm === "kasteel" && kasteelScherm.classList.contains("speel-stap") && !wachten) {
    const nep = { m: "Em", e: "E", l: "los" }[toets.toLowerCase()];
    if (nep) beoordeelAkkoord(nep, kasteelPlan[goed].soort);
  }
});


// ---------- 18. Start! ----------
tekenKaart();
