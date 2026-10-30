# Docker Compose is the only required runtime; just is an optional shortcut.
set windows-shell := ["powershell.exe", "-NoLogo", "-NoProfile", "-Command"]

default:
    @just --list

build:
    docker compose build

up:
    docker compose up --build app

down:
    docker compose down

logs:
    docker compose logs --follow app

shell:
    docker compose run --rm tools sh

lint:
    docker compose run --rm tools npm run lint

typecheck:
    docker compose run --rm tools npm run typecheck

test:
    docker compose run --rm tools npm test -- --runInBand

coverage:
    docker compose run --rm tools npm run test:coverage

health:
    docker compose exec -T app node /opt/tracker/health.cjs

smoke:
    docker compose exec -T app node /opt/tracker/smoke.cjs
