---
title: Testen
description: Een eigen spel testen, eerst op je eigen computer met me dev en daarna als privé testversie op de server met telefoons, plus een checklist en geautomatiseerde controles.
section: SDK
group: Aan de slag
order: 3
---

# Testen

Een spel voor een hele tafel test je met een hele tafel: minimaal een spelleider, twee spelers en een gedeeld scherm. Begin op je eigen computer met `me dev`. Speel het daarna als testversie op de server, met echte telefoons.

## Eerst met `me dev`

`me dev` uit de [CLI](../publiceren/cli.md#me-dev) bootst Mini Engine na op je eigen computer. Vanuit de map van je spel:

```sh
me dev --players 3
```

`me dev` controleert eerst je `manifest.json` zoals `me game upload` dat doet, en opent dan één overzicht met de spelleider, het gedeelde scherm en de spelers naast elkaar. Elke stoel draait op een eigen poort en heeft dus een eigen sessie, net als een eigen telefoon. Sla je een bestand op, dan laden de stoelen opnieuw en blijft de kamer bestaan. Kamers, klaar zijn, state met versies, acties, realtime, timers (sinds CLI 0.10.0), achievements en game-data werken zoals online. Met `--set` krijgt de game een [eigen set](../concepten/eigen-sets.md) in plaats van `data.json`, met de afbeeldingen voor die set uit een map `media/` ernaast; zie [afbeeldingen in een set testen](../publiceren/cli.md#afbeeldingen-in-een-set-testen).

De kamer krijgt de `default_host_mode` uit je manifest. Wil je `tv` of `moderator` proberen, zet die dan even als standaard en kies **Nieuwe kamer**.

`me dev` is er voor games met `runtime: "host"` en luistert standaard alleen op je eigen computer. Met `me dev --lan` doen ook telefoons op hetzelfde wifi mee: ze openen het adres dat `me dev` toont, of scannen de QR-code in het overzicht, en kiezen een naam. Gebruik dat alleen op een netwerk dat je vertrouwt. Het blijft een nabootsing. Speel je spel daarom voor een avond met vrienden ook een keer als testversie op de server.

## Geheimen die uitlekken

De meest gemaakte fout in een eigen spel is een waarde uit `host_state` of `data.json` die in `public_state` of bij een andere speler belandt, zodat iedereen het antwoord al ziet. Wie welk deel van de state krijgt, staat bij [state en versies](../concepten/state-en-versies.md). `me dev` kijkt daarom na elke `setState` of een geheim te zien is voor wie het niet hoort te zien. Is dat zo, dan meldt de terminal het:

```text
Lek: host_state.answer → public_state.round.hint
  Dani, Sander en het scherm zien "Venus" terwijl het nog geheim is. Hoort het zo, zet dan de regel hierboven in .meleaks.
```

In het overzicht krijgen de stoelen die het zien een rode rand, met het pad en de waarde die die stoel ziet. In een tv-kamer is de pagina van de spelleider het gedeelde scherm, dus die wordt ook rood. Een spelleider die meedoet of alleen leidt, mag alles zien. Elk lek komt één keer in de terminal. Na een herlading (ook van alleen `.meleaks`), in een nieuwe ronde en bij **Nieuwe kamer** begint dat opnieuw, en een lek met een andere waarde meldt `me dev` ook opnieuw: zo zie je of je oplossing werkt.

Een melding moet bijna altijd kloppen. Daarom kijkt `me dev` alleen naar velden met een geheime naam, en mist hij liever een lek dan dat hij vals alarm geeft.

**Wat geheim is**

- Een tekst in een veld met een geheime naam in `host_state`, `player_states` of `data.json` (of de set van `--set`). In een lijst tellen de naam van de lijst en de namen eronder.
- Een geheime naam heeft een van deze woorden: `answer`, `antwoord`, `solution`, `oplossing`, `secret`, `geheim`, `geheime`, `word`, `woord`, `correct`, `juist` of `juiste`; in `host_state` en `player_states` ook `rol` of `role`. Is een rol in je spel openbaar (wie er tekent), dan geeft dat één melding die je in `.meleaks` toestaat. `me dev` knipt een naam in woorden bij hoofdletters (camelCase), `_`, `-` en cijfers: `correctAnswer`, `juiste_antwoord`, `geheimeRol` en `answer2` tellen, `geheimwoord` niet.
- Met `option`, `keuze`, `choice`, `hint` of `tip` erin telt een naam niet, behalve als `correct`, `juist` of `juiste` erin staat (`correctOption`, `juisteKeuze`). `right` en `goed(e)` tellen alleen naast zo'n woord of naast `answer` of `antwoord` (`rightChoice`). `answers` en `antwoorden` zijn meestal de keuzes en tellen niet.
- Een heel getal met een geheime naam naast één lijst met teksten maakt die keuze geheim, zoals `correct: 2` naast `answers` in de quiz. Telt de naam iets (`count`, `aantal`, `total`, `totaal`, `score`, `punten`, `points`, `num` of `number`, zoals `correctCount`), dan is het geen keuze.
- Met `geheim <pad>` in `.meleaks` maak je meer velden geheim, zoals `geheim player_states.*.hand`, of de plek in Spyfall: `geheim host_state.locatie` en `geheim player_states.*.locatie`.
- Nooit geheim: teksten met minder dan 4 letters of cijfers, teksten van alleen cijfers, getallen, booleans, spelersnamen en -id's, de kamercode, de instellingen en de titels van het spel en de set.

**Wanneer het een lek is**

- Een geheim telt ook in een langere tekst, als hele woorden en zonder op hoofdletters te letten: `Venus` in `Het is venus!`. Een geheim van meer dan 12 woorden telt alleen als de hele tekst gelijk is.
- `public_state` zien alle spelers die het geheim niet zelf hebben, het scherm, en in een tv-kamer de tv.
- In de `player_states` van een andere speler is het geheim van een speler alleen een lek als de tekst over de eigenaar gaat: onder zijn id of naam, naast een veld `id` (of `player`, `player_id`, `speler`, `speler_id`) met zijn id, of in een zin met zijn naam. Heeft die andere speler hetzelfde geheim, zoals twee weerwolven, dan is het gedeeld.
- Een geheim van de spelleider of uit `data.json` mag de spelleider aan één of meer spelers geven. Krijgt elke speler het (twee of meer), dan is het niet meer geheim en meldt `me dev` het.
- Een heel item in een lijst van twee of meer, naast een item dat geen geheim van dezelfde eigenaar is, verraadt niets: de keuzes bij een vraag, de rollen in dit spel, de anonieme antwoorden in Fibbage. Een zin in een lijst is geen keuze.
- Alleen op het moment dat een tekst geheim wordt, vergeleken met de `setState` ervoor. Een geheim in `host_state` of `player_states` is dan nieuw op die plek, voor die eigenaar. Een geheim veld van een record in een lijst (een vraag met antwoord, in `data.json` of in `host_state`) wordt geheim zodra het record voor het eerst te zien is, herkend aan een tekst van dat record die nergens anders staat; het antwoord van een vraag die niet te zien is, is toeval. Een woord uit een voorraad in `data.json`, zoals `secretWords`, wordt geheim zodra het in `host_state` of `player_states` komt.
- Stond de tekst in de `setState` ervoor al op dezelfde plek in `public_state`, dan was hij al openbaar.
- Lukt de controle van een `setState` niet binnen 50 ms, dan slaat `me dev` hem over en zegt dat één keer per kamer. Bij de volgende `setState` controleert hij de overgeslagen eerst, zodat een lek vlak daarna niet wegvalt.
- Staat er na drie `setState`s wel tekst in `host_state` of `player_states`, maar geen enkel veld met een geheime naam, dan zegt de terminal één keer per kamer hoe je ze markeert.

**Wat `me dev` daardoor niet ziet**

- velden zonder geheime naam, zoals `hand`, `kaarten`, `locatie`, `code` of wat spelers schreven; maak ze geheim met `geheim` in `.meleaks`;
- geheime getallen, want die zijn niet te onderscheiden van een score;
- een geheim dat pas in een latere `setState` te zien is, zoals een hint halverwege een ronde, want dat lijkt op een onthulling;
- een geheim van de spelleider dat bij een deel van de spelers belandt.

Eén vals alarm blijft mogelijk: komt een antwoord pas bij de onthulling in `host_state`, zonder de vraag ernaast, dan lijkt dat op een lek. Zet de vraag in hetzelfde object, of sta het toe in `.meleaks`. Speel de privacypunten van de [checklist](#checklist) daarom ook zelf na.

**Bijsturen met `.meleaks`**

Met een bestand `.meleaks` in de map van je spel stuur je de controle bij. Net als `.meignore` wordt het niet geüpload.

```text
# Het thema is geheim, maar de titel mag het noemen.
host_state.geheim_thema → public_state.titel
# Spyfall: de plek is geheim, de spion krijgt hem niet.
geheim host_state.locatie
geheim player_states.*.locatie
geheim player_states.*.hand
geheim data.json:vragen[].uitleg   # een opmerking mag ook achter een regel
```

- Een regel met `→` (of `->`) staat een lek toe; kopieer hem uit de melding. `*` is een speler of één sleutel, `[]` elke plek in een lijst, en een pad geldt ook voor alles eronder. Een `*` als hele kant is elk pad.
- `geheim <pad>` maakt een veld van `host_state`, `player_states` of `data.json` geheim.
- `#` begint een opmerking, behalve tussen aanhalingstekens in een sleutel zoals `["a#b"]`.
- Na een wijziging leest `me dev` het bestand opnieuw, zonder de stoelen te herladen. Een fout erin zie je net als een fout in het manifest.

## Slechte wifi nabootsen

Aan tafel valt de wifi weleens weg, gaat een telefoon op slot of tikt iemand twee keer. Zet in het overzicht van `me dev` de schakelaar **Chaos** aan. Elke stoel krijgt dan een paar kleine knoppen:

- **Op slot**, bij elke stoel: de verbinding valt meteen weg. Twintig seconden lang komt die stoel niet terug; daarna verbindt hij vanzelf opnieuw. Het overzicht telt af, *Offline, nog 14 s.*, en de pagina is zolang niet te bedienen. Nog eens drukken haalt hem eerder van slot.
- **Stil**, bij elke stoel: de verbinding blijft open, maar twintig seconden lang gaat er niets heen of terug. Je host ziet de speler dus nog als verbonden. Daarna komt wat bleef hangen alsnog aan.
- **Vertraging**, bij elke stoel: alles van en naar die stoel komt 800 ms later aan, per richting, in dezelfde volgorde. Aan en uit.
- **Dubbele actie**, bij spelers: de volgende actie komt twee keer aan, als een tweede tik, met een eigen `request_id` en `action_id`. De speler krijgt twee bevestigingen. Mini Engine [ontdubbelt acties voor een browserhost niet](browserhost.md#grenzen-van-de-hostruntime), dus je host moet een tweede `vote` of `answer` zelf herkennen, aan de stand van het spel. Gebruik daar geen `request_id` voor: dat is een teller per speler, die na een herlaad opnieuw begint en bij twee spelers gelijk kan zijn.
- **Verversen**, bij de spelleider: het tabblad ververst en haalt de sessie uit de browser, zoals bij F5. Wat de host alleen in het geheugen had, is dan weg: wat telt, hoort in `host_state`.
- **Vertrekken**, bij spelers: de speler verlaat de kamer, ook midden in het spel. In de lobby haal je hem terug met **Weer laten meedoen**; tijdens het spel kan dat alleen als later aansluiten aan staat, en anders na **Nieuwe kamer**. Een telefoon die met `--lan` meedeed, komt terug via de aanmeldpagina.

**Op slot** en **Stil** zijn twee kanten van een telefoon die op slot gaat. Valt de verbinding weg, dan merkt Mini Engine dat meteen. Blijft ze half open, dan merkt de server een stille telefoon pas na 45 tot 60 seconden, als de heartbeat het opgeeft, en tot dan ziet je host de speler als verbonden. Test allebei.

Na elke storing werkt de stoel weer gewoon, en **Chaos** uit zet alles terug, zonder `me dev` opnieuw te starten. De terminal zegt wat er gebeurt en hoe lang een stoel weg was, zoals *Dani is weer verbonden na 20 s.*

Met Chaos aan zie je ook de budgetmeters van de kamer: de state tegen 64 KiB (`public_state`, `host_state` en `player_states` samen) en de realtime-berichten per seconde tegen 60, van de drukste verbinding. Dat zijn de [grenzen](../sdk/grenzen.md) van Mini Engine. Gaat je spel er overheen, dan waarschuwt de terminal één keer per soort, ook met Chaos uit:

```text
Kamer HWKRTZ: de spelleider stuurde een set_state van 70,1 KiB. De engine staat voor public_state, host_state en player_states samen 64 KiB toe en weigerde hem met state_too_large; de vorige state blijft staan.
```

Chaos werkt op de websocket van een stoel. Een telefoon die met `--lan` meedoet, krijgt dezelfde knoppen. Acties die je spel via de HTTP-API stuurt in plaats van met de SDK, gaan er niet doorheen.

## Daarna als testversie op de server

Daarvoor heb je een dev-key nodig; zie [je game publiceren](../publiceren/overzicht.md). Log één keer in met `me auth`. Kijk met `me doctor` of alles klaarstaat, en upload vanuit de map van je spel. Sinds Mini Engine 0.9 en CLI 0.9.0 kan dat privé:

```sh
me doctor
me game upload --private
me game invite mijn-spel dani sander
```

- **Een testversie is privé, niet openbaar.** Met `--private` zien alleen jij en de accounts die je uitnodigt het spel, en alleen jullie maken er een kamer mee. Telefoons doen gewoon mee met de code, ook zonder account. Zie [privéspellen](../publiceren/overzicht.md#privespellen).
- **Zonder `--private` is de eerste upload van een nieuw spel meteen live**, voor iedereen op de startpagina van die server. Op een server ouder dan 0.9 kan het alleen zo.
- **Nodig je testers uit** met `me game invite <id> <gebruikersnaam>`. Ze hebben alleen een account nodig, geen dev-key. Ze loggen in op de site en maken dan zelf een kamer.
- **Latere versies worden pas actief met `--activate`**, of later met `me game activate`. Verhoog eerst `version` in `manifest.json`; een versie overschrijven kan niet. Nieuwe kamers krijgen de actieve versie, lopende kamers houden de hunne. Ging er iets mis, activeer dan de vorige versie. Zie [versies en kamers](../publiceren/versies.md).
- **Is je spel al openbaar** en wil je een nieuwe versie testen zonder dat het echte spel verandert, upload dan een kopie met een eigen `id` in `manifest.json`, zoals `mijn-spel-test`, ook met `--private`. Zonder `--private` is die kopie meteen live, voor iedereen. Verwijder hem na het testen met `me game delete mijn-spel-test`.
- **Klaar met testen**, en mag iedereen het spelen? Dan zet `me game public mijn-spel` het open.

Na de upload toont de CLI het adres om een kamer te maken, zoals `https://miniengine.nl/home/new/mijn-spel`. Bij een privéspel werkt dat adres alleen als je bent ingelogd als maker of genodigde; anders zegt de pagina *Dit spel bestaat niet.* Maak daar een kamer en laat anderen meedoen met de code of de QR-code. Wie de kamer maakte, opent het gedeelde scherm via **Kamer** → **Open het gedeelde scherm**. Heb je geen telefoons bij de hand: kamersleutels staan per browsertabblad, dus elk privévenster is een eigen deelnemer. Een gedupliceerd tabblad is dezelfde deelnemer. Meer over de pagina's van een kamer staat bij [kamers en rollen](../concepten/kamers-en-rollen.md#een-kamer-op-miniengine-nl).

## Op een echte telefoon

Een paar dingen doet alleen de kamerpagina van de server, niet `me dev`: het scherm aanhouden (sinds 0.6.1), het iframe zo groot maken als het zichtbare deel van het venster en de `theme-color` van je spel overnemen (sinds 0.6.5). Test die op een echte telefoon, met je spel als testversie op de server.

Zet daarvoor `?wake` achter de kamerlink, bijvoorbeeld `https://miniengine.nl/room/HWKRTZ/player?wake`. De pagina toont dan onderaan een regel met de status van het scherm-aan-slot en van het stille filmpje dat als reserve dient, en sinds 0.6.5 ook de maat van het iframe en van het zichtbare deel. Op een iPhone 15 of 16 in Safari is het zichtbare deel ongeveer 393×660, op een iPhone SE ongeveer 375×548. Zie [op een telefoon](rolpaginas.md#op-een-telefoon).

## Checklist

**Klaarzetten en rondes**

- Starten lukt pas als iedereen klaarstaat.
- Afronden en terug naar de lobby reset klaarstatus en spelstand.
- Een tweede ronde werkt net zo goed als de eerste.
- Speelt de maker mee, dan staat diens plek klaar zonder knop, telt de zet van de maker net zo goed als die van anderen, en ziet de hostpagina eruit als de telefoon van een speler.
- Biedt je spel `tv` aan: maak ook een kamer als TV. Toont de hostpagina het scherm, heeft de tv geen plek, en start het spel vanaf de tv?
- Bij beurten: zet een telefoon op slot tijdens de eigen beurt. Na 30 seconden hoort die beurt over te slaan. **Op slot** in `me dev` duurt 20 seconden: dan hoort de speler zijn beurt nog te hebben als hij terug is.
- Biedt je spel ook `moderator` aan: speel ook een ronde waarin de maker alleen leidt.

**Later aansluiten**

- Als je spel `supports_late_join: false` heeft: een speler kan tijdens het spel niet meer instromen.
- Als het wel mag: een late speler krijgt een bruikbare weergave midden in een ronde.

**Wegvallen en terugkomen**

- Ververs een spelerspagina midden in een ronde: de stand is er meteen weer.
- Zet een telefoon even op slot en open hem weer. In `me dev`: **Op slot** en **Stil** onder [Chaos](#slechte-wifi-nabootsen).
- Sluit het spelleiderstabblad en open het opnieuw, of kies **Verversen** bij de spelleider. Spelers wachten zolang; acties geven `host_offline`.
- Laat een speler midden in een ronde vertrekken, met **Vertrekken** in `me dev`. De volgende `setState` mag daar niet op mislukken.
- Laat een speler twee keer dezelfde actie sturen (**Dubbele actie**): die telt één keer, zonder dat je host op `request_id` let.
- Speel een ronde met **Vertraging** bij een speler en bij de spelleider. Knoppen reageren later, maar niets raakt kwijt of dubbel.

**Conflicten**

- Druk snel achter elkaar op knoppen van de spelleider en laat spelers tegelijk een actie sturen. Je wachtrij moet `version_conflict` voorkomen.

**Privacy**

- Speler A ziet nooit de `private_state` van speler B.
- Het gedeelde scherm toont geen geheime gegevens.
- Antwoorden staan pas in `public_state` na een expliciete onthulling. `me dev` [meldt het](#geheimen-die-uitlekken) als een geheim te vroeg te zien is.

**Ongeldige invoer**

- Stuur een actie met verkeerde data vanuit de browserconsole. De host moet haar negeren of weigeren.

**Telefoonschermen**

- Bekijk de spelerspagina op een smal scherm (360 pixels breed) zonder horizontaal scrollen.
- Op 393×660 en 375×548 staat de belangrijkste knop in beeld zonder te scrollen, en valt er niets onder de werkbalk van de browser.
- De strook rond de werkbalk heeft de kleur van je spel, in licht en in donker.
- Laat een telefoon een paar minuten liggen tijdens het spel: het scherm blijft aan.
- Is het gedeelde scherm leesbaar vanaf de bank?
- Scan de QR-code op het gedeelde scherm en achter **Toon QR** met een telefoon: je komt op de pagina om mee te doen.
- Een klik op de kamercode kopieert de uitnodigingslink.
- De instellingen staan als tekst op de pagina's, zonder knoppen om ze te wijzigen.

## Geautomatiseerde controles

In de map van je spel:

```sh
npx -p typescript tsc -p jsconfig.json   # typecontrole van je spelcode
node --test tests/*.test.mjs             # spelregels, als pure functies in assets/logic.js
```

Zet je tests in `tests/`: `me game upload` laat die map thuis.

Schrijf je de regels als [één definitie](spelregels.md), test ze dan met `testGame`: zetten, weigeringen, timers op een nepklok en wat elke speler te zien krijgt, zonder server. Importeer het in je tests uit de test-entry van de SDK (`@casb02/mini-engine-sdk/test`, of in een spel uit `quiz-regels` `../types/mini-engine-test.js`), niet uit `/sdk/mini-engine.js`: daar zit het sinds SDK 0.9 niet meer in.

### Enveloppen

Gebruikt je spel [verzegelde enveloppen](../concepten/enveloppen.md), dan houdt `testGame` ze bij zoals de server dat doet. Zo test je ook dat niemand vooraf iets ziet:

```js
const game = testGame(regels, { players: ['sam', 'dani'], hostPlayerId: 'sam' });
game.start();                                   // setup vraagt ctx.seal('bluf', …)
game.submit('dani', 'bluf', 'Een giraf');
assert.equal(game.view('sam').sealed.bluf.mine, undefined);            // de host ziet niets
assert.ok(!JSON.stringify(game.update()).includes('giraf'));            // en publiceert niets
game.submit('sam', 'bluf', 'Een walrus');       // de laatste: open, en on.sealed draait
assert.equal(game.state.fase, 'stemmen');
assert.throws(() => game.submit('dani', 'bluf', 'Te laat'), { code: 'sealed_not_found' }); // verwerkt, dus gewist
```

`game.advance(ms)` opent een envelop op zijn deadline, `game.leave(speler)` laat een stoel vertrekken zoals op de server, en `game.reveal(id)` opent hem zoals de knop van de host. Net als `runGame` wist `testGame` een envelop nadat `on.sealed` hem verwerkte, geeft het elke speler een eigen aandeel (`max_bytes`), telt het geweigerde pogingen mee, en krijgt `on.sealed` `reason: 'failed'` als de server de start zou weigeren. `game.view(hostPlayerId)` toont de kant van de hostpagina.

Een hele kamer bespeel je met `scripts/play.mjs` uit de skill `build-mini-engine-game` in de SDK (zie [bouwen met AI](../ai/bouwen-met-ai.md)). Het script maakt een kamer, laat spelleider, spelers en scherm elk in een eigen browsercontext meedoen via Playwright, en maakt schermafbeeldingen in telefoon- en tv-formaat. Kopieer het naar `tests/play.mjs`, vervang het stuk dat bij het stemspel hoort door de stappen van jouw spel, en:

```sh
npm install --no-save playwright         # eenmalig; me dev en me game upload slaan node_modules over
npx playwright install chromium          # eenmalig
me dev --no-open                         # in een tweede terminal
node tests/play.mjs                      # standaard tegen me dev op http://127.0.0.1:3170
```

De schermafbeeldingen komen in `tests/`. Tegen de server werkt hetzelfde script, zodra je spel daar actief is: `node tests/play.mjs https://miniengine.nl`. Het maakt dan een echte kamer. Is je spel privé, geef het verzoek om de kamer te maken dan de accountsleutel van jou of van een genodigde mee, als `Authorization: Bearer …`; zonder sleutel antwoordt de server `404 game_not_found`, net als bij een onbekend spel. Meedoen gaat zonder sleutel. Opmaak en WebGL beoordeel je met de schermafbeeldingen of in een echte browser.
