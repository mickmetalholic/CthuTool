#!/bin/sh
# Run as the gateway user after the host-services proxy rollout has settled.
set -eu
umask 077
audit() {
    kubectl --kubeconfig "$HOME/.kube/homelab-auditor.yaml" --request-timeout=10s -n host-services get "$@"
}
endpoint=$(audit endpointslice -l kubernetes.io/service-name=host-services \
    -o 'jsonpath={range .items[*].endpoints[*]}{.targetRef.kind}{" "}{.targetRef.uid}{" "}{.conditions.ready}{" "}{.addresses[*]}{"\n"}{end}')
pod=$(audit pods -l app.kubernetes.io/name=host-services-proxy \
    -o 'jsonpath={range .items[*]}{.metadata.uid}{" "}{.status.phase}{" "}{.status.podIP}{"\n"}{end}')
read -r uid phase ip <<EOF
$pod
EOF
if [ -z "$uid" ] || [ "$pod" != "$uid Running $ip" ] ||
   [ "$endpoint" != "Pod $uid true $ip" ] ||
   ! printf '%s\n' "$ip" | grep -Eq '^10\.42\.0\.([2-9]|[1-9][0-9]|1[0-9][0-9]|2[0-4][0-9]|25[0-4])$'; then
    echo 'Expected one ready endpoint matching the running proxy Pod UID and IP. Pin unchanged.' >&2
    exit 1
fi
file="$HOME/.config/cthu-lan-mcp/peer.env"
tmp=$(mktemp "$file.XXXXXX")
trap 'rm -f "$tmp"' EXIT
printf 'CTHU_GATEWAY_PEERS=%s\n' "$ip" > "$tmp"
if cmp -s "$tmp" "$file"; then
    echo 'Verified existing proxy pin.'
else
    mv "$tmp" "$file"
    systemctl --user try-restart cthu-lan-mcp.service
    echo 'Updated proxy pin. Verify discovery from Sargeras.'
fi
