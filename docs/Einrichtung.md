# Flurwache – die HTML-Anwendung für deine Shelly-Alarmkette

Stand: 08.12.2026 · Version 1.3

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
  die Überwachung weiterhin auf eine Sensormeldung.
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

Bewegung setzt den Countdown weiterhin zurück. Steht der Sensor bei deiner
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
gesetzt und optional der Start geprüft. Andere Skripte und der Schaltausgang der
Steckdose werden nicht verändert.

Die vorherige Skriptdatei lässt sich über **Vorheriges Skript sichern** herunterladen.
Diese Sicherung kann ebenfalls Schlüssel enthalten. Sie liegt bis zum Download nur
im Arbeitsspeicher; beim Schließen der Seite geht diese Sitzungskopie verloren.
Bei Übertragungsfehlern versucht die Anwendung, den gesicherten Code und die bisherige
Konfiguration wiederherzustellen. Ein Neustart des alten Skripts stellt dessen
vorherige Timer oder Alarmkennungen nicht wieder her.

Bei unterbrochener Verbindung kann die Wiederherstellung unbestätigt bleiben.
Dann den Zustand direkt im Shelly-Editor prüfen und bei Bedarf die gesicherte
Datei einfügen. Die Anwendung zeigt einen solchen Fehler im Einrichtungsprotokoll.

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

Es gibt eine tägliche Aktivzeit/Ruhepause, aber keine Abwesenheitspause, permanente
Alarmhistorie oder gesonderte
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

## Technische Quellen

- Shelly Script-API: https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Script/
- Shelly Fehlercodes: https://shelly-api-docs.shelly.cloud/gen2/General/CommonErrors/
- Shelly Anmeldung: https://shelly-api-docs.shelly.cloud/gen2/General/Authentication/
- Shelly Gerätezeit: https://shelly-api-docs.shelly.cloud/gen2/ComponentsAndServices/Sys/
- Shelly RPC: https://shelly-api-docs.shelly.cloud/gen2/General/RPCChannels/
- Pushover API: https://pushover.net/api
- Pushover Quittierungen: https://pushover.net/api/receipts
- Eigene Töne: https://blog.pushover.net/posts/2021/3/custom-sounds
