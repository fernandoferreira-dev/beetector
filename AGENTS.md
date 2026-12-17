# AGENTS.md

Guidance for AI coding agents (and humans) working on Beetector.

## Documentation is part of the change

Any change that affects behaviour, configuration, wiring or data formats **must** update the related documentation in the same commit. Before finishing a task, check the table below and update every row that applies.

| If you change... | Check and update |
| :--- | :--- |
| A REST route, its access rule, or request/response DTO | `api/README.md` (Endpoints table), Swagger annotations if any |
| Database tables or columns (`docs/db.sql`) | JPA entities in `api/.../models`, DTOs, repositories, `api/README.md` |
| A JPA entity | `docs/db.sql` (they must match), related DTOs |
| Environment variables (`application.yaml`, code using `@Value`) | `.env.example`, root `README.md` (Configuration table) |
| `BeeBalance` (weights, thresholds, time windows) | `docs/hive-flux-heuristic-model.md` **and** `.pt.md`, the Javadoc of `BeeBalance` |
| BLE packet layout (C6 `pkt[]`, S3 `processarPacote`) | `hardware/README.md`, both `.ino` files, `ttn_decoder.js` |
| LoRaWAN payload layout (S3 `payload[]`) | `hardware/Comunicação BLE-LoRa/ttn_decoder.js`, `TtnUplinkRequest`, `UplinkService`, `docs/db.sql` |
| Hive state codes or thresholds | `hardware/README.md`, `docs/db.sql` comments, decoder `ESTADOS`, frontend labels |
| Pins or wiring | The matching file in `hardware/Ligações/`, the sketch constants |
| Hardware components | `docs/Materials.md`, `hardware/README.md` |
| Frontend routes | `PageController` (Spring must serve `index.html` for them), `web/README.md` |
| Icons used in the frontend | `docs/icons.txt` |
| Dockerfile, `docker-compose.yml`, build tool versions | Root `README.md`, `api/README.md`, `web/README.md` (Requirements and Run sections) |
| Folder structure | The structure sections of the affected README |

## Verify before you document

- Read the code. Do not copy numbers (versions, ports, byte sizes, thresholds) from existing docs without checking them against the source.
- If code and docs disagree, say so in your reply and ask which one is right. Do not silently pick one.
- Never invent information. If something cannot be confirmed, leave a `<!-- TODO: ... -->` and mention it in your reply.
- Keep `docs/hive-flux-heuristic-model.md` and `.pt.md` equivalent. Changing one without the other is a bug.

## Documentation map

- `README.md`: overview, architecture, quick start, configuration
- `api/README.md`: backend setup, endpoints, uplink flow
- `web/README.md`: frontend setup and build
- `hardware/README.md`: devices, wiring, firmware, pairing
- `docs/`: schema, heuristic model, bee-sound notes, materials, icons

## Code conventions

- Keep the existing style and keep changes simple. No new dependency or abstraction without a clear need.
- Java: 4 spaces, format with `./mvnw spotless:apply`. Controllers implement `ApiController` to get the `/api` prefix. Public classes and methods get a short Javadoc.
- Web / Markdown / YAML: 2 spaces. LF line endings, UTF-8 (see `.editorconfig`).
- Firmware (C/Arduino): comments and serial messages in Portuguese, as in the existing sketches.
- Never commit secrets (`.env`, LoRaWAN keys, JWT secret, tunnel token). Use `.env` or a git-ignored `secrets.h`.

## Before finishing a task

1. `cd api && ./mvnw test` passes (when the API changed).
2. The documentation table above was checked and updated.
3. `.env.example` matches the variables the code reads.
4. The reply lists the docs that were updated, and any doubts or TODOs left.
