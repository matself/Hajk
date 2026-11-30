# Hajk: URL-syntax för delbara länkar — referens

Hajks klient kan styras helt via parametrar i webbadressen. Det är samma "länkspråk" som används av [Dela](admin-tool-anchor.md)-verktyget (som bygger länken automatiskt utifrån kartans aktuella tillstånd), [Genvägar](admin-tool-preset.md) (där administratören skriver länkarna för hand) och av externa system som vill djuplänka in i en specifik vy.

Källa: `apps/client/src/utils/hashParams.js`, `apps/client/src/models/appModel/urlParamsMerger.js`, `apps/client/src/models/AnchorModel.js` och `apps/client/src/components/App.jsx` (hashchange-lyssnaren).

## Parametrarna står efter `#`

```
https://host/path#m=map_1&x=147325&y=6398754&z=4
```

Allt som Hajk själv skapar (Dela, kartbyte, adressraden, länken till kartan i Admin) har parametrarna efter `#`. Den delen skickas aldrig till servern.

Äldre länkar med `?` fungerar fortfarande. Vid sidladdning flyttar klienten parametrarna i tabellen nedan till `#`-delen utan att ladda om sidan, så `?m=map_1` blir `#m=map_1`. Finns samma parameter på båda ställena vinner värdet efter `#`. Andra parametrar, till exempel från en kampanjlänk, lämnas kvar efter `?`.

I normalläge (`enableAppStateInHash` av, se [Kartinställningar → Inställningar](admin-mapoptions.md)) läses parametrarna bara vid sidladdning, och ändrar man `#`-delen för hand laddas sidan om. Är `enableAppStateInHash` på hålls `#`-delen levande synkad med kartans tillstånd, och en ändring för hand uppdaterar kartan direkt, utom `m` som alltid ger en full omladdning.

## Parametrar

| Param                  | Betydelse                                                                                                                                                                                                        | Exempel                        |
| ---------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------ |
| `m`                    | Namn på kartkonfiguration (`mapConfigurationName`) att öppna.                                                                                                                                                    | `m=map_1`                      |
| `x`, `y`               | Centrumkoordinat, i kartans projektion. Måste anges tillsammans.                                                                                                                                                 | `x=147325.27&y=6398754.17`     |
| `z`                    | Zoomnivå (heltal).                                                                                                                                                                                               | `z=4`                          |
| `l`                    | Kommaseparerad lista av synliga lager-id. Ett `_l`-suffix på ett id slår även på lagrets etikett-läge (`useLabelStyle`). Om `l` finns åsidosätts lagrens "Synlig vid start"-inställningar helt.                  | `l=10,25,30_l`                 |
| `gl`                   | JSON-objekt för lager där bara en delmängd underlager är valda i en gruppering: `{lagerId: "underlager,som,csv"}`.                                                                                               | `gl={"12":"120,121"}`          |
| `f`                    | URI-kodat JSON-objekt med CQL-filter per lager-id.                                                                                                                                                               | `f=%7B%2210%22%3A%22...%22%7D` |
| `p`                    | Kommaseparerad lista av plugin-typer som ska vara synliga vid start. Tom sträng (`p=`) döljer alla, parametern helt frånvarande respekterar admins standardinställning per verktyg.                              | `p=search,layerswitcher`       |
| `q`                    | Söktext, fylls i och triggar sökverktyget.                                                                                                                                                                       | `q=Storgatan+1`                |
| `q_pc`                 | Djuplänk till [PropertyChecker](../apps/client/src/plugins/PropertyChecker/readme.md) — slår upp en fastighetsbeteckning/adress direkt. Kräver att verktyget och `propertyNameLookupWfsLayerId` är konfigurerat. | `q_pc=EXEMPLET+1%3A1`          |
| `clean`                | Om närvarande och inte `false`/`0`: startar kartan utan Hajks gränssnittsram (bara kartytan).                                                                                                                    | `clean=true`                   |
| `enableAppStateInHash` | Om närvarande (oavsett värde): aktiverar liveuppdatering av hash-parametrar för den här sessionen, se ovan.                                                                                                      | `enableAppStateInHash`         |

Saknas `x`/`y`/`z` faller klienten tillbaka på kartans konfigurerade standardvärden (Kartinställningar → Inställningar → Startzoom/Centrumkoordinat).

## Kända skillnader mellan länktyperna

- **Dela**-länkar och den levande hash-synkningen bygger alltid en fullständig länk med alla relevanta parametrar (`m`, `x`, `y`, `z`, `l`, ev. `gl`/`f`/`p`/`q`/`q_pc`).
- **Genvägar** tolkas av ett eget, enklare kodspår i `PresetLinks.jsx` som inte går via en sidladdning och som bara läser `x`/`y`/`z` (`z` valfri, faller då tillbaka på kartans nuvarande zoom) — kräver `x`+`y` för att räknas som giltig. `l`/`gl` läses aldrig: en genväg flyttar bara kartan och rör aldrig tända lager eller bakgrundskarta, se [admin-tool-preset.md](admin-tool-preset.md).
- **Hemknappen** (`MapResetter`, se rad "Visa en hemknapp..." i [Kartinställningar → Inställningar](admin-mapoptions.md)) styrs _inte_ av dessa parametrar. Den återställer alltid till administratörens konfigurerade standardvärden för zoom/centrum, oavsett hur kartan öppnades — även om sidan laddades via en länk med `x`/`y`/`z`.

---

_Detta dokument beskriver läget i koden per 2026-11-29._
