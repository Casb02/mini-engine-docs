---
title: Verzegelde enveloppen
nav_title: Enveloppen
description: Sinds 0.11 houdt de server antwoorden vast tot iedereen heeft ingeleverd. Ook een spelleider die meespeelt, ziet niets vooraf. Voor bluf-, stem- en raadspellen. Beginnen, inleveren, opengaan, wie wat ziet, grenzen en defineGame.
section: SDK
group: Concepten
order: 7.5
toc_depth: 3
---

# Verzegelde enveloppen

Sinds Mini Engine 0.11 kan een eigen spel (`runtime: "host"`) antwoorden in een verzegelde envelop laten inleveren. De server houdt ze vast tot iedereen heeft ingeleverd, de tijd op is of de host de envelop opent. Tot dan ziet niemand een antwoord van een ander, ook de host niet. Zo zijn bluf-, stem- en raadspellen eerlijk, ook als de spelleider meespeelt.

## Waarom niet gewoon een actie?

Een [actie](acties.md) van een speler gaat naar de hostpagina. Bij [`playing`](spelleidermodi.md) is die pagina van een speler: de maker speelt mee. Stuurt iedereen zijn bluf, zijn stem of zijn gok als actie, dan komt alles eerst bij die ene speler binnen. Ook als het spel het niet toont, staat het in de ontwikkelaarstools van zijn browser.

Een envelop gaat niet langs de host. De spelers leveren rechtstreeks bij de server in. De server laat iedereen alleen zien wie al inleverde.

## Zo werkt het

1. De host begint een envelop met een id, en eventueel een deadline en wie er inlevert.
2. Iedereen die de envelop noemt, levert in met `client.sealed.submit`. De meespelende host ook, met zijn eigen stoel. Tot de envelop opengaat, mag je je inzending vervangen.
3. Elke pagina ziet in de snapshot wie inleverde, en zijn eigen inzending. Meer niet.
4. De envelop gaat open zodra de laatste inlevert, als de deadline verstrijkt, of als de host hem opent. De host krijgt dan alle inzendingen, en het event `sealed`.
5. De host laat zien wat het spel nodig heeft, zoals de antwoorden zonder namen, en speelt verder.

## Een envelop beginnen

Alleen de host begint, opent en wist enveloppen:

```js
await client.sealed.start('bluf', { ms: 60_000, data: { ronde: 2 } });
await client.sealed.reveal('bluf'); // nu openen, met wat erin zit
await client.sealed.clear('bluf');
```

