#!/usr/bin/env bash
# Downloads the Windows x64 speech runtimes that ship inside the BetterWispr installer:
#   - sherpa-onnx  (sherpa-onnx-offline.exe + DLLs)  -> runs Parakeet TDT v3
#   - whisper.cpp  (whisper-cli.exe + DLLs)          -> runs Whisper models
#   - KWS model    (sherpa-onnx keyword spotter)     -> the hands-free wake word
# and places them in src-tauri/runtimes/{sherpa-onnx,whisper,kws}/, which tauri.conf.json bundles.
#
# Usage (from apps/desktop, e.g. in CI with GH_TOKEN set):
#   bash scripts/fetch-runtimes.sh
# sherpa-onnx is pinned (SHERPA_VERSION, default v2.0.4) because src/wake.rs mirrors its C API
# structs; update both together. WHISPER_VERSION defaults to the newest release with the asset. For offline testing, point SHERPA_ARCHIVE / WHISPER_ARCHIVE at local files.
set -euo pipefail

cd "$(dirname "$0")/.."
DEST="src-tauri/runtimes"
WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT

SHERPA_REPO="k2-fsa/sherpa-onnx"
SHERPA_VERSION="${SHERPA_VERSION:-v2.0.4}"
# Release build with the static C runtime (no Visual C++ redistributable needed). Never Debug:
# Debug DLLs need Visual Studio's debug runtime, which users don't have.
SHERPA_ASSET_RE='win-x64-shared(-MT-Release)?[.]tar[.]bz2$'
KWS_MODEL="sherpa-onnx-kws-zipformer-gigaspeech-3.3M-2024-01-01"
KWS_URL="https://github.com/k2-fsa/sherpa-onnx/releases/download/kws-models/$KWS_MODEL.tar.bz2"
WHISPER_REPO="ggml-org/whisper.cpp"
WHISPER_ASSET_RE='^whisper-bin-x64[.]zip$'

# Prints "<url>" of the first (newest) non-prerelease release asset matching a regex.
resolve_asset() {
  local repo="$1" version="$2" re="$3" endpoint filter
  if [[ "$version" == "latest" ]]; then
    endpoint="repos/$repo/releases?per_page=20"
    filter="[.[] | select(.draft | not) | select(.prerelease | not)]"
  else
    endpoint="repos/$repo/releases/tags/$version"
    filter="[.]"
  fi
  gh api "$endpoint" --jq "$filter | map([.assets[] | select(.name | test(\"$re\")) | select(.name | test(\"cuda|gpu|directml|debug\"; \"i\") | not)] | sort_by(.name | length) | .[0]) | map(select(. != null)) | .[0].browser_download_url // empty"
}

download() {
  local url="$1" out="$2"
  echo "  downloading $url"
  curl -fL --retry 4 --retry-delay 3 -o "$out" "$url"
}

# Copies the runner exe plus every DLL found next to it or in sibling lib/ bin/ folders.
install_runner() {
  local tree="$1" exe_name="$2" target="$3"
  local exe
  exe="$(find "$tree" -type f -iname "$exe_name" | head -n 1)"
  if [[ -z "$exe" ]]; then
    echo "error: $exe_name not found in archive" >&2
    exit 1
  fi
  rm -rf "$target"
  mkdir -p "$target"
  cp "$exe" "$target/"
  local root
  root="$(dirname "$(dirname "$exe")")"
  while IFS= read -r dll; do
    [[ -e "$target/$(basename "$dll")" ]] || cp "$dll" "$target/"
  done < <(find "$(dirname "$exe")" "$root" -maxdepth 2 -type f -iname '*.dll')
  # Licenses travel with the binaries
  find "$tree" -maxdepth 3 -type f \( -iname 'LICENSE*' -o -iname 'COPYING*' \) | head -n 3 | while read -r lic; do
    cp "$lic" "$target/$(basename "$lic").txt" 2>/dev/null || true
  done
}

extract_zip() {
  local zip="$1" out="$2"
  mkdir -p "$out"
  if command -v unzip >/dev/null 2>&1; then
    unzip -q -o "$zip" -d "$out"
  elif command -v 7z >/dev/null 2>&1; then
    7z x -y -o"$out" "$zip" >/dev/null
  else
    tar -xf "$zip" -C "$out"
  fi
}

echo "==> sherpa-onnx"
sherpa_archive="${SHERPA_ARCHIVE:-}"
if [[ -z "$sherpa_archive" ]]; then
  url="$(resolve_asset "$SHERPA_REPO" "$SHERPA_VERSION" "$SHERPA_ASSET_RE")"
  [[ -n "$url" ]] || { echo "error: no sherpa-onnx Windows asset found" >&2; exit 1; }
  sherpa_archive="$WORK/sherpa.tar.bz2"
  download "$url" "$sherpa_archive"
  SHERPA_URL="$url"
fi
mkdir -p "$WORK/sherpa"
tar -xjf "$sherpa_archive" -C "$WORK/sherpa"
install_runner "$WORK/sherpa" "sherpa-onnx-offline.exe" "$DEST/sherpa-onnx"
for lib in sherpa-onnx-c-api.dll onnxruntime.dll; do
  [[ -f "$DEST/sherpa-onnx/$lib" ]] || { echo "error: $lib missing from sherpa-onnx archive" >&2; exit 1; }
done

echo "==> wake word model"
kws_archive="${KWS_ARCHIVE:-}"
if [[ -z "$kws_archive" ]]; then
  kws_archive="$WORK/kws.tar.bz2"
  download "$KWS_URL" "$kws_archive"
fi
mkdir -p "$WORK/kws"
tar -xjf "$kws_archive" -C "$WORK/kws"
src="$WORK/kws/$KWS_MODEL"
rm -rf "$DEST/kws"
mkdir -p "$DEST/kws"
cp "$src/encoder-epoch-12-avg-2-chunk-16-left-64.int8.onnx" "$DEST/kws/encoder.int8.onnx"
cp "$src/decoder-epoch-12-avg-2-chunk-16-left-64.onnx" "$DEST/kws/decoder.onnx"
cp "$src/joiner-epoch-12-avg-2-chunk-16-left-64.int8.onnx" "$DEST/kws/joiner.int8.onnx"
cp "$src/tokens.txt" "$DEST/kws/tokens.txt"
[[ -f "$src/README.md" ]] && cp "$src/README.md" "$DEST/kws/MODEL-README.md"

echo "==> whisper.cpp"
whisper_archive="${WHISPER_ARCHIVE:-}"
if [[ -z "$whisper_archive" ]]; then
  url="$(resolve_asset "$WHISPER_REPO" "${WHISPER_VERSION:-latest}" "$WHISPER_ASSET_RE")"
  [[ -n "$url" ]] || { echo "error: no whisper.cpp Windows asset found" >&2; exit 1; }
  whisper_archive="$WORK/whisper.zip"
  download "$url" "$whisper_archive"
  WHISPER_URL="$url"
fi
extract_zip "$whisper_archive" "$WORK/whisper"
install_runner "$WORK/whisper" "whisper-cli.exe" "$DEST/whisper"

{
  echo "sherpa-onnx: ${SHERPA_URL:-$sherpa_archive}"
  echo "whisper.cpp: ${WHISPER_URL:-$whisper_archive}"
  echo "wake word model: ${KWS_ARCHIVE:-$KWS_URL}"
} > "$DEST/SOURCES.txt"

echo "==> bundled runtimes"
find "$DEST" -type f -not -name README.md | sort
