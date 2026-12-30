# MapStory: kartberättelser (första version)

Pluginen `MapStory` (`apps/client/src/plugins/MapStory/`) visar och redigerar samma dokument som
Dokumenthanteraren (`App_Data/documents`). Den är en egen plugin, vid sidan av `DocumentHandler`.

## Slå på den

1. `"MapStory"` ska finnas i `availableTools` i `appConfig.json`.
2. Slå på **Kartberättelse** för kartan under fliken Verktyg i Admin, välj dokument och spara. I kartans fil,
   under `tools`, ser det ut så här. `document` är det dokument som läsarna av kartan ser:

   ```json
   {
     "type": "mapstory",
     "index": 0,
     "options": {
       "target": "toolbar",
       "document": "exempeldokument",
       "title": "Dokument",
       "visibleAtStart": false
     }
   }
   ```

Lokalt ska `mapserviceBase` vara `/api/v2`. Sessionskakan för admin skickas bara när klienten och API:t har samma
adress, och utvecklingsservern skickar därför `/api` vidare till port 3002.

Formuläret listar bara dokument som tillhör kartan (dokumentets fält `map`). Det varnar också, kapitel för
kapitel, om en kartlänk pekar på ett lager som inte finns i kartans lagermeny. Kontrollen görs när formuläret
visas, inte när dokumentet publiceras i kartan.

## Vyn

Dokumentet står i en panel till vänster och kartan krymper till resten av skärmen. Panelens bredd går att dra eller
ändra med piltangenterna. På en smal skärm ligger panelen över kartans nedre del.

Läsare och skrivare ser samma text. **Kartan följer texten** gör att kartan visar kartlänken i det kapitel man
läser, eller i kapitlet ovanför. Det är påslaget vid läsning och avslaget vid redigering.
Efter texten finns tomrum, så att även korta kapitel i slutet kan scrollas upp dit där kartan följer dem.

## Redigera, utkast och publicera

**Redigera** kräver samma behörighet som Admin: lösenordet i `ADMIN_PASSWORD_HASH`, eller AD-grupperna i
`RESTRICT_ADMIN_ACCESS_TO_AD_GROUPS`. Utan någondera är skrivning öppen för alla, precis som i Admin.

- **Spara utkast** sparar i `App_Data/document-drafts`. Läsarna ser det inte.
- **Publicera** ersätter det publicerade dokumentet och tar bort utkastet. Har det publicerade ändrats sedan
  utkastet påbörjades får man en fråga först.
- **Släng utkast** går tillbaka till det publicerade.
- **Länka kartvyn** gör en kartlänk av det kartan visar (läge, zoom och tända lager).

Det finns ett utkast per dokument, gemensamt för alla som redigerar.

## Klistra in och stilsätta

Fet, kursiv, understruken, mellanrubriker, listor, faktarutor, webblänkar och kartlänkar. Färger, typsnitt och
tabeller tas bort vid inklistring; tabellers text blir vanliga stycken. Bilder som pekar på filer på den egna
datorn (vanligt från Word) tas också bort.

Kapitel som inte ändras sparas oförändrade. Kan editorn inte bevara allt i ett kapitel visas det som det är sparat,
och måste låsas upp för att redigeras.

## Saknas ännu

- Uppladdning och infogning av bilder, video och ljud.
- Dokumentlänkar, svävartext, nyckelord och inställningar för faktarutor. Hopfällbara faktarutor visas utfällda.
- Sökning, utskrift och PDF.
- Koppling till enskilda objekt i kartan.
- Skydd mot att två personer skriver över varandras utkast.
- Dokument eller utkast större än `REQUEST_LIMIT` (förval 100 kB) kan inte sparas.
