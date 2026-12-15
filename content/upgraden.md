---
title: Upgraden
nav_title: Upgraden
description: Wat je met een bestaand spel doet bij de overstap van Mini Engine 0.4 naar 0.5, van 0.5 naar 0.6, van 0.6 naar 0.7, van 0.7 naar 0.8, van 0.8 naar 0.9, van 0.9 naar 0.10, van 0.10 naar 0.11, van 0.11 naar 0.12, van 0.12 naar 0.13, van 0.13.0 naar 0.13.1, van 0.13.1 naar 0.13.2 en van 0.13.2 naar 0.14.0, en welke SDK en CLI daarbij horen.
section: Start
order: 2
---

# Upgraden

Mini Engine, de SDK en de CLI krijgen af en toe een nieuwe versie. Op deze pagina staat per stap wat je met een bestaand spel moet doen, wat er nieuw is als je het wilt gebruiken, en wat vanzelf goed gaat. Sla je een versie over, loop dan de stappen na elkaar door. Van 0.4 naar 0.14.0 zijn het er twaalf.

Een spel dat werkte, blijft werken. Manifests, kamers en sets van een oudere versie blijven geldig, en nieuwe velden zijn optioneel. De meeste stappen gaan over je gereedschap, je links en hoe je spel op een telefoon past.

## Eerst: welke versie heb ik?

Er zijn drie onderdelen, elk met een eigen versienummer: Mini Engine op de server, de SDK in je spel en de CLI op je eigen computer.

```sh
me --version     # de versie van de CLI
me doctor        # of er een nieuwere CLI is, en welke versie van Mini Engine de server draait
```

