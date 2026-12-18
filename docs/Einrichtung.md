# Flurwache – die HTML-Anwendung für deine Shelly-Alarmkette

Stand 18.12.2026 · Version 1.6.8

Die Nachtpause zeigt jetzt die Zeit bis zur nächsten Aktivzeit nach der lokalen
Shelly-Uhr. Bei einer Zeitumstellung kann sich die Anzeige beim Uhrwechsel um
eine Stunde korrigieren. Eine manuelle Pause hat Vorrang. „Für Dauer“ verwendet
die eingegebenen Minuten, „Bis Uhrzeit“ die Endzeit am Shelly. Die beiden
Eingabefelder haben gleich große Rahmen und feste Abstände zu den Tasten.

## Restzeit auf dem Handy · Version 1.6.8

Öffne im WLAN oder per VPN `http://<Shelly-IP>/script/<Skript-ID>/flurwache`.
Die grüne Karte zeigt die verbleibende Zeit bis zum ersten Alarm in Stunden, Minuten
und Sekunden. Bei 15 Minuten Wartezeit und Timerstart um 13:15 Uhr siehst du um
13:24 Uhr noch **00:06:00**, sofern sich im Flur nichts bewegt. Eine neue Meldung
kann den Termin ändern. Der Shelly entscheidet über den Alarm, auch bei geschlossenem
Browser. Die Anzeige zählt lokal jede Sekunde und fragt den Shelly alle fünf Sekunden
ab. Bei null wartet sie auf die Bestätigung des Gerätes. Prüftakt und Zustellung
können den tatsächlichen Alarm um einige Sekunden verschieben.

Während einer Schlafpause erscheint die verbleibende Pause. Nach ihrem Ende beginnt
innerhalb der Aktivzeit die volle Wartezeit. Ist vorher Nachtpause, fehlt noch eine
Sensormeldung, ist eine Alarmkette aktiv oder scheitert die Statusabfrage, gibt es
keinen verlässlichen neuen Alarmtermin. Die Seite erklärt den jeweiligen Zustand.

**Wenn die Bedienseite nicht lesbar war**, aktualisiere das vorhandene Skript mit
der neuen HTML und deiner bisherigen JSON. Der Link bleibt gleich. Beim Update
gehen laufende Timer und offene Alarmkennungen verloren. Erst laufende Alarme
abschließen. Nach dem Start die Version 1.6.8 und den Speicher am Gerät prüfen.
Beim normalen Kaltstart einmal durch den Flur gehen und die Ruhemeldung abwarten.

Die Handyseite steht jetzt als erste Zeile vor den Einstellungen. Geänderte
Zeilenenden oder eine andere Stellenzahl der Minuten verschieben sie nicht mehr.
Die erste Zeile vollständig übertragen. Der Shelly liest einzeln geprüfte Blöcke von
512 Byte. Die alte Sammelmeldung allein verrät nicht, welcher Leseversuch scheiterte.
Bei einem Lesefehler steht im Protokoll `[WEB] Teil/RPC/Bytes` ohne Skriptinhalt.

- Mit `?einfach=1` am Ende des Links öffnest du die Basisansicht direkt. Sie zeigt die
  Restsekunden und kann eine Pause in Minuten setzen oder beenden. Sie benötigt keinen
  Abruf von Seitenteilen. Bei einem Fehler im ersten Block öffnet sie sich automatisch.
- Mit `?status=1` liest du den aktuellen Zustand als JSON. `alarm_seconds` ist die Restzeit
  bis Alarmstufe 1, `remaining_seconds` die Restzeit der Pause. `null` bedeutet, dass es
  gerade keinen entsprechenden bestätigten Timer gibt. `paused` zeigt die manuelle
  Pause. Bei `loaded=false` oder `saving=true` die nächste Abfrage abwarten.
- Der Test `node tests/countdown.cjs` prüft Zeitablauf und Unterbrechungen.
  `node tests/web_transport.cjs` prüft auch Windows-Zeilenenden und Lesefehler.
  Die Gerätefassung hat 19.703 ausführbare Quelltextbytes. Der RAM-Bedarf kann erst
  auf dem Shelly gemessen werden.

