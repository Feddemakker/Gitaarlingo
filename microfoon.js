// =====================================================================
//  Gitaarlingo – het "oor" van de app
//  Luistert via de microfoon en rekent uit welke toon er klinkt.
//  Alles gebeurt op dit apparaat zelf: er gaat geen geluid naar internet.
// =====================================================================

let micMeter = null;      // de "geluidsmeter" van de browser
let micBuffer = null;     // hierin komt steeds een stukje geluid (±0,1 seconde)
let luisteraar = null;    // de functie die hoort wat de microfoon hoort
let vorigVolume = 0;      // hoe hard was het de vorige keer?
let nietLuisterenTot = 0; // tijdstip tot wanneer we even niet luisteren
let gemisteAanslag = false; // snaar aangeslagen terwijl we even niet luisterden?

let akkoordMeter = null;  // tweede meter: hoort welke tonen er SAMEN klinken
let spectrum = null;      // per toonhoogte: hoe hard klinkt die?
let vorigSpectrum = null; // het spectrum van de vorige meting (0,05 seconde geleden)
let spectrumVoorAanslag = null; // zo klonk het vlak vóór de laatste aanslag

const STILTE = 0.006;     // zachter dan dit = stilte

// De 12 tonen van de toonladder. Na B begint het weer bij C (een octaaf hoger).
const TOONNAMEN = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];

