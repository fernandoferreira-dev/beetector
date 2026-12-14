# Beetector

Telemetry and hive-flux estimation platform for *Apis mellifera* colonies. Edge nodes in each hive measure temperature, humidity, sound and entrance passages, a gateway relays them over LoRaWAN, and a web app shows colony activity and alerts.

The entrance sensor is **non-directional** (it counts passages, not direction), so the net population flux is estimated with a circadian heuristic model. See [docs](docs/README.md).

## Architecture

```mermaid
flowchart LR
    C6["Hive node<br/>XIAO ESP32-C6"] -- BLE --> S3["Cluster Head<br/>XIAO ESP32-S3 + Wio-SX1262"]
    S3 -- LoRaWAN --> LoRa Gateway
    LoRa Gateway -- "webhook" --> API["Spring Boot API"]
    API --- DB[("MariaDB")]
    WEB["Angular web app"] -- REST + JWT --> API
        Mobile["React Native app"] -- REST + JWT --> API
```

## Repository layout

| Folder | Content |
| :--- | :--- |
| [`api/`](api/README.md) | Spring Boot backend (REST API, TTN webhook, heuristic model) |
| [`web/`](web/README.md) | Angular frontend, served by the API in production |
| [`hardware/`](hardware/README.md) | Firmware sketches, wiring and TTN payload decoder |
| [`docs/`](docs/README.md) | Database schema, heuristic model, bee-sound notes, BOM |

## Quick start (Docker)

```bash
git clone https://github.com/fernandoferreira-dev/beetector.git
cd beetector

cp .env.example .env     # then fill in the values
docker compose up --build
```

- App: http://localhost:8080
- Swagger: http://localhost:8080/swagger-ui/index.html

The image builds the Angular app and bundles it into the Spring Boot jar, so a single container serves both. The container only listens on
