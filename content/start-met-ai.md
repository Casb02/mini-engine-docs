---
title: Maak een spel met je AI-agent
nav_title: Start met AI
description: Plak één korte opdracht in Codex, Claude Code of Cursor. Je agent installeert de CLI, vraagt wat voor spel en welke stijl je wilt, maakt het eerste spel en zet het klaar in je browser.
section: Start
order: 2
---

# Maak een spel met je AI-agent

Heb je een AI-agent op je computer, zoals Codex, Claude Code of Cursor? Dan hoef je zelf geen commando's te typen. Je plakt één korte opdracht en de agent doet de rest: hij installeert de Mini Engine CLI, vraagt wat voor spel je wilt maken en in welke stijl, maakt het eerste spel en zet het klaar in je browser. Daarna zeg je gewoon wat je anders wilt.

Je hebt er geen account en geen dev-key voor nodig. Alles gebeurt op je eigen computer.

## Wat je nodig hebt

- Een computer met Windows, macOS of Linux.
- Node.js 22 of nieuwer. Weet je niet of je het hebt? De agent kijkt het na. Is het te oud, dan installeer je de LTS-versie van [nodejs.org](https://nodejs.org) en begin je opnieuw.
- Een AI-agent die commando's op je computer mag uitvoeren, zoals Codex, Claude Code of Cursor.

## Geef dit aan je agent

Maak een nieuwe, lege map, bijvoorbeeld *Mijn spel*, en open je agent in die map. Plak dan deze opdracht:

```prompt
Ik wil een spel maken met Mini Engine. Lees de instructies op
https://raw.githubusercontent.com/Casb02/mini-engine-docs/main/agent/START.md
helemaal en volg ze stap voor stap. Werk in deze map.
Kun je zelf niet op internet? Haal ze dan op met curl -fsSL <adres>, op Windows met (Invoke-WebRequest <adres> -UseBasicParsing).Content, en vraag mij om goedkeuring.
```

De opdracht verwijst naar de [volledige instructies voor de agent](https://github.com/Casb02/mini-engine-docs/blob/main/agent/START.md). Die werken we bij als de CLI verandert; de opdracht hierboven blijft hetzelfde.

## Wat er gebeurt

1. De agent kijkt of Node.js er is.
2. Hij installeert de Mini Engine CLI. Daarvoor heeft hij internet nodig, en meestal vraagt je agent je om dat goed te keuren. Kies dan *Ja*.
3. Hij vraagt wat voor spel je wilt maken. Eén zin is genoeg, zoals *een quiz over onze familie* of *om de beurt dobbelen*.
4. Hij vraagt welke stijl je wilt (zie hieronder). Kies je een eigen stijl, dan stelt hij nog een paar korte vragen: de sfeer, de kleuren, waar het op lijkt en voor wie het is.
5. Hij maakt een eerste, kleine versie van je spel. Hij schrijft er een `AGENTS.md` bij: een briefje voor zichzelf en voor elke andere agent over hoe jouw spel in elkaar zit en welke stijl je koos.
6. Hij start het spel. Er gaat een venster open dat moet blijven openstaan, en je browser toont het spel op `http://127.0.0.1:3170`. Ook hiervoor vraagt je agent soms om goedkeuring.
7. Hij legt uit hoe je verder kunt.

## De stijlen

| Stijl | Hoe het eruitziet |
| --- | --- |
| Licht en rustig | Lichte achtergrond, rustige kleuren. Past bij bijna alles, vooral overdag. |
| Donker | Donker en rustig, prettig op een tv in een kamer met gedimd licht. |
| Speltafel | Groen vilt met ivoren knoppen, zoals een kaarttafel. Voor dobbel-, kaart- en bordspellen. |
| Quizstudio | Diepblauw met goud, zoals een spelshow op tv. Voor quizzen en snelheidsspellen. |
| Eigen stijl | Jij beschrijft de sfeer, de agent maakt hem. |

De eerste vier zijn de thema's van MiniEngineUI, de rustige stijl van de spellen van Mini Engine zelf. Een eigen stijl bouwt daarop voort, met jouw kleuren en één blikvanger op het speelveld. Meer over de stijlen staat bij [bouwen met AI](ai/bouwen-met-ai.md#miniengineui).

## Spelen en verder bouwen

- **Uitproberen.** In je browser zie je de spelleider (dat ben jij) en twee nepspelers naast elkaar, zodat je alles in je eentje kunt proberen. Met *Speler toevoegen* komt er iemand bij, met *Openen* krijgt een speler een eigen tabblad.
- **Iets veranderen.** Zeg het tegen je agent, bijvoorbeeld *maak de knoppen groter*, *voeg tien vragen over voetbal toe* of *het moet vrolijker*. Zodra hij iets opslaat, laadt het spel in je browser opnieuw.
- **Met echte telefoons.** Zeg *ik wil met telefoons spelen*. De telefoons moeten op dezelfde wifi zitten. Je computer vraagt dan misschien of Node.js het netwerk op mag: kies *Toestaan*, alleen voor privénetwerken.
- **Stoppen.** Sluit het venster waarin het spel draait.
- **Later verder.** Open je agent in de map van je spel en zeg *start mijn spel*. De agent leest `AGENTS.md` en weet weer hoe het zit.
- **Online zetten.** Wil je dat vrienden het via miniengine.nl spelen, dan is dat een aparte stap met een dev-key; zie [je game publiceren](publiceren/overzicht.md).

## Lukt het niet?

- **De agent zegt dat Node.js te oud is of ontbreekt.** Installeer de LTS-versie van [nodejs.org](https://nodejs.org), start je agent opnieuw en plak de opdracht nog een keer.
- **De agent kan de instructies niet ophalen.** De opdracht zegt hoe hij ze dan zelf ophaalt; keur dat goed. Lukt het nog niet, plak dan de [volledige instructies](https://github.com/Casb02/mini-engine-docs/blob/main/agent/START.md) zelf in het gesprek.
- **De browser toont niets.** Kijk of het venster met het spel nog openstaat en ga zelf naar `http://127.0.0.1:3170`. Staat het venster niet open, vraag je agent dan om het spel te starten.

Liever zelf de commando's typen? Begin dan bij [je eerste game](game-bouwen/eerste-game.md).
