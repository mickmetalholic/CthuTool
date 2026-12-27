# Private Cthu gateway

The standalone host service mirrors the Cloudflare Portal for a trusted LAN
client. Deploy this directory on cthulhu under
`~/.local/share/cthu-lan-mcp/gateway` and copy the public declaration to
`~/.local/share/cthu-lan-mcp/mcp/cthu/mcp.yaml`. No gateway code or private
configuration is needed in the Web archive.

1. Use a dedicated Python 3.14 virtual environment at
   `~/.local/share/cthu-lan-mcp/.venv` with `gateway/requirements.txt`.
2. Store one JSON object in `~/.config/cthu-lan-mcp/backends.json` (mode 0600,
   directory 0700). Keys are `obsidian`, `logseq-reading` and
   `logseq-tech-learning`. Provision values privately on the host. Anki has
   no backend token. Never log, commit or package these values.
3. From the service root run
   `CTHU_GATEWAY_CREDENTIALS="$HOME/.config/cthu-lan-mcp/backends.json" .venv/bin/python -B gateway/gateway.py --check`.
   Verification discovers the exact allowlist, checks the Anki server version,
   and lists the Vault root and both graphs without printing note contents.
   The upstream proxies use the classic initialization handshake to negotiate
   versions and session IDs with the existing servers.
4. Install the user unit in `~/.config/systemd/user`. With the read-only
   auditor verify the single ready endpoint of Service `host-services` in
   namespace `host-services` matches the running `host-services-proxy` Pod.
   Run `sh gateway/refresh-peer.sh` from the service root to pin that exact
   Pod IP in `~/.config/cthu-lan-mcp/peer.env`. Reload user units and enable
   `cthu-lan-mcp.service`. Rerun the script after each Pod replacement once
   the rollout has settled. It requires a valid read-only auditor kubeconfig,
   checks both UID and IP and restarts the running gateway only on a change.
   Never allow the entire pod subnet.
5. The service listens on the CNI bridge only. CthuOps manages the private
   TLS certificate, Traefik client IP rule and Nginx bridge. Verify SNI from
   Sargeras with `curl --resolve mcp.shadowsnexus.com:443:192.168.50.200`
   and an MCP POST before overriding DNS. Check the allowed tools and denial
   from an unapproved LAN client. Never substitute a forwarded header for the
   original network source. Keep the trusted client address reserved.
6. On a backend key change restart the user service, run the read checks
   and verify discovery again. To change tools, review the per-server Portal
   policy and `mcp/cthu/mcp.yaml` together. No delete tools are enabled.
7. To roll back, remove only the exact private DNS override and confirm the
   public endpoint requests OAuth before stopping the host service. Keep the
   public Portal and Tunnel configuration independent.

Run `python -B gateway/test_gateway.py` inside the virtual environment for
offline routing, header stripping, denied tool and client isolation tests.
