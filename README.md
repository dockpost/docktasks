# Docktasks

The tasks view of [Dockpost](https://github.com/dockpost/dockpost), the open-source,
add-on based mail client: tasks due today across lists, every list of every account,
adding, completing, starring and editing tasks (title, notes, due day), with the due
day typed the way you write it or picked, and keyboard shortcuts (N, T, J/K, X, E, Z).

It fills Dockpost's `tasks.view` slot as add-on `dockpost.tasks`, and talks to
Dockpost only through the public [SDK](https://www.npmjs.com/package/@dockpost/sdk) and
[components](https://www.npmjs.com/package/@dockpost/components). It moved here from the
Dockpost repository with its history.

## Install

Dockpost offers it in its first-run setup, and under Add-ons → Available add-ons.

## Development

```sh
npm ci
npm run check && npm test && npm run build   # what CI runs; the add-on lands in dist/
```

To try a change, run a development build of Dockpost with this add-on's `dist/` (see the
Development section of Dockpost's README). A released Dockpost installs a `dockpost.*` add-on
only when it is signed with the project key, so a package built here does not install there.

## Releasing

1. Set `version` in `addon.toml` and commit it.
2. Tag the commit `v` plus that version and push the tag.
3. `.github/workflows/release.yml` builds the add-on, signs it with Dockpost's project
   key (the Actions secret `ADDON_SIGNING_KEY`) and publishes it as a release. Its
   summary shows the version's entry: add it under `dockpost.tasks` in Dockpost's
   `registry/v2/index.json` in a pull request.

## Licence

[MPL-2.0](LICENSE).
