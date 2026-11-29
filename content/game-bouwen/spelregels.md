---
title: Spelregels als functie
nav_title: Spelregels als functie
description: Schrijf de regels van een eigen spel als één definitie met defineGame, laat de SDK met runGame de scheidsrechter zijn en test de regels met testGame, zonder server.
section: SDK
group: Een game bouwen
order: 4
toc_depth: 3
---

# Spelregels als functie

Sinds SDK 0.8.0, die Mini Engine 0.10 serveert, kun je de regels van een eigen spel schrijven als één definitie: per zet een functie die van de oude stand de nieuwe maakt. De SDK doet de rest van de [browserhost](browserhost.md): acties ontvangen, de regel toepassen, de stand verdelen over `public_state`, `host_state` en `player_states`, publiceren met `expected_version`, een conflict opnieuw proberen, de klok bijhouden en na het herladen van de host verder spelen. De regels test je met gewone unit-tests, zonder Mini Engine.

Het startsjabloon `quiz-regels` is de quiz in deze vorm:

```sh
me init quizavond --template quiz-regels
```

Spelpagina's laden de SDK die de server serveert. Een spel met `runGame` heeft dus een server met Mini Engine 0.10 of nieuwer nodig; op een oudere server laden de pagina's niet. `me game upload` en `me doctor` waarschuwen daarvoor. `me dev` heeft de nieuwe SDK al.

De hostlus zelf schrijven, zoals op [de browserhost schrijven](browserhost.md), kan nog steeds. Spelregels als functie passen bij spellen die verlopen in zetten en tijd: stemmen, quizzen, beurten, kaarten. Een spel dat beslist op een stroom van [realtime](../concepten/realtime.md)-berichten, zoals een buzzer of posities, en een spel met een eigen stand in de lobby, schrijf je nog met de hand.

## De definitie

De regels staan in `assets/logic.js`, als één object. Het bestand importeert niets, zodat Node het in een test kan laden:

```js
/** @import { GameDefinition } from '/sdk/mini-engine.js' */
/** @typedef {{ prompt: string }} Settings */
/** @typedef {{ open: boolean, votes: Record<string, boolean>, deadline: number }} State */

/** @type {GameDefinition<State, Settings>} */
export default {
  setup: ctx => ({ open: true, votes: {}, deadline: ctx.timer('sluit', 60_000) }),

  actions: {
    stem(state, data, ctx) {
      if (!state.open) return ctx.reject('gesloten');
      if (typeof data.ja !== 'boolean') return ctx.reject('ongeldig');
      state.votes[ctx.actor] = data.ja;
      if (ctx.players.every(player => player.id in state.votes)) sluit(state, ctx);
    },
  },

  commands: {
    sluitNu: (state, _data, ctx) => sluit(state, ctx),
  },

  on: {
    timer: (state, timer, ctx) => sluit(state, ctx),
    leave: (state, ctx) => { delete state.votes[ctx.actor]; },
  },

  view: {
    public: state => ({ open: state.open, gestemd: Object.keys(state.votes).length, deadline: state.deadline, uitslag: state.open ? null : state.votes }),
    player: (state, playerId) => (playerId in state.votes ? { ja: state.votes[playerId] } : undefined),
  },
};

function sluit(state, ctx) {
  state.open = false;
  ctx.clearTimer('sluit');
  ctx.finish();
}
```

| Onderdeel | Wanneer | Wat het doet |
| --- | --- | --- |
| `setup(ctx)` | De kamer loopt en heeft nog geen stand: na *Start het spel*. | Geeft de eerste stand terug. Weigert `setup`, of gooit hij een fout, dan gaat de kamer meteen naar `finished` en hoort de hostpagina waarom; een fout gaat ook naar `onError`. |
| `actions` | Een speler stuurt `client.action(naam, data)`, of de host doet zijn eigen zet. | Eén functie per actienaam. `ctx.actor` is de stoel die de zet doet. |
| `commands` | Een knop op de hostpagina. | Zoals `actions`, maar spelers kunnen ze niet sturen. |
| `on.timer` | Een timer uit `ctx.timer` loopt af. | Krijgt `{ id, data }` van die timer. |
| `on.sealed` | Een envelop uit `ctx.seal` ging open (sinds 0.11). | Krijgt `{ id, data, reason, error?, entries, players, missing }`; `reason: 'failed'` als de server de start weigerde. Eén keer per envelop, ook als de host net herlaadde. |
| `on.join`, `on.leave` | Iemand schuift aan (laat aansluiten) of vertrekt terwijl het spel loopt. | `ctx.actor` is die speler. |
| `on.settings` | De instellingen veranderen terwijl het spel loopt. | |
| `view.public` | Bij elke publicatie. | Wordt `public_state`. Verplicht: zonder `view.public` weigert `defineGame` de definitie, zodat niets per ongeluk openbaar wordt. Mag alles openbaar, schrijf dan `public: state => state`. |
| `view.player` | Bij elke publicatie, voor elke speler in de kamer. | Wordt `player_states[id]`; `undefined` geeft die speler niets. |
| `gameData(raw, { set })` | Eén keer, op de hostpagina. | Controleert `data.json` of de [eigen set](../concepten/eigen-sets.md) van de kamer. Het resultaat is `ctx.gameData`. Zonder `gameData` laadt de SDK niets. |

