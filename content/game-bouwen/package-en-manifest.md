---
title: Package en manifest
description: De mapstructuur van een gamepackage, alle velden van manifest.json met icon, contents, host_modes, achievements en set_kinds, het settings_schema en de grenzen die gecontroleerd worden.
section: SDK
group: Een game bouwen
order: 1
toc_depth: 3
---

# Package en manifest

Een spel is een map met een `manifest.json`, de pagina's per rol en een map `assets/`. `me dev` en `me game upload` controleren het package met dezelfde regels als de server, zodat je een fout al op je eigen computer ziet.

## Mapstructuur

```text
mijn-spel/
  manifest.json      verplicht
  host.html          verplicht
  player.html        verplicht
  display.html       verplicht bij has_display: true
  assets/            publieke bestanden: scripts, stijl, beelden, geluid, icoon
  data.json          optioneel: geheime speldata voor de host
  tests/             optioneel: je eigen tests, niet geüpload
```

- De `id` in het manifest heeft 1 tot 48 kleine ASCII-letters, cijfers of streepjes. Een nieuw spel uit de scaffolder gebruikt de slug als id en als mapnaam.
- Alleen bestanden onder `assets/` zijn publiek, op `/games/{id}/assets/…`.
- `data.json` leest alleen de host, met `gameData()`. Zet antwoorden daar, nooit in `assets/` of in de HTML. Speelt een kamer met een [eigen set](../concepten/eigen-sets.md), dan geeft `gameData()` de set in plaats van `data.json`.
- Symlinks zijn niet toegestaan, net als bestanden die buiten de map wijzen.
- `me game upload` slaat verborgen bestanden, `node_modules/`, `tests/` en de patronen uit `.meignore` over; zie [de me-CLI](../publiceren/cli.md#wat-me-game-upload-meestuurt).

### Grenzen van een package

| Grens | Waarde |
| --- | --- |
| Eén bestand | maximaal 2 MiB |
| Hele package | maximaal 10 MiB |
| Aantal bestanden | maximaal 4096 |
| Mapdiepte | maximaal 32 niveaus |

## Het manifest

Het manifest van het stemspel uit de scaffolder:

```json
{
  "id": "mijn-spel",
  "title": "Mijn Spel",
  "description": "A ready-to-play yes/no vote game. Customize the question and start voting.",
  "version": "0.1.0",
  "runtime": "host",
  "host_modes": ["playing", "tv"],
  "default_host_mode": "playing",
  "min_players": 1,
  "max_players": 24,
  "has_display": true,
  "default_settings": { "prompt": "Should we play another round?", "allow_change": true },
  "settings_schema": {
    "type": "object",
    "properties": {
      "prompt": { "type": "string", "maxLength": 120 },
      "allow_change": { "type": "boolean" }
    },
    "required": ["prompt", "allow_change"],
    "additionalProperties": false
  }
}
```

### Velden

| Veld | Type | Regel |
| --- | --- | --- |
| `id` | string | 1 tot 48 kleine letters, cijfers of streepjes; uniek op de server |
| `title` | string | Niet leeg, maximaal 200 bytes |
| `description` | string | Maximaal 4000 bytes. De eerste zin is de regel onder de titel op de [doos](#op-de-doos) |
| `version` | string | Niet leeg, maximaal 100 bytes |
| `min_players` | getal | Minstens 1 en niet groter dan `max_players` |
| `max_players` | getal | Maximaal 100 |
| `has_display` | boolean | `true` vraagt een `display.html` |
| `default_settings` | object | Moet voldoen aan `settings_schema` |
| `settings_schema` | object | Zie hieronder |
| `runtime` | `"host"` of `"server"` | Standaard `"host"` |
| `host_modes` | lijst | Standaard `["moderator"]`. Niet leeg. Bij `runtime: "host"` een keuze uit `"playing"`, `"tv"` en `"moderator"`; zie [host_modes](#host-modes) |
| `default_host_mode` | string | Standaard `"moderator"`; moet in `host_modes` staan |
| `icon` | string | Optioneel, sinds 0.5.1. Pad naar een SVG in `assets/`; zie [icon](#icon) |
| `contents` | lijst | Optioneel, sinds 0.13.2. Wat er in de doos zit: 1 tot 6 onderdelen uit een vaste lijst; zie [contents](#contents) |
| `supports_late_join` | boolean | Standaard `true` voor oudere manifests |
| `achievements` | lijst | Optioneel, sinds 0.5. Hoogstens 50; zie [achievements](#achievements) |
| `set_kinds` | lijst | Optioneel, sinds 0.5. Hoogstens 4 soorten eigen sets; zie [set_kinds](#set-kinds) |

Kies `supports_late_join` voor een nieuw spel bewust. De kamer zet later aansluiten pas aan met `allow_late_join: true`, en dat wordt geweigerd als het spel het niet ondersteunt.

`runtime: "server"` is er alleen voor het ingebouwde spel Common Dice. Een eigen spel gebruikt altijd `"host"`; zie [runtimes](../concepten/runtimes.md).

Er is geen veld om een spel privé te maken. Een [privéspel](../publiceren/overzicht.md#privespellen) maak je met `me game upload --private` of `me game private <id>`. Staat er `private` in het manifest, dan stoppen `me dev` en `me game upload` met een fout (CLI 0.9), en de server weigert een upload met `"private": true` in het manifest zonder `--private` (Mini Engine 0.9). Zo gaat een spel dat je voor jezelf bedoelde, niet per ongeluk voor iedereen live.

### host_modes

`host_modes` zegt wie het spel mag leiden; de maker van de kamer kiest er een op de pagina voor een nieuwe kamer. Zie [spelleidermodi](../concepten/spelleidermodi.md).

| `runtime` | Toegestaan in `host_modes` |
| --- | --- |
| `"host"` | `"playing"`, `"tv"` en `"moderator"`, in elke combinatie. `playing` sinds 0.5.1, `tv` sinds 0.5.2; daarvoor alleen `["moderator"]` |
| `"server"` | `"moderator"`, `"playing"` en `"hostless"`, zoals het ingebouwde spel aangeeft |

`hostless` kan niet bij `runtime: "host"`: zonder een verbonden hosttabblad is er geen scheidsrechter. Een lege lijst, `hostless` bij een eigen spel of een `default_host_mode` die niet in de lijst staat, weigeren `me dev`, `me game upload` en de server.

Een gezelschapsspel (bord, kaart, dobbel, tekenen) biedt `["playing", "tv"]` met `playing` als standaard, zoals in het voorbeeld hierboven: *Iedereen doet mee* of *TV*. Zo zetten `me init` en `me game new` het ook. Gebruik `moderator` alleen als de maker echt alleen leidt, zoals een quizmaster die de antwoorden kent:

```json
"host_modes": ["moderator"],
"default_host_mode": "moderator"
```

Een manifest zonder `host_modes` betekent `["moderator"]`, zoals vóór 0.5.1. Met `playing` is de hostpagina ook de spelerspagina van de maker, met `tv` het gedeelde scherm: zie [als de maker meespeelt](browserhost.md#als-de-maker-meespeelt) en [als de host een tv is](browserhost.md#als-de-host-een-tv-is).

### icon

Sinds 0.5.1 kan een spel een eigen icoon meenemen. Sinds 0.13 is het het deksel van je [doos](#op-de-doos) op de startpagina, op `/home/games` en op de pagina voor een nieuwe kamer (van 0.6.0 tot 0.13 stond het groot op een spelkaart), en sinds 0.6.1 staat het ook op de deelafbeelding van je spel. Zonder `icon` toont Common Dice zijn eigen lijntekening, en krijgt een ander spel de eerste letter van de titel op het deksel.

```json
"icon": "assets/icon.svg"
```

De server controleert het icoon bij elke upload, en `me game upload` en `me dev` doen dat al op je eigen computer:

| Regel | Waarde |
| --- | --- |
| Pad | Begint met `assets/` en eindigt op `.svg` |
| Bestand | Staat in het package |
| Grootte | Hoogstens 64 KiB |
| Inhoud | Geldige UTF-8 en bevat `<svg` |
| Niet toegestaan | `<script`, `<foreignObject`, `javascript:` en event-attributen zoals `onload=`, ongeacht hoofdletters |

Klopt het icoon niet, dan noemen `me dev` en `me game upload` de reden (*manifest.json: icon …*); de server weigert een upload met *Invalid icon: …*.

De pagina's van Mini Engine laden het icoon als `<img alt="">`, vanaf het gewone assetadres van de actieve versie: `/games/{id}/{icon}?v={version}`. In een `<img>` voert de browser geen scripts uit een SVG uit. Van een [privéspel](../publiceren/overzicht.md#privespellen) (sinds 0.9) laden ze hetzelfde icoon uit `icon_data`, een `data:`-URL in de metadata, omdat dat assetadres zonder sessie 404 geeft.

Zo ontwerp je een icoon dat in de lijst past:

- Een vierkant `viewBox="0 0 48 48"`.
- Een volle tegel met een eigen achtergrond en afgeronde hoeken (`rx="12"`). Houd de rand van die tegel effen en dekkend: het deksel neemt de kleur van de rand over, zodat je tekening los op het deksel staat.
- Teken die tegel als een effen `<rect>` met een eigen `fill` (of een verloop) die de hele viewBox vult. Sinds 0.13 kiest de server daaruit ook de [kleur van de doos](../api/games.md#de-kleur-van-de-doos) van je spel op de site. Met alleen losse vormen krijgt je doos een kleur uit het id.
- Eén of twee eenvoudige vormen in de kleuren van je spel.
- Geen tekst, geen lettertypes en geen verwijzingen naar andere bestanden, ook geen ingesloten afbeeldingen.

```xml
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48">
  <rect width="48" height="48" rx="12" fill="#1f3d2b"/>
  <circle cx="24" cy="24" r="11" fill="#f2c94c"/>
</svg>
```

### contents

Sinds 0.13.2 zeg je in `contents` wat er in de doos van je spel zit. Op de pagina voor een nieuwe kamer ligt je doos open. Daarin liggen de spelregels en de eerste vier onderdelen uit `contents`, en onder de doos staat de regel *In de doos: …*.

```json
"contents": ["board", { "kind": "dice", "count": 2 }, { "kind": "pawns", "label": "huizen en hotels" }]
```

`contents` is een lijst van 1 tot 6 onderdelen, het belangrijkste eerst. Een onderdeel is een naam uit de lijst hieronder, zoals `"board"`, of een object met die naam in `kind`:

| Sleutel | Regel |
| --- | --- |
| `kind` | Een van de tien namen hieronder. Elke naam staat hoogstens één keer in de lijst |
| `count` | Optioneel. Een geheel getal van 1 tot 999: hoeveel er in de doos zitten, voor het hele spel |
| `label` | Optioneel. 1 tot 24 tekens, zonder regeleinde of andere stuurtekens. Het vervangt de naam in de regel onder de doos; de tekening blijft die van `kind` |

Andere sleutels mogen er niet in. De tien namen, en hoe de site ze noemt:

| `kind` | Op de site |
| --- | --- |
| `phones` | telefoons |
| `controllers` | controllers |
| `cards` | kaarten |
| `dice` | dobbelstenen |
| `board` | speelbord |
| `pawns` | pionnen |
| `tiles` | tegels |
| `money` | speelgeld |
| `drawing_sheet` | tekenvel |
| `timer` | zandloper |

De spelregels liggen altijd in de doos; die noem je niet. Een paar voorbeelden:

| Spel | `contents` |
| --- | --- |
| Een kaartspel met een vaste stapel | `[{ "kind": "cards", "count": 108 }]` |
| Een quiz op tijd | `[{ "kind": "cards", "label": "vraagkaarten" }, "timer"]` |
| Een spel dat je alleen op je telefoon speelt | `["phones"]` |
| Een bordspel | `["board", { "kind": "dice", "count": 2 }, { "kind": "pawns", "label": "huizen en hotels" }]` |

**Tip:** geef `count` alleen als het aantal vast is, zoals 2 dobbelstenen of 108 kaarten. Hangt het af van het aantal spelers of van de instellingen, laat het dan weg. Gebruik `label` voor iets specifieks waar de lijst geen eigen naam voor heeft, zoals `huizen en hotels` of `vraagkaarten`, en schrijf het in het Nederlands, net als de rest van de doos.

**Zonder `contents`** zitten er kaarten in de doos, en staat er geen regel onder. Heeft je spel geen kaarten, zeg dan wat het wel heeft, bijvoorbeeld `["phones"]`. Een nieuw spel van `me init` of `me game new` heeft sinds CLI 0.11.1 al een `contents`; pas het aan naar wat er in jouw spel zit.

De server controleert `contents` bij elke upload, en `me dev` en `me game upload` doen dat sinds CLI 0.11.1 al op je eigen computer. De fout noemt de plek en de keuzes:

```text
manifest.json: contents[2]: onbekend onderdeel "card". Kies uit: phones, controllers, cards, dice, board, pawns, tiles, money, drawing_sheet, timer.
```

De server weigert een ongeldige lijst met `400 invalid_request`. Uploadde je een spel naar een server ouder dan 0.13.2, dan negeerde die het veld; na de update blijft die versie laden, met een ongeldige lijst dan zonder `contents`. In de spellenlijst staat `contents` altijd als lijst objecten; zie [wat er in de doos zit](../api/games.md#wat-er-in-de-doos-zit). CLI 0.11.0 negeert het veld ook. In de types heet het `Manifest.contents`, met `ContentKind` voor de tien namen; zie [Manifest](../sdk/types.md#manifest).

### Op de doos

Sinds 0.13 tonen `/home` en `/home/games` elk spel als een doos, in een van de twintig [doos-kleuren](../api/games.md#de-kleur-van-de-doos) van Mini Engine (tot 0.13 was dat een spelkaart). De server kiest de kleur uit de tegel van je `icon`. De hele doos opent de pagina voor een nieuwe kamer. Wat erop staat, komt uit je manifest:

| Op de doos | Komt uit |
| --- | --- |
| Het deksel | `icon`, groot op een vlak in de kleur die het meest voorkomt langs de rand van je tegel, als die rand grotendeels dekkend is. Anders staat het icoon iets kleiner op het deksel. Zonder `icon` staat de eerste letter van de titel op het deksel |
| De titel | `title` |
| *door …* (sinds 0.6.1) | De weergavenaam van het account dat het spel uploadde. Een `author` in het manifest wordt genegeerd. Bij een [officieel spel](../api/games.md#officiele-spellen) staat er sinds 0.14 een stempel *Officieel*, met een zegel op het deksel; het ingebouwde spel is altijd officieel |
| Eén regel onder de titel | De eerste zin van `description`, afgekapt op drie regels |
| Het aantal spelers, in een hoekje | `min_players` en `max_players`, zoals *2–8 spelers*; vanaf een maximum van 20 *Vanaf 2 spelers* |
| *Met tv* | `has_display: true`, of `tv` in `host_modes` |
| *Eigen …* | `set_kinds`: bij één soort *Eigen* met de titel van die soort in kleine letters, zoals *Eigen vragenlijst*; bij meer soorten *Eigen stapels* |
| *3 stempels* | Het aantal `achievements`. Op de site heten achievements [stickers en stempels](../concepten/achievements.md#op-de-site-stickers-stempels-en-het-album): de doos van een eigen spel telt stempels, die van een ingebouwd spel stickers |
| *Privé* (sinds 0.9) | Je hebt het spel [privé](../publiceren/overzicht.md#privespellen) gemaakt; alleen jij en wie je uitnodigt, zien de doos |

Laat de eerste zin van je beschrijving dus op zichzelf staan, en kies een `title` voor je soort set die goed leest na *Eigen*. De pagina voor een nieuwe kamer toont de doos open, met het deksel ernaast en de hele beschrijving; daar is ruimte voor uitleg. Sinds 0.13.2 liggen in die open doos de onderdelen uit [`contents`](#contents), en zonder `contents` kaarten. Sinds 0.7 zoekt het zoekveld op `/home/games` in de titel, de beschrijving, de naam van de maker en het id. Hoe je spel eruitziet als iemand een link deelt, staat bij [linkvoorbeelden](../publiceren/overzicht.md#linkvoorbeelden).

## settings_schema

Het instellingenschema is een kleine, strikte subset van JSON Schema. Het schema en de standaardwaarden worden gecontroleerd bij `me dev` en bij elke upload, en de instellingen van elke kamer daarna.

Op het hoogste niveau:

| Sleutel | Regel |
| --- | --- |
| `type` | Altijd `"object"` |
| `properties` | Object met één definitie per instelling. De naam van elke instelling is 1 tot 64 tekens: letters zonder accent, cijfers, `_` of `-` (sinds 0.13 bij de upload) |
| `required` | Optioneel: lijst met unieke namen uit `properties` |
| `additionalProperties` | Altijd `false` |
| `title`, `description`, `default` | Optionele annotaties |

Per instelling:

| Sleutel | Regel |
| --- | --- |
| `type` | `"integer"`, `"number"`, `"string"` of `"boolean"` |
| `enum` | Niet-lege lijst van hoogstens 64 waarden (sinds 0.5), zonder dubbele, elk van het juiste type |
| `minimum`, `maximum` | Alleen bij `integer` en `number`; minimum niet groter dan maximum |
| `maxLength` | Alleen bij `string`; een niet-negatief geheel getal |
| `title`, `description` | Tekst |
| `default` | Moet zelf geldig zijn |

Lijsten, geneste objecten, `$ref` en andere JSON Schema-onderdelen worden afgewezen met *Unsupported settings schema feature*.

Een voorbeeld met grenzen en een keuzelijst:

```json
{
  "type": "object",
  "properties": {
    "rounds": { "type": "integer", "minimum": 1, "maximum": 20, "title": "Rondes" },
    "mode": { "type": "string", "enum": ["normal", "quick"] }
  },
  "required": ["rounds", "mode"],
  "additionalProperties": false
}
```

Bij het maken van een kamer worden de meegegeven instellingen over `default_settings` heen gelegd. Daarna vervangt de host instellingen altijd als geheel object.

Het formulier voor een nieuwe kamer toont de instellingen sinds 0.5.5 in de volgorde van `required`, daarna de rest. Zet de namen in `required` dus in de volgorde waarin mensen ze moeten zien. Een `title` wordt het label, een `description` de uitleg eronder.

### Instellingen liggen vast tijdens het spelen

De maker kiest de instellingen in het formulier voor een nieuwe kamer. Daarna liggen ze in de praktijk vast. Toon ze in je spel als gewone tekst, bijvoorbeeld een korte regel *Regels: 5 rondes, 30 seconden per vraag*, en zet er geen knoppen of velden bij om ze te wijzigen.

`setSettings` bestaat nog voor een spel dat het echt nodig heeft. Maar regels die veranderen terwijl mensen spelen, maken een spel oneerlijk. En een formulier dat bij elke snapshot opnieuw rendert, verliest makkelijk een klik.

## achievements

Sinds 0.5 kan een spel [achievements](../concepten/achievements.md) declareren:

```json
"achievements": [
  { "id": "winnaar", "title": "Winnaar", "description": "Win de ronde." },
  { "id": "unaniem", "title": "Unaniem", "description": "Iedereen stemde hetzelfde als jij." }
]
```

| Veld | Regel |
| --- | --- |
| `id` | 1 tot 48 tekens: kleine letters, cijfers, `_` of `-`, beginnend met een letter of cijfer. Uniek binnen het spel. |
| `title` | 1 tot 60 tekens, niet leeg, geen controletekens |
| `description` | 1 tot 160 tekens, niet leeg, geen controletekens |

In een eigen spel kent de host ze toe met `client.award(playerId, achievementId)`. Ze staan op het account apart van die van de ingebouwde spellen, omdat de server ze niet kan controleren.

## set_kinds

Sinds 0.5 kan een spel aangeven welke inhoud spelers zelf mogen maken en op hun account bewaren, zoals een eigen vragenlijst. Elke soort heeft een schema:

```json
"set_kinds": [
  {
    "id": "deck",
    "title": "Kaartspel",
    "description": "Tien tot veertig stellingen om over te stemmen.",
    "schema": {
      "type": "object",
      "properties": {
        "cards": {
          "type": "array",
          "minItems": 10,
          "maxItems": 40,
          "items": { "type": "string", "minLength": 1, "maxLength": 120 }
        }
      },
      "required": ["cards"],
      "additionalProperties": false
    }
  }
]
```

`id`, `title` en `description` volgen dezelfde regels als bij achievements. Het `schema` gebruikt het schemadialect voor sets: objecten, lijsten, tekst, getallen en booleans, tot 8 niveaus diep. Dat is ruimer dan het platte `settings_schema` hierboven, maar wel begrensd. Alle regels staan bij [eigen sets](../concepten/eigen-sets.md#het-schemadialect).

De host leest de gekozen set met `gameData()`, en de snapshot noemt hem in `room.set`.

## Controle

Het hele manifest, ook `icon`, `contents`, `achievements` en `set_kinds`, wordt op drie plekken met dezelfde regels gecontroleerd:

- `me dev` toont een fout in het overzicht en in de terminal, en laadt opnieuw zodra je hem hebt opgelost.
- `me game upload` controleert het package voordat er iets wordt verstuurd.
- De server controleert elke upload nog eens en weigert een ongeldig package met `400 invalid_request` en de reden.

Sinds 0.13 bestaan de namen van instellingen in `settings_schema` en van velden in het schema van een soort set uit 1 tot 64 letters zonder accent, cijfers, `_` of `-`. Sinds CLI 0.11.1 controleren ook `me dev` en `me game upload` die regel. CLI 0.11.0 liet zo'n naam door tot de server hem weigerde. Zie [upgraden](../upgraden.md#van-0-12-naar-0-13).

`contents` kent een oudere CLI of server nog niet: CLI 0.11.0 en een server ouder dan 0.13.2 negeren het zonder fout, en dan zie je het niet in de doos.

## HTML en assets

- Verwijs naar assets en de SDK met absolute paden: `/games/mijn-spel/assets/app.js` en `/sdk/mini-engine.js`. Imports tussen je eigen modules schrijf je relatief; zie [versies en kamers](../publiceren/versies.md).
- In een kamer wijzen die paden sinds 0.9 naar de bestanden van de kamer, `/rooms/<code>/assets/…`, ook in je CSS, JavaScript, JSON en SVG. Zo laadt bijvoorbeeld een lettertype dat je stylesheet als `/games/mijn-spel/assets/…` noemt uit de versie van de kamer, ook als het spel privé is. Bouw zo'n pad niet in stukjes op in je code, want dan herkent de engine het niet; gebruik `new URL('./bestand', import.meta.url)` of een relatief pad.
- Mini Engine stuurt een strikte Content-Security-Policy mee: `default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; connect-src 'self'`. Inline `<script>`-blokken en scripts, lettertypes of beelden van een CDN werken dus niet. Zet alles in `assets/`. `me dev` stuurt dezelfde policy mee.
- Inline stijlen en `data:`-beelden mogen wel.
- Afbeeldingen uit een eigen set staan op `/media/…`, op dezelfde origin als je spel, en mogen dus ook. Zie [afbeeldingen tonen in je spel](../concepten/eigen-sets.md#afbeeldingen-tonen-in-je-spel).

## Vertrouwen

Een spel draait op dezelfde origin als de pagina's van Mini Engine. Het kan de kamersleutel van dat tabblad en een eventuele accountsessie uit de browser lezen. Daarom kan alleen publiceren wie een dev-key heeft; zie [je game publiceren](../publiceren/overzicht.md). Gebruik in je spel alleen code die je zelf begrijpt.
