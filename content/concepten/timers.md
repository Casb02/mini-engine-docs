---
title: Timers en de klok van de server
nav_title: Timers
description: Sinds 0.10 bewaakt de server de deadlines van een eigen spel. Elke telefoon en de tv tellen af op één klok, en de host hoort het als de tijd op is, ook als zijn tabblad hapert. Zetten, aftellen, afgaan, grenzen en hoe nauwkeurig de klok is.
section: SDK
group: Concepten
order: 7
toc_depth: 3
---

# Timers en de klok van de server

Sinds Mini Engine 0.10 kan de host van een eigen spel (`runtime: "host"`) een timer zetten die de server bewaakt. Twintig seconden om een vraag te beantwoorden, een minuut voor een beurt, of een zet die twee dagen mag duren. De server zet de deadline in de snapshot, zodat elke telefoon en de tv naar hetzelfde moment aftellen. Is de tijd op, dan meldt hij dat aan de host.

Een timer hoort bij de kamer, niet bij een verbinding. Hij loopt door als het tabblad van de host hapert, slaapt of herlaadt. Wat er gebeurt als de tijd op is, beslist de host: de server verandert zelf niets aan de spelstand.

## Waarom niet gewoon `setTimeout`?

Zonder timers houdt een spel de tijd zelf bij, met een `setTimeout` in het hosttabblad en `Date.now()` op elk apparaat. Dat gaat op twee plekken mis.

- **Klokken lopen niet gelijk.** De klok van een telefoon kan seconden voor of achter lopen op die van de tv. Telt elk apparaat af op zijn eigen klok, dan ziet de ene speler nog vijf seconden en de andere al nul. Met de deadline in servertijd en `client.clock` tellen ze allemaal naar hetzelfde moment af.
- **De host mag haperen.** Een `setTimeout` is weg als de host de pagina herlaadt, en een browser kan timers in een tabblad op de achtergrond afremmen. Een timer op de server loopt gewoon door. De host hoort het als hij terug is, ook na een herstart van de server.

## Zo werkt het

1. De host zet een timer met een id, een duur in milliseconden en eventueel wat data.
2. De server rekent de deadline uit: het moment waarop hij de opdracht verwerkt, plus de duur. Hij slaat die op met de kamer en stuurt iedereen een nieuwe snapshot, met de timer onder `timers`.
3. Elke pagina telt af met `client.clock`, de klok van de server op dat apparaat.
4. Op de deadline zet de server `fired: true` en stuurt hij iedereen de nieuwe snapshot. Direct daarna krijgt alleen de host het event `timer`. De SDK bevestigt dat zelf aan de server.
5. De host sluit de vraag of de beurt af en publiceert de nieuwe spelstand, zoals bij elke andere stap.

## Een timer zetten

Alleen de host zet en wist timers, met `client.timers`:

```js
await client.timers.set('answer', 20_000, { question: 3 }); // 20 seconden
await client.timers.clear('answer');
```

- `set(id, ms, data?)` zet een timer die `ms` milliseconden na aankomst op de server afloopt. Bestaat de id al, dan vervangt de nieuwe timer de oude: de nieuwe deadline geldt en hij loopt weer, ook als hij al was afgegaan.
- `clear(id)` wist een timer, lopend of afgelopen. Een onbekende id verandert niets en krijgt toch een bevestiging.
- Net als bij andere opdrachten komt de nieuwe snapshot vóór de bevestiging. Na `await client.timers.set(…)` staat de timer dus al in `client.room.timers`.
- Een speler of het scherm krijgt `forbidden`. Ook de host van een ingebouwd spel krijgt `forbidden`: Common Dice houdt zelf de tijd bij.