// Zet de microfoon aan. De browser vraagt de eerste keer om toestemming.
// Geeft true terug als het gelukt is, false als het niet mag of niet kan.
async function startMicrofoon() {
  if (micMeter) return true; // staat al aan

  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return false;
  let stroom;
  try {
    stroom = await navigator.mediaDevices.getUserMedia({
      audio: {
        // Deze "verbeteringen" zijn voor praten, niet voor muziek: uit ermee
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });
  } catch (fout) {
    return false; // geen toestemming, of geen microfoon
  }

  const ctx = geluidsmachine(); // staat in script.js
  const bron = ctx.createMediaStreamSource(stroom);
  micMeter = ctx.createAnalyser();
  micMeter.fftSize = 4096;
  bron.connect(micMeter);
  micBuffer = new Float32Array(micMeter.fftSize);

  // Een tweede, "fijner" oor voor akkoorden. Het luistert langer (±0,3 seconde)
  // en kan daardoor tonen die heel dicht bij elkaar liggen uit elkaar houden.
  akkoordMeter = ctx.createAnalyser();
  akkoordMeter.fftSize = 16384;
  akkoordMeter.smoothingTimeConstant = 0.3;
  bron.connect(akkoordMeter);
  spectrum = new Float32Array(akkoordMeter.frequencyBinCount);
  vorigSpectrum = new Float32Array(akkoordMeter.frequencyBinCount);
  spectrumVoorAanslag = new Float32Array(akkoordMeter.frequencyBinCount);

  setInterval(meet, 50); // 20 keer per seconde luisteren
  return true;
}

// Vertel wie er moet luisteren. luisterNaar(null) = niemand.
function luisterNaar(functie) {
  luisteraar = functie;
}

// Even niet luisteren (bv. als de app zelf geluid maakt of praat),
// anders hoort de microfoon de luidspreker van de app zelf.
function stilVoor(milliseconden) {
  nietLuisterenTot = Math.max(nietLuisterenTot, performance.now() + milliseconden);
}

// Dit gebeurt 20 keer per seconde
function meet() {
  micMeter.getFloatTimeDomainData(micBuffer);

  // Hoe hard is het? (het "gemiddelde" van het geluid)
  let som = 0;
  for (const waarde of micBuffer) som += waarde * waarde;
  const volume = Math.sqrt(som / micBuffer.length);

  // Is er net een snaar aangeslagen? Dan wordt het ineens veel harder.
  const aanslag = volume > STILTE && volume > vorigVolume * 1.3 + 0.002;
  vorigVolume = volume;

  // Onthoud hoe het klonk vlak vóór een aanslag (dan kunnen we straks zien wat er NIEUW bij kwam)
  if (aanslag) spectrumVoorAanslag.set(vorigSpectrum);
  akkoordMeter.getFloatFrequencyData(vorigSpectrum);

  toonVolume(volume);

  if (!luisteraar) return;
  const appPraat = window.speechSynthesis && speechSynthesis.speaking;
  if (appPraat) stilVoor(300); // na het praten nog heel even wachten
  if (performance.now() < nietLuisterenTot) {
    // Even niet luisteren... maar onthoud wél of er intussen een snaar werd aangeslagen
    if (aanslag) gemisteAanslag = true;
    return;
  }

  const freq = volume > STILTE ? zoekToon(micBuffer, micMeter.context.sampleRate) : null;
  luisteraar({ freq, volume, aanslag: aanslag || gemisteAanslag });
  gemisteAanslag = false;
}

// Vergeet een aanslag die we "gemist" hebben terwijl we even niet luisterden.
// Handig als een nieuwe opdracht begint: dan telt alleen wat er daarna gebeurt.
function vergeetAanslag() {
  gemisteAanslag = false;
}

// ---------------------------------------------------------------------
// Welke tonen klinken er samen? (voor akkoorden)
// We kijken naar alle trillingen tussen 75 en 1100 Hertz en tellen ze op
// per toonnaam (C, C#, D, ... B). Een E klinkt dus mee bij "E", of het nu
// een lage of een hoge E is. Geeft 12 getallen terug; de hardste = 1.
// ---------------------------------------------------------------------
function toonKleuren() {
  if (!akkoordMeter) return null;
  akkoordMeter.getFloatFrequencyData(spectrum); // hardheid per stapje, in decibel
  const stapje = akkoordMeter.context.sampleRate / akkoordMeter.fftSize; // Hertz per vakje
  const kleuren = new Array(12).fill(0);

  for (let i = Math.ceil(75 / stapje); i < 1100 / stapje; i++) {
    // Hoeveel halve tonen zit deze trilling boven een C?
    const halveTonen = 12 * Math.log2((i * stapje) / 440) + 9; // A = 9 stappen na C
    const dichtst = Math.round(halveTonen);
    // Ligt hij ertussenin (tussen twee tonen)? Dan tellen we hem niet mee.
    if (Math.abs(halveTonen - dichtst) > 0.3) continue;
    const kracht = Math.pow(10, spectrum[i] / 20); // decibel terug naar "gewoon"
    kleuren[((dichtst % 12) + 12) % 12] += kracht;
  }

  const hardst = Math.max(...kleuren);
  return hardst > 0 ? kleuren.map(k => k / hardst) : null;
}

// ---------------------------------------------------------------------
// Welke snaren zijn er net NIEUW aangeslagen? (ook als er nog een andere naklinkt)
// We vergelijken het geluid van vlak vóór de aanslag met het geluid van nu.
// Per losse snaar kijken we hoeveel geluid er op zijn eigen toon bij kwam.
// Geeft een rijtje snaarnummers terug, laagste eerst, bv. [0] of [1, 5].
// (Een lage snaar heeft ook hoge "boventonen"; de eerste is dus de beste gok.)
// Gebruik: ±0,25 seconde na een aanslag aanroepen.
// ---------------------------------------------------------------------
function nieuweSnaren(snaren) {
  if (!akkoordMeter) return [];
  akkoordMeter.getFloatFrequencyData(spectrum);
  const stapje = akkoordMeter.context.sampleRate / akkoordMeter.fftSize;

  // Hoeveel geluid kwam er bij, precies op de toon van elke snaar?
  // (decibel rekenen we eerst terug naar "gewone" hardheid)
  const gewoon = db => Math.pow(10, db / 20);
  const erbij = snaren.map(snaar => {
    let meeste = 0;
    const van = Math.floor((snaar.freq * 0.985) / stapje);
    const tot = Math.ceil((snaar.freq * 1.015) / stapje);
    for (let i = van; i <= tot; i++) {
      meeste = Math.max(meeste, gewoon(spectrum[i]) - gewoon(spectrumVoorAanslag[i]));
    }
    return meeste;
  });

  const grootste = Math.max(...erbij);
  if (grootste <= 0) return []; // niks harder geworden
  // Alle snaren die minstens een kwart zoveel geluid kregen als de "winnaar"
  return snaren.map((s, nr) => nr).filter(nr => erbij[nr] >= grootste * NIEUWE_SNAAR_DREMPEL);
}

const NIEUWE_SNAAR_DREMPEL = 0.25;

// Het balkje naast 🎤 laat zien hoe hard de microfoon het geluid hoort
function toonVolume(volume) {
  // Omrekenen naar 0–100%. (Zacht geluid telt extra mee, net als bij je oor.)
  const procent = Math.max(0, Math.min(1, (Math.log10(volume + 1e-6) + 3) / 2)) * 100;
  document.querySelectorAll(".mic-vulling").forEach(v => v.style.width = procent + "%");
}

// ---------------------------------------------------------------------
// Welke toon is dit? (het "YIN"-rekenrecept)
// Idee: een toon herhaalt zich steeds. We zoeken na hoeveel tijd het
// geluid weer op zichzelf lijkt. Die tijd zegt hoe hoog de toon is.
// Geeft het aantal trillingen per seconde (Hertz) terug, of null.
// ---------------------------------------------------------------------
function zoekToon(buffer, meetSnelheid) {
  // 1. Elke 2 metingen samenvoegen: half zo veel rekenwerk, nog steeds precies genoeg
  const n = Math.floor(buffer.length / 2);
  const x = new Float32Array(n);
  for (let i = 0; i < n; i++) x[i] = (buffer[2 * i] + buffer[2 * i + 1]) / 2;
  const snelheid = meetSnelheid / 2;

  // We zoeken tonen tussen 70 en 1100 Hertz (een gitaar zit daartussen)
  const kortst = Math.floor(snelheid / 1100);
  const langst = Math.ceil(snelheid / 70);
  const breedte = n - langst;

  // 2. Voor elke "verschuiving": hoe veel lijkt het geluid op zichzelf?
  //    (klein getal = lijkt veel op elkaar)
  const verschil = new Float32Array(langst + 1);
  for (let schuif = 1; schuif <= langst; schuif++) {
    let s = 0;
    for (let i = 0; i < breedte; i++) {
      const v = x[i] - x[i + schuif];
      s += v * v;
    }
    verschil[schuif] = s;
  }

  // 3. Eerlijk maken, zodat korte en lange verschuivingen te vergelijken zijn
  const eerlijk = new Float32Array(langst + 1);
  eerlijk[0] = 1;
  let totaal = 0;
  for (let schuif = 1; schuif <= langst; schuif++) {
    totaal += verschil[schuif];
    eerlijk[schuif] = totaal > 0 ? (verschil[schuif] * schuif) / totaal : 1;
  }

  // 4. Zoek de eerste verschuiving die duidelijk "past"
  let beste = -1;
  for (let schuif = kortst; schuif <= langst; schuif++) {
    if (eerlijk[schuif] < 0.15) {
      while (schuif + 1 <= langst && eerlijk[schuif + 1] < eerlijk[schuif]) schuif++;
      beste = schuif;
      break;
    }
  }
  if (beste < 1) return null; // geen duidelijke toon (ruis, praten, ...)

  // 5. Nog wat preciezer: kijk naar de buren en schat het echte dal
  const a = eerlijk[beste - 1];
  const b = eerlijk[beste];
  const c = beste + 1 <= langst ? eerlijk[beste + 1] : b;
  let bijstelling = (a - c) / (2 * (a - 2 * b + c)) || 0;
  bijstelling = Math.max(-1, Math.min(1, bijstelling)); // nooit meer dan 1 stapje

  return snelheid / (beste + bijstelling);
}