`me doctor` vraagt de versie van de server op bij [`GET /api/health`](api/games.md#get-api-health). Dat adres is openbaar, dus het kan ook zonder CLI:

```sh
curl https://miniengine.nl/api/health
```

Het antwoord is `{ "status": "ok", "version": "…" }`, met in `version` de versie van Mini Engine op die server. Publiceer je naar een andere server, vraag het dan daar op.

Je spelpagina's laden de SDK van de server, op `/sdk/mini-engine.js`. Die werk je dus niet zelf bij. Je spel heeft wel een eigen kopie van de types voor je editor, in `types/mini-engine.d.ts`. De eerste regel van dat bestand noemt de versie van de SDK waar het uit komt.

Deze versies horen bij elkaar:

| Mini Engine | SDK | CLI |
| --- | --- | --- |
| 0.4 | 0.3.1 en 0.3.2 | 0.4.0 en 0.4.1 |
| 0.5.0 | 0.5.0 | 0.5.0 |
| 0.5.1 | 0.5.1 | 0.5.1 |
| 0.5.2 tot en met 0.5.5 | 0.5.2 | 0.5.2 |
| 0.6.0 tot en met 0.6.5 | 0.6.0 | 0.6.0 |
| 0.7.0 en 0.7.1 | 0.6.0 | 0.7.0 |
| 0.8.0 | 0.7.0 | 0.8.0 |
| 0.8.1 | 0.7.1 | 0.8.1 |
| 0.9.0 | 0.7.2 | 0.9.0 |
| 0.10.0 | 0.8.0 | 0.10.0 |
| 0.11.0 | 0.9.0 | 0.11.0 |
| 0.12.0 | 0.9.0 | 0.11.0 |
| 0.13.0 en 0.13.1 | 0.9.0 | 0.11.0 |
| 0.13.2 | 0.9.1 | 0.11.1 |
| 0.14.0 | 0.9.1 | 0.11.1 |

De client in de SDK bleef van 0.5.0 tot en met 0.6.0 gelijk; die versies brachten types, startsjablonen en skills. SDK 0.7.0 geeft `ApiClient` drie methoden voor afbeeldingen erbij, en SDK 0.7.1 een om ruimte voor afbeeldingen aan te vragen. In SDK 0.7.2 sturen `getGames()` en `getGame(id)` de accountsessie mee, zodat ook [privéspellen](publiceren/overzicht.md#privespellen) meekomen. Mini Engine 0.6 en 0.7 serveren de client van SDK 0.5.2, die verder gelijk is; Mini Engine 0.8 serveert SDK 0.7.0, Mini Engine 0.9 SDK 0.7.2, Mini Engine 0.10 SDK 0.8.0, en Mini Engine 0.11 tot en met 0.13.1 SDK 0.9.0, ook op `/sdk/mini-engine.d.ts`. SDK 0.8.0 verwerkt de kleine frames van Mini Engine 0.10 zelf in `client.room` en geeft de websocketclient [timers](concepten/timers.md) en de klok van de server: `client.timers` en `client.clock`. Een spelpagina heeft de methoden van SDK 0.7 niet nodig: afbeeldingen uploadt een speler in de set-editor, en privéspellen toont de site zelf. `client.timers` en `client.clock` gebruikt een spelpagina wel; die krijgt ze van een server met 0.10. SDK 0.9.0 geeft de websocketclient [rust](concepten/rust.md) en [verzegelde enveloppen](concepten/enveloppen.md): `client.attention()` en `client.sealed`, die een spelpagina krijgt van een server met 0.11. `testGame` staat sinds SDK 0.9.0 niet meer in de SDK die de server serveert, maar in de test-entry van het pakket. SDK 0.9.1 brengt alleen types en sjablonen voor [`contents`](game-bouwen/package-en-manifest.md#contents); de client is byte voor byte die van 0.9.0, dus Mini Engine 0.13.2 en 0.14.0 serveren dezelfde `/sdk/mini-engine.js`, met de types van 0.9.1 op `/sdk/mini-engine.d.ts`. Haal de types voor je eigen kopie uit SDK 0.9.1, zoals hieronder.

Een nieuwere CLI en SDK werken met Mini Engine 0.5 en nieuwer. Wat een nieuwere versie van de server vraagt, staat er in deze documentatie steeds bij, zoals *sinds 0.5.1*. Zie ook [versies](sdk/overzicht.md#versies) bij de SDK.

## Je gereedschap bijwerken

Dit doe je bij elke stap. De nieuwste CLI brengt de startsjablonen en de skills van de nieuwste SDK mee.

```sh
npm install -g github:Casb02/mini-engine-cli   # de nieuwste CLI
me skill install --force                        # de AI-skills uit die CLI, over de oude heen
```

`--force` overschrijft ook wat je zelf in een skill hebt aangepast. Zonder `--force` blijft een oudere skill staan; `me doctor` meldt dat verschil.

Gebruik je de types in je editor of met `tsc`, vervang dan de kopie in je spel door die van SDK 0.9.1:

```sh
curl -o types/mini-engine.d.ts https://raw.githubusercontent.com/Casb02/mini-engine-sdk/v0.9.1/types/mini-engine.d.ts
```

Een spel uit het sjabloon `quiz-regels` heeft in `types/` ook een kopie van de SDK zelf en van de test-entry; die werk je bij zoals bij [testen zonder server](game-bouwen/spelregels.md#testen-zonder-server) staat.

Gebruik je het npm-pakket in een eigen project, installeer dan versie 0.9.1; zie [in een eigen project](sdk/overzicht.md#in-een-eigen-project).

Pas je daarna iets aan je spel aan, verhoog dan `version` in `manifest.json` en upload de nieuwe versie met `--activate`. Nieuwe kamers krijgen die versie; lopende kamers spelen door met de hunne. Zie [versies en kamers](publiceren/versies.md).

```sh
me game upload --activate
```

## Van 0.4 naar 0.5

Mini Engine 0.5.0 bracht realtime, achievements en eigen sets. In 0.5.1 tot en met 0.5.5 kwamen de meespelende maker, TV, een eigen icoon en een formulier voor eigen sets erbij. De SDK en de CLI gingen mee naar 0.5.

### Wat je moet doen

**Werk je gereedschap en de types bij**, zoals [hierboven](#je-gereedschap-bijwerken). Sinds SDK 0.5.0 geeft `roomInfo()` het type `RoomInfo`, met `runtime: 'host' | 'server'` in plaats van een gewone string. `register()` en `setEmail()` kregen een optioneel tweede argument met `turnstileToken`. Los de typefouten op die je daarna ziet.

**Vervang links naar `/demo` door `/home`.** De pagina's van Mini Engine staan sinds 0.5 onder `/home`. Een oude link onder `/demo`, zoals `/demo/join?room=CODE` in een uitnodiging, stuurt nog door naar hetzelfde pad onder `/home`, met de query erbij. Dat geldt alleen voor `GET`; andere verzoeken naar `/demo` geven `405`.

**Houd elke `enum` in `settings_schema` op hoogstens 64 waarden.** Een upload met een langere keuzelijst wordt geweigerd. `me dev` en `me game upload` melden het al op je eigen computer.

**Zet `required` in de volgorde van je formulier.** Sinds 0.5.5 toont de pagina voor een nieuwe kamer de instellingen in de volgorde van `required` in het `settings_schema`, en daarna de rest. Daarvoor stonden ze op alfabet. Zie [settings_schema](game-bouwen/package-en-manifest.md#settings-schema).

**Let bij een nieuw spel op de versie van de server.** Een nieuw spel uit de CLI biedt `playing` en `tv` aan. Mini Engine 0.5.0 weigert `playing`, en `tv` kan pas vanaf 0.5.2. Met `me doctor` zie je welke versie de server draait.

**Schreef je zelf een websocketclient?** Na `auth` stuurt de server naast `snapshot` nu ook `rt.values`, en later kunnen `rt.event`, `rt.value`, `rt.reset`, `rt.throttled` en `achievement` binnenkomen. Sla berichten over waarvan je het `type` niet kent. De SDK doet dat al. Zie [berichten van de server](api/websocket.md#berichten-van-de-server).

### Nieuw, als je wilt

| Sinds | Wat | Lees verder |
| --- | --- | --- |
| 0.5.0 | Realtime: snelle events en live waarden naast de spelstand | [Realtime](concepten/realtime.md) |
| 0.5.0 | Achievements in het manifest, die de host toekent | [Achievements](concepten/achievements.md) |
| 0.5.0 | Eigen sets: inhoud die spelers zelf maken en op hun account bewaren | [Eigen sets](concepten/eigen-sets.md) |
| 0.5.0 | `me dev`: je spel testen op je eigen computer | [me dev](publiceren/cli.md#me-dev) |
| 0.5.1 | De maker speelt mee (`playing`) | [Meespelen in een eigen spel](concepten/spelleidermodi.md#meespelen-in-een-eigen-spel) |
| 0.5.1 | Een eigen icoon (`icon`) | [icon](game-bouwen/package-en-manifest.md#icon) |
| 0.5.1 | Je eigen spellen aan of uit zetten op de accountpagina | [Aan of uit vanaf de accountpagina](publiceren/overzicht.md#aan-of-uit-vanaf-de-accountpagina) |
| 0.5.1 | De kamercode kopiëren en een QR-code om mee te doen, ook in MiniEngineUI | [MiniEngineUI](ai/bouwen-met-ai.md#miniengineui) |
| 0.5.2 | De maker is een tv (`tv`) | [TV](concepten/spelleidermodi.md#tv) |
| 0.5.3 | Een formulier voor eigen sets met platte velden | [Het formulier](concepten/eigen-sets.md#het-formulier-voor-je-eigen-soort-set) |

Gebruik je eigen sets, houd dan twee dingen in gedachten. Het formulier werkt alleen met veldnamen van 1 tot 64 tekens uit `A-Z`, `a-z`, `0-9`, `_` en `-` (sinds 0.5.4); andere namen krijgen de JSON-editor. En sets worden gecontroleerd tegen de actieve versie van je spel. Haal je in een nieuwe versie een soort weg, of maak je het schema strenger, dan kunnen spelers hun bestaande sets niet meer kiezen of opslaan.

### Geen actie nodig

- Manifests en kamers van 0.4 blijven geldig. Nieuwe velden zijn optioneel: zonder `achievements` en `set_kinds` zijn het lege lijsten, en zonder `host_modes` leidt de maker het spel zoals vroeger (`["moderator"]`).
- Je spel laadt de SDK van de server en krijgt de nieuwe client dus vanzelf. Je hoeft niets te bundelen.
- De Content-Security-Policy, de dev-key en het uploaden, activeren en terugrollen werken zoals in 0.4.

### Checklist

1. De CLI is bijgewerkt, de skills zijn opnieuw geïnstalleerd met `--force`, en `types/mini-engine.d.ts` komt uit de nieuwste SDK.
2. Er staan geen links meer naar `/demo`.
3. Elke `enum` in `settings_schema` heeft hoogstens 64 waarden.
4. `required` staat in de volgorde waarin het formulier de instellingen moet tonen.
5. Je spel heeft een nieuwe `version` en is geüpload met `me game upload --activate`.

## Van 0.5 naar 0.6

Mini Engine 0.6.0 is een vernieuwde site met spelkaarten. In 0.6.1 tot en met 0.6.5 kwamen de naam van de maker, linkvoorbeelden, een scherm dat vanzelf aan blijft en een kamer die past in het zichtbare deel van een telefoon erbij. De SDK en de CLI gingen naar 0.6.0, met startsjablonen, `me init` en `me doctor`. Kom je van 0.5.0 of 0.5.1, kijk dan ook bij [van 0.4 naar 0.5](#van-0-4-naar-0-5) naar wat er sinds 0.5.1 kwam.

### Wat je moet doen

**Werk je gereedschap, de skills en de types bij**, zoals [hierboven](#je-gereedschap-bijwerken). Oudere skills laten een spel nog zelf het scherm aanhouden en kennen het zichtbare deel van een telefoon niet. Met `me skill install --force` krijgt je AI-agent de nieuwe regels.

**Laat je spel passen in het zichtbare deel van de telefoon** (sinds 0.6.5). Het iframe van de kamer is precies zo groot als het deel van het browservenster tussen de adresbalk en de werkbalk: ongeveer 393×660 op een iPhone 15 of 16 in Safari, en 375×548 op een iPhone SE. Haal `min-height: 100vh` weg, want dan schuift de onderkant onder de werkbalk. Vul de pagina met `height: 100%` of `100dvh`, en houd de belangrijkste knop in beeld zonder te scrollen. Zie [op een telefoon](game-bouwen/rolpaginas.md#op-een-telefoon).

```css
html, body { height: 100%; }   /* niet: min-height: 100vh */
```

**Geef elke rolpagina een `theme-color`** (sinds 0.6.5). Na het laden neemt de kamerpagina de eerste `<meta name="theme-color">` van je pagina over waarvan `media` past, of die geen `media` heeft. Die kleur komt in de strook rond het iframe en in de balken van de browser. Zet in de `<head>` van elke rolpagina een tag voor licht en een voor donker. De kamerpagina leest ze bij het laden, en opnieuw als het kleurschema wisselt; een kleur die je tijdens het spel verandert, neemt ze niet over.

```html
<meta name="theme-color" content="#f3efe6" media="(prefers-color-scheme: light)">
<meta name="theme-color" content="#16201b" media="(prefers-color-scheme: dark)">
```

**Je eigen scherm-aan-code mag weg** (sinds 0.6.1). De kamerpagina houdt het scherm van elke telefoon en tv zelf aan met een Screen Wake Lock. Ze vraagt het opnieuw aan na een tik of een toets, ook in je spel, en als het tabblad terugkomt. Je eigen `navigator.wakeLock`-code is daarom niet meer nodig; laten staan kan geen kwaad. Onder `me dev` doet de kamerpagina dit niet.

**Haal `author` uit je manifest** (sinds 0.6.1). De server zet `author` zelf, op de weergavenaam van het account dat het spel uploadde, en een `author` in het manifest wordt genegeerd. De naam staat als *door …* op de spelkaart.

**Vervang links naar `/home/spellen` door `/home/games`** (sinds 0.6.1). Alle adressen van Mini Engine zijn Engels. Het oude adres stuurt door, met de query erbij. Na het bewaren van een set opent `/home/sets/{id}?saved`; `?opgeslagen` werkt nog.

### Nieuw, als je wilt

| Sinds | Wat | Lees verder |
| --- | --- | --- |
| 0.6.0 | Spelkaarten op `/home` en `/home/games`: je icoon groot op een vlak in de kleur van de rand van de tegel, de eerste zin van `description` als ondertitel, en labels voor spelers, tv, eigen sets en achievements. De pagina voor een nieuwe kamer toont de hele beschrijving. | [Op de spelkaart](game-bouwen/package-en-manifest.md#op-de-doos) |
| 0.6.0 | Op de accountpagina staan alle achievements van een spel als badges, ook die je nog niet hebt | [Achievements](concepten/achievements.md#server-of-spel) |
| CLI 0.6.0 | Startsjablonen, `me init`, `me doctor` en `me dev --lan` | [De me-CLI](publiceren/cli.md) |
| 0.6.1 | De naam van de maker op de spelkaart (`author`) | [GET /api/v1/games](api/games.md#get-api-v1-games) |
| 0.6.1 | Linkvoorbeelden en een deelafbeelding van je spel | [Linkvoorbeelden](publiceren/overzicht.md#linkvoorbeelden) |
| 0.6.3 | `?wake` achter de kamerlink toont of het scherm aan blijft, en sinds 0.6.5 ook de maat van het iframe | [Op een echte telefoon](game-bouwen/testen.md#op-een-echte-telefoon) |
| 0.6.4 | Een gedeelde link naar `/room/CODE/host` of `/room/CODE/player` opent bij een ander de pagina om mee te doen | [Een kamer op miniengine.nl](concepten/kamers-en-rollen.md#een-kamer-op-miniengine-nl) |

### Geen actie nodig

- 0.6.0 vernieuwde alleen de site. De API, de websocket, het manifest en het uploaden zijn gelijk gebleven.
- Manifests, kamers en sets uit 0.5 blijven geldig. Er zijn geen nieuwe verplichte velden.
- De client van de SDK is gelijk. SDK 0.6.0 heb je alleen nodig voor de types (`author`), de startsjablonen en de skills.
- In het iframe is `env(safe-area-inset-*)` 0. De kamerpagina houdt het iframe zelf vrij van de notch, de ronde hoeken en de thuisbalk. Een `max(12px, env(safe-area-inset-bottom))` in je CSS mag blijven staan.

### Checklist

1. De CLI, de skills en de types zijn bijgewerkt.
2. Er staat nergens meer `min-height: 100vh`, en de belangrijkste knop staat in beeld op 393×660 en 375×548.
3. Elke rolpagina heeft een `theme-color` voor licht en voor donker.
4. Het manifest heeft geen `author`; eigen scherm-aan-code is weg of mag blijven.
5. Links gaan naar `/home/games`, niet naar `/home/spellen`.
6. De rand van je icoontegel is effen en dekkend, en de eerste zin van `description` staat op zichzelf.
7. Je spel heeft een nieuwe `version`, is geüpload met `--activate` en getest op een echte telefoon, met `?wake` achter de kamerlink.

## Van 0.6 naar 0.7

Mini Engine 0.7.0 brengt uitgelichte spellen en zoeken, en Jeopardy is niet meer ingebouwd. Voor een eigen spel verandert er bijna niets. Er kwam geen nieuwe SDK: bij 0.7 hoort SDK 0.6.0. CLI 0.7.0 verandert niets aan de commando's die je gebruikt.

### Wat je moet doen

**Gebruik Jeopardy nergens meer.** Common Dice is nu het enige ingebouwde spel. De acties die de server voor Jeopardy afhandelde (`choose_team`, `buzz`, `select_clue`, `judge`, `reveal`, `reopen` en `close_clue`) en de foutcodes `buzzer_closed`, `teams_required`, `teams_locked` en `invalid_game_action` bestaan niet meer. Gebruikt een eigen client, script of test `game_id: 'jeopardy'`, of `listSets({ game_id: 'jeopardy' })`, stap dan over op Common Dice of op je eigen spel.

**Let bij de gamelimiet op de code, niet op de tekst.** Een account heeft standaard hoogstens 10 games, maar jouw limiet kan anders zijn. Zit je eraan, dan geeft de upload van een nieuw spel `409 quota_games`, met een melding als *Je hebt al 10 games. Verwijder er eerst een.* Een script dat op de tekst "10 games" let, laat je voortaan op `quota_games` letten. Nieuwe versies van een spel dat je al hebt, tellen niet mee. Heb je meer games nodig, vraag het dan aan wie de server beheert.

**Werk de CLI bij naar 0.7.0.** Met CLI 0.6.0 meldt `me doctor` een ✗ zolang er een nieuwere versie is.

**Lees je `GET /api/v1/games` zelf?** Het antwoord heeft naast `games` nu ook `featured`: de id's van hoogstens vier uitgelichte spellen, in hun volgorde. Er is alleen iets bijgekomen. De types van SDK 0.6.0 en 0.7.0 kennen `featured` nog niet. Zie [GET /api/v1/games](api/games.md#get-api-v1-games).

### Nieuw, als je wilt

- **Uitgelichte spellen.** De startpagina toont eerst de uitgelichte spellen en vult aan tot vier; op `/home/games` staan ze bovenaan. Wie de site beheert, kiest ze. Zelf stel je dat niet in.
- **Zoeken op `/home/games`.** Het zoekveld zoekt in de titel, de beschrijving, de naam van de maker en het id, zonder op hoofdletters of accenten te letten. De zoekopdracht staat in `?q=`, dus je kunt linken naar bijvoorbeeld `/home/games?q=quiz`. Zet in de titel en de beschrijving van je spel de woorden waarop mensen zoeken.
- **Het id `jeopardy` is vrij** voor een geüpload spel. `game_id_taken` geldt alleen nog voor `common-dice`.

### Geen actie nodig

- Het manifest, de regels voor uploads, kamers, de websocket, realtime, achievements en eigen sets zijn gelijk gebleven. Alleen de gamelimiet is nieuw.
- De SDK, de startsjablonen en de skills zijn gelijk. Je hoeft je spel niet opnieuw te uploaden.
- Sets voor Jeopardy blijven op **Mijn sets** staan, onder *Niet meer te spelen*. Spelers kunnen ze bekijken en verwijderen, maar er niet meer mee spelen.

### Checklist

1. Er staat geen `jeopardy` meer in je code, scripts, tests of voorbeelden.
2. Scripts letten op `quota_games`, niet op de tekst "10 games".
3. De CLI is 0.7.0 of nieuwer, en `me doctor` is groen.

## Van 0.7 naar 0.8

Mini Engine 0.8.0 brengt afbeeldingen in eigen sets: een speler zet bijvoorbeeld een foto bij een quizvraag, en je spel toont die. SDK 0.7.0 en CLI 0.8.0 horen erbij, ook bij 0.8.1. Mini Engine 0.8.1 geeft elk account een eigen [ruimte voor afbeeldingen](#ruimte-voor-afbeeldingen-sinds-0-8-1). Gebruikt je spel geen afbeeldingen, dan werk je alleen je gereedschap bij.

### Wat je moet doen

**Werk de CLI bij naar 0.8.0 en installeer de skills opnieuw**, zoals [hierboven](#je-gereedschap-bijwerken):

```sh
npm install -g github:Casb02/mini-engine-cli
me skill install --force
```

Een oudere CLI kent `"format": "image"` niet: `me dev` weigert dan je manifest, en `me dev --set` kent geen afbeeldingen. De nieuwe skills leren je AI-agent wat een afbeeldingsveld is, welke grenzen gelden en hoe een spel afbeeldingen toont.

**Haal de types uit SDK 0.7.0**, als je ze gebruikt:

```sh
curl -o types/mini-engine.d.ts https://raw.githubusercontent.com/Casb02/mini-engine-sdk/v0.7.0/types/mini-engine.d.ts
```

Daarin staan `format: 'image'` in `SetSchema`, en `uploadMedia`, `listMedia` en `deleteMedia` met de types `MediaItem`, `MediaUpload` en `MediaList`. Gebruik je het npm-pakket, installeer dan 0.7.0.

**Upload een spel met afbeeldingen pas als de server 0.8 draait.** Een oudere server weigert een soort set met een afbeeldingsveld. `me game upload` waarschuwt je daarvoor, en `me doctor` laat zien welke versie de server draait.

### Nieuw, als je wilt

| Sinds | Wat | Lees verder |
| --- | --- | --- |
| 0.8.0 | Afbeeldingsvelden in een soort set: `{ "type": "string", "format": "image" }` | [Afbeeldingen](concepten/eigen-sets.md#afbeeldingen) |
| 0.8.0 | Spelers uploaden afbeeldingen in het formulier op **Mijn sets**, met een voorbeeld, **Vervang** en **Verwijder** | [Afbeeldingen toevoegen](concepten/eigen-sets.md#afbeeldingen-toevoegen-op-mijn-stapels) |
| 0.8.0 | Standaardplaatjes in `data.json`, als pad onder `assets/` | [Standaardplaatjes](concepten/eigen-sets.md#standaardplaatjes-in-data-json) |
| 0.8.0 | De routes onder `/api/v1/accounts/media` en `GET /media/{id}` | [Afbeeldingen in de API](api/accounts.md#afbeeldingen) |
| 0.8.1 | Ruimte voor afbeeldingen per account, `request` in `GET /api/v1/accounts/media` en `POST /api/v1/accounts/media/requests` om ruimte aan te vragen | [Ruimte voor afbeeldingen](api/accounts.md#ruimte-voor-afbeeldingen) |
| SDK 0.7.0 | `uploadMedia`, `listMedia` en `deleteMedia`; het startsjabloon `quiz` heeft een optionele afbeelding bij elke vraag | [ApiClient](sdk/api-client.md#afbeeldingen) |
| CLI 0.8.0 | `me dev --set` met afbeeldingen uit een map `media/`; `me doctor` controleert de afbeeldingen in `data.json` | [Afbeeldingen in een set testen](publiceren/cli.md#afbeeldingen-in-een-set-testen) |

Zo geef je je eigen soort set een afbeelding:

1. Zet een veld `{ "type": "string", "format": "image", "title": "Afbeelding" }` in het schema. Laat het buiten `required`, dan blijven de sets die spelers al maakten geldig. Maak je het verplicht, dan kunnen ze die sets niet meer kiezen of opslaan.
2. Toon de waarde met `<img src>`, en toon niets als het veld ontbreekt. Zie [afbeeldingen tonen in je spel](concepten/eigen-sets.md#afbeeldingen-tonen-in-je-spel).
3. Test het met `me dev --set` en een map `media/` naast het set-bestand.
4. Verhoog `version` en upload met `me game upload --activate`.

Maakte je een spel met het oude `quiz`-sjabloon? Daar is een eigen vragenlijst een lijst teksten, één vraag per regel. Het nieuwe sjabloon heeft een blok per vraag, met `question` en `image`. Neem je die vorm over, dan passen de vragenlijsten die spelers al maakten niet meer. Laat je hem zoals hij is, dan blijft je spel gewoon werken, zonder afbeeldingen.

### Ruimte voor afbeeldingen (sinds 0.8.1)

In 0.8.0 had elk account 250 MiB voor afbeeldingen. Sinds 0.8.1 hangt dat af van het account: een beheerder heeft 1 GiB, een account met een dev-key die nog werkt 250 MiB, en ieder ander eerst niets. Een speler vraagt ruimte aan op **Mijn sets**, en wie de server beheert beslist erover. Afbeeldingen die er al stonden, blijven staan en werken in sets, ook als de ruimte kleiner wordt.

- **Reken er niet op dat een speler kan uploaden.** Zonder ruimte geeft een upload `409 quota_media`. Laat een afbeeldingsveld buiten `required` en toon niets als het leeg is, zoals hierboven.
- **Lees `limit_bytes`, niet het getal 250 MiB.** Een eigen tool die de ruimte toont, gebruikt `limit_bytes` uit `listMedia` of `GET /api/v1/accounts/media`; dat kan 0 zijn.
- **Ruimte aanvragen gaat via de API.** SDK 0.7.0 heeft er geen methode voor; zie [`POST /api/v1/accounts/media/requests`](api/accounts.md#post-api-v1-accounts-media-requests). Eén keer per 7 dagen, anders `429 media_request_wait`.

Jouw eigen account heeft met een dev-key die nog werkt 250 MiB, dus `me dev --set` en je eigen sets testen gaan zoals in 0.8.0. `me dev` kijkt niet naar de ruimte.

### Geen actie nodig

- Spellen zonder afbeeldingen werken zoals in 0.7. Het manifest kreeg geen nieuwe velden, en manifests, kamers en sets uit 0.7 blijven geldig.
- De Content-Security-Policy van spellen staat afbeeldingen van de eigen origin al toe, en `/media/…` staat op die origin.
- Je spelpagina's laden de SDK van de server en hoeven niet te veranderen. De nieuwe methoden heb je alleen nodig in een eigen project.

### Checklist

1. De CLI is 0.8.0, de skills zijn opnieuw geïnstalleerd met `--force`, en `types/mini-engine.d.ts` komt uit SDK 0.7.0.
2. `me doctor` is groen, en meldt Mini Engine 0.8 op de server voordat je een spel met afbeeldingen uploadt.
3. Een optionele afbeelding staat buiten `required`, en je spel toont geen leeg of kapot plaatje als ze ontbreekt, ook voor spelers die (nog) geen ruimte voor afbeeldingen hebben.
4. Standaardplaatjes in `data.json` zijn paden onder `assets/` die in je spel staan.
5. Heb je iets aangepast, dan heeft je spel een nieuwe `version` en is het geüpload met `--activate`.

## Van 0.8 naar 0.9

Mini Engine 0.9.0 brengt privéspellen: een spel dat alleen jij en de accounts die je uitnodigt zien en starten. Wie de code heeft, doet gewoon mee, ook zonder account. SDK 0.7.2 en CLI 0.9.0 horen erbij. Je spel zelf hoeft meestal niet te veranderen: het manifest kreeg geen nieuwe velden, en elk spel blijft openbaar tot je het zelf privé maakt.

### Wat je moet doen

**Werk de CLI bij naar 0.9.0 en installeer de skills opnieuw**, zoals [hierboven](#je-gereedschap-bijwerken):

```sh
npm install -g github:Casb02/mini-engine-cli
me skill install --force
```

Een oudere CLI kent `me game private`, `me game invite` en `me game upload --private` niet. De nieuwe skills laten je AI-agent een testversie privé uploaden, in plaats van als openbare kopie die iedereen op de server ziet.

**Haal de types uit SDK 0.7.2**, als je ze gebruikt:

```sh
curl -o types/mini-engine.d.ts https://raw.githubusercontent.com/Casb02/mini-engine-sdk/v0.7.2/types/mini-engine.d.ts
```

Daarin staan `private` en `icon_data` in het nieuwe type `GameInfo`, dat `getGames()` en `getGame()` teruggeven. `Manifest` kent ze niet, want een manifest kan een spel niet privé maken. Gebruik je het npm-pakket, installeer dan 0.7.2.

**Staat er `private` in je `manifest.json`, haal het dan weg.** Het maakte nooit iets privé. Sinds CLI 0.9.0 stoppen `me game upload`, `me dev` en `me doctor` erop, en Mini Engine 0.9 weigert een upload met `"private": true` in het manifest zonder `--private`. Zo gaat een spel dat je voor jezelf bedoelde, niet per ongeluk voor iedereen live. Privé maak je met `me game upload --private` of `me game private <id>`.

**Vraagt je spel in een kamer zijn eigen metadata op, geef dan de kamercode mee.** Met `GET /api/v1/games/{id}?room=CODE`, of `getGame(id, { room: code })` uit SDK 0.7.2, krijg je de versie van de kamer, ook als het spel privé is. Zonder de code geeft een privéspel iedereen behalve de maker en de genodigden een 404, ook in een kamer. Leest je spel die metadata niet, dan hoef je niets te doen; de ingebouwde kamerpagina's doen het zelf.

**Lees je `GET /api/v1/games` zelf, stuur dan de accountsessie mee als je privéspellen wilt zien.** Zonder sessie staan er alleen openbare spellen in, zoals voorheen. Met de sessie van de maker of van een genodigde komen ook die privéspellen mee, met `private: true` en het icoon als `data:`-URL in `icon_data`. Toon dat icoon uit `icon_data`: het gewone assetadres van een privéspel geeft zonder sessie 404. Een ongeldige of verlopen sessie geeft gewoon de openbare lijst, nooit 401. `getGames()` en `getGame(id)` van `ApiClient` doen dit sinds SDK 0.7.2 vanzelf als `accountToken` gezet is. Zie [GET /api/v1/games](api/games.md#get-api-v1-games).

**Let bij `/home/new/{id}` op de status, niet op de inhoud.** Tot 0.9 gaf een onbekend spel daar een JSON-fout. Sinds 0.9 geeft elk id dat geen openbaar, speelbaar spel is (onbekend, uit, geblokkeerd of privé) een 404 met de HTML-pagina *Nieuwe kamer*. Het script van die pagina haalt het spel daarna op met de sessie. Een script of test die de JSON-fout verwacht, laat je op de 404 letten.

### Nieuw, als je wilt

| Sinds | Wat | Lees verder |
| --- | --- | --- |
| 0.9.0 | Privéspellen: alleen jij en wie je uitnodigt, zien het spel en maken er een kamer mee; meedoen kan iedereen met de code | [Privéspellen](publiceren/overzicht.md#privespellen) |
| 0.9.0 | Uitnodigen op gebruikersnaam, ook accounts zonder dev-key, hoogstens 50 per spel | [Uitnodigen](publiceren/overzicht.md#uitnodigen) |
| 0.9.0 | Het label **Privé** op de spelkaart, op de pagina voor een nieuwe kamer en bij **Mijn spellen** | [Op de site](publiceren/overzicht.md#op-de-site) |
| 0.9.0 | `private` en `invites` in DevGame, `private` bij `PUT` en bij de upload, en de routes voor uitnodigingen | [Ontwikkelaars](api/ontwikkelaars.md#uitnodigingen) |
| 0.9.0 | `GET /api/v1/games/{id}?room=CODE`: het spel van een lopende kamer, ook als het privé is | [GET /api/v1/games/{id}](api/games.md#get-api-v1-games-id) |
| 0.9.0 | `GET /rooms/{code}/assets/…`: een kamer van een privéspel laadt de bestanden van zijn versie met de kamercode, ook absolute paden in CSS en JavaScript; openbare spellen laden zoals vroeger van `/releases/…` | [Kamers en versies](api/ontwikkelaars.md#kamers-en-versies) |
| SDK 0.7.2 | `GameInfo` met `private` en `icon_data`; `getGames()` en `getGame(id)` sturen de accountsessie mee, en `getGame(id, { room })` geeft het spel van een kamer | [ApiClient](sdk/api-client.md#getgames) |
| CLI 0.9.0 | `me game private`, `public`, `invite`, `uninvite` en `invites`, `me game upload --private`, en een kolom PRIVÉ in `me game list` | [Privé en uitnodigen](publiceren/cli.md#prive-en-uitnodigen) |

Zo test je voortaan een spel zonder dat de rest van de server het ziet:

1. Upload met `me game upload --private`. Een nieuw spel is dan privé voordat de eerste versie live gaat, dus ook niet even voor iedereen te zien.
2. Nodig je testers uit met `me game invite <id> <gebruikersnaam>`. Ze hebben alleen een account nodig, geen dev-key.
3. Wie is uitgenodigd, logt in en maakt een kamer op `/home/new/<id>`. Telefoons doen mee met de code of de QR-code, zoals altijd.
4. Mag iedereen het spelen, dan zet `me game public <id>` het open.

Wil je een nieuwe versie van een openbaar spel eerst proberen, upload dan een kopie met een eigen `id`, zoals `mijn-spel-test`, ook met `--private`, en verwijder hem daarna met `me game delete mijn-spel-test`. Staat er nog een openbare testkopie van vroeger, maak die dan privé met `me game private mijn-spel-test`, of verwijder hem. Zie [testen](game-bouwen/testen.md#daarna-als-testversie-op-de-server).

### Geen actie nodig

- Bestaande spellen blijven openbaar. Privé zet je zelf aan, per spel.
- Het manifest, de regels voor uploads, kamers, de websocket, realtime, achievements en eigen sets zijn gelijk gebleven, op `private` in het manifest na (zie hierboven).
- Meedoen werkt zoals altijd, ook in een kamer van een privéspel, ook zonder account. Kamers spelen door als een spel privé wordt of als je een uitnodiging intrekt.
- Je spelpagina's laden de SDK van de server en hoeven niet te veranderen. In een kamer laden ze hun bestanden voortaan van `/rooms/<code>/assets/…`; de engine zet je paden `/games/<id>/assets/…` zelf om, ook in CSS, JavaScript, JSON en SVG.

### Checklist

1. De CLI is 0.9.0, de skills zijn opnieuw geïnstalleerd met `--force`, en `types/mini-engine.d.ts` komt uit SDK 0.7.2.
2. `manifest.json` heeft geen `private`, en een spel dat in een kamer zijn eigen metadata leest, stuurt `?room=CODE` mee.
3. `me doctor` meldt Mini Engine 0.9 op de server voordat je `--private` of `me game invite` gebruikt. Op een oudere server stopt de CLI met `unsupported` en uploadt hij niets.
4. Een eigen client die privéspellen moet tonen, stuurt de accountsessie mee bij `GET /api/v1/games` en toont het icoon uit `icon_data` als dat er is.
5. Scripts en tests letten bij `/home/new/{id}` op de status 404, niet op een JSON-fout.
6. Openbare testkopieën zijn privé gemaakt of verwijderd.

## Van 0.9 naar 0.10

Mini Engine 0.10.0 stuurt een kamer minder snapshots. Gaat een telefoon op slot of zet iemand zich klaar, dan krijgt de rest een klein frame in plaats van een volledige snapshot. Een snapshot die gelijk is aan wat een apparaat al heeft, gaat er niet meer heen, en ziet een apparaat van een wijziging alleen de nieuwe versie, dan krijgt het alleen die. Daarnaast bewaakt de server [timers](concepten/timers.md): de host van een eigen spel zet een timer, elke telefoon en de tv tellen af op de klok van de server, en de host hoort het als de tijd op is, ook als zijn tabblad even hapert. SDK 0.8.0 en CLI 0.10.0 horen erbij.

### Wat je moet doen

Voor de kleine frames meestal niets. Je spelpagina's laden de SDK van de server; die verwerkt de kleine frames zelf in `client.room` en stuurt gewoon het event `snapshot`. `client.room` blijft de volledige stand voor jouw rol, met de actuele `version`.

**Wacht je ergens op "de volgende snapshot", wacht dan op een stand.** Een snapshot die niets verandert, komt niet meer, ook niet vóór de bevestiging van je eigen opdracht. Een speleractie in een eigen spel krijgt dus alleen de bevestiging, en `ready(true)` terwijl je al klaar was ook. Gebruik `waitForSnapshot(predicate)` met de stand die je verwacht, niet `once('snapshot')` na een opdracht.

**Wijzig `client.room` niet.** De SDK hergebruikt tussen twee events de delen die niet veranderden, zoals `public_state`, `private_state`, `settings` en de spelers die gelijk bleven. Sorteer je `room.players` op zijn plek, dan zit die volgorde ook in de volgende `room`. Kopieer eerst: `[...room.players].sort(…)`.

**Schreef je zelf een websocketclient?** Dan verandert er niets, tenzij je het zelf vraagt: zonder `features` in `auth` krijg je zoals vroeger bij elke wijziging een volledige snapshot. Wil je de kleine frames, zie [alleen wat jou raakt](api/websocket.md#alleen-wat-jou-raakt).

**Werk de CLI bij naar 0.10.0 en installeer de skills opnieuw**, zoals [hierboven](#je-gereedschap-bijwerken):

```sh
npm install -g github:Casb02/mini-engine-cli
me skill install --force
```

Een oudere `me dev` kent `timer.set`, `timer.clear` en `timer.ack` niet, en zijn bevestiging van een ping heeft geen servertijd. De nieuwe skills laten je AI-agent de tijd op de server bijhouden in plaats van met `setTimeout` in het hosttabblad.

**Haal de types uit SDK 0.8.0**, als je ze gebruikt:

```sh
curl -o types/mini-engine.d.ts https://raw.githubusercontent.com/Casb02/mini-engine-sdk/v0.8.0/types/mini-engine.d.ts
```

Daarin staan `client.timers` en `client.clock`, het event `timer`, de nieuwe types `RoomTimer`, `TimerFired`, `Timers` en `Clock`, `timers` in `Snapshot` en `ts` in `Ack`. Gebruik je het npm-pakket, installeer dan 0.8.0.

**Ga je timers gebruiken, filter snapshots dan niet op `version`.** Een timer zetten, wissen of laten aflopen geeft een nieuwe snapshot met dezelfde versie. Een spel dat zulke snapshots overslaat, ziet de timer niet en mist dat de tijd op is. Zie [state en versies](concepten/state-en-versies.md#niet-elke-snapshot-heeft-een-nieuwe-versie).

**Schreef je zelf een websocketclient, laat hem dan ook onbekende velden en berichten overslaan.** Een `ack` op een `ping` heeft sinds 0.10 een veld `ts`. Zet het spel timers, dan heeft de snapshot een veld `timers` en kan de host het bericht `timer.fired` krijgen. Dat stuurt de server opnieuw tot de host het bevestigt met `timer.ack`; een eigen client moet dat dus zelf doen, en een herhaling verdragen. De SDK doet het al. Zie [het websocketprotocol](api/websocket.md#timers).

### Nieuw, als je wilt

| Sinds | Wat | Lees verder |
| --- | --- | --- |
| 0.10.0 | Timers die de server bewaakt: de host zet en wist ze, iedere rol ziet de deadline in de snapshot, en de host krijgt een melding als de tijd op is, ook na herladen of een herstart van de server | [Timers](concepten/timers.md) |
| 0.10.0 | De servertijd `ts` in de bevestiging van een `ping`, zodat elk apparaat op de klok van de server aftelt | [De klok van de server](api/websocket.md#de-klok-van-de-server) |
| 0.10.0 | `PUT` en `DELETE /api/v1/rooms/{code}/timers/{id}`, het snapshotveld `timers`, en `timer.set`, `timer.clear`, `timer.fired` en `timer.ack` over de websocket, met de nieuwe foutcode `409 timer_limit` | [Timers](api/kamers.md#timers) |
| 0.10.0 | Een lopende timer houdt de kamer levend, tot hoogstens 72 uur na de laatste activiteit, dus een beurt kan een dag duren | [Rondes, herladen en herstart](concepten/timers.md#rondes-herladen-en-herstart) |
| SDK 0.8.0 | `client.timers`, `client.clock` en het event `timer` | [Timers en klok](sdk/realtime-client.md#timers-en-klok) |
| CLI 0.10.0 | `me dev` kent timers en de servertijd, en meldt in de terminal als een timer afloopt | [me dev](publiceren/cli.md#me-dev) |

Houdt je spel nu zelf de tijd bij, met een `setTimeout` in het hosttabblad en `Date.now()` op elk scherm, dan stap je zo over:

1. Zet op de hostpagina een timer met `client.timers.set(id, ms, data)`, in de wachtrij en vóór de spelstand die de vraag of beurt opent. Geef in `data` mee bij welke vraag of beurt hij hoort. Een timer loopt minstens 1 seconde. Haal de `setTimeout` weg, en een eigen deadline in `public_state` ook.
2. Laat de host verdergaan op het event `timer` én op `fired: true` in de snapshot, met één stap die niets doet als de fase al verder is. Het event kan na een herlading nog eens komen. Staat er een open vraag zonder haar timer, dan zet die stap hem opnieuw.
3. Tel op elk scherm af met `client.clock.remaining(timer.deadline)` in plaats van `Date.now()`, en kijk eerst of `data` bij de open vraag hoort.
4. Is een vraag eerder klaar, wis de timer dan met `client.timers.clear(id)`.

Een voorbeeld van elke stap staat bij [timers en de klok van de server](concepten/timers.md#als-de-tijd-op-is).

### Geen actie nodig

- Een kamer van een openbaar spel laadt je bestanden nu van `/releases/{id}/{versie}/{hash}/assets/…`, met de hash van de versie, en een browser bewaart ze een jaar. Een wijziging komt zoals altijd aan met een nieuwe versie; relatieve imports tussen je modules blijven werken. Zie [kamers en versies](api/ontwikkelaars.md#kamers-en-versies).
- Spellen met een oudere SDK, of een tabblad dat nog openstond tijdens de update, krijgen volledige snapshots zoals vroeger.
- `version` slaat de server nooit over. De host krijgt elke versie voor `expected_version`, en een speler of scherm dat de wijziging verder niet ziet, krijgt een `version`-frame.
- `me dev` doet hetzelfde als de engine, zodat je het lokaal ziet.
- Een kamer zonder timers heeft precies dezelfde snapshot als vóór 0.10, en oudere clients negeren het veld `timers`.
- De state en timerdata zijn hoogstens 64 niveaus diep, arrays en objecten in elkaar; dieper geeft `invalid_request`. Zo kan de server elke kamer na een herstart teruglezen. Een spel komt daar niet aan, en `me dev` houdt dezelfde grens aan.
- Het manifest, de regels voor uploads, kamers, realtime, achievements, eigen sets en privéspellen zijn gelijk gebleven.
- Je spelpagina's laden de SDK van de server en krijgen `client.timers` en `client.clock` vanzelf. Zet je spel geen timers en leest het de klok niet, dan stuurt de client ook geen extra pings.
- Meldt een pagina zich te laat aan, bijvoorbeeld een trage telefoon die nog een zwaar script laadt, dan verbindt de client van SDK 0.8 na `auth_timeout` opnieuw. Eerder bleef zo'n pagina niet verbonden tot je haar herlaadde. Een eigen websocketclient doet er goed aan hetzelfde te doen; zie [weigeringen](sdk/events-en-fouten.md#weigeringen).
- Komt een pagina weer in beeld, bijvoorbeeld een telefoon die op slot was, dan wacht de client van SDK 0.8 de rest van de wachttijd niet af maar verbindt hij meteen. Een verbinding die nog open lijkt, controleert hij met een `ping`; zie [herverbinden](sdk/realtime-client.md#herverbinden).

### Checklist

1. De CLI is 0.10.0, de skills zijn opnieuw geïnstalleerd met `--force`, en `types/mini-engine.d.ts` komt uit SDK 0.8.0.
2. `me doctor` meldt Mini Engine 0.10 op de server voordat je een spel met timers uploadt. Een oudere server serveert een client zonder `client.timers` en `client.clock`.
3. Je spel filtert snapshots niet op `version`.
4. Elke timer heeft in `data` de vraag of beurt waar hij bij hoort, en host en schermen controleren dat.
5. De host gaat ook verder op `fired: true` in de snapshot. Test dat door de hostpagina te herladen vlak voordat een timer afloopt.
6. Heb je iets aangepast, dan heeft je spel een nieuwe `version` en is het geüpload met `--activate`.

## Van 0.10 naar 0.11

Mini Engine 0.11 laat [wachtende telefoons rusten](concepten/rust.md). Een spel zegt met `client.attention(false)` dat een telefoon even niets hoeft te doen, bijvoorbeeld tijdens de beurt van een ander. De kamerpagina dimt het spel en laat de telefoon op slot gaan, de server stuurt hem geen realtime voor de hele kamer, en `client.attention()` maakt hem weer wakker, met een korte trilling. Daarnaast houdt de server met [verzegelde enveloppen](concepten/enveloppen.md) antwoorden vast tot iedereen heeft ingeleverd, zodat ook een meespelende host bij een bluf of een stemming niets vooraf ziet. En de server maakt de snapshot van een kamer nog maar één keer per wijziging, niet per verbinding, zodat een drukke kamer hem ruim de helft korter bezet houdt. SDK 0.9.0 en CLI 0.11.0 horen erbij. SDK 0.9.0 haalt ook `testGame` uit de SDK die de server aan elke pagina geeft: `/sdk/mini-engine.js` gaat van 22,9 naar 20,0 kB gzip.

### Wat je moet doen

Voor je spelpagina's meestal niets. Een spel dat `attention` niet aanroept, werkt precies zoals in 0.10: de kamerpagina houdt het scherm aan en de server stuurt alles. Een spel zonder enveloppen merkt er ook niets van: zijn snapshot is byte voor byte wat hij was.

**Werk de CLI bij naar 0.11.0 en installeer de skills opnieuw**, zoals [hierboven](#je-gereedschap-bijwerken):

```sh
npm install -g github:Casb02/mini-engine-cli
me skill install --force
```

Een oudere `me dev` kent `attention` en de `sealed.`-berichten niet. De nieuwe skills kennen rust, enveloppen en de nieuwe plek van `testGame`.

**Haal de types uit SDK 0.9.0**, als je ze gebruikt:

```sh
curl -o types/mini-engine.d.ts https://raw.githubusercontent.com/Casb02/mini-engine-sdk/v0.9.0/types/mini-engine.d.ts
```

Daarin staan `client.attention()`, `client.awake` en `client.sealed`, de events `attention` en `sealed`, de nieuwe types `AttentionChange`, `RoomSealed`, `SealedOptions`, `SealedRevealed` en `SealedRounds`, en `sealed` in `Snapshot`. Gebruik je het npm-pakket, installeer dan 0.9.0.

**Haal `testGame` uit de test-entry.** Sinds SDK 0.9 staat `testGame` niet meer in `/sdk/mini-engine.js`, de SDK die elke pagina laadt, maar in de test-entry `@casb02/mini-engine-sdk/test`. Die importeert de gewone SDK en voegt `testGame` toe; de server serveert hem niet.

- Een spel uit het sjabloon `quiz-regels` heeft een eigen kopie in `types/` en blijft werken zolang je die niet bijwerkt. Werk je hem bij, haal dan alle vier de bestanden op (`mini-engine.js`, `mini-engine.d.ts`, `mini-engine-test.js` en `mini-engine-test.d.ts`) en importeer `testGame` in je tests uit `../types/mini-engine-test.js`. Werk je alleen `mini-engine.js` bij, dan faalt elke test met `does not provide an export named 'testGame'`. Zie [testen zonder server](game-bouwen/spelregels.md#testen-zonder-server).
- Gebruik je het npm-pakket in Node, dan werkt `import { testGame } from '@casb02/mini-engine-sdk'` nog. Met een bundler, of in TypeScript met `moduleResolution` `bundler`, importeer je `testGame`, `GameTest` en `GameTestOptions` uit `@casb02/mini-engine-sdk/test`. Met `node10` vindt TypeScript die niet; kies `bundler`, `node16` of `nodenext`.
- Importeert een pagina `testGame` uit `/sdk/mini-engine.js`, haal dat dan weg: het hoort alleen in tests.

**Houd een spel met `runGame` binnen de dieptegrenzen.** De server staat 64 niveaus per laag toe, maar `host_state` bewaart je stand één niveau dieper, de data van een timer drie en de `data` van `ctx.seal` vier. Sinds SDK 0.9 houdt `runGame` daar rekening mee: een stand mag hoogstens 63 niveaus diep zijn, een weergave 64, timerdata 61 en envelopdata 60. Dieper is een fout in de regel, die `onError` hoort, en geen weigering van de server; `testGame` geeft dezelfde fout. Een inzending mag 64 niveaus diep zijn, zoals de server toestaat. Een gewoon spel komt hier niet in de buurt. Zie [wat runGame voor je doet](game-bouwen/spelregels.md#wat-rungame-voor-je-doet).

**Schreef je zelf een websocketclient, laat hem dan ook de nieuwe velden en berichten overslaan.** Een kamer met enveloppen heeft het snapshotveld `sealed`, en de host kan `sealed.revealed` krijgen tot hij antwoordt met `sealed.ack`. Een eigen hostclient die enveloppen begint, moet dat dus zelf doen. En `rt.values` kan sinds 0.11 ook midden in een verbinding komen, bij wakker worden en nadat een verbinding achterliep: neem dan alle waarden over. Zie [rust](api/websocket.md#rust) en [enveloppen](api/websocket.md#enveloppen).

### Nieuw, als je wilt

| Sinds | Wat | Lees verder |
| --- | --- | --- |
| SDK 0.9.0 | `client.attention(awake)`, `client.awake` en het event `attention`: een wachtend scherm laten rusten en weer wekken | [Wachtende telefoons laten rusten](concepten/rust.md) |
| 0.11.0 | Het websocketbericht `attention`, en `rt.values` opnieuw bij wakker worden | [Rust](api/websocket.md#rust) |
| CLI 0.11.0 | `me dev` dimt rustende stoelen en toont een ring bij een rustende speler | [me dev](publiceren/cli.md#me-dev) |
| SDK 0.9.0 | `client.sealed`, het event `sealed`, en in `defineGame` `ctx.seal`, `on.sealed` en `game.submit`: antwoorden die de server vasthoudt tot iedereen inleverde | [Verzegelde enveloppen](concepten/enveloppen.md) |
| 0.11.0 | `sealed.start`, `sealed.submit`, `sealed.reveal`, `sealed.clear` en `sealed.ack` over de websocket, de routes onder `/api/v1/rooms/{code}/sealed/{id}` en het snapshotveld `sealed`, met de foutcodes `sealed_not_found`, `sealed_closed`, `sealed_submitted`, `sealed_limit` en `sealed_too_large` | [Enveloppen](api/kamers.md#enveloppen) |
| CLI 0.11.0 | `me dev` kent enveloppen en geeft een tip als de kamer vol is | [me dev](publiceren/cli.md#me-dev) |
| SDK 0.9.0 | `testGame` in de test-entry `@casb02/mini-engine-sdk/test`, met eigen types in `mini-engine-test.d.ts` | [Testen zonder server](game-bouwen/spelregels.md#testen-zonder-server) |

Heeft je spel beurten, dan stap je zo over:

1. Roep bij elke snapshot `client.attention(...)` aan vanaf een stoel: `true` bij de eigen beurt en buiten een lopend spel, `false` als een ander aan de beurt is. Niet op de tv of het gedeelde scherm.
2. Stop je eigen animaties en geluiden op het event `attention` met `awake: false`, en start ze weer bij `awake: true`. Houdt je spel zelf een wake lock vast, laat die dan los zolang `client.awake` `false` is; anders gaat de telefoon nooit op slot. Een spel uit `me init` van vóór deze versie doet dat nog niet: neem de regel met `keepScreenOn` uit een nieuw sjabloon over (zie [je eigen wake lock](concepten/rust.md#je-eigen-wake-lock)).
3. Speel een potje in `me dev` en kijk of de stoelen dimmen en weer oplichten. Tik op een rustende stoel: het spel moet er meteen goed uitzien.

### Geen actie nodig

- Een oudere engine of kamerpagina negeert `attention`; de SDK houdt de foutmelding van die server voor zich.
- Niemand ziet dat een ander rust: `players` en de snapshot zijn gelijk gebleven.
- De host rust nooit op de server, dus een scheidsrechter die realtime gebruikt, mist niets.
- Een eigen websocketclient die `sealed` niet kent, slaat het veld over; het verschijnt alleen in een kamer waarvan het spel enveloppen gebruikt.
- De server maakt per wijziging één projectie en deelt wat elke rol ziet. Elke verbinding krijgt byte voor byte wat ze in 0.10 kreeg.
- Je spelpagina's laden de SDK van de server en krijgen `client.attention()` en `client.sealed` vanzelf, in een kleinere `/sdk/mini-engine.js`. Tabbladen die tijdens de update openstonden, blijven werken; ze kennen alleen rust en enveloppen niet.
- `me dev` doet hetzelfde als de engine. De test-entry serveert hij alleen op het overzicht, zodat je je kopie in `types/` kunt bijwerken; de stoelen serveren hem niet, net als de server.
- Het manifest, de regels voor uploads, kamers, timers, achievements, eigen sets en privéspellen zijn gelijk gebleven.

### Checklist

1. De CLI is 0.11.0, de skills zijn opnieuw geïnstalleerd met `--force`, en `types/mini-engine.d.ts` komt uit SDK 0.9.0.
2. Je tests importeren `testGame` uit de test-entry: `../types/mini-engine-test.js` in een spel uit `quiz-regels`, of `@casb02/mini-engine-sdk/test`. Geen pagina importeert `testGame`.
3. `me doctor` meldt Mini Engine 0.11 op de server voordat je een spel met rust of enveloppen uploadt. Een oudere server dimt niets, en daar faalt `sealed.start`.
4. Laat je schermen rusten, dan laat je spel zijn eigen wake lock los zolang `client.awake` `false` is, en ziet een rustende stoel er goed uit als de speler tikt om mee te kijken.
5. Een eigen websocketclient slaat `sealed` en `sealed.revealed` over of verwerkt ze, en neemt `rt.values` ook midden in een verbinding over.
6. Heb je iets aangepast, dan heeft je spel een nieuwe `version` en is het geüpload met `--activate`.

## Van 0.11 naar 0.12

Mini Engine 0.12 is ook een [Discord-activiteit](concepten/discord.md). Vrienden in een voicekanaal openen Mini Engine via de App Launcher van Discord. Wie als eerste binnen is, kiest een spel en wordt spelleider; wie daarna komt, krijgt vanzelf een stoel met zijn Discord-naam, zonder kamercode. Na herladen of op een ander apparaat zit je weer op dezelfde stoel. Er kwam geen nieuwe SDK en geen nieuwe CLI: bij 0.12 horen SDK 0.9.0 en CLI 0.11.0, en de server serveert dezelfde `/sdk/mini-engine.js` als 0.11.

### Wat je moet doen

Niets. Je spel, je gereedschap en je types blijven zoals bij 0.11. In Discord draait een spel in hetzelfde iframe als op een kamerpagina, en het vindt zijn stoel op dezelfde manier: `loadSession(code, role)` met de code uit `?room=`.

**Wil je je spel in Discord?** De kiezer toont alleen openbare spellen met `playing` in `host_modes`, want de kiezer speelt mee en is de scheidsrechter. Welke spellen erin staan, bepaalt de beheerder van de server. Loop daarna [waar je op let](concepten/discord.md#waar-je-op-let) na: de formaten van het venster, een spelleider die even weg is, en rechten die Discord kan weigeren.

### Nieuw, als je wilt

| Sinds | Wat | Lees verder |
| --- | --- | --- |
| 0.12.0 | Mini Engine als Discord-activiteit: spelen in een voicekanaal met je Discord-account, zonder kamercode, en na herladen dezelfde stoel | [Spelen in Discord](concepten/discord.md) |
| 0.12.0 | Een openbaar spel met `playing` in `host_modes` kan in de kiezer van de activiteit staan | [Wat er anders is](concepten/discord.md#wat-er-anders-is) |

### Geen actie nodig

- Op miniengine.nl verandert niets: de startpagina, de kamerpagina, meedoen met een code en de websocket werken zoals in 0.11. De activiteit draait op een eigen adres en staat pas aan als de beheerder van de server hem instelt.
- Een kamer uit Discord is een gewone kamer in `playing`, zonder gedeeld scherm en zonder later instappen. Je spel ziet dezelfde snapshot als anders, met de stoel van de kiezer in `host_player_id`.
- Herlaadt iemand in Discord, dan krijgt hij dezelfde stoel met een nieuw token, en het oude token stopt meteen. Voor je spel is dat een speler die opnieuw verbindt.
- Discord-spelers zijn gasten. Ze krijgen geen achievements, en hun potjes staan niet bij "laatst gespeeld".
- De SDK op `/sdk/mini-engine.js` is dezelfde SDK 0.9.0 als in 0.11. Het manifest, de regels voor uploads, snapshots, realtime, timers, rust, enveloppen, achievements, eigen sets en privéspellen zijn gelijk gebleven.
- `me dev` heeft geen Discord-modus. CLI 0.11.0 blijft de nieuwste, dus `me doctor` meldt geen nieuwere CLI.

### Checklist

1. De CLI is 0.11.0 en `types/mini-engine.d.ts` komt uit SDK 0.9.0, zoals bij 0.11. Er is niets nieuws te installeren.
2. `me doctor` meldt Mini Engine 0.12.0 op de server.
3. Wil je je spel in Discord, dan is het openbaar, heeft het `playing` in `host_modes`, en staat het in de kiezer van de server.
4. Je spel vangt een geweigerd fullscreen, klembord, wake lock of autoplay op, en past in een groot liggend venster en op een telefoon.
5. Heb je iets aangepast, dan heeft je spel een nieuwe `version` en is het geüpload met `--activate`.

## Van 0.12 naar 0.13

Mini Engine 0.13 geeft miniengine.nl een nieuwe site: de **Speeltafel**, in [merk v1.2](branding.md), dat sinds deze versie blauw is. Elk spel staat er als een doos, met je eigen icoon als deksel. De kleur van die doos kiest de server uit je icoon, uit twintig doos-kleuren, en geeft hem mee als `box_color`. Achievements heten op de site stickers en stempels, en eigen sets heten stapels. Er kwam geen nieuwe SDK en geen nieuwe CLI: bij 0.13 horen SDK 0.9.0 en CLI 0.11.0, en de server serveert dezelfde `/sdk/mini-engine.js` als 0.11 en 0.12.

### Wat je moet doen

Voor een bestaand spel niets. Je spelpagina's, je manifest en je types blijven zoals bij 0.12, en een versie die al op de server staat, blijft laden en spelen.

Eén regel is nieuw, voor je volgende upload: **eenvoudige sleutels in je schema's**. Sinds 0.13 weigert de server een upload waarin een instelling in `settings_schema` of een veld in het `schema` van een [soort set](concepten/eigen-sets.md#het-schemadialect) een naam heeft die niet voldoet aan `^[A-Za-z0-9_-]{1,64}$`: 1 tot 64 tekens, alleen letters zonder accent, cijfers, `_` en `-`. Bij een soort set geldt dat voor elk veld, ook in de `items` van een lijst. De pagina's van Mini Engine maken van die namen de velden van **Dek de tafel** en van het formulier op **Mijn stapels**, en een naam met een spatie, een aanhalingsteken of een `<` kan daar niet veilig in staan.

De server antwoordt dan met `400 invalid_request`, en de fout noemt de sleutel:

```text
settings_schema, instelling "aantal rondes": een sleutel bestaat uit 1–64 letters, cijfers, _ of -.
set-soort vragen, veld "twee woorden": een sleutel bestaat uit 1–64 letters, cijfers, _ of -.
```

Hernoem zo'n sleutel, bijvoorbeeld `aantal rondes` naar `aantal_rondes`, en pas `required`, `default_settings` en je spelcode mee aan. Wat mensen in het formulier lezen, zet je in `title`; daar mogen spaties en accenten wel. CLI 0.11.0 kent deze regel nog niet: `me dev` en de controle vooraf van `me game upload` laten zo'n sleutel door, en pas de server weigert hem. Sinds CLI 0.11.1 melden ze het al op je eigen computer. Een versie die al op de server staat, houdt haar sleutels en blijft spelen; de server noteert er alleen een waarschuwing over in zijn eigen log.

### Nieuw, als je wilt

| Sinds | Wat | Lees verder |
| --- | --- | --- |
| 0.13.0 | De site Speeltafel: op `/home`, `/home/games` en de pagina voor een nieuwe kamer staat elk spel als een doos, met je `icon` als deksel | [Op de doos](game-bouwen/package-en-manifest.md#op-de-doos) |
| 0.13.0 | `box_color`: de server kiest de kleur van je doos uit de tegel van je icoon, uit twintig doos-kleuren. Het veld staat in `GET /api/v1/games` en in de lijsten met je eigen spellen | [De kleur van de doos](api/games.md#de-kleur-van-de-doos) |
| 0.13.0 | Achievements heten op de site stickers (van ingebouwde spellen) en stempels (van eigen spellen), en staan in het **Album** | [Op de site](concepten/achievements.md#op-de-site-stickers-stempels-en-het-album) |
| 0.13.0 | Merk v1.2: blauw, met nieuwe woordmerken, een nieuw brandbook en nieuwe logobestanden | [Branding](branding.md) |

### Geen actie nodig

- Een spel zonder `icon`, of met een icoon zonder effen tegel die de hele viewBox vult, krijgt een doos-kleur uit zijn id, en nooit de grijze doos. Alleen een tegel zonder tint (grijs, zwart of wit) geeft de grijze doos Bes. Wil je dat je doos bij je spel past, geef je icoon dan een effen `<rect>` als achtergrond; zie [icon](game-bouwen/package-en-manifest.md#icon).
- Bestaande spellen krijgen hun doos-kleur bij de eerste start van 0.13, zonder nieuwe upload. De server bewaart de kleur niet, maar rekent hem uit bij elke upload en elke start. Een `box_color` in je manifest negeert hij.
- Op de site heten eigen sets stapels: **Mijn sets** heet nu **Mijn stapels**, en **Mijn spellen** op de accountpagina heet **Mijn dozen**. Op de doos van een eigen spel staat hoeveel stempels erin zitten, op die van een ingebouwd spel hoeveel stickers. In het manifest, de API, de SDK en de adressen blijven het `achievements` en `sets`; `/home/sets` en `/home/account/achievements` werken zoals in 0.12.
- Je spelpagina's houden hun eigen sfeer. Zolang je spel laadt, toont de kamer *Even de tafel dekken…*. Daarna tekent de kamer niets meer om je spel heen: alleen een effen grond, in je `theme-color` zoals sinds 0.6.5, of anders donkerblauw. Het iframe, de websocket en de rolpagina's werken zoals in 0.12.
- Merk v1.2 geldt voor de site, de mails en de deelafbeeldingen. Die afbeeldingen, `/og/games/<id>.png` en `/og/rooms/<code>.png`, tekenen de doos in dezelfde kleur. Gebruik je het logo van Mini Engine, bijvoorbeeld in je README, haal dan de nieuwe bestanden bij [branding](branding.md).
- De SDK op `/sdk/mini-engine.js` is dezelfde SDK 0.9.0 als in 0.11 en 0.12. De types van SDK 0.9.0 kennen `box_color` nog niet; een spelpagina heeft het veld ook niet nodig. Op de sleutels na zijn het manifest en de regels voor uploads gelijk gebleven, net als snapshots, realtime, timers, rust, enveloppen, achievements, eigen sets, privéspellen en Discord.
- CLI 0.11.0 blijft de nieuwste, dus `me doctor` meldt geen nieuwere CLI.

### Checklist

1. De CLI is 0.11.0 en `types/mini-engine.d.ts` komt uit SDK 0.9.0, zoals bij 0.11 en 0.12. Er is niets nieuws te installeren.
2. `me doctor` meldt Mini Engine 0.13.0 op de server.
3. De namen in `properties` van je `settings_schema` en in de schema's van je `set_kinds`, ook in `items`, bestaan uit 1–64 letters, cijfers, `_` of `-`.
4. Je icoon heeft een effen tegel als achtergrond, en je doos op `/home/games` heeft een kleur die bij je spel past.
5. Verwijst je spel naar de site, dan noemt het **Mijn stapels** en het **Album**, niet meer **Mijn sets**.
6. Heb je iets aangepast, dan heeft je spel een nieuwe `version` en is het geüpload met `--activate`.

## Van 0.13.0 naar 0.13.1

Mini Engine 0.13.1 is een patch op 0.13.0: je logt ook in met je e-mailadres, en het **Album** heeft zoveel bladzijden als nodig. Er kwam geen nieuwe SDK en geen nieuwe CLI: bij 0.13.1 horen SDK 0.9.0 en CLI 0.11.0, en de server serveert dezelfde `/sdk/mini-engine.js` als 0.13.0.

### Wat je moet doen

Voor een bestaand spel niets.

### Nieuw, als je wilt

| Sinds | Wat | Lees verder |
| --- | --- | --- |
| 0.13.1 | Inloggen met je e-mailadres: in het veld **Gebruikersnaam** op `/home/account` en in `username` van `POST /api/v1/accounts/login` mag ook het e-mailadres van het account staan | [Inloggen](api/accounts.md#post-api-v1-accounts-login) |
| 0.13.1 | Het **Album** heeft zoveel bladzijden als nodig, met **Vorige** en **Volgende**: eerst de stickers, dan de stempels, spel voor spel, twee bladzijden naast elkaar op een breed scherm en één op een telefoon | [Op de site](concepten/achievements.md#op-de-site-stickers-stempels-en-het-album) |

### Geen actie nodig

- Het veld in de API blijft `username`. Een eigen app en `api.login()` uit de SDK werken zonder wijziging, en kunnen nu ook een adres doorgeven.
- Een adres werkt alleen als het account het bevestigde, of als dat account het als enige onbevestigd opgaf.
- Een geweigerde login blijft `401 unauthorized`, met voor elke reden precies hetzelfde antwoord. De tekst van de melding is duidelijker geworden; kijk in je eigen code naar `code`, niet naar de tekst.
- Het slot van tien mislukte inlogpogingen geldt per account, met de gebruikersnaam en met het adres samen.
- Een link naar het album, `/home/account/achievements#spel-<id>`, werkt zoals in 0.13.0. Het album slaat open op de bladzijde van je spel, met de hele lijst van je stickers of stempels.

### Checklist

1. De CLI is 0.11.0 en `types/mini-engine.d.ts` komt uit SDK 0.9.0, zoals bij 0.13.0. Er is niets nieuws te installeren.
2. `me doctor` meldt Mini Engine 0.13.1 op de server.
3. Toont je eigen app iets bij een mislukte login, dan kijkt die naar `code` (`unauthorized`), niet naar de tekst van de melding.

## Van 0.13.1 naar 0.13.2

Mini Engine 0.13.2 is een patch op 0.13.1: een spel kan zeggen wat er in zijn doos zit. Dat doe je met het nieuwe, optionele manifestveld [`contents`](game-bouwen/package-en-manifest.md#contents). Op de pagina voor een nieuwe kamer ligt de doos open, met de eerste vier onderdelen erin en de regel *In de doos: …* eronder. Bij 0.13.2 horen SDK 0.9.1 en CLI 0.11.1. De SDK brengt de types en sjablonen met `contents`; de CLI controleert het veld, en ook de sleutelregel uit 0.13. De server serveert dezelfde `/sdk/mini-engine.js` als 0.13.1.

```json
"contents": ["board", { "kind": "dice", "count": 2 }, { "kind": "pawns", "label": "huizen en hotels" }]
```

### Wat je moet doen

Voor een bestaand spel niets. Zonder `contents` zitten er kaarten in je doos, en staat er geen regel onder.

Wil je `contents` gebruiken, **werk dan de CLI bij naar 0.11.1 en de types naar SDK 0.9.1**, zoals [hierboven](#je-gereedschap-bijwerken). CLI 0.11.0 negeert het veld, dus een fout zie je daar pas bij de upload.

CLI 0.11.1 controleert ook de [sleutelregel uit 0.13](#van-0-12-naar-0-13): een naam in `properties` van `settings_schema` of van het schema van een soort set heeft 1 tot 64 letters, cijfers, `_` of `-`. Een spel dat die regel breekt, start niet meer in `me dev`. De server weigerde de upload sinds 0.13 al. Hernoem de sleutel, zoals in die stap staat.

### Nieuw, als je wilt

| Sinds | Wat | Lees verder |
| --- | --- | --- |
| 0.13.2 | `contents`: wat er in de doos zit, 1 tot 6 onderdelen uit tien namen (telefoons, controllers, kaarten, dobbelstenen, speelbord, pionnen, tegels, speelgeld, tekenvel en zandloper), met een vast aantal in `count` en een eigen woord in `label` | [contents](game-bouwen/package-en-manifest.md#contents) |
| 0.13.2 | `contents` in `GET /api/v1/games` en `GET /api/v1/games/{id}`, elk onderdeel als object | [Wat er in de doos zit](api/games.md#wat-er-in-de-doos-zit) |
| SDK 0.9.1 | De types `ContentKind`, `ContentItem` en `ContentEntry`, en `Manifest.contents`. Elk startsjabloon heeft een `contents` | [Manifest](sdk/types.md#manifest) |
| CLI 0.11.1 | `me dev`, `me game upload` en `me doctor` controleren `contents`, met een fout die de plek en de keuzes noemt. `me dev` geeft het veld in de spellenlijst terug zoals de server | [contents](game-bouwen/package-en-manifest.md#contents) |
| CLI 0.11.1 | `me dev`, `me game upload` en `me doctor` controleren de sleutelregel uit 0.13 | [Controle](game-bouwen/package-en-manifest.md#controle) |

### Geen actie nodig

- `contents` is optioneel. Een manifest zonder het veld blijft geldig, en de API laat het veld dan weg.
- Een server ouder dan 0.13.2 negeert `contents` zonder fout. Je kunt het veld dus al toevoegen voordat je server bijgewerkt is.
- Een upload met een ongeldige lijst weigert de server met `400 invalid_request`. Een versie die al op de server stond, blijft laden, ook met een ongeldige lijst. Die lijst valt dan weg, en de server noteert een waarschuwing in zijn eigen log.
- De client op `/sdk/mini-engine.js` is dezelfde als in 0.13.1. SDK 0.9.1 verandert alleen de types; `GameInfo` blijft passen waar je een `Manifest` gebruikte.

### Checklist

1. De CLI is 0.11.1 en `types/mini-engine.d.ts` komt uit SDK 0.9.1.
2. `me doctor` meldt Mini Engine 0.13.2 op de server.
3. Wil je laten zien wat er in je doos zit: je manifest heeft een `contents` met wat er echt in je spel zit, en `me dev` accepteert het. Geef `count` alleen als het aantal vast is.
4. Heb je iets aangepast, dan heeft je spel een nieuwe `version` en is het geüpload met `--activate`.

## Van 0.13.2 naar 0.14.0

Mini Engine 0.14.0 brengt eigen lobby's en officiële spellen. Een [lobby](concepten/lobbys.md) is een vast adres voor één spel, met je eigen logo, je kleuren en een host-scherm voor de tv. Gasten doen mee met een QR-code, zonder account. Een [officieel spel](api/games.md#officiele-spellen) is gekozen door wie de site beheert, en de site noemt de maker dan niet. Er kwam geen nieuwe SDK en geen nieuwe CLI: bij 0.14.0 horen SDK 0.9.1 en CLI 0.11.1, en de server serveert dezelfde `/sdk/mini-engine.js` als 0.13.2. Het manifest verandert niet.

### Wat je moet doen

Voor een bestaand spel niets.

Wil je je spel in een lobby laten starten met *Eén keer starten*, loop dan na [wat je spel nodig heeft](concepten/lobbys.md#wat-je-spel-nodig-heeft). Met *Twee keer starten* werkt elk spel met `tv` zonder wijziging.

Toont je eigen app of pagina de maker van een spel uit `author`, houd er dan rekening mee dat dat veld bij een officieel spel ontbreekt. Toon dan niets, of *Officieel*.

### Nieuw, als je wilt

| Sinds | Wat | Lees verder |
| --- | --- | --- |
| 0.14 | Eigen lobby's: een vast adres `/l/<slug>` voor één spel met `tv`, met je logo, twee kleuren en een welkomsttekst. Je maakt ze in je account, onder **Lobby's**, als je eigen spellen hebt | [Een lobby maken](concepten/lobbys.md#een-lobby-maken) |
| 0.14 | Het host-scherm op de tv, `/l/<slug>/host`, in drie indelingen. De tv logt in met een host-link of met een koppelcode van 8 letters | [Het host-scherm](concepten/lobbys.md#het-host-scherm) |
| 0.14 | De QR-code als SVG en de printkaart, `/l/<slug>/print`. De QR-code bevat alleen het adres en blijft dus werken | [De QR-code en de printkaart](concepten/lobbys.md#de-qr-code-en-de-printkaart) |
| 0.14 | De logomaker: een vorm, figuurtjes en hoogstens drie letters of cijfers, als PNG van 512 bij 512 pixels | [De logomaker](concepten/lobbys.md#de-logomaker) |
| 0.14 | *Eén keer starten*: het spel begint meteen na Start in de lobby, als je spel zichzelf klaarzet | [Starten](concepten/lobbys.md#starten) |
| 0.14 | `official` in `GET /api/v1/games`, `GET /api/v1/games/{id}` en het DevGame-object; bij een officieel spel ontbreekt `author` | [Officiële spellen](api/games.md#officiele-spellen) |

### Geen actie nodig

- De SDK, de CLI, het manifest en de kamers blijven gelijk. CLI 0.11.1 blijft de nieuwste.
- Een gewone kamer werkt zoals in 0.13.2. Alleen meedoen met de code van een kamer van een lobby geeft `409 lobby_room`; `/home/join` stuurt zo'n code door naar de lobby. Een QR-code in je spel kan dus blijven staan.
- `official` en `author` zet de server. Een manifest kan ze niet zetten: een `official` in je manifest wordt genegeerd. Officieel word je ook niet vanzelf; wie de site beheert, kiest.
- Een officieel spel blijft van jou: uploaden, activeren, aan en uit zetten en verwijderen gaan zoals eerder. Een eigen spel geeft stempels, ook als het officieel is.
- `/home/games` is één kast zonder kopjes, en het naamveld op *Dek de tafel* en *Doe mee* begint leeg. Links naar `/home/games` en `/home/new/<id>` blijven werken.

### Checklist

1. De CLI is 0.11.1 en `types/mini-engine.d.ts` komt uit SDK 0.9.1, zoals bij 0.13.2. Er is niets nieuws te installeren.
2. `me doctor` meldt Mini Engine 0.14.0 op de server.
3. Wil je je spel in een lobby met *Eén keer starten*: het voldoet aan [wat je spel nodig heeft](concepten/lobbys.md#wat-je-spel-nodig-heeft), en een kamer die je met `lifecycle` op `running` zet voordat de hostpagina laadt, heeft binnen 8 seconden een gevulde `public_state`.
4. Leest je eigen app `author`, dan toont die iets zinnigs als het veld ontbreekt.
