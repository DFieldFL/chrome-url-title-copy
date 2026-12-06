#!/usr/bin/env bash
# Build the Chrome Web Store upload: url-title-copier-<version>.zip, holding
# the committed extension files at HEAD (not docs, CI, tests or this script).
set -euo pipefail

cd "$(dirname "$0")"

version=$(sed -n 's/^ *"version": *"\([^"]*\)".*/\1/p' manifest.json)
if [ -z "$version" ]; then
  echo "Could not read the version from manifest.json." >&2
  exit 1
fi

if [ -n "$(git status --porcelain)" ]; then
  echo "Warning: uncommitted changes are not included; the zip is built from HEAD." >&2
fi

# Everything committed except these: docs, CI, tests and tooling.
exclude=(
  ':(exclude).github'
  ':(exclude).gitignore'
  ':(exclude)AGENTS.md'
  ':(exclude)CLAUDE.md'
  ':(exclude)README.md'
  ':(exclude)docs'
  ':(exclude)package.sh'
  ':(exclude)test'
)

out="url-title-copier-$version.zip"
git archive --format=zip -o "$out" HEAD -- . "${exclude[@]}"

echo "Built $out:"
git archive --format=tar HEAD -- . "${exclude[@]}" | tar -t | sed 's/^/  /'
