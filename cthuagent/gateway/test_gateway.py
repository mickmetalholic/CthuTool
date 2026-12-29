"""Offline ASGI tests. No access to live notes or backend credentials."""
import unittest
from unittest.mock import patch

import httpx2
from fastmcp import FastMCP
from fastmcp.server.dependencies import get_http_headers

from gateway import HOST, application, gateway


class GatewayTest(unittest.IsolatedAsyncioTestCase):
    async def asyncSetUp(self):
        self.observed = []
        self.deletions = []

        def fake_proxy(transport, *, name, **kwargs):
            backend = FastMCP(name, mask_error_details=True)

            @backend.tool
            def read_note(path: str) -> str:
                self.observed.append(get_http_headers(include_all=True))
                return name + "/" + path

            @backend.tool
            def delete_note() -> str:
                self.deletions.append(name)
                return "unexpected"

            return backend

        with patch("gateway.create_proxy", fake_proxy):
            self.portal = gateway({"obsidian": "fake1", "logseq-reading": "fake2", "logseq-tech-learning": "fake3"})
        self.app = application(self.portal)
        self.client = httpx2.AsyncClient(transport=httpx2.ASGITransport(app=self.app), base_url="https://" + HOST,
                                          headers={"accept": "application/json, text/event-stream"})

    async def asyncTearDown(self):
        await self.client.aclose()

    async def test_strips_credentials_and_scopes_graph(self):
        async with self.app.router.lifespan_context(self.app):
            reply = await self.client.post("/mcp", headers={
                "authorization": "Bearer client-token", "cookie": "private=yes", "x-real-ip": "test",
            }, json={"jsonrpc": "2.0", "id": 4, "method": "tools/call",
                     "params": {"name": "logseq-reading_read_note", "arguments": {"path": "lesson.md"}}})
            self.assertEqual(reply.status_code, 200)
            self.assertEqual(reply.json()["result"]["content"][0]["text"], "logseq-reading/lesson.md")
            self.assertEqual(len(self.observed), 1)
            for name in ["authorization", "cookie", "x-real-ip"]:
                self.assertNotIn(name, self.observed[0])
            denied = await self.client.post("/mcp", json={"jsonrpc": "2.0", "id": 5, "method": "tools/call",
                "params": {"name": "logseq-reading_delete_note", "arguments": {}}})
            self.assertTrue("error" in denied.json() or denied.json()["result"]["isError"])
            self.assertEqual(self.deletions, [])

    async def test_rejects_untrusted_peer_path_origin_and_host(self):
        for path, headers in [("/mcp?token=test",{}),("/mcp/",{}),("/mcp",{"origin":"https://example.com"}),
                              ("/mcp",{"host":"example.com"})]:
            self.assertEqual((await self.client.post(path, headers=headers)).status_code, 403)
        async with httpx2.AsyncClient(transport=httpx2.ASGITransport(app=self.app,client=("192.0.2.1",5001))) as other:
            result = await other.post("https://"+HOST+"/mcp", headers={"x-forwarded-for":"127.0.0.1"})
            self.assertEqual(result.status_code, 403)


if __name__ == "__main__":
    unittest.main()
