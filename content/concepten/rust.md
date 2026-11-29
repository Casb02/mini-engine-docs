---
title: Wachtende telefoons laten rusten
nav_title: Rust
description: Sinds 0.11 laat een spel een telefoon rusten zolang een ander aan de beurt is. De kamerpagina dimt het spel en laat de telefoon op slot gaan, de server stuurt geen realtime voor de hele kamer meer, en de volgende beurt wekt de telefoon met een korte trilling.
section: SDK
group: Concepten
order: 7.5
---

# Wachtende telefoons laten rusten

In een bordspel wacht je vaak. Bij Kolonisten of Metro ben je soms tien minuten niet aan de beurt, en al die tijd houdt de kamerpagina je scherm aan en volgt je telefoon elke beweging van de anderen. Dat kost batterij, voor niets.

Sinds Mini Engine 0.11 zegt een spel met één regel dat een telefoon even kan rusten:

```js
client.attention(false); // niets te doen: rust
client.attention();      // jouw beurt: wakker
```

Rust een telefoon, dan:

- dimt de kamerpagina het spel, met "Even rust." en "Tik om mee te kijken";
- laat de kamerpagina het scherm los, zodat de telefoon op slot gaat zoals bij elke andere pagina;
- stuurt de server geen realtime meer voor de hele kamer: geen posities, cursors of reacties van anderen;
- komen snapshots wel gewoon binnen, zodat het spel ziet wanneer de telefoon weer aan de beurt is.

Vraagt het spel weer aandacht, dan licht het scherm op, houdt de pagina het weer aan en trilt de telefoon kort. De realtime-waarden zijn op dat moment al actueel.

## Een beurtspel

Een spel met beurten roept `attention` aan bij elke snapshot. Twee keer dezelfde waarde doet niets, dus dat mag gewoon:

```js
import { MiniEngine, loadSession } from '/sdk/mini-engine.js';

const role = document.body.dataset.role; // 'host', 'player' of 'display'
const code = new URLSearchParams(location.search).get('room');
const client = new MiniEngine({ code, token: loadSession(code, role).token });

client.on('snapshot', (room) => {
  render(room);
  const me = room.you.player_id;
  const beurt = room.public_state.beurt;
  // Alleen een stoel rust. De tv en het scherm hebben geen stoel en blijven wakker.
  if (me) client.attention(room.status !== 'running' || beurt === me);
});

// Je eigen animaties en geluiden stoppen zolang het scherm rust, en je eigen wake lock loslaten.
client.on('attention', ({ awake }) => (awake ? bord.start() : bord.stop()));

client.connect();
```

Roep `attention()` aan na het verbinden, zoals hier bij elke snapshot. De SDK hoort de kamerpagina pas na `connect()`: laat een spel het scherm al eerder rusten, dan gaat een tik om mee te kijken in dat gat verloren.

Dezelfde code werkt op de hostpagina als de maker meespeelt (`playing`): zijn stoel staat in `room.you.player_id`. In een `tv`-kamer is `player_id` van de host `null`, en blijft de tv dus wakker. Het sjabloon `beurten` van `me init` doet het zo.

Het event `attention` met `awake: false` komt pas als de engine de rust bevestigde. Tegen een engine van vóór 0.11 dimt er niets, en dan stopt je spel zijn animaties ook niet; `client.awake` blijft daar `true`.

### Je eigen wake lock

Sinds 0.6.1 houdt de kamerpagina het scherm aan. Houdt je spel toch zelf een wake lock vast, voor `me dev` of een oudere server, laat die dan los zolang `client.awake` `false` is, en vraag hem opnieuw op het event `attention`. Anders gaat de telefoon nooit op slot, ook al dimt de kamerpagina. De sjablonen van `me init` doen het zo:

```js
// Alleen terwijl het spel loopt en het scherm wakker is.
keepScreenOn(room.status === 'running' && client.awake !== false);
client.on('attention', draw);
```

Wil je dat een speler na zijn beurt nog even rustig kan kijken, wacht dan met `attention(false)` tot de volgende speler echt begint, of tot zijn eigen animatie klaar is. Het spel beslist wanneer een telefoon rust; de kamerpagina en de server volgen.

## Wat er gebeurt

| Wie | Terwijl het scherm rust | Bij wakker worden |
| --- | --- | --- |
| Kamerpagina | Een donkere laag over het spel. Bij een speler laat ze het schermslot en het stille filmpje los. | De laag gaat weg, het slot en het filmpje komen terug, en de telefoon trilt kort als de pagina in beeld is. |
| Server | Geen `rt.value`, `rt.reset` of `rt.event` naar `all` of `players` naar deze telefoon. Snapshots, aanwezigheid, timers, achievements, events die aan deze stoel gericht zijn en je eigen events met `echo: true` komen wel. | Eerst alle huidige realtime-waarden in één bericht, dan de bevestiging. Een waarde die daar al in zit, komt niet nog eens; een event dat aan deze stoel gericht was en nog onderweg was, komt alsnog. |
| SDK | Zegt het opnieuw na elke nieuwe verbinding, bijvoorbeeld als de telefoon op slot ging en terugkomt. `realtime.value()` houdt wat het had. | Stuurt eerst je eigen wachtende waarden. `onValue` hoort daarna elke sleutel opnieuw, met de actuele waarde, ook als die niet veranderde. |
| Anderen | Merken niets. Rust staat niet in `players` of in de snapshot. | Merken niets. |

