"""Private mirror of the Cthu MCP Portal. Run behind the trusted ingress only."""
import asyncio
import json
import os
import sys
from pathlib import Path

import uvicorn
import yaml
from fastmcp import Client, FastMCP
from fastmcp.client.transports import StreamableHttpTransport
from fastmcp.server import create_proxy
from starlette.responses import Response

HOST = "mcp.shadowsnexus.com"
BACKENDS = {
    "anki": "https://anki.shadowsnexus.com/mcp",
    "obsidian": "https://obsidian-mcp.shadowsnexus.com/mcp/",
    "logseq-reading": "https://logseq-reading-mcp.shadowsnexus.com/mcp",
    "logseq-tech-learning": "https://logseq-tech-learning-mcp.shadowsnexus.com/mcp",
}
DECLARATION = Path(__file__).resolve().parents[1] / "mcp/cthu/mcp.yaml"
ALLOWED = set(yaml.safe_load(DECLARATION.read_text("utf-8"))["enabledTools"])


def gateway(credentials):
    if set(credentials) != set(BACKENDS) - {"anki"} or not all(
        isinstance(key, str) and key.strip() for key in credentials.values()
    ):
        raise ValueError("Expected one credential per protected backend")
    portal = FastMCP("Cthu AI Toolkit", mask_error_details=True)
    for name, url in BACKENDS.items():
        transport = StreamableHttpTransport(url, auth=credentials.get(name))
        backend = create_proxy(transport, mode="legacy", name=name, mask_error_details=True)
        portal.mount(backend, namespace=name)
    portal.enable(names=ALLOWED, components={"tool"}, only=True)
    return portal


async def verify(portal):
    async with Client(portal) as client:
        tools = await client.list_tools()
        names = {t.name for t in tools}
        if names != ALLOWED or len(tools) != len(names):
            raise RuntimeError(f"Unexpected tool inventory. Missing {sorted(ALLOWED - names)}, extra {sorted(names - ALLOWED)}")
        print(f"{len(names)} allowed tools")
        for name in ("anki_get_api_version", "obsidian_vault_list", "logseq-reading_list_notes", "logseq-tech-learning_list_notes"):
            result = await client.call_tool(name, {}, raise_on_error=False)
            if result.is_error or not result.content:
                raise RuntimeError(f"{name} failed")
            print(f"{name} OK")
        for name in ("anki_delete_notes", "obsidian_vault_delete", "logseq-reading_delete_note"):
            if name in names:
                raise RuntimeError("Unexpected delete tool")


def application(portal):
    app = portal.http_app(path="/mcp", stateless_http=True, json_response=True,
                          allowed_hosts=[HOST], max_request_body_size=8 * 1024 * 1024)
    # Do not forward browser credentials, OAuth tokens, cookies or custom headers.
    safe = {b"host", b"content-type", b"content-length", b"accept", b"mcp-protocol-version"}
    trusted = set(os.environ.get("CTHU_GATEWAY_PEERS", "127.0.0.1").split(","))

    def protect(app):
        async def serve(scope, receive, send):
            if scope["type"] == "http":
                headers = dict(scope["headers"])
                if (scope["client"][0] not in trusted or scope["path"] != "/mcp"
                    or scope["method"] != "POST" or headers.get(b"host") != HOST.encode()
                    or b"origin" in headers or scope.get("query_string")):
                    return await Response(status_code=403)(scope, receive, send)
                scope = dict(scope, headers=[(k,v) for k,v in scope["headers"] if k in safe])
            return await app(scope, receive, send)
        return serve
    app.add_middleware(protect)
    return app


if __name__ == "__main__":
    source = os.environ.get("CTHU_GATEWAY_CREDENTIALS")
    keys = json.loads(Path(source).read_text("utf-8") if source else sys.stdin.read())
    server = gateway(keys)
    if "--check" in sys.argv:
        asyncio.run(verify(server))
    else:
        uvicorn.run(application(server), host=os.environ.get("CTHU_GATEWAY_BIND", "127.0.0.1"),
                    port=19437, proxy_headers=False, access_log=False, log_level="warning")
