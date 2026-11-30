# Kartfiler (`<karta>.json`)

Varje karta är en fil i `App_Data`, till exempel `App_Data/map_1.json`, och öppnas med `#m=map_1` i adressen. Filnamnet får bara innehålla `A–Z`, `a–z`, `0–9`, `_` och `-`. Filen redigeras normalt i Admin. Den här sidan är till för felsökning och för de få tillfällen då filen måste rättas för hand.

Lagren definieras inte här. Kartfilen pekar på dem med `id`, och själva lagren står i [layers.json](admin-config-layers.md).

## Innan du redigerar för hand

- **Gör en kopia av filen.** Backend sparar också den tidigare versionen i `App_Data/.backups/<karta>/` varje gång Admin skriver. De visas under **Säkerhetskopior** i Admin.
- **Stäng Admin, eller ladda om det efteråt.** Admin läser in kartan när den öppnas. Sparar du sedan i en flik som lästes in före din ändring skrivs den över.
- Backend läser filen vid varje anrop. Ingen omstart behövs, ladda bara om sidan.

Vad Admin skriver över när du sparar:

| Du sparar            | Det här ersätts i filen                  | Handtillagda nycklar där            |
| -------------------- | ---------------------------------------- | ----------------------------------- |
| Kartinställningar    | `map`                                    | Behålls enligt koden                |
| Lagerhanteraren      | lagerhanterarens `options`               | Försvinner i grupper och lagerrader |
| Ett verktygsformulär | `tools`, utom lagerhanterarens `options` | Försvinner i det verktyget          |

Texterna `"true"` och `"false"` görs om till `true` och `false` när Admin sparar. Skriv dem utan citattecken även för hand.

Allmänt om JSON-syntax finns i [admin-config-appconfig.md](admin-config-appconfig.md).

## Uppbyggnad

Ett litet men komplett exempel:

```json
{
  "projections": [
    {
      "code": "EPSG:3006",
      "definition": "+proj=utm +zone=33 +ellps=GRS80 +towgs84=0,0,0,0,0,0,0 +units=m +no_defs"
    }
  ],
  "tools": [
    {
      "type": "layerswitcher",
      "index": 0,
      "options": {
        "target": "toolbar",
        "baselayers": [
          { "id": "a1b2c3", "visibleAtStart": true, "drawOrder": 0 }
        ],
        "groups": [
          {
            "id": "grupp1",
            "name": "Planer",
            "layers": [{ "id": "d4e5f6", "drawOrder": 1000 }]
          }
        ]
      }
    }
  ],
  "map": {
    "target": "map",
    "title": "Min karta",
    "projection": "EPSG:3006",
    "center": [460000, 6320000],
    "zoom": 3,
    "resolutions": [4096, 2048, 1024, 512, 256, 128, 64, 32, 16, 8],
    "extent": [218128, 6126002, 1083427, 7692850],
    "colors": { "primaryColor": "#333333", "secondaryColor": "#ffffff" }
  }
}
```

En ny karta skapas från `App_Data/templates/map.template`, som har hela listan med projektioner.

Tre delar måste finnas: `projections`, `tools` och `map`. Därutöver kan `analytics` (besöksstatistik) och `version` förekomma.

## map

Kartans utgångsläge och utseende. Kolumnen _Måste_ markerar nycklar som kartan inte klarar sig utan.

### Vy och koordinater

