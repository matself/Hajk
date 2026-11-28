# Lagerregistret layers.json

`App_Data/layers.json` är registret över alla lager i installationen. Alla kartor delar det: en [kartfil](admin-config-map.md) innehåller inga lagerdefinitioner, bara lagrens `id`. Filen redigeras normalt i Admin. Den här sidan är till för felsökning och för de få tillfällen då filen måste rättas för hand.

## Innan du redigerar för hand

- **Gör en kopia av filen.** Backend sparar också den tidigare versionen i `App_Data/.backups/layers/` varje gång Admin skriver.
- **Spara inget i Admin samtidigt.** En ändring i Admin kan skriva över din.
- Backend läser filen vid varje anrop. Ingen omstart behövs, ladda bara om sidan.
- **Admin ersätter hela lagerposten när du sparar ett lager.** En nyckel som du lagt till för hand och som formuläret inte känner till försvinner då. Undantag: konsolen [Söklager](admin-soklager.md) behåller okända nycklar.
- Ett sparat lager flyttas sist i sin lista. Ordningen i filen har ingen betydelse.

Allmänt om JSON-syntax finns i [admin-config-appconfig.md](admin-config-appconfig.md).

## Uppbyggnad

```json
{
  "wmslayers": [],
  "wmtslayers": [],
  "xyzlayers": [],
  "pmtileslayers": [],
  "wfslayers": [],
  "wfstlayers": [],
  "vectorlayers": [],
  "arcgislayers": []
}
```

| Lista           | Innehåll                                     | Redigeras i Admin under | Kartfilen pekar på lagret i                                           |
| --------------- | -------------------------------------------- | ----------------------- | --------------------------------------------------------------------- |
| `wmslayers`     | [WMS-lager](admin-wms-layer-form.md)         | Lager                   | Lagerhanteraren, sökverktygets `selectedSources`, jämförelseverktyget |
| `wmtslayers`    | [WMTS-lager](admin-wmts-layer-form.md)       | Lager                   | Lagerhanteraren, jämförelseverktyget                                  |
| `xyzlayers`     | [XYZ-plattor](admin-xyz-layer-form.md)       | Lager                   | Lagerhanteraren, jämförelseverktyget                                  |
| `pmtileslayers` | [PMTiles-filer](admin-pmtiles-layer-form.md) | Lager                   | Lagerhanteraren, jämförelseverktyget                                  |
| `vectorlayers`  | [Vektorlager](admin-vector-layer-form.md)    | Lager                   | Lagerhanteraren, jämförelseverktyget                                  |
| `arcgislayers`  | [ArcGIS-lager](admin-arcgis-layer-form.md)   | Lager                   | Lagerhanteraren                                                       |
| `wfslayers`     | [Söklager](admin-soklager.md)                | Söklager                | Sökverktygets `layers`                                                |
| `wfstlayers`    | Redigeringslager (WFS-T)                     | Redigeringstjänster     | Redigeringsverktygets `activeServices`, Collectors `serviceId`        |

Alla listor utom `xyzlayers` och `pmtileslayers` måste finnas, även tomma. Saknas en går det inte att spara lager av den typen.

**ArcGIS-lager:** de går att registrera i Admin, men enligt koden skapar klienten dem inte i kartan.

## Id

Varje lager har ett `id`, en sträng. Nya lager får sex tecken (`"a1b2c3"`), medan äldre söklager och redigeringslager har långa GUID.

- Ett id ska vara unikt i hela filen, inte bara i sin lista. Vid dubbletter används den första träffen.
- **Ändra aldrig ett id för hand.** Kartfilerna pekar på det.
- Pekar en karta på ett id som inte finns i registret visas lagret inte, oftast utan felmeddelande.
- Tar du bort ett lager i Admin rensas det ur kartornas lagerhanterare, jämförelseverktyg och `selectedSources`. Enligt koden rensas det **inte** ur sökverktygets `layers` eller redigeringsverktygets `activeServices`.

Klienten får inte hela registret, bara de lager som den aktuella kartan använder i lagerhanteraren, sökningen, redigeringen eller Collector. Ett lager som bara är valt i jämförelseverktyget räknas inte.

## Inloggning och hemligheter

WMS- och WMTS-lager kan ha ett `auth`-objekt:

```json
"auth": { "type": "basic", "username": "ANVÄNDARE", "password": "LÖSENORD" }
```

```json
"auth": { "type": "bearer", "token": "TOKEN" }
```

Backend tar bort `auth` innan kartan skickas till webbläsaren, och skriver om lagrets `url` så att anropen går genom `/api/v2/wmsproxy/` eller `/api/v2/wmtsproxy/`.

- Värdena står **i klartext** i filen och i säkerhetskopiorna. Skydda `App_Data` och lägg aldrig en driftsatt `layers.json` i ett publikt repo.
- Bara `auth` skyddas. En nyckel eller token som står i `url` (vanligt för XYZ-tjänster) skickas till varje besökare.
- Andra lagertyper än WMS och WMTS har ingen sådan proxy.
- **`bearer` på ett WMTS-lager** hanteras av proxyn men inte av Admins formulär. Sparar du lagret i Admin försvinner tokenen.

