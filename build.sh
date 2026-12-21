#!/bin/sh
# Lint, pack and sign the extension: ./build.sh <teax.py> <signing key file>
set -eu
cd "$(dirname "$0")"
teax=$1; key=$2
version=$(sed -n 's/.*"version": "\(.*\)".*/\1/p' src/extension.json)
name=$(sed -n 's/.*"key": "\(.*\)".*/\1/p' src/extension.json)
run="uv run -q --no-project --python 3.12 --with cryptography python"
mkdir -p dist
$run "$teax" lint src
$run "$teax" pack src --key-file "$key" --out "dist/$name-$version.teax"
$run "$teax" verify "dist/$name-$version.teax" --pubkey "$(cat "$key.pub")"
