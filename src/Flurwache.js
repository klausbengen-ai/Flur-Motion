// Shelly Plus Plug S / Shelly BLU Motion SBMO-003Z
// Zwei Alarmstufen mit jeweils eigener Pushover-Quittierung.
// Version 1.6.4 / 13.12.2026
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
let PAUSEN_START = "<!doctype html><meta charset=\"utf-8\"><meta name=\"viewport\" content=\"width=device-width,initial-scale=1\"><title>Flurwache</title><style>body{font:18px system-ui;margin:2em;color:#19343b}</style><h1>Schlaf- und Abwesenheitspause</h1><p id=\"load\">Bedienseite wird geladen. Noch kein Status bestätigt.</p><script>(async()=>{try{let p=[];for(let i=0;i<6;i++){let c=new AbortController(),t=setTimeout(()=>c.abort(),8000),r;try{r=await fetch(location.pathname+'?seite='+i,{cache:'no-store',signal:c.signal});if(!r.ok)throw Error();p.push(await r.text())}finally{clearTimeout(t)}}document.open();document.write(p.join(''));document.close()}catch(e){document.getElementById('load').textContent='Seite nicht geladen. Pausenstatus unbekannt. WLAN/VPN prüfen und Seite neu laden.'}})()</script>";
let PAUSEN_TEILE = ["<!doctype html><html lang=de><meta charset=utf-8><meta name=viewport content=\"width=device-width,initial-scale=1\"><title>Flurwache</title><style>*{box-sizing:border-box}body{margin:0;background:#f2f6f4;color:#203a32;font:16px/1.5 system-ui}main{max-width:440px;margin:auto;padding:24px 18px}header{display:flex;align-items:center;justify-content:space-between;margin:0 18px 20px}h1{font-size:26px;margin:0}header span{font-size:12px;color:#617369}section{background:#fff;border:1px solid #dce5df;border-radius:16px;padding:18px;margin-bottom:16px}h2,#state{font-size:20px;font-weight:600;margin:0 0 12px}.row{display:grid;grid-template-columns:1fr 1fr;gap:10px}button,input{width:100%;min-width:0;height:48px;border:1px solid #cbd9d1;border-radius:10px;padding:0 10px;font:inherit}input{background:#fff;color:inherit}button{background:#087567;color:#fff;border-color:#087567;font-size:15px}#refresh,#", "resume{background:#fff;color:#087567;margin-top:16px}button:disabled,#resume:disabled{background:#edf2ef;color:#8b9b91;border-color:#dce5df}label{display:block;font-size:13px;margin:18px 0 8px}#detail,#clock,.hint{font-size:13px;color:#617369}#clock{display:block;margin-top:8px}.hint{margin:8px 0 0}#message{font-size:14px;color:#087567}#message:empty{display:none}#message.error{color:#a1272b}input::-webkit-date-and-time-value{text-align:left}</style><main><header><h1>Flurwache</h1><span>1.6.4</span></header><section aria-live=polite><div id=state>Status unbekannt</div><div id=detail></div><small id=clock></small><div id=remaining></div><p id=message role=status></p><button id=refresh>Status aktualisieren</button></section><section><h2>Überwachung pausieren</h2><div class=row><button data-minutes=60>1 Stunde</button><button data-minutes=180>3 Stunden</button></div><label for=minutes>Eige", "ne Dauer · Minuten</label><div class=row><input id=minutes type=number min=1 max=1440 value=180><button id=custom>Pausieren</button></div><label for=until>Bis Uhrzeit am Shelly</label><div class=row><input id=until type=time aria-label=Endzeit><button id=untilBtn>Pausieren</button></div><p class=hint>Vergangene Uhrzeit gilt für morgen.</p><button id=resume>Pause beenden</button><p class=hint>Danach volle Wartezeit neu. Aktivzeiten gelten weiter. Laufende Alarme in Pushover quittieren.</p></section></main><script>\"use strict\";let e=!1,t=null;const n=e=>document.getElementById(e),i=location.pathname;function a(e,t=!1){n(\"message\").textContent=e,n(\"message\").className=t?\"error\":\"ok\"}function o(){const i=e||!t||!t.loaded||t.alarm_active||t.busy||!t.clock_valid;for(const e of document.querySelectorAll(\"button[data-minutes],#custom,#untilBtn\"))e.disabled=i;n(\"resume\").disabled=e||!t||!t.load", "ed||!t.paused,n(\"refresh\").disabled=e}function s(e){t=e,n(\"state\").textContent=e.loaded?e.paused?\"Flurwache pausiert\":e.alarm_active?\"Alarmkette läuft\":e.active_window?\"Überwachung aktiv\":\"Reguläre Nachtpause\":\"Status noch unbestätigt\",n(\"detail\").textContent=e.paused&&e.until_unix?\"Bis \"+new Date(1e3*e.until_unix).toLocaleString(\"de-DE\")+\" (Handyzeit)\":e.alarm_active?\"Alarm bitte in Pushover quittieren.\":\"Wartezeit nach der Pause: \"+e.idle_minutes+\" Minuten.\",n(\"remaining\").textContent=e.paused&&null!==e.remaining_seconds?\"Verbleibend: \"+Math.ceil(e.remaining_seconds/60)+\" Minuten\":\"\",n(\"clock\").textContent=\"Shelly: \"+(e.device_time||\"nicht synchronisiert\")+\" · Aktivzeit: \"+e.schedule,o()}async function u(e){const t=new AbortController,n=setTimeout(()=>t.abort(),1e4);try{const n=await fetch(i+(e?\"\":\"?status=1\"),{method:e?\"POST\":\"GET\",headers:e?{\"Content-Type\":\"application/json\",\"X-", "Flurwache-Control\":\"1\"}:{},body:e?JSON.stringify(e):void 0,cache:\"no-store\",signal:t.signal}),a=await n.json();if(!n.ok||!a.ok)throw Error(a.error||\"Aktion nicht bestätigt.\");return a}finally{clearTimeout(n)}}async function refresh(){if(!e){e=!0,o();try{s(await u())}catch(e){t=null,n(\"state\").textContent=\"Verbindung fehlt - Status unbekannt\",a(\"Keine Verbindung. WLAN oder VPN prüfen.\",!0)}finally{e=!1,o()}}}async function c(n){if(!e){e=!0,o(),a(\"Wird gespeichert …\");try{const e=await u(n);s(e),a(\"resume\"===n.action?\"Pause beendet. Die Aktivzeiten gelten weiter.\":\"Pause gespeichert bis \"+new Date(1e3*e.until_unix).toLocaleString(\"de-DE\")+\".\")}catch(e){t=null,a(\"Nicht bestätigt: \"+e.message+\" Status neu laden.\",!0)}finally{e=!1,o()}}}for(const e of document.querySelectorAll(\"[data-minutes]\"))e.onclick=()=>c({action:\"pause\",minutes:Number(e.dataset.minutes)});n(\"custom\").onclick=()=>c(", "{action:\"pause\",minutes:Number(n(\"minutes\").value)}),n(\"untilBtn\").onclick=()=>c({action:\"pause\",until:n(\"until\").value}),n(\"resume\").onclick=()=>c({action:\"resume\"}),n(\"refresh\").onclick=refresh,o(),refresh(),setInterval(refresh,1e4);</script></html>\n"];

