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

## Använd Docker-tjänster på en annan dator vid lokal utveckling

PostgreSQL/PostGIS, Garage och Ollama kan köras på en annan dator medan backend och frontend körs som utvecklingsprocesser. Docker-värden behöver `compose.yaml`, `garage.toml` och en egen `.secrets/garage-rpc-secret`; skapa RPC-hemligheten enligt stegen ovan på värddatorn. Skapa även en ignorerad `.env`-fil i projektroten på värddatorn, med en privat IP-adress som är nåbar från appdatorn och egna starka hemligheter:

```dotenv
HOST_BIND_ADDRESS=192.168.1.20
DATABASE_PASSWORD=byt-till-ett-unikt-langt-losenord
S3_ACCESS_KEY=byt-till-en-egen-access-key
S3_SECRET_KEY=byt-till-en-egen-lang-hemlighet
```

Byt `192.168.1.20` mot Docker-värdens privata LAN- eller VPN-adress. Ange lösenordet innan den första starten; ändring av `DATABASE_PASSWORD` ändrar inte lösenordet i en redan initialiserad PostgreSQL-volym. Starta tjänsterna och hämta modellen på Docker-värden:

```shell
docker compose up -d postgres garage ollama
docker compose exec ollama ollama pull gemma3:4b
```

På datorn som kör backend anger du samma databas- och S3-uppgifter och Docker-värdens adress. Exempel i samma terminal som backendstarten:

```shell
export DOCKER_HOST_IP=192.168.1.20
export DATABASE_URL="jdbc:postgresql://${DOCKER_HOST_IP}:5432/snorojning"
export DATABASE_USERNAME=snorojning
export DATABASE_PASSWORD='samma-losenord-som-pa-docker-varden'
export S3_ENDPOINT="http://${DOCKER_HOST_IP}:3900"
export S3_ACCESS_KEY='samma-access-key-som-pa-docker-varden'
export S3_SECRET_KEY='samma-hemlighet-som-pa-docker-varden'
export OLLAMA_BASE_URL="http://${DOCKER_HOST_IP}:11434"
SPRING_DOCKER_COMPOSE_ENABLED=false ./mvnw spring-boot:run
```

Starta frontend som vanligt i en annan terminal. Om backend körs på en annan dator än frontendens Vite-server, sätt proxyns mål när du startar Vite, till exempel `VITE_API_PROXY_TARGET=http://192.168.1.30:8080 npm run dev` från `frontend/` (byt adressen mot backendens IP). Standardmålet är fortfarande `http://localhost:8080`.

Brandväggen på Docker-värden måste tillåta anslutningar från appdatorn till portarna `5432`, `3900` och `11434`. Begränsa åtkomsten till appdatorns IP eller ett VPN och exponera inte dessa portar direkt mot internet: trafiken är inte TLS-skyddad, Ollama saknar autentisering och API:t har ingen inloggning. `HOST_BIND_ADDRESS` är som standard `127.0.0.1`, så lokala utvecklingsinstallationer förblir endast lokala.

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

## Avgränsningar

Detta är en lokal API-grund. Innan API:t exponeras utanför en lokal utvecklingsmiljö behöver autentisering, åtkomstkontroll, secrets-hantering och en målplattform för driftsättning väljas.