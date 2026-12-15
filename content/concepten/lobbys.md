---
title: Eigen lobby's
nav_title: Lobby's
description: Sinds 0.14 maak je voor een spel een eigen lobby, een vast adres met je logo, je kleuren en een host-scherm voor de tv. Gasten scannen de QR-code en doen mee zonder account. Wat je als host doet, en wat je spel nodig heeft.
section: SDK
group: Concepten
order: 7.9
---

# Eigen lobby's

Sinds Mini Engine 0.14 maak je voor een spel een eigen lobby: een vast adres, zoals `miniengine.nl/l/kerst`, met je eigen logo, je eigen kleuren en een welkomsttekst. Er hoort één spel bij. Gasten scannen de QR-code op de tv, typen hun naam en zitten aan tafel. Ze hebben geen account nodig, en ze zien geen Mini Engine, geen andere spellen en geen startpagina.

Deze pagina is voor twee lezers: de host, die een lobby maakt en op de avond zelf de tv bedient, en de maker van een spel, die wil weten wat zijn spel nodig heeft om goed in een lobby te starten.

Een lobby ligt over een gewone kamer. Een spel draait er in hetzelfde iframe als op een kamerpagina, en vindt zijn stoel op dezelfde manier: `loadSession(code, role)` met de code uit `?room=`. De kamer heeft `tv` als [spelleidermodus](spelleidermodi.md#tv): het host-scherm is de tv, en iedereen speelt op de eigen telefoon.

## Een lobby maken

Je maakt lobby's in je account, onder **Lobby's** (`/home/account/lobbies`). Die knop staat er als je account eigen spellen heeft. Je hebt hoogstens 5 lobby's.

1. Kies **Nieuwe lobby**, een **titel** van hoogstens 60 tekens en een **adres**. Het adres heeft 3 tot 32 kleine letters, cijfers of streepjes, begint en eindigt met een letter of een cijfer, heeft geen twee streepjes achter elkaar en minstens één letter. Het formulier kijkt terwijl je typt of het adres vrij is. `kerst` geeft `miniengine.nl/l/kerst`.
2. Kies het **spel**. Je kiest uit je eigen spellen, ook je privéspellen. Alleen een spel met `tv` in `host_modes` kan in een lobby.
3. Stel het spel in:
   - **Starten**: *Twee keer starten* of *Eén keer starten*; zie [starten](#starten).
   - **Gasten vullen de code van de tv in**: gasten hebben dan de code van het scherm nodig. Wie de QR-code op de tv scant, heeft die al.
   - **Laatkomers doen meteen mee**: een gast schuift midden in een potje aan. Dat kan alleen als je spel `supports_late_join` heeft. Anders wacht hij tot het volgende potje.
   - Onder **Meer opties** staan de spelregels (de instellingen van het spel), een eigen stapel als je spel die kent, en het hoogste aantal spelers. Een lobby heeft hoogstens 60 stoelen, of minder als je spel minder aankan.
4. Kies hoe **het host-scherm** eruitziet: *Klassiek* (een grote QR-code, de namen als tegels), *Namenmuur* (de namen groot, als een muur) of *Affiche* (rustig, de namen in een lijst).
5. Geef de lobby je **uiterlijk**:
   - een **logo**: een PNG, JPEG, GIF of WebP tot 10 MB, nooit een SVG. Een GIF wordt een stilstaand beeld. Heb je geen logo, maak er dan een met de [logomaker](#de-logomaker). Het logo is een afbeelding van je account, net als in een eigen set, en telt mee in je [ruimte voor afbeeldingen](../api/accounts.md#ruimte-voor-afbeeldingen);
   - twee **kleuren**: de knopkleur en de achtergrond. Zonder eigen kleuren is een lobby blauw op donkerblauw (`#4f7cff` op `#0f1a33`). Heeft de knopkleur minder dan 3:1 contrast met de achtergrond, dan waarschuwt het formulier;
   - een **welkomsttekst** van hoogstens 4 regels en 280 tekens.
6. Zet de lobby **open voor nieuwe gasten**, en geef haar als je wilt een datum waarop ze **verloopt**, hoogstens een jaar vooruit.

Na **Maak lobby** staat de lobby in je lijst, met haar adres, de QR-code, **Print QR-kaart**, **Open host-scherm** en **Host-link voor de tv**. Met **Bewerken** pas je alles later aan. Kies je een ander spel, dan gaat de lopende kamer dicht en moet het host-scherm opnieuw inloggen. Kies je een ander adres, dan werken de oude link en geprinte QR-codes niet meer.

### Open, dicht en verlopen

| Toestand | Nieuwe gasten | Bekende gasten | De host |
| --- | --- | --- | --- |
| Open | Komen binnen | Komen terug | Maakt een kamer en speelt |
| Dicht | Zien dat de lobby dicht is | Komen terug en schuiven aan | Speelt door, en ziet *Dicht voor nieuwe gasten* |
| Verlopen | Zien *Deze lobby is verlopen* | Komen terug zolang hun kamer loopt | Speelt de lopende kamer uit, maar maakt geen nieuwe en krijgt geen host-link |

Een verlopen lobby open je weer met een nieuwe datum, of met *Geen datum*. Blokkeert de beheerder een lobby, dan is ze meteen weg voor gasten en het host-scherm. In je account zie je dan de reden, en wijzigen of verwijderen kan niet.

## De QR-code en de printkaart

De QR-code van een lobby bevat alleen het adres, zonder kamercode. Hij blijft dus werken, ook als er later een nieuwe kamer komt. Met **QR als SVG** download je hem, bijvoorbeeld voor een uitnodiging.

**Print QR-kaart** opent `/l/<slug>/print`: een A4 om op tafel te leggen. Daarop staan je logo, de titel, de welkomsttekst, een grote QR-code met *Scan met je camera* en het adres in grote letters, voor wie liever typt. Vraagt de lobby de code van de tv, dan staat er *De code staat op de tv.* De QR-code is altijd zwart op wit, wat je kleuren ook zijn. Een lange titel of een lang adres wordt kleiner tot het past. De knop **Afdrukken** komt zelf niet op papier.

## De logomaker

Naast *Kies een afbeelding* staat **Maak een logo**. Daarmee leg je lagen op elkaar en zie je meteen hoe het wordt:

- een **vorm**: cirkel, vierkant, schild, ster, wolk, ruit, label of geen;
- een of twee **figuurtjes**, uit 32 in zes groepen: kerst, oudjaar, winter, zomer, pasen en algemeen;
- hoogstens drie **letters of cijfers**, zoals *K26* of je initialen.

Elke laag heeft een kleur (de knopkleur, de achtergrondkleur, wit of zwart), een grootte en een plek. Het voorbeeld staat op de achtergrondkleur van je lobby. **Gebruik dit logo** maakt er een PNG van 512 bij 512 pixels van, met een doorzichtige achtergrond. Die gaat door dezelfde upload als een gekozen bestand, en staat in de lobby zodra je opslaat.

## Het host-scherm

Het host-scherm is de tv of laptop waar iedereen naar kijkt, op `/l/<slug>/host`.

**Inloggen.** Op het apparaat waar je in je account bent ingelogd, kies je **Open host-scherm**. Op een ander apparaat, zoals de tv, kies je in je account **Host-link voor de tv**. Je krijgt een link en een koppelcode van 8 letters:

- open de link op de tv;
- of open `miniengine.nl/l/<slug>/host` op de tv en typ daar de koppelcode. Dat is handig op een smart-tv, waar je niet kunt plakken.

De link en de koppelcode werken één keer en zijn 10 minuten geldig. Daarna blijft de tv 7 dagen host, en elke keer dat het scherm aanstaat begint die week opnieuw.

**Verzamelen.** Zodra het host-scherm aangaat, maakt het een kamer. Op het scherm staan een grote QR-code met de code erin, de korte code en het adres, de namen zodra gasten binnenkomen, de wachtenden apart, en **Start**. Zolang starten nog niet kan, staat de reden erbij, zoals *Nog 1 speler nodig.* Tik een naam aan om iemand van tafel te halen, bijvoorbeeld bij een dubbele naam.

**Een tweede scherm.** Open je het host-scherm op een tweede apparaat terwijl het eerste nog aanstaat, dan zegt het tweede *Het host-scherm staat al aan op een ander apparaat*. Pas na **Neem het hier over** gaat het over.

**Tijdens het spel** vult het spel het hele scherm. Beweeg je de muis, dan verschijnt een kleine knop in een hoek; twee keer Esc werkt ook. In het menu staan **Terug naar de lobby** (het potje stopt dan voor iedereen) en **Volledig scherm**.

## Zo komen gasten binnen

- **Met de QR-code van de tv.** De gast scant, vult *Hoe heet je?* in en ziet *Je zit aan tafel*. De code zat al in de QR-code.
- **Met het adres**, of met de QR-code van een uitnodiging of de printkaart. Vraagt de lobby de code, dan typt de gast ook de zes letters van de tv.
- **Met de code van de kamer.** Wie de code van de tv op `/home/join` intypt, of een QR-code uit het spel zelf scant, komt ook in de lobby terecht.
- **Er loopt een potje.** De gast doet mee met het volgende, of meteen als de lobby laatkomers toelaat.
- **De tafel is vol.** De gast wacht, en schuift vanzelf aan zodra er een plek vrijkomt, bijvoorbeeld na een potje.

Een naam heeft 1 tot 24 tekens, waarvan minstens één zichtbaar. Twee namen zijn dezelfde als ze er hetzelfde uitzien: `Ada`, `ADA` en `Ａｄａ` zijn één naam. Emoji zoals 🧑‍🎄 mogen.

De telefoon onthoudt de gast. Na herladen, of na het tabblad sluiten en opnieuw scannen, zit hij weer op zijn eigen plek, ook in een latere kamer van dezelfde lobby. Valt de wifi even weg, dan blijft het laatste scherm staan met *Even geen verbinding. We proberen het opnieuw.* Scant een gast opnieuw in een andere browser, dan is zijn naam bezet. Vraagt de lobby de code en is zijn oude plek stil, dan neemt hij die terug met *Dat ben ik: neem mijn plek terug*: in de lobby na 30 seconden, tijdens een potje na 3 minuten. Het host-scherm meldt wie de plek nam, en de oude telefoon ziet *Iemand anders heeft je plek overgenomen*.

## Starten

Bij **Start** staan alle spelers aan tafel op klaar. Daarna zijn er twee standen:

| Stand | Wat er gebeurt | Werkt met |
| --- | --- | --- |
| *Twee keer starten* (`game`) | De pagina van het spel neemt de tv over, met het eigen beginscherm van het spel. De host drukt daar nog één keer op de eigen Start van het spel | Elk spel met `tv` |
| *Eén keer starten* (`direct`) | Het spel begint meteen, zoals bij Kahoot. De telefoons volgen binnen een paar seconden | Een spel dat zichzelf klaarzet; zie [wat je spel nodig heeft](#wat-je-spel-nodig-heeft) |

Het formulier kiest *Eén keer starten* vooraf voor spellen waarvan bekend is dat het werkt. Voor je eigen spellen mag je het altijd zelf kiezen; het formulier waarschuwt dan. Is het spel 8 seconden na Start nog niet begonnen, dan toont het host-scherm *Het spel is niet begonnen*, met **Terug naar de lobby**. Kies dan *Twee keer starten* in je account.

Kies je in het spel *nog een potje*, dan staat iedereen weer in de lobby, met dezelfde namen en stoelen, en schuiven de wachtenden aan als er plek is.

## Wat je spel nodig heeft

In een lobby met *Twee keer starten* werkt elk spel met `tv` zoals in een gewone kamer. Bij *Eén keer starten* zet de lobby de kamer zelf op `running`. Pas daarna laadt de hostpagina van je spel, en de telefoons laden de spelerspagina. Je spel heeft dus geen eigen lobbyscherm gezien. Het kan *Eén keer starten* aan als het aan deze punten voldoet:

1. **Het manifest.** `host_modes` bevat `tv`, en `max_players` is ruim genoeg voor de groep. Zet `supports_late_join` alleen aan als je spel spelers midden in een ronde aankan.
2. **De scheidsrechter start vanzelf.** Hij draait op de hostpagina en begint bij het laden, zonder klik.
3. **Een lopende kamer zonder stand wordt een nieuw spel.** Is bij een snapshot `status` `running` en staat er geen spel in `public_state` (dan is het `{}`), dan publiceert de scheidsrechter zelf een nieuw spel: `if (!game) publish(newGame(room.players, room.settings))`. Zet een spel dus nooit alleen in je eigen Start-knop klaar.
4. **Alles voor de start komt uit `room.players` en `room.settings`.** Keuzes uit je eigen lobbyscherm, zoals een figuur, een team of wie de vragen stelt, zijn er niet. Wijs ze zelf toe, en neem aan dat iedereen klaar is.
5. **De telefoons komen een paar seconden later**, meestal binnen 3 tot 6 seconden na Start. Begin daarom met een opening of aftelling van minstens 5 seconden, en haal niemand van tafel omdat die in de eerste seconden nog niet verbonden is.
6. **Nog een potje begint opnieuw bij punt 3.** `finished → lobby` wist de stand; de volgende `running` moet langs dezelfde controle een nieuw spel geven.
7. **Een herladen hostpagina speelt verder.** Het host-scherm kan het iframe opnieuw laden, bijvoorbeeld na een overname. De scheidsrechter gaat dan verder vanuit de gepubliceerde stand, niet vanuit wat hij in het geheugen had. Lees `public_state` met `?.`: het is `{}`, nooit `null`.

Zo controleer je het: maak een kamer met `tv`, laat twee spelers meedoen, zet ze op klaar en zet de kamer met [`lifecycle`](../api/kamers.md#post-api-v1-rooms-code-lifecycle) op `running`. Open pas daarna de hostpagina. Binnen 8 seconden moet `public_state` gevuld zijn.

Verder:

- **Links naar buiten.** Een link met `target="_top"`, zoals *Naar de start*, brengt de gast terug naar de lobby. Laat zulke links gewoon staan.
- **Een QR-code in je spel** mag blijven staan. Wie hem scant, komt via *Doe mee* in de lobby.
- **`min_players`** bewaakt de lobby zelf bij Start.
- **Maken en meedoen via de API.** `POST /api/v1/rooms/{code}/join` geeft voor een kamer van een lobby `409 lobby_room`, met in de fout een `url` naar de lobby; zie [meedoen](../api/kamers.md#post-api-v1-rooms-code-join). De routes van de lobbypagina's zelf staan niet in deze documentatie en niet in de [OpenAPI-specificatie](../api/overzicht.md#openapi-specificatie).

## Als de lobby niet werkt

Werkt de lobby op de avond zelf niet, maak dan op `miniengine.nl/home/new` een gewone kamer met hetzelfde spel. De gasten doen mee met de QR-code of de code op de tv. Ze zien je logo en kleuren dan niet, maar jullie kunnen spelen.
