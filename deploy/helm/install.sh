#!/usr/bin/env bash
set -euo pipefail

release=${1:-pianoob}
namespace=${2:-pianoob}
if (( $# > 0 )); then shift; fi
if (( $# > 0 )); then shift; fi
chart_dir="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)/pianoob"

helm upgrade --install "$release" "$chart_dir" --namespace "$namespace" --create-namespace \
  --atomic --wait --timeout 4m "$@"

selector="app.kubernetes.io/name=cloudflared,app.kubernetes.io/instance=$release"
deployment=$(kubectl -n "$namespace" get deployments -l "$selector" -o name)
if [[ -z "$deployment" ]]; then exit 0; fi

for attempt in {1..10}; do
  url=$(kubectl -n "$namespace" logs "$deployment" |
    sed -nE 's/.*(https:\/\/[a-z0-9-]+\.trycloudflare\.com).*/\1/p' |
    tail -n 1) || url=
  if [[ -n "$url" ]] && curl --silent --fail --max-time 5 "$url/healthz" >/dev/null; then
    printf '\nPianoob HTTPS: %s\n' "$url"
    exit 0
  fi
  sleep 3
done

printf 'Quick Tunnel URL or public health check timed out. Inspect: kubectl -n %s logs %s\n' "$namespace" "$deployment" >&2
exit 1
