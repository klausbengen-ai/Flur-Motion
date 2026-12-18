# Flurwache

Lokale HTML-Anwendung und Shelly-Skript für eine zweistufige Pushover-Alarmkette
bei ausbleibender Bewegung. Entwickelt für Shelly Plus Plug S (SNPL-00112EU,
Firmware 1.7.6) und Shelly BLU Motion SBMO-003Z.

## Installationspaket herunterladen

**[Komplettes Installationspaket v1.6.8 als ZIP](dist/Flurwache_Installationspaket_v1.6.8.zip?raw=1)**

Enthalten sind die HTML-Anwendung, der grafische Ablaufplan als PDF, eine importierbare
JSON-Einstellungsdatei, die Skriptvorlage und beide Anleitungen. Es sind keine
persönlichen API-Schlüssel, Telefonnummern oder Geräteadressen enthalten.

ZIP vollständig entpacken, **Flurwache_Einrichtung.html** öffnen und unter
**Einstellungen laden** die beigefügte **Flurwache_Einstellungen.json** importieren.
Diese Beispieldatei stellt **120 Minuten**, zwei Fristen von **je zehn Minuten**,
**08:00-22:00 Uhr** und **Sirene mit dem ersten Alarm** ein. Danach persönliche
Werte ergänzen und das vollständige Skript neu erzeugen. Der Import erfolgt nicht
automatisch. Die separate Skriptvorlage behält ihre allgemeinen Testvorgaben.

Die [Schnellstart-Anleitung](docs/Installationspaket.txt) erklärt die Schritte.
`python3 tools/build_install_package.py` erzeugt dieselbe ZIP reproduzierbar aus
den öffentlichen Projektdateien und prüft Beispielwerte und Paketinhalt.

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

![Handyansicht mit simuliertem Countdown](docs/Flurwache_Handy_v1.6.8.png)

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

