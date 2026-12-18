// Shelly Plus Plug S / Shelly BLU Motion SBMO-003Z
// Zwei Alarmstufen mit jeweils eigener Pushover-Quittierung.
// Version 1.6.8 / 18.12.2026
// Wartezeit beginnt mit der Meldung "keine Bewegung" (Sensor-Nachlauf).
// Eigene Quittierung startet die volle Wartezeit neu, auch ohne neue Bewegung.
// Pushover erinnert jede Minute bis zur Quittierung, maximal zehn Minuten.
// Ohne sichere erste Quittierung: zweiter Alarm an den Kumpel.
// Keine dritte Alarmstufe. Statusabfrage etwa alle 30 Sekunden.
// Neustart setzt lokale Zeiten und die gespeicherte Alarmkennung zurueck.

// ================= HIER EINSTELLEN =================
let INAKTIV_MINUTEN = 15; // Spaeter z. B. 180 fuer drei Stunden
let QUITTIER_MINUTEN = 10;
let FREUND_QUITTIER_MINUTEN = 10;
let PUSHOVER_APP_TOKEN = "APP_TOKEN_EINTRAGEN";
let PUSHOVER_USER_KEY = "USER_KEY_EINTRAGEN";
let PUSHOVER_FREUND_KEY = "FREUND_USER_KEY_EINTRAGEN";
let SENSOR_MAC = "aa:bb:cc:dd:ee:ff";
let TELEFON_KLAUS = ""; // Anruf-Link nur fuer deinen Kumpel
let SIRENE_NUTZEN = false; // Lokaler Ausgang 0: EIN mit erstem Alarm, AUS bei Quittierung
let ALARM_TON = "Alarm"; // Leer lassen fuer den Standardton
let LOG_INTERVALL_SEKUNDEN = 60;
let ZEITFENSTER_NUTZEN = true; // false: rund um die Uhr aktiv
let AKTIV_VON = "08:00";
let AKTIV_BIS = "22:00";
// ==================================================

let MAX_VERSUCHE = 3;
let RETRY_SEKUNDEN = 60;
let POLL_SEKUNDEN = 30;
let bewegung = -1; // -1: noch kein auswertbarer Zustand
let ruheSeit = null;
// After a confirmed pause ends, count time without requiring an idle telegram.
let nachPauseZaehlen = false;
let letztesPaket = -1;
let letzteBewegung = null;
let fertig = false;
let sendet = false;
let versuche = 0;
let naechsterVersuch = 0;
let alarmStufe = 0;
let angenommen = false;
let eskalationsGrund = "";
let verschluesseltGemeldet = false;
let receipt = "";
let abfrageAb = 0;
let quittFrist = 0;
let sireneBeauftragt = false;
let sireneZiel = null;
let sireneSchaltet = false;
let sireneVersuchAb = 0;
let eigeneReceipt = "";
let eigeneAbfrageAb = 0;
let eigeneGueltigBis = 0;
let abbruchReceipt = "";
let abbruchVersuche = 0;
let abbruchAb = 0;
let zeitStatus = -2; // -2: noch nicht geprueft, -1: Uhr unklar, 0: Pause, 1: aktiv
let zeitfensterKennung = null;

// Eine aktive Pause ist im KVS gespeichert und ueberlebt einen Neustart.
let pauseGeladen = false;
let pauseLiest = false;
let pauseLadenAb = 0;
let pauseAenderung = false;
let pauseBisUnix = 0;
let pauseBisLaufzeit = null;
let pausePfad = "";
let PAUSE_SPEICHER = "flurwache_pause_v1";
let PAUSEN_OFFSET = 0;
let PAUSEN_TEIL_ANZAHL = 17;
let pauseSeiteLiest = false;

function pauseLaeuft() {
  return !pauseGeladen || pauseAenderung || pauseBisUnix > 0;
}

function pauseTimerNeu(grund, sofort) {
  if (sofort) nachPauseZaehlen = true;
  ruheSeit = null;
  fertig = false;
  if (!pauseLaeuft() && zeitStatus === 1 && (bewegung === 0 || nachPauseZaehlen)) ruheSeit = jetzt();
  print("[PAUSE]", grund, "Volle Wartezeit:", INAKTIV_MINUTEN, "Minuten innerhalb der Aktivzeit.");
}

function pauseLaden() {
  if (pauseGeladen || pauseLiest || jetzt() < pauseLadenAb) return;
  pauseLiest = true;
  Shelly.call("KVS.Get", {key: PAUSE_SPEICHER}, function(result, errorCode) {
    pauseLiest = false;
    if (errorCode !== 0 && errorCode !== -105) {
      pauseLadenAb = jetzt() + 30;
      print("[PAUSE] Lesefehler. Pausiert, neuer Versuch in 30 s.");
      return;
    }
    let wert = result && result.value;
    if (errorCode === 0 && (!wert || typeof wert.until !== "number" ||
        wert.until - wert.until !== 0 || wert.until < 0)) {
      pauseLadenAb = jetzt() + 30;
      print("[PAUSE] Pausiert. KVS-Wert pruefen.");
      return;
    }
    pauseGeladen = true;
    pauseBisUnix = errorCode === 0 ? wert.until : 0;
    pauseBisLaufzeit = null;
    if (pauseBisUnix > 0) print("[PAUSE] Pause aus Speicher geladen.");
    let wartend = pausePruefen();
    if (!wartend && ruheSeit === null && zeitStatus === 1 && bewegung === 0) pauseTimerNeu("Pausenstatus geladen.");
  });
}

