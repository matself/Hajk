# Dokumentredigering i webbläsaren (första version)

Pluginen `DocumentEditor` (`apps/client/src/plugins/DocumentEditor/`) skriver samma dokument som
Dokumenthanteraren visar (`App_Data/documents`). Den är en egen plugin, vid sidan av `DocumentHandler`.

## Slå på den

1. `"DocumentEditor"` ska finnas i `availableTools` i `appConfig.json`.
2. Lägg till verktyget i kartans fil, under `tools` (Admin har inget formulär för det ännu):

   ```json
   { "type": "documenteditor", "index": 0, "options": { "target": "toolbar" } }
   ```

Lokalt ska `mapserviceBase` vara `/api/v2`. Sessionskakan för admin skickas bara när klienten och API:t har samma
adress, och utvecklingsservern skickar därför `/api` vidare till port 3002.

## Text och karta

Editorn öppnas som ett fönster på halva skärmen, med kartan bredvid. Fönstret går att flytta och ändra storlek på.

- Kartan är den vanliga, så lager tänds och släcks som vanligt.
- **Länka kartvyn** gör en kartlänk av det som syns bredvid fönstret (läge, zoom och tända lager) på den markerade
  texten, eller som texten _Visa i kartan_.
- Ett klick på en kartlänk i texten visar den i kartan.
- När ett kapitel öppnas visar kartan kapitlets första kartlänk.

Ett nytt dokument kopplas till den karta som är öppen.

## Behörighet

Samma regler som för Admin: lösenordet i `ADMIN_PASSWORD_HASH`, eller AD-grupperna i
`RESTRICT_ADMIN_ACCESS_TO_AD_GROUPS`. Utan någondera är skrivning öppen för alla, precis som i Admin.
Verktygsknappen syns för alla som ser kartan (om den inte begränsas med `visibleForGroups`), men dokumentlistan
och sparandet är skyddade.

## Klistra in och stilsätta

Fet, kursiv, understruken, mellanrubriker, listor, faktarutor, webblänkar och kartlänkar. Det som läsvyn
inte kan visa (färger, typsnitt, tabeller) tas bort vid inklistring; tabellers text blir vanliga stycken.
Bilder som pekar på filer på den egna datorn (vanligt från Word) tas också bort.

## Befintliga dokument

Kapitel som inte ändras sparas oförändrade. Om editorn inte kan bevara allt i ett kapitel öppnas det låst
med en varning.

## Saknas ännu

- Uppladdning och infogning av bilder, video och ljud.
- Dokumentlänkar, svävartext, nyckelord och inställningar för faktarutor.
- Koppling mellan kapitel och enskilda objekt i kartan (markering, och länkar från kartan till texten).
- Att kartan följer med när man bläddrar i texten.
- Skydd mot att två personer skriver över varandras ändringar.
- Dokument större än `REQUEST_LIMIT` (förval 100 kB) kan inte sparas.