## Gemensamma nycklar

| Nyckel                                                                                            | Betydelse                                           |
| ------------------------------------------------------------------------------------------------- | --------------------------------------------------- |
| `id`                                                                                              | Se ovan.                                            |
| `caption`                                                                                         | Namnet i lagerlistan.                               |
| `internalLayerName`                                                                               | Namn som bara syns i Admin.                         |
| `url`                                                                                             | Tjänstens adress.                                   |
| `date`                                                                                            | Senast sparad, millisekunder sedan 1970 som text.   |
| `content`, `attribution`, `owner`                                                                 | Beskrivning, källangivelse och ägare.               |
| `infoVisible`, `infoTitle`, `infoText`, `infoUrl`, `infoUrlText`, `infoOpenDataLink`, `infoOwner` | Informationsknappen i lagerlistan.                  |
| `minZoom`, `maxZoom`                                                                              | Zoomintervall där lagret ritas. `-1` = ingen gräns. |
| `opacity`                                                                                         | `0`–`1`.                                            |

Nyckeln `type` sparas inte. Klienten sätter den utifrån vilken lista lagret ligger i.

Om lagret är tänt vid start, var det ligger i lagerträdet och i vilken ordning det ritas står i kartfilen. Värden som anges på lagret i kartfilen går före registrets.

## Nycklar per lagertyp

Tabellerna tar upp nycklar som påverkar att lagret fungerar. Samtliga nycklar, med förklaringar, finns i schemat `docs/schemas/layers.schema.json`.

### WMS (`wmslayers`)

Måste finnas: `id`, `url`, `layers`.

| Nyckel                         | Betydelse                                                                           |
| ------------------------------ | ----------------------------------------------------------------------------------- |
| `layers`                       | Underlagrens namn exakt som i tjänsten.                                             |
| `layersInfo`                   | Ett objekt per underlager, se nedan.                                                |
| `projection`                   | t.ex. `"EPSG:3006"`.                                                                |
| `version`                      | WMS-version, `"1.1.1"` eller `"1.3.0"`. Utelämnad = `"1.1.1"`.                      |
| `serverType`                   | `geoserver`, `qgis`, `mapserver`, `geowebcache-standalone` eller `arcgis`. Gemener. |
| `imageFormat`                  | t.ex. `"image/png"`.                                                                |
| `infoFormat`                   | Format för klickinformation.                                                        |
| `singleTile`, `tiled`, `hidpi` | Hur kartbilderna hämtas.                                                            |
| `customGetMapUrl`              | Annan adress för enbart kartbilderna.                                               |
| `defaultCqlFilter`             | Filter som alltid skickas med.                                                      |
| `rotateMap`                    | `n`, `e`, `s` eller `w`.                                                            |

Varje post i `layersInfo`:

| Nyckel                     | Betydelse                                                           |
| -------------------------- | ------------------------------------------------------------------- |
| `id`                       | Samma namn som i `layers`.                                          |
| `caption`                  | Underlagrets namn i lagerlistan.                                    |
| `style`                    | WMS-stil, tom för standard.                                         |
| `queryable`                | Går att klicka på.                                                  |
| `infobox`                  | Mall för informationsrutan.                                         |
| `legend`, `legendIcon`     | Egen teckenförklaring. Tom `legend` hämtas från tjänsten.           |
| `searchPropertyName` m.fl. | Sökinställningar. Kommaseparerad text, inte listor som i söklagren. |
| `styles`                   | Stillistan från tjänsten, sparad av Admin. Redigera inte.           |

### WMTS (`wmtslayers`)

Måste finnas: `id`, `url`, `layer`, `matrixSet`.

| Nyckel                        | Betydelse                                                               |
| ----------------------------- | ----------------------------------------------------------------------- |
| `layer`, `matrixSet`, `style` | Namn från tjänstens GetCapabilities.                                    |
| `requestEncoding`             | `REST` eller `KVP`.                                                     |
| `projection`                  | Koordinatsystemet för matrisuppsättningen.                              |
| `resolutions`, `matrixIds`    | Listor med lika många poster, en per zoomnivå.                          |
| `origins`                     | Lista av `[x, y]`-par.                                                  |
| `sizes`, `tileSize`           | Valfria, för tjänster som avviker från standard.                        |
| `crossOrigin`                 | Skrivs av Admin men läses inte av klienten. Kartans inställning gäller. |

### XYZ och PMTiles (`xyzlayers`, `pmtileslayers`)

Måste finnas: `id`, `url`. En XYZ-adress innehåller `{z}`, `{x}` och `{y}`. En PMTiles-adress pekar på en `.pmtiles`-fil. Övriga nycklar är de gemensamma.