function pausePruefen() {
  pauseLaden();
  if (!pauseGeladen || pauseAenderung) return true;
  if (pauseBisUnix === 0) return false;
  if (pauseBisLaufzeit === null) {
    let sys = Shelly.getComponentStatus("sys");
    if (typeof sys.unixtime !== "number" || !(sys.unixtime > 0)) return true;
    pauseBisLaufzeit = jetzt() + Math.max(0, pauseBisUnix - sys.unixtime);
  }
  if (jetzt() < pauseBisLaufzeit) return true;
  pauseBisUnix = 0;
  pauseBisLaufzeit = null;
  // Der abgelaufene Unix-Zeitpunkt darf im KVS bleiben: er wird nicht wieder aktiv.
  pauseTimerNeu("Pause automatisch beendet.", true);
  return false;
}

function pauseAlarmAktiv() {
  let ausgang = Shelly.getComponentStatus("switch:0");
  return alarmStufe !== 0 || eigeneReceipt !== "" || sireneZiel !== null || sireneSchaltet ||
    (sireneBeauftragt && (!ausgang || ausgang.output !== false));
}

function pauseStatus() {
  let sys = Shelly.getComponentStatus("sys");
  let rest = pauseBisLaufzeit === null ? null : Math.max(0, pauseBisLaufzeit - jetzt());
  // Observe only. The alarm loop owns all deadlines and state transitions.
  let aktiv = pauseAlarmAktiv();
  let uhr = typeof sys.unixtime === "number" && sys.unixtime > 0 && uhrzeitMinuten(sys.time) >= 0;
  let sek = null;
  let nacht = false;
  if ((!ZEITFENSTER_NUTZEN || uhr) && !aktiv && !pauseLaeuft() && zeitStatus === 1 && !fertig && ruheSeit !== null &&
      (bewegung === 0 || nachPauseZaehlen)) {
    sek = Math.max(0, ruheSeit + INAKTIV_MINUTEN * 60 - sys.uptime);
    if (ZEITFENSTER_NUTZEN) {
      let bis = ((uhrzeitMinuten(AKTIV_BIS) - uhrzeitMinuten(sys.time) + 1440) % 1440) * 60 - sys.unixtime % 60;
      nacht = sek >= bis;
      if (nacht) sek = null;
    }
  }
  return {ok: true, version: "1.6.8", loaded: pauseGeladen, busy: pauseAenderung || sendet,
    paused: pauseBisUnix > 0, until_unix: pauseBisUnix, remaining_seconds: rest,
    clock_valid: uhr,
    device_time: sys.time, active_window: zeitStatus === 1,
    activation_seconds: uhr && zeitStatus === 0 && !aktiv && !pauseLaeuft() ?
      Math.max(0, ((uhrzeitMinuten(AKTIV_VON) - uhrzeitMinuten(sys.time) + 1440) % 1440) * 60 - sys.unixtime % 60) : null,
    alarm_active: aktiv, alarm_seconds: sek, night_first: nacht,
    motion: bewegung, done: fertig, stage: alarmStufe, encrypted: verschluesseltGemeldet,
    saving: pauseAenderung,
    idle_minutes: INAKTIV_MINUTEN,
    schedule: ZEITFENSTER_NUTZEN ? AKTIV_VON + "-" + AKTIV_BIS : "rund um die Uhr"};
}

function pauseAntwort(response, code, daten) {
  response.code = code;
  response.headers = [["Content-Type", "application/json; charset=utf-8"], ["Cache-Control", "no-store"]];
  response.body = JSON.stringify(daten);
  response.send();
}

function seiteSenden(response, html, body) {
  response.code = 200;
  response.headers = [["Content-Type", html ? "text/html; charset=utf-8" : "text/plain; charset=utf-8"],
    ["Cache-Control", "no-store"], ["X-Frame-Options", "DENY"]];
  response.body = body;
  response.send();
}

// This small page needs only the independent status and pause endpoints.
function basisSeite(response) {
  seiteSenden(response, true, '<meta name=viewport content="width=device-width"><style>*{font:18px Arial;padding:5px}</style>Flurwache Basis<p id=s>Unklar</p><input id=m type=number value=60 style="width:5em"> Min <button onclick="f(+m.value||-1)">Pause</button><p><button onclick="f(0)">Pause beenden</button><script>let x=0,t;async function f(n){if(x)return;x=1;clearInterval(t);s.innerText="Unklar";try{let d=await(await fetch(n==null?"?status=1":"?",n==null?{}:{method:"POST",headers:{"X-Flurwache-Control":1},body:JSON.stringify({action:n?"pause":"resume",minutes:n})})).json(),a=d.alarm_seconds;if(a!=null){let g=()=>s.innerText="Alarm in "+Math.max(0,a--)+" s";g();t=setInterval(g,1e3)}else s.innerText=d.error||(!d.loaded||d.busy?"Warten":d.paused?"Pause bis "+new Date(d.until_unix*1000).toLocaleTimeString():d.alarm_active?"Alarm":"Kein Timer")}catch{}x=0}f();setInterval(()=>f(),5e3)</script>');
}

function pauseSeiteLesen(teil, response) {
  if (pauseSeiteLiest || sendet || pauseAenderung) {
    pauseAntwort(response, 503, {ok: false, error: "Bitte neu laden."});
    return;
  }
  pauseSeiteLiest = true;
  Shelly.call("Script.GetCode", {id: Shelly.getCurrentScriptId(),
    offset: PAUSEN_OFFSET + teil * 512, len: 512}, function(result, errorCode) {
    pauseSeiteLiest = false;
    let nummer = (teil < 10 ? "00" : "0") + teil + ":";
    let block = result && result.data;
    let len = typeof block === "string" ? block.length : 0;
    if (errorCode !== 0 || len !== 512 || block.slice(0, 12) !== "FWUI165:" + nummer ||
        block.slice(500, 512) !== ":END165:" + nummer) {
      print("[WEB] Teil/RPC/Bytes", teil, errorCode, len);
      if (teil === 0) basisSeite(response);
      else pauseAntwort(response, 503, {ok: false, error: "Lesefehler"});
      return;
    }
    seiteSenden(response, teil === 0, block.slice(12, 500));
  });
}