| Nyckel                      | Typ           | Måste | Betydelse                                                            |
| --------------------------- | ------------- | ----- | -------------------------------------------------------------------- |
| `target`                    | text          | ja    | Id på elementet kartan ritas i. Normalt `"map"`.                     |
| `projection`                | text          | ja    | Kartans projektion. Ska finnas i `projections`.                      |
| `center`                    | två tal       | ja    | Startpunkt, i kartans projektion.                                    |
| `zoom`                      | tal           | ja    | Startnivå, ett index i `resolutions`. 0 är mest utzoomat.            |
| `resolutions`               | lista med tal | ja    | Meter per pixel för varje zoomnivå, störst först.                    |
| `extent`                    | fyra tal      | ja    | Område som vyn hålls inom: minX, minY, maxX, maxY. `[]` ingen gräns. |
| `minZoom`, `maxZoom`        | tal           |       | Gränser för zoomnivån.                                               |
| `origin`                    | två tal       |       | Rutnätets övre vänstra hörn.                                         |
| `extraPrintResolutions`     | lista med tal |       | Fler upplösningar för utskrift.                                      |
| `constrainOnlyCenter`       | true/false    |       | `extent` begränsar bara mittpunkten.                                 |
| `constrainResolution`       | true/false    |       | Zooma bara till hela nivåer.                                         |
| `constrainResolutionMobile` | true/false    |       | Samma, på mobil.                                                     |

Adressen kan åsidosätta startläget, se [client-url-parameters.md](client-url-parameters.md).

### Utseende och kontroller

| Nyckel                                                                      | Betydelse                                                                   |
| --------------------------------------------------------------------------- | --------------------------------------------------------------------------- |
| `title`                                                                     | Webbläsarflikens titel och kartans namn i kartväljaren.                     |
| `colors`                                                                    | `primaryColor` och `secondaryColor` (måste finnas), `preferredColorScheme`. |
| `logoLight`, `logoDark`, `logo`, `logoAltText`                              | Logotyp. `logo` används om de två första saknas.                            |
| `linkInDrawer`                                                              | Länk i menyn: `text`, `href`, `newWindow`.                                  |
| `mapselector`, `mapSelectorStyle`                                           | Kartväljaren.                                                               |
| `mapcleaner`, `mapresetter`                                                 | Knappar för att rensa och återställa kartan.                                |
| `showThemeToggler`, `showWeatherControl`, `showUserAvatar`                  | Knapp för ljust/mörkt tema, väder, användarikon.                            |
| `showRecentlyUsedPlugins`                                                   | Genvägar till senast använda verktyg.                                       |
| `drawerVisible`, `drawerVisibleMobile`, `drawerPermanent`, `drawerStatic`   | Menyns beteende vid start.                                                  |
| `drawerTitle`, `drawerButtonTitle`, `drawerButtonIcon`                      | Menyns rubrik och knapp.                                                    |
| `activeDrawerOnStart`                                                       | Vad menyn visar vid start: `"plugins"` eller en verktygstyp.                |
| `introductionEnabled`, `introductionShowControlButton`, `introductionSteps` | Introduktionsguiden.                                                        |

### Beteende och övrigt

| Nyckel                                                                                                                  | Betydelse                                        |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ |
| `altShiftDragRotate`, `onFocusOnly`, `doubleClickZoom`, `keyboard`                                                      | Mus och tangentbord.                             |
| `mouseWheelZoom`, `shiftDragZoom`, `dragPan`, `pinchRotate`, `pinchZoom`                                                | Zoomning, panorering och rotation.               |
| `zoomDelta`, `zoomDuration`                                                                                             | Steg och tid för zoomning. Tomt ger standard.    |
| `crossOrigin`                                                                                                           | CORS-läge för kartbilder, normalt `"anonymous"`. |
| `geoserverLegendOptions`                                                                                                | Tillägg till teckenförklaringar från GeoServer.  |
| `showCookieNotice`, `showCookieNoticeButton`, `cookieUse3dPart`, `defaultCookieNoticeMessage`, `defaultCookieNoticeUrl` | Information om kakor.                            |
| `enableDownloadLink`                                                                                                    | Nedladdningslänk för lager.                      |
| `enableAppStateInHash`                                                                                                  | Adressfältet följer kartan, med `#`.             |
| `confirmOnWindowClose`                                                                                                  | Fråga innan fönstret stängs. På om den saknas.   |

Nycklarna ställs in under [Kartinställningar](admin-mapoptions.md).

## projections

```json
{
  "code": "EPSG:3006",
  "definition": "+proj=utm +zone=33 …",
  "extent": [],
  "units": null
}
```