### Een regel

Een regel krijgt een kopie van de stand, de data van de zet en `ctx`. Pas de kopie aan en geef niets terug, of geef een nieuwe stand terug; allebei mag. De echte stand verandert pas als de stap gepubliceerd is. Weigert de regel, of gaat er iets mis, dan blijft alles zoals het was.

Gooit een regel zelf een fout, dan weigert `runGame` de zet met `error` en meldt het de fout één keer bij `onError`. Gooit een hook (`on.leave`, `on.timer` …) een fout, dan wordt die hook teruggedraaid en gemeld, en gaat het spel door: de vertrokken speler, de nieuwe instellingen of de afgelopen timer zijn toch verwerkt, dus de hook draait niet steeds opnieuw.

De stand, de weergaven en de data van een zet zijn JSON: gewone objecten, lijsten, tekst, eindige getallen, `true`, `false` en `null`. De sleutels van objecten staan na elke stap op alfabet, zodat een regel ze in dezelfde volgorde ziet, ook na het herladen van de host.

`data` is altijd een object; stuurt een speler iets anders, dan komt er `{}` aan. Data die dieper dan 64 lagen gaat, weigert de SDK met `invalid_data`. Controleer elk veld: de data komt van de telefoon van een speler.

### Weergaven

Een weergave moet elke stand aankunnen, ook vlak nadat iemand vertrok. `ctx.players` heeft die speler dan niet meer, terwijl de stand hem nog kan noemen: wie aan de beurt is, wie al antwoordde. Zoek een speler dus op met een uitweg: `ctx.players.find(…)?.name ?? '…'`.

Gooit een weergave toch een fout, dan stopt het spel niet. Die laag houdt wat er al gepubliceerd was, zodat er niets nieuws uitlekt, de stand gaat door en `onError` hoort het één keer. `testGame` berekent na elke stap alle weergaven voor elke speler, zodat zo'n fout al in je test opvalt.

### Weigeren

```js
if (state.turn !== ctx.actor) return ctx.reject('niet_jouw_beurt');
```

`ctx.reject(reden, details)` gooit een `GameRejection`. Er verandert niets, en alleen de speler die de zet deed, hoort de reden: de host stuurt `{ action, reason, details }` over [realtime](../concepten/realtime.md) naar die ene speler. Op de pagina van die speler komt het binnen bij `game.onReject`. Zet `return` ervoor, dan weet ook je editor dat de regel daar stopt. Zet `ctx.reject` nooit in een `try`/`catch`: de `catch` vangt de weigering, en de zet telt dan toch.

De reden is hoogstens 64 tekens; past het bericht met `details` niet in de 2 KiB van een realtime-bericht, dan laat de host `details` weg.

Een realtime-bericht kan verloren gaan. De stand blijft de waarheid: een geweigerde zet staat er gewoon niet in.

### Wat ctx weet en kan