function pauseBedienen(request, response) {
  if (request.method === "GET") {
    if (request.query === "einfach=1") basisSeite(response);
    else if (request.query === "status=1") {
      pauseAntwort(response, 200, pauseStatus());
    } else {
      let teil = 0;
      if (request.query && request.query.indexOf("seite=") === 0) {
        teil = -1;
        for (let i = 0; i < PAUSEN_TEIL_ANZAHL; i++) {
          if (request.query === "seite=" + i) teil = i + 1;
        }
      }
      if (teil < 0) pauseAntwort(response, 404, {ok: false, error: "Seitenteil nicht gefunden."});
      else pauseSeiteLesen(teil, response);
    }
    return;
  }
  if (request.method !== "POST") {
    pauseAntwort(response, 405, {ok: false, error: "Nur GET und POST sind erlaubt."});
    return;
  }
  // Fremde Webseiten koennen diesen Header ohne freigegebenes CORS nicht setzen.
  let erlaubt = false;
  let headers = request.headers || [];
  for (let i = 0; i < headers.length; i++) {
    if (headers[i][0].toLowerCase() === "x-flurwache-control" && headers[i][1] === "1") erlaubt = true;
  }
  if (!erlaubt) {
    pauseAntwort(response, 403, {ok: false, error: "Bedienseite verwenden."});
    return;
  }
  let daten;
  try { daten = JSON.parse(request.body); } catch (e) {
    pauseAntwort(response, 400, {ok: false, error: "Ungueltige Eingabe."});
    return;
  }
  if (!daten || (daten.action !== "pause" && daten.action !== "resume")) {
    pauseAntwort(response, 400, {ok: false, error: "Unbekannte Aktion."});
    return;
  }
  if (!pauseGeladen || pauseAenderung) {
    pauseAntwort(response, 503, {ok: false, error: "Speicher belegt. Neu laden."});
    return;
  }
  if (pauseAlarmAktiv() || sendet) {
    pauseAntwort(response, 409, {ok: false, error: "Alarm oder Schaltung aktiv. In Pushover quittieren."});
    return;
  }
  let sekunden = 0;
  let sys = Shelly.getComponentStatus("sys");
  if (daten.action === "pause") {
    if (typeof sys.unixtime !== "number" || !(sys.unixtime > 0) || uhrzeitMinuten(sys.time) < 0) {
      pauseAntwort(response, 409, {ok: false, error: "Geraetezeit pruefen."});
      return;
    }
    if (typeof daten.until === "string") {
      let ziel = uhrzeitMinuten(daten.until);
      if (ziel < 0) {
        pauseAntwort(response, 400, {ok: false, error: "Uhrzeit im Format HH:MM eingeben."});
        return;
      }
      sekunden = ((ziel - uhrzeitMinuten(sys.time) + 1440) % 1440) * 60 - (sys.unixtime % 60);
      if (sekunden <= 0) sekunden += 86400;
    } else {
      if (typeof daten.minutes !== "number" ||
          Math.floor(daten.minutes) !== daten.minutes || daten.minutes < 1 || daten.minutes > 1440) {
        pauseAntwort(response, 400, {ok: false, error: "Ganze Minuten zwischen 1 und 1440 eingeben."});
        return;
      }
      sekunden = daten.minutes * 60;
    }
  }
  let altUnix = pauseBisUnix;
  let altLaufzeit = pauseBisLaufzeit;
  let altRuhe = ruheSeit;
  let altFertig = fertig;
  let altBewegung = bewegung;
  let altBewegungszeit = letzteBewegung;
  pauseAenderung = true;
  pauseBisUnix = sekunden > 0 ? sys.unixtime + sekunden : 0;
  pauseBisLaufzeit = sekunden > 0 ? jetzt() + sekunden : null;
  ruheSeit = null;
  fertig = false;
  Shelly.call("KVS.Set", {key: PAUSE_SPEICHER, value: {until: pauseBisUnix}}, function(result, errorCode) {
    pauseAenderung = false;
    if (errorCode !== 0) {
      pauseBisUnix = altUnix;
      pauseBisLaufzeit = altLaufzeit;
      let neuBewegt = nachPauseZaehlen && letzteBewegung !== altBewegungszeit;
      ruheSeit = nachPauseZaehlen ? (neuBewegt ? letzteBewegung : altRuhe) : (bewegung === altBewegung ? altRuhe : null);
      fertig = neuBewegt ? false : altFertig;
      if (nachPauseZaehlen && (pauseLaeuft() || zeitStatus !== 1)) ruheSeit = null;
      if (!nachPauseZaehlen && bewegung !== altBewegung && bewegung === 0 && !pauseLaeuft() && zeitStatus === 1) ruheSeit = jetzt();
      pauseAntwort(response, 503, {ok: false, error: "Speicherfehler. Status pruefen."});
      print("[PAUSE] Speicherfehler. Alter Zustand gilt.");
      return;
    }
    if (sekunden > 0) print("[PAUSE] Gespeichert. Restzeit:", Math.ceil(sekunden / 60), "Minuten.");
    else pauseTimerNeu("Pause manuell beendet.", altUnix > 0);
    pauseAntwort(response, 200, pauseStatus());
  });
}

function pauseStarten() {
  try {
    pausePfad = HTTPServer.registerEndpoint("flurwache", pauseBedienen);
    print("[PAUSE] Smartphone-Bedienseite:", pausePfad);
  } catch (e) { print("[PAUSE] HTTPServer pruefen."); }
  pauseLaden();
}

function jetzt() {
  return Shelly.getComponentStatus("sys").uptime;
}

