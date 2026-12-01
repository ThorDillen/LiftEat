# Lift & Eet

Eén app voor je krachttraining én je voeding. Log je sets zoals in een trainingsapp, maak een foto van je maaltijd en de AI schat de calorieën en macro's. Op trainingsdagen groeit je caloriebudget mee.

## Wat het doet

- **Voeding:** foto of beschrijving van je maaltijd → Claude splitst het in onderdelen met grammen, kcal, eiwit, koolhydraten en vet. Grammen aanpassen rekent alles mee. Er is ook een snelle lijst met basisproducten.
- **Training:** start een schema (Push, Pull, Benen) of een lege training, kies oefeningen uit een bibliotheek en vink je sets af. Je gewichten van de vorige keer staan al ingevuld, na elke set start een rusttimer van 90 seconden, en nieuwe records krijgen een PR-label. Een training die bezig is blijft bewaard, ook als je de pagina sluit.
- **Koppeling:** op een dag waarop je getraind hebt krijg je extra kcal (schatting: 5 kcal per trainingsminuut, 60% daarvan als koolhydraten).
- **Voortgang:** een week met gegeten calorieën naast je tilvolume, en je dagdoelen.
- **PWA:** op je telefoon kun je hem via "Zet op beginscherm" als app gebruiken.

## Starten

Je hebt Node.js 20 of nieuwer nodig.

```bash
npm install
cp .env.example .env.local   # vul daarna je sleutels in
npm run dev
```

Open daarna http://localhost:3000.

### Sleutels (`.env.local`)

| Variabele | Waarvoor | Waar te halen |
|---|---|---|
| `ANTHROPIC_API_KEY` | foto-analyse van maaltijden | https://console.anthropic.com |

De sleutel blijft op de server (in de API-route) en komt nooit in de browser. Zonder sleutel werkt alles behalve de foto-analyse.

## Opbouw

```
app/
  page.tsx                 de app
  api/analyze/route.ts     foto/beschrijving → voedingswaarden (Claude)
  manifest.ts              PWA-manifest
components/                LiftEat (hoofdscherm), DaySummary, FoodTab, TrainTab, WorkoutLogger, ProgressTab
lib/
  storage.ts               opslag van je log en trainingen (nu: localStorage)
  workouts.ts              trainingen starten/afronden, volume, kcal, PR's
  exercises.ts             oefeningenbibliotheek en schema's
  foods.ts                 basisproducten per 100 g
```

## Volgende stappen

- **Accounts en opslag in de cloud** (bijv. Supabase), zodat je log op al je apparaten hetzelfde is. Alleen `lib/storage.ts` hoeft dan vervangen te worden.
- **Telefoon-app** met Expo (React Native), met dezelfde API-routes als backend.
- **Barcode scannen** voor verpakte producten.
