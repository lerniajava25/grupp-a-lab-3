# Snöröjning

En app för snöröjningsområden, bilder och anbud. Områden lagras som PostGIS-geometrier i WGS84 (EPSG:4326), medan bildfiler lagras i en S3-kompatibel bucket i Garage.

## Kör hela appen med Docker

Kräver Docker med Docker Compose och OpenSSL. Skapa först Garages RPC-hemlighet:

```shell
mkdir -p .secrets
openssl rand -hex 32 > .secrets/garage-rpc-secret
chmod 600 .secrets/garage-rpc-secret
```

Bygg appens backend- och frontend-images och starta hela stacken:

```shell
docker compose -f compose.yaml -f compose.build.yaml up -d --build
docker compose exec ollama ollama pull gemma3:4b
```

Öppna [http://localhost:3000](http://localhost:3000). Modellen hämtas separat med kommandot ovan och sparas sedan i Docker-volymen `ollama-data`, så den behöver inte hämtas igen vid omstart. Nedladdningen kräver internet och flera GB diskutrymme/minne. Bildanalysen körs lokalt. Appens backend och frontend använder egna images (`snorojning-backend:latest` och `snorojning-frontend:latest`); PostgreSQL/PostGIS, Garage och Ollama är separata tjänst-images.

Stoppa tjänsterna utan att radera deras data med `docker compose down`. Spara appens images till en fil:

```shell
docker save -o snorojning-app-images.tar snorojning-backend:latest snorojning-frontend:latest
```

På den andra datorn behövs Docker Compose samt `snorojning-app-images.tar`, `compose.yaml` och `garage.toml`. Kör `docker load -i snorojning-app-images.tar`, skapa `.secrets/garage-rpc-secret` med kommandona ovan, och starta med `docker compose up -d`. Compose hämtar vid behov PostgreSQL/PostGIS-, Garage- och Ollama-images från deras register. Hämta Ollama-modellen med `docker compose exec ollama ollama pull gemma3:4b`. Images-arkivet innehåller bara appens backend och frontend, inte tjänsternas data eller Ollama-modellen.

Ändra lösenord och S3-nycklar från standardvärden innan delad användning genom att sätta `DATABASE_PASSWORD`, `S3_ACCESS_KEY` och `S3_SECRET_KEY` i en `.env`-fil i projektroten. Använd starka, unika värden och dela inte `.env` eller `.secrets/garage-rpc-secret` tillsammans med images. Som standard exponeras appen bara på `127.0.0.1:3000`; `HOST_BIND_ADDRESS` kan ändras för åtkomst från andra datorer. API:t saknar autentisering och TLS är inte konfigurerat, så exponera det inte direkt mot internet.

## Lokal utveckling utan app-images

Kräver Java 25, Node.js och npm utöver Docker med Docker Compose. Starta bara stödtjänsterna och hämta modellen:

```shell
docker compose up -d postgres garage ollama
docker compose exec ollama ollama pull gemma3:4b
SPRING_DOCKER_COMPOSE_ENABLED=false ./mvnw spring-boot:run
```

Starta frontendens utvecklingsserver i en annan terminal:

```shell
cd frontend
npm install
npm run dev
```

Frontendens utvecklingsserver finns vanligtvis på `http://localhost:5173`. Ollama-modellen samt databas- och S3-inställningar kan ändras med miljövariablerna `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` och `S3_BUCKET`.

## Frontend

Frontend är utvecklad med React, TypeScript och Vite.
Kartfunktionaliteten använder Leaflet, React Leaflet och OpenStreetMap.

### Beställarvy

- Registrera områden med namn och beskrivning.
- Rita områden som polygoner direkt på kartan.
- Ladda upp bilder för dokumentation och AI-baserad snöanalys.
- Visa registrerade områden och inkomna anbud.

### Snöröjarvy

- Visa samtliga registrerade områden på en interaktiv översiktskarta.
- Välja områden via kartan eller områdeslistan.
- Visa områdesinformation, bilder och resultat från AI-analysen.
- Lämna anbud på registrerade områden.

Gränssnittet är responsivt och anpassat för både datorer och mobila
enheter. Användaren kan växla mellan beställarvyn och snöröjarvyn
via navigeringen.

### Komponentstruktur

Frontend är uppdelad i komponenter med olika ansvarsområden.

| Fil | Ansvar |
| --- | --- |
| App.tsx | State, API-anrop och övergripande applikationslogik. |
| Header.tsx | Navigering mellan användarvyer. |
| CreateAreaForm.tsx | Formulär för registrering och ritning av områden. |
| AreaList.tsx | Lista över registrerade områden. |
| AreaDetails.tsx | Områdesinformation och detaljkarta. |
| AreaMap.tsx | Kartkomponent för ritning och visning av områden. |
| OverviewMap.tsx | Interaktiv översiktskarta i snöröjarvyn. |
| PhotoSection.tsx | Bilduppladdning, bildvisning och AI-resultat. |
| BidSection.tsx | Anbudsformulär och visning av inkomna anbud. |
| types.ts | Gemensamma TypeScript-typer. |
| geometry.ts | Konvertering av koordinater mellan GeoJSON och Leaflet. |
| Workspace.css | Utseende, layout och responsiv design. |

### Kommunikation med backend

Frontend kommunicerar med Spring Boot via REST API och använder
Fetch API för att hämta och skicka data. Vid lokal utveckling
används Vites proxy för att vidarebefordra API-anrop till backend.
Standardvärdena i `compose.yaml` och `application.properties` är endast avsedda för lokal utveckling. Databas- och S3-inställningar kan ändras med miljövariablerna `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` och `S3_BUCKET`.

## API

### Områden

- `POST /api/areas` skapar ett område. `geometry` ska vara en GeoJSON `Polygon` vars koordinater är `[longitud, latitud]`.
- `GET /api/areas` listar områden.
- `GET /api/areas/{areaId}` hämtar ett område.

Exempel på begäran:

```json
{
  "name": "Uppfart",
  "description": "Röj även ytan framför garaget",
  "geometry": {
    "type": "Polygon",
    "coordinates": [[[18.0, 59.0], [18.1, 59.0], [18.1, 59.1], [18.0, 59.0]]]
  }
}
```

### Bilder

- `POST /api/areas/{areaId}/photos` tar emot `multipart/form-data` med fältet `file`.
- `GET /api/areas/{areaId}/photos` listar bildmetadata.
- `GET /api/areas/{areaId}/photos/{photoId}` hämtar bilden genom API:t.

Vid uppladdning analyserar Spring AI/Ollama bilden med den lokala visionmodellen och sparar `containsSnow` samt `snowAnalysisStatus` i fotometadatan. Statusarna är `COMPLETED`, `NOT_CONFIGURED` och `FAILED`; `FAILED` visas om Ollama inte är nåbar eller analysen misslyckas. Endast JPEG, PNG och WebP accepteras, med en gräns på 10 MB per bild. Bucket och S3-nycklar konfigureras via miljövariabler; bildinnehåll levereras inte publikt från Garage.

### Anbud

- `POST /api/areas/{areaId}/bids` lämnar anbud med entreprenörens namn, e-post, belopp och valfritt meddelande.
- `GET /api/areas/{areaId}/bids` listar anbud för området.

## Testning

Applikationen har testats manuellt med följande funktioner:

- Registrering av områden och ritning av polygoner.
- Val av områden via områdeslista och översiktskarta.
- Bilduppladdning och AI-analys av bilder med och utan snö.
- Registrering och visning av flera anbud per område.
- Växling mellan beställarvy och snöröjarvy.
- Responsiv layout vid skärmbredderna 320, 360 och 390 px.
- Lagring av områden, bilder och anbud efter omstart.

### Frontend

Kontrollera kod och bygg frontend:

```shell
cd frontend
npm run lint
npm run build
```

### Backend

Kör automatiserade tester från projektets rotkatalog. Docker krävs;
Testcontainers startar automatiskt en PostGIS-databas för backendens
integrationstester:

```shell
SPRING_DOCKER_COMPOSE_ENABLED=false ./mvnw test
```

Vid senaste testkörningen godkändes samtliga 12 backendtester
utan fel.

## Continuous Integration (CI)

Projektet använder GitHub Actions för automatiserad byggning
och testning vid push och Pull Requests mot main.

Konfigurationen finns i `.github/workflows/ci.yml` och
består av två parallella jobb:

- **Backend:** Java 25 och Maven. Bygger applikationen
  och kör tester med `./mvnw verify`.
- **Frontend:** Node.js 22. Installerar dependencies med
  `npm ci`, kontrollerar koden med `npm run lint` och
  bygger applikationen med `npm run build`.

Båda jobben körs i separata Ubuntu-miljöer.
Maven- och npm-cache används för att effektivisera körningarna.

Resultaten kan följas under fliken Actions i GitHub.
Syftet är att tidigt upptäcka fel vid kodändringar.

## Avgränsningar

Detta är en lokal API-grund. Innan API:t exponeras utanför en lokal utvecklingsmiljö behöver autentisering, åtkomstkontroll, secrets-hantering och en målplattform för driftsättning väljas.

Beställarvyn och snöröjarvyn är separata användargränssnitt,
inte autentiserade användarroller. Samtliga registrerade
områden är tillgängliga för båda vyerna. Anbud kan lämnas
och visas, men inte accepteras eller avslås i nuvarande version.
