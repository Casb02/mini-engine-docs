---
title: Spellen en assets
description: De openbare routes voor gezondheid, de spellencatalogus met privéspellen, rolpagina's, gameassets en de SDK-bundle.
section: API
order: 2
toc_depth: 3
---

# Spellen en assets

Deze routes zijn openbaar en hebben geen sleutel nodig. Sinds 0.9 mag je bij `GET /api/v1/games` en `GET /api/v1/games/{id}` een accountsleutel meesturen; dan komen ook de [privéspellen](../publiceren/overzicht.md#privespellen) van dat account mee.

## GET /api/health

```json
{ "status": "ok", "version": "0.14.0", "quarantined_rooms": 0 }
```

`version` is de versie van Mini Engine op de server. `me doctor` toont hem ook; zie [upgraden](../upgraden.md#eerst-welke-versie-heb-ik). `quarantined_rooms` (sinds 0.10) telt de kamers die de server bij het starten niet kon lezen en apart zette, geteld bij die start; meer dan 0 is iets voor wie de server beheert.

## GET /api/v1/games

Alle spellen die aanstaan en die je mag zien, met metadata, instellingenschema, icoon, achievements en soorten sets, sinds 0.13.2 wat er in de doos zit, sinds 0.14 of een spel officieel is, en sinds 0.7 de uitgelichte spellen. Hier het ingebouwde Common Dice en een ingekort geüpload spel:

```json
{
  "games": [
    {
      "id": "common-dice",
      "title": "Common Dice",
      "description": "Eén worp voor de hele tafel. Stel je dobbelstenen in en laat iedereen meedoen.",
      "version": "2.0.0",
      "min_players": 1,
      "max_players": 100,
      "has_display": true,
      "supports_late_join": true,
      "default_settings": { "dice_count": 5, "sides": 6, "roll_permission": "everyone", "theme": "ivory" },
      "settings_schema": {
        "type": "object",
        "properties": {
          "dice_count": { "type": "integer", "minimum": 1, "maximum": 20 },
          "sides": { "type": "integer", "enum": [4, 6, 8, 10, 12, 20] },
          "roll_permission": { "type": "string", "enum": ["everyone", "owner"] },
          "theme": { "type": "string", "enum": ["ivory", "obsidian", "candy"] }
        },
        "required": ["dice_count", "sides", "roll_permission", "theme"],
        "additionalProperties": false
      },
      "runtime": "server",
      "host_modes": ["moderator", "playing", "hostless"],
      "default_host_mode": "hostless",
      "achievements": [
        { "id": "dubbel-zes", "title": "Dubbel zes", "description": "Gooi minstens twee zessen in één worp." },
        { "id": "hoogste-worp", "title": "Hoogste worp", "description": "Gooi de hoogste worp van de ronde." }
      ],
      "set_kinds": [],
      "official": true
    },
    {
      "id": "quiz-bij-dani",
      "title": "Quiz bij Dani",
      "version": "0.2.0",
      "runtime": "host",
      "host_modes": ["playing", "tv"],
      "default_host_mode": "playing",
      "icon": "assets/icon.svg",
      "contents": [{ "kind": "cards", "label": "vraagkaarten" }, { "kind": "timer" }],
      "author": "Dani",
      "set_kinds": [
        {
          "id": "questions",
          "title": "Vragenlijst",
          "description": "Eén vraag per regel: de vraag, het goede antwoord en daarna de foute, gescheiden door |.",
          "schema": {
            "type": "object",
            "properties": { "questions": { "type": "array", "minItems": 3, "maxItems": 100, "items": { "type": "string", "minLength": 5, "maxLength": 300 } } },
            "required": ["questions"],
            "additionalProperties": false
          }
        }
      ],
      "…": "…"
    }
  ],
  "featured": ["quiz-bij-dani"]
}
```

Ontbrekende manifestvelden krijgen hier hun standaardwaarde: `runtime: "host"`, `host_modes: ["moderator"]`, `default_host_mode: "moderator"`, `supports_late_join: true`, en lege lijsten voor `achievements` en `set_kinds`. `icon` en `contents` krijgen geen standaardwaarde: zonder die velden in het manifest ontbreken ze. Alle velden staan bij [package en manifest](../game-bouwen/package-en-manifest.md#velden). Het schemadialect voor soorten sets staat bij [eigen sets](../concepten/eigen-sets.md#het-schemadialect).

`featured` is er sinds 0.7: de id's van hoogstens vier uitgelichte spellen, in de volgorde waarin de site ze toont. Er staan alleen spellen in die nu speelbaar en openbaar zijn, dus elk id staat ook in `games`. Een privéspel staat er nooit in, ook niet voor de eigenaar. Wie de site beheert, kiest ze; als ontwikkelaar stel je dat niet in. De types van de SDK, ook van 0.7.2, kennen `featured` nog niet: `getGames()` heeft het type `{ games: Manifest[] }`.

`icon` staat er sinds 0.5.1, precies zoals het manifest het opgeeft, bijvoorbeeld `"icon": "assets/icon.svg"`. Heeft het spel geen icoon, dan ontbreekt het veld; ook Common Dice heeft er geen. Laad het icoon van het gewone assetadres van de actieve versie, `/games/{id}/{icon}?v={version}`, en toon het als `<img alt="">`, zodat een script in de SVG nooit draait. Een privéspel heeft sinds 0.9 ook `icon_data`; gebruik dat, want het assetadres van een privéspel geeft zonder sessie 404 (zie [hieronder](#privespellen-in-de-lijst)). De regels staan bij [package en manifest](../game-bouwen/package-en-manifest.md#icon).

```json
{ "id": "vier-pionnen", "title": "Vier pionnen", "version": "0.2.0", "icon": "assets/icon.svg", "…": "…" }
```

Sinds 0.6.1 heeft een geüpload spel ook `author`: de weergavenaam van het account dat het uploadde. De server zet dat veld, en een `author` in het manifest wordt genegeerd. Het ingebouwde spel heeft het veld niet, en sinds 0.14 een [officieel spel](#officiele-spellen) ook niet. De site toont het als "door …" op de doos en "Gemaakt door …" op de pagina voor een nieuwe kamer.


`achievements` en `set_kinds` zijn er sinds 0.5. Ze komen uit de actieve versie van het spel. Een kamer die een oudere versie speelt, gebruikt de achievements en soorten sets van die versie.

### De kleur van de doos

Op de site staat elk spel als een doos in een van twintig doos-kleuren. Sinds 0.13 kiest Mini Engine die kleur zelf, uit de achtergrond van het icoon, en geeft hem mee als `box_color`:

```json
{ "id": "zeeslag", "title": "Zeeslag", "icon": "assets/icon.svg", "box_color": "zee", "…": "…" }
```

- De waarde is een van twintig namen uit het merk: `kobalt`, `violet`, `klei`, `pruim`, `mos`, `hout`, `zee`, `bes`, `kers`, `kastanje`, `zand`, `goud`, `olijf`, `varen`, `spar`, `hemel`, `denim`, `indigo`, `druif` of `heide`. Er kunnen later namen bij komen; toon een onbekende naam zoals een spel zonder `box_color`.
- De server neemt de vulling van de eerste `<rect>` die de hele viewBox van het icoon vult (op 5% per kant na), en kiest de doos met de tint die daar het dichtst bij ligt. Tint telt zwaarder dan kleurrijkheid, en lichtheid telt niet mee. Een donker marineblauwe tegel geeft `denim`, een donker grijspaarse `indigo`, een diep paarse `violet`, een crème tegel `zand` en een gele `goud`.
- Alleen een tegel zonder tint (grijs, zwart of wit) geeft `bes`, de enige grijze doos.
- Zonder icoon, of met een icoon zonder tegel die de viewBox vult, ontbreekt het veld. De site kiest dan zelf een kleur uit het id, nooit `bes`. Common Dice heeft geen icoon en is altijd `kobalt`.
- De server zet het veld, nooit het manifest: een `box_color` in het manifest wordt genegeerd. Het staat ook in `GET /api/v1/games/{id}` en in het [DevGame-object](ontwikkelaars.md#objecten), daar ook voor een spel dat uit staat of geblokkeerd is.
- De types van de SDK kennen `box_color` nog niet.

Hoe je een icoon maakt dat een goede doos-kleur geeft, staat bij [package en manifest](../game-bouwen/package-en-manifest.md#icon).

### Officiële spellen

Sinds 0.14 kan wie de site beheert een geüpload spel officieel maken: Mini Engine staat erachter. In de spellenlijst staat het dan zo:

```json
{ "id": "vier-pionnen", "title": "Vier pionnen", "version": "0.2.0", "official": true, "…": "…" }
```

- `official` staat er alleen bij een officieel spel, en is dan `true`. Bij elk ander spel ontbreekt het veld, net als `private`.
- Het ingebouwde spel is altijd officieel.
- Bij een officieel spel laat de server `author` weg. De site noemt de maker dan nergens: op de doos staat een stempel *Officieel* met het symbool, op het deksel ligt een zegel, en op `/home/new/{id}` staat *Gekozen door Mini Engine.*
- De maker blijft de eigenaar. Hij uploadt en activeert versies, zet het spel aan of uit en kan het verwijderen, zoals altijd. Een nieuwe versie blijft officieel.
- De server zet het veld, nooit het manifest: een `official` of `author` in het manifest wordt genegeerd. Als maker vraag je het niet aan; wie de site beheert, kiest.
- Een privéspel is nooit officieel. Maak je een officieel spel privé, dan gaat het keurmerk eraf, en het komt niet terug als je het spel weer openbaar maakt.
- Ook in `GET /api/v1/games/{id}` en met `?room=`. In het [DevGame-object](ontwikkelaars.md#objecten) staat `official` altijd, als `true` of `false`.
- De types van SDK 0.9.1 kennen `official` nog niet, en noemen `author` gewoon optioneel.
- Of een spel stickers of stempels geeft, hangt niet af van `official`: een ingebouwd spel (`runtime: "server"`) geeft stickers, een eigen spel stempels, ook als het officieel is.

### Wat er in de doos zit

Sinds 0.13.2 kan een spel in zijn manifest zeggen wat er in de doos zit, met `contents`. In het manifest mag een onderdeel een naam zijn (`"board"`) of een object. In de spellenlijst staat elk onderdeel als object, met `kind` en, als het manifest ze geeft, `count` en `label`:

```json
{
  "id": "stratenspel",
  "title": "Stratenspel",
  "contents": [{ "kind": "board" }, { "kind": "dice", "count": 2 }, { "kind": "pawns", "label": "huizen en hotels" }],
  "…": "…"
}
```

- `kind` is een van tien namen: `phones`, `controllers`, `cards`, `dice`, `board`, `pawns`, `tiles`, `money`, `drawing_sheet` of `timer`. Er kunnen later namen bij komen; sla een onbekende naam over.
- `count` is een geheel getal van 1 tot 999, `label` een tekst van 1 tot 24 tekens. Toon het `label` in plaats van de naam als het er is.
- De lijst heeft 1 tot 6 onderdelen, in de volgorde van het manifest. De site tekent de eerste vier in de open doos op `/home/new/{id}`, met de regel *In de doos: …*.
- Zonder `contents` in het manifest ontbreekt het veld. De site legt dan kaarten in de doos, zonder regel.
- Een upload met een ongeldige lijst weigert de server met `400 invalid_request`. Een versie die al op de server stond en een ongeldige lijst heeft, laadt wel, zonder `contents`; de server noteert een waarschuwing in zijn eigen log.
- Net als `achievements` komt `contents` uit de actieve versie van het spel, en met `?room=` uit de versie van die kamer. Het staat ook in `GET /api/v1/games/{id}`.
- In de types van SDK 0.9.1 heet het `contents`, met `ContentKind` en `ContentItem`. De regels voor het manifest staan bij [package en manifest](../game-bouwen/package-en-manifest.md#contents).

### Privéspellen in de lijst

Sinds 0.9 heeft deze route een optionele accountsessie: `Authorization: Bearer <accountsleutel>`. Zonder sessie staan alleen openbare spellen in `games`, zoals voorheen. Met de sessie van de eigenaar of van een genodigde staan ook diens [privéspellen](../publiceren/overzicht.md#privespellen) erin, op id tussen de rest, met twee velden erbij:

```json
{
  "id": "zeeslag",
  "title": "Zeeslag",
  "version": "0.1.0",
  "icon": "assets/icon.svg",
  "author": "Cas",
  "private": true,
  "icon_data": "data:image/svg+xml;base64,PHN2ZyB2aWV3Qm94PSIwIDAgNDggNDgi…",
  "…": "…"
}
```

- `private` staat er alleen bij een privéspel, en is dan `true`. De server zet het, nooit het manifest: een upload met `"private": true` in het manifest maar niet in het verzoek weigert de server.
- `icon_data` is het icoon van een privéspel als `data:`-URL. Een `<img>` stuurt geen sessie mee, en het assetadres van een privéspel geeft zonder sessie 404. Toon het icoon van een privéspel dus uit `icon_data`; de Content-Security-Policy staat `data:`-beelden toe.
- Een ongeldige of verlopen sessie, een dev-key of een andere sleutel telt als geen sessie. Je krijgt dan de openbare lijst, nooit `401`.
- Ook een beheerder ziet hier alleen openbare spellen, en de privéspellen waarvan hij zelf eigenaar of genodigde is.

Met de SDK stuurt [`api.getGames()`](../sdk/api-client.md#getgames) sinds 0.7.2 `api.accountToken` mee als die er is.

## GET /api/v1/games/{id}

De metadata van één spel, in dezelfde vorm als een item hierboven. Onbekend: `404 game_not_found`.

Sinds 0.9 met dezelfde optionele accountsessie als de lijst. Een privéspel dat je niet mag zien, geeft precies hetzelfde antwoord als een onbekend id: `404 game_not_found`. Aan het antwoord zie je dus niet of een privéspel met dat id bestaat.

**`?room=CODE`** (sinds 0.9). Is `CODE` een lopende kamer van dit spel, dan krijg je de metadata van de versie die die kamer speelt, met `author`, `private` en `icon_data` zoals in de lijst. Dat werkt voor iedereen, ook zonder sessie, en ook als het spel privé is of uit staat. Zo noemt de pagina om mee te doen het spel voor gasten. Een geblokkeerd spel geeft `404 game_not_found`. Een onbekende of verlopen kamer, of een kamer van een ander spel, telt niet mee: dan is het antwoord alsof `room` er niet was.

```http
GET /api/v1/games/zeeslag?room=HWKRTZ
```

## GET /api/v1/games/{id}/{role}

De HTML van de rolpagina: `host`, `player` of `display`. De kamerinterface laadt deze route in een iframe met `?room=CODE`. Bestaat de pagina niet: `404 game_page_not_found`.

Met `?room=CODE` van een kamer van dit spel komt de HTML uit de versie van die kamer, ook bij een privéspel. Zonder kamer geeft een privéspel `404 game_not_found`, zoals een onbekend id, tenzij je de accountsessie van de eigenaar of een genodigde als bearer meestuurt. Een iframe stuurt die nooit mee, dus in de browser zijn de rolpagina's van een privéspel er alleen voor kamers.

## GET /games/{id}/assets/{path}

Een publiek bestand uit de map `assets/` van het spel, met een Content-Type op basis van de extensie. Paden met `.`, `..`, lege delen of backslashes worden geweigerd. Onbekend pad: `404 asset_not_found`; onbekend spel: `404 game_not_found`.

Sinds 0.9 geeft een privéspel hier `404 game_not_found`, net als een onbekend spel, ook terwijl er een kamer van loopt. Alleen met de accountsessie van de eigenaar of een genodigde als bearer krijg je de bestanden. Een `<img>` stuurt die niet mee; daarom komt het icoon van een privéspel als `icon_data` in de metadata. Voor `/releases/{id}/{version}/…` geldt hetzelfde, met `404 asset_not_found`.

## GET /rooms/{code}/assets/{path}

Sinds 0.9. De bestanden van de versie die een lopende kamer speelt, voor wie de code heeft, ook van een privéspel. De rolpagina's van een kamer van een privéspel laden hun bestanden hier (van een openbaar spel van `/releases/…`, dat over kamers heen in de cache blijft); zie [kamers en versies](ontwikkelaars.md#kamers-en-versies). In tekstbestanden (HTML, CSS, JavaScript, JSON, SVG) wijzen absolute paden `/games/{id}/assets/…` naar dit adres. Onbekende of verlopen kamer: `404 room_not_found`; onbekend pad: `404 asset_not_found`.

## GET /sdk/mini-engine.js

De SDK-bundle die de server serveert. Spelpagina's importeren hem met:

```js
import { MiniEngine, loadSession } from '/sdk/mini-engine.js';
```

## Pagina's van Mini Engine

| Pad | Inhoud |
| --- | --- |
| `/` | Doorverwijzing naar `/home` |
| `/home` | De startpagina: **Doe mee** met een kamercode in zes letterblokjes, of pak zelf een doos om een kamer te maken (sinds 0.13; daarvoor tegels en spelkaarten). Sinds 0.7 staan de uitgelichte spellen eerst, aangevuld tot vier spellen; bij meer spellen is die aanvulling willekeurig, met een link naar `/home/games`. Sinds 0.9 komen na de uitgelichte spellen eerst de privéspellen die je mag zien, met het label **Privé** |
| `/home/games` | **Alle spellen** die aanstaan, als dozen (sinds 0.13; daarvoor kaarten): het icoon als deksel, de maker (sinds 0.14 bij een officieel spel het stempel *Officieel*), de eerste zin van de beschrijving, en in de hoekjes het aantal spelers, tv, eigen sets en stickers. De hele doos opent `/home/new/{id}`. Sinds 0.14 is het één kast zonder kopjes: eerst de uitgelichte spellen, daarna de rest. Sinds 0.7 staan de uitgelichte spellen bovenaan, en zoekt een zoekveld in titel, beschrijving, maker en id, zonder op hoofdletters of accenten te letten; de zoekopdracht staat in `?q=`. Sinds 0.9 staan er voor wie is ingelogd ook de eigen privéspellen en die waarvoor het account is uitgenodigd, met het label **Privé**; het aantal spellen in het linkvoorbeeld telt alleen openbare spellen. Tot 0.6.1 heette deze pagina `/home/spellen` |
| `/home/new/{id}` | Een kamer maken voor een spel. Sinds 0.13 ligt links de doos open, met het deksel ernaast, de hele beschrijving en de stickers of stempels in de doos, en rechts **Dek de tafel**: je naam, wie het spel leidt, een eigen set, de spelregels en **Maak kamer**. Sinds 0.13.2 liggen in de open doos de eerste vier onderdelen uit [`contents`](#wat-er-in-de-doos-zit), met de regel *In de doos: …* eronder; zonder `contents` liggen er kaarten, zonder regel. Sinds 0.14 staat bij een [officieel spel](#officiele-spellen) het stempel *Officieel* met *Gekozen door Mini Engine.* in plaats van *Gemaakt door …*, en begint het naamveld leeg, ook als je bent ingelogd. Sinds 0.9 geeft elk id dat geen openbaar, speelbaar spel is (onbekend, uit, geblokkeerd of privé) een 404 met deze pagina en het gewone linkvoorbeeld van *Nieuwe kamer*, zonder het id. Het script haalt het spel daarna op met je sessie: de eigenaar en genodigden zien het formulier, met **Privé** en de zin *Dit is een privéspel. Alleen de maker en wie is uitgenodigd, kunnen er een kamer mee maken. Meedoen kan iedereen met de code.* Ieder ander ziet *Dit spel bestaat niet.*, en wie niet is ingelogd, een link om in te loggen. Tot 0.9 gaf een onbekend spel hier een JSON-fout |
| `/home/join` | **Doe mee**: de kamercode in letterblokjes en je naam op een naamkaartje (*Hoe heet je?*), met `?room=CODE` al ingevuld. Sinds 0.13 toont de pagina de tafel van de kamer, met een stoel per speler. Sinds 0.9 noemt de pagina ook een privéspel, met `GET /api/v1/games/{id}?room=CODE`. Sinds 0.14 begint het naamveld leeg, ook als je bent ingelogd, en gaat de code van een kamer van een [lobby](../concepten/lobbys.md) door naar die lobby |
| `/home/account` | Inloggen of een account maken. Daarna je naam met je pion, het scoreblok, *Laatst gespeeld*, je stickers en **Mijn stapels** (sinds 0.13 in deze vorm); sinds 0.5.1 ook **Mijn dozen** voor wie zelf spellen uploadde (tot 0.13 **Mijn spellen**), sinds 0.9 met het label **Privé** bij een privéspel. Sinds 0.14 staat daar ook de knop **Lobby's**, als je eigen spellen hebt |
| `/home/account/achievements` | Sinds 0.7.1. Het **Album** (sinds 0.13 onder die naam): je stickers van ingebouwde spellen en je stempels van eigen spellen, per spel, met wat elk spel nog voor je heeft. Sinds 0.13.1 over zoveel bladzijden als nodig, twee naast elkaar op een breed scherm en één op een telefoon, met **Vorige** en **Volgende**. Met `#spel-{id}` opent het de bladzijde en de hele lijst van dat spel. Zie [achievements](../concepten/achievements.md#op-de-site-stickers-stempels-en-het-album) |
| `/home/sets`, `/home/sets/{id}` | **Mijn stapels** (tot 0.13 **Mijn sets**): eigen sets bekijken, maken en bewerken (sinds 0.5); sinds 0.13 ligt elke set er als een stapel kaarten. Na het bewaren opent `/home/sets/{id}?saved`. Sinds 0.9 ook voor een privéspel waarvan je eigenaar of genodigde bent |
| `/home/account/lobbies` | Sinds 0.14. Je [eigen lobby's](../concepten/lobbys.md#een-lobby-maken): maken, bewerken, de QR-code, de host-link en de logomaker. Een lobby maken kan alleen met eigen spellen |
| `/l/{slug}` | Sinds 0.14. De lobby voor gasten, op de telefoon: naam invullen, wachten aan tafel en daarna het spel. Met `#CODE` erachter is de code van de tv al ingevuld. Een onbekende lobby geeft 404. Zie [eigen lobby's](../concepten/lobbys.md#zo-komen-gasten-binnen) |
| `/l/{slug}/host` | Sinds 0.14. Het [host-scherm](../concepten/lobbys.md#het-host-scherm) van een lobby, voor de tv: QR-code, code, namen en **Start**, en tijdens het spel de hostpagina van het spel |
| `/l/{slug}/print` | Sinds 0.14. De [printkaart](../concepten/lobbys.md#de-qr-code-en-de-printkaart) van een lobby: een A4 met logo, titel, welkomsttekst, QR-code en adres |
| `/demo/…` | Oude adressen; ze sturen door naar hetzelfde pad onder `/home`, met de query erbij |
| `/room/{code}/{role}` | De kamerinterface die de rolpagina van het spel in een iframe laadt. Ze houdt het scherm aan (sinds 0.6.1), maakt het iframe zo groot als het zichtbare deel van het venster en neemt de `theme-color` van het spel over (sinds 0.6.5). Met `?wake` toont ze hoe dat gaat. Een host- of spelerslink in een tabblad zonder die plek gaat naar de andere rol van dat tabblad, of naar `/home/join?room=CODE` (sinds 0.6.4). Zie [pagina's per rol](../game-bouwen/rolpaginas.md#hoe-een-pagina-laadt) |
| `/og/games/{id}.png` | Sinds 0.6.1: de deelafbeelding van een spel dat aanstaat, getekend uit het icoon, de titel en het aantal spelers. Een privéspel geeft sinds 0.9 `404 game_not_found`, ook voor de eigenaar. Zie [linkvoorbeelden](../publiceren/overzicht.md#linkvoorbeelden) |
| `/og/rooms/{code}.png` | Sinds 0.6.1: de afbeelding bij een uitnodiging voor een bestaande kamer, met de titel van het spel en de code, ook bij een privéspel |
