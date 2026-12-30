# MapStory: kartberättelser (första version)

Pluginen `MapStory` (`apps/client/src/plugins/MapStory/`) visar och redigerar en berättelse bredvid kartan:
text i kapitel, där kartan följer med i läsningen. Den har ett eget format och delar ingenting med
Dokumenthanteraren.

## Slå på den

1. `"MapStory"` ska finnas i `availableTools` i `appConfig.json`.
2. Slå på **Kartberättelse** för kartan under fliken Verktyg i Admin, välj berättelse och spara. I kartans fil,
   under `tools`, ser det ut så här:

   ```json
   {
     "type": "mapstory",
     "index": 0,
     "options": {
       "target": "toolbar",
       "story": "min_berattelse",
       "title": "Kartberättelse",
       "visibleAtStart": false
     }
   }
   ```

Lokalt ska `mapserviceBase` vara `/api/v2`. Sessionskakan för admin skickas bara när klienten och API:t har samma
adress, och utvecklingsservern skickar därför `/api` vidare till port 3002.

## Skriva

Berättelser skapas och skrivs i kartan. Pennikonen (**Redigera**) i panelen kräver samma behörighet som Admin: lösenordet i
`ADMIN_PASSWORD_HASH`, eller AD-grupperna i `RESTRICT_ADMIN_ACCESS_TO_AD_GROUPS`. Utan någondera är skrivning
öppen för alla, precis som i Admin.

- **Använd den här vyn** ger kapitlet det kartan visar (läge, zoom och tända lager). Ett kapitel utan vy behåller
  föregående kapitels.
- **Länka vyn** gör markerad text till en länk till det kartan visar. Tryck igen på länken för att ta bort den.
- **Bild** laddar upp en bild från datorn, med fält för bildtext och källa. Bilden förminskas till högst 2000
  pixlar och sparas som JPEG, utan kamerans uppgifter om till exempel plats. Ett klick visar den stor för läsaren.
- **Spara utkast** sparar utan att läsarna ser det. Det finns ett utkast per berättelse, gemensamt för alla.
- **Publicera** ersätter den publicerade berättelsen. Har den ändrats sedan utkastet påbörjades får man en fråga
  först. Publiceringen vägras om en vy använder lager som saknas i kartan.
- **Släng utkast** går tillbaka till det publicerade.

## Kartan och berättelsen

En berättelse hör till den karta den skapades i (fältet `map`). Editorn och Admins formulär listar bara kartans
berättelser, och en berättelse från en annan karta visas inte för läsarna. Admin varnar, kapitel för kapitel, om en
vy använder lager som inte finns i kartans lagermeny.

## Filerna

`App_Data/stories/<namn>.json`, och utkast i `App_Data/story-drafts`:

```json
{
  "map": "map_1",
  "chapters": [
    {
      "id": "a1b2c3d4",
      "title": "Rubrik",
      "view": { "center": [452208, 6168952], "zoom": 14, "layers": ["osmxyz1"] },
      "html": "<p>Text</p>"
    }
  ]
}
```

En bild är `<figure data-image="stories/<namn>/<fil>.jpg" data-caption="…" data-source="…"></figure>`. Filen
ligger i uppladdningsmappen (`App_Data/Upload`). Den går att öppna för den som har adressen även före
publicering, och ligger kvar om bilden tas bort ur texten.

`view` kan vara `null`. En länk i texten till en vy är `<a data-view="…">` med samma innehåll som JSON.

## Saknas ännu

- Video och ljud, bildspel och bilder i bredd.
- Sökning och utskrift.
- Ta bort en berättelse (ta bort filen).
- Koppling till enskilda objekt i kartan.
- Skydd mot att två personer skriver över varandras utkast.
- Berättelser större än `REQUEST_LIMIT` (förval 100 kB) kan inte sparas.
