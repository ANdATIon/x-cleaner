# X Temizleyici (X-Aufräumer)

[English](README.md) · [Türkçe](NASIL-KULLANILIR.md) · **Deutsch** · [Español](README.es.md) · [Français](README.fr.md)

Eine Browser-Erweiterung (Manifest V3, für Brave gemacht), die rechts oben auf X ein kleines Panel einblendet. Sie archiviert den geöffneten Chat, markiert archivierte Nachrichten und löscht deine Nachrichten und Beiträge. Sie sendet keine Daten; sie drückt für dich die Schaltflächen auf dem Bildschirm.

> **Das Panel ist auf Türkisch.** Unten stehen die Namen so, wie sie erscheinen, mit Übersetzung. Die Oberfläche von X muss auf **Englisch oder Türkisch** stehen.

## Zuerst lesen

- **Löschen ist endgültig.** Erst archivieren.
- **Nachrichten der anderen Person kannst du nicht aus ihrem Konto löschen.** „Für alle löschen“ gibt es nur bei eigenen Nachrichten (außer in Gruppen, die du verwaltest). Fremde kannst du nur bei dir entfernen.
- **X verbietet die Automatisierung seiner Website.** Dein Konto kann eingeschränkt oder gesperrt werden; Zufallspausen beseitigen dieses Risiko nicht. Verkürze die Wartezeit nicht.
- Das Löschen durch Durchsuchen des Chats wurde auf dem echten X ausprobiert. **Löschen aus dem Archiv** und **doppelte Prüfung** wurden nur im künstlichen Chat getestet: beginne mit dem Limit **1**.
- Keine Gewähr. Nutzung auf eigene Gefahr.

## Installation (einmalig)

1. `brave://extensions` in die Adresszeile eingeben.
2. Rechts oben den **Entwicklermodus** einschalten.
3. **Entpackte Erweiterung laden** → den Ordner `x-temizleyici` wählen.
4. Unter **Details** bei Bedarf **In privaten Fenstern zulassen** einschalten.
5. x.com öffnen (oder F5 drücken). Das Panel erscheint rechts oben.

Nach einem Update: in `brave://extensions` auf **↻** drücken, dann **F5** im X-Tab. Nicht während eines laufenden Löschvorgangs.

## Archiv – `Arşivle` (löscht nichts)

Chat öffnen → **Arşivle** (Archivieren) → eines wählen:

- **Eski arşive yalnız yenileri ekle** (nur Neues zum alten Archiv hinzufügen): alte Datei `X-Arsiv_…html` wählen. Es wird von unten nach oben gelesen, nach 30 bereits archivierten Nachrichten gestoppt und eine **neue Datei** heruntergeladen. Die alte bleibt.
- **Baştan hepsini arşivle** (alles archivieren): liest den ganzen Chat.

Die Datei öffnet sich per Doppelklick als Chatansicht. **Sie enthält deine privaten Nachrichten unverschlüsselt.** Videos und Sprachnachrichten werden nicht gespeichert.

### Zeichen neben den Nachrichten

- **✓ a1b2c3** – im Archiv.
- **● yok a1b2c3** – nicht im Archiv.

Der sechsstellige Code steht auch in der Archivdatei. Verglichen wird die vollständige Nachrichten-ID von X. Für die Zeichen werden nur IDs (kein Text) auf deinem Rechner gespeichert. Vergessen: **Gelişmiş → Bu sohbetin arşiv kaydını unut**.

**Tüm sohbeti kontrol et** (ganzen Chat prüfen) zählt fehlende Nachrichten; **Eksikleri arşive ekle** ergänzt sie.

## Nachrichten löschen – `Mesajları sil`

Entweder **eigene Nachrichten (für alle)** oder **die der anderen Seite (nur für dich)**; nie beides in einem Durchlauf.

### Damit nie „Nur ich“ gedrückt wird

Bei eigenen Nachrichten zeigt **Löschen** die Zeile **Nur ich** und darunter in Rot **Alle**, das ohne zweite Warnung löscht (englisch: **Just me** / **Everyone**). Das Programm drückt nur zwei Zeilen: **Delete**, dann **Everyone**.

1. Die Nachricht muss nach zwei getrennten Merkmalen der Seite deine sein, sonst wird sie übersprungen.
2. Die Zeile muss genau **Everyone** / **Herkes** heißen, einzig und **rot** sein. Sonst wird nichts gedrückt.
3. Jeder Klick auf **Just me** / **for me** wird blockiert, und das Löschen stoppt.
4. Am Ende zählt das Protokoll die tatsächlich gedrückten Zeilen.

### Erstes Löschen

