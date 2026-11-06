# Tracker exercise catalog

Exercise data by [RepDB (repdb.co)](https://repdb.co).

This is bundled content for the Tracker application, not a standalone dataset
distribution. Data and static illustrations are used under the RepDB Free Tier
License; its full text and attribution are in `assets/exercises/`.

The source is pinned to revision
`3a4741335f8de5bcd88290bef62ccac10339445e` of
[`RepDB/exercise-dataset`](https://huggingface.co/datasets/RepDB/exercise-dataset/tree/3a4741335f8de5bcd88290bef62ccac10339445e).
The build manifest records source and illustration SHA-256 checksums.

## Normalization and tracking review

The source has 701 entries. `savasana` is excluded because it has no primary
muscle. The remaining 700 retain stable `repdb:<source-id>` identities. The first
source primary is the main target; additional primaries precede the source
secondary list, with duplicate muscles removed.

`tracking-modes.json` explicitly assigns every included identity to one of
Tracker's eight tracking modes. The application never infers a mode from an
exercise name. The review distinguishes unweighted support equipment from
external loads, static holds from repetitions, assisted versus weighted pull-ups
and dips, and loaded carries from timed/distance cardio. Resistance-band-only
movements use repetition tracking without an invented kilogram load. Loaded
isometric holds use weight + duration. Carries and sled movements use weight +
distance. Additions or source updates require updating and reviewing this map.

`scripts/build_exercise_catalog.py` reproduces normalized app data and acquires
one static main/peak/start illustration and a 104-pixel thumbnail per exercise.
It needs Python 3 with Pillow and network access during development only.
Premium samples and animations are never imported. The app uses static Metro
asset references and makes no request to RepDB or an image host.
