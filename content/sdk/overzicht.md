---
title: SDK-overzicht
nav_title: Overzicht
description: Wat de Mini Engine SDK bevat, met welke versies hij werkt, hoe je hem installeert en hoe spelpagina's de SDK importeren.
section: SDK
group: Aan de slag
order: 1
---

# SDK-overzicht

De Mini Engine SDK is een getypeerde browser- en Node-client zonder runtime-afhankelijkheden, plus de scaffolder `create-mini-game` en skills voor AI-agents. Met de SDK bouw je een spel; met de [CLI](../publiceren/cli.md) test je het op je eigen computer en zet je het online.

| | |
| --- | --- |
| Pakketnaam | `@casb02/mini-engine-sdk` |
| Versie | `0.9.1` |
| Repository | [Casb02/mini-engine-sdk](https://github.com/Casb02/mini-engine-sdk) (openbaar, MIT) |
| Node.js | 22 of nieuwer |
| npm | GitHub Packages, of rechtstreeks uit de repository |

## Versies

Deze documentatie hoort bij SDK 0.9.1, CLI 0.11.1 en Mini Engine 0.14.0. De SDK en de CLI werken met Mini Engine 0.5 en nieuwer. Wat een nieuwere versie van Mini Engine vraagt, staat er steeds bij, zoals *sinds 0.5.1*:

| Onderdeel | Vanaf Mini Engine |
| --- | --- |
| Realtime, achievements, eigen sets | 0.5 |
| De maker speelt mee (`playing`), een eigen icoon | 0.5.1 |
| De maker is een tv (`tv`); nieuwe spellen uit de scaffolder bieden dit aan | 0.5.2 |
| Een formulier voor eigen sets in plaats van een JSON-editor | 0.5.3 |
| De naam van de maker op de spelkaart (`author`); de kamerpagina houdt het scherm aan | 0.6.1 |
| Het iframe past in het zichtbare deel van een telefoon; de kamer neemt de `theme-color` van je spel over | 0.6.5 |
| Zoeken en uitgelichte spellen op `/home/games`; Jeopardy is niet meer ingebouwd | 0.7 |
| [Afbeeldingen in eigen sets](../concepten/eigen-sets.md#afbeeldingen) (`format: "image"`) en `uploadMedia`, `listMedia` en `deleteMedia` | 0.8 |
| Ruimte voor afbeeldingen per account, en `requestMediaSpace` (SDK 0.7.1) | 0.8.1 |
| [Privéspellen](../publiceren/overzicht.md#privespellen): `private` en `icon_data` in `GameInfo`, `getGames()` en `getGame(id)` met de accountsessie, en `getGame(id, { room })` (SDK 0.7.2) | 0.9 |
| [Timers](../concepten/timers.md) die de server bewaakt, met `client.timers`, `client.clock` en het event `timer` (SDK 0.8.0) | 0.10 |
| [Kleine frames](../api/websocket.md#alleen-wat-jou-raakt) in plaats van volledige snapshots als iemand verbindt, wegvalt of zich klaarzet, of als je rol alleen een nieuwe versie ziet (SDK 0.8) | 0.10 |
| [Spelregels als functie](../game-bouwen/spelregels.md): `defineGame`, `runGame` en `testGame` (SDK 0.8.0) | 0.10 |
| [Wachtende telefoons laten rusten](../concepten/rust.md): `client.attention()`, `client.awake` en het event `attention` (SDK 0.9.0) | 0.11 |
| [Verzegelde enveloppen](../concepten/enveloppen.md): `client.sealed`, het event `sealed`, en in `defineGame` `ctx.seal`, `ctx.reveal`, `on.sealed` en `game.submit` (SDK 0.9.0) | 0.11 |
| [Spelen in Discord](../concepten/discord.md): een openbaar spel met `playing` in `host_modes` kan in de kiezer van de Discord-activiteit staan; de SDK blijft 0.9.0 | 0.12 |
| [De kleur van de doos](../api/games.md#de-kleur-van-de-doos): `box_color` in de spellenlijst, die de server uit je icoon kiest; de types van SDK 0.9.0 kennen het veld nog niet | 0.13 |
| [Inloggen met een e-mailadres](api-client.md#login-input): in `username` van `login(input)` mag ook het e-mailadres van het account staan; de SDK blijft 0.9.0 | 0.13.1 |
| [Wat er in de doos zit](../game-bouwen/package-en-manifest.md#contents): `contents` in het manifest en in de spellenlijst, met de types `ContentKind`, `ContentItem` en `ContentEntry` (SDK 0.9.1) | 0.13.2 |
| [Officiële spellen](../api/games.md#officiele-spellen): `official` in de spellenlijst, en dan geen `author`; de types van SDK 0.9.1 kennen het veld nog niet | 0.14 |
| [Eigen lobby's](../concepten/lobbys.md): een spel met `tv` kan in een lobby met een eigen adres, logo en host-scherm; `joinRoom` geeft voor een kamer van een lobby `lobby_room`. De SDK blijft 0.9.1 | 0.14 |

Heb je al een spel voor een oudere versie, kijk dan bij [upgraden](../upgraden.md) wat je moet doen.

## Wat erin zit

| Export | Waarvoor |
| --- | --- |
| [`ApiClient`](api-client.md) | Spellen, kamers maken en meedoen, snapshots, geheime speldata, schermsleutels, accounts, achievements, eigen sets, afbeeldingen |
| [`MiniEngine`](realtime-client.md) | De websocketclient: snapshots, acties, klaarzetten, state, levensloop, achievements toekennen, realtime met `client.realtime`, en timers en de klok van de server met `client.timers` en `client.clock` |
| [`http`, `getGames`, `createRoom`, `joinRoom`](api-client.md#losse-functies) | Losse helpers op de huidige origin |
| [`sessionKey`, `saveSession`, `loadSession`, `removeSession`](sessies.md) | Kamersleutels bewaren in `sessionStorage` |
| [`defineGame`, `runGame`, `testGame`, `GameRejection`](../game-bouwen/spelregels.md) | Spelregels als één definitie; de SDK is de scheidsrechter op de hostpagina, en tests spelen de regels zonder server (sinds SDK 0.8.0, die Mini Engine 0.10 serveert). `testGame` staat sinds SDK 0.9 in de test-entry `@casb02/mini-engine-sdk/test`, niet in `/sdk/mini-engine.js` |
| [`MiniEngineError`](events-en-fouten.md#miniengineerror) | Fouten met een `code` en optioneel een HTTP-`status` |
| `normalizeCode`, `endpoint` | Kamercode naar hoofdletters; URL samenstellen |
| [Types](types.md) | `Snapshot`, `Manifest`, `GameInfo`, `RoomCredentials`, `Realtime`, `RoomTimer`, `Clock`, `SavedSet`, `MediaItem` en meer |

De grenzen die voor een spel gelden, zoals de grootte van de state en het aantal berichten per seconde, staan bij [grenzen](grenzen.md).

## In een spelpagina

Spelpagina's importeren de SDK die Mini Engine zelf serveert:

```js
import { MiniEngine, loadSession } from '/sdk/mini-engine.js';
```

Dat is één gebundelde ES-module. Mini Engine serveert er één vaste versie van, zodat elk spel op die server dezelfde SDK gebruikt. `me dev` serveert de SDK op hetzelfde adres. De typedeclaraties staan ernaast op `/sdk/mini-engine.d.ts`.

De client bleef van SDK 0.5.0 tot en met 0.6.0 gelijk; die versies brachten types, startsjablonen en skills. SDK 0.7.0 geeft `ApiClient` de methoden voor [afbeeldingen](api-client.md#afbeeldingen) erbij, en SDK 0.7.1 `requestMediaSpace`. In SDK 0.7.2 sturen `getGames()` en `getGame(id)` de accountsessie mee, zodat ook privéspellen meekomen. SDK 0.8.0 verwerkt de [kleine frames](../api/websocket.md#alleen-wat-jou-raakt) van Mini Engine 0.10 in `client.room` en geeft `MiniEngine` [`client.timers` en `client.clock`](realtime-client.md#timers-en-klok) erbij. SDK 0.9.0 geeft `MiniEngine` [`client.attention()`](realtime-client.md#rust) en [`client.sealed`](../concepten/enveloppen.md) erbij, en haalt `testGame` uit de bundel die de server serveert. Mini Engine 0.6 en 0.7 serveren de client en typedeclaraties van SDK 0.5.2; Mini Engine 0.8 serveert die van SDK 0.7.0, Mini Engine 0.9 die van SDK 0.7.2, Mini Engine 0.10 die van SDK 0.8.0, Mini Engine 0.11 tot en met 0.13.1 die van SDK 0.9.0, en Mini Engine 0.13.2 en 0.14 die van SDK 0.9.1, met dezelfde client als 0.9.0. Voor een spelpagina is elk daarvan genoeg: afbeeldingen uploadt een speler in de set-editor, privéspellen toont de site zelf, en zonder de kleine frames krijgt een spel gewoon volledige snapshots. Alleen [spelregels als functie](../game-bouwen/spelregels.md) (`runGame`, SDK 0.8.0) en timers hebben de SDK nodig die Mini Engine 0.10 serveert; een oudere server serveert een client zonder `runGame`, `client.timers` en `client.clock`. Rust en enveloppen hebben de SDK van Mini Engine 0.11 nodig. SDK 0.9.1 brengt alleen types en startsjablonen voor `contents`; de client is byte voor byte die van 0.9.0. Je eigen kopie van de types haal je uit SDK 0.9.1; zie [upgraden](../upgraden.md#je-gereedschap-bijwerken).

## In een eigen project

Het pakket staat in GitHub Packages. Wijs de scope `@casb02` daar één keer naartoe, in de `.npmrc` van je project of in `~/.npmrc`:

```ini
@casb02:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

GitHub Packages vraagt ook voor een openbaar pakket een token. Maak een *personal access token (classic)* met alleen `read:packages` en zet het in `GITHUB_TOKEN`. Daarna:

```sh
npm install @casb02/mini-engine-sdk
```

Zonder token installeer je rechtstreeks uit de repository; npm bouwt het pakket dan zelf:

```sh
npm install github:Casb02/mini-engine-sdk#v0.9.1
```

```ts
import { ApiClient, MiniEngine, saveSession } from '@casb02/mini-engine-sdk';
```

Het pakket bevat `dist/mini-engine.js`, de typedeclaraties in `types/mini-engine.d.ts`, de test-entry met `testGame` in `dist/mini-engine-test.js` (`@casb02/mini-engine-sdk/test`, met `types/mini-engine-test.d.ts`; de server serveert hem niet), de scaffolder met zes startsjablonen in `bin/` en de skills voor AI-agents in `skills/`. Sinds 0.6.0 kiest `create-mini-game --template` uit `stemmen`, `quiz`, `buzzer`, `beurten` en `leeg`, en sinds 0.8.0 ook `quiz-regels`; zie [je eerste game](../game-bouwen/eerste-game.md#kies-een-sjabloon). De CLI gebruikt dezelfde sjablonen voor `me init` en `me game new`.

## Van buiten een browser

In Node geef je de basis-URL mee, en zo nodig een WebSocket-implementatie. Node 22 heeft een ingebouwde `WebSocket`. Hier tegen `me dev` op je eigen computer:

```ts
const api = new ApiClient({ baseUrl: 'http://127.0.0.1:3170' });
const credentials = await api.createRoom({ game_id: 'mijn-spel', name: 'Hessel' });
const client = new MiniEngine({ ...credentials, baseUrl: api.baseUrl }).connect();
await client.waitForSnapshot();
```

In de browser werkt de SDK op dezelfde origin als de pagina. Een browserverzoek van een andere origin weigert de server met `403 origin_forbidden`.