Wat de rustende telefoon zelf met `realtime.emit` of `realtime.set` stuurt, gaat gewoon naar de anderen. Een event dat iemand aan deze stoel richt, met `to: [spelerId]`, komt ook binnen. Zo kun je een speler porren, als je spel dat wil.

Wisselt een spel snel tussen rust en wakker, dan begint een rust die binnen 250 ms na het wakker worden komt pas als die tijd om is. Zo krijgt een telefoon hoogstens vier keer per seconde alle waarden opnieuw.

## Meekijken

Een speler die wil zien hoe het bord ervoor staat, tikt op het rustende scherm. Dan:

- gaat de laag weg en ziet hij het spel, met de actuele realtime-waarden;
- hoort het spel `attention` met `{ awake: true, by: 'player' }`;
- blijft het schermslot los: de telefoon gaat op slot zoals elke pagina als hij hem neerlegt.

Gaat de pagina uit beeld, omdat de telefoon op slot gaat of de speler een andere app opent, dan is meekijken voorbij. Het scherm rust weer en het spel hoort `{ awake: false, by: 'player' }`. Roept het spel intussen nog eens `attention(false)` aan, dan verandert er niets: pas een nieuwe beurt (`true`, daarna `false`) dimt opnieuw.

## De host, de tv en het scherm

| Scherm | Wat er gebeurt bij `attention(false)` |
| --- | --- |
| Speler | Dimt, laat het scherm los, krijgt geen realtime voor de hele kamer. |
| Host die meespeelt (`playing`) | Dimt, maar houdt het scherm aan. De hostpagina is de scheidsrechter en moet verbonden blijven, dus de server stuurt haar alles, ook realtime. |
| Tv (`tv`) of spelleider (`moderator`) | Heeft geen stoel; roep het daar niet aan. Doet een spel het toch, dan dimt de pagina met "Het spel licht dit scherm weer op als het verdergaat.", maar het scherm blijft aan en de verbinding houdt alles. |
| Scherm (`display`) | Roep het niet aan: het gedeelde scherm is van iedereen. Doet een spel het toch, dan dimt het met dezelfde tekst als de tv en blijft het aan; realtime voor de hele kamer stopt dan wel. |

## Als de telefoon echt op slot ging

Rust een telefoon lang genoeg, dan gaat het scherm uit en sluit de browser na een tijdje de verbinding. De anderen zien die speler dan als niet verbonden (`connected: false`), net als vóór 0.11. Komt zijn beurt, dan weet zijn telefoon dat nog niet: zonder Web Push kan een pagina een telefoon op slot niet wekken.

Pakt de speler zijn telefoon en ontgrendelt hij hem, dan controleert de SDK zijn verbinding en verbindt hij meteen opnieuw als die dood is (zie [herverbinden](../sdk/realtime-client.md#herverbinden)). Elke nieuwe verbinding hoort de rust opnieuw, één keer. De eerste snapshot zegt dat hij aan de beurt is, het spel roept `attention()` aan en het scherm licht op. Blijft een speler weg, laat de host hem dan na een tijdje overslaan, zoals het sjabloon `beurten` doet na 30 seconden offline (zie [voorbeelden](../game-bouwen/voorbeelden.md)).

## Oudere engines en spellen

- Een spel dat `attention` nooit aanroept, merkt niets. De kamerpagina houdt het scherm aan zoals altijd.
- Een engine van vóór 0.11 kent het bericht niet. Zijn kamerpagina dimt niet en zijn server stuurt alles. De SDK houdt de foutmelding van die server voor zich, `client.awake` blijft `true` en het event `attention` met `awake: false` komt niet; het spel werkt gewoon.
- Schrijf je zelf een websocketclient, zie dan [het websocketprotocol](../api/websocket.md#rust).

## In `me dev`

`me dev` doet hetzelfde als de engine. De stoelen in het overzicht dimmen, een tik kijkt mee, en bij een rustende stoel staat een ring in plaats van een stip naast de naam: bij een speler, en bij het scherm als een spel dat laat rusten. De host krijgt nooit een ring, want zijn verbinding rust nooit. De stoelen van `me dev` houden het scherm niet aan, dus een laptop met het overzicht open mag gewoon slapen.

## Verder lezen

- [De websocketclient](../sdk/realtime-client.md#rust): `attention()` en `awake`
- [Events en fouten](../sdk/events-en-fouten.md#events): het event `attention`
- [Realtime](realtime.md): wat events en waarden zijn
- [Het websocketprotocol](../api/websocket.md#rust): het bericht `attention`
