# Snöröjning API

En första backendversion för snöröjningsområden, bilder och anbud. Områden lagras som PostGIS-geometrier i WGS84 (EPSG:4326), medan bildfiler lagras i en S3-kompatibel bucket i Garage.

## Lokal utveckling

Kräver Java 25, Docker med Docker Compose och OpenSSL.

Skapa en lokal RPC-hemlighet innan du startar Garage. Filen ligger i en Git-ignorerad katalog och monteras bara in i Garage-containern:

```shell
mkdir -p .secrets
openssl rand -hex 32 > .secrets/garage-rpc-secret
chmod 600 .secrets/garage-rpc-secret
```

Generera inte en ny nyckel varje gång du startar om tjänsterna; behåll filen för att återanvända samma hemlighet.

```shell
docker compose up -d
./mvnw spring-boot:run
```

PostgreSQL/PostGIS och Garage körs lokalt. Standardvärdena i `compose.yaml` och `application.properties` är endast avsedda för lokal utveckling. Databas- och S3-inställningar kan ändras med miljövariablerna `DATABASE_URL`, `DATABASE_USERNAME`, `DATABASE_PASSWORD`, `S3_ENDPOINT`, `S3_REGION`, `S3_ACCESS_KEY`, `S3_SECRET_KEY` och `S3_BUCKET`.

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

Endast JPEG, PNG och WebP accepteras, med en gräns på 10 MB per bild. Bucket och S3-nycklar konfigureras via miljövariabler; bildinnehåll levereras inte publikt från Garage.

### Anbud

- `POST /api/areas/{areaId}/bids` lämnar anbud med entreprenörens namn, e-post, belopp och valfritt meddelande.
- `GET /api/areas/{areaId}/bids` listar anbud för området.

## Avgränsningar

Detta är en lokal API-grund: autentisering/behörigheter, kartgränssnitt, Spring AI och automatisk molndriftsättning ingår inte. Innan API:t exponeras utanför en lokal utvecklingsmiljö behöver autentisering, åtkomstkontroll, secrets-hantering och en målplattform för driftsättning väljas.