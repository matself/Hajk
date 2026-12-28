# Dokumentredigering i webbläsaren (första version)

Editorn finns på `dokument.html` i klienten och arbetar mot samma dokument som Dokumenthanteraren
(`App_Data/documents`). Källkoden ligger i `apps/client/src/documenteditor/`.

## Köra lokalt

1. Starta backend (`npm run dev` i `apps/backend`).
2. Starta klienten (`npm run dev` i `apps/client`).
3. Öppna <http://localhost:3000/dokument.html>.

`mapserviceBase` i `appConfig.json` ska vara tom eller relativ (`/api/v2`) när admin skyddas med lösenord.
Sessionskakan skickas bara när editorn och API:t har samma adress. Utvecklingsservern skickar därför `/api`
vidare till port 3002. I drift läggs klienten på samma server som backend.

## Behörighet

Samma regler som för Admin: lösenordet i `ADMIN_PASSWORD_HASH`, eller AD-grupperna i
`RESTRICT_ADMIN_ACCESS_TO_AD_GROUPS`. Utan någondera är skrivning öppen för alla, precis som i Admin.
Själva sidan går att öppna för vem som helst, men dokumentlistan och sparandet är skyddade.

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
- Koppling mellan kapitel och objekt i kartan, och förhandsvisning bredvid kartan.
- Skydd mot att två personer skriver över varandras ändringar.
- Dokument större än `REQUEST_LIMIT` (förval 100 kB) kan inte sparas.
