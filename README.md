# Reben-Intervall-Timer

Eine sehr einfache Flask/PWA-App zum Wässern von Reben.

## Zweck

Du gibst ein Intervall in Sekunden und die Anzahl Rebstöcke ein. Nach jedem Intervall piepst die App, damit du mit dem Schlauch zur nächsten Rebe weitergehst.

## Funktionen

- Intervall in Sekunden, Standard 10
- Anzahl Stöcke, Standard 350
- Start
- Abbrechen
- Anzeige aktueller Stock
- Anzeige Restzeit
- Fortschrittsbalken
- Pieps mit Web Audio API
- Vibrationssignal, falls vom Gerät unterstützt
- Speichern der letzten Eingaben im Browser
- PWA mit Manifest und Service Worker
- Screen Wake Lock, falls vom Gerät/Browser unterstützt

## Wichtiger Hinweis zu Smartphones

Eine Web-App kann bei wirklich gesperrtem Bildschirm nicht auf jedem Gerät und in jedem Browser zuverlässig weiterpiepsen. Diese App versucht deshalb, beim Start einen Screen Wake Lock zu setzen. Dadurch soll der Bildschirm während des Timers aktiv bleiben.

Wenn Wake Lock auf deinem Gerät nicht verfügbar ist, zeigt die App eine Warnung. Dann solltest du den Bildschirm während des Wässerns eingeschaltet lassen.

## Lokal starten

```bash
pip install -r requirements.txt
python app.py
```

Dann im Browser öffnen:

```text
http://localhost:5000
```

## Render Deployment

Render-Einstellungen:

```text
Build Command:
pip install -r requirements.txt

Start Command:
gunicorn app:app
```

Die App braucht keine Datenbank und keine Umgebungsvariablen.

## Anpassung

- Titel ergänzt mit Rebbgut Bertram Zehnder.
- Pieps lauter, höher und etwas länger eingestellt.