| Lid | Wat |
| --- | --- |
| `actor` | De stoel van deze zet; `null` in `setup`, bij een timer en bij een gewijzigde instelling. |
| `players`, `hostPlayerId` | De spelers in de kamer, ook de maker als die meespeelt, en diens stoel. |
| `settings`, `gameData`, `set` | De instellingen, de gecontroleerde speldata en de eigen set van de kamer. |
| `now` | De tijd van deze stap, in milliseconden: de klok van de host op het moment dat de stap draait. Een timer kan dus te laat zijn, als de host weg was. Gebruik nooit `Date.now()` of `new Date()` in een regel. |
| `random()`, `shuffle(lijst)` | Toeval uit een vaste reeks. De stand van die reeks staat in `host_state`, dus een herladen host trekt dezelfde getallen. Gebruik nooit `Math.random()` in een regel. |
| `reject(reden, details)` | Weigert de zet. |
| `timer(id, ms, data)`, `clearTimer(id)` | Zet een timer, of zet hem opnieuw. `timer` geeft het tijdstip terug waarop hij afloopt, voor een aftelklok in de stand. |
| `award(speler, achievement)` | Kent een [achievement](../concepten/achievements.md) toe zodra de stap gepubliceerd is. Gasten slaat de SDK over. |
| `finish()` | Rondt het spel af (`lifecycle('finished')`) zodra de stap gepubliceerd is. |
| `seal(id, opties)`, `reveal(id)` | Sinds 0.11. Begint een [verzegelde envelop](../concepten/enveloppen.md) zodra de stap gepubliceerd is, of opent hem eerder. De spelers leveren in met `game.submit`; `on.sealed` krijgt alles als hij opengaat. Opties: `players` (alleen stoelen uit `ctx.players`), `ms`, `data`, `reveal`, `once` en `max_bytes`. Met 8 stoelen of meer en het standaardaandeel van 8192 bytes houdt één dichte envelop de hele kamer vast: een tweede kan pas beginnen als de eerste open is en gewist. Heb je er twee tegelijk nodig, vraag dan met `max_bytes` om minder, zoals `{ max_bytes: 2048 }` en `{ max_bytes: 64 }`. |

## De pagina's

Op elke pagina start je de definitie met `runGame`:

```js
import { runGame } from '/sdk/mini-engine.js';
import regels from './logic.js';

const game = runGame(client, regels, { onError: toonFout });
game.onReject(({ reason }) => toonFout(new Error(teksten[reason] ?? reason)));

jaKnop.onclick = () => game.act('stem', { ja: true });
sluitKnop.onclick = () => game.command('sluitNu');
```

- **Op de hostpagina** is `runGame` de scheidsrechter. Alle acties, de zetten van de host zelf, de knoppen, de timers en nieuwe snapshots gaan één voor één door één wachtrij, en elke stap leest de nieuwste snapshot.
- **`game.act(naam, data)`** werkt op elke pagina hetzelfde. Een speler stuurt een actie; de belofte is klaar zodra de actie in de wachtrij van de host staat. Speelt de maker mee, dan voert de hostpagina de zet zelf uit voor zijn eigen stoel; de host kan immers geen acties sturen.
- **`game.command(naam, data)`** werkt alleen op de hostpagina.
- **`game.submit(id, waarde)`** levert in voor een envelop uit `ctx.seal`, op elke pagina met een stoel, ook die van een meespelende maker. De inzending gaat naar de server, niet naar de host, dus niemand ziet haar voordat de envelop opengaat. Gebruik dit voor bluf, stemmen en gokken in plaats van `game.act`.
- **`game.privateState()`** is wat deze stoel van zichzelf mag zien: de `private_state` van een speler, of bij een meespelende maker diens eigen deel van `player_states`.
- **`game.state`** is op de hostpagina een bevroren kopie van de hele stand.
- **`onError`** krijgt wat geen weigering is: een fout in een regel (de speler hoort dan `error`), een publicatie die blijft mislukken (`failed`) of een stand boven 64 KiB.

Roep naast `runGame` zelf geen `setState` aan: `runGame` beheert `public_state`, `host_state` en `player_states`. *Start het spel* en *Nieuw spel* met `lifecycle` mogen gewoon.

## Wat runGame voor je doet

