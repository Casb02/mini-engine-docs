<picture>
  <source media="(prefers-color-scheme: dark)" srcset=".github/assets/banner-donker.png">
  <img alt="Mini Engine Docs" src=".github/assets/banner-licht.png" width="100%">
</picture>

# Mini Engine Docs

De documentatiesite voor wie een spel bouwt voor Mini Engine: de SDK, de CLI, de API en het merk. Statische HTML, geen JavaScript-frameworks, op `https://docs.miniengine.nl/`.

Deze repository is publiek. De site gaat over de SDK, de CLI, de API die zij gebruiken en het merk. Zet hier geen sleutels, interne adressen, beheerroutes of details over hoe Mini Engine zelf draait of gehost wordt.

## Bouwen

Vereist Node.js 20 of nieuwer.

```sh
npm ci
node build.mjs
```

`build.mjs` zet `content/**/*.md` om naar `site/`, met `template.html` als enige sjabloon, en kopieert `static/` (stijl, lettertypes, logo's, favicon, downloads) mee. De afhankelijkheden zijn [marked](https://marked.js.org/) en highlight.js, allebei vastgezet.

De stijl staat in `static/site.css` en volgt huisstijl v1.2 in de stille toon: een effen grond zonder gloed, vlakken met een haarlijn, koppen in Space Grotesk 500 en knoppen met een lip. Alleen de startpagina is een Speeltafel, met één zachte gloed en het tv-scherm met letterblokjes. Licht en donker volgen het systeem. Er is geen `backdrop-filter`, geen blur en geen eindeloze animatie; elke syntaxkleur haalt AA op de achtergrond van een codeblok.

Voor AI-agents schrijft de build elke pagina ook als Markdown, op hetzelfde pad met `.md` (`site/sdk/overzicht.md` naast `site/sdk/overzicht.html`), plus `site/llms.txt` (inhoudsopgave volgens [llmstxt.org](https://llmstxt.org)) en `site/llms-full.txt` (alle pagina's in één bestand). In die versie zijn de front matter vervangen door titel, beschrijving, sectie en adres, ruwe HTML-blokken omgezet naar Markdown, en wijzen links absoluut naar `SITE_URL` in `build.mjs`. Elke HTML-pagina linkt in de `<head>` (`rel="alternate"`) en in de voettekst naar haar `.md`.

## Instructies voor agents

`agent/START.md` zijn de instructies waarmee een AI-agent voor iemand die niet technisch is alles regelt: de CLI installeren, vragen naar het idee en de stijl, het eerste spel maken met een `AGENTS.md` erbij en het starten met `me dev`. Het bestand staat niet op de site. De plakprompt op `content/start-met-ai.md` haalt het op van GitHub:

```text
https://raw.githubusercontent.com/Casb02/mini-engine-docs/main/agent/START.md
```

Dat adres zit in prompts die mensen al hebben geplakt of bewaard. Verplaats of hernoem het bestand dus niet. Werk de inhoud bij als de CLI verandert, en verhoog dan de versieregel bovenaan. De linkcontrole eist dat elk adres naar deze repository op GitHub naar een bestaand bestand wijst, en dat de adressen op de site in `agent/` bestaan.

## Lokaal bekijken

```sh
npm run serve          # of: node scripts/serve.mjs 4173
```

Open `http://localhost:4173/`. De server bedient de site ook op `http://localhost:4173/mini-engine-docs/`, zodat ook `404.html` klopt. `npx serve site` werkt ook, behalve voor de 404-pagina.

## Controleren

```sh
npm run check          # bouwen + linkcontrole
```

`scripts/check-links.mjs` volgt elke interne `href`, `src` en `srcset`, inclusief ankers, en controleert dat de vaste downloads er staan. In de `.md`-bestanden, `llms.txt` en `llms-full.txt` controleert hij elk absoluut adres op de site. Externe links slaat hij over. Een kapotte link of een ontbrekende download laat de controle falen. Ook de [OpenAPI-specificatie](#openapi) controleert hij.

## Schrijven

Elke pagina is een Markdown-bestand met front matter:

```markdown
---
title: Kamers en rollen
nav_title: Kamers en rollen      # optioneel, korter label in het menu
description: Eén zin voor zoekmachines en de meta-beschrijving.
section: SDK
group: Concepten                 # alleen in een sectie met groepen
order: 1
toc_depth: 3                     # optioneel: ook ###-koppen in "Op deze pagina"
toc: false                       # optioneel: geen inhoudsopgave
---
```

- Het menu heeft vijf secties, in deze volgorde: `Start`, `SDK`, `CLI`, `API` en `Branding` (`SECTIONS` in `build.mjs`).
- De sectie `SDK` is verdeeld in groepen: `Aan de slag`, `Een game bouwen`, `Concepten` en `Referentie` (`GROUPS` in `build.mjs`). Een pagina in die sectie moet een `group` hebben; andere secties hebben er geen. Binnen een groep of sectie sorteert `order`.
- Link naar andere pagina's met hun relatieve `.md`-pad, bijvoorbeeld `[runtimes](../concepten/runtimes.md)`. De build maakt er `.html` van en stopt bij een link naar een onbekende pagina.
- Gebruik `{{root}}` voor bestanden uit `static/`, bijvoorbeeld `{{root}}brand/woordmerk-licht.svg`.
- Ruwe HTML mag, maar de Markdown-versie voor agents kent alleen wat de pagina's nu gebruiken: lijsten, links met `<strong>`-titel en `<span>`-uitleg, afbeeldingen, nadruk, code, en een illustratie met `role="img"` (die wordt haar `aria-label`). Kijk na een nieuw soort blok even in `site/<pagina>.md`.
- Elk codeblok krijgt een kopieerknop. Een tekst om te plakken, zoals de opdracht voor een AI-agent op `start-met-ai.md`, zet je in een ```` ```prompt ````-blok: dat heet *Opdracht* en breekt af in plaats van te scrollen.
- Koppen krijgen automatisch een id en een ankerlink. De inhoudsopgave verschijnt bij drie of meer `##`-koppen.
- Schrijf in het Nederlands, rustig en in zinnen, met sentence case. Merkregels: `content/branding.md`.

## Verhuisde pagina's

Verhuist een pagina, zet het oude adres dan in `REDIRECTS` in `build.mjs`, met de nieuwe `.md`-bron als doel. De build schrijft op het oude adres een kleine pagina die doorstuurt, en de linkcontrole volgt die. Een pagina die verdwijnt zonder opvolger geeft gewoon een 404.

## Downloads

De API-referentie (`static/downloads/MiniEngine-API-v0.13.pdf`, de openbare editie voor Mini Engine 0.13.2), het brandbook (`static/downloads/MiniEngine-Brandbook.pdf`) en de logobestanden (`static/downloads/MiniEngine-logos.zip`) staan in `DOWNLOADS` in `build.mjs`. De build en de linkcontrole falen als een ervan ontbreekt. De kop en de voettekst linken naar de pdf uit `PDF` in `build.mjs`. De pdf komt uit het merkpakket van Mini Engine en wordt daar gemaakt, niet in deze repository; hij beschrijft alleen wat een client, een game of de CLI gebruikt. Een nieuwe editie vervangt de oude: zet hem in `static/downloads/`, pas `PDF` aan en haal de oude weg. Een patch werkt dezelfde editie bij, met dezelfde bestandsnaam.

## OpenAPI

`static/openapi.json` is de OpenAPI-specificatie (3.2.0) van de openbare HTTP-API. De build zet hem in de root van de site, op `https://docs.miniengine.nl/openapi.json`; dat adres blijft gelijk en heeft altijd de nieuwste versie. Werk het bestand bij met elke versie van Mini Engine: `info.version` is de versie van de server. De voettekst en `content/api/overzicht.md` linken ernaar, via `OPENAPI` in `build.mjs`.

Het bestand is JSON en niet YAML, zodat de linkcontrole het zonder extra afhankelijkheid kan lezen. `scripts/check-links.mjs` eist dat het bestaat, geldig JSON is, een OpenAPI 3-document met paden is, unieke `operationId`'s heeft, dat elke `$ref` ergens naar wijst, en dat elk adres op `https://docs.miniengine.nl/` erin bestaat, ankers inbegrepen. Voor een volledige controle tegen de OpenAPI-standaard:

```sh
npx @redocly/cli lint static/openapi.json
```

Net als de rest van de site beschrijft de specificatie alleen wat een client, een game of de CLI gebruikt: geen beheerroutes, geen interne routes en geen pagina's van de site.

## URL's en BASE

Alle pagina's linken relatief, dus de site werkt onder elk pad, ook als losse bestanden. Alleen `404.html` gebruikt absolute links, omdat hij op elk pad kan verschijnen. Die basis staat op één plek: `BASE` in `build.mjs` (standaard `/mini-engine-docs/`, of zet `DOCS_BASE`). Voor een eigen domein zonder pad: `DOCS_BASE=/ node build.mjs`.

## Publiceren

De site wordt gebouwd met `build.mjs` en gepubliceerd met GitHub Pages. Bij elke push naar `main` bouwt `.github/workflows/pages.yml` de site met `DOCS_BASE: /`, controleert de links en zet `site/` online. `site/` staat in `.gitignore`.

## Licenties

De lettertypes Space Grotesk en DM Sans vallen onder de SIL Open Font License 1.1; de licentieteksten staan naast de bestanden in `static/fonts/`. Logo's en kleuren komen uit het merkpakket van Mini Engine (merk v1.2).
