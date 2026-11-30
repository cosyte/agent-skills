#!/usr/bin/env bash
#
# Builds the archive a release carries for docs.cosyte.com, into an output directory (the first
# argument, dist-artifacts by default):
#
#   docs-content.tar.gz   the tracked files of docs-content/, at the archive root, as the working
#                         tree holds them (the release fills in the "Current numbers" sections
#                         before this runs)
#
#   scripts/pack-docs.sh [output directory]
#
# The docs site mounts a release that carries docs-content.tar.gz with intro.md and sidebars.json at
# its root. This repository ships no source archive: the site lists it as documentation only.
#
# The archive is reproducible: members in name order, owned by 0:0, dated by the commit, gzip without
# a name or a time. It is built before the output directory is touched, so a run that fails leaves
# nothing half built behind.

set -euo pipefail

root="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$root"
out="${1:-dist-artifacts}"

fail() {
  echo "scripts/pack-docs.sh: $*" >&2
  exit 1
}

for f in docs-content/intro.md docs-content/sidebars.json; do
  [ -f "$f" ] || fail "${f} is missing: the docs site needs it in every docs-content.tar.gz"
done

epoch="$(git log -1 --format=%ct)"
work="$(mktemp -d)"
trap 'rm -rf "$work"' EXIT

# docs-content/: its tracked files, named from inside it.
(cd docs-content && git ls-files -z) > "${work}/docs.list"
[ -s "${work}/docs.list" ] || fail "docs-content/ has no tracked file"

tar --create --format=ustar --sort=name --mtime="@${epoch}" --owner=0 --group=0 --numeric-owner \
  --mode='u+rw,go+r,go-w' --directory=docs-content --null --files-from="${work}/docs.list" \
  | gzip -n -9 > "${work}/docs-content.tar.gz"

mkdir -p "$out"
mv "${work}/docs-content.tar.gz" "$out/"
echo "${out}/docs-content.tar.gz: $(tar -tzf "${out}/docs-content.tar.gz" | wc -l) files"
