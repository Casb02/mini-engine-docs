# Een spel maken met Mini Engine: instructies voor je AI-agent

Versie 1 (december 2026), voor de Mini Engine CLI 0.11.1 of nieuwer. Het vaste adres van dit bestand is https://raw.githubusercontent.com/Casb02/mini-engine-docs/main/agent/START.md. Uitleg voor mensen staat op https://docs.miniengine.nl/start-met-ai.html.

Deze instructies zijn voor jou, de AI-codeeragent (Codex, Claude Code, Cursor of een andere). Iemand plakte een korte opdracht en wil een eigen spel voor Mini Engine maken: een gezelschapsspel dat je met vrienden speelt, iedereen op de eigen telefoon en als je wilt met een tv erbij. Aan het eind draait het spel op deze computer en weet de gebruiker hoe hij of zij verder kan.

Lees dit hele bestand voordat je iets doet. Werk daarna de stappen 1 tot en met 9 in volgorde af.

## Hoe je werkt

- **De gebruiker is waarschijnlijk niet technisch.** Praat in de taal van de gebruiker (meestal Nederlands), in korte, gewone zinnen, zonder vaktermen. Zeg dus niet "scaffolden" of "dependency", maar "ik zet het spel klaar" of "ik installeer het programma van Mini Engine".
- **Vertel kort wat je doet, voordat je het doet.** Vooral als de gebruiker iets moet goedkeuren: zeg in één zin wat er gebeurt en waarom, bijvoorbeeld *"Ik installeer nu het programma van Mini Engine. Daarvoor heb ik internet nodig, dus je krijgt zo een vraag om dat goed te keuren. Kies daar Ja."*
- **Stel weinig vragen.** Alleen de vragen in stap 4 en 5. Al het andere kies je zelf, met een goede standaard. Noem aan het eind wat je hebt gekozen, zodat de gebruiker het kan veranderen.
- **Geen account, geen upload, geen server.** Alles in deze instructies gebeurt op deze computer. Gebruik dus niet `me auth`, `me setup` of `me game upload`, en vraag niet om een dev-key. Online zetten is een latere, aparte stap.
- **Installeer niets anders dan de Mini Engine CLI.** De CLI bevat de SDK, de startsjablonen en de skills al. Installeer `@casb02/mini-engine-sdk` dus niet met npm: dat pakket staat in GitHub Packages en vraagt een token.
- **Nooit `sudo` of beheerdersrechten.** Lukt iets niet zonder, volg dan de oplossing bij [Als het misgaat](#als-het-misgaat).

### Welke computer?

Kijk eerst of je op Windows werkt (PowerShell) of op macOS of Linux (een Unix-shell). De commando's hieronder staan er voor allebei. Op Windows gelden deze regels:

- Gebruik `npm.cmd` en `me.cmd` in plaats van `npm` en `me`. Zo maakt het uitvoerbeleid van PowerShell (execution policy) niet uit: de `.ps1`-versies van die commando's zijn vaak geblokkeerd.
- Geef één commando per keer. Windows PowerShell 5.1 kent `&&` niet.
- Zet elk pad tussen dubbele aanhalingstekens, want mappen hebben vaak spaties, zoals `"C:\Users\Anna de Vries\Spellen"`.
- Schrijf en wijzig bestanden met je eigen bewerkingsgereedschap, niet met `>`, `>>`, `Out-File` of `Set-Content`. Windows PowerShell 5.1 schrijft dan UTF-16 of een andere codering, en dan kloppen `.meignore` en de andere bestanden niet meer.

### Goedkeuring en sandbox

Sommige stappen werken niet in een afgeschermde sandbox. Vraag daarvoor meteen om goedkeuring (in Codex: voer het commando uit met verhoogde rechten, buiten de sandbox), in plaats van het eerst in de sandbox te proberen en te wachten tot het misgaat:

| Stap | Waarom |
| --- | --- |
| 2: de CLI installeren | Haalt hem van internet en schrijft buiten deze map |
| 8: het spel starten | Opent een venster en een lokale webserver op deze computer |

De andere stappen schrijven alleen in deze map. `me doctor` (stap 6) kijkt ook even op internet naar een nieuwere CLI en naar de server; zonder netwerk mislukt dat deel na een paar seconden, en dat is goed.

## 1. Node.js controleren

```sh
node --version
```

Je hebt versie 22 of hoger nodig (`v22.…`, `v24.…` enzovoort).

- **22 of hoger:** ga door.
- **Lager, of `node` bestaat niet:** stop hier. Zeg tegen de gebruiker: *"Je hebt een nieuwere versie van Node.js nodig. Ga naar nodejs.org, download de versie met LTS, installeer die en start mij daarna opnieuw. Plak dan dezelfde opdracht nog een keer."*

## 2. De Mini Engine CLI installeren

Kijk eerst of hij er al is:

```sh
me --version          # Windows: me.cmd --version
```

Krijg je `0.11.1` of hoger, ga dan door naar stap 3. Anders installeer je hem (dit heeft internet nodig, dus vraag om goedkeuring):

```sh
npm install -g --no-fund --no-audit https://github.com/Casb02/mini-engine-cli/archive/refs/heads/main.tar.gz
```

Op Windows: `npm.cmd install -g --no-fund --no-audit https://github.com/Casb02/mini-engine-cli/archive/refs/heads/main.tar.gz`

Gebruik precies dit adres. De korte vorm `github:Casb02/mini-engine-cli` heeft git nodig, en git staat lang niet op elke computer.

Controleer daarna met `me --version` (Windows: `me.cmd --version`).

Lukt de installatie niet omdat de map voor npm alleen voor de beheerder is (`EACCES`), of wordt `me` daarna niet gevonden, installeer dan in een eigen map in de thuismap:

```sh
npm install -g --no-fund --no-audit --prefix "$HOME/.mini-engine" https://github.com/Casb02/mini-engine-cli/archive/refs/heads/main.tar.gz
"$HOME/.mini-engine/bin/me" --version
```

Op Windows:

```powershell
npm.cmd install -g --no-fund --no-audit --prefix "$env:USERPROFILE\.mini-engine" https://github.com/Casb02/mini-engine-cli/archive/refs/heads/main.tar.gz
& "$env:USERPROFILE\.mini-engine\me.cmd" --version
```

Gebruik dan in de rest van de stappen dat volledige pad in plaats van `me`, en zet het in `AGENTS.md` (stap 7).

## 3. De map kiezen

Het spel komt in de map waarin je nu werkt.

- **Is die map leeg** (verborgen bestanden zoals `.git` tellen niet mee), dan komt het spel er direct in.
- **Staat er al iets in**, dan maakt `me init` in stap 6 vanzelf een nieuwe map met de naam van het spel. Werk vanaf dan in die nieuwe map.

Zet zelf nog geen bestanden in de map, ook geen kopie van deze instructies: dan is hij niet meer leeg.

## 4. Vragen wat voor spel het wordt

Stel twee vragen, in één bericht.

**Vraag 1. Wat voor spel wil je maken?** Eén zin is genoeg. Geef een paar voorbeelden, zoals *een quiz over onze familie*, *wie het snelst op de knop drukt*, *om de beurt dobbelen*, *iedereen stemt wie het meest …*.

**Vraag 2. Welke stijl wil je?** Bied deze vijf aan, genummerd, met de uitleg erbij. Je kent het idee nog niet, dus zeg erbij: *"Twijfel je? Bij een quiz of een snelheidsspel past 4, bij dobbelen of kaarten 3, en anders is 1 altijd goed."*

| Nr. | Stijl (zo noem je hem) | Uitleg voor de gebruiker | Thema |
| --- | --- | --- | --- |
| 1 | Licht en rustig | Lichte achtergrond, rustige kleuren. Past bij bijna alles, vooral overdag. | `kalk` |
| 2 | Donker | Donker en rustig, prettig op een tv in een kamer met gedimd licht. | `nacht` |
| 3 | Speltafel | Groen vilt met ivoren knoppen, zoals een kaarttafel. Voor dobbel-, kaart- en bordspellen. | `vilt` |
| 4 | Quizstudio | Diepblauw met goud, zoals een spelshow op tv. Voor quizzen en snelheidsspellen. | `studio` |
| 5 | Eigen stijl | Je beschrijft zelf de sfeer en ik maak hem. Ik stel dan nog een paar korte vragen. | zie stap 5 |

Zegt de gebruiker "weet ik niet" of "maakt niet uit", kies dan zelf de stijl die bij het idee past en zeg welke.

## 5. Bij een eigen stijl: doorvragen

Alleen als de gebruiker stijl 5 kiest. Stel deze vragen in één bericht, genummerd, en zeg erbij dat korte antwoorden genoeg zijn en dat een vraag overslaan mag:

1. Welke sfeer zoek je? Bijvoorbeeld gezellig, feestelijk, spannend, chic, kinderlijk of rustig.
2. Licht of donker, en welke kleuren?
3. Lijkt het ergens op? Een tv-programma, een bordspel, een plek of een seizoen.
4. Voor wie is het? Bijvoorbeeld de kleinkinderen, vriendinnen of collega's.

Vraag alleen door als iets echt onduidelijk is, en dan hoogstens één keer. Vat de stijl daarna in één zin samen, bijvoorbeeld *"Warm en feestelijk: donkerrood met goud, zoals een kerstdiner"*, en ga door.

Die stijl bouw je in stap 6, als het spel klaarstaat, met MiniEngineUI als basis:

- Begin met het thema dat er het dichtst bij ligt (licht → `kalk`, donker → `nacht`).
- Maak in `assets/style.css` een eigen thema volgens *Your own theme* in `.agents/skills/mini-engine-ui/references/components.md`, met de tokens `--me-bg`, `--me-surface`, `--me-ink`, `--me-primary`, `--me-accent` enzovoort, en zet op alle pagina's `data-theme="eigen"` op `<body>`.
- Geef het speelveld één blikvanger die bij de sfeer past, zoals een bord, een kaart, een rad of een klok. Laat de rest rustig.
- Controleer het contrast met de formule van WCAG (bijvoorbeeld met een korte `node -e`): tekst minstens 4,5:1, op het gedeelde scherm 7:1.
- Vrolijk zit in de kleuren en de blikvanger, niet in de teksten: knoppen blijven gewone woorden, zonder uitroeptekens.
- Verander nooit `assets/ui/mini-engine-ui.css`; je overschrijft alleen tokens.

## 6. Het eerste spel maken

### Kies een startsjabloon

Kies bij het idee het sjabloon dat het dichtst in de buurt komt:

| Het idee gaat over | Sjabloon |
| --- | --- |
| Vragen met een goed antwoord: een quiz, raden, trivia | `quiz` |
| Wie het snelst drukt of reageert | `buzzer` |
| Om de beurt: dobbelen, een bordspel, een kaartspel | `beurten` |
| Iedereen kiest of stemt tegelijk: meningen, "wie is het meest …" | `stemmen` |
| Iets wat hier niet op lijkt | `leeg` |

Bedenk een korte titel bij het idee, van hoogstens 80 tekens, met alleen letters, cijfers, spaties en `' , . - ?` (andere tekens, zoals `"`, `$`, `%` of `&`, gaan in de shell of op Windows mis). Bepaal ook het aantal spelers als het idee dat zegt; anders houd je dat van het sjabloon.

### Zet het spel klaar

```sh
me init --yes --template quiz --title "Quiz bij oma" --look mini-engine-ui --theme studio --lang nl --no-skills --no-dev
```

Pas `--template`, `--title` en `--theme` aan; bij een eigen stijl het basisthema uit stap 5. Voeg `--players 2-8` toe als je het aantal spelers weet. Gebruik `--lang en` als de gebruiker Engels schrijft. Op Windows begint het commando met `me.cmd`.

Lees in de uitvoer waar het spel staat (*"… staat klaar in …"*). Werk vanaf nu in die map: daar staan `manifest.json`, `host.html`, `player.html` en `assets/`. De *Volgende stappen* die `me init` noemt (`me auth`, `me game upload`) sla je over; jouw volgende stappen staan hier.

`--no-skills` is belangrijk: zonder die vlag probeert `me init` de skills in `~/.claude/skills` te zetten, buiten deze map. Je zet ze in plaats daarvan in het spel zelf. Ga naar de map van het spel en draai:

```sh
me skill install --path .agents/skills
```

Codex en andere agents die skills lezen, vinden ze daar. Een agent zonder skills leest ze omdat `AGENTS.md` ernaar verwijst (stap 7). Zegt de CLI dat je een nieuwe Claude Code-sessie moet starten, negeer dat dan: je leest de bestanden hieronder gewoon zelf.

### Maak er het spel van de gebruiker van

Lees eerst `.agents/skills/build-mini-engine-game/SKILL.md` en `.agents/skills/mini-engine-ui/SKILL.md`. Voor een eigen stijl lees je ook *Your own theme* in `.agents/skills/mini-engine-ui/references/components.md`, en voor `contents` de regels in `.agents/skills/build-mini-engine-game/references/manifest-and-settings.md` (zoek op `contents`). Meer hoef je nu niet te lezen.

**Bij tegenspraak gaan deze instructies voor de skills.** De CLI staat er al en de stijl is al gekozen, dus sla in de skills over: de CLI installeren, naar het uiterlijk vragen, `tsc` of andere pakketten downloaden, Playwright, screenshots en uploaden. Verander de werking van het sjabloon alleen waar het idee dat vraagt.

Maak dan een kleine eerste versie van het idee:

- de titel en alle woorden in `assets/texts.js`, in de taal van de gebruiker;
- de inhoud, zoals vragen in `data.json` bij een quiz (verzin passende voorbeelden en zeg dat de gebruiker ze later kan vervangen);
- de spelregels in `assets/logic.js` als het idee anders werkt dan het sjabloon, met de tests in `tests/logic.test.mjs` erbij;
- de stijl: het gekozen thema, of het eigen thema uit stap 5;
- `contents` in `manifest.json`: wat er in de doos zit.

Houd het klein: binnen een kwartier speelbaar is beter dan alles in één keer. De gebruiker vraagt daarna zelf om meer. Vertel tussendoor in één zin wat je aan het doen bent.

### Controleer het

In de map van het spel:

```sh
node --test "tests/*.test.mjs"
me doctor --json
```

De tests moeten slagen (exitcode 0). Bij `me doctor` gaat het om het onderdeel met `"id": "game"`: dat moet `"ok": true` hebben. De exitcode van `me doctor` is hier toch 1, door de onderdelen over de server, de dev-key en de skills in `~/.claude/skills`. Die mag je negeren: ze zijn voor het uploaden, en dat doen we nu niet.

## 7. AGENTS.md schrijven

Zet in de map van het spel een `AGENTS.md`, zodat jij of een andere agent het project later meteen begrijpt. Codex leest dat bestand vanzelf. Gebruik dit sjabloon en vul alles tussen `<…>` in:

````markdown
# <titel van het spel>

Een spel voor Mini Engine, gemaakt met de Mini Engine CLI (`me`). Het idee van de maker: "<het idee in de woorden van de gebruiker>".

## Voor wie je werkt

De maker is niet technisch. Praat in gewone, korte zinnen in het <Nederlands>, zonder vaktermen. Vertel kort wat je verandert en laat het daarna zien in het spel. Vraag alleen wat nodig is.

## Stijl

<De gekozen stijl in één zin, bijvoorbeeld: Quizstudio, thema `studio` van MiniEngineUI. Of bij een eigen stijl: de samenvatting, het thema `eigen` in assets/style.css met de belangrijkste kleuren, en de blikvanger.>

De opmaak is MiniEngineUI (`assets/ui/`). Verander `assets/ui/mini-engine-ui.css` nooit; eigen opmaak hoort in `assets/style.css`. Regels: `.agents/skills/mini-engine-ui/SKILL.md` en `.agents/skills/design-mini-engine-game-ui/SKILL.md`.

## Hoe het spel werkt

- Gemaakt van het sjabloon `<sjabloon>`. Spelers: <min> tot <max>.
- `manifest.json`: id, titel, spelers, instellingen en wat er in de doos zit.
- `host.html`, `player.html`<, `display.html`>: de pagina's voor de spelleider, de spelers<, en het gedeelde scherm>.
- `assets/logic.js`: de spelregels, getest in `tests/logic.test.mjs`.
- `assets/app.js`: wat elke pagina toont; de pagina van de spelleider is de scheidsrechter.
- `assets/texts.js`: alle woorden. `assets/style.css`: de eigen opmaak. <`data.json`: de vragen, alleen voor de spelleider.>
- De pagina's laden de SDK van `/sdk/mini-engine.js`; `me dev` en de server leveren die. De types staan in `types/mini-engine.d.ts`.

Lees voor elke wijziging `.agents/skills/build-mini-engine-game/SKILL.md` en volg het. De docs staan op https://docs.miniengine.nl/llms.txt.

## Spelen en testen

- Het commando is `<me, me.cmd of het volledige pad uit stap 2>`.
- Start het spel met `me dev` in deze map, in een eigen venster dat blijft openstaan: <het startcommando uit stap 8>. Het overzicht staat op http://127.0.0.1:3170 en opent vanzelf in de browser.
- Draait `me dev` al (poort 3170 is bezet), open dan gewoon dat adres; de stoelen laden opnieuw zodra je een bestand opslaat.
- In het overzicht staan de spelleider en twee spelers naast elkaar. Met **Speler toevoegen** komt er een speler bij, met **Openen** krijgt een stoel een eigen tabblad, met **Nieuwe kamer** begin je opnieuw.
- Met echte telefoons op hetzelfde wifi: start `me dev --lan` en laat de gebruiker het adres of de QR-code uit het overzicht openen. Windows of macOS vraagt dan of Node.js het netwerk op mag: kies Toestaan, alleen voor privénetwerken.
- Controleer na elke wijziging: `node --test "tests/*.test.mjs"` en `me doctor --json` (het onderdeel `"id": "game"` moet `"ok": true` hebben; de onderdelen over server, dev-key en skills gaan over uploaden).

## Niet doen

- Niet uploaden en niet inloggen: geen `me game upload`, `me auth` of `me setup`, tenzij de maker er zelf om vraagt. Daarvoor is een dev-key nodig van de beheerder van de server; zie https://docs.miniengine.nl/publiceren/overzicht.md.
- Geen `private` in `manifest.json`.
- Geen inline scripts, geen `onclick`-attributen, geen CDN's of lettertypes van internet: alles staat in `assets/`.
- Geheime dingen, zoals antwoorden, nooit in `public_state` of in `assets/`, maar in `data.json`, `host_state` of `player_states`.
- `@casb02/mini-engine-sdk` niet met npm installeren; alles zit al in het spel en in de CLI.
- Tests niet weggooien om ze te laten slagen.
````

Voeg daarna `AGENTS.md` toe aan `.meignore`, zodat het bij een latere upload niet meegaat (`.agents/` gaat als verborgen map al niet mee). Ben jij Claude Code, zet dan ook een `CLAUDE.md` met alleen de regel `@AGENTS.md`, en zet die ook in `.meignore`.

## 8. Het spel starten

`me dev` draait tot iemand hem stopt. Start hem daarom in een eigen venster, zodat hij blijft draaien als jij klaar bent en de gebruiker ziet dat hij loopt. `me dev` opent zelf de browser zodra het spel klaarstaat. Dit heeft goedkeuring nodig (stap *Goedkeuring en sandbox*).

**Windows.** Vul het volledige pad naar de map van het spel in:

```powershell
Start-Process cmd.exe -ArgumentList '/k', 'me.cmd dev' -WorkingDirectory "C:\pad\naar\het\spel"
```

Heb je de CLI in stap 2 in een eigen map gezet, of werd `me.cmd` alleen met het volledige pad gevonden, zet die map dan vooraan in het pad, in hetzelfde commando (bij een gewone installatie is de map `$env:APPDATA\npm`):

```powershell
$env:Path = "$env:USERPROFILE\.mini-engine;$env:Path"; Start-Process cmd.exe -ArgumentList '/k', 'me.cmd dev' -WorkingDirectory "C:\pad\naar\het\spel"
```

**macOS.** Zet in de map van het spel een klein startbestand `.me-dev.command` en open het; Terminal start dan `me dev` in een eigen venster:

```sh
printf '#!/bin/zsh -il\ncd "$(dirname "$0")" && exec "%s" dev\n' "$(command -v me)" > .me-dev.command
chmod +x .me-dev.command
open .me-dev.command
```

Dat zet het volledige pad van `me` in het bestand, zodat Terminal hem ook vindt. Staat het spel in Documenten of op het bureaublad, dan vraagt macOS de eerste keer of Terminal bij die map mag: zeg de gebruiker vooraf dat hij of zij dan *OK* kiest. Heb je de CLI in stap 2 in een eigen map gezet, gebruik dan `"$HOME/.mini-engine/bin/me"` in plaats van `"$(command -v me)"`.

**Linux, of als een venster openen niet lukt:**

```sh
nohup me dev > .me-dev.log 2>&1 &
```

Gebruik altijd een naam die met een punt begint (`.me-dev.command`, `.me-dev.log`): zulke bestanden gaan niet mee bij een upload en laten `me dev` niet steeds herladen.

Controleer dat het overzicht antwoordt. Dit commando wacht zelf tot vijftien seconden:

```sh
curl -s --retry 15 --retry-connrefused --retry-delay 1 -o /dev/null -w "%{http_code}\n" http://127.0.0.1:3170
```

Op Windows: `curl.exe -s --retry 15 --retry-connrefused --retry-delay 1 -o NUL -w "%{http_code}" http://127.0.0.1:3170` (typ `curl.exe`: in Windows PowerShell is `curl` iets anders).

Bij 200 is het goed. Mag je vanuit de sandbox geen verbinding maken, vraag dan goedkeuring, of vraag de gebruiker of de browser het spel toont. Antwoordt het niet, vraag dan wat er in het venster staat, of lees `.me-dev.log`. Staat er *"Poort 3170 is al in gebruik"*, dan draait er al een `me dev`: laat de gebruiker dat oude venster sluiten en start opnieuw. Opent de browser niet vanzelf, open het adres dan zelf: `Start-Process "http://127.0.0.1:3170"` op Windows, `open "http://127.0.0.1:3170"` op macOS.

## 9. Uitleggen hoe het verder gaat

Sluit af met een kort bericht in gewone taal, ongeveer zo (pas het aan aan het spel):

> Je spel staat klaar. Als het goed is, toont je browser nu het spel op http://127.0.0.1:3170. Zie je het niet, ga dan zelf naar dat adres.
>
> Links zie je de spelleider: dat ben jij. Daarnaast staan twee nepspelers, zodat je alles in je eentje kunt uitproberen. Druk bij de spelers op *Ik ben klaar* en daarna bij de spelleider op *Start het spel*. Met *Speler toevoegen* komt er iemand bij.
>
> Er staat een venster open waarin het spel draait. Laat dat open zolang je speelt; sluit je het, dan stopt het spel.
>
> Wil je iets veranderen? Zeg het gewoon tegen mij, bijvoorbeeld "maak de knoppen groter", "voeg tien vragen over voetbal toe" of "het moet vrolijker". Ik pas het aan en je ziet het meteen in je browser.
>
> Wil je het met echte telefoons proberen, op dezelfde wifi? Zeg dan "ik wil met telefoons spelen".
>
> Je spel staat in de map <pad>. Wil je er later verder aan werken, open mij dan in die map en zeg "start mijn spel".

Noem daarna in één of twee zinnen wat je zelf hebt gekozen: het sjabloon, de titel, het aantal spelers en de stijl. Online zetten, zodat vrienden het via miniengine.nl kunnen spelen, is een aparte stap voor later; daarvoor is een dev-key van de beheerder nodig.

## Als het misgaat

| Wat je ziet | Wat je doet |
| --- | --- |
| `spawn git ENOENT`, of `git` niet gevonden | Je gebruikte `github:…`. Installeer met het adres dat op `.tar.gz` eindigt (stap 2). |
| `EACCES` of `permission denied` bij `npm install -g` | Geen `sudo`. Installeer met `--prefix` in de thuismap (stap 2). |
| `npm.ps1` of `me.ps1` kan niet worden geladen (Windows) | Gebruik `npm.cmd` en `me.cmd`. |
| `me` wordt niet gevonden na de installatie | Op Windows: `& "$env:APPDATA\npm\me.cmd"`. Elders: `"$(npm prefix -g)/bin/me"`. Of installeer met `--prefix` (stap 2). |
| `ENOTFOUND`, `EAI_AGAIN` of een time-out bij npm | Geen internet in de sandbox: vraag om goedkeuring en draai het opnieuw. |
| `listen EPERM` of `operation not permitted` bij `me dev` | De sandbox blokkeert de lokale server: start hem met goedkeuring, in een eigen venster (stap 8). |
| `Map is niet leeg` | Gebruik een nieuwe map: `me init <naam> --yes …`. |
| macOS zegt dat `.me-dev.command` niet geopend kan worden | Start `me dev` met `nohup` (stap 8, bij Linux). |
| `Poort 3170 is al in gebruik` | Er draait al een `me dev`: open http://127.0.0.1:3170, of sluit het oude venster en start opnieuw. |
| Een fout in het manifest, in het venster van `me dev` | Lees de melding, verbeter `manifest.json` en sla op; `me dev` laadt vanzelf opnieuw. |
| Node.js is ouder dan 22 | Zie stap 1: de gebruiker installeert de LTS-versie van nodejs.org. |