function uhrzeitMinuten(text) {
  if (typeof text !== "string" || text.length !== 5 || text.at(2) !== 58) return -1;
  for (let i = 0; i < 5; i++) {
    if (i !== 2 && (text.at(i) < 48 || text.at(i) > 57)) return -1;
  }
  let stunde = Number(text.slice(0, 2));
  let minute = Number(text.slice(3, 5));
  if (stunde > 23 || minute > 59) return -1;
  return stunde * 60 + minute;
}

function zeitfensterPruefen() {
  let neu = 1;
  let kennung = 0;
  if (ZEITFENSTER_NUTZEN) {
    let sys = Shelly.getComponentStatus("sys");
    let minute = uhrzeitMinuten(sys.time);
    if (minute < 0 || typeof sys.unixtime !== "number" || !(sys.unixtime > 0)) {
      neu = -1;
    } else {
      let von = uhrzeitMinuten(AKTIV_VON);
      let bis = uhrzeitMinuten(AKTIV_BIS);
      let aktiv = von < bis ? minute >= von && minute < bis : minute >= von || minute < bis;
      neu = aktiv ? 1 : 0;
      // Erkennt auch einen neuen Tag nach einer groesseren Uhrzeitkorrektur.
      kennung = Math.floor(sys.unixtime / 60) - ((minute - von + 1440) % 1440);
    }
  }
  if (neu === zeitStatus && (neu !== 1 || kennung === zeitfensterKennung)) return;
  zeitStatus = neu;
  zeitfensterKennung = neu === 1 ? kennung : null;
  ruheSeit = null;
  fertig = false;
  if (neu === 1) {
    print("[ZEITFENSTER] Ueberwachung aktiv.");
    if ((bewegung === 0 || nachPauseZaehlen) && !pauseLaeuft()) {
      ruheSeit = jetzt();
      print("[ZEITFENSTER] Volle Wartezeit beginnt jetzt neu.");
    }
  } else if (neu === 0) {
    print("[ZEITFENSTER] Ruhepause. Keine neuen Alarme.");
  } else {
    print("[ZEITFENSTER] Keine neuen Alarme. Uhr pruefen.");
  }
  if (neu !== 1 && alarmStufe !== 0) {
    print("[ZEITFENSTER] Alarmkette laeuft weiter.");
  }
}

function httpAntwort(result, errorCode) {
  if (errorCode !== 0 || !result || result.code !== 200) return null;
  try {
    let daten = JSON.parse(result.body);
    if (daten && daten.status === 1) return daten;
  } catch (e) {
    return null;
  }
  return null;
}

function gueltigerSchluessel(wert) {
  if (typeof wert !== "string" || wert.length !== 30) return false;
  for (let i = 0; i < wert.length; i++) {
    let c = wert.at(i);
    if (!((c >= 48 && c <= 57) || (c >= 65 && c <= 90) ||
          (c >= 97 && c <= 122))) return false;
  }
  return true;
}

function zweiStellen(wert) {
  return wert < 10 ? "0" + wert : "" + wert;
}

function quittierzeitText(unixzeit) {
  if (typeof unixzeit !== "number" || !(unixzeit > 0)) {
    return "von Pushover nicht uebermittelt";
  }
  try {
    let datum = new Date(unixzeit * 1000);
    let offset = -datum.getTimezoneOffset();
    let betrag = Math.abs(offset);
    return zweiStellen(datum.getDate()) + "." +
      zweiStellen(datum.getMonth() + 1) + "." + datum.getFullYear() + " " +
      zweiStellen(datum.getHours()) + ":" + zweiStellen(datum.getMinutes()) + ":" +
      zweiStellen(datum.getSeconds()) + " UTC" + (offset < 0 ? "-" : "+") +
      zweiStellen(Math.floor(betrag / 60)) + ":" + zweiStellen(betrag % 60);
  } catch (e) {
    // Eine fehlende Datumsfunktion darf die Alarmkette nicht abbrechen.
    return "Unixzeit " + unixzeit + " (UTC-Sekunden seit 01.01.1970)";
  }
}

function quittierungDetails(antwort) {
  let wer = "von Pushover nicht uebermittelt";
  if (antwort.acknowledged_by === PUSHOVER_USER_KEY) wer = "Klaus";
  else if (antwort.acknowledged_by === PUSHOVER_FREUND_KEY) wer = "dein Kumpel";
  else if (typeof antwort.acknowledged_by === "string" && antwort.acknowledged_by !== "") {
    wer = "anderer Empfaenger"; // Niemals den User Key ins Log schreiben.
  }
  let geraet = "von Pushover nicht uebermittelt";
  if (typeof antwort.acknowledged_by_device === "string" &&
      antwort.acknowledged_by_device !== "") {
    geraet = antwort.acknowledged_by_device.slice(0, 25);
  }
  print("[QUITTIERUNG] Bestaetigt durch:", wer);
  print("[QUITTIERUNG] Geraet:", geraet);
  print("[QUITTIERUNG] Tatsaechlicher Zeitpunkt:", quittierzeitText(antwort.acknowledged_at));
}

function neuerZyklus() {
  fertig = false;
  // Ein bereits laufender Alarm wird durch Bewegung nicht quittiert.
}

function nachEigenerQuittierung() {
  // Ab der bestaetigten eigenen Quittierung beginnt ein volles neues Intervall.
  // Der Zeitpunkt des Empfangs ist massgeblich, nicht eine ungesicherte Geraeteuhr.
  zeitfensterPruefen();
  fertig = false;
  ruheSeit = null;
  if (zeitStatus === 1 && (bewegung === 0 || nachPauseZaehlen) && !pauseLaeuft()) {
    ruheSeit = jetzt();
    print("[NEUSTART] Eigene Quittierung bestaetigt. Neue volle Wartezeit:", INAKTIV_MINUTEN, "Minuten.");
  } else if (zeitStatus !== 1) {
    print("[NEUSTART] Quittiert. Warte auf Aktivzeit.");
  } else {
    print("[NEUSTART] Quittiert. Warte auf Ruhe.");
  }
}