### Söklager (`wfslayers`)

Måste finnas: `id`, `url`, `layers`.

| Nyckel                                                                        | Betydelse                                                              |
| ----------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `layers`                                                                      | Lagernamn (typename) i WFS-tjänsten.                                   |
| `searchFields`, `displayFields`, `shortDisplayFields`, `secondaryLabelFields` | Listor med fältnamn. Äldre lager kan ha `[""]` för en tom lista.       |
| `geometryField`                                                               | Geometrikolumnen.                                                      |
| `outputFormat`                                                                | t.ex. `"GML3"` eller `"application/json"`.                             |
| `wfsVersion`                                                                  | Utelämnad = `"1.1.0"`.                                                 |
| `featureNS`                                                                   | Namnrymd för prefixet i lagernamnet. Behövs bara för strikta tjänster. |
| `pid`                                                                         | `id` för ett WMS-lager som tänds vid klick på en träff.                |
| `aliasDict`                                                                   | JSON-objekt skrivet **som text**, t.ex. `"{\"namn\": \"Namn\"}"`.      |

Sökning kan också ställas in direkt på ett WMS-underlager. Sådana sökkällor ligger i `wmslayers`, inte här.

### Redigeringslager (`wfstlayers`)

Måste finnas: `id`, `url`, `layers`.

| Nyckel                                                  | Betydelse                                                                     |
| ------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `uri`                                                   | Namnrymdens URI.                                                              |
| `geometryField`, `projection`                           | Geometrikolumn och koordinatsystem.                                           |
| `editableFields`, `nonEditableFields`                   | Fältlistor. Varje fält har `name`, `alias`, `dataType`, `textType` med flera. |
| `editPoint`, `editLine`, `editPolygon` och `editMulti…` | Vilka geometrityper som får ritas.                                            |

### Vektorlager (`vectorlayers`)

Måste finnas: `id`, `url`.

| Nyckel                                                                  | Betydelse                                   |
| ----------------------------------------------------------------------- | ------------------------------------------- |
| `dataFormat`                                                            | `WFS` eller `GeoJSON`.                      |
| `layer`, `version`, `projection`                                        | Lagernamn, WFS-version och koordinatsystem. |
| `queryable`, `infobox`                                                  | Klickinformation.                           |
| `filterable`, `filterAttribute`, `filterComparer`, `filterValue`        | Filter.                                     |
| `sldUrl`, `sldText`, `sldStyle`, `icon`, `fillColor`, `lineColor` m.fl. | Utseende.                                   |

### ArcGIS (`arcgislayers`)

Måste finnas: `id`, `url`. Se anmärkningen under Uppbyggnad.

## Kontrollera filen

Kör kontrollskriptet, i Windows eller Linux (Node 18 eller senare):

```bash
node scripts/validate-config.mjs apps/backend/App_Data/layers.json
```

Det hittar syntaxfel, stavfel i nycklar, fel typ, saknade nycklar och dubbla id, och anger rad och lager. Inga värden ur filen skrivs ut. Hur skriptet används på en server utan källkoden står i [admin-config-appconfig.md](admin-config-appconfig.md).

Id som en karta pekar på men som saknas här hittas när du i stället kontrollerar [kartfilen](admin-config-map.md). Tjänster som inte svarar upptäcks inte. En okänd nyckel kan vara ett stavfel, eller en rest från en äldre version av Hajk.

**Lägg inte en `$schema`-rad i `layers.json`.** Backend räknar med att varje nyckel på översta nivån är en lista med lager. Editorer med schemastöd får kopplingen i stället via sina inställningar, i VS Code redan förberedd i repot.

## Felsökning

| Symptom                                          | Kontrollera                                                                                                 |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| Ingen karta går att öppna                        | Syntaxfel i `layers.json`. Se backendens logg.                                                              |
| Ett lager saknas i kartan                        | Att id:t i kartfilen finns i registret och att listan är rätt.                                              |
| Lagret finns i listan men ritas inte             | `url`, `layers`, `projection`, `minZoom`/`maxZoom`. Se nätverksfliken (F12).                                |
| 401 eller 403 från kartproxyn                    | Uppgifterna i `auth`.                                                                                       |
| WMTS-plattor hamnar fel eller saknas             | `projection`, `matrixSet`, `origins`, `resolutions`, `matrixIds`.                                           |
| Klick på kartan ger inget                        | `queryable` i `layersInfo` och `infoFormat`.                                                                |
| Sökningen hittar inget                           | `searchFields`, `geometryField`, `outputFormat`, `wfsVersion`, och att id:t finns i sökverktygets `layers`. |
| Konsolen: `WMS layer with ID "…" does not exist` | Ta bort id:t ur sökverktygets `selectedSources`.                                                            |

## När en ny nyckel läggs till

Uppdatera i samma ändring det här dokumentet och schemat. Schemat tillåter inga okända nycklar.

---

_Detta dokument beskriver läget i koden per 2026-11-28._
