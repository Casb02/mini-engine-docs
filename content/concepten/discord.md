---
title: Spelen in Discord
nav_title: Discord
description: Sinds 0.12 is Mini Engine ook een Discord-activiteit. Vrienden in een voicekanaal spelen met hun Discord-account, zonder kamercode. Wat er voor een spel verandert, en waar je op let.
section: SDK
group: Concepten
order: 7.8
---

# Spelen in Discord

Sinds Mini Engine 0.12 start je een spel ook in Discord. Vrienden in een voicekanaal openen Mini Engine via de App Launcher. Wie als eerste binnen is, kiest een spel en wordt spelleider; wie daarna komt, krijgt vanzelf een stoel met zijn Discord-naam. Een kamercode, de joinpagina en een eigen naam intypen zijn er niet bij.

Een spel hoeft er niets voor te doen. Het draait in hetzelfde iframe als op een kamerpagina en vindt zijn stoel op dezelfde manier: `loadSession(code, role)` met de code uit `?room=`. Welke spellen in de kiezer staan, bepaalt de beheerder van de server.

## Wat er anders is

| | In de browser | In Discord |
| --- | --- | --- |
| Spelleidermodus | Wat de maker kiest | Altijd `playing`: de kiezer speelt mee en is de scheidsrechter. Een spel zonder `playing` in `host_modes` staat niet in de kiezer |
| Gedeeld scherm | Als het spel er een heeft | Uit (`display_enabled: false`): iedereen heeft een eigen scherm |
| Later instappen | Als het spel het ondersteunt | Uit. Wie later komt, wacht en krijgt een stoel zodra de kamer weer in de lobby staat |
| Namen | Wat de speler intypt | De Discord-naam, hooguit 24 tekens; bij een dubbele naam komt er een nummer achter (`Ada 2`) |
| Herladen of ander apparaat | De stoel hoort bij het tabblad | Dezelfde stoel, met een nieuw token: het oude stopt meteen |
| Accounts | Optioneel, met achievements | Gasten: geen achievements en geen "laatst gespeeld" |

## Waar je op let

- **Formaten.** Op een computer is het venster groot en liggend, op een telefoon staand. Discord kan de activiteit ook klein naast het gesprek tonen (picture-in-picture, rond 400×225). Een spel dat op een telefoon en op een tv werkt, werkt hier meestal ook.
- **De spelleider is een speler.** Bij een browser-hostgame draait de scheidsrechter in de browser van de kiezer. Sluit die de activiteit, dan wacht het spel tot die terugkomt, net als in de browser. Toon dat zoals je nu al doet met `host_connected`. Komt de spelleider niet terug, dan kan een ander een nieuw spel kiezen; de partij van nu stopt dan.
- **Rechten van het venster.** Fullscreen, het klembord, een wake lock en autoplay kunnen in het venster van Discord geweigerd worden. Vang zo'n weigering op (`.catch(() => {})`) en laat het spel gewoon doorgaan.
- **Links naar buiten.** Een link met `target="_top"`, zoals "Naar de start", zou Discord zelf wegsturen. De activiteit vangt hem op en opent haar eigen menu. Laat zulke links dus gewoon staan.
- **Uitnodigen.** Iedereen in het voicekanaal kan al meedoen. Een kamercode of QR-code in je spel kan blijven staan, maar heeft in Discord weinig zin.
- **Opslag.** `localStorage` werkt, maar Discord kan het wissen en het is gescheiden van de gewone site. Bewaar er alleen voorkeuren in, zoals een thema.
- **Geen externe adressen.** Discord laat alleen verkeer naar de eigen server door. Een spel dat alles uit de eigen assets laadt, zoals de CSP van Mini Engine al vraagt, merkt daar niets van.
