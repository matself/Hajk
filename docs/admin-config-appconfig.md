# Konfigurationsfilerna appConfig.json och config.json

Hajk har två konfigurationsfiler som skrivs för hand. Ingen av dem har ett formulär i Admin.

| Fil              | Läses av          | I utvecklingsmiljö                  | I en driftsatt installation    | Docker-bygget använder  |
| ---------------- | ----------------- | ----------------------------------- | ------------------------------ | ----------------------- |
| `appConfig.json` | Klienten (kartan) | `apps/client/public/appConfig.json` | `static/client/appConfig.json` | `appConfig.docker.json` |
| `config.json`    | Admin             | `apps/admin/public/config.json`     | `static/admin/config.json`     | `config.docker.json`    |

Båda hämtas när sidan laddas. I en driftsatt installation räcker det att spara filen och ladda om sidan.

**Filerna går att läsa för alla som når webbplatsen.** Skriv aldrig lösenord eller hemliga nycklar i dem.

## JSON-syntax i korthet

- Nycklar och strängar skrivs med raka dubbla citattecken: `"defaultMap": "map_1"`.
- Komma mellan poster, men **inte** efter den sista.
- `{ }` är ett objekt med namngivna nycklar, `[ ]` är en lista.
- `true`, `false`, `null` och tal skrivs utan citattecken. `"false"` är en sträng, inte falskt.
- Kommentarer (`//` eller `/* */`) är inte tillåtna.
- Citattecken inne i en sträng skrivs `\"`, radbrytning `\n`, omvänt snedstreck `\\`.
- Nycklar och värden är skiftlägeskänsliga.

Ett enda syntaxfel gör att hela filen inte kan läsas.

## Kontrollera en fil

Skriptet `scripts/validate-config.mjs` kontrollerar `appConfig.json`, Admins `config.json`, [layers.json](admin-config-layers.md) och [kartfilerna](admin-config-map.md). Det känner igen filtypen på innehållet och körs på samma sätt i Windows och Linux:

```bash
node scripts/validate-config.mjs apps/client/public/appConfig.json
```

Det krävs Node 18 eller senare, inget annat. Flera filer kan anges efter varandra. För varje fel skrivs radnummer och nyckel:

```
  FEL  rad 4: availableTools[2]: otillåtet värde (skiftlägeskänsligt). Tillåtna: …
```

Skriptet skriver aldrig ut värden ur filen, bara nycklar, radnummer, lager-id och verktygstyper, så utskriften innehåller inga lösenord. Klistra däremot inte in filerna i en validator på webben.

På en server utan källkoden: kopiera `validate-config.mjs` och lägg katalogen `docs/schemas` bredvid den under namnet `schemas`.

Kontrollen gäller uppbyggnaden, inte att adresser och kartor faktiskt finns.

**Editor med stöd för JSON-scheman** (valfritt): schemana i `docs/schemas/` kan också ge förslag och markeringar medan du skriver. I VS Code kopplas de automatiskt för filerna i repot.

## appConfig.json (klienten)

Ett minsta exempel:

```json
{
  "mapserviceBase": "/api/v2",
  "searchProxy": "",
  "defaultMap": "map_1",
  "availableTools": ["LayerSwitcher", "Search"]
}
```

### Anslutning och startkarta

| Nyckel           | Typ    | Krävs | Betydelse                                                                                                                                                                                                    |
| ---------------- | ------ | ----- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `mapserviceBase` | sträng | ja    | Backendens API-adress, utan avslutande snedstreck. Relativ (`/api/v2`) när klient och backend ligger bakom samma adress, annars fullständig (`http://localhost:3002/api/v2`).                                |
| `defaultMap`     | sträng | ja    | Kartan som öppnas när adressen saknar `#m=`. Filnamnet i `App_Data` utan `.json`.                                                                                                                            |
| `proxy`          | sträng | nej   | Textprefix som sätts före `mapserviceBase` och före vissa lager- och tjänsteadresser. Normalt utelämnad.                                                                                                     |
| `searchProxy`    | sträng | nej   | Textprefix före söklagrens WFS-adress, med avslutande snedstreck: `/api/v2/searchproxy/`. Backendens proxy släpper bara igenom adresser som finns i lagerförrådet. Tom: webbläsaren anropar tjänsten direkt. |

**Tom `mapserviceBase`** gör att klienten inte använder någon backend. Den läser då `simpleMapAndLayersConfig.json` i samma katalog som `appConfig.json`, eller `<namn>.json` om adressen har `#m=<namn>`. `defaultMap` används inte i det läget.

`localhost` i `mapserviceBase` syftar på besökarens egen dator. Det fungerar under utveckling men inte på en server.

### availableTools

Listan över verktyg som installationen får ladda. För att ett verktyg ska synas i en karta krävs **båda**:

1. namnet står i `availableTools`, med exakt skiftläge (`LayerSwitcher`, inte `layerswitcher`),
2. kartans fil har en post i `tools` vars `type` är samma namn, utan hänsyn till skiftläge (`"layerswitcher"`).