// Der Schaltausgang wird mit dem ersten Alarm eingeschaltet, nicht beim Skriptstart.
function sireneAnfordern(an) {
  if (!SIRENE_NUTZEN || (!an && !sireneBeauftragt)) return;
  if (an) sireneBeauftragt = true;
  sireneZiel = an;
  sireneVersuchAb = jetzt();
  print("[SIRENE] Schaltausgang 0:", an ? "Einschalten angefordert." : "Ausschalten nach Quittierung angefordert.");
  sirenePruefen();
}

function sirenePruefen() {
  if (sireneZiel === null || sireneSchaltet || jetzt() < sireneVersuchAb) return;
  let ziel = sireneZiel;
  sireneSchaltet = true;
  Shelly.call("Switch.Set", {id: 0, on: ziel}, function(result, errorCode) {
    sireneSchaltet = false;
    if (errorCode === 0) {
      print("[SIRENE] Schaltbefehl bestaetigt:", ziel ? "EIN. Bleibt bis zur Quittierung an." : "AUS.");
      if (sireneZiel === ziel) {
        sireneZiel = null;
        if (!ziel) sireneBeauftragt = false;
      }
    } else {
      print("[SIRENE] Schaltbefehl fehlgeschlagen. RPC-Code:", errorCode, "Erneuter Versuch in 10 Sekunden.");
      if (sireneZiel === ziel) sireneVersuchAb = jetzt() + 10;
    }
  });
}

function wiederholungAbbrechen() {
  if (abbruchReceipt === "" || jetzt() < abbruchAb) return false;
  sendet = true;
  let kennung = abbruchReceipt;
  abbruchVersuche += 1;
  Shelly.call("HTTP.POST", {
    url: "https://api.pushover.net/1/receipts/" + kennung + "/cancel.json",
    content_type: "application/json", timeout: 15,
    body: JSON.stringify({token: PUSHOVER_APP_TOKEN})
  }, function(result, errorCode) {
    sendet = false;
    if (abbruchReceipt !== kennung) return;
    if (httpAntwort(result, errorCode) !== null) {
      print("[PUSHOVER] Anderer Alarm gestoppt, nicht quittiert.");
      abbruchReceipt = "";
    } else if (abbruchVersuche >= 3) {
      print("[PUSHOVER] Weitere Wiederholungen moeglich.");
      abbruchReceipt = "";
    } else abbruchAb = jetzt() + 10;
  });
  return true;
}

function quittiertBeenden(eigen, antwort) {
  quittierungDetails(antwort);
  let andere = eigen ? (alarmStufe === 2 ? receipt : "") : eigeneReceipt;
  if (gueltigerSchluessel(andere)) {
    abbruchReceipt = andere;
    abbruchVersuche = 0;
    abbruchAb = jetzt();
  }
  print(eigen ? "Du hast quittiert. Alarmkette beendet." :
    "Dein Kumpel hat quittiert: Kontaktaufnahme uebernommen.");
  alarmStufe = 0;
  receipt = "";
  eigeneReceipt = "";
  sireneAnfordern(false);
  if (eigen) nachEigenerQuittierung();
}

function eigeneQuittierungNachholen() {
  let kennung = eigeneReceipt;
  sendet = true;
  Shelly.call("HTTP.GET", {
    url: "https://api.pushover.net/1/receipts/" + kennung + ".json?token=" + PUSHOVER_APP_TOKEN,
    timeout: 15
  }, function(result, errorCode) {
    sendet = false;
    if (eigeneReceipt !== kennung) return;
    let antwort = httpAntwort(result, errorCode);
    if (antwort !== null && antwort.acknowledged === 1) {
      print("[QUITTIERUNG] Deine nachtraegliche Quittierung wurde erkannt.");
      quittiertBeenden(true, antwort);
    } else if ((antwort !== null && antwort.expired === 1) || jetzt() >= eigeneGueltigBis + 30) {
      eigeneReceipt = "";
      print("[QUITTIERUNG] Nachfrist abgelaufen. Ohne Quittierung Sirene manuell ausschalten.");
    } else {
      eigeneAbfrageAb = jetzt() + POLL_SEKUNDEN;
      if (antwort === null) print("[QUITTIERUNG] Nachabfrage fehlgeschlagen. Sirene unveraendert.");
    }
  });
}

function fristMinuten() {
  return alarmStufe === 1 ? QUITTIER_MINUTEN : FREUND_QUITTIER_MINUTEN;
}

function stufeStarten(stufe, grund) {
  alarmStufe = stufe;
  eskalationsGrund = grund;
  angenommen = false;
  receipt = "";
  versuche = 0;
  naechsterVersuch = jetzt();
  quittFrist = jetzt() + fristMinuten() * 60;
  print("Alarmstufe", alarmStufe, "gestartet.");
  if (stufe === 1) sireneAnfordern(true);
}

function offenBeenden(grund) {
  print("Alarmstufe", alarmStufe, ":", grund);
  if (alarmStufe === 1) {
    if (SIRENE_NUTZEN) {
      eigeneReceipt = receipt;
      eigeneAbfrageAb = jetzt() + POLL_SEKUNDEN;
    }
    stufeStarten(2, grund);
  } else {
    print("Stufe 2 offen. Keine weitere Stufe.");
    if (sireneBeauftragt) print("[SIRENE] Keine Quittierung. Sirene bleibt an; nach Ablauf beider Nachrichten manuell ausschalten.");
    alarmStufe = 0;
    receipt = "";
  }
}