`code` och `definition` (Proj4) måste finnas. Mallen anger varje system två gånger, som `EPSG:3006` och som `http://www.opengis.net/gml/srs/epsg.xml#3006`, eftersom vissa WFS-svar använder den längre formen. Ta inte bort dubbletterna.

## tools

En lista med de verktyg som kartan har. Varje post:

```json
{ "type": "measurer", "index": 7, "options": { "target": "toolbar" } }
```

- **`type`** avgör vilket verktyg det är. En felstavad typ ger inget felmeddelande på sidan, verktyget saknas bara. Webbläsarens konsol (F12) säger `The map configuration contains unavailable plugins`.
- **`options`** måste finnas, även tom (`{}`). För `infodialog` är den en lista med en post per dialog.
- **`index`** är sorteringsordningen. Se [admin-tooloptions.md](admin-tooloptions.md).

Ett verktyg laddas bara om det också finns i `availableTools` i [appConfig.json](admin-config-appconfig.md) (en tom lista betyder alla). De inbyggda `infoclick`, `preset`, `externalLinks` och `information` behöver inte stå där.

### Stavning

Skriv typen med små bokstäver, utom **`externalLinks`**. För `layerswitcher`, `search`, `edit`, `collector`, `infoclick`, `preset`, `information` och `externalLinks` måste stavningen vara exakt.

`measure` är en äldre typ som inte längre laddas. Mätverktyget heter `measurer`.

`fmeserver` är typen Admin skriver. Enligt koden tillämpar backend behörighet per FME-produkt bara om typen stavas `fmeServer`.

### Gemensamma nycklar i options

| Nyckel                 | Betydelse                                                                      |
| ---------------------- | ------------------------------------------------------------------------------ |
| `target`               | `toolbar` (menyn), `left`, `right` (widget), `control` (knapp) eller `hidden`. |
| `position`             | `left` eller `right`, var fönstret öppnas.                                     |
| `width`, `height`      | Fönstrets storlek i pixlar. Höjden kan vara `auto` eller `dynamic`.            |
| `title`, `description` | Rubrik och beskrivning på knappen.                                             |
| `visibleAtStart`       | Öppet när kartan laddas.                                                       |
| `instruction`          | Hjälptext. Lagras oftast base64-kodad, så skriv den i Admin.                   |
| `visibleForGroups`     | AD-grupper med tillgång. Tom lista betyder alla.                               |

Verktygens egna nycklar beskrivs i guiden för respektive verktyg, se tabellen i [admin-tooloptions.md](admin-tooloptions.md). **Kontrollskriptet granskar inte dem**, förutom lagerreferenserna nedan.

## Lagerhanteraren (`layerswitcher`)

Verktyget `layerswitcher` måste finnas i varje karta, och dess `options` måste ha `baselayers` och `groups`, även tomma. Här står lagerträdet.

```json
"baselayers": [{ "id": "a1b2c3", "visibleAtStart": true, "drawOrder": 0 }],
"groups": [
  {
    "id": "grupp1",
    "name": "Planer",
    "toggled": false,
    "expanded": false,
    "layers": [{ "id": "d4e5f6", "drawOrder": 1000, "visibleAtStart": false }],
    "groups": []
  }
]
```

- **Lagerrad:** `id` måste finnas. `drawOrder` (högre ritas överst), `visibleAtStart`, `infobox` och `visibleForGroups` är vanliga. En nyckel här **skriver över** samma nyckel i `layers.json`, men bara för den här kartan.
- **Grupp:** `id`, `name` och `layers` (även tom). Undergrupper i `groups`. `parent` är den överordnade gruppens id, `"-1"` på översta nivån. `toggled`, `expanded`, `exclusive` och nycklarna som börjar med `infogroup` styr hur gruppen visas.
- `quickAccessPresets` är [färdiga teman](admin-mapsettings.md).
- Vit och svart bakgrund samt OpenStreetMap är inte lager här, utan `backgroundSwitcherWhite`, `backgroundSwitcherBlack` och `enableOSM`.

Om kartan har `visibleForGroups` på lagerrader: spara inte lagerhanteraren i en Admin där `authentication_active` är avstängd. Enligt koden försvinner de då.