1. Archivieren.
2. `test` in den Chat schreiben.
3. **Prova (silmez)** (Probelauf, löscht nichts): die Zeile, die gedrückt würde, wird gelb umrahmt. Liegt der Rahmen auf **Everyone**, mit **Evet** (ja) bestätigen.
4. **En fazla** (höchstens) auf **1**, zweimal **Sil** (Löschen) drücken. `test` sollte verschwinden.
5. Danach 10, dann leer lassen (alle).

Der Probelauf ist einmal pro neuem Tab und nach jedem Update nötig.

### Startpunkt

- Von der letzten Nachricht rückwärts / von der ersten vorwärts.
- Von der Bildschirmposition aus rückwärts / vorwärts.
- **Şu koddan başla** (ab diesem Code): sechsstelligen Code eingeben.
- **Kaldığım yerden** (fortsetzen): wird nach einem Löschen automatisch gewählt.

X kann nicht direkt zu einer Nachricht springen; das Programm scrollt dorthin. Nachrichten ohne **Everyone** werden einmal versucht und dann übergangen.

### Aus dem Archiv löschen, nach Code

Die Liste der zu löschenden Nachrichten kommt aus deiner Archivdatei.

1. **Arşivden: koddan eskiye** (ab Code zu älteren) oder **koddan yeniye** (zu neueren) wählen.
2. **Arşiv dosyasını seç** (Archivdatei wählen).
3. Startcode eingeben (leer = ab der neuesten / ältesten).
4. Anzahl eingeben. **Say** (zählen) zeigt die Menge, ohne den Chat anzufassen.
5. Zweimal **Sil**.

Berührt werden **nur die Nachrichten dieser Liste**; bereits fehlende werden übergangen. Danach wird ein **neues Archiv** heruntergeladen, in dem gelöschte durchgestrichen und mit **Bu mesaj silindi** (gelöscht) markiert sind. Das Limit von X (500 in 15 Minuten) gilt weiter. Erfasst werden nur Löschungen ab Version 0.16.0. Mehrfachdownloads ggf. erlauben.

## Doppelte Prüfung – `İkili doğrulama` (löscht nichts)

Bereich **Arşiv** → **İkili doğrulama** → Archivdatei wählen. Jede Nachricht wird im Chat gesucht (✓), dann wird erneut gescannt (✓✓). Gelöschte erscheinen als **⌫** und zählen nicht als Problem; „gelöscht“ markierte, die noch da sind, erscheinen rot. Bei langen Chats dauert es Minuten; Tab im Vordergrund lassen.

## Nicht das Falsche löschen

- Gelöscht wird nur ab dem Startpunkt, in der gewählten Richtung, **der Reihe nach**. Scrollst du währenddessen, kehrt das Programm zurück oder stoppt.
- Während eines Durchlaufs neu gesendete Nachrichten bleiben unberührt.
- **Durdur** (Stopp) oder ein Chatwechsel schützt auch die Nachricht mit geöffnetem Menü.
- Die Bestätigung nennt den Startpunkt. Vor dem zweiten Klick lesen.
- Ein Datumsbereich geht nur bei „von der ersten“ und „von der letzten“. Ohne lesbares Datum wird nicht gelöscht.

## Beiträge löschen – `Gönderiler`

1. Im Tab **Gönderiler** ein Datum wählen.
2. **Bu tarihten eskileri aramada aç** (ältere in der Suche öffnen).
3. Nach dem Neuladen Datum erneut wählen, Limit **1**, zweimal **Sil**. Benutzernamen eintragen, falls leer.
4. Der Link **aç** im Protokoll sollte „Seite existiert nicht“ zeigen.

Das Profil zeigt nur etwa die letzten 3200 Beiträge; für ältere die Suche nutzen.

## Wartezeiten und Pausen

- Zufällige Wartezeit (Standard 2 – 2,5 s) nach jedem Löschen.
- Optionale Pausen, z. B. 5 Minuten nach je 40 Löschungen.
- Verlangt X zu warten, wartet das Programm; nach drei Pausen ohne Erlaubnis stoppt es.
- X sendet bei Löschanfragen einen Zähler (bei Beiträgen 50 pro Zeitfenster beobachtet). Das Panel zeigt ihn und wartet. Gelesen werden nur die Antwort-Header der Löschanfragen.

## Tests

Die Tests laufen mit einem künstlichen Chat und kontaktieren X nie:

```
python -m http.server 8765 --bind 127.0.0.1
```

Dann `http://localhost:8765/test/guvenlik.html` öffnen.

## Wenn etwas nicht klappt

**Gelişmiş → İncele (silmez)** erstellt einen Bericht ohne Nachrichtentext, Benutzernamen oder IDs. Hänge ihn an ein Issue an. Den X-Tab im Vordergrund lassen und das Fenster nicht ganz verdecken.
