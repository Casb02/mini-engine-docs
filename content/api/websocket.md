---
title: Websocketprotocol
nav_title: Websocket
description: Verbinden, authenticeren, alle client- en serverberichten, realtime-events en -waarden, timers, verzegelde enveloppen, de klok van de server, bevestigingen, heartbeats, sluitredenen en grenzen van de websocket per kamer.
section: API
order: 6
toc_depth: 3
---

# Websocketprotocol

Elke kamer heeft één websocketroute. Daarover ontvang je snapshots, stuur je opdrachten en gaan de [realtime](../concepten/realtime.md)-events en -waarden. De [websocketclient](../sdk/realtime-client.md) van de SDK doet dit allemaal voor je; deze pagina beschrijft wat er over de lijn gaat.

## Verbinden

```text
GET /api/v1/rooms/{code}/ws
```

Gebruik `ws://` lokaal en `wss://` achter HTTPS. Stuur binnen vijf seconden het eerste tekstbericht:

```json
{ "type": "auth", "token": "ROOM_SECRET" }
```

De server antwoordt met de snapshot voor jouw rol, en meteen daarna met de huidige realtimewaarden van de kamer:

```json
{ "type": "snapshot", "room": { "code": "HWKRTZ", "status": "lobby", "version": 1, "…": "…" } }
{ "type": "rt.values", "values": [] }
```

Te laat of geen geldig auth-bericht: een `error` met `auth_timeout` of `unauthorized`, zonder `request_id`, en de verbinding sluit. Na `auth_timeout` en `internal_error` helpt een nieuwe verbinding, met een oplopende wachttijd: dan was je pagina bij het openen even bezet, of mislukte het opslaan. Na `unauthorized`, `room_not_found` of een andere code niet. De SDK doet dat sinds 0.8 zelf.

