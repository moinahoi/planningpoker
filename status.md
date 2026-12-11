# Projekt-Status

Fortlaufende Übersicht aller Features und Änderungen über Sessions hinweg.

## 2026-12-11

| Änderung | Bereich | Status | Notiz |
| --- | --- | --- | --- |
| `test-assets` in `.gitignore` aufnehmen | Repo / `.gitignore` | Erledigt | Lokale Referenz-Assets unter `/test-assets` werden von Git ignoriert |
| Zufällige Starthaltestelle | Server / `HomePage` | Erledigt | Neue Spiele starten an einer zufälligen Hamburger Station (`crypto.randomInt`), auch die Startseite wählt zufällig |
| Parallax per URL-Parameter steuern | UI / `SubwayScene`, `parallax` | Erledigt | `?parallax=0`/`off`/`false` schaltet Parallax aus, `?parallax=1`/`on`/`true` schaltet ein und bleibt bei interner Navigation erhalten |
| Avatar „Petra Park & Ride“ | Avatare / `SubwayAvatar`, Server | Erledigt | Neue P+R-Pendlerin (`parkandride`) inkl. responsivem Avatar-Grid & 2-spaltigem Switcher |
| Avatar „Señor Frozen“ | Avatare / `SubwayAvatar`, Server | Erledigt | Älterer Herr mit Schnauzbart im glitzernden Eis-Kleid, Schneeflocken-Magie & `BILLETE RABATO` (`frozen`) |
| Avatar „Flitz-Fiete“ (verbotener E-Scooter) | Avatare / `SubwayAvatar`, Server | Erledigt | Rebellischer Lime-E-Scooter mit `LI-ION`-Akku & `VERBOTEN!`-Schild (`escooter`) |
| Avatar „Tap Toni“ | Avatare / `SubwayAvatar`, Server | Erledigt | Kontaktloser Check-In-Tapper mit NFC-Wellen, Smartphone & `TAP·GO`-Karte (`taptoni`) |
| Avatar „Schleich-Sören“ (Fahren ohne Fahrschein) | Avatare / `SubwayAvatar`, Server | Erledigt | Nervöser Schwarzfahrer mit hochgeschlagenem Kragen, leerer Tasche & 1 %-Handy (`schwarzfahrer`) |
| Avatar „SAM Signiermaschine“ | Avatare / `SubwayAvatar`, Server | Erledigt | 19"-Rechenzentrum-HSM mit OLED-Visor, SAM-Chip, Schlüsselschalter & Krypto-Siegel (`sam`) |
| Wählbare Schätz-Metrik (Fibonacci / T-Shirt S–M–L–XL) | Server / `HomePage`, `GameRoom` | Erledigt | Metrik-Auswahl beim Spielstart (`fibonacci` oder `tshirt`), Deck-Validierung & T-Shirt-Tendenz im Tunnel |
| Lesbarkeit Start-Screen-Untertitel verbessern | UI / `HomePage` | Erledigt | Untertitel auf halbtransparenter dunkler U-Bahn-Kapsel mit hohem Kontrast platziert |
| Fahrgast-Limit still auf 20 erhöhen | Server / `hamburgTransit`, UI | Erledigt | `MAX_PLAYERS` auf 20 erhöht, 20 Waggon-Positionen ergänzt, alle schriftlichen Limit-Hinweise aus der UI entfernt |
| Zahnrädchen-Einstellungsmenü im Spiel | UI / `GameRoom`, `parallax` | Erledigt | Ton und Parallax-Effekt über Zahnrad-Popover im Spiel umschaltbar und im `localStorage` gespeichert |
| Eigene Schätz-Metrik (Name & Werte) | Server / `HomePage`, `GameRoom` | Erledigt | Freier Metrik-Name und eigene Kartenwerte (numerisch oder ordinal) beim Spielstart angebbar inkl. Live-Vorschau |
| Avatar „Franzi-Franzbrötchen“ | Avatare / `SubwayAvatar`, Server | Erledigt | Hamburger Zimt-Blätterteig-Legende mit Doppel-Spirale, Bäckereitüte & Dampfwolke (`franzbroetchen`) |
| Backend-Überlastungsschutz für 2-vCPU/2-GB-VPS | Server / `protection.js`, `index.js` | Erledigt | Max. 200 parallele Spiele, Socket- & IP-Limits, REST- & Emoji-Rate-Limits, 2-Min-Leer-TTL & 30-Min-Idle-TTL, 4-KB-WS-Buffer, `perMessageDeflate: false` |
| `README.md` aufräumen & aktualisieren | Doku / `README.md` | Erledigt | Verschlankt, Deployment/Coolify/Project-Structure/CI-Badge entfernt, Features (12 Avatare, Metriken, Settings) & `?parallax`-Query-Parameter dokumentiert |
| Start-Screen Hintergrund verschwommen & dunkler | UI / `SubwayScene` | Erledigt | `ambientOnly`-Modus erhält weichen 6px-Blur (`scale-[1.03]`), geringere Helligkeit und stärkeres Abdunkeln |
| Station HafenCity Univ. Architektur-Redesign | Grafik / `subwayTextures` | Erledigt | Cleanere Metall-Kassettenwände ohne Graffiti, HCU-Architektur-/Kunst-Ausstellungsposter und 6 große bunte Decken-Lampenkuben |
| Station St. Pauli Kiez-Gimmicks | Grafik / `subwayTextures` | Erledigt | Leuchtende Neon-Herzen entlang der Wand sowie HVV-Weghinweise zu Reeperbahn & Kiez-Penny |
| Station Feldstraße DOM- & FCSP-Gimmicks | Grafik / `subwayTextures`, `hamburgTransit` | Erledigt | Hamburger-DOM-Leuchtkästen (Riesenrad & Wilde Maus), FCSP/Millerntor-Tags, Totenkopf-Stencils & braun-weiß-rote Akzente |
| Station Landungsbrücken vorbeifliegende Möwe | Animation / `SubwayScene` | Erledigt | Gelegentlich vorbeigleitende Elbmöwe mit animiertem Flügelschlag (und manchmal geklautem Ticket) vor den Fenstern & Türen |
| `parallax`-Query-Parameter entfernen & Doku aktualisieren | UI / `parallax`, `README.md` | Erledigt | URL-Parameter-Parsing entfernt (Steuerung erfolgt über das Zahnrad-Einstellungsmenü), `README.md` auf aktuellen Stand gebracht |
| Release `v2.2.0` | Release | Erledigt | Version auf `2.2.0` in Root, Server und Client gebumpt, getaggt (`v2.2.0`) und gepusht |