Namnen är desamma som katalognamnen i `apps/client/src/plugins/`:

```
AddressSearch, Anchor, Bookmarks, Buffer, Collector, Coordinates,
DocumentHandler, Dummy, Edit, Export, Fir, FmeServer, GeosuiteExport,
InfoDialog, Informative, Kir, LayerComparer, LayerSwitcher, Location,
MailForm, Mapillary, Measurer, OsmSearch, PlanChecker, Print,
PropertyChecker, Routing, Search, Sketch, StreetView, TimeSlider
```

`infoclick`, `preset`, `externalLinks` och `information` är inbyggda och ska inte stå i listan.

Att tänka på:

- Ett okänt namn hoppas över. Det syns bara som en varning i webbläsarkonsolen.
- Saknas listan, är den tom eller blir inget namn giltigt, laddas **alla** verktyg.
- Ett verktyg som finns i kartan men inte i listan laddas inte. Konsolen visar `The map configuration contains unavailable plugins`.
- Mätverktyget heter `Measurer`, och kartans `type` ska vara `measurer`. Typen `measure` hör till det äldre, borttagna verktyget och laddar ingenting.

Vilka verktyg den här utgåvan lämnar utanför beskrivs i [admin-hidden-tools.md](admin-hidden-tools.md).

### announcements

Lista med meddelanden som visas när kartan laddas. Fälten beskrivs i [admin-announcements.md](admin-announcements.md).

### hfetch

Styr klientens HTTP-anrop, främst om inloggningsuppgifter (kakor, Windows-inloggning) ska skickas med. Utan nyckeln gäller `credentials: "same-origin"`.

```json
"hfetch": {
  "defaultOptions": { "credentials": "same-origin" },
  "useOptionOverrides": true,
  "optionOverrides": {
    "*karta.exempel.se*": { "credentials": "include" }
  }
}
```

- Anger du `hfetch` måste `defaultOptions` vara med, eftersom objektet ersätter standardvärdet helt.
- `optionOverrides` används bara när `useOptionOverrides` är `true`.
- Mönstren matchas mot hela adressen, `*` står för valfri text och längsta matchande mönster vinner.

### Texter på felsidan

Alla är valfria strängar. Utelämnade nycklar ger en inbyggd svensk text. De inbyggda texterna innehåller ofta mer felsökningshjälp (kartans namn, adressen som anropades), så ange en egen bara om du behöver det.

Ett undantag: egna texter kan inte visas när `appConfig.json` själv inte går att läsa.

| Situation                    | Rubrik                             | Text                                 |
| ---------------------------- | ---------------------------------- | ------------------------------------ |
| Åtkomst nekad (403)          | `loadErrorAccessDeniedTitle`       | `loadErrorAccessDeniedMessage`       |
| Kartan finns inte (404)      | `loadErrorNotFoundTitle`           | `loadErrorNotFoundMessage`           |
| Backend svarar inte          | `loadErrorServiceUnavailableTitle` | `loadErrorServiceUnavailableMessage` |
| Filen är ingen kartfil (422) | `loadErrorInvalidMapFileTitle`     | `loadErrorInvalidMapFileMessage`     |
| Svaret går inte att tolka    | `loadErrorMalformedConfigTitle`    | `loadErrorMalformedConfigMessage`    |
| Övriga fel                   | `loadErrorTitle`                   | `loadErrorMessage`                   |

Knapptexter: `loadErrorRetryButtonText`, `loadErrorDefaultMapButtonText` och `loadErrorReloadButtonText`.

## config.json (Admin)

Filen har ett objekt per flik i Admin, listan `router` som styr vilka flikar som visas, och eventuellt `hfetch` (samma som ovan).

### router

```json
"router": [
  { "name": "layermanager", "title": "Lager", "default": true },
  { "name": "mapsettings", "title": "Kartor" }
]
```

| Nyckel    | Betydelse                                                                                                                                                         |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `name`    | `layermanager`, `searchsources`, `edit`, `mapsettings`, `documenthandler` eller `manual`. Även `search` (äldre söktjänstfliken), `info` och `release` känns igen. |
| `title`   | Texten på fliken.                                                                                                                                                 |
| `default` | `true` på den flik som öppnas först.                                                                                                                              |

Varje flik utom `manual`, `info` och `release` behöver ett objekt med samma namn i filen.

### Adresserna

De flesta nycklarna är adresser till backend. Mönstret är detsamma överallt: `<backend>/api/v2/...`, relativt (`/api/v2/mapconfig`) eller fullständigt (`http://localhost:3002/api/v2/mapconfig`). **Byter du server måste alla adresser ändras.** Enklast är sök och ersätt på `http://localhost:3002`.

Vanliga nycklar:

