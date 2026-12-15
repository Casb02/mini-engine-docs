---
title: Events en fouten
description: De events van de websocketclient, de verbindingsstatussen, sluitredenen, MiniEngineError en alle foutcodes die je in een spel tegenkomt.
section: SDK
group: Referentie
order: 3
---

# Events en fouten

## Events

```ts
const off = client.on('snapshot', (room) => render(room));
client.once('closed', (reason) => showClosed(reason));
off(); // afmelden
```

`on` en `once` geven een functie terug waarmee je je afmeldt. Een fout in je eigen handler breekt de client niet; die wordt gelogd.

| Event | Waarde | Wanneer |
| --- | --- | --- |
| `snapshot` | `Snapshot` | Elke nieuwe projectie van de kamer voor jouw rol, ook als die in een klein `presence`- of `version`-frame kwam (sinds SDK 0.8). Een gelijke projectie komt niet nog eens |
| `action` | `ActionEnvelope` | Alleen bij de host van een eigen spel: een doorgestuurde speleractie |
| `status` | `ConnectionStatus` | De verbinding verandert |
| `error` | `Error` | Een fout van de server of de verbinding |
| `closed` | `string` | De verbinding is definitief gesloten, met de reden |
| `achievement` | `{ player_id, achievement: { id, title, description } }` | Sinds 0.5. Iemand in de kamer verdiende een [achievement](../concepten/achievements.md#vieren-in-het-spel) voor het eerst |
| `throttled` | `{ dropped }` | Sinds 0.5. Er vielen realtimeberichten van jou weg omdat je te veel stuurde; hoogstens eens per 5 seconden |
| `attention` | `{ awake, by }` | Sinds 0.11. Dit scherm werd wakker of ging [rusten](../concepten/rust.md); `awake: false` pas als de engine de rust bevestigde. `by` is `'game'` (je spel riep `attention()` aan) of `'player'` (de speler tikte om mee te kijken, of keek weer weg) |
| `timer` | `{ id, deadline, data }` | Sinds 0.10, alleen bij de host van een eigen spel. Een [timer](../concepten/timers.md#als-de-tijd-op-is) liep af; komt direct na de snapshot waarin hij `fired: true` heeft. De SDK bevestigt het zelf |
| `sealed` | `{ id, started_at, reason, data, entries, players, missing }` | Sinds 0.11, alleen bij de host van een eigen spel. Een [envelop](../concepten/enveloppen.md#als-de-envelop-opengaat) ging open; komt direct na de snapshot met de inzendingen. Minstens één keer, en per pagina één keer; de SDK bevestigt het zelf |

Realtime-events en -waarden hebben hun eigen handlers: `client.realtime.on` en `client.realtime.onValue`. Zie [realtime](realtime-client.md#realtime).

```ts
client.on('achievement', ({ player_id, achievement }) => celebrate(player_id, achievement.title));
client.on('throttled', ({ dropped }) => console.warn(`${dropped} realtimeberichten niet verstuurd`));
client.on('timer', ({ id }) => { if (id === 'answer') enqueue(followTimer); });
```

De server stuurt het event `timer` minstens één keer: bij het afgaan, en opnieuw na elke nieuwe verbinding van de host tot die het bevestigt. De SDK bevestigt het direct nadat je handlers het kregen, en geeft het per id en deadline hoogstens één keer per client door (één `MiniEngine`, meestal één pagina). Na een herlading kan het dus nog eens komen: maak de stap die erop volgt idempotent, en ga ook uit van `fired: true` in de snapshot; zie [de snapshot is de bron](../concepten/timers.md#de-snapshot-is-de-bron).

### Verbindingsstatus

| Status | Betekenis |
| --- | --- |
| `connecting` | Eerste verbinding wordt opgezet |
| `connected` | Geauthenticeerd en eerste snapshot ontvangen |
| `reconnecting` | Verbinding weggevallen, nieuwe poging volgt |
| `disconnected` | Gestopt na `close()`, een definitieve sluiting of een definitieve weigering |

### Sluitredenen

| Reden | Soort | Wat er gebeurde |
| --- | --- | --- |
| `session_revoked` | definitief | De sleutel is ingetrokken: speler verwijderd of vertrokken, scherm uitgezet |
| `room_deleted` | definitief | De host heeft de kamer gesloten |
| `room_expired` | definitief | Twaalf uur geen activiteit. Sinds 0.10 telt de deadline van een timer ook als activiteit, tot hoogstens 72 uur na de laatste activiteit |
| `session_replaced` | definitief | Dezelfde sleutel heeft ergens anders verbonden |
| `host_lagged` | tijdelijk | De host liep te ver achter op de events |
| `heartbeat_timeout` | tijdelijk | 45 seconden niets van de client gehoord |
| `rate_limit` | tijdelijk | Te veel berichten per seconde |
| `server_shutdown` | tijdelijk | De server stopt of herstart |

Bij een tijdelijke reden verbindt de SDK vanzelf opnieuw. Na `session_replaced` blijft de sleutel bewaard, zodat je bewust kunt hervatten met `client.resume()`.

### Weigeringen

Vóór de eerste snapshot kan de server een verbinding ook weigeren, met een `error` zonder `request_id`. Twee weigeringen zijn tijdelijk: `auth_timeout` (de pagina stuurde haar sleutel na de vijf seconden, bijvoorbeeld omdat een trage telefoon nog een zwaar script laadde) en `internal_error`. Daarna verbindt de SDK opnieuw, met dezelfde oplopende wachttijd als na een tijdelijke sluiting en zonder event `error`. Na vijf tijdelijke weigeringen op rij krijg je één keer het event `error`, met de code, zodat je de speler kunt zeggen dat verbinden nog niet lukt, bijvoorbeeld op een verbinding waarop een bericht heen en terug meer dan vijf seconden duurt. De SDK blijft het daarna proberen; een verbinding die haar snapshot krijgt, zet de telling terug. Elke andere weigering, zoals `unauthorized` of `room_not_found`, is definitief: je krijgt het event `error` en de status `disconnected`, en de SDK probeert het niet opnieuw. Tot en met SDK 0.7 was ook `auth_timeout` definitief.

## MiniEngineError

```ts
class MiniEngineError extends Error {
  code: string;
  status?: number;
}
```

Fouten uit `ApiClient`, `http` en de opdrachten van `MiniEngine` zijn `MiniEngineError`s. `code` is de foutcode van de server, of een van de codes hieronder. `status` is de HTTP-status, alleen bij HTTP-fouten.

```ts
try {
  await client.action('roll', { held: [0, 2] });
} catch (error) {
  if (error.code === 'game_not_running') showMessage('Wacht tot het spel begint.');
  else showError(error.message);
}
```

Handel fouten af op de belofte die je terugkrijgt. Het event `error` vangt een afgewezen belofte niet af.

### Codes van de SDK zelf

| Code | Betekenis |
| --- | --- |
| `not_connected` | Opdracht gestuurd voordat de client verbonden is |
| `disconnected` | De verbinding viel weg voordat er een bevestiging kwam |
| `request_timeout` | Geen bevestiging binnen `requestTimeout` |
| `snapshot_timeout` | `waitForSnapshot` kreeg geen passende snapshot op tijd |
| `closed` | `close()` is aangeroepen |
| `invalid_action_id` | Een `actionId` die leeg is of langer dan 64 tekens |
| `missing_base_url` | Buiten de browser zonder `baseUrl` |
| `http_error` | Een HTTP-fout zonder foutbody van de server |
| `client_error` | Standaardcode als niets anders van toepassing is |

## Foutcodes van de server

Elke fout van de server heeft een vaste `code` voor je code en een Nederlandse `message` voor mensen. De SDK zet beide in de `MiniEngineError`. Dit zijn de codes die je in een spel kunt tegenkomen:

| Status | Code | Betekenis |
| --- | --- | --- |
| 400 | `invalid_request` | Ongeldige invoer: naam, instellingen, config, actiedata, de inhoud van een set (ook een afbeelding die niet van jou is), een realtimebericht, een timer (id, duur of data), een envelop (id, deadline, data, spelers of een inzending die `null` of groter dan 8 KiB is), of een speler in `player_states` die niet (meer) in de kamer zit |
| 400 | `invalid_token` | Bevestigingslink onbekend, verlopen, al gebruikt of voor een ander account |
| 400, 413, 415, 422 | `invalid_json` | Geen geldige JSON, onbekende velden of een te grote body |
| 400 | `media_invalid` | Sinds 0.8. De afbeelding is leeg, niet te lezen of heeft meer dan 40 miljoen pixels |
| 401 | `unauthorized` | Geen, een ongeldige of een verlopen sleutel; ook een mislukte login |
| 401 | `auth_timeout` | De websocket meldde zich niet binnen vijf seconden aan |
| 403 | `forbidden` | Niet toegestaan voor jouw rol, of bij dit soort spel. Bijvoorbeeld een actie vanaf de hostsleutel, `setState` door een speler, of een timer of envelop in een ingebouwd spel, en sinds 0.11 inleveren in een envelop die jou niet noemt |
| 403 | `origin_forbidden` | Een browserverzoek van een andere origin |
| 403 | `account_blocked` | Sinds 0.14. Inloggen in een account dat de beheerder blokkeerde |
| 403 | `not_eligible` | Achievement toekennen: de speler is een gast, de kamer is zonder account gemaakt, of het is het account van de host op een andere plek dan die van de meespelende maker |
| 404 | `not_found` | Onbekend adres |
| 404 | `room_not_found` | De kamer bestaat niet of is verlopen |
| 404 | `sealed_not_found` | Sinds 0.11. Inleveren in of openen van een envelop die niet (meer) bestaat |
| 404 | `game_not_found` | Het spel bestaat niet, staat uit, of is sinds 0.9 een privéspel dat je niet mag zien |
| 404 | `game_page_not_found` | Het spel heeft geen pagina voor deze rol |
| 404 | `asset_not_found` | Geen publiek bestand op dit pad |
| 404 | `player_not_found` | Onbekende speler |
| 404 | `set_not_found` | De set bestaat niet, of hoort bij een ander account |
| 404 | `media_not_found` | Sinds 0.8. De afbeelding bestaat niet, of hoort bij een ander account |
| 404 | `achievement_unknown` | De versie van het spel die de kamer speelt, kent dit achievement-id niet |
| 409 | `version_conflict` | `expected_version` is verouderd; lees de snapshot opnieuw |
| 409 | `room_started` | Alleen mogelijk in de lobby, of later aansluiten staat uit |
| 409 | `room_full` | De kamer zit vol |
| 409 | `name_taken` | Die naam is al bezet in deze kamer |
| 409 | `already_joined` | Dit account heeft al een plek in deze kamer |
| 409 | `lobby_room` | Sinds 0.14. Meedoen in een kamer die bij een [eigen lobby](../concepten/lobbys.md) hoort; gasten doen mee via de lobby |
| 409 | `players_not_ready` | Niet iedereen staat klaar |
| 409 | `invalid_transition` | Overgang buiten `lobby → running → finished → lobby` |
| 409 | `host_offline` | De host is niet verbonden; een speleractie kan nu niet aankomen |
| 409 | `game_not_running` | Achievement toekennen terwijl de kamer nog in de lobby staat |
| 409 | `username_taken` | Gebruikersnaam bestaat al |
| 409 | `email_taken` | Dit e-mailadres is al bevestigd door een ander account |
| 409 | `email_already_verified` | Dit adres is al bevestigd voor jouw account |
| 409 | `quota_sets` | Het account heeft al 50 sets |
| 409 | `quota_set_media` | Sinds 0.8. De set gebruikt meer dan 100 afbeeldingen, of samen meer dan 50 MiB |
| 409 | `quota_media` | Sinds 0.8. De afbeeldingen van het account worden samen meer dan de ruimte van het account (`limit_bytes`). Sinds 0.8.1 hangt die af van het account en kan ze 0 zijn |
| 409 | `media_in_use` | Sinds 0.8. Een afbeelding verwijderen die een van je sets nog gebruikt |
| 409 | `release_changed` | Kamer maken met een eigen set terwijl het spel net een nieuwe versie kreeg; probeer het opnieuw |
| 409 | `sealed_closed` | Sinds 0.11. Inleveren in een envelop die al open is |
| 409 | `sealed_submitted` | Sinds 0.11. Je inzending vervangen in een envelop met `once: true` |
| 409 | `sealed_limit` | Sinds 0.11. De kamer heeft al 8 enveloppen; wis eerst een envelop die je verwerkte |
| 409 | `timer_limit` | Sinds 0.10. De kamer heeft al 16 timers en geen ervan is afgelopen en bevestigd; wis er eerst een. Zie [grenzen](../concepten/timers.md#grenzen) |
| 413 | `state_too_large` | De gepubliceerde state is groter dan 64 KiB |
| 413 | `set_too_large` | De inhoud van een set is groter dan 64 KiB |
| 413 | `sealed_too_large` | Sinds 0.11. Een inzending is groter dan het aandeel van jouw stoel (`max_bytes`), of een nieuwe envelop vindt per speler geen 64 bytes meer vrij in de 64 KiB van de kamer |
| 413 | `media_too_large` | Sinds 0.8. Een upload van een afbeelding is groter dan 10 MiB |
| 415 | `media_unsupported` | Sinds 0.8. Geen PNG, JPEG, WebP of GIF, maar bijvoorbeeld een SVG of HEIC |
| 429 | `rate_limit` | Te veel verzoeken, berichten, mails, setwijzigingen, uploads van afbeeldingen, toegekende achievements, timerwijzigingen of envelopverzoeken over HTTP, en sinds 0.11 meer dan 20 pogingen van één speler in één envelop |
| 429 | `media_request_wait` | Sinds 0.8.1. Het account vroeg de afgelopen 7 dagen al om ruimte voor afbeeldingen; zie [ruimte aanvragen](../api/accounts.md#post-api-v1-accounts-media-requests) |
| 500 | `internal_error` | Opslaan mislukt; de oude state blijft staan |
| 503 | `room_limit` | De server heeft het maximale aantal kamers |
| 503 | `connection_limit` | De server heeft het maximale aantal verbindingen |

Foutcodes die je bij het publiceren tegenkomt, staan bij [de me-CLI](../publiceren/cli.md#foutmeldingen-van-de-server). Per route staan de mogelijke fouten in de [API-sectie](../api/overzicht.md#foutcodes).