## 2026-12-07

| Änderung | Bereich | Status | Notiz |
| --- | --- | --- | --- |
| Fortlaufende `status.md` + Regel in `AGENTS.md` | Doku / Prozess | Erledigt | Änderungen werden ab sofort sessionübergreifend protokolliert |
| Jeopardy-Wartemusik entfernen | Audio / `GameRoom` | Erledigt | `Jeopardy-theme-song.mp3` und Audio-Loop entfernt; Web-Audio-U-Bahn-Sounds bleiben |
| `rsms.me`-Font entfernen | Styling / `index.html`, `subwayTextures` | Erledigt | Externes Stylesheet und `Inter var`-Referenzen entfernt, Fallback auf `DIN Alternate` / `system-ui` |
| Header-Menü ins Spielfeld integrieren | UI / `GameRoom` | Erledigt | Schwebende halbtransparente Decken-HUD-Kapseln über `SubwayScene` (ohne `backdrop-blur`), `banner`-Landmark erhalten |
| Hintergrund während Fahrt abdunkeln & Score-Spotlights | UI / `SubwayScene`, `GameRoom`, `index.css` | Erledigt | Tunnelfahrt deutlich dunkler/ruhiger, aufgedeckte Seats über `frontCanvas` gehoben, jeder Score mit Lichtkegel, Halo und größerem Ticket |
| U-Bahn-Fahrt verlangsamen & weiter abdunkeln | UI / `SubwayScene` | Erledigt | `MAX_SPEED` auf `1200` px/s, ruhigere Streaks/Shake/Staub, stärkere Tunnel- und Waggon-Abdunklung |
| Game-ID bei direktem `/game/:gameId`-Link im neuen Fenster behalten | Routing / `GameRoom`, `HomePage` | Erledigt | Weiterleitung auf `/invite/:gameId` (mit `replace: true`) statt `/` bei fehlendem Namen; `trim()`-Abgleich gegen Redirect-Schleife |
| Release `v2.1.0` | Release | Erledigt | Version auf `2.1.0` in Root, Server und Client gebumpt, getaggt (`v2.1.0`) und gepusht |

## Basisstand (Archiv)

| Änderung | Bereich | Status | Notiz |
| --- | --- | --- | --- |
| Release `v2.0.0` — Hamburg U-Bahn Redesign | Gesamt | Erledigt | 2.5D-Szene, 5 animierte ÖPNV-Avatare, 8 Stationen, Emoji-Werfer |