- **Verdelen.** `view.public` wordt `public_state`, `view.player` per speler `player_states`, alleen voor spelers die nu in de kamer zitten. Een vertrokken speler laat `setState` dus niet mislukken.
- **`host_state`** is van de SDK: `{ me: 1, state, rng, seq, token, seats, settings, timers, effects }`, en `sealed` zolang het spel op een envelop wacht. Daarin staat de hele stand, plus de toevalsreeks, de timers, wie er meedeed en wat er na de laatste stap nog moest gebeuren. Het openbare deel telt dus ongeveer twee keer mee voor de grens van 64 KiB. Zet grote vaste inhoud in `data.json`; die komt via `ctx.gameData` en staat niet in de stand. Ook de diepte telt. De server staat 64 niveaus per laag toe, en `host_state` bewaart de stand één niveau dieper, de data van een timer drie en de `data` van `ctx.seal` vier. Een stand mag dus hoogstens 63 niveaus diep zijn, timerdata 61, envelopdata 60 en een weergave 64. Dieper is een fout in de regel, net als een stand die geen JSON is, dus de server weigert nooit wat `runGame` publiceert. Een inzending mag 64 niveaus diep zijn, zoals de server toestaat.
- **Conflicten.** Krijgt `setState` `version_conflict`, vertrok er net een speler (`invalid_request`), of is het onzeker of hij aankwam (`disconnected`, `not_connected`, `request_timeout`, of `closed` als de pagina even weg was), dan wacht `runGame` op een nieuwere snapshot en voert de stap daarop opnieuw uit, hoogstens drie keer. Elke publicatie heeft een eigen `token`: kwam een eerdere publicatie van de stap toch aan, dan telt die, en geen zet telt twee keer.
- **Achievements en afronden.** `ctx.award` en `ctx.finish` staan in `host_state` bij de stap die ze vroeg, en lopen zodra die gepubliceerd is. Viel de verbinding weg of herlaadt de host, dan doet een volgende pagina ze opnieuw zolang de kamer loopt. Een achievement twee keer toekennen kan geen kwaad: de server antwoordt `already_earned` en meldt het maar één keer.
- **Herladen.** Een herladen hostpagina gaat verder uit `host_state`: dezelfde stand, dezelfde toevalsreeks en dezelfde timers. Een timer die intussen afliep, gaat meteen af. Dat geldt ook als je `runGame` pas start na de eerste snapshot.
- **Enveloppen.** Na elke publicatie begint `runGame` de enveloppen waar de stand om vraagt, met een `key`, zodat een herladen hostpagina een envelop niet opnieuw leeg begint. Gaat een envelop open, dan draait `on.sealed` bij de volgende stap, vanuit de snapshot, en daarna wist `runGame` de envelop. Weigert de server de start voorgoed, dan hoort `onError` het en krijgt `on.sealed` `reason: 'failed'`; vertrokken alle spelers al voordat hij begon, dan gaat hij open zonder inzendingen. Tot dan staat de envelop in `host_state`, onder `sealed`. Op een server van vóór 0.11 lukt dat niet, en hoort `onError` het.
- **Timers** lopen op de klok van de host, met `setTimeout`, en worden na elke publicatie opnieuw gezet. Is het tabblad van de host dicht, aan het herladen of door de browser op de achtergrond gezet, dan staan ze stil; een aftelklok op de telefoons loopt wel door. Zodra de host terug is, gaan de verlopen timers af.
- **Wat verloren gaat.** Acties die in de wachtrij van een hosttabblad staan dat herlaadt, zijn weg. De speler stuurt ze opnieuw; de knop is na een nieuwe snapshot weer te gebruiken.

De sjabloonpagina `room.js` toont elke fout van de client, ook `version_conflict` en `invalid_request` die `runGame` zelf oplost. Het sjabloon `quiz-regels` haalt die op de hostpagina weer weg.

## Testen zonder server