function bewegungswert(daten) {
  // BTHome v2; Bytezugriff mit Shellys String.at().
  if (typeof daten !== "string" || daten.length < 1) return null;
  let info = daten.at(0);
  if ((info >> 5) !== 2) return null;
  if ((info & 1) !== 0) {
    if (!verschluesseltGemeldet) {
      print("STOPP: Sensor sendet verschluesselt. Schluessel/Entschluesselung fehlt.");
      verschluesseltGemeldet = true;
      neuerZyklus();
      bewegung = -1;
      ruheSeit = null;
    }
    return null;
  }
  let i = 1;
  while (i < daten.length) {
    let id = daten.at(i);
    i += 1;
    // Nach den numerisch sortierten Motion-Daten muss nichts gelesen werden.
    if (id === 0x21) {
      if (i >= daten.length) return null;
      let wert = daten.at(i);
      if (wert === 0 || wert === 1) return wert;
      return null;
    }
    let laenge = 0;
    if (id === 0x00 || id === 0x01) laenge = 1; // Paket-ID, Batterie
    else if (id === 0x05) laenge = 3; // Helligkeit
    else return null; // Unbekanntes Feld: nicht versehentlich als Motion lesen
    if (i + laenge > daten.length) return null;
    i += laenge;
  }
  return null;
}

function empfangen(event, result) {
  if (event !== BLE.Scanner.SCAN_RESULT || !result || !result.addr) return;
  if (result.addr.toLowerCase() !== SENSOR_MAC) return;
  if (!result.service_data) return;
  let daten = result.service_data["fcd2"];
  let wert = bewegungswert(daten);
  if (wert === null) return;
  verschluesseltGemeldet = false;
  zeitfensterPruefen();

  // Packet ID 0x00 is the first BTHome object when present (sorted IDs).
  let paket = daten.length >= 3 && daten.at(1) === 0 ? daten.at(2) : -1;
  let neu = paket < 0 || paket !== letztesPaket || bewegung !== wert;
  letztesPaket = paket;
  if (wert === 1) {
    if (nachPauseZaehlen && !neu) return;
    if (neu) letzteBewegung = jetzt();
    if (bewegung !== 1 || nachPauseZaehlen) {
      neuerZyklus();
      print("Bewegung im Flur. Wartezeit zurueckgesetzt. RSSI:", result.rssi);
    }
    bewegung = 1;
    ruheSeit = nachPauseZaehlen && zeitStatus === 1 && !pauseLaeuft() ? jetzt() : null;
  } else {
    if (nachPauseZaehlen) {
      if (bewegung !== 0) print("Keine Bewegung. Laufender Timer bleibt.");
      if (ruheSeit === null && !fertig && zeitStatus === 1 && !pauseLaeuft()) ruheSeit = jetzt();
      bewegung = 0;
      return;
    }
    if (bewegung !== 0) {
      neuerZyklus();
      if (zeitStatus === 1 && !pauseLaeuft()) {
        ruheSeit = jetzt();
        print("Keine Bewegung. Ab jetzt", INAKTIV_MINUTEN, "Minuten Wartezeit.");
      } else {
        ruheSeit = null;
        print("Keine Bewegung. Timer pausiert.");
      }
    }
    bewegung = 0;
  }
}

function nachrichtSenden() {
  sendet = true;
  versuche += 1;
  let empfaenger = alarmStufe === 1 ? PUSHOVER_USER_KEY : PUSHOVER_FREUND_KEY;
  let text = "Seit mindestens " + INAKTIV_MINUTEN +
    " Minuten meldet der Flursensor keine Bewegung. Bitte in Pushover quittieren.";
  if (alarmStufe === 2) {
    text = "Alarm bei Klaus: " + eskalationsGrund +
      " Bitte Klaus anrufen oder nach ihm sehen. Quittiere, wenn du die Kontaktaufnahme uebernimmst.";
  }
  let nachricht = {
    token: PUSHOVER_APP_TOKEN,
    user: empfaenger,
    priority: 2,
    retry: 60,
    // Eigene Quittierung bleibt bei Sirenenbetrieb auch nach Eskalation moeglich.
    expire: SIRENE_NUTZEN && alarmStufe === 1 ?
      Math.min(10800, (QUITTIER_MINUTEN + FREUND_QUITTIER_MINUTEN) * 60 + 60) : fristMinuten() * 60,
    title: alarmStufe === 1 ? "Flur: Bitte quittieren" : "Klaus: Bitte Kontakt aufnehmen",
    message: text
  };
  if (ALARM_TON !== "") nachricht.sound = ALARM_TON;
  if (alarmStufe === 2 && TELEFON_KLAUS !== "") {
    nachricht.url = "tel:" + TELEFON_KLAUS;
    nachricht.url_title = "Klaus jetzt anrufen";
  }
  print("Sende Pushover an", alarmStufe === 1 ? "dich." : "deinen Kumpel.", "Versuch", versuche);
  Shelly.call("HTTP.POST", {
    url: "https://api.pushover.net/1/messages.json",
    content_type: "application/json",
    timeout: 15,
    // Zertifikatspruefung bleibt aktiviert (eingebaute CA).
    body: JSON.stringify(nachricht)
  }, function(result, errorCode) {
    sendet = false;
    let antwort = httpAntwort(result, errorCode);
    if (antwort !== null) {
      angenommen = true;
      quittFrist = jetzt() + fristMinuten() * 60;
      if (alarmStufe === 1) eigeneGueltigBis = jetzt() + nachricht.expire;
      if (gueltigerSchluessel(antwort.receipt)) {
        receipt = antwort.receipt;
        abfrageAb = jetzt() + POLL_SEKUNDEN;
        print("Alarmstufe", alarmStufe, "gesendet - warte auf Quittierung.");
      } else {
        print("Alarm angenommen, aber Alarmkennung fehlt. Quittierungsstatus unbekannt.");
      }
      return;
    }
    let httpCode = result ? result.code : 0;
    print("Versand nicht bestaetigt. RPC-Code:", errorCode, "HTTP-Code:", httpCode);
    // Dauerhafte Eingabefehler nicht immer wieder an Pushover senden.
    let dauerhaft = errorCode === 0 && httpCode >= 400 && httpCode < 500 &&
      httpCode !== 408 && httpCode !== 429;
    if (dauerhaft || versuche >= MAX_VERSUCHE) {
      versuche = MAX_VERSUCHE;
      print("Versand unklar. Warte bis Fristende.");
    } else {
      naechsterVersuch = jetzt() + RETRY_SEKUNDEN;
      print("Neuer Versandversuch fruehestens in", RETRY_SEKUNDEN, "Sekunden.");
    }
  });
}

