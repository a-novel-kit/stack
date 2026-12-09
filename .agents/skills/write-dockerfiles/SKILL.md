---
name: write-dockerfiles
description: >
  Write or review Dockerfiles, compose files, and builds/ assets for services and development
  images. Load for any builds/ change; add language skills for scripts or SQL.
---

# Dockerfile and Compose Writing Skill

All build artifacts of a service live under `builds/`: its Dockerfiles, its compose files and the
database image's assets. The developer guide holds every convention; this skill routes you to it and
adds the agent's process.

## Read first

| When you                                               | Read                                                                                                                                                                                       |
| ------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Add an image, or decide which kind it is               | [Image kinds](../../../docs/practices/containers.md#image-kinds)                                                                                                                           |
| Build an image locally                                 | [Build an image locally](../../../docs/practices/containers.md#build-an-image-locally)                                                                                                     |
| Write or change a Go server or job image               | [Go images](../../../docs/practices/containers.md#go-images)                                                                                                                               |
| Add or change a `HEALTHCHECK`                          | [Healthchecks](../../../docs/practices/containers.md#healthchecks)                                                                                                                         |
| Change the database image, its locks or its extensions | [The database image](../../../docs/practices/containers.md#the-database-image)                                                                                                             |
| Move the database to a new PostgreSQL major            | [The database image](../../../docs/practices/containers.md#the-database-image), `app/infra/docs/runbooks/database.md#postgresql-major-upgrades`                                            |
| Copy executables, set `USER`, name an `ARG` or `ENV`   | [Dockerfile rules](../../../docs/practices/containers.md#dockerfile-rules)                                                                                                                 |
| Change `.dockerignore`                                 | [.dockerignore](../../../docs/practices/containers.md#dockerignore)                                                                                                                        |
| Add or change a compose file                           | [The files](../../../docs/practices/compose.md#the-files), [What every file shares](../../../docs/practices/compose.md#what-every-file-shares)                                             |
| Change `podman-compose.yaml`                           | [The development compose contract](../../../docs/practices/compose.md#the-development-compose-contract), [Ports and connections](../../../docs/practices/compose.md#ports-and-connections) |
| Set a database's credentials                           | [Postgres settings](../../../docs/practices/compose.md#postgres-settings)                                                                                                                  |
| Write a test env, or change the CI or e2e files        | [Test envs](../../../docs/practices/compose.md#test-envs), [CI and end-to-end files](../../../docs/practices/compose.md#ci-and-end-to-end-files)                                           |
| Review a `builds/` change                              | [Containers checklist](../../../docs/practices/containers.md#review-checklist), [Compose checklist](../../../docs/practices/compose.md#review-checklist)                                   |
| Change a service's own image specifics                 | that service's `README.md` ("Database image") and `CONTRIBUTING.md`                                                                                                                        |

Read the linked sections before acting; this skill holds only the agent-specific process.

## Before you edit

Read the existing files in `builds/`, and the template's copy of the file you change: every
Dockerfile follows the same structure, so copy it rather than invent one. Load `write-bash-scripts`
for an entrypoint or another script, and `write-sql` for the database's init SQL.

## After every edit

Rebuild the image you changed, and never call a build correct without running it: a cached layer can
hide a failing step. Rebuild every image with `a-novel build --type=podman -y` (`use-a-novel-cli`)
when the change reaches more than one. For a compose change, start the scenario it serves through
the CLI (`a-novel run` for `podman-compose.yaml`, `a-novel test` for a test env) and confirm its
services turn healthy.
