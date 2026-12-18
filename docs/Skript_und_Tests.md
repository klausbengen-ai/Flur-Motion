# Flur-Alarmkette mit zwei Pushover-Empfaengern

Vorbereitet fuer Shelly Plus Plug S SNPL-00112EU, Firmware 1.7.6, und
Shelly BLU Motion SBMO-003Z, MAC <SENSOR-MAC>.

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

## Einrichtung

1. Die aktuelle HTML-Einrichtung auf dem Rechner öffnen.
2. Bisherige JSON laden oder Shelly-IP, Sensor-MAC, App-Token und User Keys beider Empfänger eintragen.
3. Wartezeit (z. B. 15 Minuten zum Test oder 120 Minuten), Aktivzeit, Quittierungsfristen und Sirene prüfen.
4. Den kompletten Code mit der HTML erzeugen und das vorhandene Flur-Skript gezielt aktualisieren.
5. Nach erfolgreichem Start Version, Speicherwerte und Sensor-/Alarmfunktion prüfen.
6. Den bisherigen Smartphone-Link öffnen. Bei weiteren Änderungen immer neu erzeugen.

Seit Version 1.6.5 enthält die Gerätefassung berechnete Flash-Bytepositionen.
Darum alle Einstellungen in der HTML ändern, nicht den fertigen Code manuell bearbeiten.
Die Variablennamen in den folgenden Erklärungen dienen der Zuordnung zu den Einstellungen.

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

## Erwarteter Testablauf

- Erst erscheint `Bewegung im Flur`.
- Nach dem am Sensor eingestellten Nachlauf erscheint `Keine Bewegung. Ab jetzt 15 Minuten Wartezeit.`
- Ab genau dieser Meldung 15 Minuten warten. Die Pruefung erfolgt alle fuenf Sekunden.
- Pushover bekommt einen quittierbaren Testalarm mit Prioritaet 2.
- Die Nachricht in der Pushover-App oeffnen und ausdruecklich quittieren.
  Blosses Lesen oder Wegwischen ist keine Quittierung.
- Ohne Sirenenoption wiederholt Pushover den Alarm alle 60 Sekunden bis zur Quittierung, maximal zehn Minuten.
  Bei Sirenenbetrieb gilt die oben beschriebene verlängerte erste Quittierbarkeit.
  Nach Ablauf ohne Quittierung endet die Wiederholung. Die Nachricht bleibt sichtbar,
  bietet danach aber keine Quittierung mehr an.
- Wenn du rechtzeitig quittierst, endet die Alarmkette ohne Benachrichtigung des Kumpels.
  Bei bekanntem Ruhezustand beginnt sofort die volle eingestellte Wartezeit neu,
  auch ohne eine neue Bewegung. Aktivzeit und Gerätezeit bleiben maßgeblich.
- Wenn du nicht quittierst, wird der eingetragene zweite Empfaenger benachrichtigt.
  Er bekommt einen eigenen Alarm mit eigener Alarmkennung und eigener Quittierungsfrist.
- Ist die Abfrage deiner Quittierung am Fristende nicht moeglich oder fehlt die Alarmkennung,
  wird ebenfalls eine Nachricht an ihn versucht. Der Text nennt ausdruecklich den unbekannten
  Status beziehungsweise die technische Stoerung.
- Seine Quittierung wird als Uebernahme der Kontaktaufnahme protokolliert. Das bestaetigt noch
  nicht, dass er Klaus erreicht hat. Ohne seine Quittierung endet die Kette mit offenem Status;
  eine dritte Alarmstufe ist nicht eingerichtet.
- Die Steckdose speichert die zurueckgegebene Alarmkennung im Arbeitsspeicher und fragt
  den Status etwa alle 30 Sekunden ueber HTTPS ab. Die Meldungen benennen die jeweilige
  Alarmstufe und unterscheiden quittiert, unquittiert und unbekannt. Die Schlussabfrage
  wird an der lokalen Frist eingeplant; der tatsaechliche Abschluss kann sich um den
  Prueftakt und eine HTTP-Antwortzeit verschieben.