| Nyckel               | Adress eller värde                                                                                    |
| -------------------- | ----------------------------------------------------------------------------------------------------- |
| `url_layers`         | `/api/v2/mapconfig/layers`                                                                            |
| `url_map`            | `/api/v2/mapconfig`                                                                                   |
| `url_map_list`       | `/api/v2/mapconfig/list`                                                                              |
| `url_layer_settings` | `/api/v2/settings/wmslayer` (Lager), `.../wfslayer` (Söklager), `.../wfstlayer` (Redigeringstjänster) |
| `url_proxy`          | Proxy för Admins anrop. Normalt `""`.                                                                 |
| `url_default_server` | Förifylld serveradress för nya lager. Får vara `""`.                                                  |

### Nycklar per flik

**`layermanager`** (Lager): utöver de vanliga `url_wmtslayer_settings`, `url_arcgislayer_settings`, `url_vectorlayer_settings`, `url_xyzlayer_settings`, `url_pmtileslayer_settings`, `url_import` (bilduppladdning) och `default_server_type` (till exempel `geoserver`).

**`searchsources`** (Söklager): `url_layers`, `url_layer_settings`, `url_wmslayer_settings`, `url_map_list`, `url_map`.

**`edit`** (Redigeringstjänster): `url_layers`, `url_layer_settings` och `projections`, en lista som `["EPSG:3006", "EPSG:3007"]`.

**`mapsettings`** (Kartor, verktygsformulären och menyredigeraren):

| Nyckel                                                            | Betydelse                                                                                 |
| ----------------------------------------------------------------- | ----------------------------------------------------------------------------------------- |
| `url_map_create`, `url_map_duplicate`, `url_map_delete`           | Skapa, duplicera och ta bort kartor.                                                      |
| `url_map_settings`, `url_tool_settings`, `url_layermenu_settings` | Spara kartinställningar, verktyg och lagermeny.                                           |
| `url_document_list`, `url_folder_list`                            | Dokument och mappar till dokumentverktyget.                                               |
| `url_stories`                                                     | Berättelserna till verktyget Kartberättelse.                                              |
| `url_base`                                                        | `/api/v2`, används av FME-verktygets formulär.                                            |
| `url_client_ui`                                                   | Klientens adress, för länken som öppnar kartan.                                           |
| `authentication_active`                                           | `true` om Admin ska hämta AD-grupper. Kräver då även `url_available_ad_groups`.           |
| `use_document_folders`                                            | Visa dokumentmappar.                                                                      |
| `hiddenTools`                                                     | Verktyg som döljs, se [admin-hidden-tools.md](admin-hidden-tools.md). Skrivs med gemener. |

**`documenthandler`** (Dokumenthanterare): `url_load`, `url_save`, `url_create`, `url_delete`, `url_create_folder`, `url_folder_list`, `url_document_list`, `url_map`, `url_map_list`, `list_images`, `list_videos`, `list_audios`, `use_document_folders`.

**`menueditor`** finns kvar i filen men läses inte. Ändringar där har ingen effekt.

`config_example.json` i samma katalog är äldre och saknar flera av nycklarna ovan. Utgå från `config.json`.

## Felsökning

| Symptom                                                                       | Trolig orsak                                                                                                                           |
| ----------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Klienten visar "Konfigurationen kunde inte läsas" och nämner `appConfig.json` | Syntaxfel i filen, eller filen saknas.                                                                                                 |
| "Kartservern svarar inte"                                                     | Fel `mapserviceBase`, backend är inte igång, eller http/https blandas. Öppna den tekniska informationen på felsidan.                   |
| "Kartan finns inte"                                                           | Fel `defaultMap` eller `#m=`, eller kartfilen saknas i `App_Data`.                                                                     |
| Ett verktyg syns inte i kartan                                                | Saknas i `availableTools` eller i kartans `tools`, eller felstavat. Se webbläsarkonsolen (F12).                                        |
| Verktyg som inte borde finnas laddas                                          | `availableTools` saknas, är tom eller innehåller bara okända namn.                                                                     |
| Sökningen ger inga träffar och konsolen visar CORS-fel                        | Sätt `searchProxy` till `/api/v2/searchproxy/`.                                                                                        |
| Ett meddelande visas inte                                                     | Se fallgroparna i [admin-announcements.md](admin-announcements.md).                                                                    |
| Admin är helt blank                                                           | Syntaxfel i `config.json`, eller `router` saknas.                                                                                      |
| En flik i Admin är tom eller listorna laddas inte                             | Fliken saknar sitt objekt eller en nyckel, eller adressen pekar fel. Se nätverksfliken (F12).                                          |
| Ändringen har ingen effekt                                                    | Du har redigerat fel kopia (`public/` i källkoden i stället för `static/` på servern), eller så är filen cachad. Ladda om med Ctrl+F5. |

## När en ny nyckel läggs till

Uppdatera i samma ändring: det här dokumentet, schemat i `docs/schemas/`, och både standardfilen och Docker-varianten. Ett nytt plugin ska in i listan i `appconfig.schema.json`.

---

_Detta dokument beskriver läget i koden per 2026-11-28._
