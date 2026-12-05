---
title: Achievements
description: Mijlpalen die een spel declareert en die spelers met een account verdienen. Het manifest, wie ze mag toekennen, het verschil tussen server en spel, en waar je ze terugziet.
section: SDK
group: Concepten
order: 10
toc_depth: 3
---

# Achievements

Sinds 0.5 kan een spel achievements declareren: kleine mijlpalen zoals *Winnaar* of *Dubbel zes*. Spelers met een account verdienen ze en houden ze op hun account. Gasten krijgen er geen.

## In het manifest

Een spel noemt zijn achievements in `manifest.json`:

```json
"achievements": [
  { "id": "winnaar", "title": "Winnaar", "description": "Win een ronde." },
  { "id": "foutloos", "title": "Foutloos", "description": "Beantwoord in één spel minstens drie vragen goed, zonder fout." }
]
```

| Veld | Regel |
| --- | --- |
| `achievements` | Optioneel, hoogstens 50 per spel |
| `id` | 1 tot 48 tekens: kleine letters, cijfers, `_` of `-`, beginnend met een letter of cijfer. Uniek binnen het spel. |
| `title` | 1 tot 60 tekens, niet leeg, geen controletekens |
| `description` | 1 tot 160 tekens, niet leeg, geen controletekens |

`me dev`, `me game upload` en de server controleren dit. De definities zijn openbaar: `api.getGames()` geeft ze mee. Een kamer gebruikt de achievements van de versie van het spel waarmee hij is gemaakt.

## Wie kan er een verdienen?

Alleen spelers met een spelersplek én een account. Het account komt uit de spelersplek die de server zelf bijhoudt: het account waarmee iemand de kamer maakte of meedeed. Een client kan nooit zelf een account opgeven.

- Gasten, een aparte spelleider zonder spelersplek en het gedeelde scherm krijgen nooit een achievement. Een meespelende maker heeft wel een spelersplek en kan ze dus verdienen.
- Elke achievement verdien je één keer per spel. Nog een keer verdienen verandert niets.
- Titel en beschrijving blijven bewaard zoals ze waren op het moment van verdienen. Ze blijven staan als het spel later verandert, wordt uitgezet of verdwijnt.

## Wie kent ze toe?

Dat hangt af van de [runtime](runtimes.md) van het spel.

### Het ingebouwde spel

Bij Common Dice beslist de server zelf, aan het eind van een ronde: bij de overgang van `running` naar `finished`.

| Id | Titel | Wanneer |
| --- | --- | --- |
| `dubbel-zes` | Dubbel zes | Minstens twee zessen in één worp, met alleen de stenen die je echt gooide (vastgehouden stenen tellen niet) |
| `hoogste-worp` | Hoogste worp | De hoogste losse worp van de ronde; bij gelijke stand krijgt iedereen met die worp hem |

### Eigen spellen

Bij een eigen spel met `runtime: "host"` draaien de spelregels in de browser van de spelleider. Daar kent de host de achievements toe:

```js
await client.award(playerId, 'winnaar');
```

De server controleert elke toekenning:

| Regel | Anders |
| --- | --- |
| Het spel heeft `runtime: "host"` | `403 forbidden`: bij een ingebouwd spel kent de server toe |
| De kamer is bezig of afgerond | `409 game_not_running` |
| De speler zit in de kamer | `404 player_not_found` |
| De speler heeft een account | `403 not_eligible` |
| Het id staat in de versie van het spel die de kamer speelt | `404 achievement_unknown` |
| De kamer is gemaakt door iemand die was ingelogd | `403 not_eligible` |
| Het account van de speler is niet dat van de host, behalve op de eigen plek van een meespelende maker (`host_player_id`) | `403 not_eligible`: een spelleider die met hetzelfde account ook als speler meedoet, kan zichzelf niets geven |
| Hoogstens 30 toekenningen per kamer per minuut | `429 rate_limit` |

Een achievement die de speler al had, geeft gewoon een bevestiging.

Speelt de maker mee (`host_mode: "playing"`, sinds 0.5.1 ook in eigen spellen), dan is die een speler zoals iedereen. De host mag een achievement toekennen aan de eigen plek van de maker, `host_player_id`, als de maker met een account speelt. Wat niet kan: een spelleider die alleen leidt en met hetzelfde account ook als speler meedoet, kan zichzelf niets geven. Bij `host_mode: "tv"` (sinds 0.5.2) kan het wel: de tv is een apparaat, dus wie op de tv is ingelogd, verdient op de eigen telefoon gewoon mee.