- Die Konsole bestaetigt, dass Pushover die Nachricht angenommen hat. Das beweist noch nicht,
  dass sie auf dem Telefon sichtbar ist; dies direkt auf dem Telefon kontrollieren.
- Je Alarmkette wird zuerst an dich und gegebenenfalls danach an deinen Kumpel gesendet.
  Deine Quittierung erlaubt nach voller Wartezeit eine neue Kette ohne Bewegung.
  Die Wiederholungen innerhalb eines einzelnen Alarms uebernimmt Pushover.
- Neue Bewegung setzt die Ueberwachung zurueck. Nach der naechsten Ruhephase beginnt sie erneut.
  Ein bereits gesendeter Alarm wird trotzdem bis zum Abschluss weiter abgefragt;
  solange die Kette laeuft, legt der Shelly keine zweite, parallele Alarmkette an.

Der Sensor sendet bei der ersten Bewegung ein Motion-Ereignis. Weitere Bewegung verlaengert
seinen internen Nachlauf. Erst nach Ablauf ohne weitere Bewegung sendet er No Motion.
Deshalb kann die Nachricht um den Sensor-Nachlauf spaeter als 15 Minuten nach der letzten
tatsaechlichen Bewegung eintreffen. Der physische letzte Bewegungszeitpunkt ist aus diesen
Telegrammen allein nicht exakt rekonstruierbar.

Die Sirenenerweiterung wurde zusätzlich in 16 simulierten Abläufen geprüft;
keine echte Steckdose und keine echte Sirene wurde dabei geschaltet.

## Zusaetzliche Statusausgaben

Die Fassung mit erweitertem Protokoll zeigt zusaetzlich `[STATUS]`-Zeilen.
`LOG_INTERVALL_SEKUNDEN = 60` stellt den Abstand der regelmaessigen Statusausgaben ein.
Zustandswechsel erscheinen beim naechsten Fuenf-Sekunden-Takt. Die vorhandenen
Bewegungs-, Versand- und Quittierungsereignisse werden weiterhin sofort protokolliert.

- Vor der ersten auswertbaren Sensormeldung: noch kein Inaktivitaets-Timer gestartet.
- Bei zuletzt gemeldeter Bewegung: Hinweis, dass der Countdown erst bei `keine Bewegung` beginnt.
- In der Ruhephase: verbleibende Minuten und Sekunden bis zur ersten Push-Nachricht.
- Waehrend eines Alarms: Empfaenger/Stufe und verbleibende Quittierungsfrist.
- Bei technischen Versandproblemen: Anzahl der Versuche und verbleibende technische Frist.
- Nach eigener Quittierung: Neustart-Meldung und neuer Countdown.
- Nach Abschluss der zweiten Stufe: Hinweis auf das Warten auf neue Bewegung.

Es wird kein Schluessel in diese Statusausgaben geschrieben. Der Log-Intervallwert
bestimmt die Anzeige und veraendert weder Ruhezeit noch Quittierungsfristen oder Versand.
Die neuen Statusmeldungen sind keine zusaetzliche Ueberwachung der Sensorverbindung.
Fuer eine uebersichtliche Konsole `ONLY SCRIPT LOGS` aktivieren.

## Alarmton, Anruf-Link und genaue Quittierungsdaten

Beide Alarmstufen uebermitteln `sound: "Alarm"`. Der eigene Ton muss im Konto liegen,
dem auch der verwendete App Token gehoert. Er kann dann bei beiden Empfaengern
abgespielt werden, ohne dass der Kumpel die Datei selbst hochlaedt.
Fuer iOS darf die MP3 maximal 30 Sekunden lang sein. Die tatsaechliche akustische Ausgabe
haengt weiterhin von App-, Betriebssystem- und Geraeteeinstellungen ab. Auf beiden
Telefonen praktisch pruefen; die Simulation kann keinen Ton hoerbar bestaetigen.