function pauseLaeuft() {
  return !pauseGeladen || pauseAenderung || pauseBisUnix > 0;
}

function pauseTimerNeu(grund) {
  ruheSeit = null;
  fertig = false;
  if (!pauseLaeuft() && zeitStatus === 1 && bewegung === 0) ruheSeit = jetzt();
  print("[PAUSE]", grund, "Volle Wartezeit:", INAKTIV_MINUTEN, "Minuten, sobald Aktivzeit und Ruhezustand vorliegen.");
}

function pauseLaden() {
  if (pauseGeladen || pauseLiest || jetzt() < pauseLadenAb) return;
  pauseLiest = true;
  Shelly.call("KVS.Get", {key: PAUSE_SPEICHER}, function(result, errorCode) {
    pauseLiest = false;
    if (errorCode !== 0 && errorCode !== -105) {
      pauseLadenAb = jetzt() + 30;
      print("[PAUSE] Gespeicherter Zustand nicht lesbar. Neue Alarme pausiert; erneute Pruefung in 30 Sekunden.");
      return;
    }
    let wert = result && result.value;
    if (errorCode === 0 && (!wert || typeof wert.until !== "number" ||
        wert.until - wert.until !== 0 || wert.until < 0)) {
      pauseLadenAb = jetzt() + 30;
      print("[PAUSE] Gespeicherter Wert ungueltig. Neue Alarme pausiert; KVS-Zustand pruefen.");
      return;
    }
    pauseGeladen = true;
    pauseBisUnix = errorCode === 0 ? wert.until : 0;
    pauseBisLaufzeit = null;
    if (pauseBisUnix > 0) print("[PAUSE] Gespeicherte Pause wiederhergestellt. Warte ggf. auf die Geraetezeit.");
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
  pauseTimerNeu("Pause automatisch beendet.");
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
  return {ok: true, loaded: pauseGeladen, busy: pauseAenderung || sendet,
    paused: pauseBisUnix > 0, until_unix: pauseBisUnix, remaining_seconds: rest,
    clock_valid: typeof sys.unixtime === "number" && sys.unixtime > 0 && uhrzeitMinuten(sys.time) >= 0,
    device_time: sys.time, active_window: zeitStatus === 1,
    alarm_active: pauseAlarmAktiv(),
    idle_minutes: INAKTIV_MINUTEN,
    schedule: ZEITFENSTER_NUTZEN ? AKTIV_VON + "-" + AKTIV_BIS : "rund um die Uhr"};
}

function pauseAntwort(response, code, daten) {
  response.code = code;
  response.headers = [["Content-Type", "application/json; charset=utf-8"], ["Cache-Control", "no-store"]];
  response.body = JSON.stringify(daten);
  response.send();
}

function pauseBedienen(request, response) {
  if (request.method === "GET") {
    if (request.query === "status=1") {
      pauseAntwort(response, 200, pauseStatus());
    } else {
      let seite = PAUSEN_START;
      let typ = "text/html; charset=utf-8";
      if (request.query && request.query.indexOf("seite=") === 0) {
        seite = null;
        for (let i = 0; i < PAUSEN_TEILE.length; i++) {
          if (request.query === "seite=" + i) seite = PAUSEN_TEILE[i];
        }
        if (seite === null) {
          pauseAntwort(response, 404, {ok: false, error: "Seitenteil nicht gefunden."});
          return;
        }
        typ = "text/plain; charset=utf-8";
      }
      response.code = 200;
      response.headers = [["Content-Type", typ],
        ["Cache-Control", "no-store"], ["X-Frame-Options", "DENY"]];
      response.body = seite;
      response.send();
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
    pauseAntwort(response, 403, {ok: false, error: "Bitte die Flurwache-Bedienseite verwenden."});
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
    pauseAntwort(response, 503, {ok: false, error: "Pausenspeicher noch nicht bereit. Status erneut pruefen."});
    return;
  }
  if (pauseAlarmAktiv() || sendet) {
    pauseAntwort(response, 409, {ok: false, error: "Alarm oder Schaltvorgang laeuft. Zuerst in Pushover quittieren; Pause ersetzt keine Quittierung."});
    return;
  }
  let sekunden = 0;
  let sys = Shelly.getComponentStatus("sys");
  if (daten.action === "pause") {
    if (typeof sys.unixtime !== "number" || !(sys.unixtime > 0) || uhrzeitMinuten(sys.time) < 0) {
      pauseAntwort(response, 409, {ok: false, error: "Geraetezeit nicht synchronisiert. Uhrzeit/SNTP pruefen."});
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
      ruheSeit = bewegung === altBewegung ? altRuhe : null;
      fertig = altFertig;
      if (bewegung !== altBewegung && bewegung === 0 && !pauseLaeuft() && zeitStatus === 1) ruheSeit = jetzt();
      pauseAntwort(response, 503, {ok: false, error: "Pause nicht gespeichert. Vorheriger Zustand gilt; Status pruefen."});
      print("[PAUSE] Speichern fehlgeschlagen. Vorheriger Zustand wiederhergestellt.");
      return;
    }
    if (sekunden > 0) print("[PAUSE] Gespeichert. Restzeit:", Math.ceil(sekunden / 60), "Minuten. Kein neuer Alarm waehrend der Pause.");
    else pauseTimerNeu("Pause manuell beendet.");
    pauseAntwort(response, 200, pauseStatus());
  });
}

function pauseStarten() {
  try {
    pausePfad = HTTPServer.registerEndpoint("flurwache", pauseBedienen);
    print("[PAUSE] Smartphone-Bedienseite:", pausePfad);
  } catch (e) { print("[PAUSE] Bedienseite nicht verfuegbar. Firmware/HTTPServer pruefen."); }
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
    if (bewegung === 0 && !pauseLaeuft()) {
      ruheSeit = jetzt();
      print("[ZEITFENSTER] Sensorstatus keine Bewegung: volle Wartezeit beginnt jetzt neu.");
    }
  } else if (neu === 0) {
    print("[ZEITFENSTER] Ruhepause. Keine neuen Alarme bis zur naechsten Aktivzeit.");
  } else {
    print("[ZEITFENSTER] Geraetezeit unklar. Keine neuen Alarme; Uhrzeit/SNTP pruefen.");
  }
  if (neu !== 1 && alarmStufe !== 0) {
    print("[ZEITFENSTER] Bereits laufende Alarmkette wird bis zum Abschluss weitergefuehrt.");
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
  if (zeitStatus === 1 && bewegung === 0 && !pauseLaeuft()) {
    ruheSeit = jetzt();
    print("[NEUSTART] Eigene Quittierung bestaetigt. Neue volle Wartezeit:", INAKTIV_MINUTEN, "Minuten.");
  } else if (zeitStatus !== 1) {
    print("[NEUSTART] Eigene Quittierung bestaetigt. Countdown pausiert bis zur naechsten gueltigen Aktivzeit.");
  } else {
    print("[NEUSTART] Eigene Quittierung bestaetigt. Warte auf auswertbare Meldung 'keine Bewegung'.");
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
      print("[PUSHOVER] Wiederholungen des anderen Alarms beendet. Dies ist keine Quittierung.");
      abbruchReceipt = "";
    } else if (abbruchVersuche >= 3) {
      print("[PUSHOVER] Abbruch der anderen Wiederholungen nicht bestaetigt. Diese koennen bis zum Ablauf weiterlaufen.");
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
      print("[QUITTIERUNG] Deine verlaengerte Nachricht ist abgelaufen. Sirene bleibt ohne andere Quittierung an; ggf. manuell ausschalten.");
    } else {
      eigeneAbfrageAb = jetzt() + POLL_SEKUNDEN;
      if (antwort === null) print("[QUITTIERUNG] Nachtraegliche eigene Abfrage fehlgeschlagen; Sirene bleibt unveraendert.");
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
    print("Zweite Alarmstufe bleibt ungeklaert. Keine weitere automatische Alarmstufe.");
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
  let wert = bewegungswert(result.service_data["fcd2"]);
  if (wert === null) return;
  verschluesseltGemeldet = false;
  zeitfensterPruefen();

  if (wert === 1) {
    if (bewegung !== 1) {
      neuerZyklus();
      print("Bewegung im Flur. Wartezeit zurueckgesetzt. RSSI:", result.rssi);
    }
    bewegung = 1;
    ruheSeit = null;
  } else {
    if (bewegung !== 0) {
      neuerZyklus();
      if (zeitStatus === 1 && !pauseLaeuft()) {
        ruheSeit = jetzt();
        print("Keine Bewegung. Ab jetzt", INAKTIV_MINUTEN, "Minuten Wartezeit.");
      } else {
        ruheSeit = null;
        print("Keine Bewegung. Countdown pausiert: Schlafpause, ausserhalb der Aktivzeit oder Uhrzeit unklar.");
      }
    }
    bewegung = 0;
    // Weitere Ruhe-Telegramme duerfen den Countdown NICHT neu starten.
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
      print("Versandversuche beendet, keine Annahme bestaetigt. Warte bis zum Fristende.");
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
  if (pausiert || zeitStatus !== 1 || bewegung !== 0 || ruheSeit === null || fertig) return;
  if (zeit - ruheSeit < INAKTIV_MINUTEN * 60) return;
  fertig = true;
  stufeStarten(1, "");
  nachrichtSenden();
}

function starten() {
  if (typeof SIRENE_NUTZEN !== "boolean") {
    print("STOPP: SIRENE_NUTZEN muss true oder false sein.");
    return;
  }
  if (SIRENE_NUTZEN) print("[SIRENE] Aktiv: lokaler Ausgang 0 mit erstem Alarm EIN, bei eigener oder Kumpel-Quittierung AUS. Ohne Quittierung bleibt er an.");
  if (typeof ZEITFENSTER_NUTZEN !== "boolean") {
    print("STOPP: ZEITFENSTER_NUTZEN muss true oder false sein.");
    return;
  }
  if (ZEITFENSTER_NUTZEN && (uhrzeitMinuten(AKTIV_VON) < 0 ||
      uhrzeitMinuten(AKTIV_BIS) < 0 || AKTIV_VON === AKTIV_BIS)) {
    print("STOPP: Verschiedene Aktivzeiten im Format HH:MM eintragen. Fuer 24 Stunden Zeitfenster ausschalten.");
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
    print("STOPP: Eigenen User Key des Kumpels als zweiten Empfaenger eintragen.");
    return;
  }
  BLE.Scanner.Subscribe(empfangen);
  let scan = BLE.Scanner.Start({
    duration_ms: BLE.Scanner.INFINITE_SCAN,
    active: false
  });
  if (!scan) {
    print("STOPP: Bluetooth-Scan konnte nicht gestartet werden. Bluetooth pruefen.");
    return;
  }
  pauseStarten();
  Timer.set(5000, true, pruefen);
  Timer.set(5000, true, statusAusgeben);
  print("Taegliche Aktivzeit:", ZEITFENSTER_NUTZEN ? AKTIV_VON + " bis " + AKTIV_BIS : "rund um die Uhr");
  print("Laufende Alarmketten werden auch nach Ende der Aktivzeit weitergefuehrt.");
  zeitfensterPruefen();
  print("Flur-Test gestartet. Wartezeit:", INAKTIV_MINUTEN, "Minuten.");
  print("Quittierungsfrist:", QUITTIER_MINUTEN, "Minuten. Abfrage alle", POLL_SEKUNDEN, "Sekunden.");
  print("Zweite Alarmstufe aktiv. Quittierungsfrist fuer deinen Kumpel:", FREUND_QUITTIER_MINUTEN, "Minuten.");
  print("Bitte einmal am Sensor vorbeigehen, dann den Flur verlassen.");
  print("Countdown startet nach der auswertbaren Meldung 'keine Bewegung'.");
  print("Alarmton:", ALARM_TON === "" ? "Standardton" : ALARM_TON);
  print("Anruf-Link fuer deinen Kumpel:", TELEFON_KLAUS === "" ? "aus" : "aktiv");
  print("Quittierungszeit wird in der eingestellten Geraetezeitzone protokolliert.");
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
        ". Pushover-Annahme noch nicht bestaetigt. Versandversuche: " + versuche +
        ". Rest bis zur technischen Frist: " + restzeitText(quittFrist - zeit);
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
    text = !pauseGeladen ? "Pausenstatus noch nicht geladen. Neue Alarme pausiert." :
      pauseAenderung ? "Pausenaenderung wird gespeichert. Noch keine Bestaetigung." :
      pauseBisLaufzeit === null ? "Gespeicherte Schlafpause. Warte auf gueltige Geraetezeit." :
      "Schlafpause aktiv. Restzeit: " + restzeitText(pauseBisLaufzeit - zeit) + ". Danach volle Wartezeit neu.";
  } else if (zeitStatus === -1) {
    zustand = "UHRZEIT";
    text = "Uhrzeit nicht synchronisiert. Neue Alarme pausiert; Geraetezeit/SNTP pruefen.";
  } else if (zeitStatus === 0) {
    zustand = "RUHEPAUSE";
    text = "Ruhepause. Aktiv von " + AKTIV_VON + " bis " + AKTIV_BIS + ". Kein Countdown fuer neue Alarme.";
  } else if (bewegung === -1) {
    zustand = "SENSOR";
    text = "Warte auf auswertbare Sensormeldung. Noch kein Inaktivitaets-Timer gestartet.";
  } else if (bewegung === 1) {
    zustand = "BEWEGUNG";
    text = "Letzter Sensorstatus: Bewegung erkannt. Countdown beginnt nach Meldung 'keine Bewegung'.";
  } else if (fertig) {
    zustand = "BEARBEITET";
    text = "Ruhephase bereits bearbeitet. Kein weiterer Alarm bis zur naechsten Bewegung.";
  } else if (ruheSeit !== null) {
    zustand = "COUNTDOWN";
    text = "Timer bis zur ersten Push-Nachricht laeuft. Verbleibend: " +
      restzeitText(INAKTIV_MINUTEN * 60 - (zeit - ruheSeit));
  }
  if (zustand !== letzterLogZustand || zeit >= naechstesStatusLog) {
    print("[STATUS] " + text);
    letzterLogZustand = zustand;
    naechstesStatusLog = zeit + LOG_INTERVALL_SEKUNDEN;
  }
}

starten();
