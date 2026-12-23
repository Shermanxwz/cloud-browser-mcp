#!/lsiopy/bin/python3
"""Lightweight loopback TCP forwarder (0.0.0.0:19223 -> 127.0.0.1:9222) for Chrome CDP inside container."""
import asyncio
import os
import signal

LISTEN_HOST = "0.0.0.0"
LISTEN_PORT = int(os.environ.get("CDP_FORWARD_PORT", "19223"))
TARGET_HOST = "127.0.0.1"
TARGET_PORT = int(os.environ.get("CDP_TARGET_PORT", "9222"))


async def _pipe(reader: asyncio.StreamReader, writer: asyncio.StreamWriter) -> None:
    try:
        while True:
            chunk = await reader.read(65536)
            if not chunk:
                break
            writer.write(chunk)
            await writer.drain()
    except Exception:
        pass
    finally:
        try:
            writer.close()
        except Exception:
            pass


async def _handle(client_r: asyncio.StreamReader, client_w: asyncio.StreamWriter) -> None:
    try:
        up_r, up_w = await asyncio.wait_for(asyncio.open_connection(TARGET_HOST, TARGET_PORT), timeout=5.0)
    except Exception:
        try:
            client_w.close()
        except Exception:
            pass
        return
    await asyncio.gather(_pipe(client_r, up_w), _pipe(up_r, client_w), return_exceptions=True)


async def main() -> None:
    server = await asyncio.start_server(_handle, LISTEN_HOST, LISTEN_PORT, reuse_address=True)
    stop_event = asyncio.Event()
    loop = asyncio.get_running_loop()
    for sig in (signal.SIGTERM, signal.SIGINT):
        try:
            loop.add_signal_handler(sig, stop_event.set)
        except NotImplementedError:
            pass
    async with server:
        await stop_event.wait()


if __name__ == "__main__":
    asyncio.run(main())