Quellen: [Projektquelltext](src/Flurwache.js),
[Countdown-Tests](tests/resume.cjs) und
[BTHome-Paket-ID](https://bthome.io/format/#packet-id).

## Speicherentlastung durch Flash-Bedienseite 1.6.5

Nach erneutem `out_of_memory` bei 1.6.4 wurde die Seitenauslieferung umgebaut.
Die HTML-Seite und der Lader stehen nicht mehr als dauerhafte JS-Zeichenketten/
Arrays im Alarmprogramm. Sie liegen als nicht ausgeführte Daten im gespeicherten
Skript und werden erst bei Bedarf einzeln mit `Script.GetCode` gelesen.
900-Byte-Datensätze mit Anfangs-/Endkennung liefern höchstens 876 Bytes Nutzdaten.
Falsche Positionen, Lesefehler und parallele Seiten-Leseanfragen werden abgefangen;
kein beliebiger Programmcode wird über diesen Endpunkt ausgeliefert.

Datei insgesamt: 25.837 Bytes; ausführbarer Quelltext: 19.507 Bytes; Flash-Daten:
6.300 Bytes. Das ist keine Messung des Heap-Verbrauchs. Reale Speicherreserve und
Start-/Alarmbetrieb bleiben auf dem Shelly zu prüfen. Das harmonische Layout,
die Alarmfunktionen, die bisherige JSON und der Bedienlink bleiben erhalten.

Neue HTML verwenden, JSON laden, Code neu erzeugen und Skript #1 aktualisieren.
**Fertigen Gerätecode nicht manuell ändern:** Bytepositionen werden vom Generator
nach allen Einstellungen berechnet. Die Startkonsole zeigt `[VERSION] Flurwache 1.6.5`.
[Script.GetCode](https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Script/#scriptgetcode)
und [eigene Skript-ID](https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/Shelly/#shellygetcurrentscriptid).

## Ruhigere Smartphone-Oberfläche 1.6.4

Zwei übersichtliche Karten, einheitliche Textkanten und gleichmäßige Spalten für
Eingaben und Schaltflächen. Alle Bedienelemente sind 48 Pixel hoch. Keine externen
Schriften, Bilder oder Browserbibliotheken. Die Alarmfunktionen und alte JSONs
bleiben kompatibel. Die Seite wird weiterhin in kleinen Teilen ausgeliefert.
Die Gerätefassung hat 24.572 Quelltextbytes; die echte Speicherreserve nach dem
Update bleibt auf dem Shelly zu prüfen. Den Code mit der neuen HTML neu erzeugen,
Skript #1 aktualisieren und den bisherigen Bedienlink erneut öffnen.


## Speichermangel beim Start: kompakte Fassung 1.6.3

Version 1.6.2 konnte auf dem echten Gerät bereits beim Start mit „out_of_memory“
stoppen. Die Gerätefassung ist von 40.147 auf 23.951 UTF-8-Bytes verkleinert (40 %
weniger Quelltext; keine gemessene Heap-Ersparnis). Die Bedienseite ist kompakter.
Der lesbare Entwicklungsquelltext liegt unter `src/Flurwache.js`; auf das Gerät
gehört die von der HTML erzeugte kompakte Fassung. Die Einstellungen/JSON bleiben
kompatibel. Die Einrichtung zeigt bei Statusabfragen belegten Speicher, Spitzenwert
und freien gemeinsamen JS-Pool an. 61 Szenarien bestehen mit beiden Codefassungen.
Realer Start und Speicherreserve müssen weiterhin auf dem Gerät geprüft werden.
[Offizielle Statusfelder](https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Script/#status).

## Smartphone-Seite: Antwortgröße korrigiert (1.6.2)

Die Meldung „Response body too large“ aus Version 1.6.1 wird durch kleine,
aufeinanderfolgende Seitenantworten vermieden. Jede bleibt unter dem vorsorglichen
Projektbudget von 900 UTF-8-Bytes; dies ist keine allgemeine Firmwaregrenze.
Der bisherige Bedienlink und die Einstellungs-JSON bleiben gültig. Ein Update
ersetzt den Code im vorhandenen Flur-Skript, beispielsweise #1 bei `/script/1/flurwache`.
Erst der erfolgreiche Start und eine grüne Speicherbestätigung bestätigen eine Pause.
`node tests/web_transport.cjs` prüft die Antwortteile unter einer simulierten
1-KB-Grenze. `python3 tests/test_shelly_web.py` prüft neun Transport-/UTF-8-Fälle.
Zusätzlich wurde der vollständige Ladevorgang lokal im Browser simuliert.
Ein echter Shelly-Test ist weiter erforderlich.
Siehe [HTTPServer](https://shelly-api-docs.shelly.cloud/gen2/Scripts/APIs/HTTPServer/).

## Startfehler aus Version 1.6 behoben

Version 1.6.1 korrigiert die Unicode-Escapes in der eingebetteten Bedienseite.
Shelly lehnt diese in JavaScript-Zeichenketten mit `syntax_error` ab. Verwende das
aktuelle Paket und erzeuge den Code neu. Der Generator verwendet UTF-8; eine gezielte
Prüfung fängt diese Einschränkung zusätzlich ab. Sie ersetzt keinen echten Gerätetest.
`python3 tests/test_shelly_strings.py` prüft neun Fälle einschließlich der alten,
fehlerhaften Kodierung. Siehe die [Sprachreferenz](https://shelly-api-docs.shelly.cloud/gen2/Scripts/LanguageReference/#string-literals).

## Starten

1. Das Repository über **Code → Download ZIP** herunterladen und entpacken.
2. **index.html** per Doppelklick im Browser öffnen.
3. Shelly-IP, Sensor-MAC, Pushover-App-Token und die User Keys beider Empfänger
   eintragen. Telefonnummer und Alarmton nach Bedarf ergänzen.
4. Aktivzeit und Fristen einstellen und **Skript erstellen** anklicken.
5. Das vollständige Skript kopieren und im Shelly-Editor einsetzen oder die
   optionale direkte Übertragung nutzen.

Die HTML-Anwendung ist eigenständig und benötigt zum Erstellen des Skripts
keinen Webserver und keine externen Bibliotheken. Für die direkte Übertragung
muss der Browser die Steckdose im eigenen Netzwerk erreichen dürfen. Von einer
extern gehosteten HTTPS-Seite kann die Verbindung zum lokalen Gerät eingeschränkt
sein. In diesem Fall die Datei lokal öffnen oder den Shelly-Editor verwenden.

## Vorhandenes Skript aktualisieren

Bei der direkten Übertragung unter **Zielskript auf dem Shelly** das vorhandene
Flur-Alarmskript auswählen. **Neues Skript anlegen** erstellt ein zusätzliches
Skript. Version 1.2 zeigt den erklärenden Gerätefehlertext an und prüft beim
Anlegen auf einen bereits vergebenen Skriptnamen. Bei einem Fehler wird kein
anderes Skript automatisch ersetzt. Siehe [Fehlerbehebung](docs/Einrichtung.md#wenn-scriptcreate-mit-einem-gerätefehler-abbricht).

## Funktionen und Voreinstellungen

| Einstellung | Vorgabe |
|---|---|
| Tägliche Aktivzeit | 08:00–22:00 Uhr, Gerätezeit |
| Inaktivität bis zum ersten Alarm | 15 Minuten, frei einstellbar |
| Erste Quittierungsfrist | 10 Minuten |
| Zweite Quittierungsfrist | 10 Minuten |
| Pushover-Wiederholung | 60 Sekunden |
| Quittierungsabfrage | 30 Sekunden, zuzüglich Prüftakt/Antwortzeit |
| Regelmäßige Statusausgabe | 60 Sekunden |

Beim normalen Kaltstart beginnt der Countdown mit der auswertbaren Sensormeldung **Keine Bewegung**,
nach dem Sensor-Nachlauf. Bei der Quittierung des ersten Empfängers endet die
Kette. Seit Version 1.3 beginnt dann bei bekanntem Ruhezustand die volle Wartezeit
neu, auch ohne neue Bewegung. Bei 120 Minuten folgt nach weiteren 120 Minuten
der nächste eigene Alarm. Maßgeblich ist der erfolgreiche Abruf der Quittierung
durch den Shelly; Aktivzeit und Nachtpause gelten weiterhin. Ohne bestätigte Quittierung wird der zweite Empfänger benachrichtigt.
Nach einer beendeten Schlafpause gilt der oben beschriebene automatische Countdown.
Die Quittierung des zweiten Empfängers bedeutet die Übernahme der Kontaktaufnahme. Eine dritte
Alarmstufe ist nicht eingerichtet.

Außerhalb der Aktivzeit beginnen keine neuen Alarmketten. Eine bereits laufende
Kette wird zu Ende geführt und kann deshalb auch nach 22:00 Uhr benachrichtigen.
Zu Beginn der nächsten Aktivzeit beginnt die volle Wartezeit frisch. Ein Fenster
über Mitternacht und Betrieb rund um die Uhr sind ebenfalls möglich. Bei
unklarer Gerätezeit werden neue Ketten pausiert; laufende Ketten bleiben aktiv.
Die Shelly-Zeitzone korrekt einstellen, beispielsweise **Europe/Berlin**.

Die Konsole zeigt Bewegung, Countdown, Versand, Fehler und Quittierungsdetails.
Ein optionaler Telefonlink in der zweiten Nachricht ersetzt keine Quittierung.
Für eigene Pushover-Töne muss der App-Token zum Konto gehören, in dem der Ton
hochgeladen ist. Für iPhones darf eine eigene MP3 höchstens 30 Sekunden lang sein.

## Optionale Sirene am lokalen Ausgang 0

Seit Version 1.5 schaltet die Skript-Steckdose eine angeschlossene Sirene bereits
mit dem ersten Alarm ein. Ohne Quittierung bleibt sie während der Weiterleitung an
den zweiten Empfänger eingeschaltet. Die eigene
nachträgliche Quittierung oder die Quittierung des zweiten Empfängers schaltet aus.
Ohne Quittierung bleibt sie an; abgelaufene Nachrichten erfordern manuelles Ausschalten.
Die Option ist in der öffentlichen Vorlage zunächst deaktiviert.

Bei aktivierter Sirene bleibt die erste Nachricht länger quittierbar (Summe beider
Fristen plus eine Minute, maximal drei Stunden); die lokale Weiterleitung erfolgt
weiterhin nach der ersten Frist. Beide Kennungen werden abgefragt, Wiederholungen
des anderen Alarms bei Quittierung abgebrochen. Die Anwendung prüft vor der
Übertragung auf störende automatische Ein-/Ausschalt-Timer. Details und Grenzen
stehen in der [Einrichtung](docs/Einrichtung.md#sirene-an-der-skript-steckdose--version-15).

## Schlafpause direkt am Smartphone

Seit Version 1.6 stellt das laufende Skript eine mobile Seite bereit:
`http://<Shelly-IP>/script/<Skript-ID>/flurwache`. In der Einrichtung wird der Link
nach Auswahl des installierten Flur-Skripts angezeigt. Zuhause im WLAN öffnen,
unterwegs über ein eingerichtetes VPN ins Heimnetz.

Für 1 oder 3 Stunden, eigene Minuten oder bis zu einer Uhrzeit pausieren. Erst die
Speicherbestätigung gilt. Die Pause endet automatisch; danach startet die volle
Wartezeit innerhalb der Aktivzeit neu. Das Ende wird im KVS gespeichert und nach
Neustart wieder gelesen. Eine laufende Alarmkette muss zuerst quittiert werden.
Bei unbekanntem Speicherstatus oder unklarer Gerätezeit werden neue Ketten
zurückgehalten. Details: [Einrichtung](docs/Einrichtung.md).

## Eigene Daten

Diese Projektfassung enthält keine persönlichen Pushover-Schlüssel,
Telefonnummern oder tatsächlichen Geräteadressen. Die Werte werden erst lokal
im Formular oder im Skript ergänzt. Einstellungen werden nicht automatisch im
Browser gespeichert. Ein JSON-Export lässt Pushover-Schlüssel standardmäßig weg;
das Gerätekennwort wird nie exportiert. Generierte Skripte und ausdrücklich mit
Schlüsseln exportierte Einstellungen sind privat aufzubewahren und nicht ins
Repository zu übernehmen. Die .gitignore enthält dafür typische Dateinamen.

## Grenzen

Dies ist eine ergänzende Test- und Automatisierungslösung. Strom, Netzwerk,
Internet, Sensor-Empfang und Pushover müssen funktionieren. Ausbleibende
Sensor-Telegramme werden nicht gesondert überwacht. Nach einem Skript-/Geräte-
neustart gehen lokale Timer und Alarmkennungen verloren. Bestätigte Schlafpausen
werden separat gespeichert und bei gültiger Gerätezeit fortgesetzt. Verschlüsselte
BTHome-Nutzdaten werden nicht entschlüsselt. Ein erfolgreicher Upload oder ein
laufendes Skript beweist noch keine Alarmzustellung; beide Stufen praktisch testen.

## Dateien und Dokumentation

- [index.html](index.html): vollständige Einrichtungsanwendung.
- [Shelly_Flur_Pushover_15min.js](Shelly_Flur_Pushover_15min.js): separate Skriptvorlage.
- [Einrichtung](docs/Einrichtung.md): Bedienung und direkte Übertragung.
- [Skript und Testablauf](docs/Skript_und_Tests.md): Verhalten, Zeitfenster und Grenzen.

## Entwicklung und Prüfung

Die HTML-Datei enthält dieselbe Skriptvorlage wie die separate JavaScript-Datei.
Der lesbare Quelltext liegt in `src/Flurwache.js`. Für einen neuen Build:

```sh
npm ci
python3 tools/sync_pause_page.py
npm run build:runtime
python3 tools/sync_template.py
python3 tools/check_project.py
```

`sync_pause_page.py` erzeugt ASCII-Flash-Datensätze in `web/flash-resource.txt`.
`build:runtime` setzt sie als einzeiligen Kommentar vor den Programmcode.

Terser ist nur ein Entwicklungswerkzeug auf dem Rechner. Der Build deaktiviert
logische Kompression und Eigenschaftsumbenennung. Interne globale/lokale Namen
werden gekürzt, öffentliche Konstanten bleiben erhalten. `runtime-symbols.json`
ermöglicht den Tests den Zugriff auf interne Zustände. `runtime-build.json`
verknüpft lesbaren Quelltext und Gerätefassung über SHA-256. Die Projektbudgets
von 20.000 ausführbaren Quelltextbytes und 32.000 gespeicherten Dateibytes sind
keine allgemeinen Shelly-Speichergrenzen und ersetzen keine Heap-Messung.

Die Tests laufen standardmäßig gegen die ausgelieferte kompakte Fassung.
Mit `FLURWACHE_TEST_READABLE=1` werden dieselben Szenarien gegen den lesbaren
Quelltext ausgeführt. Die HTML braucht zum Erzeugen/Übertragen keine Bibliothek.

`node tests/pause.cjs` prüft 20 zusätzliche Pausen-Szenarien mit simuliertem
HTTPServer und KVS, ohne echte Gerätezugriffe.

`node tests/siren.cjs` prüft 16 zusätzliche Sirenen-Szenarien mit simulierten
Schaltbefehlen, Pushover-Antworten und Schaltfehlern.

`node tests/schedule.cjs` prüft 25 Zeitfenster- und Quittierungs-Szenarien mit simuliertem Shelly
und simulierten HTTP-Aufrufen. `python3 tools/check_project.py` prüft, dass die
Vorlagen übereinstimmen und keine bekannten privaten Werte enthalten sind.

Die ursprüngliche Einrichtung wurde zusätzlich mit 40 simulierten DOM-/Geräte-
Prüfungen und zehn Alarmabläufen getestet. Für Version 1.2 wurden zusätzlich
sechs Fehlerszenarien der Übertragung simuliert. Die GitHub-Fassung verwendet leere
persönliche Eingaben; die echte Geräteverbindung und die Telefon-Bedienung
müssen nach Einrichtung vor Ort getestet werden.

## Quellen

- [Shelly Switch API](https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Switch/)
- [Shelly Script API](https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Script/)
- [Shelly Gerätezeit](https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Sys/)
- [Shelly Anmeldung](https://shelly-api-docs.shelly.cloud/gen2/General/Authentication/)
- [Pushover API](https://pushover.net/api)
- [Pushover Quittierungen](https://pushover.net/api/receipts)
- [Eigene Pushover-Töne](https://blog.pushover.net/posts/2021/3/custom-sounds)

Stand 18.12.2026 · Anwendung 1.6.8.
