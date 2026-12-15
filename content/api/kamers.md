---
title: Kamers
description: Alle kamerroutes van de HTTP API met methode, pad, toegang, request, response en foutcodes, ook voor eigen sets, achievements, timers en enveloppen.
section: API
order: 3
toc_depth: 3
---

# Kamers

Kamerroutes staan onder `/api/v1/rooms`. Behalve maken, meedoen en de openbare info vragen ze een kamersleutel als `Authorization: Bearer <token>`. Muterende routes geven de bijgewerkte snapshot voor jouw rol terug. Dezelfde handelingen kun je ook via de [websocket](websocket.md) doen.

## Maken en meedoen

### POST /api/v1/rooms

Maakt een kamer. **Toegang:** iedereen. Met een optionele accountsleutel koppelt de server het account aan de spelersplek van de maker (als die meespeelt), en onthoudt hij het als account van de host. Dat laatste is nodig om in een eigen spel [achievements toe te kennen](#post-api-v1-rooms-code-achievements).

```json
{
  "game_id": "common-dice",
  "name": "Hessel",
  "max_players": 12,
  "settings": { "dice_count": 5, "sides": 6 },
  "config": { "host_mode": "hostless", "display_enabled": true, "allow_late_join": false }
}
```

| Veld | Verplicht | Regel |
| --- | --- | --- |
| `game_id` | ja | Een geïnstalleerd spel dat aanstaat. Een privéspel alleen met de accountsleutel van de eigenaar of een genodigde (sinds 0.9) |
| `name` | nee | Naam van een meespelende maker, 1 tot 24 tekens; standaard `Spelleider`. Op de pagina voor een nieuwe kamer is dit het naamkaartje *Jouw naam aan tafel* (tot 0.13 het veld *Jouw naam*) |
| `max_players` | nee | Binnen `min_players` en `max_players` van het spel. Standaard het maximum van het spel, begrensd op 24. Een meespelende maker telt mee |
| `settings` | nee | Wordt over `default_settings` gelegd en daarna gecontroleerd |
| `config` | nee | Weggelaten velden: de standaardmodus van het spel, `display_enabled` gelijk aan `has_display`, `allow_late_join: false` |
| `set_id` | nee | Sinds 0.5. Een [eigen set](../concepten/eigen-sets.md) van het ingelogde account voor dit spel. Vraagt de accountsleutel. |

**Antwoord** `201`:

```json
{ "code": "HWKRTZ", "token": "HOST_SECRET", "role": "host", "player_id": "creator-uuid", "display_token": "DISPLAY_SECRET" }
```

Bij `host_mode: "moderator"` en `"tv"` is `player_id` `null`. Staat het scherm uit, dan ontbreekt `display_token`.

Sinds 0.5.1 kan `host_mode: "playing"` ook bij een eigen spel (`runtime: "host"`), als het manifest die modus in `host_modes` heeft. Net als bij een serverspel is de sleutel van de maker dan tegelijk host en speler: `role` is `host`, `player_id` is de spelersplek van de maker, de naam komt uit `name` en het account uit de accountsleutel. Die plek staat meteen klaar.

```json
{ "game_id": "vier-pionnen", "name": "Dani", "config": { "host_mode": "playing" } }
```

Sinds 0.5.2 kan een eigen spel ook `host_mode: "tv"` aanbieden: de sleutel van de maker is dan host zonder spelersplek, en `name` wordt niet gebruikt.

```json
{ "game_id": "vier-pionnen", "config": { "host_mode": "tv" } }
```

Met `set_id` controleert de server dat de set van jouw account is, bij `game_id` hoort, en dat zijn soort voorkomt in de versie van het spel die de kamer krijgt. Daarna controleert hij de inhoud opnieuw tegen die versie. De kamer krijgt een kopie: wijzig of verwijder je de set later, dan blijft de kamer met de kopie spelen. De snapshot toont welke set het is in het veld [`set`](#get-api-v1-rooms-code).

```json
{ "game_id": "quiz-bij-dani", "settings": { "count": 10, "seconds": 20 }, "set_id": "8a41c2d0-…" }
```

Sinds 0.9 maakt een [privéspel](../publiceren/overzicht.md#privespellen) alleen een kamer voor zijn eigenaar en de accounts die die uitnodigde, met hun accountsleutel. Voor ieder ander antwoordt de server `404 game_not_found`, precies zoals bij een onbekend spel. Dat geldt ook met een ongeldige accountsleutel: de server kijkt eerst of je het spel mag zien, en pas daarna naar de sleutel. Bij een openbaar spel geeft een ongeldige sleutel `401 unauthorized`, zoals voorheen. Body en antwoord zijn gelijk gebleven. Meedoen blijft open: iedereen met de code doet mee in een kamer van een privéspel.

**Fouten:** `400 invalid_request` (onbekende modus, capaciteit, instellingen of config; later aansluiten of scherm bij een spel dat het niet ondersteunt; een hostspel met `hostless`, of met een modus die niet in `host_modes` van het spel staat; een set van een ander spel, van een soort die deze versie niet kent of met inhoud die niet past), `401 unauthorized` (ongeldige accountsleutel, of `set_id` zonder accountsleutel), `404 game_not_found` (onbekend, uit, of een privéspel dat je niet mag zien), `404 set_not_found`, `409 release_changed` (het spel kreeg net een nieuwe versie; probeer het opnieuw), `429 rate_limit`, `503 room_limit`.

### POST /api/v1/rooms/{code}/join

Doet mee als speler. **Toegang:** iedereen; met een optionele accountsleutel. Ook in een kamer van een privéspel is geen account nodig.

```json
{ "name": "Sander" }
```

**Antwoord** `201`:

```json
{ "code": "HWKRTZ", "token": "PLAYER_SECRET", "role": "player", "player_id": "player-uuid" }
```

Namen zijn 1 tot 24 tekens zonder controletekens en uniek binnen de kamer, ongeacht hoofdletters. De body mag geen `account_id` bevatten.

Sinds 0.14 kan een kamer bij een [eigen lobby](../concepten/lobbys.md) horen. Gasten doen dan mee via de lobby, niet via deze route. De server antwoordt `409 lobby_room`, met in de fout ook `url`, het pad naar de lobby met de code erachter:

```json
{ "error": { "code": "lobby_room", "message": "Deze kamer hoort bij een lobby. Doe mee via miniengine.nl/l/kerst.", "url": "/l/kerst#HWKRTZ" } }
```

Stuur de speler naar dat pad op dezelfde server; `/home/join` doet dat ook. Is de lobby geblokkeerd, dan ontbreekt `url`.

**Fouten:** `400 invalid_request` (naam), `401 unauthorized`, `404 room_not_found`, `409 room_started`, `409 room_full`, `409 name_taken`, `409 already_joined`, `409 lobby_room` (sinds 0.14, een kamer van een lobby), `429 rate_limit`.

## Lezen

### GET /api/v1/rooms/{code}/info

Openbaar. Geen namen en geen spelstand.

```json
{
  "code": "HWKRTZ",
  "game_id": "common-dice",
  "game_version": "2.0.0",
  "status": "lobby",
  "player_count": 3,
  "max_players": 12,
  "config": { "host_mode": "hostless", "display_enabled": true, "allow_late_join": false },
  "runtime": "server",
  "set": null
}
```

- `game_version` is de versie van het spel die de kamer speelt, of `null` voor een kamer van vóór versies.
- `set` is de [eigen set](../concepten/eigen-sets.md) waarmee de kamer speelt, als `{ "id", "kind", "title" }`, net als in de [snapshot](#get-api-v1-rooms-code), of `null`. De inhoud van de set staat er nooit in. Zo kan de pagina om mee te doen de naam van de set tonen.

**Fouten:** `404 room_not_found`.

### GET /api/v1/rooms/{code}

De snapshot voor de rol van de sleutel. **Toegang:** host, speler of scherm.

Elke snapshot bevat `code`, `game_id`, `game_version`, `status`, `version`, `max_players`, `settings`, `host_connected`, `host_player_id`, `players`, `public_state`, `you`, `runtime`, `config`, `round_id` en `set`. Heeft de kamer timers, dan sinds 0.10 ook [`timers`](#timers-in-de-snapshot); heeft ze enveloppen, dan sinds 0.11 ook [`sealed`](#enveloppen-in-de-snapshot). De host krijgt ook `host_state` en `player_states`, en `private_state` als hij meespeelt. Een speler krijgt `private_state`. Zie [kamers en rollen](../concepten/kamers-en-rollen.md#een-snapshot).

`set` is sinds 0.5 de [eigen set](../concepten/eigen-sets.md) waarmee de kamer speelt, voor alle rollen zichtbaar, of `null`:

```json
{ "set": { "id": "8a41c2d0-…", "kind": "questions", "title": "Dani's filmavond" } }
```

De inhoud van de set staat nooit in een snapshot.

`host_player_id` is sinds 0.5.1 de spelersplek van de maker als die meespeelt, anders `null`. Iedere rol krijgt het, zodat elke pagina de spelleider in de spelerslijst kan aanwijzen:

```json
{ "host_player_id": "5f0c…", "you": { "role": "player", "player_id": "8d2a…" } }
```

**Fouten:** `401 unauthorized`, `404 room_not_found`.

### GET /api/v1/rooms/{code}/game-data

De geheime speldata. **Toegang:** host.

- Speelt de kamer met een [eigen set](../concepten/eigen-sets.md), dan is dit de inhoud van die set, precies zoals de maker hem opsloeg. Een afbeelding staat erin als `/media/{id}`; zie [afbeeldingen](accounts.md#afbeeldingen).
- Anders is het de `data.json` van de versie die de kamer speelt, of `null` als het spel er geen heeft.

**Fouten:** `401 unauthorized`, `403 forbidden`, `404 room_not_found`.

## Spelen

### POST /api/v1/rooms/{code}/ready

Zet je klaarstatus. **Toegang:** deelnemer met een spelersplek, alleen in de lobby.

Bij een eigen spel staat de plek van een meespelende maker altijd klaar. Een `ready` vanaf de hostsleutel mag wel en verandert alleen die vlag; het starten houdt er geen rekening mee.

```json
{ "ready": true }
```

**Antwoord** `200`: de snapshot. Klaarzetten verhoogt de versie niet.

**Fouten:** `403 forbidden` (geen spelersplek), `409 room_started`.

### POST /api/v1/rooms/{code}/actions

Stuurt een actie. **Toegang:** bij een serverspel deelnemers en de host, volgens de spelregels; bij een hostspel alleen spelers. Het scherm nooit. Ook een meespelende maker in een hostspel stuurt geen actie (`403 forbidden`): de hostpagina past de eigen zetten zelf toe met [`PUT /api/v1/rooms/{code}/state`](#put-api-v1-rooms-code-state).

```json
{ "name": "roll", "data": { "held": [0, 2] }, "action_id": "3d6c1b0e-…" }
```

| Veld | Regel |
| --- | --- |
| `name` | 1 tot 64 tekens: letters, cijfers, `_`, `.`, `-` |
| `data` | Maximaal 8 KiB; een object bij serverspellen |
| `action_id` | Optioneel, 1 tot 64 tekens zonder controletekens |

**Antwoord** `200`: de snapshot. Bij een serverspel is de wijziging dan al opgeslagen. Bij een hostspel betekent het alleen dat de actie in de wachtrij van de host staat.

**Fouten:** `400 invalid_request`, `403 forbidden`, `409 host_offline` en `409 game_not_running`. Zie de acties van [Common Dice](../game-bouwen/voorbeelden.md#de-acties).

### PUT /api/v1/rooms/{code}/state

Vervangt de volledige spelstand. **Toegang:** host, alleen bij `runtime: "host"`.

```json
{
  "expected_version": 4,
  "public_state": { "round": 1 },
  "host_state": { "answer": "Venus" },
  "player_states": { "player-uuid": { "cards": [1, 2] } }
}
```

Weggelaten `host_state` wordt `null`, weggelaten `player_states` wordt `{}`. Elke sleutel in `player_states` moet een bestaande speler zijn. Sinds 0.10 zijn `public_state`, `host_state` en elke waarde in `player_states` hoogstens 64 niveaus diep: arrays en objecten in elkaar, dus `[[1]]` is twee niveaus. De server slaat de stand nog een paar niveaus dieper op en moet hem na een herstart kunnen teruglezen.

**Fouten:** `400 invalid_request` (onbekende speler, of dieper dan 64 niveaus), `403 forbidden` (geen host, of een serverspel), `409 version_conflict`, `413 state_too_large`.

### POST /api/v1/rooms/{code}/achievements

Sinds 0.5. Kent een [achievement](../concepten/achievements.md) van het spel toe aan een speler. **Toegang:** host, alleen bij `runtime: "host"`, tijdens of na het spel. Bij een serverspel kent de server zelf toe.

```json
{ "player_id": "5f0c…", "achievement_id": "winnaar" }
```

**Antwoord** `200`:

```json
{
  "player_id": "5f0c…",
  "achievement": { "id": "winnaar", "title": "Winnaar", "description": "Win de ronde." },
  "already_earned": false
}
```

De server bewaart de achievement op het account van de speler met `source: "game"`, en stuurt de kamer een websocketbericht `achievement`. Had de speler hem al, dan verandert er niets, komt er geen bericht en is `already_earned` `true`.

De speler moet in de kamer zitten en een account hebben. Het id moet voorkomen in de versie van het spel die de kamer speelt. De kamer moet gemaakt zijn door iemand die was ingelogd, en de speler mag niet hetzelfde account hebben als de host. Sinds 0.5.1 geldt die laatste regel niet voor de eigen plek van een meespelende maker (`host_player_id`): die verdient achievements zoals elke speler. Een spelleider die met hetzelfde account ook als speler meedoet, kan zichzelf nog steeds niets geven.

**Fouten:** `invalid_json`, `401 unauthorized`, `403 forbidden` (geen host, of een serverspel), `403 not_eligible` (gast, kamer zonder account gemaakt, of je eigen account op een andere plek dan `host_player_id`), `404 achievement_unknown`, `404 player_not_found`, `404 room_not_found`, `409 game_not_running` (de kamer staat in de lobby), `429 rate_limit` (meer dan 30 per kamer per minuut).

## Timers

Sinds 0.10 bewaakt de server de deadlines van een eigen spel. De host zet een timer, iedere rol ziet de deadline in de snapshot, en als de timer afloopt, krijgt de host over de websocket het bericht [`timer.fired`](websocket.md#een-timer-loopt-af), tot hij dat bevestigt met `timer.ack`. Bevestigen kan alleen over de websocket. Hoe je timers in een spel gebruikt, staat bij [timers en de klok van de server](../concepten/timers.md).

Een timer hoort bij de kamer, niet bij een verbinding. Hij loopt door als de host wegvalt of herlaadt, en de deadline wordt met de kamer opgeslagen, zodat hij ook een herstart van de server overleeft. Tijdens het afsluiten gaat geen timer af; een timer die tijdens een herstart afliep, gaat direct na het laden af. Deadlines komen van de systeemklok van de server: wordt die verzet, dan schuiven lopende deadlines mee.

Een lopende timer telt als activiteit, maar hoogstens 72 uur. Een kamer verloopt twaalf uur na haar laatste activiteit, of twaalf uur na de deadline van haar laatste timer als dat later is, maar nooit later dan 72 uur na haar laatste activiteit. Activiteit is elke opdracht en elke verbinding die openstaat. Zit de server vol (500 kamers), dan maakt voor een nieuwe kamer eerst een kamer plaats die alleen nog door een timer leeft, dus twaalf uur of langer zonder activiteit, de langst stille eerst. Haar verbindingen krijgen `room_expired`. Verwijder je de kamer of verloopt ze, dan zijn haar timers ook weg.

### Timers in de snapshot

Iedere rol ziet de timers van de kamer onder `timers`, per id:

```json
{ "timers": { "answer": { "deadline": 1792656439123, "data": { "question": 3 }, "fired": false } } }
```

- `deadline` is servertijd in milliseconden sinds de Unix-epoch.
- `data` is wat de host meegaf, of `null`. Iedere rol ziet het: zet er geen geheimen in.
- `fired` wordt `true` zodra de deadline op de server voorbij is. Een afgelopen timer blijft zo staan tot de host hem wist of vervangt, of tot er een nieuwe lobby begint. Of de host hem bevestigde, staat er niet in.

Heeft de kamer geen timers, dan ontbreekt het veld `timers`; de snapshot is dan precies zoals vóór 0.10. Timers verhogen `version` nooit, ook niet als ze afgaan. Ze botsen dus niet met de `expected_version` van [`PUT /api/v1/rooms/{code}/state`](#put-api-v1-rooms-code-state).

### PUT /api/v1/rooms/{code}/timers/{id}

Zet of vervangt een timer. **Toegang:** host, alleen bij `runtime: "host"`.

```json
{ "ms": 20000, "data": { "question": 3 } }
```

| Veld | Verplicht | Regel |
| --- | --- | --- |
| `ms` | ja | Een heel getal van 1000 tot 604800000 (1 seconde tot 7 dagen). De deadline is het moment waarop de server het verzoek verwerkt, plus `ms` |
| `data` | nee | Elke JSON-waarde van hoogstens 256 bytes en 64 niveaus diep (arrays en objecten in elkaar); standaard `null` |

De `id` in het pad is 1 tot 64 tekens uit `A-Z`, `a-z`, `0-9`, `_`, `.`, `:` en `-`. Bestaat die id al, dan vervangt de nieuwe timer de oude: de nieuwe deadline geldt en de timer loopt weer.

Een kamer heeft hoogstens 16 timers, afgelopen timers meegeteld. Is ze vol en zet je een nieuwe id, dan maakt de bevestigde afgelopen timer plaats die het eerst afliep. Een afgelopen timer die de host nog niet bevestigde, maakt nooit plaats. Is er geen bevestigde afgelopen timer, dan volgt `409 timer_limit`.

Zetten en wissen samen kan over HTTP hoogstens 60 keer per minuut per IP-adres.

**Antwoord** `200`: de snapshot, met de timer erin.

**Fouten:** `400 invalid_request` (id, `ms` of `data` buiten de grenzen), `422 invalid_json` (een body van de verkeerde vorm: een `ms` die geen heel getal is, negatief of tekst, een ontbrekende `ms` of een onbekend veld), `401 unauthorized`, `403 forbidden` (geen host, of een serverspel: Common Dice houdt zelf de tijd bij), `404 room_not_found`, `409 timer_limit`, `429 rate_limit`.

### DELETE /api/v1/rooms/{code}/timers/{id}

Wist een timer, lopend of afgelopen. **Toegang:** host, alleen bij `runtime: "host"`. Een onbekende id verandert niets en geeft ook `200`.

**Antwoord** `200`: de snapshot.

**Fouten:** `400 invalid_request` (id), `401 unauthorized`, `403 forbidden`, `404 room_not_found`, `429 rate_limit`.

## Enveloppen

Sinds 0.11 houdt de server de antwoorden van een eigen spel vast tot iedereen heeft ingeleverd: een [verzegelde envelop](../concepten/enveloppen.md). De host begint hem, de stoelen die hij noemt leveren rechtstreeks bij de server in, en tot de envelop opengaat ziet niemand een inzending van een ander, ook een meespelende host niet. Hij gaat open zodra de laatste inlevert, als de deadline verstrijkt of als de host hem opent; dan krijgt de host over de websocket [`sealed.revealed`](websocket.md#een-envelop-gaat-open).

Enveloppen worden met de kamer opgeslagen, inzendingen inbegrepen, en overleven een herstart; een deadline die tijdens de herstart verstreek, opent de envelop direct na het laden. Terug naar de lobby wist ze. Ze verhogen `version` nooit. Zolang een envelop dicht is, houdt zijn deadline de kamer levend, zoals een timer.

Alle vier de routes samen kunnen over HTTP hoogstens 120 keer per minuut per IP-adres. Een body van de verkeerde vorm of met een onbekend veld geeft `422 invalid_json`.

### Enveloppen in de snapshot

Iedere rol ziet de enveloppen van de kamer onder `sealed`, per id, zoals die rol ze mag zien:

```json
{ "sealed": { "bluf": { "status": "sealed", "players": ["p1", "p2"], "submitted": ["p2"], "max_bytes": 8192, "deadline": 1792656499123, "reveal": "host", "once": false, "data": { "ronde": 2 }, "key": null, "started_at": 1792656439123, "revealed_at": null, "reason": null, "mine": "Een giraf" } } }
```

- `status` is `sealed` of `revealed`. `players` is wie inlevert, `submitted` wie dat al deed. `max_bytes` is het aandeel van elke speler: zo groot mag een inzending zijn.
- `mine` krijgt alleen een stoel die inleverde: zijn eigen inzending.
- `entries`, alle inzendingen per speler-id, komt pas als de envelop open is: bij `reveal: "host"` alleen voor de host, bij `reveal: "all"` voor iedere rol.
- `reason` is `complete`, `deadline` of `host` zodra hij open is, met `revealed_at`. `data` en `key` ziet iedereen: zet er geen geheimen in.

Heeft de kamer geen enveloppen, dan ontbreekt het veld `sealed`; de snapshot is dan precies zoals vóór 0.11.

### PUT /api/v1/rooms/{code}/sealed/{id}

Begint een envelop, of begint hem opnieuw, leeg. **Toegang:** host, alleen bij `runtime: "host"`.

```json
{ "ms": 60000, "data": { "ronde": 2 }, "reveal": "host" }
```

| Veld | Verplicht | Regel |
| --- | --- | --- |
| `players` | nee | Speler-id's van stoelen in de kamer, elk één keer, minstens één. Standaard alle stoelen nu, ook die van een meespelende host |
| `ms` | nee | Een heel getal van 1000 tot 604800000. Dan gaat de envelop vanzelf open op het moment waarop de server het verzoek verwerkt, plus `ms` |
| `data` | nee | Elke JSON-waarde van hoogstens 256 bytes; standaard `null` |
| `reveal` | nee | `"host"` (standaard) of `"all"` |
| `once` | nee | `true`: een inzending kan niet vervangen worden |
| `key` | nee | 1 tot 64 bytes. Heeft de envelop met deze id al deze `key`, dan verandert er niets |
| `max_bytes` | nee | 1 tot 8192: een kleiner aandeel per speler, zodat er ruimte overblijft voor andere enveloppen |

Een kamer heeft hoogstens 8 enveloppen, open enveloppen meegeteld; een negende id geeft `409 sealed_limit`. De server laat er nooit zelf een vallen: wis eerst een envelop die je verwerkte. Elke speler krijgt bij de start een eigen aandeel van de 64 KiB van de kamer: 8192 bytes (of `max_bytes`), of wat vrij is gedeeld door het aantal spelers als dat minder is. Een envelop houdt al zijn aandelen vast, dicht of open, tot hij gewist wordt; niet alleen wat erin zit, want de `max_bytes` van een volgende envelop zou dat verraden. Met de standaard 8192 houdt één dichte envelop met 8 of meer spelers de hele kamer vast: vraag voor twee tegelijk om minder, zoals `max_bytes: 2048` en `max_bytes: 64`. Is er per speler minder dan 64 bytes vrij (of minder dan `max_bytes` als die kleiner is), dan volgt `413 sealed_too_large`.

**Antwoord** `200`: de snapshot, met de envelop erin.

**Fouten:** `400 invalid_request` (id, `ms`, `data` (ook dieper dan 64 niveaus), `key`, `max_bytes` of `players`), `401 unauthorized`, `403 forbidden` (geen host, of een serverspel), `404 room_not_found`, `409 sealed_limit`, `413 sealed_too_large`, `422 invalid_json`, `429 rate_limit`.

### POST /api/v1/rooms/{code}/sealed/{id}/submit

Levert in. **Toegang:** een stoel die de envelop noemt; ook de host met zijn eigen stoel.

```json
{ "value": "Een giraf met hoogtevrees" }
```

`value` is elke JSON-waarde behalve `null`, hoogstens `max_bytes` en 64 niveaus diep. Elke poging telt mee voor de 20 per speler per envelop, ook een geweigerde. Tot de envelop opengaat, vervangt een nieuwe inzending de vorige, behalve met `once`; dezelfde inzending nog eens verandert niets. Wie het laatst inlevert, opent de envelop.

**Antwoord** `200`: de snapshot, met je inzending als `mine`.

**Fouten:** `400 invalid_request` (`null` of te diep), `401 unauthorized`, `403 forbidden` (de envelop noemt je niet, het scherm, een host zonder stoel, of een serverspel), `404 sealed_not_found`, `409 sealed_closed` (al open), `409 sealed_submitted` (met `once`), `413 sealed_too_large` (groter dan `max_bytes`, het aandeel van jouw stoel), `422 invalid_json`, `429 rate_limit` (meer dan 20 pogingen van jou in deze envelop, of te veel verzoeken).

### POST /api/v1/rooms/{code}/sealed/{id}/reveal

Opent de envelop nu, met wat erin zit. **Toegang:** host, alleen bij `runtime: "host"`. Geen body. Een envelop die al open is, blijft zoals hij was en geeft ook `200`.

**Antwoord** `200`: de snapshot, met `entries`.

**Fouten:** `400 invalid_request` (id), `401 unauthorized`, `403 forbidden`, `404 room_not_found` of `sealed_not_found`, `429 rate_limit`.

### DELETE /api/v1/rooms/{code}/sealed/{id}

Wist een envelop, dicht of open. Doe dit met een envelop die je spel verwerkte: de server laat hem anders staan. **Toegang:** host, alleen bij `runtime: "host"`. Een onbekende id verandert niets en geeft ook `200`.

**Antwoord** `200`: de snapshot.

**Fouten:** `400 invalid_request` (id), `401 unauthorized`, `403 forbidden`, `404 room_not_found`, `429 rate_limit`.

## Beheren

### PUT /api/v1/rooms/{code}/settings

Vervangt alle instellingen. **Toegang:** host.

Gebruik deze route alleen als je spel het echt nodig heeft. De maker kiest de instellingen bij het maken van de kamer, en regels die veranderen terwijl mensen spelen, maken een spel oneerlijk. Zie [instellingen liggen vast](../game-bouwen/package-en-manifest.md#instellingen-liggen-vast-tijdens-het-spelen).

```json
{ "expected_version": 4, "settings": { "dice_count": 3, "sides": 20, "roll_permission": "everyone", "theme": "candy" } }
```

Het object is maximaal 8 KiB. De server controleert het tegen het schema van het spel en tegen de spelregels.

**Fouten:** `400 invalid_request`, `403 forbidden`, `409 version_conflict`.

### PUT /api/v1/rooms/{code}/config

Wijzigt de kameropties. **Toegang:** host, alleen in de lobby.

```json
{ "expected_version": 4, "config": { "display_enabled": false, "allow_late_join": true } }
```

`host_mode` ligt vast; onbekende velden worden geweigerd. Uitschakelen van het scherm trekt de schermsleutel blijvend in.

**Fouten:** `400 invalid_request`, `403 forbidden`, `409 version_conflict`, `409 room_started`.

### POST /api/v1/rooms/{code}/lifecycle

Wijzigt de levensloop. **Toegang:** host.

```json
{ "status": "running" }
```

Toegestaan: `lobby → running`, `running → finished`, `finished → lobby`. Starten vraagt dat alle deelnemers klaarstaan. Bij een eigen spel telt de plek van een meespelende maker daarbij niet mee. Terug naar de lobby geeft een nieuw `round_id` en reset klaarstatus en spelstand; de plek van een meespelende maker in een eigen spel staat daarna meteen weer klaar. Sinds 0.10 wist terug naar de lobby ook alle [timers](#timers); `running` en `finished` laten ze staan.

**Fouten:** `403 forbidden`, `409 invalid_transition`, `409 players_not_ready`.

### POST /api/v1/rooms/{code}/display-token

Maakt een nieuwe schermsleutel; de vorige werkt niet meer. **Toegang:** host, alleen als het scherm aanstaat.

```json
{ "token": "DISPLAY_SECRET" }
```

Deel hem via het fragment van de schermlink: `/room/CODE/display#DISPLAY_SECRET`.

**Fouten:** `403 forbidden`.

### POST /api/v1/rooms/{code}/leave

De speler verlaat de kamer en zijn sleutel wordt ingetrokken. **Toegang:** speler. **Antwoord:** `204`.

**Fouten:** `403 forbidden` (geen speler).

### DELETE /api/v1/rooms/{code}/players/{player_id}

Verwijdert een speler en trekt diens sleutel in. **Toegang:** host. **Antwoord:** `204`.

De maker kan zijn eigen spelersplek niet verwijderen. De hostsleutel kan ook niet `leave` gebruiken.

**Fouten:** `400 invalid_request`, `403 forbidden`, `404 player_not_found`.

### DELETE /api/v1/rooms/{code}

Verwijdert de kamer en sluit alle verbindingen met de reden `room_deleted`. **Toegang:** host. **Antwoord:** `204`.

**Fouten:** `403 forbidden`, `404 room_not_found`.
