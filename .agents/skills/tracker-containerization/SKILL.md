---
name: tracker-containerization
description: Create and maintain Tracker's Docker development environment, Compose services, just commands, container health and smoke checks, and container-specific CI. Use for portable development commands and container dependency problems; exclude unrelated app features and general CI changes.
---

# Tracker containerization

Give contributors a consistent development environment through `docker compose up --build`. Docker supplies Node, npm, and dependencies; Expo Go runs the app on a phone.

Read [maintenance.md](references/maintenance.md) before changing container behavior. Inspect the current package manifest, lockfile, Dockerfile, Compose file, justfile, and workflow. Follow AGENTS.md's versioned Expo documentation requirements whenever changing Expo commands.

Keep dependency installation deterministic with `npm ci`. Maintain a supported exact Node patch and the manifest's npm version. Use Expo's SDK-compatible installer for package additions. Keep host and container dependencies separate, including one-shot tooling and the running development service. Do not erase project volumes as a routine fix for dependency problems.

Maintain the one-command startup path and document phone networking separately. Keep just optional and its recipes equivalent to documented Compose commands. Health checks must test readiness; smoke checks must verify Android bundling and propagate failures.

Keep pipeline edits limited to container build, startup, smoke checks, diagnostics, and cleanup. Preserve Quality, Tests, and coverage reporting. APK builds, EAS release work, registry publishing, and production deployment require a task that actually asks for them.

Validate changed Compose configuration, image build, startup, readiness, and relevant smoke behavior. Run lint and typecheck, plus tests when dependency or command changes affect them. Report exactly which checks ran and which environments were tested; do not claim phone or cross-platform verification from a Linux container alone.