`testGame` speelt dezelfde regels in een test, met een nepklok en een vaste toevalsreeks. Het staat niet in de SDK die de server aan elke pagina geeft (`/sdk/mini-engine.js`), maar sinds SDK 0.9 in de test-entry: `@casb02/mini-engine-sdk/test`, of in Node ook gewoon `@casb02/mini-engine-sdk`. Het sjabloon `quiz-regels` zet een kopie in `types/`, in vier bestanden: `mini-engine.js` en `mini-engine.d.ts` (wat de pagina's van de server krijgen), en `mini-engine-test.js` en `mini-engine-test.d.ts` (dat plus `testGame`, alleen voor de tests). Ze horen bij elkaar: `mini-engine-test.js` importeert `mini-engine.js`, en `mini-engine-test.d.ts` haalt types zoals `RoomSealed` uit `mini-engine.d.ts`. De tests importeren uit `mini-engine-test.js`. `me game upload` laat `types/` thuis.

Gebruik je het pakket zelf in TypeScript, kies dan `moduleResolution` `bundler`, `node16` of `nodenext`. Met `node10` vindt TypeScript `@casb02/mini-engine-sdk/test` niet: `node10` leest `exports` niet, en het pakket heeft geen `typesVersions`.

Maakte je het spel met een oudere CLI, dan blijft je kopie werken. Werk je hem bij, haal dan alle vier de bestanden opnieuw op terwijl `me dev` draait. Gebruik het adres achter `Overzicht:` dat `me dev` toont: de stoelen serveren net als de server alleen `mini-engine.js` en `mini-engine.d.ts`.

```sh
for f in mini-engine.js mini-engine.d.ts mini-engine-test.js mini-engine-test.d.ts; do curl -so types/$f http://127.0.0.1:3170/sdk/$f; done
```

Importeer `testGame` daarna in je tests uit `../types/mini-engine-test.js`. Importeert een spel van CLI 0.10 of 0.11 het nog uit `../types/mini-engine.js`, en werk je alleen `mini-engine.js` en `mini-engine.d.ts` bij, dan faalt elke test met `does not provide an export named 'testGame'`. Pas dan de import aan.

```js
import test from 'node:test';
import assert from 'node:assert/strict';
import { testGame } from '../types/mini-engine-test.js';
import regels from '../assets/logic.js';

test('iedereen stemt, dan sluit de stemming', () => {
  const game = testGame(regels, { players: ['dani', 'sander'], settings: { prompt: 'Nog een ronde?' }, seed: 1 });
  game.start();
  game.act('dani', 'stem', { ja: true });
  assert.throws(() => game.act('dani', 'stem', { ja: 'misschien' }), { reason: 'ongeldig' });
  assert.deepEqual(game.view('sander').private_state, null);   // sander ziet de stem van dani niet
  game.act('sander', 'stem', { ja: false });
  assert.equal(game.status, 'finished');
});

test('na een minuut sluit de klok de stemming', () => {
  const game = testGame(regels, { players: ['dani'], settings: { prompt: 'Pizza?' } });
  game.start();
  game.advance(60_000);
  assert.equal(game.state.open, false);
});
```

| Lid | Wat |
| --- | --- |
| `testGame(regels, opties)` | Opties: `players` (ids of spelers, standaard `p1` en `p2`), `hostPlayerId`, `settings`, `gameData`, `set`, `seed`, `now` (standaard 0) en `strict` (standaard aan). |
| `start()` | Voert `setup` uit, zoals bij *Start het spel*. |
| `act(speler, naam, data)`, `command(naam, data)` | Een zet of een knop. Een weigering gooit de `GameRejection`, met `reason` en `action`; een fout in de regel gooit die fout zelf, zodat je test hem laat zien. |
| `advance(ms)` | Zet de klok vooruit; timers gaan in volgorde af, en een envelop gaat open op zijn deadline, elk met `ctx.now` op hun eigen tijd. Met `advance(ms, { away: true })` was de host weg: de klok springt eerst vooruit, en de verlopen timers gaan daarna af met `ctx.now` op de nieuwe tijd, zoals bij `runGame`. |
| `join(speler)`, `leave(speler)`, `changeSettings(instellingen)` | Iemand schuift aan of vertrekt, of de instellingen veranderen. |
| `view(speler)` | Wat die speler ontvangt: `{ public_state, private_state }`. `view(null)` is het gedeelde scherm. |
| `update()` | Wat de host zou publiceren: `public_state`, `host_state` en `player_states`. |
| `submit(speler, id, waarde)`, `reveal(id)` | Sinds 0.11. Iemand levert in voor een envelop, of de host opent hem. Weigert de server het, dan gooit `submit` een `MiniEngineError` met dezelfde code. Levert de laatste in, dan gaat de envelop open en draait `on.sealed`. |
| `sealed` | De enveloppen zoals de host ze ziet. `view(speler).sealed` is wat die speler ziet. |
| `state`, `status`, `now`, `players`, `timers`, `awards` | De stand, `lobby`, `running` of `finished`, de klok, de spelers, de lopende timers en de toegekende achievements. |

Met `strict` gooien `Math.random()`, `Date.now()`, `Date()`, `new Date()` zonder tijd en `performance.now()` een fout in regels en weergaven, en moet elke stand JSON zijn en binnen 64 KiB passen. Zo vind je in een test wat online pas na het herladen van de host misgaat.

## Waarom zo

Een regel kent alleen de stand, de zet en `ctx`: geen netwerk, geen scherm, geen klok van het apparaat en geen `Math.random()`. Voor dezelfde invoer geeft hij dus altijd dezelfde uitkomst. Daardoor speelt een herladen host precies verder, speelt een test precies hetzelfde spel na, en bepaalt de SDK waar de tijd en de timers vandaan komen, zonder dat je regels daarvoor veranderen.