function quittierungPruefen() {
  let dieseReceipt = receipt;
  sendet = true;
  Shelly.call("HTTP.GET", {
    url: "https://api.pushover.net/1/receipts/" + dieseReceipt +
      ".json?token=" + PUSHOVER_APP_TOKEN,
    timeout: 15
  }, function(result, errorCode) {
    sendet = false;
    if (receipt !== dieseReceipt) return;
    let antwort = httpAntwort(result, errorCode);
    if (antwort !== null && antwort.acknowledged === 1) {
      quittiertBeenden(alarmStufe === 1, antwort);
      return;
    }
    if (antwort !== null && antwort.acknowledged === 0 && antwort.expired === 1) {
      offenBeenden(alarmStufe === 1 ?
        "Klaus hat innerhalb der Frist nicht quittiert." :
        "Dein Kumpel hat innerhalb der Frist nicht quittiert.");
      return;
    }
    // Die lokale Eskalationsfrist bleibt trotz laengerer eigener Pushover-Gueltigkeit bestehen.
    if (SIRENE_NUTZEN && alarmStufe === 1 && jetzt() >= quittFrist &&
        antwort !== null && antwort.acknowledged === 0) {
      offenBeenden("Klaus hat innerhalb der Frist nicht quittiert.");
      return;
    }
    let offen = antwort !== null && antwort.acknowledged === 0 && antwort.expired === 0;
    if (offen) {
      print("Alarmstufe", alarmStufe, "noch nicht quittiert.");
    } else {
      print("Quittierungsstatus unbekannt: Abfrage fehlgeschlagen.");
      if (jetzt() >= quittFrist) {
        offenBeenden("Quittierungsstatus unbekannt - technische Stoerung bei der Abfrage.");
        return;
      }
    }
    abfrageAb = jetzt() + POLL_SEKUNDEN;
    // Eine abschliessende Abfrage an der Frist statt erst danach.
    if (jetzt() < quittFrist && abfrageAb > quittFrist) abfrageAb = quittFrist;
  });
}

function pruefen() {
  zeitfensterPruefen();
  let pausiert = pausePruefen();
  // Lokale Schaltung und Wiederholungsversuche brauchen keine Internetverbindung.
  sirenePruefen();
  if (sendet) return;
  let zeit = jetzt();
  if (wiederholungAbbrechen()) return;
  let freundVersandFaellig = alarmStufe === 2 && !angenommen &&
    versuche < MAX_VERSUCHE && zeit >= naechsterVersuch && zeit < quittFrist;
  if (eigeneReceipt !== "" && zeit >= eigeneAbfrageAb && !freundVersandFaellig) {
    eigeneQuittierungNachholen();
    return;
  }
  // Eine laufende Alarmkette hat Vorrang vor einem neuen Ruhezeit-Alarm.
  if (alarmStufe !== 0) {
    if (receipt !== "") {
      if (zeit >= abfrageAb) quittierungPruefen();
    } else if (zeit >= quittFrist) {
      offenBeenden(angenommen ?
        "Quittierungsstatus unbekannt - die Alarmkennung fehlt." :
        "Alarmversand technisch fehlgeschlagen; keine Quittierung pruefbar.");
    } else if (!angenommen && versuche < MAX_VERSUCHE && zeit >= naechsterVersuch) {
      nachrichtSenden();
    }
    return;
  }
  // Keine neue Kette parallel zur noch quittierbaren eigenen Vorstufe.
  if (eigeneReceipt !== "") return;
  if (pausiert || zeitStatus !== 1 || (bewegung !== 0 && !nachPauseZaehlen) || ruheSeit === null || fertig) return;
  if (zeit - ruheSeit < INAKTIV_MINUTEN * 60) return;
  fertig = true;
  stufeStarten(1, "");
  nachrichtSenden();
}

