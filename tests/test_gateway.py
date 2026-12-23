import json
import time
import unittest
from pathlib import Path
import sys

import httpx

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))
import gateway


class GatewayTests(unittest.IsolatedAsyncioTestCase):
    def setUp(self):
        self.config = {
            "public_url": "https://api.example.com/playwright/mcp",
            "metadata_url": "https://api.example.com/.well-known/oauth-protected-resource/playwright/mcp",
            "issuer": "https://api.example.com/memorybridge-auth/realms/memorybridge",
            "introspection_endpoint": "http://127.0.0.1:18080/memorybridge-auth/realms/memorybridge/protocol/openid-connect/token/introspect",
            "introspection_client_id": "playwright-mcp-resource-server",
            "introspection_client_secret": "fixture-secret",
            "allowed_subjects": ["owner-sub-1"],
            "required_scope": "playwright",
            "upstream_url": "https://browser-node.example.com/__internal/playwright-mcp",
            "relay_secret": "fixture-relay-secret",
        }

    def _mock_client(self, introspection_payload: dict, upstream_body: str = 'event: message\ndata: {"jsonrpc":"2.0","id":1,"result":{"ok":true}}\n\n'):
        def handler(request: httpx.Request) -> httpx.Response:
            if str(request.url) == self.config["introspection_endpoint"]:
                return httpx.Response(200, json=introspection_payload)
            if str(request.url) == self.config["upstream_url"]:
                assert request.headers.get("X-Playwright-Relay-Secret") == self.config["relay_secret"]
                return httpx.Response(
                    200,
                    headers={"content-type": "text/event-stream", "mcp-session-id": "sess-123"},
                    stream=httpx.ByteStream(upstream_body.encode("utf-8")),
                )
            return httpx.Response(404)

        return httpx.AsyncClient(transport=httpx.MockTransport(handler))

    async def test_protected_resource_metadata(self):
        upstream_client = self._mock_client({"active": False})
        app = gateway.create_app(self.config, client=upstream_client)
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="https://api.example.com") as client:
            resp = await client.get("/.well-known/oauth-protected-resource/playwright/mcp")
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(resp.json(), {
                "resource": self.config["public_url"],
                "authorization_servers": [self.config["issuer"]],
                "scopes_supported": ["playwright"],
                "bearer_methods_supported": ["header"],
            })
        await upstream_client.aclose()

    async def test_unauthenticated_and_wrong_scope_rejected(self):
        wrong_scope_payload = {
            "active": True,
            "iss": self.config["issuer"],
            "sub": "owner-sub-1",
            "aud": [self.config["public_url"]],
            "scope": "openid memory",
            "exp": int(time.time()) + 300,
        }
        upstream_client = self._mock_client(wrong_scope_payload)
        app = gateway.create_app(self.config, client=upstream_client)
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="https://api.example.com") as client:
            r1 = await client.post("/playwright/mcp", json={"jsonrpc": "2.0", "id": 1, "method": "tools/list"})
            self.assertEqual(r1.status_code, 401)
            self.assertIn(self.config["metadata_url"], r1.headers.get("www-authenticate", ""))

            r2 = await client.post(
                "/playwright/mcp",
                headers={"Authorization": "Bearer memory-only-token"},
                json={"jsonrpc": "2.0", "id": 1, "method": "tools/list"},
            )
            self.assertEqual(r2.status_code, 401)
        await upstream_client.aclose()

    async def test_valid_oauth_token_proxies_to_upstream(self):
        valid_payload = {
            "active": True,
            "iss": self.config["issuer"],
            "sub": "owner-sub-1",
            "aud": [self.config["public_url"], "playwright-mcp-resource-server"],
            "scope": "openid playwright",
            "exp": int(time.time()) + 300,
        }
        upstream_client = self._mock_client(valid_payload)
        app = gateway.create_app(self.config, client=upstream_client)
        async with httpx.AsyncClient(transport=httpx.ASGITransport(app=app), base_url="https://api.example.com") as client:
            resp = await client.post(
                "/playwright/mcp",
                headers={"Authorization": "Bearer valid-playwright-token", "Accept": "application/json, text/event-stream"},
                json={"jsonrpc": "2.0", "id": 1, "method": "initialize"},
            )
            self.assertEqual(resp.status_code, 200)
            self.assertEqual(resp.headers.get("mcp-session-id"), "sess-123")
            self.assertIn('"ok":true', resp.text)
        await upstream_client.aclose()


if __name__ == "__main__":
    unittest.main()