Timers verhogen de `version` nooit, ook niet als ze afgaan. Ze botsen dus niet met de `expected_version` van een `setState`. Ze leveren wel snapshots op, dus filter snapshots niet op versie; zie [state en versies](state-en-versies.md#niet-elke-snapshot-heeft-een-nieuwe-versie).

Zet de timer in dezelfde [wachtrij](../game-bouwen/browserhost.md#een-wijziging-tegelijk) als je andere hoststappen. Zet eerst de timer, en publiceer daarna pas de spelstand die de vraag opent:

```js
function ask(question) {
  return enqueue(async () => {
    await client.timers.set('answer', 20_000, { question });
    await client.setState({
      expected_version: client.room.version,
      public_state: { phase: 'answering', question, answers: {} },
    });
  });
}
```

Herlaadt of crasht de host tussen die twee stappen, dan staat er alleen een timer voor een vraag die nog niet open is. Die doet niets, omdat `data` zegt bij welke vraag hij hoort; zie [bij welke vraag hoort de timer?](#bij-welke-vraag-hoort-de-timer) Andersom zou er een open vraag zonder timer kunnen blijven staan.

## Aftellen op elk scherm

Elke rol ziet de timers van de kamer in de snapshot, per id:

```json
"timers": { "answer": { "deadline": 1792656439123, "data": { "question": 3 }, "fired": false } }
```

| Veld | Betekenis |
| --- | --- |
| `deadline` | Wanneer de timer afloopt, in servertijd: milliseconden sinds de Unix-epoch, net als `ts` bij [realtime](realtime.md#afzender-en-tijd) |
| `data` | Wat de host meegaf, of `null`. Iedere rol ziet het, dus zet er geen geheimen in |
| `fired` | `true` zodra de deadline op de server voorbij is. Een afgelopen timer blijft zo staan tot de host hem wist of vervangt, of tot er een nieuwe lobby begint |

Heeft de kamer geen timers, dan ontbreekt het veld `timers` helemaal. Schrijf dus `room.timers?.answer`.

Tel af met `client.clock.remaining(deadline)`, niet met `Date.now()`. Dat geeft de milliseconden tot de deadline op de klok van de server, en nooit minder dan 0. `client.timers.remaining('answer')` doet hetzelfde met de timer uit de laatste snapshot, en geeft `undefined` als die er niet is.

Op de spelerspagina en het scherm, bijvoorbeeld:

```js
const countdown = document.querySelector('#countdown');
let frame = 0;

function drawCountdown() {
  const room = client.room;
  const game = room?.public_state;
  const timer = room?.timers?.answer;
  const live = game?.phase === 'answering' && timer?.data?.question === game.question ? timer : null;
  countdown.textContent = live ? String(Math.ceil(client.clock.remaining(live.deadline) / 1000)) : '';
  frame = live && !live.fired ? requestAnimationFrame(drawCountdown) : 0;
}

client.on('snapshot', () => {
  if (!frame) drawCountdown();
});
```

De lus draait alleen zolang er een timer van de open vraag loopt, dus een tabblad zonder aftelling doet niets. Toon je alleen hele seconden, dan is een `setInterval` van 250 milliseconden ook genoeg. Een balk die soepel krimpt, teken je met `requestAnimationFrame`.

## Als de tijd op is

### Het event `timer`

Op de deadline krijgt de host het event `timer`, met `{ id, deadline, data }`. Het komt direct na de snapshot waarin de timer `fired: true` heeft. De server stuurt het binnen enkele milliseconden na de deadline.

De server levert het event **minstens één keer**. Hij stuurt het bij het afgaan, en daarna opnieuw na de eerste snapshot van elke nieuwe verbinding van de host, tot de host het bevestigt. Zo gaat het niet verloren als het hosttabblad bevroren is, als de verbinding half open hangt (dat merkt de server pas na 45 seconden), als de host achterloopt of zijn sessie vervangen wordt, of als de server afsluit. Ook na een herstart van de server komt het nog.

De SDK bevestigt het event zelf, direct nadat je handlers het kregen. Op één pagina krijg je elk event, per id en deadline, hoogstens één keer. Herlaadt de host voordat de bevestiging aankwam, dan kan het na het herladen nog eens komen. Maak de stap die erop volgt daarom idempotent.

### De snapshot is de bron

De bevestiging gaat direct na je handler weg, niet pas als je stap klaar is, en ze staat niet in de snapshot. `fired: true` staat er wel, tot de host de timer wist of vervangt. Laat de host daarom dezelfde stap doen bij het event `timer` en bij elke snapshot. Die stap kijkt of de timer van de open vraag is afgegaan, en sluit de vraag dan af. Zodra hij publiceert, verandert de fase, dus een tweede keer doet niets: de stap is idempotent. Staat er een open vraag zonder haar timer, dan zet de stap die opnieuw.

Op de hostpagina:

```js
function timerOf(room) {
  const game = room.public_state;
  const timer = room.timers?.answer;
  return timer?.data?.question === game?.question ? timer : null;
}

async function followTimer() {
  const room = client.room;
  if (!room || room.status !== 'running' || room.public_state?.phase !== 'answering') return;
  const timer = timerOf(room);
  if (!timer) {
    // Een open vraag zonder haar timer: zet hem opnieuw.
    await client.timers.set('answer', 20_000, { question: room.public_state.question });
  } else if (timer.fired) {
    await client.setState({
      expected_version: room.version,
      public_state: { ...room.public_state, phase: 'reveal' },
    });
  }
}

client.on('timer', () => enqueue(followTimer));
client.on('snapshot', () => enqueue(followTimer));
```

Liep de timer af terwijl de host herlaadde, dan heeft zijn eerste snapshot al `fired: true` en gaat hij zo vanzelf verder, ook als het event later nog eens komt. Een timer die opnieuw gezet wordt, begint weer met de volle tijd. Publiceer zoals altijd de volledige spelstand; dit voorbeeld heeft alleen `public_state`.

Heeft iedereen geantwoord voordat de tijd op is, ga dan meteen verder en wis de timer in dezelfde stap van de wachtrij:

```js
// In de stap die het laatste antwoord verwerkt:
await client.setState({ expected_version: room.version, public_state: { ...game, phase: 'reveal' } });
await client.timers.clear('answer');
```

## Bij welke vraag hoort de timer?

Geef in `data` mee bij welke vraag, beurt of ronde een timer hoort, en controleer dat bij het afgaan en bij het aftellen, zoals hierboven met `question`. Zo doet een timer die bij een andere vraag hoort niets. Denk aan de timer die de host al zette voor een vraag die nog niet open is, of aan de afgelopen timer van de vorige vraag, die met `fired: true` blijft staan. Zonder die controle zou de nieuwe vraag meteen dicht kunnen gaan.

`data` is hoogstens 256 bytes en iedere rol ziet het. Een vraagnummer of een beurt-id past ruim; het antwoord hoort er niet in.

## Grenzen

| Grens | Waarde | Fout |
| --- | --- | --- |
| Wie | De host van een eigen spel (`runtime: "host"`) | `403 forbidden` |
| `id` | 1 tot 64 tekens: letters, cijfers, `_`, `.`, `:` of `-` | `400 invalid_request` |
| `ms` | Een heel getal van 1000 tot 604800000 (1 seconde tot 7 dagen). Een kamer zonder activiteit leeft hoogstens 72 uur, dus een langere timer gaat alleen af in een kamer die in gebruik blijft | `400 invalid_request` |
| `data` | Hoogstens 256 bytes als JSON | `400 invalid_request` |
| Timers per kamer | 16, afgelopen timers meegeteld | `409 timer_limit` |

Is de kamer vol en zet de host een nieuwe id, dan maakt de afgelopen timer plaats die het eerst afliep, maar alleen als de host hem al bevestigde. Een afgelopen timer die de host nog niet bevestigde, blijft altijd staan. Is er geen bevestigde afgelopen timer, dan faalt de opdracht met `timer_limit`. Een bestaande id opnieuw zetten kan altijd. Gebruik dus liever een vaste id per soort timer, zoals `answer` of `turn`, dan een nieuwe id per vraag, en wis timers die je niet meer nodig hebt.

De SDK rondt `ms` af op hele milliseconden. Over de websocket geeft een opdracht van de verkeerde vorm, zoals een `ms` die geen heel getal is, `invalid_request`. `set` en `clear` tellen mee voor het gewone budget van 240 opdrachten per seconde van de host. Alle grenzen staan ook bij [grenzen](../sdk/grenzen.md#timers).

## Rondes, herladen en herstart

- **De host herlaadt of valt weg.** Zijn timers lopen door. `client.realtime.reset()` raakt ze niet; dat wist alleen realtimewaarden.
- **Een nieuw spel.** Terug naar de lobby (`lifecycle('lobby')`) wist alle timers. `running` en `finished` laten ze staan, zodat bijvoorbeeld *over 30 seconden terug naar de lobby* kan.
- **Een herstart van de server.** Deadlines zijn absolute servertijd en worden met de kamer opgeslagen. Na een herstart lopen ze verder. Tijdens het afsluiten gaat geen timer af. Een timer die tijdens de herstart afliep, gaat direct na het laden af.
- **Lange beurten.** Een lopende timer telt als activiteit, maar hoogstens 72 uur. Een kamer verloopt twaalf uur na haar laatste activiteit, of twaalf uur na de deadline van haar laatste timer als dat later is, maar nooit later dan 72 uur na haar laatste activiteit. Activiteit is elke opdracht en elke verbinding die openstaat. Een beurt van een dag kan dus, ook als alle telefoons op slot liggen. Een beurt van meer dan drie dagen zonder dat iemand de kamer opent, kan niet.
- **Een volle server.** Zit de server vol, dan maakt voor een nieuwe kamer eerst een kamer plaats die alleen nog door een timer leeft: twaalf uur of langer zonder activiteit, de langst stille eerst. Haar verbindingen krijgen `room_expired`. Wordt een kamer verwijderd of verloopt ze, dan zijn haar timers ook weg.
- **Spelleidermodi.** Timers werken hetzelfde bij `moderator`, `playing` en `tv`.

## De klok van de server

`client.clock` is de klok van de server op dit apparaat. Host, spelers en scherm gebruiken hem allemaal.

| Lid | Betekenis |
| --- | --- |
| `now()` | Servertijd in milliseconden sinds de Unix-epoch |
| `remaining(deadline)` | Milliseconden tot een servertijd zoals `deadline`; nooit minder dan 0 |
| `offset` | De klok van de server min die van dit apparaat, in milliseconden; 0 vóór de eerste meting |
| `rtt` | De rondetijd van de meting die de klok gebruikt, in milliseconden; `null` vóór de eerste meting |
| `synced` | Of er al een meting is |

Sinds 0.10 heeft de bevestiging van een `ping` de servertijd, `ts`; zie [het websocketprotocol](../api/websocket.md#de-klok-van-de-server). De SDK stuurt een ping, meet hoe lang het duurt tot de bevestiging terug is (`rtt`), en rekent `offset = ts − (verstuurd + rtt / 2)`. Dat doet hij vijf keer direct na elke verbinding, en daarna eens per 30 seconden. Van de laatste acht metingen van die verbinding telt die met de laagste `rtt`.

- **Een kleine correctie telt niet.** De SDK rekent op de monotone klok van het apparaat, die alleen vooruit telt. Zet de telefoon zijn klok een fractie gelijk, dan verschuift `clock.now()` niet.
- **Een apparaat dat sliep.** Tijdens slaap kan de monotone klok stilstaan terwijl de gewone klok doorloopt. Lopen die twee sinds de beste meting meer dan een seconde uiteen, dan volgt `clock.now()` de gewone klok en meet de SDK direct opnieuw, net als wanneer de pagina weer zichtbaar wordt (`visibilitychange`, `pageshow`). Verzet iemand de tijd met meer dan een seconde, dan klopt de klok dus pas weer na die nieuwe meting, een rondetijd later.
- **Een meting die niet klopt.** Strookt een nieuwe meting niet met de beste, dan begint de SDK opnieuw met die meting. Een ping die langer dan vijf seconden duurt, telt niet.
- **Pas als het nodig is.** De klok meet pas zodra je spel hem leest, of zodra een snapshot een timer heeft. Een spel zonder timers dat de klok niet leest, stuurt geen extra pings.
- **Vóór de eerste meting** is `now()` gewoon `Date.now()` en `synced` `false`. Tegen een server ouder dan 0.10 blijft dat zo, want daar heeft de bevestiging geen `ts`.
- **Klokpings zijn stil.** Ze staan niet in `client.pending`, en een mislukte klokping geeft geen event `error`. Ze tellen wel mee voor het budget van opdrachten.

### Hoe nauwkeurig

De fout is hoogstens de helft van de `rtt` van de meting, dus `client.clock.rtt / 2`. Op wifi of 4G is dat meestal 5 tot 50 milliseconden; met `me dev` op je eigen computer minder dan een milliseconde. Voor een aftelling in seconden is dat ruim genoeg.

Wil je weten wie het eerst drukte, gebruik dan [realtime](realtime.md#afzender-en-tijd). Daar zet de server zelf een `ts` op elk bericht, op dezelfde klok als `deadline`. Een timer is voor *de tijd is op*.

## Testen met `me dev`

Sinds CLI 0.10.0 kent [`me dev`](../publiceren/cli.md#me-dev) timers en de `ts` bij een ping, met dezelfde regels als de server: hoogstens 16 timers van 1 seconde tot 7 dagen, en het event opnieuw tot de host het bevestigt. Loopt een timer af, dan staat in de terminal *Timer answer liep af.* Was de spelleider op dat moment niet verbonden, dan staat erbij dat hij de melding krijgt als hij terug is. `me dev` houdt alles in het geheugen, dus na een herstart van `me dev` zijn ook de timers weg.

## Verder lezen

- De methoden staan bij [de websocketclient](../sdk/realtime-client.md#timers-en-klok): `client.timers`, `client.clock` en het event `timer`.
- Wat er over de lijn gaat, staat bij [het websocketprotocol](../api/websocket.md#timers) en bij [de kamerroutes](../api/kamers.md#timers).
- Hoe je hoststappen in een wachtrij zet: [de browserhost schrijven](../game-bouwen/browserhost.md#een-wijziging-tegelijk).