Die zweite Nachricht hat den Zusatzlink `Klaus jetzt anrufen` mit einer `tel:`-Adresse.
Antippen oeffnet die Telefonfunktion. Das ist keine Quittierung und bestaetigt keinen
zustande gekommenen Anruf. Die Kontaktuebernahme weiterhin ausdruecklich in Pushover
quittieren. Der Link wird nicht in die erste Nachricht an Klaus aufgenommen.

Bei erkannter Quittierung erscheinen drei weitere Logzeilen:

- Bestaetigt durch: Klaus, dein Kumpel, anderer Empfaenger oder fehlende Angabe.
- Geraet: der von Pushover uebermittelte Geraetename.
- Tatsaechlicher Zeitpunkt: `acknowledged_at` von Pushover als Datum/Uhrzeit mit UTC-Offset.

Die Uhrzeit nutzt die auf der Steckdose eingestellte Zeitzone. Diese auf Europe/Berlin
pruefen. Die Zeit rechts in der Konsole zeigt weiterhin die Erkennung beim Polling;
die neue Zeile zeigt die von Pushover gemeldete Quittierungszeit. Fehlt eine Angabe,
steht das ausdruecklich im Log. Bei fehlender Datumsfunktion wird der originale Unix-
Zeitstempel angezeigt. Die Quittierung wird davon unabhaengig verarbeitet.
Es werden keine User Keys oder App Tokens in den zusaetzlichen Logzeilen ausgegeben.

## Grenzen dieser Testversion

- Die Quittierung wird bei Pushover verarbeitet und beendet dort die Wiederholungen.
  Der Shelly zeigt den abgefragten Status in der Konsole. Es gibt zwei Alarmstufen,
  aber keine dritte Alarmstufe oder im Gerät gespeicherte Einrichtungsseite.
  Eine tägliche Aktivzeit ist eingerichtet; die HTML-Datei dient zur lokalen Einrichtung.
- Verschluesselte BTHome-Daten werden erkannt, die Ueberwachung wird dann pausiert und die
  Konsole meldet die fehlende Entschluesselung. Die Verschluesselung muss fuer eine spaetere
  Version mit dem passenden Schluessel unterstuetzt werden. Der reine Funkempfangstest davor
  konnte noch nicht feststellen, ob die Nutzdaten auswertbar sind.
- Nach Neustart oder erneutem Skriptstart beginnt die Erfassung neu; es gibt keine dauerhafte
  Speicherung des letzten Bewegungszeitpunkts oder der Alarmkennung. Ein bei Pushover
  bereits angenommener Alarm laeuft dort unabhaengig vom Skriptneustart bis zur
  Quittierung oder bis zum Ablauf weiter; seine Abfrage geht beim Neustart verloren.
- Ausbleibende Funktelegramme werden nicht gesondert ueberwacht. Ein verlorenes No-Motion-
  Telegramm kann den Countdown verhindern; eine verlorene Bewegungsmeldung kann Fehlalarm
  verursachen. Dies ist ein Funktionstest der Meldungskette.
- Bei unbestaetigtem Versand werden maximal drei Versuche mit jeweils mindestens 60 Sekunden
  Abstand unternommen. Bei permanentem HTTP-Eingabefehler endet der Versand sofort.
  Nach dem letzten Fehler steht in der Konsole ausdruecklich, dass keine Annahme bestaetigt
  wurde. Die Stufe wartet dann bis zur Frist (gerechnet ab dem ersten Versandversuch).
  In Stufe 1 folgt dann ein Versandversuch an den Kumpel mit technischer Fehlerbeschreibung;
  in Stufe 2 bleibt die Lage offen. Eine verlorene HTTP-Antwort kann trotz erfolgter Annahme
  einen doppelten Versand bewirken. Bei bestaetigter Annahme beginnt die Quittierungsfrist
  mit deren Rueckmeldung. Es gibt keine Garantie einer Zustellung bei gestoerter Verbindung.
- Die HTTPS-Zertifikatspruefung bleibt aktiv. Bei Zertifikats-/Zeitproblemen wird der Fehler
  behandelt; es wird nicht auf unverschluesseltes HTTP ausgewichen.