[Beschreibung von Script.GetCode](https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Script/#scriptgetcode)

## Automatischer Countdown nach einer Pause – Version 1.6.6

Nach dem automatischen oder manuellen Ende einer Schlaf-/Abwesenheitspause beginnt
innerhalb der Aktivzeit sofort die **volle eingestellte Wartezeit**. Es ist keine
neue Bewegung und keine neue Meldung „Keine Bewegung“ nötig. Ein alter Sensorstatus
„Bewegung“ oder ein noch unbekannter Zustand blockiert diesen Countdown nicht.

**Beispiel mit zehn Minuten:** Pause endet um 15:00 Uhr → Alarm ungefähr 15:10 Uhr.
Neue Bewegung um 15:04 Uhr → neuer voller Countdown bis ungefähr 15:14 Uhr.
Eine spätere Meldung „Keine Bewegung“ verschiebt diesen Termin nicht. Der Prüftakt
von fünf Sekunden und Antwortzeiten können die angezeigten Zeiten leicht verschieben.

Diese Regel bleibt nach einem Pausenende für den laufenden Skriptbetrieb aktiv.
Neue Bewegungsmeldungen setzen die Wartezeit erneut zurück. Wenn eine BTHome-Paket-ID
vorliegt, werden unmittelbar wiederholt empfangene Bewegungspakete mit gleicher ID
und gleichem Zustand ignoriert. Ohne Paket-ID gilt jede gültige Bewegungsmeldung
als neu. Der tatsächliche Sensorstatus wird dafür nicht künstlich auf Ruhe gesetzt.

Aktivzeiten gelten weiter: Nachts keine neue Alarmkette; morgens volle Wartezeit neu.
Auch nach wiederhergestellter Gerätezeit beginnt die Frist frisch. Laufende Alarme
werden weitergeführt und müssen in Pushover quittiert werden. Nach deiner eigenen
Quittierung beginnt im Modus nach einer Pause ebenfalls die volle Wartezeit neu.
Die Quittierung deines Kumpels beendet die Kette; erst neue Bewegung gibt die nächste
Kette frei. Eine nachträgliche Ruhemeldung allein löst diese Sperre nicht.

Beim normalen Kaltstart ohne wiederhergestellte, bereits abgelaufene Pause wartet
das Skript weiterhin auf einen auswertbaren Sensorzustand. Ein Neustart verliert
laufende RAM-Timer und Alarmkennungen; die gespeicherte Pausen-Endzeit bleibt erhalten.
Verschlüsselte oder ungültige Telegramme sind weiterhin ein Sensorfehler.

**Update:** Neue HTML öffnen, bisherige JSON laden, Zeiten prüfen und den vollständigen
Code für das vorhandene Flur-Skript neu erzeugen. Die JSON und der Bedienlink bleiben
kompatibel. Bitte immer das gesamte Skript einschließlich der ersten Zeile
übertragen. Nach dem Start muss die Konsole `[VERSION] Flurwache 1.6.8` zeigen.

Geprüft mit 80 lokalen Backend-Szenarien, darunter alte/fehlende Sensorzustände,
Pausenende, Paketwiederholungen, Quittierungen und fehlschlagende Pausenspeicherung.
Die Gerätefassung von 1.6.6 umfasste 26.315 Bytes, davon 19.985 ausführbare Quelltextbytes und
6.300 Bytes Flash-Daten. Das sind Dateigrößen, keine Messung des RAM-Verbrauchs.
Start, Speicherreserve und Alarmkette nach dem Update auf dem echten Shelly prüfen.

Quellen: [Projektquelltext](https://github.com/klausbengen-ai/Flur-Motion/blob/main/src/Flurwache.js),
[Countdown-Tests](https://github.com/klausbengen-ai/Flur-Motion/blob/main/tests/resume.cjs) und
[BTHome-Paket-ID](https://bthome.io/format/#packet-id).

## Öffnen

Die Datei **index.html** herunterladen, auf deinem Windows-Rechner
speichern und per Doppelklick mit einem aktuellen Browser öffnen. Es werden keine
zusätzlichen Programme, Erweiterungen oder externen Schriftarten benötigt.
Eine Vorschau innerhalb von ChatGPT kann lokale Netzwerkverbindungen und die
Zwischenablage einschränken. Deshalb die heruntergeladene Datei lokal öffnen.

## Werte eintragen

Geräte-IP, Sensor-MAC, App-Token und beide User Keys sind selbst einzutragen.
Die Telefonnummer ist optional. Der Tonname **Alarm** muss im eigenen Pushover-Konto
vorhanden sein; alternativ einen eingebauten Ton wie **siren** verwenden.
Beide Empfänger werden über denselben App-Token benachrichtigt.

Der App-Token muss zu dem Pushover-Konto gehören, in dem der eigene Ton liegt.
Pushover unterstützt dann die Wiedergabe auch beim zweiten Empfänger, ohne dass
dieser die Datei selbst hochlädt. Auf iPhones darf eine eigene MP3 höchstens
30 Sekunden lang sein. Die akustische Wiedergabe auf beiden Geräten praktisch testen.

Wartezeit: 15 Minuten für den Test; für drei Stunden den Preset 180 Minuten wählen.
Die Quittierungsfristen für dich und deinen Kumpel sind getrennt einstellbar.
Wiederholungen, Protokollabstand sowie Abfrage- und Versandintervalle können
ebenfalls im Formular geändert werden. Pushover begrenzt auf 50 Wiederholungen;
bei entsprechend langen Fristen zeigt die Anwendung einen Hinweis.

## Tägliche Aktivzeit und Ruhepause

Voreinstellung: **täglich 08:00 bis 22:00 Uhr**, nach der lokalen Uhrzeit der
Shelly-Steckdose. In der HTML-Anwendung stehen dafür **Tägliche Aktivzeit verwenden**,
**Aktiv von** und **Aktiv bis** zur Verfügung. Die Eingaben werden in das gesamte
Skript übernommen und zusammen mit den anderen Einstellungen exportiert/importiert.

Im separaten Skript entsprechen dem:

```javascript
let ZEITFENSTER_NUTZEN = true;
let AKTIV_VON = "08:00";
let AKTIV_BIS = "22:00";
```

- Beginn ist eingeschlossen, Ende ausgeschlossen: um 08:00 aktiv, ab 22:00 Pause.
- Außerhalb dieser Zeit werden **keine neuen Alarmketten** gestartet. Die Ruhepause
  ist nicht mit der normalen Inaktivitäts-Wartezeit zu verwechseln.
- Wie vom Benutzer gewählt, wird eine **bereits begonnene Alarmkette zu Ende geführt**.
  Wiederholungen und die Benachrichtigung des Kumpels können deshalb auch nach 22:00
  erfolgen. Die Aktivzeit ist keine harte Stummschaltung laufender Alarme.
- Zu Beginn der nächsten Aktivzeit beginnt die volle Inaktivitäts-Wartezeit neu.
  Beispiel: Ist der zuletzt bekannte Sensorstatus „Keine Bewegung“, läuft ab 08:00
  der 15-Minuten-Timer; der erste neue Alarm ist frühestens ungefähr 08:15 möglich.
  Nachtstunden werden nicht angerechnet. Ohne auswertbaren Sensorzustand wartet
  die Überwachung beim Kaltstart auf eine Sensormeldung. Nach einer beendeten
  Schlaf-/Abwesenheitspause gilt stattdessen der automatische Countdown aus 1.6.6.
- Bewegung wird auch in der Pause ausgewertet. Sie quittiert keine laufenden Alarme.
- Auch ein Zeitfenster über Mitternacht ist möglich, beispielsweise 22:00 bis 08:00.
  Gleiche Beginn-/Endzeiten werden abgelehnt. Für 24 Stunden den Schalter in der
  Anwendung ausschalten bzw. `ZEITFENSTER_NUTZEN = false` setzen.
- Im Log erscheinen Ruhepause, Aktivierung und neu beginnende Wartezeit. Ist die
  Gerätezeit nicht synchronisiert, werden keine neuen Alarmketten begonnen;
  Uhrzeit, Internet/SNTP und Gerätezeitzone prüfen. Bereits laufende Ketten werden
  weitergeführt. Nach Wiederherstellung der Uhr beginnt die Wartezeit frisch.
- In der Shelly-Konfiguration **Europe/Berlin** einstellen. Es gilt die Gerätezeit,
  nicht die Uhrzeit des Rechners mit der HTML-Anwendung. Das Skript nutzt `sys.time`
  und den synchronisierten Unix-Zeitstempel. Fristen innerhalb einer Alarmkette
  werden weiterhin anhand der Geräte-Laufzeit gemessen.

**Aktualisieren:** Die neue HTML-Datei herunterladen und öffnen. Gesicherte bisherige
Einstellungen bei Bedarf laden, die Aktivzeiten prüfen, das Skript neu erstellen
und auf den Shelly übertragen. Nur die HTML-Datei zu ersetzen verändert das bereits
laufende Skript auf der Steckdose nicht. Ein laufender Alarm sollte vor dem manuellen
Skriptwechsel abgeschlossen werden; ein Neustart verliert die gespeicherte Alarmkennung.

## Wiederkehrende Prüfung nach deiner Quittierung – Version 1.3

Deine bestätigte Quittierung beendet die aktuelle Alarmkette und beginnt bei
bekanntem Sensorstatus **Keine Bewegung** die volle eingestellte Wartezeit neu.
Dafür ist keine neue Bewegung erforderlich. Bei 120 Minuten kommt nach weiteren
120 Minuten ohne Bewegung erneut dein Alarm. Dies wiederholt sich nach jeder
eigenen Quittierung. Der Wert wird aus der normalen Inaktivitätszeit übernommen;
eine zweite Zeitangabe ist nicht erforderlich.

Die neue Frist beginnt, wenn der Shelly die Quittierung bei Pushover erfolgreich
abgerufen hat. Daher können Abfrageintervall, Prüftakt und Antwortzeit zwischen
deinem Tippen und dem Start des neuen Timers liegen. Beispiel: Bestätigung im
Shelly um 12:00 Uhr, 120 Minuten Wartezeit → nächster Alarm ungefähr um 14:00 Uhr.
Im Protokoll erscheint `[NEUSTART] Eigene Quittierung bestaetigt. Neue volle Wartezeit: 120 Minuten.`

Außerhalb des neuen Modus nach einer Pause gilt weiterhin: Bewegung setzt den Countdown zurück. Steht der Sensor bei deiner
Quittierung auf Bewegung oder ist sein Zustand unbekannt, wartet das Skript
zuerst auf eine auswertbare Meldung **Keine Bewegung**. Wiederholte Meldungen
**Keine Bewegung** verschieben einen bereits laufenden Timer nicht.

Die Aktivzeit bleibt maßgeblich: Nachts werden keine neuen Alarmketten begonnen.
Ein Countdown, der die Nachtgrenze erreicht, wird verworfen; zur nächsten Aktivzeit
beginnt bei bekanntem Ruhezustand die volle Wartezeit neu. Eine laufende Kette wird
weiterhin abgeschlossen. Ohne gültige Gerätezeit pausiert ein neuer Countdown.

Die Quittierung deines Kumpels bestätigt die Übernahme der Kontaktaufnahme und
startet diesen neuen Selbstprüfungs-Timer **nicht**. Bei fehlender oder unbekannter
eigener Quittierung bleibt die Weiterleitung an ihn bestehen. Ohne neue Bewegung
bleibt eine abgeschlossene zweite Alarmstufe weiterhin für diese Ruhephase erledigt.

**Installation:** Neue HTML-Anwendung öffnen, bisherige Einstellungen laden oder
übernehmen und die gewünschte Wartezeit, beispielsweise **120 Minuten**, prüfen.
Das Skript neu erstellen, das vorhandene Flur-Skript gezielt auswählen und aktualisieren.
Nur die HTML-Datei herunterzuladen verändert das laufende Shelly-Skript nicht.

## Erneuter Start-Speicherfehler – Flash-Bedienseite 1.6.5

Auf dem echten Shelly konnte Version 1.6.4 direkt beim Start mit `out_of_memory`
abbrechen. Die bisherige Größenbegrenzung des Quelltexts garantierte keine
hinreichende Laufzeitreserve. Ein gestopptes Skript überwacht nicht.

In Version 1.6.5 werden die große HTML-Seite und der Lader **nicht mehr als globale
Zeichenketten oder Seitenteil-Array im laufenden Alarmprogramm angelegt**. Sie
liegen in einem nicht ausgeführten Kommentar-Datenabschnitt der gespeicherten
Skriptdatei. Erst beim Seitenaufruf liest `Script.GetCode` einen einzelnen
900-Byte-Datensatz aus der eigenen Datei. Die Antwort enthält maximal 876 Bytes
Seitendaten. Jeder Datensatz trägt passende Anfangs- und Endkennungen; eine
falsche Position, falsche Kennung oder Lesestörung liefert nur eine allgemeine
Fehlermeldung. Programmcode, Pushover-Schlüssel und beliebige Offsets werden über
die Bedienseite nicht ausgeliefert. Gleichzeitig ist höchstens eine solche
Leseanfrage aktiv. Während laufender HTTP-Versand-/Abfragevorgänge wird eine neue
Seiten-Leseanfrage mit 503 abgelehnt; nach dem Vorgang die Seite erneut laden.
Die Alarmverarbeitung läuft unabhängig von einer fehlgeschlagenen Seitenabfrage.

Die vollständige Datei hat 25.837 Bytes, davon
6.300 Bytes Flash-Daten und 19.507
Bytes ausführbarer Quelltext. Die größere gespeicherte Datei ist beabsichtigt.
Diese Zahlen beschreiben die Dateistruktur, **keine gemessene Heap-Ersparnis**.
Die tatsächliche Speicherreserve und der Betrieb müssen weiterhin auf dem Gerät
geprüft werden. Es werden keine zusätzlichen Skripte oder NAS-/Cloud-Webserver
benötigt. Die harmonisch gestaltete Oberfläche und sämtliche Alarmfunktionen
bleiben enthalten.

**Installation:** Neue HTML öffnen, alte JSON inklusive Schlüssel laden, alle
Werte in der Anwendung einstellen und den kompletten Code neu erzeugen. Das
bestehende Skript #1 gezielt aktualisieren. Die Einrichtung sendet vorher auch
bei gestopptem Status eine Stop-Anforderung. Nach erfolgreichem Start erscheint
`[VERSION] Flurwache 1.6.5` in der Konsole; Status/Speicherwerte anschließend prüfen.
`/script/1/flurwache?status=1` meldet zusätzlich die Laufzeitversion.

**Fertigen Gerätecode nicht nachträglich von Hand bearbeiten.** Die Datei enthält
berechnete Bytepositionen. Die HTML berechnet sie nach allen Einstellungsänderungen,
auch bei Umlauten/Emoji und Präfix-Kommentaren, neu. Nach einer Änderung immer neu
mit der HTML erzeugen. Der vollständige Code einschließlich Datenanhang muss
unverändert übertragen werden. Eine Positionsabweichung sperrt nur die
Seitenauslieferung und kann durch korrektes Neugenerieren/Übertragen behoben werden.
Das JSON-Format bleibt kompatibel; eine Pause gilt erst nach grüner Bestätigung.

Geprüft: Alarm-/Sirenen-/Zeitfenster-/Pausenszenarien gegen beide Codefassungen,
bytegenaue Flash-Lesezugriffe, falsche Positionen, Lese- und Parallelitätsfehler,
Unicode-Einstellungen und vollständiger lokaler HTTP-/Browser-Ladevorgang.
Ein erfolgreicher Test im Simulator ersetzt keinen erfolgreichen Start am Shelly.
Dokumentierte APIs: https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Script/#scriptgetcode
und https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/Shelly/#shellygetcurrentscriptid

## Harmonische Smartphone-Oberfläche – Version 1.6.4

Die mobile Bedienseite besitzt jetzt zwei klar gegliederte Karten für Status und
Pausensteuerung. Überschriften, Texte und Felder haben feste gemeinsame Kanten.
Die Schnellwahl sowie Eingabe-/Schaltflächen stehen in gleichmäßigen Spalten;
alle Bedienelemente sind 48 Pixel hoch. Hintergrund, Schriftgrößen und Abstände
sind vereinheitlicht. Die Uhrzeiteingabe erhält dieselbe Breite wie die
Minuteneingabe. Rückmeldungen sind kürzer und getrennt von den Bedienelementen.

Die Alarmkette und das Format der Einstellungs-JSON bleiben gleich. Die Seite
benötigt keine externen Schriftarten, Bilder oder Browserbibliotheken. Sie wird
weiterhin in Antworten von höchstens 900 UTF-8-Bytes ausgeliefert. Die kompakte
Gerätefassung bleibt unter dem Projektbudget von 25.000 Quelltextbytes. Sie ist
gegenüber 1.6.3 um 621 Bytes größer; die reale Speicherreserve muss nach dem
Update auf dem Shelly geprüft werden. Die Dateigröße ist keine Heap-Messung.

Zum Aktualisieren die neue HTML-Einrichtung öffnen, bisherige JSON laden, Code
neu erzeugen und das vorhandene Skript #1 ersetzen und starten. Anschließend den
bisherigen Smartphone-Link `/script/1/flurwache` neu laden. Nur das Ersetzen der
HTML-Datei auf dem Rechner ändert die Seite auf dem Shelly nicht.

## Speichermangel beim Start – kompakte Gerätefassung 1.6.3

Das echte Gerät konnte Version 1.6.2 bereits beim Start mit „Script ran out of
memory“ stoppen. Ein gestopptes Skript überwacht nicht. Die bisherigen Simulationen
haben den JavaScript-Speicherpool der Shelly nicht nachgebildet. Der genaue
Speicherbedarf ist geräte- und firmwareabhängig; eine erfolgreiche Simulation
bestätigt keinen erfolgreichen Gerätebetrieb.

Version 1.6.3 verkleinert die Gerätefassung von **40.147 auf 23.951 UTF-8-Bytes**
(ungefähr 40 Prozent weniger Quelltext). Die Bedienseite ist zusätzlich kompakter.
Die Prozentzahl bezieht sich auf die Datei, nicht auf eine gemessene Heap-Ersparnis.
Der lesbare Quelltext liegt im GitHub-Projekt unter `src/Flurwache.js`; die
HTML-Anwendung verwendet die kompakte Gerätefassung. Ein Build-Werkzeug entfernt
Kommentare/Leerraum und kürzt interne Namen. Öffentliche Einstellungen und
Objekt-/API-Feldnamen bleiben erhalten; logische Kompressionsoptimierungen sind
ausgeschaltet. Alle 61 Alarm-/Sirenen-/Zeitfenster-/Pausenszenarien wurden sowohl
mit dem lesbaren Quelltext als auch mit dem tatsächlich auszuliefernden Code
simuliert. Die Konfigurationsfelder einschließlich des Wiederholungsabstands
wurden ebenfalls mit erzeugtem Code geprüft.

**Aktualisieren:** Die neue HTML öffnen, die bisherige JSON mit den Schlüsseln
laden, den Code neu erzeugen und das bestehende Skript **#1** gezielt aktualisieren.
Nicht den großen lesbaren Entwicklungsquelltext auf das Gerät kopieren.
Nach dem Start **Status aktualisieren** anklicken. Die Einrichtung protokolliert
`mem_used`, `mem_peak` und `mem_free`, soweit die Firmware sie liefert.
`mem_free` beschreibt den gemeinsamen JavaScript-Pool, nicht den gesamten
freien Gerätespeicher. Bei erneutem Fehler den Start-/Statuslog bereitstellen.
Die Funktionen, Zeiten und das JSON-Format bleiben gleich. Eine Pause ist erst
nach laufendem Skript und grüner Speicherbestätigung gesetzt.

Der reale Start, die Speicherreserve und der Betrieb mit Pushover/BLU Motion
müssen auf der Shelly geprüft werden. Der neue Download allein aktiviert nichts.
Quelle für Status-/Fehlerfelder:
https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Script/#status

## Bedienseite: „Response body too large“ – Version 1.6.2

Version 1.6.1 lieferte die rund 5,6 KB große Smartphone-Seite in einer einzigen
HTTP-Antwort. Der Shelly konnte diese Antwort mit „Response body too large“
ablehnen. Die Meldung wird im Browser angezeigt, stammt aber vom Gerät.
Version 1.6.2 überträgt eine kleine Startseite und lädt die Bedienseite in
mehreren Teilen nacheinander. Jede Seitenantwort bleibt unter dem vorsorglichen
Projektbudget von **900 UTF-8-Bytes**. Das ist keine Angabe einer universellen
Firmwaregrenze. Es wird nur ein Shelly-Endpunkt benötigt; externe Server oder
Internetdateien werden für die Bedienseite nicht benötigt.

Die Bedienung, Alarmkette, JSON-Einstellungen und gespeicherte Pausen bleiben
gleich. Erst nach vollständigem Laden wird der Status abgefragt; ein abgebrochener
Download zeigt „Pausenstatus unbekannt“ und bestätigt keine Pause. Eine bereits
im Shelly gespeicherte Pause wird durch ein Ladeproblem nicht aufgehoben.

**Update:** Neue HTML-Anwendung öffnen, die bisherige JSON inklusive der darin
enthaltenen Schlüssel laden, Werte prüfen und den vollständigen Code neu erstellen.
Das vorhandene Flur-Skript gezielt aktualisieren, kein weiteres neues anlegen.
Die Nummer aus deinem bisherigen Bedienlink ist entscheidend: `/script/1/flurwache`
gehört zu Skript **#1**. Nach bestätigtem Skriptstart denselben Link neu laden.
Die bisherige JSON mit `application: "Flurwache"` und `version: 1` bleibt kompatibel.

Geprüft mit einer simulierten Antwortgrenze von 1 KB, bytegenauem UTF-8-Zusammenbau
und einem lokalen HTTP-/Browsertest einschließlich Speichern, Beenden und
unterbrochenem Download. Der echte Start und Seitenaufruf auf deiner Shelly sind
weiterhin bei dir zu prüfen. Dokumentation der Endpunkte:
https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/HTTPServer/

## Korrektur des Startfehlers in Version 1.6.1

Version 1.6 konnte beim Start mit `syntax_error` beziehungsweise
`\uXXXX literals are disallowed` abbrechen. Die eingebettete Smartphone-Seite
war in der JavaScript-Zeichenkette mit Unicode-Escapes gespeichert. Shelly erlaubt
hier UTF-8-Text, aber keine Unicode-Escapes. Version 1.6.1 erzeugt die Zeichenkette
als UTF-8 und prüft diesen dokumentierten Sonderfall vor dem Erstellen/Übertragen.
Dies ist eine gezielte Kompatibilitätsprüfung und kein vollständiger Shelly-Interpreter.
Die normalen JavaScript-Simulationen allein hatten den Fehler nicht erkannt.

Die neue HTML-Anwendung verwenden, bestehende Einstellungen laden und den gesamten
Code neu erstellen. Das fehlerhafte vorhandene Skript gezielt auswählen und
aktualisieren; dafür kein weiteres neues Skript anlegen. Ein vorher fehlgeschlagener
Start aktiviert keine Schlafpause. Erst der erfolgreiche Skriptstart und danach
die bestätigte Pause auf der Bedienseite zählen. Parallel laufende alte Flur-Skripte
vor dem Praxistest stoppen. Die Alarm- und Pausenlogik wurde nicht geändert.

## Schlaf- und Abwesenheitspause am Smartphone - Version 1.6

Nach Installation der neuen Skriptfassung bietet die Shelly eine eigene mobile
Bedienseite an. In der HTML-Einrichtung verbinden, das vorhandene Flur-Skript
in der Liste auswählen und **Schlafpause öffnen** anklicken. Den angezeigten
Bedienlink auf dem Smartphone als Lesezeichen speichern. Er hat die Form:
`http://<Shelly-IP>/script/<Skript-ID>/flurwache`.
Im Heim-WLAN ist kein VPN nötig. Unterwegs zuerst per WireGuard mit dem Heimnetz
verbinden. Die Bedienseite liegt auf der Shelly und enthält keine Pushover-Schlüssel.
Zugriff nur über das eigene Heimnetz beziehungsweise VPN vorsehen. Ist die
Geräte-Anmeldung aktiviert, gilt sie auch für die Bedienseite; bei Nachfrage
Benutzer admin und das Shelly-Gerätekennwort verwenden.

Die Bedienseite bietet **1 Stunde**, **3 Stunden**, **eigene Minuten (1-1440)**,
**bis zu einer Uhrzeit** und **Pause beenden**. Die Uhrzeitangabe wird nach der
Shelly-Gerätezeit interpretiert; eine bereits vergangene Uhrzeit gilt für morgen.
Die bestätigte Endzeit wird zusätzlich nach der Uhrzeit des Smartphones angezeigt.
Shelly-Zeitzone korrekt einstellen und Gerätezeit prüfen.

Erst die grüne Meldung **Pause gespeichert bis ...** bestätigt den Erfolg. Bei
Zeitüberschreitung oder Verbindungsfehlern ist der Ausgang unbekannt; den Status
neu abrufen. Eine fehlgeschlagene Speicherung wird ausdrücklich abgelehnt und
stellt den vorherigen Zustand wieder her. Mehrere gleichzeitige Änderungen werden
nicht übereinandergeschrieben. Danach dürfen Browser und VPN geschlossen werden:
Die Shelly verwaltet die Pause selbst.

**Während einer bestätigten Pause:** keine neuen Alarmketten, keine neuen Push-
Alarme und keine neue Sirenenaktivierung. Bewegung wird weiter ausgewertet. Die
restliche bisherige Inaktivitätszeit wird verworfen. Nach dem automatischen oder
manuellen Ende beginnt die volle Inaktivitätszeit neu, wenn die Aktivzeit gilt und
der Sensorzustand „Keine Bewegung“ bekannt ist. Ohne auswertbaren Zustand wartet
die Überwachung auf eine Sensormeldung; bei Bewegung auf „Keine Bewegung“.
Eine Schlafpause, die über 08:00 Uhr hinausreicht, hat Vorrang vor der morgendlichen
Aktivierung. Nachts werden weiterhin keine neuen Ketten begonnen.

**Beispiel Schlaf:** 18:40 Uhr drei Stunden pausieren -> Pause bis 21:40 Uhr.
Dann beginnt bei bekanntem Ruhezustand die volle Wartezeit von 120 Minuten.
Um 22:00 Uhr beginnt aber bereits die Nachtpause. Erst ab 08:00 Uhr morgens
beginnt die volle Wartezeit wieder; bei unverändertem Ruhezustand ist der nächste
Alarm frühestens ungefähr um 10:00 Uhr möglich. Wer früher aufwacht, kann die
Pause manuell beenden. Dies setzt die normale Nachtpause nicht außer Kraft.

**Eine Pause ersetzt keine Quittierung.** Während einer laufenden Alarmkette,
eines zugehörigen Schaltvorgangs oder einer noch nachträglich quittierbaren
Nachricht wird die Pause mit einem Hinweis abgelehnt. Zuerst in Pushover quittieren.
Eine bereits eingeschaltete Sirene wird durch die Pause nicht ausgeschaltet.

Der Endzeitpunkt wird unter `flurwache_pause_v1` im Shelly-KVS gespeichert.
So überlebt die bestätigte Pause einen Skript- oder Geräteneustart. Nach Neustart
wird gegebenenfalls auf eine gültige Gerätezeit gewartet. Ist der gespeicherte
Pausenstatus nicht lesbar oder ungültig, werden neue Alarme bis zur Klärung
zurückgehalten und der Fehler protokolliert. Es wird nicht bei jedem Tick in den
Flash geschrieben. Alarmkennungen und bereits laufende Alarmketten bleiben wie
bisher ausschließlich im Arbeitsspeicher; die neue Speicherung betrifft nur die Pause.

Die Installations-JSON enthält die allgemeinen Alarmwerte. Sie ist kein Ersatz
für den Live-Befehl **Pause starten** und speichert keine aktuell laufende Pause.
Die vorhandene Version muss zuerst auf der Steckdose aktualisiert werden.

## Sirene an der Skript-Steckdose – Version 1.5

Die Option **Sirene an dieser Shelly-Steckdose verwenden** steuert ausschließlich
Ausgang 0 der Steckdose, auf der das Skript läuft. Eine zweite Shelly-IP ist dafür
nicht erforderlich. In der persönlichen Fassung ist die Option eingeschaltet;
in der öffentlichen GitHub-Vorlage muss sie ausdrücklich aktiviert werden.
Im Skript entspricht dies `SIRENE_NUTZEN = true`.

1. Nach der Inaktivitätszeit beginnt dein erster Alarm: Die Steckdose schaltet
   die **Sirene sofort EIN** und versucht gleichzeitig, deine Pushover-Nachricht
   zu senden. Sie wartet dafür keine Zustellungsbestätigung ab. Quittierst du,
   schaltet die Sirene AUS und die volle Inaktivitätszeit beginnt neu.
2. Nach Ablauf **deiner Quittierungsfrist** ohne bestätigte Quittierung bleibt
   die Sirene eingeschaltet und die Weiterleitung an deinen Kumpel beginnt. Dies
   gilt auch bei unbekanntem Quittierungsstatus oder technisch fehlgeschlagenem Versand.
3. Deine **nachträgliche eigene Quittierung** oder die Quittierung deines Kumpels
   fordert das Ausschalten an. Eine fehlgeschlagene lokale Schaltung wird alle
   zehn Sekunden erneut versucht; die Fehler werden protokolliert.
4. Ohne Quittierung bleibt die Steckdose eingeschaltet, auch wenn die zweite
   Alarmstufe abläuft, Bewegung erkannt wird oder die Nachtpause beginnt. Es gibt
   keine zeitgesteuerte Sirenenabschaltung. Bei abgelaufenen Nachrichten am Shelly
   manuell ausschalten. Ein Sirenenfehler verhindert den Versand an den Kumpel nicht.

**Damit deine eigene Quittierung nach der ersten Frist noch möglich ist:** Bei
aktivierter Sirene erhält deine erste Pushover-Nachricht eine längere Gültigkeit:
Summe beider Quittierungsfristen plus eine Minute Reserve, begrenzt auf drei
Stunden ab Versand. Die Weiterleitung wartet diese Verlängerung nicht ab, sondern
beginnt unverändert nach deiner ersten Frist. Während der zweiten Stufe werden
beide Alarmkennungen abgefragt. Durch die zusätzlichen Abfragen, den Prüftakt und
Antwortzeiten schaltet die Sirene nicht sofort beim Antippen aus.

Beispiel: 120 Minuten Inaktivität, eigene Frist zehn Minuten, Kumpel-Frist zehn
Minuten. Nach 120 Minuten beginnt der erste Alarm und die Sirene wird eingeschaltet.
Nach weiteren zehn Minuten ohne Quittierung bleibt sie an und dein Kumpel wird benachrichtigt. Deine erste Nachricht
bleibt insgesamt ungefähr 21 Minuten quittierbar, maximal drei Stunden bei anderen
Fristen. Danach ist nur eine noch gültige andere Nachricht quittierbar; sind beide
abgelaufen, muss die Steckdose manuell ausgeschaltet werden. Pushover begrenzt
Wiederholungen zusätzlich auf 50 Zustellungen.

Bei Quittierung werden die Wiederholungen des jeweils anderen Alarms per
Pushover-API abgebrochen. Das löscht keine bereits zugestellte Nachricht und zählt
nicht als Quittierung des anderen Empfängers. Ein fehlgeschlagener Abbruch wird
bis zu dreimal versucht und protokolliert; er verhindert das lokale Ausschalten
nicht. Deine nachträgliche Quittierung startet die volle Inaktivitätszeit neu.
Die Quittierung deines Kumpels bedeutet weiterhin die Übernahme der Kontaktaufnahme.

**Geräteeinstellungen:** Am verwendeten Ausgang die Funktionen „Automatisch ein“
und „Automatisch aus“ deaktivieren. Auch andere Zeitpläne oder Automationen dürfen
nicht gegen die gewünschte Sirenenschaltung arbeiten. Vor direkter Übertragung
prüft die Anwendung die beiden Gerätetimer lesend und stoppt bei einem Konflikt.
Sie schaltet beim Verbinden oder Installieren keine Sirene und verändert diese
Gerätetimer nicht. Für ein Ausschalten nach Stromwiederkehr die Einschaltvorgabe
am Shelly passend auf „Aus“ stellen. Nach Skript-/Geräteneustart sind Alarmkennungen
und die lokale Schaltzuordnung verloren; alte Nachrichten können dann nicht mehr
über dieses neu gestartete Skript zugeordnet werden. Den Ausgangszustand am Gerät
prüfen. Ein bestätigter Schaltbefehl beweist noch nicht, dass die angeschlossene
Sirene hörbar arbeitet; dies vor Ort testen.

## Skript erstellen und kopieren

1. Alle Werte prüfen.
2. **Skript erstellen** anklicken. Die Eingaben werden auf ihr Format geprüft.
   Dies prüft keine Konten oder tatsächlichen Zustellungen bei Pushover.
3. **Komplettes Skript kopieren** anklicken.
4. **Shelly öffnen** anklicken. Unter Scripts das bisherige Flur-Skript stoppen,
   den gesamten bisherigen Inhalt ersetzen, speichern und starten.
5. In der Shelly-Konsole **Only script logs** aktivieren.

Nach Änderungen im Formular das Skript neu erstellen. Die Anwendung sperrt das
Kopieren eines veralteten Codes. Der fertige Code enthält die Pushover-Schlüssel
und ist privat aufzubewahren. Er darf nicht öffentlich geteilt werden.

## Optional direkt übertragen

Der Rechner muss die Steckdose im eigenen Netzwerk erreichen können.

1. **Verbindung prüfen** anklicken. Falls dein Browser um Zugriff auf das lokale
   Netzwerk bittet, nur für deinen eigenen Shelly erlauben.
2. Ein gesetztes Shelly-Gerätekennwort oben eintragen. Das ist nicht das
   Shelly-Cloud-Kennwort. Die Anwendung verwendet den Benutzernamen admin und
   Shellys SHA-256-Anmeldung über WebSocket-RPC.
3. Im Feld **Zielskript auf dem Shelly** das vorhandene Flur-Alarmskript auswählen.
   Alternativ kann ein neues Skript angelegt werden. Ein altes Flur-Alarmskript
   dann zuvor stoppen, damit nicht zwei Alarmketten gleichzeitig laufen.
4. Festlegen, ob nach der Übertragung sofort gestartet und ob nach einem Neustart
   automatisch gestartet werden soll.
5. **Übertragung vorbereiten** anklicken und die angezeigte Zusammenfassung prüfen.
   Erst **Jetzt übertragen** verändert den Shelly.

Beim Ersetzen wird der alte Code zuerst vollständig in den Arbeitsspeicher der
Anwendung gelesen. Danach wird das ausgewählte Skript gestoppt, in kleinen Blöcken
übertragen und vollständig zurückgelesen. Anschließend werden Name und Autostart
gesetzt und optional der Start geprüft. Andere Skripte werden nicht verändert. Beim Übertragen bleibt auch der
Schaltausgang unverändert; erst das gestartete Skript schaltet bei aktivierter
Sirenenoption im beschriebenen Alarmfall.

Die vorherige Skriptdatei lässt sich über **Vorheriges Skript sichern** herunterladen.
Diese Sicherung kann ebenfalls Schlüssel enthalten. Sie liegt bis zum Download nur
im Arbeitsspeicher; beim Schließen der Seite geht diese Sitzungskopie verloren.
Bei Übertragungsfehlern versucht die Anwendung, den gesicherten Code und die bisherige
Konfiguration wiederherzustellen. Ein Neustart des alten Skripts stellt dessen
vorherige Timer oder Alarmkennungen nicht wieder her.

Bei unterbrochener Verbindung kann die Wiederherstellung unbestätigt bleiben.
Dann den Zustand direkt im Shelly-Editor prüfen und bei Bedarf die gesicherte
Datei einfügen. Die Anwendung zeigt einen solchen Fehler im Einrichtungsprotokoll.

Bei aktivierter Sirenenoption werden vor Vorbereitung und Übertragung die
Gerätetimer für Ausgang 0 lesend geprüft. Konflikte müssen am Shelly behoben werden.

Browser können die Verbindung zum Heimnetz blockieren. Diese Beschränkung wird
nicht umgangen. Das Erstellen und Kopieren des Skripts ist davon unabhängig.
Bei einer blockierten Verbindung den Weg über den Shelly-Editor verwenden.

## Wenn Script.Create mit einem Gerätefehler abbricht

Eine erfolgreiche Verbindung bedeutet, dass der Shelly erreichbar ist. `Script.Create`
legt ein **zusätzliches** Skript an. Zum Aktualisieren im Feld **Zielskript auf dem
Shelly** ausdrücklich das bereits vorhandene Flur-Alarmskript auswählen und danach
**Übertragung vorbereiten** anklicken. Ein unbekanntes anderes Skript nicht ersetzen.
Es muss dafür kein Skript gelöscht und kein Werksreset durchgeführt werden.

Ab Version 1.2 zeigt das Protokoll neben der Fehlernummer auch den vom Gerät
mitgelieferten Erklärungstext. Pushover-Schlüssel und Gerätekennwort werden darin
maskiert. Die Nummer `-106` allein reicht hier nicht für eine gesicherte Diagnose;
einen Speicherfehler daraus abzuleiten wäre nicht belegt. Bei erneutem Fehler die
vollständige neue Protokollzeile zur Diagnose verwenden.

Beim Anlegen prüft die Anwendung die Skriptliste erneut. Ein identischer bereits
vorhandener Name wird vor dem Anlegen beanstandet. Dann das bestehende Flur-Skript
gezielt auswählen oder für ein zusätzliches Skript einen anderen Namen eintragen.
Dies verhindert Namenskonflikte, erklärt aber nicht automatisch jeden Gerätefehler.
Nach einer abgelehnten `Script.Create`-Anfrage liest die Anwendung nur die Liste neu;
sie ersetzt kein anderes Skript und wiederholt das Anlegen nicht automatisch.

## Einstellungen sichern

**Einstellungen speichern** erstellt eine lokale JSON-Datei. Standardmäßig werden
alle drei Pushover-Schlüssel weggelassen. Nur mit dem ausdrücklich aktivierten
Kontrollkästchen werden diese im Klartext aufgenommen. Das Shelly-Gerätekennwort
wird nie exportiert. Bei **Einstellungen laden** werden fehlende Schlüssel geleert;
diese sind dann neu einzutragen. Es gibt keine automatische Speicherung im Browser.

## Was nach der Installation passiert

- Der Countdown beginnt nach der auswertbaren Sensormeldung **Keine Bewegung**,
  also nach dem am Sensor eingestellten Nachlauf.
- Nach der eingestellten Ruhezeit erhältst du einen Alarm mit Quittierung.
- Bei deiner Quittierung endet die Kette. Ohne bestätigte Quittierung oder bei
  unbekanntem Status am Fristende wird der Alarm an deinen Kumpel versucht.
- Dein Kumpel erhält eine eigene Quittierungsfrist und **Klaus jetzt anrufen**.
  Der Anruf-Link öffnet die Telefonfunktion; er zählt nicht als Quittierung und
  bestätigt keinen zustande gekommenen Kontakt.
- Die Quittierung deines Kumpels bedeutet die Übernahme der Kontaktaufnahme.
  Ohne seine Quittierung endet die Kette mit offenem Status, ohne dritte Stufe.
- Das Shelly-Protokoll zeigt Bewegung, Countdown, Versand, Quittierungen und Fehler.
  Bei Quittierung werden die von Pushover gelieferten Angaben zu Person, Gerät
  und tatsächlichem Zeitpunkt ergänzt. Gerätezeitzone auf Europe/Berlin prüfen.
- Neue Bewegung erlaubt einen neuen Ruhezeit-Zyklus. Eine laufende Alarmkette wird
  durch Bewegung nicht quittiert. Deine eigene bestätigte Quittierung startet
  die volle Wartezeit neu; der Abschluss der zweiten Stufe wartet weiterhin auf Bewegung.

Das Einrichtungsprotokoll der HTML-Anwendung zeigt Verbindungs- und Übertragungs-
schritte. Bewegungs- und Alarmmeldungen stehen weiterhin in der Shelly-Konsole.

## Grenzen und Prüfung

Es gibt eine tägliche Aktivzeit/Ruhepause und eine zeitlich begrenzte Schlaf-
und Abwesenheitspause. Es gibt keine permanente Alarmhistorie oder gesonderte
Überwachung ausbleibender Sensor-Telegramme. Verschlüsselte BLE-Nutzdaten werden von
diesem Skript nicht entschlüsselt. Nach Neustart beginnen Erfassung und lokale
Zustände neu. Ohne Strom oder Internet besteht keine durchgehende Alarmzustellung.

Die HTML-Struktur und JavaScript-Syntax wurden geprüft. 40 Prüfungen mit simuliertem
DOM und simuliertem Shelly bestätigen Eingabeprüfung, Code-Erstellung, Datenexport,
Kennwort-Anmeldung, Übertragung, Code-Rückprüfung und Wiederherstellung bei Fehlern.
Das erzeugte Standardskript hat zusätzlich zehn simulierte Alarmprüfungen im
24-Stunden-Modus bestanden. 25 Zeitfenster- und Quittierungs-Szenarien prüfen Tages- und
Nachtgrenzen, Mitternacht, morgendlichen Neustart des Timers, unklare Gerätezeit
und die Fortführung bereits laufender Alarmketten. Dazu gehören neun neue
Szenarien für den erneuten Countdown nach eigener Quittierung, darunter wiederholte
120-Minuten-Intervalle ohne Bewegung und Nachtgrenzen.
Für Version 1.2 wurden zusätzlich sechs simulierte Fehlerszenarien geprüft: bestehender
Name, nachträglich auftretender Namenskonflikt, abgelehntes Anlegen ohne weitere
Schreibzugriffe, maskierte Fehlermeldungen, fehlender/langer Fehlertext und gezieltes
Aktualisieren ohne `Script.Create`.
Es wurden keine echten Geräte verändert, Pushover-Nachrichten gesendet oder Anrufe
ausgelöst. Die Browser-Vorschau konnte hier nicht geöffnet werden. Eine visuelle
Prüfung und der echte lokale Netzwerkzugriff sind daher noch bei dir vorzunehmen.

Für Version 1.5 wurden 16 Sirenen-Abläufe und sieben Prüfungen der
Sirenen-Einrichtung simuliert, einschließlich nachträglicher eigener Quittierung,
Schaltfehlern, überlappenden Schaltbefehlen und Timerkonflikten.

Für Version 1.6 wurden zusätzlich 20 Schlafpausen-Szenarien simuliert, einschließlich
18:40-Uhr-Beispiel, Speicherung, Neustart, Nachtgrenze und fehlgeschlagener Bestätigung.

## Technische Quellen

- Shelly HTTPServer: https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/HTTPServer/
- Shelly KVS: https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/KVS/
- Shelly Switch-API: https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Switch/
- Shelly Script-API: https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Script/
- Shelly Fehlercodes: https://shelly-api-docs.shelly.cloud/gen2/General/CommonErrors/
- Shelly Anmeldung: https://shelly-api-docs.shelly.cloud/gen2/General/Authentication/
- Shelly Gerätezeit: https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Sys/
- Shelly RPC: https://shelly-api-docs.shelly.cloud/gen2/General/RPCChannels/
- Pushover API: https://pushover.net/api
- Pushover Quittierungen: https://pushover.net/api/receipts
- Eigene Töne: https://blog.pushover.net/posts/2021/3/custom-sounds