Dit is een bewuste keuze over vertrouwen. Een spelleider kan de achievements van **dat ene spel** toekennen aan andere spelers in **zijn eigen kamer**. Omdat de spelcode in de browser van de host draait, kan de server niet controleren of iemand de achievement echt verdiende. Daarom staan deze achievements apart op het account, zie hieronder. Resultaten en statistieken blijven alleen voor het ingebouwde spel.

Een host die een ronde afsluit, kan zo de winnaar belonen:

```js
const best = Math.max(...Object.values(scores));
for (const player of client.room.players) {
  if (player.account_id && scores[player.id] === best) {
    await client.award(player.id, 'winnaar');
  }
}
```

Sla gasten over: hun `account_id` is `null`, en voor hen geeft `award` `not_eligible`.

## Server of spel

Elke verdiende achievement heeft een `source`:

| `source` | Toegekend door | Gecontroleerd door de server |
| --- | --- | --- |
| `server` | De server, bij een ingebouwd spel | Ja |
| `game` | De host van een eigen spel | Nee |

Lees ze met [`api.achievements()`](../sdk/api-client.md#achievements-accounttoken) in de SDK.

## Op de site: stickers, stempels en het album

Sinds 0.13 heten achievements op de site **stickers** en **stempels**. Een sticker komt uit een ingebouwd spel (`source: "server"`), een stempel uit een eigen spel (`source: "game"`). In de API, de SDK en de adressen blijven het achievements.

- **Het Album** op `/home/account/achievements` is een boek; wie is ingelogd, vindt het in de kopbalk. Eerst komen de stickers van ingebouwde spellen, die de server zelf controleerde. Daarna, op een nieuwe bladzijde onder **Toegekend door eigen spellen**, komen de stempels, met de uitleg dat het spel ze zelf gaf en de server ze niet heeft gecontroleerd.
- **Zoveel bladzijden als nodig** (sinds 0.13.1; daarvoor had het album twee bladen, stickers links en stempels rechts). Het album vult zich spel voor spel, en een spel loopt nooit door over twee bladzijden. Op een breed scherm liggen er twee bladzijden open, op een telefoon één. Onder het boek blader je met **Vorige** en **Volgende**, en daartussen staat waar je bent, zoals *Bladzijde 1 en 2 van 4*. Staat de knop in focus, dan bladeren de pijltjestoetsen ook. Een link naar `#spel-{id}` slaat het album open op de bladzijde van dat spel.
- **Per spel** staan je nieuwste bovenaan, met een rij stippen en hoeveel je er hebt, zoals *2 van 5*, of *Alles verdiend*. De andere achievements van dat spel staan er leeg bij, met hun titel en beschrijving. Een lange lijst toont er eerst vier, met **Toon alle**.
- **Op de accountpagina** liggen je drie nieuwste stickers of stempels, en per spel hoeveel je er hebt. **Open je album** brengt je naar het album.
- **Bij een nieuwe kamer** (`/home/new/{id}`) toont de doos onder **Stickers in deze doos** of **Stempels in deze doos** alle achievements van het spel, en wanneer je ze verdiende als je bent ingelogd.
- **Op de doos** van een spel staat in een hoekje hoeveel stempels erin zitten, of bij een ingebouwd spel hoeveel stickers.

Een achievement die je nog niet hebt, staat er dus met titel en beschrijving bij. Schrijf een beschrijving als een doel dat spelers kunnen lezen voordat ze het halen, en verklap er niets mee.

## Vieren in het spel

Verdient een speler een achievement voor het eerst, dan krijgt iedereen in de kamer het event `achievement`:

```js
{ player_id: '…', achievement: { id: 'winnaar', title: 'Winnaar', description: 'Win een ronde.' } }
```

Het hoort niet bij de spelstand: het heeft geen versie en staat niet in de snapshot. Het komt niet als iemand de achievement al had. Wie op dat moment niet verbonden is, mist het bericht, maar de achievement staat gewoon op het account.

```js
client.on('achievement', ({ player_id, achievement }) => {
  const name = client.room?.players.find((player) => player.id === player_id)?.name ?? 'Iemand';
  showToast(`${name} haalde ${achievement.title}`);
});
```