function starten() {
  print("[VERSION] Flurwache 1.6.8; Bedienseite wird aus Flash gelesen.");
  if (typeof SIRENE_NUTZEN !== "boolean") {
    print("STOPP: SIRENE_NUTZEN muss true oder false sein.");
    return;
  }
  if (SIRENE_NUTZEN) print("[SIRENE] Ausgang 0 ab erstem Alarm EIN bis Quittierung.");
  if (typeof ZEITFENSTER_NUTZEN !== "boolean") {
    print("STOPP: ZEITFENSTER_NUTZEN muss true oder false sein.");
    return;
  }
  if (ZEITFENSTER_NUTZEN && (uhrzeitMinuten(AKTIV_VON) < 0 ||
      uhrzeitMinuten(AKTIV_BIS) < 0 || AKTIV_VON === AKTIV_BIS)) {
    print("STOPP: Zwei verschiedene Zeiten HH:MM eintragen.");
    return;
  }
  if (typeof INAKTIV_MINUTEN !== "number" || !(INAKTIV_MINUTEN > 0)) {
    print("STOPP: INAKTIV_MINUTEN muss eine positive Zahl sein.");
    return;
  }
  if (typeof QUITTIER_MINUTEN !== "number" || !(QUITTIER_MINUTEN >= 1) ||
      QUITTIER_MINUTEN > 180) {
    print("STOPP: QUITTIER_MINUTEN muss zwischen 1 und 180 liegen.");
    return;
  }
  if (typeof FREUND_QUITTIER_MINUTEN !== "number" || !(FREUND_QUITTIER_MINUTEN >= 1) ||
      FREUND_QUITTIER_MINUTEN > 180) {
    print("STOPP: FREUND_QUITTIER_MINUTEN muss zwischen 1 und 180 liegen.");
    return;
  }
  if (!gueltigerSchluessel(PUSHOVER_APP_TOKEN) || !gueltigerSchluessel(PUSHOVER_USER_KEY)) {
    print("STOPP: Pushover APP_TOKEN und USER_KEY eintragen (je 30 Zeichen).");
    return;
  }
  if (!gueltigerSchluessel(PUSHOVER_FREUND_KEY) || PUSHOVER_FREUND_KEY === PUSHOVER_USER_KEY) {
    print("STOPP: Freund-Key pruefen.");
    return;
  }
  BLE.Scanner.Subscribe(empfangen);
  let scan = BLE.Scanner.Start({
    duration_ms: BLE.Scanner.INFINITE_SCAN,
    active: false
  });
  if (!scan) {
    print("STOPP: Bluetooth-Scan fehlgeschlagen.");
    return;
  }
  pauseStarten();
  Timer.set(5000, true, pruefen);
  Timer.set(5000, true, statusAusgeben);
  print("Taegliche Aktivzeit:", ZEITFENSTER_NUTZEN ? AKTIV_VON + " bis " + AKTIV_BIS : "rund um die Uhr");
  print("Laufende Alarme gelten auch nachts.");
  zeitfensterPruefen();
  print("Flur-Test gestartet. Wartezeit:", INAKTIV_MINUTEN, "Minuten.");
  print("Quittierungsfrist:", QUITTIER_MINUTEN, "Minuten. Abfrage alle", POLL_SEKUNDEN, "Sekunden.");
  print("Stufe 2. Frist Kumpel:", FREUND_QUITTIER_MINUTEN, "Minuten.");
  print("Bitte einmal durch den Flur gehen.");
  print("Kaltstart wartet auf Ruhemeldung.");
  print("Alarmton:", ALARM_TON === "" ? "Standardton" : ALARM_TON);
  print("Anruf-Link fuer deinen Kumpel:", TELEFON_KLAUS === "" ? "aus" : "aktiv");
  print("Quittierungszeit in Ortszeit.");
}

// ============== ZUSAETZLICHE STATUSANZEIGE ==============
// Restzeiten alle 60 Sekunden; Zustandswechsel beim naechsten 5-Sekunden-Takt.
let letzterLogZustand = "";
let naechstesStatusLog = 0;

function restzeitText(sekunden) {
  let rest = Math.max(0, Math.ceil(sekunden));
  return Math.floor(rest / 60) + " Min " + (rest % 60) + " Sek";
}

function statusAusgeben() {
  zeitfensterPruefen();
  let zeit = jetzt();
  let zustand = "";
  let text = "";
  if (alarmStufe !== 0) {
    let wer = alarmStufe === 1 ? "du" : "dein Kumpel";
    if (!angenommen) {
      zustand = "VERSAND" + alarmStufe;
      text = "Alarmstufe " + alarmStufe + ": Empfaenger " + wer +
        ". Versand offen. Versuche: " + versuche +
        ". Rest: " + restzeitText(quittFrist - zeit);
    } else if (receipt === "") {
      zustand = "UNBEKANNT" + alarmStufe;
      text = "Alarmstufe " + alarmStufe + ": Alarmkennung fehlt. Quittierung unbekannt." +
        " Rest bis zur Entscheidung: " + restzeitText(quittFrist - zeit);
    } else {
      zustand = "QUITTIERUNG" + alarmStufe;
      text = "Alarmstufe " + alarmStufe + ": Warte auf Quittierung (" + wer +
        "). Verbleibend: " + restzeitText(quittFrist - zeit);
    }
  } else if (pauseLaeuft()) {
    zustand = "SCHLAFPAUSE";
    text = !pauseGeladen ? "Pausenstatus offen. Pausiert." :
      pauseAenderung ? "Speichere Pause..." :
      pauseBisLaufzeit === null ? "Schlafpause. Warte auf Uhrzeit." :
      "Schlafpause aktiv. Restzeit: " + restzeitText(pauseBisLaufzeit - zeit) + ". Danach volle Wartezeit neu.";
  } else if (zeitStatus === -1) {
    zustand = "UHRZEIT";
    text = "Neue Alarme pausiert. SNTP pruefen.";
  } else if (zeitStatus === 0) {
    zustand = "RUHEPAUSE";
    text = "Ruhepause. Aktiv von " + AKTIV_VON + " bis " + AKTIV_BIS + ". Kein Countdown fuer neue Alarme.";
  } else if (fertig) {
    zustand = "BEARBEITET";
    text = "Erledigt. Warte auf Bewegung.";
  } else if (nachPauseZaehlen && ruheSeit !== null) {
    zustand = "COUNTDOWN";
    text = "Timer nach Pause laeuft ohne neue Ruhemeldung. Verbleibend: " + restzeitText(INAKTIV_MINUTEN * 60 - (zeit - ruheSeit));
  } else if (bewegung === -1) {
    zustand = "SENSOR";
    text = "Warte auf Sensor. Kein Timer.";
  } else if (bewegung === 1) {
    zustand = "BEWEGUNG";
    text = "Bewegung. Warte auf Ruhemeldung.";

  } else if (ruheSeit !== null) {
    zustand = "COUNTDOWN";
    text = "Erster Alarm in: " +
      restzeitText(INAKTIV_MINUTEN * 60 - (zeit - ruheSeit));
  }
  if (zustand !== letzterLogZustand || zeit >= naechstesStatusLog) {
    print("[STATUS] " + text);
    letzterLogZustand = zustand;
    naechstesStatusLog = zeit + LOG_INTERVALL_SEKUNDEN;
  }
}

starten();
