# ESLint cache

`yarn lint` uses `.cache/eslint.json` locally and in CI. This file is not ignored
and can be committed. Run `yarn lint` after changing source files to refresh it.

ESLint checks file contents and its configuration before reusing results, and
invalidates entries when the Node or ESLint version changes. Cache entries also
contain absolute paths, so a cache generated in another checkout or operating
system may need to be rebuilt.

The CI lint job restores and saves this same file with `actions/cache`, keyed by
the runner OS, Node version, lint configuration, dependencies, and commit. It can
restore a previous commit's cache and lint only changed files. Other matrix jobs
do not restore the ESLint cache.
