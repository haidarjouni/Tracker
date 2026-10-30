# Container maintenance

## Runtime and dependency isolation

The initial runtime is `node:22.22.0-bookworm-slim` with npm `10.9.2`, matching package.json. Check the current Expo SDK's Node requirements before upgrading. Update the Dockerfile, manifest metadata when appropriate, and documentation together; keep upgrades intentional.

The image includes a clean source snapshot for standalone use. Compose overlays the checkout for development. `docker/entrypoint.sh` runs `npm ci` before executing commands, including after lockfile changes. A failed install must prevent startup. This favors reliability over startup speed; the npm download cache persists.

The app uses named dependency and Expo-state volumes. Tooling runs use private anonymous dependency and Expo-state volumes so `npm ci` cannot delete the running app's dependencies. Never mount host node_modules into either service. Coverage output stays in the checkout. Do not run concurrent dependency-writing tooling commands against the same manifest/lockfile.

Shell scripts need LF endings, enforced by .gitattributes. Docker Desktop supplies Linux containers on Windows/macOS; Docker Engine with Compose supports Linux. Do not claim architectures or host platforms that were not exercised. On Linux, container-generated checkout files may be owned by root; document this rather than changing permissions across the repository.

## Phone access and file watching

Publish TCP 8081 and run Expo in LAN mode. Containers cannot reliably discover the host's Wi-Fi address. Contributors can enter `exp://<computer-LAN-IP>:8081` manually in Expo Go, or set TRACKER_HOST to that address before startup to correct the advertised URL. Never advertise a container IP as a working phone address. Keep the phone on the same network and allow local firewall access.

TRACKER_POLLING=1 enables Chokidar polling for NativeWind's Tailwind watcher. It is not a universal Metro polling switch: if Metro misses Docker Desktop bind-mount changes, use the Docker Desktop/WSL filesystem guidance in the README and explicitly reload/restart Metro as needed. Verify editing and bundling rather than assuming polling solves every watcher.

## Checks and CI

- `docker compose config --quiet` validates configuration.
- `docker compose build` builds the pinned tooling environment.
- `docker compose up --detach --wait --wait-timeout 420 app` waits for readiness, including dependency installation.
- `docker compose exec -T app node /opt/tracker/health.cjs` checks Metro's status response with a bounded timeout.
- `docker compose exec -T app node /opt/tracker/smoke.cjs` checks health then exports Android JavaScript into /tmp. It is not an APK or native persistence test.
- `docker compose run --rm tools npm run lint` and analogous commands run checks without host Node. just recipes are shortcuts for these commands.

The Container smoke CI job is independent of Quality and Tests. It verifies the isolated tooling service as well as Metro/export. It uses a job-specific Compose project, prints failure logs, and removes only that project's volumes during cleanup. Local `down` preserves cached volumes.

For startup/install changes, validate a clean image without host dependencies and restart after a lockfile change in an isolated temporary checkout. For watcher changes, validate a source edit appears inside the container and in newly requested bundle output. Phone opening and native SQLite persistence need a physical device; record those separately.

Consult current official Expo CLI and Docker Compose documentation when changing flags, readiness, networking, or supported versions. Avoid copying generic deployment patterns into this mobile development setup.
