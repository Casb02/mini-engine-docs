---
title: Types
description: De belangrijkste TypeScript-types van de SDK, zoals Snapshot met host_player_id en timers, Manifest met icon, contents en private, RoomCredentials, ActionPayloads, de realtimetypes, timers en de klok, achievements, sets en afbeeldingen, en waar het volledige declaratiebestand staat.
section: SDK
group: Referentie
order: 5
toc_depth: 3
---

# Types

De SDK is in TypeScript geschreven. Alle declaraties staan in één bestand: [`types/mini-engine.d.ts`](https://github.com/Casb02/mini-engine-sdk/blob/main/types/mini-engine.d.ts) in de SDK-repository. Het wordt bij `npm run build` uit `src/` gegenereerd. De scaffolder zet een kopie in `types/` van elk nieuw spel, en Mini Engine en `me dev` serveren het op `/sdk/mini-engine.d.ts`.

## Gebruik in gewone JavaScript

Spelpagina's zijn JavaScript zonder build. Met JSDoc krijg je toch typecontrole:

```js
import { MiniEngine, loadSession } from '/sdk/mini-engine.js';
/** @import { Role, Snapshot } from '/sdk/mini-engine.js' */

/** @typedef {{ prompt: string, allow_change: boolean }} Settings */
/** @typedef {{ votes?: Record<string, boolean> } | null} PublicState */
/** @typedef {Snapshot<PublicState, Settings>} Room */

/** @type {MiniEngine<PublicState, Settings>} */
const client = new MiniEngine(session);
```

De `jsconfig.json` van de scaffolder koppelt `/sdk/mini-engine.js` aan het declaratiebestand.

## Basistypes

```ts
type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type Role = 'host' | 'player' | 'display';
type HostMode = 'moderator' | 'playing' | 'tv' | 'hostless';
type Lifecycle = 'lobby' | 'running' | 'finished';
type ConnectionStatus = 'connecting' | 'connected' | 'reconnecting' | 'disconnected';
```

## Kamers

### Snapshot

```ts
interface Snapshot<PublicState = Json, Settings = Record<string, Json>, PrivateState = Json> {
  code: string;
  game_id: string;
  status: Lifecycle;
  version: number;
  max_players: number;
  host_connected: boolean;
  host_player_id?: string | null;       // sinds 0.5.1; plek van een meespelende maker, anders null
  players: Player[];
  public_state: PublicState;
  settings: Settings;
  runtime?: 'host' | 'server';
  config?: RoomConfig;
  round_id?: string;
  set?: RoomSet | null;                 // sinds 0.5; null zonder eigen set
  you: { role: Role; player_id?: string | null };
  host_state?: Json;                    // alleen host
  player_states?: Record<string, Json>; // alleen host
  private_state?: PrivateState;         // speler, of meespelende host
  timers?: Record<string, RoomTimer>;   // sinds 0.10; ontbreekt als de kamer geen timers heeft
  sealed?: Record<string, RoomSealed>;  // sinds 0.11; ontbreekt als de kamer geen enveloppen heeft
}
```

`host_player_id` is optioneel in het type, omdat Mini Engine het vóór 0.5.1 niet stuurde. Sinds 0.5.1 komt het altijd mee, aan iedere rol: de `player_id` van de maker als die meespeelt, anders `null`. Zie [spelleidermodi](../concepten/spelleidermodi.md#meespelen-in-een-eigen-spel).

### Player

```ts
interface Player { id: string; name: string; connected: boolean; ready?: boolean; account_id?: string | null }
```

### RoomSet

```ts
interface RoomSet { id: string; kind: string; title: string }
```

De [eigen set](../concepten/eigen-sets.md) waarmee de kamer speelt. Iedere rol ziet dit; de inhoud leest alleen de host, met `gameData()`.

### RoomTimer

Sinds SDK 0.8.0 (Mini Engine 0.10).

```ts
interface RoomTimer {
  deadline: number; // servertijd in ms sinds de Unix-epoch; tel af met client.clock, niet met Date.now()
  data: Json;       // wat de host meegaf, of null; iedere rol ziet het
  fired: boolean;   // de deadline is op de server voorbij
}
```

Een [timer](../concepten/timers.md) van de kamer, in `Snapshot.timers` per id. Een afgelopen timer blijft met `fired: true` staan tot de host hem wist of vervangt, of tot er een nieuwe lobby begint.

### RoomConfig

```ts
interface RoomConfig { host_mode: HostMode; display_enabled: boolean; allow_late_join: boolean }
type MutableRoomConfig = Partial<Pick<RoomConfig, 'display_enabled' | 'allow_late_join'>>;
```

### RoomCredentials en CreateRoomOptions

```ts
interface RoomCredentials { code: string; token: string; role: Role; player_id?: string | null; display_token?: string }

interface CreateRoomOptions {
  game_id: string;
  max_players?: number;
  settings?: Record<string, Json>;
  name?: string;
  config?: Partial<RoomConfig>;
  set_id?: string; // sinds 0.5: een set van het ingelogde account; vraagt accountToken
}
```

### StateUpdate

```ts
interface StateUpdate<PublicState = Json> {
  expected_version: number;
  public_state: PublicState;
  host_state?: Json;
  player_states?: Record<string, Json>;
}
```

## Spellen

### Manifest

```ts
interface Manifest<Settings = Record<string, Json>> {
  id: string; title: string; description: string; version: string;
  min_players: number; max_players: number; has_display: boolean;
  default_settings: Settings;
  settings_schema: {
    type: 'object';
    properties: Record<string, SettingsProperty>;
    required?: string[];
    additionalProperties: false;
    title?: string; description?: string; default?: Settings;
  };
  runtime?: 'host' | 'server';
  host_modes?: HostMode[];
  default_host_mode?: HostMode;
  supports_late_join?: boolean;
  icon?: string;                          // sinds 0.5.1: 'assets/<naam>.svg'
  contents?: ContentEntry[];              // sinds 0.13.2 (SDK 0.9.1): wat er in de doos zit
  author?: string;                        // sinds 0.6.1, alleen bij geüploade spellen
  achievements?: AchievementDefinition[]; // sinds 0.5
  set_kinds?: SetKind[];                  // sinds 0.5
}

// Sinds SDK 0.7.2: een spel zoals getGames() en getGame() het teruggeven.
interface GameInfo<Settings = Record<string, Json>> extends Manifest<Settings> {
  private?: boolean;                      // sinds 0.9, alleen bij een privéspel: true
  icon_data?: string;                     // sinds 0.9, alleen bij een privéspel: het icoon als data:-URL
}

// Sinds SDK 0.9.1 (Mini Engine 0.13.2).
type ContentKind = 'phones' | 'controllers' | 'cards' | 'dice' | 'board' | 'pawns' | 'tiles' | 'money' | 'drawing_sheet' | 'timer';
interface ContentItem {
  kind: ContentKind;
  count?: number;                         // geheel getal, 1–999
  label?: string;                         // 1–24 tekens
}
type ContentEntry = ContentKind | ContentItem;

interface SettingsProperty {
  type: 'integer' | 'number' | 'string' | 'boolean';
  enum?: Json[];
  minimum?: number; maximum?: number; maxLength?: number;
  title?: string; description?: string; default?: Json;
}
```

`author` staat erin sinds SDK 0.6.0 (Mini Engine 0.6.1): de weergavenaam van het account dat het spel uploadde. De server zet het; een `author` in je manifest wordt genegeerd. Sinds Mini Engine 0.14 laat de server `author` weg bij een [officieel spel](../api/games.md#officiele-spellen), en zet hij `official: true`; dat veld kennen de types van SDK 0.9.1 nog niet. `icon` is het pad van een SVG-icoon in het package, sinds SDK 0.5.1 (Mini Engine 0.5.1). De regels staan bij [package en manifest](../game-bouwen/package-en-manifest.md#icon). Een manifest zonder `host_modes` geldt als `['moderator']`; een nieuw spel uit de scaffolder heeft sinds 0.5.2 `['playing', 'tv']` met `default_host_mode: 'playing'`.

`contents` staat erin sinds SDK 0.9.1 (Mini Engine 0.13.2): wat er in de doos zit, 1 tot 6 onderdelen, elk een `ContentKind` of een `ContentItem`. De server geeft het in `getGames()` en `getGame(id)` altijd als lijst `ContentItem`-objecten terug, en laat het weg als het manifest het niet geeft. Het type in `GameInfo` blijft `ContentEntry[]`, zodat een `Manifest` er nog in past; zet een kaal `ContentKind` zo nodig om met `typeof item === 'string' ? { kind: item } : item`. De regels en de Nederlandse namen staan bij [package en manifest](../game-bouwen/package-en-manifest.md#contents).

`private` en `icon_data` staan sinds SDK 0.7.2 (Mini Engine 0.9) in `GameInfo`, niet in `Manifest`: de server zet ze alleen bij een [privéspel](../publiceren/overzicht.md#privespellen), voor wie dat spel mag zien, en een manifest kan ze niet zetten. Met `"private": true` in `manifest.json` weigert de server de upload, tenzij je met `--private` uploadt. `icon_data` is hetzelfde icoon als `icon`, als `data:`-URL, omdat het assetadres van een privéspel zonder sessie 404 geeft. Toon het icoon dus uit `icon_data` als dat er is, en anders van het assetadres. Zie [privéspellen in de lijst](../api/games.md#privespellen-in-de-lijst).

### Achievements en soorten sets

Sinds SDK 0.5.0 (Mini Engine 0.5).

```ts
interface AchievementDefinition {
  id: string;          // ^[a-z0-9][a-z0-9_-]{0,47}$, uniek binnen het spel
  title: string;       // 1–60 tekens
  description: string; // 1–160 tekens
}

interface SetKind {
  id: string;          // zelfde regel als een achievement-id
  title: string;       // 1–60 tekens
  description: string; // 1–160 tekens
  schema: SetSchema;
}

type SetSchema =
  | { type: 'object'; properties: Record<string, SetSchema>; required?: string[]; additionalProperties: false; title?: string; description?: string }
  | { type: 'array'; items: SetSchema; minItems?: number; maxItems?: number; title?: string; description?: string }
  | { type: 'string'; minLength?: number; maxLength?: number; enum?: string[]; title?: string; description?: string }
  | { type: 'string'; format: 'image'; title?: string; description?: string } // sinds SDK 0.7.0 (Mini Engine 0.8)
  | { type: 'integer' | 'number'; minimum?: number; maximum?: number; title?: string; description?: string }
  | { type: 'boolean'; title?: string; description?: string };
```

De grenzen van het schemadialect staan bij [eigen sets](../concepten/eigen-sets.md#het-schemadialect). Een tekstveld met `format: 'image'` is een [afbeelding](../concepten/eigen-sets.md#afbeeldingen); de types laten daar geen `minLength`, `maxLength` of `enum` bij toe.

## Websocketberichten

```ts
interface Ack {
  type: 'ack';
  request_id?: string;
  ts?: number; // sinds 0.10, alleen bij een ping: de servertijd in ms sinds de Unix-epoch
}

interface ActionEnvelope {
  type: 'action'; player_id: string; name: string; data: Json;
  request_id?: string; action_id?: string;
}
```

### Kleine frames

Sinds SDK 0.8 (Mini Engine 0.10). De SDK verwerkt ze zelf in `client.room`; je hebt deze types alleen nodig voor een eigen websocketclient. Zie [alleen wat jou raakt](../api/websocket.md#alleen-wat-jou-raakt).

```ts
interface PresenceUpdate {
  type: 'presence'; host_connected: boolean;
  players: { id: string; connected: boolean; ready: boolean }[];
}
interface VersionUpdate { type: 'version'; version: number }
```

### Achievement verdiend

```ts
interface AchievementEarned { player_id: string; achievement: AchievementDefinition }
```

De waarde van het event `achievement`.

### Timers en de klok

Sinds SDK 0.8.0 (Mini Engine 0.10).

```ts
interface TimerFired { id: string; deadline: number; data: Json } // de waarde van het event timer; de SDK bevestigt het zelf

interface Timers {
  set(id: string, ms: number, data?: Json): Promise<Ack>; // alleen de host; 1 s tot 7 dagen; dezelfde id vervangt de timer
  clear(id: string): Promise<Ack>;                        // alleen de host; ook voor een onbekende id een ack
  get(id: string): RoomTimer | undefined;                 // de timer uit de laatste snapshot
  remaining(id: string): number | undefined;              // ms tot de deadline, 0 als hij afliep, undefined zonder die timer
}

interface Clock {
  now(): number;                       // servertijd in ms; Date.now() tot de eerste meting
  remaining(deadline: number): number; // ms tot een servertijd, nooit minder dan 0
  readonly offset: number;             // klok van de server min die van dit apparaat; 0 vóór de eerste meting
  readonly rtt: number | null;         // rondetijd van de meting in gebruik; null vóór de eerste
  readonly synced: boolean;            // of er al een meting is
}
```

### Enveloppen

Sinds Mini Engine 0.11. Zie [verzegelde enveloppen](../concepten/enveloppen.md).

```ts
type SealedReveal = 'host' | 'all';
type SealedReason = 'complete' | 'deadline' | 'host';

interface RoomSealed {                 // in Snapshot.sealed per id, zoals jouw rol hem mag zien
  status: 'sealed' | 'revealed';
  players: string[];                   // wie inlevert
  submitted: string[];                 // wie al inleverde
  max_bytes: number;                   // het aandeel van elke stoel, in bytes JSON
  deadline: number | null;             // servertijd, of null
  reveal: SealedReveal;
  once: boolean;
  data: Json;                          // iedereen ziet het
  key: string | null;
  started_at: number;
  revealed_at: number | null;
  reason: SealedReason | null;
  mine?: Json;                         // je eigen inzending, als je inleverde
  entries?: Record<string, Json>;      // als hij open is: voor de host, en voor iedereen bij reveal 'all'
}

interface SealedOptions { players?: string[]; ms?: number; data?: Json; reveal?: SealedReveal; once?: boolean; key?: string; max_bytes?: number }

interface SealedRevealed {             // de waarde van het event sealed; de SDK bevestigt het zelf
  id: string; started_at: number; reason: SealedReason; data: Json;
  entries: Record<string, Json>; players: string[]; missing: string[];
}

interface SealedRounds {
  start(id: string, options?: SealedOptions): Promise<Ack>; // alleen de host; dezelfde id begint hem opnieuw, leeg
  submit(id: string, value: Json): Promise<Ack>;           // een stoel die de envelop noemt
  reveal(id: string): Promise<Ack>;                        // alleen de host: nu openen
  clear(id: string): Promise<Ack>;                         // alleen de host
  get(id: string): RoomSealed | undefined;                 // de envelop uit de laatste snapshot
  mine(id: string): Json | undefined;                      // je eigen inzending
  remaining(id: string): number | undefined;               // ms tot de deadline op de klok van de server
}
```

`client.sealed` is een `SealedRounds`. Met `defineGame` krijgt `on.sealed` een `GameSealed`: `{ id, data, reason, error?, entries, players, missing }`, met `reason: 'failed'` en de foutcode in `error` als de server de start voorgoed weigerde.

`client.timers` is een `Timers` en `client.clock` een `Clock`. De fout van de klok is hoogstens `rtt / 2`. Zie [de websocketclient](realtime-client.md#timers-en-klok) en [timers en de klok van de server](../concepten/timers.md).

### Rust

Sinds Mini Engine 0.11.

```ts
interface AttentionChange { awake: boolean; by: 'game' | 'player' } // de waarde van het event attention
```

`by` is `'game'` als je spel `client.attention()` aanriep en `'player'` als de speler op het rustende scherm tikte, of weer wegkeek. Zie [rust](realtime-client.md#rust) en [wachtende telefoons laten rusten](../concepten/rust.md).

### Realtime

Sinds SDK 0.5.0 (Mini Engine 0.5).

```ts
interface RealtimeFrom { role: Role; player_id: string | null }
type RealtimeTarget = 'all' | 'host' | 'players' | 'display' | string[];
interface RealtimeEmitOptions { to?: RealtimeTarget; echo?: boolean }
interface RealtimeThrottled { dropped: number }

type RealtimeEventHandler = (data: Json, from: RealtimeFrom, ts: number, channel: string) => void;
type RealtimeValueHandler = (value: Json, from: RealtimeFrom, ts: number, key: string) => void;

interface Realtime {
  emit(channel: string, data?: Json, options?: RealtimeEmitOptions): boolean;
  on(channel: string, fn: RealtimeEventHandler): () => void;
  set(key: string, value: Json): void;
  value(from: string | RealtimeFrom, key: string): Json | undefined;
  onValue(key: string, fn: RealtimeValueHandler): () => void;
  reset(): void;
}
```

`ts` is de ontvangsttijd op de server in milliseconden sinds de Unix-epoch. De opties van `MiniEngine` hebben `realtime?: { setInterval?: number }`. Zie [de websocketclient](realtime-client.md#realtime).

### ActionPayloads

De data van de acties van de ingebouwde spellen. SDK 0.6.0 tot en met 0.8.0 declareren ook nog de acties van Jeopardy (`choose_team` tot en met `close_clue`); die bestaan sinds Mini Engine 0.7 niet meer, nu alleen Common Dice is ingebouwd.

```ts
interface ActionPayloads {
  roll: { held?: number[] };
  clear_history: Record<string, never>;
  start: Record<string, never>;
  finish: Record<string, never>;
  choose_team: { team_id: string };
  buzz: Record<string, never>;
  select_clue: { clue_id: string };
  judge: { correct: boolean };
  reveal: Record<string, never>;
  reopen: Record<string, never>;
  close_clue: Record<string, never>;
}
```

## Accounts

```ts
interface Account {
  id: string; username: string; display_name: string; created_at: string | number;
  email: string | null; email_verified: boolean;
}
interface AccountSession { account: Account; token: string }
interface AccountStats {
  totals: { games_played: number; wins: number };
  games: {
    game_id: string; games_played: number; wins: number;
    total_score: number; best_score: number | null;
    counters: Record<string, number>;
  }[];
  recent: Json[];
}
```

`email` en `email_verified` zijn er sinds SDK 0.3.1 (Mini Engine 0.4). `email` is `null` bij een account zonder adres.

### Achievements van een account

Sinds SDK 0.5.0 (Mini Engine 0.5).

```ts
type AchievementSource = 'server' | 'game';

interface AccountAchievement {
  game_id: string;
  game_title: string | null; // huidige titel, of null als de server het spel niet meer kent
  id: string;
  title: string;
  description: string;
  source: AchievementSource; // 'game': toegekend door een eigen spel, niet gecontroleerd
  awarded_at: number;        // Unix-seconden
}
```

### Sets

Sinds SDK 0.5.0 (Mini Engine 0.5).

```ts
interface SetSummary {
  id: string; game_id: string; kind: string; title: string;
  size: number;                         // bytes van de inhoud als JSON, hoogstens 64 KiB
  created_at: number; updated_at: number; // Unix-seconden
}
interface SavedSet<Data = Json> extends SetSummary { data: Data }
interface NewSet<Data = Json> { game_id: string; kind: string; title: string; data: Data }
interface SetFilter { game_id?: string; kind?: string }
```

### Afbeeldingen

Sinds SDK 0.7.0 (Mini Engine 0.8).

```ts
interface MediaItem {
  id: string;                            // 32 kleine hexadecimale tekens
  url: string;                           // '/media/<id>': de waarde voor een afbeeldingsveld en voor <img src>
  content_type: 'image/jpeg' | 'image/png';
  width: number; height: number;         // pixels, na het verkleinen
  size: number;                          // opgeslagen bytes, hoogstens 1 MiB
  created_at: number;                    // Unix-seconden
}
interface MediaUpload { media: MediaItem; used_bytes: number; limit_bytes: number }
interface MediaList { media: MediaItem[]; used_bytes: number; limit_bytes: number; request: MediaRequest | null }
interface MediaRequest {                 // sinds SDK 0.7.1 (Mini Engine 0.8.1)
  id: number;
  status: 'pending' | 'granted' | 'rejected';
  message: string;                       // leeg als de speler niets meegaf
  requested_at: number;                  // Unix-seconden
  next_request_at: number;               // vanaf dan kan het account opnieuw aanvragen
  decided_at: number | null;
  granted_mb: number | null;
}
```

`used_bytes` telt alle afbeeldingen van het account; `limit_bytes` is de ruimte van het account in bytes. In Mini Engine 0.8.0 was dat 250 MiB voor iedereen; sinds 0.8.1 hangt het af van het account en kan het 0 zijn (zie [ruimte voor afbeeldingen](../api/accounts.md#ruimte-voor-afbeeldingen)). Sinds 0.8.1 geeft `listMedia` ook `request`, de nieuwste aanvraag voor ruimte of `null`; dat veld en `MediaRequest` staan in de types sinds SDK 0.7.1. Zie [uploadMedia](api-client.md#uploadmedia-file-options).
