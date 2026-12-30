# Verktyg: Kartberättelse (MapStory)

En kartberättelse visas i en panel bredvid kartan: text och bilder i kapitel, där kartan flyttar sig när läsaren
kommer till nästa kapitel. Admin bestämmer vilken berättelse en karta visar. Själva berättelsen skrivs i kartan.

Konfigurationsformulär: `apps/admin/src/views/tools/mapstory.jsx`, codename `mapstory`. Se
[Verktyg](admin-tooloptions.md) för det gemensamma mönstret. Verktyget har ett eget format och delar ingenting med
Dokumenthanteraren.

## Kom igång

1. `"MapStory"` ska finnas i `availableTools` i `appConfig.json`.
2. Slå på **Kartberättelse** för kartan under fliken **Verktyg** i Admin och spara.
3. Öppna kartan, tryck på pennikonen i panelen och skapa en berättelse.
4. Gå tillbaka till Admin, välj berättelsen i fältet **Berättelse** och spara. Nu ser läsarna den.

## Inställningar i Admin

- **Berättelse**: listan visar de berättelser som hör till den här kartan.
- **Rubrik**: namnet i menyn och överst i panelen. Lämnas fältet tomt står det "Kartberättelse".
- **Synlig vid start**: panelen är öppen när kartan laddas.
- **Tillträde**: visas fältet kan verktyget begränsas till vissa AD-grupper, åtskilda med komma.

Admin varnar, kapitel för kapitel, om en vy använder lager som inte finns i kartans lagermeny.

## Skriva en berättelse

Tryck på pennikonen (**Redigera**). Den kräver samma behörighet som Admin, se [Vem får skriva](#vem-får-skriva).

- **Ny berättelse** och **Skapa** gör en ny. Namnet får innehålla bokstäverna a–z, siffror, `-` och `_`.
- **+ Kapitel** lägger till ett kapitel. Skriv kapitlets namn i fältet **Rubrik**.
- **Flytta upp**, **Flytta ned** och **Ta bort kapitlet** ordnar kapitlen.

Klicka i ett kapitels text för att få verktygsraden: fet, kursiv, understruken, mellanrubrik, punktlista, numrerad
lista, faktaruta, webblänk, länk till vy, ångra, gör om och bild.

### Vyer

- **Använd den här vyn** ger kapitlet det kartan visar just nu: läge, zoom och tända lager. Ställ alltså först in
  kartan och tryck sedan.
- **Visa vyn** och **Ta bort vyn** finns på kapitel som har en vy. Ett kapitel utan vy behåller föregående
  kapitels.
- **Länka vyn** gör markerad text till en länk till det kartan visar. Tryck på länken och sedan på **Länka vyn**
  igen för att ta bort den.

### Bilder

**Bild** laddar upp en bild från datorn, där markören står. Fyll i bildtext och källa under bilden. Ett klick visar
bilden stor för läsaren.

- JPEG, PNG, WebP, GIF och BMP går bra, oftast även AVIF. TIFF och HEIC kan de flesta webbläsare inte läsa.
- Bilden förminskas till högst 2000 pixlar och sparas som JPEG. Kamerans uppgifter, till exempel var bilden togs,
  följer inte med. En animerad GIF blir en stillbild.
- En uppladdad bild går att öppna för den som har adressen, även före publicering. Filen ligger kvar på servern om
  bilden tas bort ur texten.

### Klistra in från Word

Håll texten enkel och använd Words mallar **Rubrik 3** och **Rubrik 4** för mellanrubriker. Fet, kursiv,
understruken, listor och webblänkar går bra. Kapitlets namn skrivs i fältet **Rubrik**. Lägg in bilder med knappen
**Bild**, inte genom att klistra in dem.

### Utkast och publicering

- **Spara utkast** sparar utan att läsarna ser det. Det finns ett utkast per berättelse, gemensamt för alla som
  skriver.
- **Förhandsgranska** visar utkastet som läsaren skulle se det.
- **Publicera** ersätter den publicerade berättelsen. Har den ändrats sedan utkastet påbörjades får du en fråga
  först. Publiceringen vägras om en vy använder lager som saknas i kartan.
- **Släng utkast** går tillbaka till det publicerade.

## Så ser läsaren den

- Med **Kartan följer texten** påslagen flyger kartan till kapitlets vy när kapitlet når panelens övre del. Därefter
  tonas nya lager in och gamla ut.
- Kartikonen vid ett kapitels rubrik, och länkar i texten, visar sin vy när man klickar.
- Panelen går att göra bredare och smalare. På smala skärmar ligger den under kartan.

## Vem får skriva

Skrivning skyddas som i Admin: med lösenordet i `ADMIN_PASSWORD_HASH`, eller med AD-grupperna i
`RESTRICT_ADMIN_ACCESS_TO_AD_GROUPS`. **Utan någondera kan vem som helst som öppnar kartan skriva, publicera och
ladda upp bilder.** Sätt därför alltid ett lösenord eller en AD-grupp på en instans som andra kan nå.

Lokalt med utvecklingsservern ska `mapserviceBase` vara `/api/v2`, annars skickas inte inloggningen med.

## Kartan och filerna

En berättelse hör till den karta den skapades i. Den visas inte i andra kartor.

I kartans fil, under `tools`, ser verktyget ut så här:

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

Berättelserna ligger i `App_Data/stories/<namn>.json`, utkasten i `App_Data/story-drafts` och bilderna i
`App_Data/Upload/stories/<namn>/`. Ta med alla tre när instansen säkerhetskopieras eller flyttas.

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

`view` kan vara `null`. En bild i `html` är `<figure data-image="…" data-caption="…" data-source="…"></figure>`, och
en länk till en vy är `<a data-view="…">` med vyn som JSON.

## Saknas ännu

- Video och ljud, bildspel och bilder i bredd.
- Sökning och utskrift.
- Ta bort en berättelse i gränssnittet (ta bort filen på servern).
- Koppling till enskilda objekt i kartan.
- Skydd mot att två personer skriver över varandras utkast.
- Berättelser större än `REQUEST_LIMIT` (förval 100 kB) kan inte sparas.