## Var kartfilen pekar på lager

| Plats                                           | Pekar på lista i layers.json           |
| ----------------------------------------------- | -------------------------------------- |
| `layerswitcher` `baselayers`, `groups[].layers` | alla utom `wfslayers` och `wfstlayers` |
| `search` `layers[].id`                          | `wfslayers`                            |
| `search` `selectedSources[]`                    | `wmslayers`                            |
| `edit` `activeServices[]`                       | `wfstlayers`                           |
| `collector` `serviceId`                         | `wfstlayers`                           |
| `layercomparer` `chosenLayers[].id`             | samma som lagerträdet                  |
| `planchecker` `wmsLayerId`                      | ett lager i kartans lagerträd          |

- `search` måste ha `layers`, även tom (`[]`). Saknas den går kartan inte att öppna.
- `activeServices` är antingen en lista med id, eller en lista med `{ "id": "…", "visibleForGroups": [] }`. Blanda inte.
- När ett lager tas bort i Admin rensas lagerträdet, `selectedSources` och `chosenLayers`. Övriga platser får du rensa själv.

## Behörighet (`visibleForGroups`)

Gäller bara när backend har Active Directory påslaget (`AD_LOOKUP_ACTIVE=true`). Annars har nycklarna ingen verkan, och allt skickas till alla.

- Hela kartan: `visibleForGroups` i **lagerhanterarens** `options`.
- Ett verktyg: `visibleForGroups` i verktygets `options`.
- Enskilda lagerrader, bakgrunder, sökkällor och redigeringstjänster: `visibleForGroups` i respektive post.
- På en **grupp** i lagerträdet har den ingen verkan.

## Hemligheter

Kartfilen skickas till webbläsaren. Allt som står i ett verktygs `options` kan alltså läsas av den som öppnar kartan, även lösenord, nycklar och tokens. Skydda `App_Data`, och lägg aldrig en driftsatt kartfil i ett publikt repo.

## Kontrollera filen

```bash
node scripts/validate-config.mjs apps/backend/App_Data/map_1.json
```

**FEL** betyder att något är fel uppbyggt. **VARNING** betyder att filen går att läsa men att något troligen inte fungerar som tänkt: ett lager-id som inte finns, en okänd verktygstyp, samma lager två gånger.

Lager-id slås upp i den `layers.json` som ligger bredvid kartfilen. Ligger den någon annanstans anger du den också:

```bash
node scripts/validate-config.mjs karta.json /annan/katalog/layers.json
```

Inga värden skrivs ut utöver nycklar, radnummer, verktygstyper och lager-id. Hur skriptet används på en server utan källkoden står i [admin-config-appconfig.md](admin-config-appconfig.md).

Kontrollen säger inget om verktygens egna inställningar eller om tjänsterna svarar.

## Felsökning

| Symptom                                    | Kontrollera                                                                                        |
| ------------------------------------------ | -------------------------------------------------------------------------------------------------- |
| "Map Config Not Found"                     | Filnamnet och `m=` i adressen.                                                                     |
| "Map config file is not a map config"      | `map` och `tools` ska ligga överst. Spara aldrig svaret från `/api/v2/config/<karta>` som kartfil. |
| Kartan går inte att öppna                  | Kör kontrollskriptet, se sedan backendens logg och webbläsarens konsol.                            |
| Ett verktyg saknas                         | `type`, `options.target`, `availableTools` och `visibleForGroups`.                                 |
| Ett lager saknas                           | Skriptets varningar om lager-id.                                                                   |
| Kartan startar på fel plats eller helt tom | `center`, `projection`, `extent`, `resolutions`.                                                   |
| En ändring för hand försvann               | Någon sparade i Admin. Se **Säkerhetskopior**.                                                     |

## När en ny nyckel läggs till

En ny nyckel i `map`, i lagerhanterarens grupper eller en ny verktygstyp läggs i samma ändring till i det här dokumentet och i `docs/schemas/map.schema.json`.

---

_Detta dokument beskriver läget i koden per 2026-11-28._