## Quellen

- Shelly BLU Motion, Ereignisverhalten und Felder: https://shelly-api-docs.shelly.cloud/docs-ble/Devices/BLU/motion/
- BTHome v2, Feldformat und Verschluesselungsbit: https://bthome.io/format/
- Shelly BLE-Skriptbeispiel (String.at, Scanner): https://www.shelly.com/blogs/scripts-library/shelly-gen2-ble-gateway-script-for-blu-button1-integration
- Shelly HTTP.POST: https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/HTTP/
- Pushover API (JSON-POST, Prioritaet und Status): https://pushover.net/api
- Pushover Quittierungsabfrage: https://pushover.net/api/receipts

Aktualisiert am 06.12.2026. Die bisherige erste Alarmstufe wurde am 05.12.2026 praktisch
mit Versand, Quittierung und Ablauf ohne Quittierung bestaetigt. Die neue zweistufige Version
hat 25 simulierte Pruefungen bestanden, darunter getrennte Empfaenger/Quittierungen,
unbekannter Status am Fristende, Versandfehler und Ruecksetzung durch neue Bewegung.
Es wurden dabei keine echten Testnachrichten verschickt. Der vom Benutzer uebermittelte
zweite User Key wurde auf sein Format geprueft, nicht gegen das reale Pushover-Konto validiert.
Am 06.12.2026 bestaetigte das vom Benutzer uebermittelte Geraeteprotokoll auch den
zweistufigen Ablauf praktisch: erster Alarm 17:21:25, Ablauf ohne Klaus-Quittierung
17:31:31, Annahme der zweiten Nachricht 17:31:36, erkannte Kumpel-Quittierung 17:33:56.
Diese Angaben beziehen sich auf die Fassung vor Alarmton/Anruf-Link/Quittierungsdetails.

Erweiterung des Protokolls am 06.12.2026: Syntax geprueft. In sechs simulierten
Ablaufszenarien waren die ausgeloesten HTTP-Anfragen vor und nach der Log-Erweiterung
identisch. Zwei weitere Pruefungen bestaetigten Statuswechsel, Countdown-Ausgabe,
Begrenzung der Ausgabehaeufigkeit und das Ausbleiben von Schluesseln in den Logs.

Erweiterung am 06.12.2026: Sirenenton, Anruf-Link in Stufe 2 und Quittierungsdetails.
Syntaxpruefung und zehn simulierte Pruefungen bestanden: sechs vergleichen die
bisherigen Alarmablaeufe, weitere pruefen Ton/Link, Empfaenger/Geraet/Zeit ohne
Schluesselausgabe, fehlende Quittierungsmetadaten und Datumsanzeige mit Rueckfall.
Es wurden keine echten Nachrichten oder Anrufe ausgeloest. Die neuen Funktionen
sind auf den beiden Telefonen noch praktisch zu pruefen.

Datumsfunktionen: https://shelly-api-docs.shelly.cloud/gen2/Scripts/LanguageReference/

Eigener Ton am 06.12.2026 nach Screenshot auf `Alarm` umgestellt. Die zehn
Simulationen wurden mit diesem exakten Namen erneut bestanden; die reale
Sound-Wiedergabe ist noch auf beiden Telefonen zu pruefen.
Quelle zu eigenen Toenen: https://blog.pushover.net/posts/2021/3/custom-sounds

Zeitfenster-Erweiterung am 06.12.2026: täglich 08:00 bis 22:00 Uhr, vom Benutzer
gewählte Fortführung laufender Ketten und volle neue Wartezeit zu Beginn der Aktivzeit.
25 simulierte Zeitfenster- und Quittierungs-Szenarien, 40 Prüfungen der HTML-Anwendung und zehn
simulierte Alarmprüfungen im 24-Stunden-Modus bestanden. Es wurden keine echten
Geräte verändert oder Nachrichten versendet.
Quelle zur Gerätezeit: https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Sys/
