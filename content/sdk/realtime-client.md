---
title: De websocketclient
nav_title: Websocketclient
description: MiniEngine, de websocketclient van de SDK, met verbinden, snapshots, acties, klaarzetten, instellingen, state publiceren, achievements toekennen, realtime, timers, de klok van de server en herverbinden.
section: SDK
group: Referentie
order: 2
toc_depth: 3
---

# De websocketclient

`MiniEngine` houdt één websocketverbinding met een kamer open, ontvangt snapshots, stuurt opdrachten en verzorgt [realtime](../concepten/realtime.md). Hij werkt in de browser en in Node.

```ts
import { MiniEngine, loadSession } from '/sdk/mini-engine.js';

const session = loadSession('HWKRTZ', 'player');
if (!session) throw new Error('Geen kamersleutel in deze sessie.');
const client = new MiniEngine(session);
client.on('snapshot', (room) => render(room));
client.connect();
await client.waitForSnapshot();
```

## Opties

```ts
new MiniEngine({ code, token, baseUrl?, reconnectDelay?, requestTimeout?, WebSocket?, realtime? })
```

| Optie | Standaard | Betekenis |
| --- | --- | --- |
| `code` | verplicht | Kamercode; wordt naar hoofdletters omgezet |
| `token` | verplicht | Kamersleutel, alleen verstuurd in het eerste websocketbericht |
| `baseUrl` | de huidige origin | Verplicht buiten de browser |
| `reconnectDelay` | `500` ms | Startwaarde van de oplopende wachttijd bij herverbinden |
| `requestTimeout` | `10000` ms | Hoe lang een opdracht op bevestiging wacht |
| `WebSocket` | `globalThis.WebSocket` | Eigen implementatie, bijvoorbeeld in tests |
| `realtime.setInterval` | `33` ms | Sinds 0.5. Hoe vaak `client.realtime.set` hoogstens verstuurt |

`RoomCredentials` uit `createRoom`, `joinRoom` of `loadSession` passen direct als opties.

## Eigenschappen