| Optie | Betekenis |
| --- | --- |
| `players` | Wie inlevert: speler-id's, elk één keer. Standaard alle stoelen die nu in de kamer zitten, de eigen stoel van een meespelende host inbegrepen |
| `ms` | Na zoveel milliseconden gaat de envelop vanzelf open, op de klok van de server, net als een [timer](timers.md) |
| `data` | Wat bij de envelop hoort, zoals het rondenummer. Iedereen ziet het, dus zet er geen geheimen in |
| `reveal` | `'host'` (standaard): alleen de host krijgt de inzendingen. `'all'`: iedereen krijgt ze op hetzelfde moment |
| `once` | `true`: wie inleverde, kan dat niet meer veranderen |
| `key` | 1 tot 64 bytes. Begin je dezelfde envelop nog eens met dezelfde `key`, dan verandert er niets. Handig voor een hostpagina die herlaadt; `defineGame` doet dit zelf, met keys die met `me:` beginnen |
| `max_bytes` | Een kleiner aandeel per speler, 1 tot 8192 bytes, zodat er ruimte overblijft voor andere enveloppen; zie [ruimte per speler](#ruimte-per-speler) |

Begin je een envelop met een id die al bestaat, dan begint hij opnieuw, leeg. Een vaste id per fase, zoals `bluf` en `stem`, is dus genoeg voor elke ronde.

Bij `moderator` en `tv` heeft de host geen stoel. Hij levert dan niets in, maar ziet net zo min een antwoord voordat de envelop opengaat.

## Inleveren

Elke pagina met een stoel die de envelop noemt:

```js
await client.sealed.submit('bluf', 'Een giraf met hoogtevrees');
client.sealed.mine('bluf'); // je eigen inzending
```

Een inzending is elke JSON-waarde behalve `null`, tot het aandeel van jouw stoel (`max_bytes`, hoogstens 8 KiB) en hoogstens 64 niveaus diep: een tekst, een getal, een keuze of een klein object. Dezelfde inzending nog eens verandert niets. Elke poging telt mee voor de 20 per speler per envelop, ook een die de server weigert. De host hoeft niet verbonden te zijn: de server bewaart de inzending.

## Wie wat ziet

Elke rol ziet de enveloppen van de kamer in de snapshot, onder `sealed`:

```json
"sealed": { "bluf": { "status": "sealed", "players": ["p1", "p2", "p3"], "submitted": ["p2"], "max_bytes": 8192, "deadline": 1792656499123, "reveal": "host", "once": false, "data": { "ronde": 2 }, "key": null, "started_at": 1792656439123, "revealed_at": null, "reason": null, "mine": "Een giraf met hoogtevrees" } }
```

| Veld | Betekenis |
| --- | --- |
| `status` | `sealed` zolang hij inzamelt, `revealed` als hij open is |
| `players` | Wie inlevert |
| `submitted` | Wie al inleverde |
| `max_bytes` | Hoe groot de inzending van elke speler mag zijn, in bytes JSON |
| `deadline` | Wanneer hij vanzelf opengaat, in servertijd, of `null`. Tel af met `client.sealed.remaining('bluf')` |
| `mine` | Alleen voor wie inleverde: je eigen inzending |
| `entries` | Alleen als hij open is: alle inzendingen per speler-id. Bij `reveal: 'host'` alleen voor de host, bij `reveal: 'all'` voor iedereen |
| `reason` | Waarom hij openging: `complete` (iedereen leverde in), `deadline` of `host` |

| | Zolang hij dicht is | Als hij open is (`reveal: 'host'`) | Als hij open is (`reveal: 'all'`) |
| --- | --- | --- | --- |
| Host, ook als hij meespeelt | Wie inleverde, en zijn eigen inzending | Alles, met namen | Alles, met namen |
| Speler | Wie inleverde, en zijn eigen inzending | Wat de host publiceert | Alles, met namen |
| Scherm | Wie inleverde | Wat de host publiceert | Alles, met namen |

Gebruik `reveal: 'host'` als het spel de inzendingen anders wil laten zien: zonder namen, door elkaar, of alleen een telling. Gebruik `reveal: 'all'` als iedereen alles mag zien, zoals bij steen-papier-schaar of een open stemming.

Heeft de kamer geen enveloppen, dan ontbreekt het veld `sealed` helemaal. Schrijf dus `room.sealed?.bluf`.

Een eigen websocketclient die geen `features` noemt, krijgt bij elke wijziging een volledige snapshot, ook als zijn deel niet veranderde. Vervangt iemand zijn inzending, dan ziet zo'n client dus dát er iets gebeurde, en wanneer, maar niet wat of van wie. De SDK vraagt `dedupe`, en krijgt dan niets.

### Laat zien wat de host deed

Een meespelende host kan een envelop vroeg openen, hem opnieuw beginnen of spelers verwijderen. Dat raakt zijn medespelers. Toon het daarom op elk scherm, zodat het niet stil gebeurt: `reason: 'host'` zegt dat hij vroeg openging, een nieuwe `started_at` met een lege `submitted` dat hij opnieuw begon, en een kortere `players` dat er spelers weg zijn.

### Wat de envelop niet kan

Na het openen heeft de host alle inzendingen, met namen. Een meespelende host die zijn ontwikkelaarstools opent, kan dus zien wie wat schreef, ook als het spel de antwoorden zonder namen toont. Is dat voor jouw spel belangrijk, bied dan ook [`tv`](spelleidermodi.md) aan: dan speelt de tv als host en speelt niemand mee op dat apparaat.

## Als de envelop opengaat

### Het event `sealed`

Gaat een envelop open, dan krijgt de host eerst de snapshot met alle inzendingen, en daarna het event `sealed`:

```js
client.on('sealed', ({ id, entries, missing, reason, data }) => enqueue(() => toonAntwoorden(id, entries)));
```

`entries` zijn de inzendingen per speler-id, `missing` zijn de spelers die niets inleverden. Net als bij [timers](timers.md#het-event-timer) komt het event **minstens één keer**: de server stuurt het opnieuw bij elke nieuwe verbinding van de host, tot de SDK het bevestigt. De SDK doet dat zelf en geeft het per pagina één keer door.

### De snapshot is de bron

Herlaadt de host net nadat de envelop openging, dan kan het event nog eens komen, of al bevestigd zijn voordat de host iets deed. Laat de host daarom dezelfde stap doen bij het event `sealed` en bij elke snapshot. Die stap kijkt of de envelop van de huidige ronde open is, en gaat dan verder:

```js
async function verzamel() {
  const room = client.room;
  const spel = room?.public_state;
  const envelop = room?.sealed?.bluf;
  if (spel?.fase !== 'schrijven' || envelop?.status !== 'revealed' || envelop.data?.ronde !== spel.ronde) return;
  const antwoorden = husselen(Object.values(envelop.entries ?? {}).filter(tekst => typeof tekst === 'string'));
  await client.setState({ expected_version: room.version, public_state: { ...spel, fase: 'stemmen', antwoorden } });
}

client.on('sealed', () => enqueue(verzamel));
client.on('snapshot', () => enqueue(verzamel));
```

Controleer elke inzending zoals je actiedata controleert: er kan elke JSON-waarde tot `max_bytes` in zitten.

### Wis wat je verwerkte

Een open envelop blijft staan, met zijn inzendingen, tot de host hem wist of opnieuw begint, of tot er een nieuwe lobby begint. De server laat er nooit zelf een vallen, ook niet als de SDK hem al bevestigde: misschien heeft je spel hem nog niet verwerkt. Wis een verwerkte envelop daarom zelf, met `client.sealed.clear('bluf')`, of begin hem opnieuw voor de volgende ronde. Anders telt hij mee voor de 8 enveloppen per kamer en houdt hij zijn inzendingen vast van de ruimte van de kamer.

Vooral een envelop met `reveal: 'all'` wis je zodra het spel heeft gepubliceerd wat het ervan nodig heeft. Zolang hij open is, gaan zijn `entries` met elke projectie mee naar elke telefoon: in elke snapshot, en bij elke wijziging opnieuw.

Met `defineGame` doet de SDK dit zelf, zodra `on.sealed` de envelop verwerkte en die stap gepubliceerd is.

## Vertrekken en later aansluiten

- **Iemand vertrekt.** Vertrekt een speler of verwijdert de host hem terwijl de envelop dicht is, dan wacht de envelop niet meer op hem. Zijn inzending gaat mee. Heeft iedereen die overblijft ingeleverd, dan gaat de envelop open.
- **Iemand sluit later aan.** Wie later aansluit, doet niet mee met een envelop die al loopt. Begin een nieuwe als hij mee moet doen.
- **Iemand verliest de verbinding.** Die blijft erin, en zijn inzending blijft staan. Voor wie niet terugkomt, is er de deadline, of een knop voor de host die `client.sealed.reveal` aanroept.

## Met defineGame

Met [`defineGame`](../game-bouwen/spelregels.md) vraagt een regel om een envelop, en krijgt een hook de inzendingen:

```js
export default {
  setup: ctx => {
    ctx.seal('bluf', { ms: 90_000 });
    return { fase: 'schrijven', antwoorden: [], punten: {} };
  },
  commands: {
    stop: (state, _data, ctx) => ctx.reveal('bluf'),
  },
  on: {
    sealed(state, envelop, ctx) {
      state.antwoorden = ctx.shuffle(Object.entries(envelop.entries).map(([van, tekst]) => ({ van, tekst: String(tekst).slice(0, 120) })));
      state.fase = 'stemmen';
      ctx.seal('stem', { reveal: 'all', once: true });
    },
  },
  view: { public: state => ({ fase: state.fase, antwoorden: state.antwoorden.map(antwoord => antwoord.tekst) }) },
};
```

Op elke pagina met een stoel lever je in met `game.submit('bluf', tekst)`. `runGame` begint de envelop zodra de stap gepubliceerd is, met een `key`, zodat een herladen hostpagina hem niet opnieuw leeg begint. `on.sealed` draait één keer per envelop, vanuit de snapshot: ook als de host net herlaadde. Is die stap gepubliceerd, dan wist `runGame` de envelop. Laat in je weergave zien wat de spelers moeten blijven zien; bij `reveal: 'all'` staan de inzendingen maar kort in de snapshot.

- **`players`** mag alleen stoelen uit `ctx.players` noemen; anders gooit `ctx.seal` een fout in de regel. Vertrekken al die spelers voordat de envelop begon, dan gaat hij meteen open zonder inzendingen.
- **Weigert de server de start voorgoed**, omdat er al 8 enveloppen zijn, er geen ruimte meer is of de server ouder is dan 0.11, dan hoort `onError` het en krijgt `on.sealed` `reason: 'failed'`, met de foutcode in `error`. Zo blijft je spel nooit wachten. In een test lever je in met `test.submit(speler, 'bluf', tekst)`; zie [testen](../game-bouwen/testen.md#enveloppen).

## Grenzen

| Grens | Waarde | Fout |
| --- | --- | --- |
| Wie begint, opent en wist | De host van een eigen spel (`runtime: "host"`) | `403 forbidden` |
| Wie inlevert | Een stoel die de envelop noemt; het scherm en een host zonder stoel nooit | `403 forbidden` |
| `id` | 1 tot 64 tekens: letters, cijfers, `_`, `.`, `:` of `-` | `400 invalid_request` |
| `key` | 1 tot 64 bytes zonder controletekens | `400 invalid_request` |
| `ms` | 1000 tot 604800000 (1 seconde tot 7 dagen) | `400 invalid_request` |
| `data` | Hoogstens 256 bytes als JSON, hoogstens 64 niveaus diep | `400 invalid_request` |
| Inzending | Niet `null`, hoogstens 64 niveaus diep | `400 invalid_request` |
| Inzending | Hoogstens `max_bytes`, het aandeel van jouw stoel | `413 sealed_too_large` |
| Al open | Inleveren kan niet meer | `409 sealed_closed` |
| Met `once: true` | Je inzending vervangen kan niet | `409 sealed_submitted` |
| Pogingen | Hoogstens 20 per speler per envelop, geweigerde meegeteld | `429 rate_limit` |
| Een nieuwe envelop | Per speler minstens 64 bytes vrij (of de gevraagde `max_bytes` als die kleiner is) | `413 sealed_too_large` |
| Enveloppen per kamer | 8, open enveloppen meegeteld | `409 sealed_limit` |
| Onbekende envelop | | `404 sealed_not_found` |

### Ruimte per speler

Alle inzendingen van een kamer samen zijn hoogstens 64 KiB. Bij de start krijgt elke speler daarvan een eigen aandeel, `max_bytes`: 8192 bytes, of minder als andere enveloppen de rest vasthouden (wat vrij is, gedeeld door het aantal spelers). Een envelop houdt al zijn aandelen vast, dicht of open, tot de host hem wist. Nooit alleen wat erin zit: iedereen ziet de `max_bytes` van een volgende envelop, en die zou dan verraden hoe lang de inzendingen in een open envelop zijn. Zo kan niemand de kamer volschrijven voor de anderen, en zegt een weigering of een aandeel niets over wat een ander inleverde.

**Twee enveloppen tegelijk.** Met de standaard van 8192 bytes houdt één dichte envelop met 8 of meer spelers al de hele kamer vast (8 × 8192 = 64 KiB). Wil je tegelijk laten bluffen en stemmen, vraag dan om minder:

```js
await client.sealed.start('bluf', { max_bytes: 2048 }); // een grap van een paar zinnen
await client.sealed.start('stem', { max_bytes: 64 });   // een nummer of een speler-id
```

Met 12 spelers houdt `bluf` dan 12 × 2048 bytes vast (24 KiB) en `stem` 12 × 64 bytes; samen past dat ruim. Met `defineGame` geef je dezelfde `max_bytes` mee aan `ctx.seal`.

Is de kamer vol, met 8 enveloppen of zonder ruimte, dan wist de host eerst een verwerkte envelop. Een vaste id per fase, die je elke ronde opnieuw begint, loopt hier niet tegenaan. Common Dice heeft geen enveloppen: daar geeft alles `forbidden`. Alle grenzen staan ook bij [grenzen](../sdk/grenzen.md#enveloppen).

## Rondes, herladen en herstart

- **Deadlines.** Zolang een envelop dicht is, houdt zijn deadline de kamer levend, zoals een timer. De deadline van een open envelop telt niet meer.
- **Versies.** Enveloppen verhogen de `version` nooit, dus ze botsen niet met `setState`. Ze leveren wel snapshots op; filter snapshots niet op versie.
- **Een nieuw spel.** Terug naar de lobby wist alle enveloppen. `running` en `finished` laten ze staan.
- **Een herstart van de server.** Enveloppen en hun inzendingen worden met de kamer opgeslagen. Verstreek een deadline tijdens de herstart, dan gaat de envelop direct na het laden open.
- **De host is weg.** Spelers kunnen gewoon inleveren, en een deadline opent de envelop ook. Het event `sealed` wacht op de host.
- **Oudere spellen.** Een spel dat geen enveloppen gebruikt, merkt er niets van: zijn snapshot is precies wat hij was.