Sinds 0.10 zeg je in `auth` ook welke kleine frames je zelf verwerkt, met `features`. Zie [alleen wat jou raakt](#alleen-wat-jou-raakt).

Eén kamersleutel heeft één actieve verbinding. Een nieuwe verbinding met dezelfde sleutel vervangt de oude. Vanaf dat moment kan de oude verbinding ook geen realtimeberichten meer sturen of ontvangen.

## Berichten van de client

Elk bericht is JSON-tekst met een `type`. Een optionele `request_id` (string, maximaal 64 bytes) koppelt het antwoord aan je verzoek.

### Opdrachten

| `type` | Velden naast `type` en `request_id` | Wie |
| --- | --- | --- |
| `action` | `name`, `data`, optioneel `action_id` | Speler; host bij een serverspel. Bij een hostspel nooit de host, ook niet als die meespeelt |
| `ready` | `ready` | Deelnemer, lobby. De plek van een meespelende maker in een hostspel staat al klaar |
| `configure` | `expected_version`, gedeeltelijke `config` | Host, lobby |
| `set_state` | `expected_version`, `public_state`, optioneel `host_state` en `player_states` | Host, hostruntime |
| `settings` | `expected_version`, volledig `settings` | Host |
| `lifecycle` | `status` | Host |
| `award` | `player_id`, `achievement_id` | Host, hostruntime, tijdens of na het spel (sinds 0.5) |
| `timer.set` | `id`, `ms`, optioneel `data` | Host, hostruntime (sinds 0.10) |
| `timer.clear` | `id` | Host, hostruntime (sinds 0.10) |
| `timer.ack` | `id`, `deadline` | Host, hostruntime: bevestigt een `timer.fired` (sinds 0.10) |
| `sealed.start` | `id`, optioneel `players`, `ms`, `data`, `reveal`, `once`, `key`, `max_bytes` | Host, hostruntime (sinds 0.11) |
| `sealed.submit` | `id`, `value` | Een stoel die de envelop noemt, ook de eigen stoel van een meespelende host (sinds 0.11) |
| `sealed.reveal` | `id` | Host, hostruntime (sinds 0.11) |
| `sealed.clear` | `id` | Host, hostruntime (sinds 0.11) |
| `sealed.ack` | `id`, `started_at` | Host, hostruntime: bevestigt een `sealed.revealed` (sinds 0.11) |
| `ping` | geen. Sinds 0.10 heeft de `ack` de servertijd `ts` | Iedereen |
| `attention` | `awake`: `true` (wakker) of `false` (rust) | Iedereen; de host rust nooit (sinds 0.11, zie [rust](#rust)) |

Voorbeeld:

```json
{ "type": "action", "request_id": "12", "name": "buzz", "data": {}, "action_id": "b7f0…" }
{ "type": "award", "request_id": "13", "player_id": "5f0c…", "achievement_id": "winnaar" }
```

`award` kent een [achievement](../concepten/achievements.md) toe en volgt dezelfde regels als [`POST /api/v1/rooms/{code}/achievements`](kamers.md#post-api-v1-rooms-code-achievements).

Binaire berichten worden geweigerd. Een tweede `auth` ook.

### Timers

Sinds 0.10. De host van een hostspel zet en wist [timers](../concepten/timers.md) die de server bewaakt:

```json
{ "type": "timer.set", "request_id": "14", "id": "answer", "ms": 20000, "data": { "question": 3 } }
{ "type": "timer.clear", "request_id": "15", "id": "answer" }
{ "type": "timer.ack", "request_id": "16", "id": "answer", "deadline": 1792656439123 }
```

- `timer.set` zet de deadline op het moment waarop de server het bericht verwerkt, plus `ms`. `data` is `null` als je het weglaat. Bestaat de `id` al, dan vervangt de nieuwe timer de oude en loopt hij weer.
- `timer.clear` verwijdert een timer, lopend of afgelopen. Een onbekende `id` verandert niets en krijgt toch een `ack`.
- Zoals bij andere mutaties komt de snapshot vóór de `ack`. De timer staat in de snapshot onder [`timers`](kamers.md#timers-in-de-snapshot), voor iedere rol. Timers verhogen `version` nooit, ook niet als ze afgaan.
- De regels en fouten zijn dezelfde als bij [`PUT /api/v1/rooms/{code}/timers/{id}`](kamers.md#put-api-v1-rooms-code-timers-id), met één verschil: een bericht van de verkeerde vorm, zoals een `ms` die geen heel getal is of ontbreekt, geeft `invalid_request` (*Ongeldig websocketbericht.*). Spelers, het scherm en een serverspel krijgen `forbidden`.
- `timer.ack` bevestigt een [`timer.fired`](#een-timer-loopt-af) met dezelfde `id` en `deadline`. Het bestaat alleen over de websocket, verandert de snapshot niet en krijgt alleen een `ack`. Een bevestiging met een andere `id` of `deadline`, bijvoorbeeld voor een timer die intussen opnieuw gezet is, verandert niets en krijgt toch een `ack`.
- `timer.set`, `timer.clear` en `timer.ack` tellen mee voor het budget van opdrachten.

### Enveloppen

Sinds 0.11. De host begint een [verzegelde envelop](../concepten/enveloppen.md), de stoelen die hij noemt leveren in, en tot de envelop opengaat ziet niemand een inzending van een ander, ook de host niet:

```json
{ "type": "sealed.start", "request_id": "20", "id": "bluf", "ms": 60000, "data": { "ronde": 2 } }
{ "type": "sealed.submit", "request_id": "21", "id": "bluf", "value": "Een giraf met hoogtevrees" }
{ "type": "sealed.reveal", "request_id": "22", "id": "bluf" }
{ "type": "sealed.ack", "request_id": "23", "id": "bluf", "started_at": 1792656439123 }
{ "type": "sealed.clear", "request_id": "24", "id": "bluf" }
```

- `sealed.start` begint envelop `id`, of begint hem opnieuw, leeg. `players` noemt wie inlevert (standaard alle stoelen nu), `ms` opent hem vanzelf op de klok van de server, `reveal` is `"host"` (standaard) of `"all"`, met `once: true` kan niemand zijn inzending vervangen, met dezelfde `key` verandert een tweede start niets, en met `max_bytes` vraag je een kleiner aandeel per speler. Elke speler krijgt bij de start een eigen aandeel van de 64 KiB van de kamer, `max_bytes` in de snapshot.
- `sealed.submit` levert `value` in: elke JSON-waarde behalve `null`, tot `max_bytes` en hoogstens 64 niveaus diep. Elke poging telt mee voor de 20, ook een geweigerde. De laatste die inlevert, opent de envelop. Een inzending gaat niet naar de host: die hoeft er niet voor verbonden te zijn.
- `sealed.reveal` opent de envelop nu, met wat erin zit. `sealed.clear` verwijdert hem. De server laat een open envelop nooit zelf vallen: wis wat je verwerkte. Allebei geven ze ook een `ack` voor een envelop die al open of onbekend is.
- Zoals bij andere mutaties komt de snapshot vóór de `ack`. De envelop staat in de snapshot onder [`sealed`](kamers.md#enveloppen-in-de-snapshot). Enveloppen verhogen `version` nooit.
- `sealed.ack` bevestigt een [`sealed.revealed`](#een-envelop-gaat-open) met dezelfde `id` en `started_at`. Het bestaat alleen over de websocket en krijgt alleen een `ack`.
- De regels en fouten zijn dezelfde als bij [de HTTP-routes](kamers.md#enveloppen). Een bericht van de verkeerde vorm, zoals een ontbrekende `value` of een `reveal` die geen `"host"` of `"all"` is, geeft `400 invalid_request`. Alle vijf tellen mee voor het budget van opdrachten.

### Realtime

Sinds 0.5. Realtimeberichten hebben geen `request_id` en krijgen geen `ack`.

| `type` | Velden naast `type` | Wie |
| --- | --- | --- |
| `rt.emit` | `channel`, optioneel `data`, `to` en `echo` | Iedereen |
| `rt.set` | `key`, `value` (`null` wist de sleutel) | Iedereen |
| `rt.reset` | geen | Alleen de host: wist alle waarden in de kamer |

```json
{ "type": "rt.emit", "channel": "pressed", "data": { "clue": "vraag-3" } }
{ "type": "rt.emit", "channel": "emoji", "data": "applaus", "to": "display" }
{ "type": "rt.set", "key": "kart", "value": { "x": 12, "y": 4 } }
{ "type": "rt.reset" }
```

- `channel` en `key`: 1 tot 64 tekens, letters, cijfers, `_`, `.`, `:` of `-`.
- `data` en `value`: elke JSON-waarde, hoogstens 2 KiB. `data` is `null` als je het weglaat.
- `to`: `"all"` (standaard), `"host"`, `"players"`, `"display"` of een lijst van hoogstens 16 speler-id's. `"players"` en een lijst met id's bereiken ook een meespelende host.
- `echo: true` stuurt het event ook terug naar jezelf. Standaard krijg je je eigen event niet.
- `from` of `ts` meesturen mag niet; de server zet die zelf.

Een ongeldig realtimebericht geeft een `error` met `invalid_request` en `request_id: null`; `rt.reset` door een ander dan de host geeft `forbidden`. De verbinding blijft in beide gevallen open.

## Berichten van de server

| `type` | Inhoud | Wanneer |
| --- | --- | --- |
| `snapshot` | `room` | Na authenticatie en bij elke wijziging die jouw rol aangaat |
| `presence` | `host_connected`, `players: [{ id, connected, ready }]` | Sinds 0.10, met de feature `presence`: alleen aanwezigheid of klaarstatus veranderde |
| `version` | `version` | Sinds 0.10, met de feature `dedupe`: in jouw projectie veranderde alleen de versie |
| `ack` | `request_id`; bij een `ping` sinds 0.10 ook `ts` | Je opdracht is gelukt |
| `error` | `request_id`, `error: { code, message }` | Je opdracht is mislukt, of een verbindingsfout |
| `action` | `player_id`, `name`, `data`, `request_id` | Alleen naar de host van een hostspel: een speleractie |
| `timer.fired` | `id`, `deadline`, `data` | Alleen naar de host van een hostspel: een timer liep af (sinds 0.10) |
| `sealed.revealed` | `id`, `started_at`, `reason`, `data` | Alleen naar de host van een hostspel: een envelop ging open (sinds 0.11) |
| `achievement` | `player_id`, `achievement: { id, title, description }` | Naar de hele kamer: iemand verdiende een achievement voor het eerst (sinds 0.5) |
| `rt.event` | `channel`, `data`, `from`, `ts` | Een realtime-event voor jou |
| `rt.value` | `key`, `value`, `from`, `ts` | Een realtimewaarde veranderde; `value: null` betekent gewist |
| `rt.values` | `values: [{ key, value, from, ts }]` | Direct na de eerste snapshot van een verbinding: alle huidige waarden. Sinds 0.11 ook als een rustend scherm wakker wordt, vóór de `ack`, en nadat een verbinding [achterliep](#achterlopen) |
| `rt.reset` | `from`, `ts` | De host wiste alle waarden |
| `rt.throttled` | `dropped` | Er vielen realtimeberichten van jou weg; hoogstens eens per 5 seconden |
| `closed` | `reason` | De server sluit de verbinding |

```json
{ "type": "ack", "request_id": "12" }
{ "type": "error", "request_id": "12", "error": { "code": "host_offline", "message": "De host is offline. Probeer opnieuw zodra de host terug is." } }
{ "type": "rt.event", "channel": "pressed", "data": { "clue": "vraag-3" }, "from": { "role": "player", "player_id": "5f0c…" }, "ts": 1792656419123 }
{ "type": "rt.value", "key": "kart", "value": { "x": 12, "y": 4 }, "from": { "role": "player", "player_id": "5f0c…" }, "ts": 1792656419150 }
{ "type": "rt.throttled", "dropped": 12 }
```

`from` is `{ "role": "host" | "player" | "display", "player_id": "…" | null }`. Een meespelende host heeft rol `host` én een `player_id`. `ts` is het moment waarop de server het bericht ontving, in milliseconden sinds de Unix-epoch.

Een `rt.value` gaat naar iedereen behalve de afzender. Verlaat een speler de kamer of wordt hij verwijderd, dan stuurt de server voor elke sleutel van die speler een `rt.value` met `value: null`. Een `rt.reset` gaat naar iedereen, ook naar de host die hem stuurde.

### Een timer loopt af

Sinds 0.10. Loopt een timer af, dan zet de server `fired: true`, slaat dat op en stuurt iedereen de nieuwe snapshot. Direct daarna krijgt alleen de host:

```json
{ "type": "timer.fired", "id": "answer", "deadline": 1792656439123, "data": { "question": 3 } }
```

`deadline` is servertijd in milliseconden sinds de Unix-epoch, net als `ts`. Wat er dan gebeurt, beslist de host: de server verandert zelf geen spelstand.

- **Minstens één keer.** De server stuurt `timer.fired` bij het afgaan, en daarna opnieuw na de eerste snapshot van elke nieuwe verbinding van de host, tot de host hem bevestigt met [`timer.ack`](#timers) met dezelfde `id` en `deadline`. Zo gaat hij niet verloren als het hosttabblad bevroren is of de verbinding half open hangt (dat merkt de server pas na de heartbeat-timeout van 45 seconden), als de host achterloopt (`host_lagged`), als zijn sessie vervangen wordt of als de server afsluit. Ook na een herstart van de server komt hij nog.
- **Bevestig na ontvangst.** De SDK bevestigt zelf, direct nadat het event `timer` is afgevuurd, en geeft elke `timer.fired` per `id` en `deadline` hoogstens één keer per client door (één `MiniEngine`, meestal één pagina). Na een herlading kan hij dus nog eens komen: maak de stap die erop volgt idempotent.
- **De snapshot is de bron.** Of de host een timer bevestigde, staat niet in de snapshot; `fired: true` wel. Een host die `fired: true` ziet in een fase die nog op die timer wacht, kan ook daarop verdergaan. Zie [als de tijd op is](../concepten/timers.md#als-de-tijd-op-is).
- Tijdens het afsluiten van de server gaat geen timer af; zo'n timer gaat direct na de herstart af. Timers die in één ronde afgaan, slaat de server in één keer op: mislukt dat, dan gaat er geen af en probeert hij het een seconde later opnieuw.

### Een envelop gaat open

Sinds 0.11. Gaat een envelop open, omdat de laatste inleverde, de deadline verstreek of de host hem opende, dan slaat de server dat op en stuurt hij iedereen de nieuwe snapshot. Die van de host heeft alle inzendingen onder `entries`. Direct daarna krijgt alleen de host:

```json
{ "type": "sealed.revealed", "id": "bluf", "started_at": 1792656439123, "reason": "complete", "data": { "ronde": 2 } }
```

De inzendingen staan niet in dit bericht, maar in de snapshot ervoor. Het werkt verder als [`timer.fired`](#een-timer-loopt-af): **minstens één keer**, opnieuw na de eerste snapshot van elke nieuwe verbinding van de host, tot die het bevestigt met [`sealed.ack`](#enveloppen) met dezelfde `id` en `started_at`. Een nieuwe start krijgt altijd een latere `started_at`, dus een oude bevestiging bevestigt hem nooit. De SDK bevestigt zelf en geeft het per pagina één keer door als event `sealed`.

## Volgorde en bevestiging

Bij een geslaagde mutatie stuurt de server eerst de bijgewerkte snapshot voor jouw rol en daarna de `ack`. De `ack` bevat zelf geen state. Met de feature `dedupe` komt vóór de `ack` wat je nog mist: een snapshot, een klein frame, of niets als je projectie niet veranderde.

- **Serverspel:** de `ack` bevestigt dat de wijziging is opgeslagen.
- **Hostspel, actie van een speler:** de `ack` bevestigt alleen dat de actie in de wachtrij van de host staat. De host ontvangt haar als `{ "type": "action", "player_id": "…", "name": "vote", "data": { "yes": true }, "request_id": "12" }` en moet zelf valideren en publiceren.
- **`award`:** de `ack` bevestigt dat de achievement is opgeslagen, of dat de speler hem al had. Er komt geen snapshot bij, want de spelstand verandert niet.
- **`timer.set` en `timer.clear`:** de `ack` bevestigt dat de wijziging is opgeslagen. De snapshot ervoor houdt dezelfde `version`.
- **`timer.ack`:** alleen een `ack`, geen snapshot.
- **`sealed.start`, `sealed.submit`, `sealed.reveal` en `sealed.clear`:** de `ack` bevestigt dat de wijziging is opgeslagen. De snapshot ervoor houdt dezelfde `version`. **`sealed.ack`:** alleen een `ack`.

Snapshots komen ook zonder eigen verzoek binnen: als iemand meedoet, zich klaarzet, verbindt of wegvalt, sinds 0.10 als een timer afloopt, en sinds 0.11 als iemand inlevert of een envelop opengaat. Die veranderen de versie niet altijd. Met de feature `presence` komen klaarzetten, verbinden en wegvallen als `presence`-frame; een timer geeft altijd een snapshot, want `timers` staat in de projectie.

Realtimeberichten staan buiten deze volgorde. Ze hebben geen `ack`, geen versie en geen vaste plek ten opzichte van snapshots: een event kan vóór of na de snapshot van een bijbehorende actie aankomen. Ook het bericht `achievement` hoort niet bij de spelstand.

## Alleen wat jou raakt

Sinds 0.10. Telefoons gaan tijdens het wachten vaak op slot en weer aan. Een volledige snapshot naar de hele kamer is daarvoor veel. Een client die zijn kopie van de kamer zelf bijwerkt, zegt dat in `auth`:

```json
{ "type": "auth", "token": "ROOM_SECRET", "features": ["presence", "dedupe"] }
```

| Feature | Wat de server dan stuurt |
| --- | --- |
| `presence` | Verbindt iemand, valt iemand weg of zet iemand zich klaar: een `presence`-frame in plaats van een snapshot |
| `dedupe` | Geen snapshot als jouw projectie gelijk bleef. Veranderde alleen `version`: een `version`-frame |

```json
{ "type": "presence", "host_connected": true, "players": [{ "id": "5f0c…", "connected": false, "ready": true }] }
{ "type": "version", "version": 7 }
```

Zo verwerk je ze:

- **`presence`**: neem `host_connected` over, en per genoemde speler `connected` en `ready`. Een id dat je niet kent, sla je over.
- **`version`**: zet alleen `version`.
- De rest van de snapshot blijft wat je had.

Daarna heb je precies wat een volledige snapshot zou geven, ook de versie. Die slaat de server nooit over: de host heeft haar nodig voor `expected_version`, en een spel mag haar ook op andere pagina's lezen. Verandert de host bijvoorbeeld alleen de privéstate van één speler, dan krijgen het scherm en de andere spelers een `version`-frame in plaats van een snapshot.

Verder:

- De eerste snapshot na `auth` komt altijd volledig.
- Meedoen, vertrekken, verwijderen, instellingen, config, levensloop en spelstate blijven een snapshot als jouw projectie verandert. Een nieuwe speler staat dus in een snapshot voordat er een `presence`-frame over hem komt.
- Vóór een `ack` komt wat je kopie nog mist. Een actie van een speler in een hostspel verandert zijn projectie niet; dan komt alleen de `ack`.
- Het scherm staat niet in de snapshot. Verbindt het, dan krijgt niemand iets.
- `features` is een lijst van teksten. Een feature die de server niet kent, negeert hij. Is `features` iets anders, zoals `null`, één tekst of een lijst met een getal, dan antwoordt de server met `unauthorized` en sluit hij de verbinding, net als bij een ongeldig auth-bericht.
- Zonder `features` krijg je zoals vroeger bij elke wijziging een volledige snapshot, ook als er voor jou niets veranderde. Een server van vóór 0.10 negeert `features`.

De SDK vraagt sinds 0.8 om beide features en verwerkt de frames zelf: je krijgt gewoon het event `snapshot`, met een bijgewerkte `client.room`. Zie [de websocketclient](../sdk/realtime-client.md#snapshots).

## Rust

Sinds 0.11 laat een verbinding weten dat haar scherm even rust, bijvoorbeeld terwijl een ander aan de beurt is. De SDK doet dat met [`client.attention()`](../sdk/realtime-client.md#rust); zie [wachtende telefoons laten rusten](../concepten/rust.md).

```json
{ "type": "attention", "request_id": "attention-3", "awake": false }
{ "type": "attention", "request_id": "attention-4", "awake": true }
```

- Rust een verbinding, dan stuurt de server haar geen `rt.value`, geen `rt.reset` en geen `rt.event` met `to` `"all"` of `"players"`. Een event dat aan haar gericht is (`to` met haar speler-id, `"host"` of `"display"`) komt wel, net als haar eigen event met `"echo": true` en `achievement`. Snapshots, `presence`, `version`, `action`, `timer.fired` en acks komen zoals altijd.
- Wat een rustende verbinding zelf met `rt.emit` en `rt.set` stuurt, gaat gewoon naar de anderen.
- Op `awake: true` komt eerst één `rt.values` met alle huidige waarden, dan de `ack`. Een `rt.value` of `rt.reset` die al in dat frame zit maar nog onderweg was, slaat de server over: na `rt.values` komt nooit een oudere waarde. Events die nog onderweg waren, komen alsnog; een event dat aan je gericht was, gaat dus niet verloren.
- Een rust die binnen 250 ms na het wakker worden komt, begint pas als die tijd om is. Word je intussen weer wakker, dan rustte je niet en komt er geen `rt.values`. Zo komt `rt.values` hoogstens vier keer per seconde.
- `awake` is verplicht en een boolean, anders `invalid_request`. Twee keer hetzelfde geeft alleen een `ack`.
- De host rust nooit: hij is de scheidsrechter en krijgt na `awake: false` alleen de `ack`.
- Rust hoort bij de verbinding. Een nieuwe verbinding begint wakker; stuur het dan opnieuw.
- Niemand anders ziet dat een verbinding rust: het staat niet in `players` of in een snapshot.
- Een server van vóór 0.11 antwoordt met `invalid_request` voor die `request_id`. Behandel dat als "kan niet" en ga gewoon door.

## Heartbeat

De server stuurt elke vijftien seconden een websocket-ping. Hoort hij 45 seconden niets van de client (geen pong, ping of bericht), dan sluit hij met `heartbeat_timeout`. Aangesloten apparaten houden zo ook de kamer levend.

Of een verbinding nog leeft, merkt een client niet altijd zelf: na het ontgrendelen van een telefoon kan een socket open lijken en toch dood zijn. Stuur dan een `ping`; elke versie van de server beantwoordt die met een `ack`. Komt die niet binnen een paar seconden, sluit de socket dan en verbind opnieuw. De SDK doet dat sinds 0.8 zodra de pagina weer in beeld komt, en wacht drie keer de laatst gemeten rondetijd, minstens vier en hoogstens vijftien seconden.

## De klok van de server

Sinds 0.10 heeft de `ack` op het bericht `ping` de servertijd, in milliseconden sinds de Unix-epoch. Andere bevestigingen hebben geen `ts`. De server beantwoordt een ping meteen, zodat de rondetijd klopt.

```json
{ "type": "ping", "request_id": "16" }
{ "type": "ack", "request_id": "16", "ts": 1792656419123 }
```

Daarmee schat een client het verschil tussen zijn eigen klok en die van de server: `offset = ts − (verstuurd + rtt / 2)`, waarbij `rtt` de tijd is tussen het versturen van de ping en de `ack`. De fout is hoogstens de helft van die `rtt`, dus de meting met de laagste `rtt` is de beste. Een `ping` telt mee voor het budget van opdrachten. De SDK doet dit zelf, met [`client.clock`](../concepten/timers.md#de-klok-van-de-server).

`ts`, `deadline` en de `ts` van realtime komen van de systeemklok van de server. Wordt die klok verzet, dan schuiven lopende deadlines mee.

## Achterlopen

Loopt een speler of scherm achter op de events, dan krijgt die een verse snapshot, of met de feature `dedupe` alleen wat hij mist. Loopt de host achter, dan sluit de server diens verbinding met `host_lagged`; de host verbindt opnieuw en krijgt dan de actuele stand.

Realtime heeft een eigen wachtrij per kamer van 1024 berichten. Wie daarop achterloopt, mist de oudste realtimeberichten. Dat sluit de verbinding niet en levert ook geen nieuwe snapshot op. Sinds 0.11 krijgt zo'n verbinding daarna wel één `rt.values` met alle huidige waarden, zodat ze nooit ongemerkt een waarde mist; een `rt.value` of `rt.reset` die daar al in zit en nog in de rij stond, slaat de server over. Een rustende verbinding krijgt die pas als ze wakker wordt. Gemiste events komen niet terug.

## Budget voor realtime

Elke verbinding mag 60 realtimeberichten per seconde sturen, met pieken tot 120. Dat budget staat los van de grens voor opdrachten. Daarboven laat de server berichten stilletjes vallen en stuurt hij hoogstens eens per 5 seconden een `rt.throttled` met het aantal. Een `rt.set` boven de grens van 64 sleutels per afzender of 256 KiB per kamer telt daar ook bij. De verbinding sluit nooit om realtime.

## Sluitredenen

| Reden | Soort | Betekenis |
| --- | --- | --- |
| `session_revoked` | definitief | Sleutel ingetrokken |
| `room_deleted` | definitief | Kamer verwijderd |
| `room_expired` | definitief | Twaalf uur geen activiteit. Sinds 0.10 telt de deadline van een timer ook als activiteit, tot hoogstens 72 uur na de laatste activiteit. Ook als een volle server een kamer laat wijken die alleen nog door een timer leefde |
| `session_replaced` | definitief | Zelfde sleutel elders verbonden; de sleutel blijft geldig voor bewust hervatten |
| `host_lagged` | tijdelijk | Host liep achter |
| `heartbeat_timeout` | tijdelijk | Geen teken van leven |
| `rate_limit` | tijdelijk | Meer dan 240 opdrachten per seconde (host) of 60 (anderen); realtime telt niet mee |
| `server_shutdown` | tijdelijk | De server stopt of herstart |

Bij een tijdelijke reden verbindt de SDK opnieuw met een oplopende wachttijd. Opdrachten die nog open stonden, speelt de SDK niet opnieuw af, en realtimeberichten ook niet.

## Grenzen

| Grens | Waarde |
| --- | --- |
| Bericht | maximaal 96 KiB |
| Authenticatie | binnen 5 seconden |
| Opdrachten per seconde | 240 voor de host, 60 voor spelers en scherm |
| `request_id` | maximaal 64 bytes |
| Gelijktijdige verbindingen per server | 1024 |
| Realtimeberichten per verbinding | 60 per seconde, pieken tot 120 |
| `data` of `value` van een realtimebericht | 2 KiB |
| Kanaalnaam en sleutel | 1 tot 64 tekens: `A-Z a-z 0-9 _ . : -` |
| Ontvangers van een event | hoogstens 16 speler-id's |
| Realtimesleutels per afzender | 64 |
| Realtimewaarden per kamer | 256 KiB samen |
| Realtimewachtrij per kamer | 1024 berichten |
| Achievements toekennen | 30 per kamer per minuut |
| Timers per kamer | 16, afgelopen timers meegeteld (sinds 0.10) |
| Duur van een timer | 1 seconde tot 7 dagen (1000 tot 604800000 ms) |
| `data` van een timer | 256 bytes als JSON, hoogstens 64 niveaus diep |
| Timer-id | 1 tot 64 tekens: `A-Z a-z 0-9 _ . : -` |