| Eigenschap | Type | Betekenis |
| --- | --- | --- |
| `code` | `string` | Genormaliseerde kamercode |
| `token` | `string` | De kamersleutel |
| `room` | `Snapshot \| null` | De laatste snapshot; sinds SDK 0.8 ook bijgewerkt door kleine `presence`- en `version`-frames. Alleen om te lezen; zie hieronder |
| `connected` | `boolean` | `true` zodra de eerste snapshot na authenticatie binnen is |
| `realtime` | `Realtime` | Sinds 0.5. Events en live waarden; zie [realtime](#realtime) |
| `timers` | `Timers` | Sinds SDK 0.8.0 (Mini Engine 0.10). Timers die de server bewaakt; zie [timers en klok](#timers-en-klok) |
| `clock` | `Clock` | Sinds SDK 0.8.0 (Mini Engine 0.10). De klok van de server op dit apparaat |
| `sealed` | `SealedRounds` | Sinds Mini Engine 0.11. Verzegelde enveloppen; zie [enveloppen](#enveloppen) |
| `awake` | `boolean` | Sinds Mini Engine 0.11. `false` zolang het spel dit scherm laat rusten, de engine dat bevestigde en de speler niet meekijkt; zie [rust](#rust) |

`room` en alles erin zijn alleen om te lezen. Bij een klein frame maakt de SDK een nieuw `room`-object, maar de delen die niet veranderden, deelt het met het vorige: `public_state`, `private_state`, `settings`, `config`, `you` en de spelers die gelijk bleven. Twee opeenvolgende events kunnen dus hetzelfde object bevatten. Wijzig je er iets in, dan zit dat ook in de volgende `room`. Kopieer daarom voordat je sorteert, omdraait of weghaalt: `[...room.players].sort(…)`, niet `room.players.sort(…)`.

## Verbinding

### connect()

Opent de verbinding en geeft de client terug, dus `new MiniEngine(…).connect()` kan in één regel. De client stuurt `{ type: 'auth', token, features: ['presence', 'dedupe'] }` als eerste bericht en is verbonden zodra de eerste snapshot binnenkomt. De `features` stuurt hij sinds SDK 0.8; zie [alleen wat jou raakt](../api/websocket.md#alleen-wat-jou-raakt). Een server van vóór 0.10 negeert ze.

### resume()

Verbindt een gesloten client opnieuw, bijvoorbeeld na `session_replaced` of bij `pageshow`. De laatste `room` blijft staan tot er een verse snapshot is.

### close()

Stopt de verbinding en alle automatische pogingen. Openstaande opdrachten en wachtende `waitForSnapshot`-beloftes worden afgewezen met code `closed`. Alle realtimewaarden in de client worden gewist.

## Snapshots

### waitForSnapshot(predicate?, options?)

```ts
waitForSnapshot(
  predicate?: (room: Snapshot) => boolean,
  options?: { timeout?: number; signal?: AbortSignal },
): Promise<Snapshot>
```

Geeft de huidige snapshot als die al voldoet, of wacht op een volgende. De time-out is standaard `requestTimeout`; daarna volgt een fout met code `snapshot_timeout`.

Wacht op een stand, niet op "de volgende snapshot": sinds Mini Engine 0.10 stuurt de server geen snapshot die gelijk is aan wat je al hebt. Een `presence`- of `version`-frame geldt wel als snapshot: de SDK werkt `room` bij, stuurt het event `snapshot` en kijkt opnieuw of je predicate voldoet.

```ts
await client.waitForSnapshot((room) => room.status === 'running');
```

## Opdrachten

Alle opdrachten geven een `Promise<Ack>`. Bij een mutatie komt de nieuwe snapshot binnen vóór de bevestiging. Snapshots komen ook zonder eigen opdracht binnen: als iemand meedoet, zich klaarzet, verbindt of wegvalt. Sinds Mini Engine 0.10 komt er geen snapshot als je projectie gelijk bleef, ook niet vóór de bevestiging; `room` klopt dan al.

### action(name, data?, options?)

```ts
action(name: string, data?: Json, options?: { actionId?: string }): Promise<Ack>
```

Stuurt een spelactie. Zonder `actionId` maakt de SDK een nieuwe unieke id. Zie [acties en action-id's](../concepten/acties.md).

### ready(ready?)

```ts
ready(ready = true): Promise<Ack>
```

Zet je eigen klaarstatus in de lobby.

### lifecycle(status)

```ts
lifecycle(status: 'running' | 'finished' | 'lobby'): Promise<Ack>
```

Alleen de host. Volgt `lobby → running → finished → lobby`.

### setSettings(settings)

```ts
setSettings(settings: S): Promise<Ack>
```

Alleen de host. Vervangt het hele instellingenobject; de SDK stuurt de versie van `client.room` als `expected_version` mee. Gebruik het alleen als je spel het echt nodig heeft: de maker kiest de instellingen bij het maken van de kamer, en spellen tonen ze daarna als tekst. Zie [instellingen liggen vast](../game-bouwen/package-en-manifest.md#instellingen-liggen-vast-tijdens-het-spelen).

### configure(config)

```ts
configure(config: { display_enabled?: boolean; allow_late_join?: boolean }): Promise<Ack>
```

Alleen de host, alleen in de lobby. De spelleidermodus kies je bij het maken van de kamer.

### setState(state)

```ts
setState(state: { expected_version: number; public_state: P; host_state?: Json; player_states?: Record<string, Json> }): Promise<Ack>
```

Alleen de host van een spel met `runtime: "host"`. Vervangt de volledige spelstand; zie [state en versies](../concepten/state-en-versies.md). Een ingebouwd spel weigert dit.

### award(playerId, achievementId)

```ts
award(playerId: string, achievementId: string): Promise<Ack>
```

Sinds 0.5. Alleen de host van een spel met `runtime: "host"`, tijdens of na het spel. Kent een [achievement](../concepten/achievements.md#eigen-spellen) uit het manifest toe aan een speler met een account. Had de speler hem al, dan volgt toch een bevestiging. Een gast geeft `not_eligible`, een onbekend id `achievement_unknown`.

```ts
if (player.account_id) await client.award(player.id, 'winnaar');
```

### request(type, payload?)

```ts
request(type: string, payload?: Record<string, unknown>): Promise<Ack>
```

Een ruwe websocketopdracht met een eigen `request_id`. De andere methoden zijn hierop gebouwd. Niet verbonden: direct een fout met code `not_connected`.

## Realtime

Sinds 0.5. `client.realtime` stuurt en ontvangt [events en live waarden](../concepten/realtime.md). Niets daarvan wordt opgeslagen, bevestigd, in een wachtrij gezet of opnieuw verstuurd.

```ts
client.realtime.emit('pressed', { clue: 'vraag-3' });
const off = client.realtime.on('pressed', (data, from, ts) => showPress(from, ts));

client.realtime.set('cursor', { x: 0.4, y: 0.7 });
client.realtime.onValue('cursor', (value, from) => drawCursor(from, value));
```

### emit(channel, data?, options?)

```ts
emit(channel: string, data?: Json, options?: { to?: RealtimeTarget; echo?: boolean }): boolean
```

Stuurt een event. `to` is `'all'` (standaard), `'host'`, `'players'`, `'display'` of een lijst van hoogstens 16 speler-id's. Met `echo: true` krijg je je eigen event ook. Geeft `false` als de client niet verbonden is; het event is dan weg. `true` betekent alleen dat het verstuurd is, niet dat iemand het ontving.

### on(channel, handler)

```ts
on(channel: string, handler: (data: Json, from: RealtimeFrom, ts: number, channel: string) => void): () => void
```

Luistert naar één kanaal, of naar alle kanalen met `'*'`. `from` is `{ role, player_id }` en `ts` de tijd waarop de server het event ontving, in milliseconden. Het vierde argument is het kanaal, handig bij `'*'`. Geeft een functie terug om je af te melden.

### set(key, value)

```ts
set(key: string, value: Json): void
```

Zet jouw waarde voor een sleutel; `null` wist hem. De laatste waarde wint. De SDK voegt snelle wijzigingen per sleutel samen en verstuurt hoogstens elke `realtime.setInterval` milliseconden (standaard 33) de laatste stand. Je eigen waarde staat direct in `value()`, want de server stuurt je eigen waarden niet terug. Niet verbonden: de aanroep doet niets.

### value(from, key)

```ts
value(from: string | RealtimeFrom, key: string): Json | undefined
```

De laatste waarde van een afzender: `'host'`, `'display'`, een speler-id, of een `from`-object uit een handler. Een meespelende host is `'host'`.

### onValue(key, handler)

```ts
onValue(key: string, handler: (value: Json, from: RealtimeFrom, ts: number, key: string) => void): () => void
```

Luistert naar één sleutel, of naar alle sleutels met `'*'`. `value` is `null` als de sleutel gewist is: door de afzender, omdat een speler vertrok, of door een reset. Het vierde argument is de sleutel.

### reset()

```ts
reset(): void
```

Alleen de host. Wist alle waarden in de kamer; iedereen krijgt per gewiste sleutel `null` in `onValue`. Waarden die de host na `reset()` zelf zet, blijven staan. Een ander dan de host krijgt het event `error` met code `forbidden`.

### Verbinding en realtime

- Na een herverbinding bouwt de client alle waarden opnieuw op uit de lijst die de server bij het verbinden stuurt. Handlers van `onValue` horen dan wat er veranderde.
- Waarden die nog niet verstuurd waren toen de verbinding wegviel, stuurt de client niet meer.
- Na `close()` zijn alle waarden in de client weg.
- Valt er iets weg omdat je te veel stuurt, dan krijg je het event [`throttled`](events-en-fouten.md#events).

## Timers en klok

Sinds SDK 0.8.0, met Mini Engine 0.10. De host zet [timers](../concepten/timers.md) die de server bewaakt; iedere rol telt ernaar af op de klok van de server.

```ts
await client.timers.set('answer', 20_000, { question: 3 }); // alleen de host
client.on('timer', ({ id, deadline, data }) => closeQuestion(id, data)); // alleen de host

const timer = client.room?.timers?.answer; // { deadline, data, fired }, of undefined
if (timer) showSeconds(Math.ceil(client.clock.remaining(timer.deadline) / 1000));
```

### timers.set(id, ms, data?)

```ts
set(id: string, ms: number, data?: Json): Promise<Ack>
```

Alleen de host van een spel met `runtime: "host"`. Zet een timer die `ms` milliseconden na aankomst op de server afloopt, van 1 seconde tot 7 dagen. De SDK rondt `ms` af; een getal dat niet eindig is, geeft meteen een fout met code `invalid_request`. Dezelfde id opnieuw zetten vervangt de timer, met een nieuwe deadline. `data` is hoogstens 256 bytes JSON en 64 niveaus diep, standaard `null`, en iedere rol ziet het. De snapshot met de timer komt vóór de bevestiging. Een speler of scherm krijgt `forbidden`; een volle kamer `timer_limit`. Open je met een timer een vraag of beurt, zet de timer dan vóór de spelstand die haar opent.

### timers.clear(id)

```ts
clear(id: string): Promise<Ack>
```

Alleen de host. Wist een timer, lopend of afgelopen. Een onbekende id geeft ook een bevestiging.

### timers.get(id) en timers.remaining(id)

```ts
get(id: string): RoomTimer | undefined
remaining(id: string): number | undefined
```

`get` geeft de timer uit de laatste snapshot (`client.room.timers`), voor iedere rol. `remaining` geeft de milliseconden tot zijn deadline op `client.clock`: 0 als hij afliep, `undefined` als de kamer die timer niet heeft.

### Het event `timer`

Alleen bij de host. `{ id, deadline, data }`, direct na de snapshot waarin de timer `fired: true` heeft. De server stuurt het opnieuw na elke nieuwe verbinding van de host, tot die het bevestigt met `timer.ack`. De client bevestigt zelf, direct nadat je handlers het kregen, en geeft elk event per id en deadline hoogstens één keer door. Na een herlading kan het nog eens komen. Maak de stap erna idempotent en laat de host ook op `fired: true` in de snapshot verdergaan; zie [de snapshot is de bron](../concepten/timers.md#de-snapshot-is-de-bron).

### clock

| Lid | Type | Betekenis |
| --- | --- | --- |
| `now()` | `number` | Servertijd in milliseconden sinds de Unix-epoch |
| `remaining(deadline)` | `number` | Milliseconden tot een servertijd zoals `deadline`; nooit minder dan 0 |
| `offset` | `number` | De klok van de server min die van dit apparaat, in ms; 0 vóór de eerste meting |
| `rtt` | `number \| null` | Rondetijd van de meting die de klok gebruikt, in ms; `null` vóór de eerste meting |
| `synced` | `boolean` | Of er al een meting is |

De klok meet met de `ts` op de bevestiging van een `ping`. Hij begint pas als je spel hem leest of een snapshot een timer heeft: vijf pings direct na elke verbinding, daarna één per 30 seconden. Van de laatste acht metingen telt die met de laagste `rtt`; de fout is hoogstens `rtt / 2`, op wifi of 4G meestal 5 tot 50 ms. De client rekent op de monotone klok van het apparaat, dus een kleine correctie van de apparaatklok verschuift `now()` niet. Lopen de wandklok en de monotone klok sinds de beste meting meer dan een seconde uiteen, meestal omdat het apparaat sliep, dan volgt `now()` de wandklok en meet hij direct opnieuw, net als wanneer de pagina weer zichtbaar wordt. Strookt een nieuwe meting niet met de beste, dan begint hij opnieuw met die meting; een ping die langer dan vijf seconden duurt, telt niet. Tot de eerste meting, en tegen een server ouder dan 0.10, is `now()` gewoon `Date.now()` en `synced` `false`. Klokpings tellen niet als openstaande opdracht (`client.pending`) en geven geen event `error`. Zie [de klok van de server](../concepten/timers.md#de-klok-van-de-server).

## Enveloppen

Sinds Mini Engine 0.11. De host begint een [verzegelde envelop](../concepten/enveloppen.md); de stoelen die hij noemt leveren in bij de server, en tot de envelop opengaat ziet niemand een inzending van een ander, ook de host niet.

```js
await client.sealed.start('bluf', { ms: 60_000, data: { ronde: 2 } }); // alleen de host
await client.sealed.submit('bluf', 'Een giraf met hoogtevrees');      // elke stoel die de envelop noemt
client.on('sealed', ({ id, entries, missing }) => toon(id, entries));  // alleen de host
const envelop = client.sealed.get('bluf'); // { status, players, submitted, deadline, mine?, entries? }, of undefined
```

### sealed.start(id, options?)

```ts
start(id: string, options?: SealedOptions): Promise<Ack>
```

Alleen de host van een spel met `runtime: "host"`. Begint envelop `id`, of begint hem opnieuw, leeg. Opties: `players` (standaard alle stoelen nu), `max_bytes` (een kleiner aandeel per speler), `ms` (vanzelf open op de klok van de server, 1 seconde tot 7 dagen; de SDK rondt af), `data`, `reveal` (`'host'` of `'all'`), `once` en `key`. De belofte is klaar na de snapshot met de envelop erin.

### sealed.submit(id, value)

```ts
submit(id: string, value: Json): Promise<Ack>
```

Een stoel die de envelop noemt, ook de eigen stoel van een meespelende host. Elke JSON-waarde behalve `null`, tot `max_bytes` (het aandeel van jouw stoel) en 64 niveaus diep. Elke poging telt mee voor de 20, ook een geweigerde. Tot de envelop opengaat, vervang je je inzending met een nieuwe, behalve met `once`. De belofte is klaar na de snapshot met je inzending als `mine`.

### sealed.reveal(id) en sealed.clear(id)

Alleen de host. `reveal` opent de envelop nu, met wat erin zit; `clear` wist hem. De server laat een open envelop nooit zelf vallen: wis een envelop die je spel verwerkte. Allebei geven ze ook een bevestiging voor een envelop die al open of onbekend is.

### sealed.get(id), sealed.mine(id) en sealed.remaining(id)

`get` geeft de envelop uit de laatste snapshot (`client.room.sealed`), zoals jouw rol hem ziet. `mine` geeft je eigen inzending, of `undefined`. `remaining` geeft de milliseconden tot de deadline op `client.clock`, of `undefined` zonder deadline.

### Het event `sealed`

Alleen bij de host. `{ id, started_at, reason, data, entries, players, missing }`, direct na de snapshot waarin de envelop open is, met de inzendingen uit die snapshot. De server stuurt het opnieuw na elke nieuwe verbinding van de host, tot die het bevestigt met `sealed.ack`. De client bevestigt zelf en geeft elk event per envelop hoogstens één keer door. Laat de host ook op `status: 'revealed'` in de snapshot verdergaan; zie [de snapshot is de bron](../concepten/enveloppen.md#de-snapshot-is-de-bron).

## Rust

Sinds Mini Engine 0.11. Een scherm dat wacht, zoals een telefoon tijdens de beurt van een ander, kan rusten. Zie [wachtende telefoons laten rusten](../concepten/rust.md) voor wat er dan gebeurt.

### attention(awake?)

```ts
attention(awake = true): void
```

`attention(false)` laat dit scherm rusten, `attention()` of `attention(true)` maakt het wakker. Alleen een verandering doet iets, dus je mag het bij elke snapshot aanroepen. De kamerpagina dimt het spel en laat bij een speler het scherm los; de server stuurt deze verbinding geen realtime voor de hele kamer. Bij wakker worden stuurt de SDK eerst je wachtende `realtime.set()`-waarden, en daarna zijn alle waarden meteen weer actueel: `onValue` hoort elke sleutel opnieuw. Na elke nieuwe verbinding zegt de SDK het opnieuw. `close()` maakt het scherm wakker. Houdt je spel zelf een wake lock vast, laat die dan los zolang `client.awake` `false` is.

```ts
client.on('snapshot', (room) => {
  const me = room.you.player_id;
  if (me) client.attention(room.status !== 'running' || room.public_state.beurt === me);
});
```

Roep het alleen aan vanaf een stoel (`room.you.player_id`): de tv en het gedeelde scherm blijven wakker. Roep het aan na `connect()`, bijvoorbeeld bij elke snapshot: pas vanaf dan hoort de SDK de kamerpagina. De host rust op de server nooit, want hij is de scheidsrechter. Een engine of kamerpagina van vóór 0.11 negeert het.

### Het event `attention`

`{ awake, by }`, als dit scherm wakker werd of ging rusten. `by` is `'game'` als je spel `attention()` aanriep, en `'player'` als de speler op het rustende scherm tikte om mee te kijken, of als dat meekijken voorbij is omdat de pagina uit beeld ging. `awake: false` komt pas als de engine de rust bevestigde; een engine van vóór 0.11 doet dat nooit, en dan blijft `client.awake` `true`. Stop je eigen animaties zolang `awake` `false` is.

```ts
client.on('attention', ({ awake }) => (awake ? bord.start() : bord.stop()));
```

## De verbinding

- De client stuurt de kamersleutel in het eerste bericht. Lukt dat niet binnen vijf seconden, dan sluit de server met `auth_timeout` en verbindt de client opnieuw. Dat gebeurt als de pagina bij het verbinden even bezet is, bijvoorbeeld op een trage telefoon die nog een zwaar script laadt. Zie [weigeringen](events-en-fouten.md#weigeringen).
- De server stuurt elke vijftien seconden een ping. Hoort hij 45 seconden niets, dan sluit hij met `heartbeat_timeout` en verbindt de client opnieuw.
- Per seconde mag de host 240 opdrachten sturen en een speler of scherm 60. Daarboven sluit de server met `rate_limit`. Realtime heeft een eigen budget; zie [grenzen](grenzen.md).
- Loopt een speler of scherm achter, dan krijgt die een verse snapshot. Loopt de host achter, dan sluit de server diens verbinding met `host_lagged`; de client verbindt opnieuw en krijgt de actuele stand.
- Eén bericht is hoogstens 96 KiB.

## Herverbinden

Bij een tijdelijke sluiting (`host_lagged`, `heartbeat_timeout`, `rate_limit`, `server_shutdown`) of een weggevallen verbinding verbindt de client opnieuw, met een oplopende wachttijd tot maximaal vijftien seconden. Na `rate_limit` wacht hij minstens 1,2 seconde. Elke nieuwe verbinding authenticeert opnieuw.

Komt de pagina weer in beeld terwijl de client op een nieuwe poging wacht, bijvoorbeeld een telefoon die op slot was, dan probeert hij het meteen; binnen de 1,2 seconde na `rate_limit` wacht hij wel. Lijkt de verbinding dan nog open, dan stuurt hij een `ping`. Komt daar geen antwoord op binnen drie keer de laatst gemeten rondetijd van die verbinding (van `auth` tot de eerste snapshot, een ping van de klok of een eerdere controle), minstens vier en hoogstens vijftien seconden, dan sluit hij die socket en verbindt hij meteen opnieuw: na het ontgrendelen kan een socket open lijken en toch dood zijn. Hij opent nooit twee sockets tegelijk, ook niet als `visibilitychange` en `pageshow` samen komen, en na `close()` of een definitieve sluiting probeert hij het niet. Sluit je spel de client bij `pagehide` en hervat het hem bij `pageshow`, dan blijft dat zo werken.

Bij een definitieve sluiting (`session_revoked`, `room_deleted`, `room_expired`, `session_replaced`) stopt de client en krijg je het event `closed`.

Openstaande opdrachten worden bij uitval afgewezen met code `disconnected`, en na de time-out met `request_timeout`. **De SDK speelt opdrachten nooit opnieuw af.** Kijk na een onzeker resultaat eerst naar de nieuwste snapshot.

## Generieke types

```ts
const client = new MiniEngine<PublicState, Settings, PrivateState>(session);
```

Zo krijgen `room.public_state`, `room.settings` en `room.private_state` jouw eigen types. Zie [types](types.md).
