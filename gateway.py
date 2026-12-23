#!/usr/bin/env python3
"""OAuth 2.0 Protected Resource Gateway for Remote Headless Playwright MCP."""
from __future__ import annotations

import contextlib
import json
import math
import sys
import time
from pathlib import Path
from typing import Any
from urllib.parse import urlsplit

import httpx
import uvicorn
from starlette.applications import Starlette
from starlette.requests import Request
from starlette.responses import JSONResponse, Response, StreamingResponse
from starlette.routing import Route

FORWARD_REQ_HEADERS = ("content-type", "accept", "mcp-session-id", "last-event-id", "mcp-protocol-version")
FORWARD_RESP_HEADERS = ("content-type", "mcp-session-id", "cache-control")


def load_config(path: Path) -> dict[str, Any]:
    return json.loads(path.read_text(encoding="utf-8"))


async def verify_oauth_token(token: str, config: dict[str, Any], client: httpx.AsyncClient) -> bool:
    if not isinstance(token, str) or not token or len(token) > 16384:
        return False
    scope = config.get("required_scope", "playwright")
    try:
        resp = await client.post(
            config["introspection_endpoint"],
            data={"token": token},
            auth=httpx.BasicAuth(config["introspection_client_id"], config["introspection_client_secret"]),
            headers={"Accept": "application/json"},
            timeout=10.0,
        )
        if resp.status_code != 200:
            return False
        payload = resp.json()
    except Exception:
        return False
    if not isinstance(payload, dict) or payload.get("active") is not True:
        return False
    if payload.get("iss") != config["issuer"] or payload.get("sub") not in config["allowed_subjects"]:
        return False
    binding = payload.get("resource", payload.get("aud"))
    audiences = [binding] if isinstance(binding, str) else binding
    if (not isinstance(audiences, list) or any(not isinstance(a, str) for a in audiences)
            or config["public_url"] not in audiences):
        return False
    raw_scopes = payload.get("scope", payload.get("scopes"))
    scopes = raw_scopes.split() if isinstance(raw_scopes, str) else raw_scopes
    if not isinstance(scopes, list) or any(not isinstance(s, str) for s in scopes) or scope not in scopes:
        return False
    expires = payload.get("exp")
    if (type(expires) not in (int, float) or (isinstance(expires, float) and not math.isfinite(expires))
            or expires <= time.time() or expires > 2**63 - 1):
        return False
    return True


def create_app(config: dict[str, Any], client: httpx.AsyncClient | None = None) -> Starlette:
    scope = config.get("required_scope", "playwright")

    async def resource_metadata(request: Request) -> Response:
        return JSONResponse({
            "resource": config["public_url"],
            "authorization_servers": [config["issuer"]],
            "scopes_supported": [scope],
            "bearer_methods_supported": ["header"],
        })

    async def proxy_mcp(request: Request) -> Response:
        origin = request.headers.get("origin")
        expected = urlsplit(config["public_url"])
        allowed_origins = config.get("allowed_origins", [f"{expected.scheme}://{expected.netloc}"])
        if origin is not None and origin not in allowed_origins:
            return JSONResponse({"error": "invalid_origin"}, status_code=403)
        auth_header = request.headers.get("authorization", "")
        token = auth_header[7:].strip() if auth_header.lower().startswith("bearer ") else ""
        http_client: httpx.AsyncClient = getattr(request.app.state, "client", None) or client
        if not await verify_oauth_token(token, config, http_client):
            return JSONResponse(
                {"error": "invalid_token", "error_description": "Authentication required"},
                status_code=401,
                headers={
                    "WWW-Authenticate": (
                        f'Bearer error="invalid_token", error_description="Authentication required", '
                        f'resource_metadata="{config["metadata_url"]}"'
                    )
                },
            )

        headers = {"X-Playwright-Relay-Secret": config["relay_secret"]}
        for h in FORWARD_REQ_HEADERS:
            val = request.headers.get(h)
            if val:
                headers[h] = val

        body = await request.body()
        req = http_client.build_request(
            method=request.method,
            url=config["upstream_url"],
            headers=headers,
            content=body,
            timeout=httpx.Timeout(connect=15.0, read=600.0, write=60.0, pool=15.0),
        )
        try:
            upstream_resp = await http_client.send(req, stream=True)
        except httpx.TimeoutException:
            return JSONResponse({"error": "upstream_timeout"}, status_code=504)
        except httpx.TransportError:
            return JSONResponse({"error": "upstream_unavailable"}, status_code=502)
        resp_headers = {}
        for h in FORWARD_RESP_HEADERS:
            val = upstream_resp.headers.get(h)
            if val:
                resp_headers[h] = val

        async def stream_body():
            try:
                async for chunk in upstream_resp.aiter_bytes():
                    yield chunk
            finally:
                await upstream_resp.aclose()

        return StreamingResponse(
            stream_body(),
            status_code=upstream_resp.status_code,
            headers=resp_headers,
        )

    @contextlib.asynccontextmanager
    async def lifespan(app: Starlette):
        owns_client = client is None
        app.state.client = client or httpx.AsyncClient(http2=False, follow_redirects=False)
        try:
            yield
        finally:
            if owns_client:
                await app.state.client.aclose()

    return Starlette(
        routes=[
            Route("/.well-known/oauth-protected-resource/playwright/mcp", resource_metadata, methods=["GET"]),
            Route("/playwright/mcp", proxy_mcp, methods=["GET", "POST", "DELETE"]),
            Route("/mcp", proxy_mcp, methods=["GET", "POST", "DELETE"]),
        ],
        lifespan=lifespan,
    )


def main() -> None:
    config_path = Path(sys.argv[1] if len(sys.argv) > 1 else "/etc/playwright-mcp-gateway/config.json")
    config = load_config(config_path)
    app = create_app(config)
    uvicorn.run(app, host=config.get("host", "127.0.0.1"), port=int(config.get("port", 18768)), log_level="warning")


if __name__ == "__main__":
    main()
