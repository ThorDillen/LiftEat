# Lift & Eet

Eén gratis app voor je krachttraining én je voeding. Log je sets zoals in een trainingsapp, zoek of scan wat je eet, en op trainingsdagen groeit je caloriebudget mee.

## Wat het doet

- **Navigatie:** vier tabbladen onderin (Vandaag, Training, Voortgang, Profiel). Een lopende training krijgt het hele scherm; op andere tabbladen zie je een balk om hem te hervatten.
- **Start:** je begint op een pagina om in te loggen of een account te maken. Ben je al ingelogd, dan ga je direct de app in. Na een nieuw account stelt de app een paar vragen (geslacht, leeftijd, lengte, gewicht, hoe vaak je naar de gym gaat, je doel) en rekent hij je dagdoel uit.
- **Voeding:** zoek een product op naam of scan de barcode met je camera. De voedingswaarden komen gratis uit [Open Food Facts](https://openfoodfacts.org), een open database met veel Nederlandse supermarktproducten. Er is ook een lijst met basisproducten, en wat je eerder at voeg je met één tik opnieuw toe. Staat iets er niet in, dan voeg je een eigen product toe met de waarden van het etiket (een gescande barcode wordt eraan gekoppeld).
- **Water:** knoppen voor een glas (250 ml) of fles (500 ml), met een dagdoel van ± 35 ml per kg lichaamsgewicht.
- **Foto van je maaltijd:** de knop "Foto" opent je camera; Google Gemini (gratis tegoed, `GEMINI_API_KEY`) herkent wat erop staat en schat porties en voedingswaarden. Een klein fotootje blijft bij je eten staan. Alleen ingelogde gebruikers kunnen de AI gebruiken.
- **Etiket fotograferen:** bij een eigen product leest de app het voedingsetiket uit (tekstherkenning op je telefoon, gratis).
- **Maaltijden en favorieten:** sla een maaltijd op en voeg hem later in één tik toe; geef producten een ster.
- **Porties:** gram, portie of een natuurlijke eenheid (stuk, plak, schep, glas) met snelle knoppen; tik op gelogd eten om het aan te passen.
- **Voedingsoverzicht:** macro's per maaltijd, vezels/suiker/zout per dag, en in Voortgang je weekgemiddelden en op hoeveel dagen je je eiwit- en caloriedoel haalde.
- **Training:** start een eigen schema, een standaardschema (Push, Pull, Benen) of een lege training, kies oefeningen uit een bibliotheek en vink je sets af. Je gewichten van de vorige keer staan al ingevuld, na elke set start een rusttimer van 90 seconden, en nieuwe records krijgen een PR-label. Per oefening zie je een progressie-tip (alle sets gelukt → +2,5 kg, of +1 kg bij kleine oefeningen; anders eerst meer herhalingen). Set-types (werkset, W opwarm, F tot falen, D dropset), per oefening een menu voor notitie, rusttijd, superset en volgorde, en na afloop een samenvatting met je nieuwe records. Een bibliotheek van 78 oefeningen met zoeken en filters op spiergroep en apparaat. Elke oefening heeft een pagina met een slideshow van foto's (begin- en eindhouding) die de stappen doorloopt, "Zo doe je hem" in genummerde stappen, de spieren die werken en een tip, en daaronder je records, grafiek en geschiedenis. De foto's komen uit [free-exercise-db](https://github.com/yuhonas/free-exercise-db) (publiek domein). Oude trainingen verwijder je via ⋯ bij de training in Geschiedenis; ze komen ook na synchroniseren niet terug. Staat een oefening er niet bij, dan maak je hem zelf met de knop "Eigen oefening maken": naam, spiergroep, apparaat en eventueel je eigen stappen. Hij krijgt ook een pagina met het spierfiguur, waar je hem kunt aanpassen of verwijderen. Een nieuwe naam gaat mee in je eerdere trainingen en schema's; na verwijderen blijven je trainingen staan. Een training sla je op als schema. Per oefening zie je een grafiek van je zwaarste set en je geschatte 1RM (Epley). Een training die bezig is blijft bewaard, ook als je de pagina sluit.
- **Koppeling:** op een dag waarop je getraind hebt krijg je extra kcal, 60% daarvan als koolhydraten. De schatting gebruikt MET-waarden (3,5 tot 6, afhankelijk van hoeveel werksets per minuut), je lichaamsgewicht en alleen de calorieën bovenop je rustverbruik; maximaal 3 uur telt mee.
- **Calorieën berekenen:** vul je gewicht (kg of lbs), lengte (cm of inch), leeftijd, geslacht en hoe vaak je per week naar de gym gaat in, en kies bulken, gelijk blijven, cutten of vet verliezen. De app rekent je gemiddelde calorieën en eiwit, koolhydraten en vet per dag uit (Mifflin-St Jeor). Als doel bewaart hij een rustdag-waarde; op dagen dat je een training logt komen die calorieën erbij, zodat je week op het gemiddelde uitkomt.
- **Eerdere dagen:** met ‹ › boven de ring blader je naar eerdere dagen om te bekijken of alsnog eten toe te voegen. Een lege maaltijd kun je in één tik kopiëren van de dag ervoor ("Zelfde als gisteren").
- **Gewicht:** log je gewicht, zie je lijn over 90 dagen en je tempo per week met advies. Verandert je gewicht, dan past de app je dagdoel automatisch aan.
- **Voortgang:** een week met gegeten calorieën naast je tilvolume.
- **Weergave:** donker (standaard), licht of automatisch (volgt je telefoon), te kiezen in Account.
- **Herinnering:** in Account aan te zetten; elke avond rond 20:00 (Vercel Cron, `vercel.json`) krijg je een melding als je die dag nog niets hebt gelogd. Op iPhone alleen als de app op je beginscherm staat (iOS 16.4+).
- **Profiel:** streak (weken op rij getraind), totalen, een trainingskalender per maand en sets per spiergroep (deze week of 30 dagen). Daaronder de instellingen.
- **Account:** in het Profiel-tabblad: je account (Supabase) met automatische synchronisatie tussen je apparaten en uitloggen. Wachtwoord vergeten kan vanaf de inlogpagina. Verder je naam, je gegevens en doel, statistieken, een back-up downloaden of terugzetten en alles wissen.
- **PWA en offline:** op je telefoon kun je hem via "Zet op beginscherm" als app gebruiken. Een service worker (`public/sw.js`) bewaart de app, zodat hij ook zonder internet opent; trainingen, water en eigen producten werken offline en synchroniseren zodra je weer online bent.

## Starten

Je hebt Node.js 20 of nieuwer nodig.

```bash
npm install
cp .env.example .env.local   # vul daarna je sleutels in
npm run dev
```

Open daarna http://localhost:3000.

### Sleutels (`.env.local`)

Allebei optioneel; de app werkt volledig zonder.

| Variabele | Waarvoor | Waar te halen |
|---|---|---|
| `ANTHROPIC_API_KEY` | foto-analyse van maaltijden (betaald, per gebruik) | https://console.anthropic.com |
| `ACCESS_CODE` | code die je één keer in de app invult voordat de AI werkt | zelf verzinnen (lang en willekeurig) |
| `NEXT_PUBLIC_SUPABASE_URL` | inloggen en synchroniseren | Supabase → Connect of Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | inloggen en synchroniseren | idem (publishable/anon key, nooit de secret key) |
| `SUPABASE_SECRET_KEY` | herinneringen versturen (alleen op de server) | Supabase → Project Settings → API Keys → secret key |
| `NEXT_PUBLIC_VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` | meldingen | maak met `npx web-push generate-vapid-keys` |
| `CRON_SECRET` | beveiligt de dagelijkse herinneringsroute | lang willekeurig geheim |

Voor inloggen draai je eenmalig de bestanden in `supabase/migrations/` in de SQL Editor van Supabase, en zet je onder Authentication → URL Configuration de Site URL op het adres van je app.

De sleutel blijft op de server (in de API-route) en komt nooit in de browser. Lokaal mag `ACCESS_CODE` leeg blijven; online is hij verplicht, zodat vreemden met je link niet op jouw kosten de AI gebruiken.

## Online zetten (Vercel)

1. Ga naar https://vercel.com en log in met je GitHub-account.
2. Klik op **Add New… → Project** en kies de repository **lifteat**. Vercel herkent Next.js vanzelf.
3. (Optioneel, alleen voor de foto-AI) open **Environment Variables** en voeg `ANTHROPIC_API_KEY` en `ACCESS_CODE` toe.
4. Klik op **Deploy**. Na een minuut of twee krijg je een link zoals `lifteat.vercel.app`.
5. Open die link op je telefoon en kies **Deel → Zet op beginscherm** (iPhone) of **⋮ → App installeren** (Android).

Elke keer dat er iets naar `main` wordt gepusht, zet Vercel de nieuwe versie automatisch online.

Let op: je trainingen en voedingslog staan nog in de browser van elk apparaat apart. Een log op je telefoon zie je dus niet op je laptop.

## Opbouw

```
app/
  page.tsx                 de app
  api/food/search          zoeken in Open Food Facts
  api/food/product/[code]  voedingswaarden per barcode
  api/analyze/route.ts     foto/beschrijving → voedingswaarden (Claude, optioneel)
  manifest.ts              PWA-manifest
components/                LiftEat (hoofdscherm), DaySummary, FoodTab, AddFood, BarcodeScanner,
                           PhotoAI, TrainTab, WorkoutLogger, ProgressTab, GoalCalculator, Account
lib/
  storage.ts               opslag van je log en trainingen (nu: localStorage)
  workouts.ts              trainingen starten/afronden, volume, kcal, PR's
  exercises.ts             oefeningenbibliotheek en schema's
  calc.ts                  calorie- en macroberekening
  foods.ts                 basisproducten per 100 g
  off.ts                   hulpfuncties voor Open Food Facts
```

## Volgende stappen

- **Telefoon-app** met Expo (React Native), met dezelfde API-routes als backend.
- **Eigen producten en maaltijden** opslaan die niet in Open Food Facts staan.
