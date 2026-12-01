# Lift & Eet

Je Hevy-trainingen en je voeding op één plek. Maak een foto van je maaltijd, de AI schat de calorieën en macro's, en op trainingsdagen groeit je caloriebudget mee.

## Wat het doet

- **Voeding:** foto of beschrijving van je maaltijd → Claude splitst het in onderdelen met grammen, kcal, eiwit, koolhydraten en vet. Grammen aanpassen rekent alles mee. Er is ook een snelle lijst met basisproducten.
- **Training:** je laatste 10 workouts uit Hevy, met duur, sets, volume, je zwaarste set per oefening en PR's.
- **Koppeling:** op een dag met een Hevy-training krijg je extra kcal (schatting: 5 kcal per trainingsminuut, 60% daarvan als koolhydraten).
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
| `HEVY_API_KEY` | je workouts ophalen | Hevy Pro → instellingen → Developer |

De sleutels blijven op de server (in de API-routes) en komen nooit in de browser.

## Opbouw

```
app/
  page.tsx                 de app
  api/analyze/route.ts     foto/beschrijving → voedingswaarden (Claude)
  api/hevy/workouts/       haalt je Hevy-workouts op
  manifest.ts              PWA-manifest
components/                LiftEat (hoofdscherm), DaySummary, FoodTab, TrainTab, ProgressTab
lib/
  storage.ts               opslag van je log (nu: localStorage)
  hevy.ts                  berekeningen voor volume, kcal, PR's
  foods.ts                 basisproducten per 100 g
```

## Volgende stappen

- **Accounts en opslag in de cloud** (bijv. Supabase), zodat je log op al je apparaten hetzelfde is. Alleen `lib/storage.ts` hoeft dan vervangen te worden.
- **Telefoon-app** met Expo (React Native), met dezelfde API-routes als backend.
- **Barcode scannen** voor verpakte producten.
