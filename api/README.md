# API

Spring Boot backend: authentication, user/apiary/hive queries, TTN uplink ingestion and hive-flux estimation.

## Stack

- Java 25, Spring Boot 4.2
- Spring Data JPA + MariaDB (H2 for tests)
- Spring Security with stateless JWT (HS256)
- springdoc (Swagger UI)
- Maven (`./mvnw` wrapper included)
- Spotless (Palantir Java Format)

## Requirements

- JDK 25+
- MariaDB 11.8+ with the schema from [`../docs/db.sql`](../docs/db.sql)

## Run

```bash
cp ../.env.example ../.env     # fill in DB_*, JWT_SECRET, TTN_WEBHOOK_SECRET
./mvnw spring-boot:run
```

The app reads `.env` from `../.env` or `./.env`. Swagger: http://localhost:8080/swagger-ui/index.html

```bash
./mvnw test             # tests (H2, profile "test")
./mvnw spotless:apply   # format code
```

## Endpoints

All routes below have the `/api` prefix (controllers implementing `ApiController`).

| Method | Route | Access |
| :--- | :--- | :--- |
| POST | `/auth/sign-up`, `/auth/sign-in` | public |
| POST | `/webhook/uplink` | `X-Webhook-Secret` header |
| GET | `/users` | admin |
| PUT, PATCH | `/users/{userId}` | owner or admin |
| PATCH | `/users/{userId}/password` | owner or admin |
| GET | `/users/{userId}/hives`, `/hives/favourites` | owner or admin |
| GET | `/users/{userId}/apiaries` | owner or admin |
| POST | `/users/{userId}/claims` | owner or admin (body: `{"code":"..."}`) |
| GET | `/users/{userId}/orders` | owner or admin |
| GET | `/users/{userId}/billings` | owner or admin |
| POST | `/users/{userId}/billings` | owner or admin |
| DELETE | `/users/{userId}/billings/{id}` | owner or admin |
| GET | `/users/{userId}/addresses?type=shipping|billing` | owner or admin |
| POST | `/users/{userId}/addresses` | owner or admin |
| DELETE | `/users/{userId}/addresses/{id}` | owner or admin |
| GET | `/users/{userId}/hives/{hiveId}/readings` | owner or admin (`from`, `to` in ISO date-time) |
| GET | `/users/{userId}/hives/{hiveId}/readings/latest` | owner or admin |
| GET | `/users/{userId}/hives/{hiveId}/uplinks/latest` | owner or admin |
| GET | `/users/{userId}/hives/{hiveId}/uplinks` | owner or admin (`from`, `to` in ISO date-time; defaults to the 2 days before `to` or now) |
| GET | `/uplinks` | admin (paged) |
| GET | `/users/{userId}/hives/{hiveId}/events` | owner or admin (`unread=true` filters unread events) |
| GET | `/users/{userId}/hives/{hiveId}/events/unread-count` | owner or admin |
| PATCH | `/users/{userId}/hives/{hiveId}/events/{eventId}` | owner or admin |
| GET | `/users/{userId}/events/unread-count` | owner or admin (total across all hives) |
| GET, POST | `/users/{userId}/hives/{hiveId}/inspections` | owner or admin (the list omits `note`) |
| GET, PUT | `/users/{userId}/hives/{hiveId}/inspections/{inspectionId}` | owner or admin (includes `note`) |

List endpoints are paged (`page`, `size`, max 20) and return the total in the `X-Total-Count` header.

## Uplink flow

1. TTN decodes the payload ([`ttn_decoder.js`](../hardware/Comunicação%20BLE-LoRa/ttn_decoder.js)) and calls `POST /api/webhook/uplink`.
2. `UplinkService` finds the gateway by `dev_eui`, ignores duplicates (same gateway and `received_at`) and saves the uplink.
3. For each registered hive in the payload (matched by `c6_id`) it saves a reading and creates events for state changes, temperature below 10 °C or above 38 °C, and humidity below 30% or above 80%. The limit values themselves are in range. Temperature and humidity events are created only when entering an out-of-range condition; consecutive out-of-range readings do not duplicate them, and returning to range does not create a recovery event.
4. `ReadingsService` computes the daily balance with `BeeBalance` when readings are requested. See [the heuristic model](../docs/hive-flux-heuristic-model.md).
5. The uplink processor also compares the current day's running bee balance with the previous day's final balance using `(today - yesterday) / abs(yesterday) * 100`. It records an increase/decrease event when the relative change crosses +75%/-75%; it can trigger again that day only after returning below the threshold and crossing again. No event is generated when the previous day's balance is zero or unavailable.

## Structure

```
src/main/java/com/beetector/api
├── config         security, JWT, CORS, OpenAPI, /api prefix, paged responses
├── controllers    REST controllers
├── dtos           request / response records
├── exceptions     custom exceptions + RestExceptionHandler
├── models         JPA entities
├── repositories   Spring Data repositories
└── services       business logic (BeeBalance = heuristic model)
```
