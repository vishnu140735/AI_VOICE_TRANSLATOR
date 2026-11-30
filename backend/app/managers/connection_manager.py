from __future__ import annotations

import logging
from fastapi import WebSocket

logger = logging.getLogger(__name__)


class ConnectionManager:
    """Manages active WebSocket connections.

    Thread-safety note: FastAPI's async event loop is single-threaded,
    so a plain list is safe here without locking.
    """

    def __init__(self) -> None:
        self.active_connections: list[WebSocket] = []

    async def connect(self, websocket: WebSocket) -> None:
        """Accept and register a new WebSocket connection."""
        await websocket.accept()
        self.active_connections.append(websocket)
        logger.info("Client connected. Total connections: %d", len(self.active_connections))

    def disconnect(self, websocket: WebSocket) -> None:
        """Remove a WebSocket from the active pool."""
        try:
            self.active_connections.remove(websocket)
            logger.info(
                "Client disconnected. Total connections: %d", len(self.active_connections)
            )
        except ValueError:
            # Already removed (e.g. double-disconnect guard)
            logger.debug("disconnect() called on an untracked WebSocket — ignored.")

    async def send_json(self, websocket: WebSocket, data: dict) -> None:
        """Send a JSON payload to a single client."""
        await websocket.send_json(data)

    async def send_bytes(self, websocket: WebSocket, data: bytes) -> None:
        """Send raw bytes to a single client."""
        await websocket.send_bytes(data)

    async def broadcast_json(self, data: dict) -> None:
        """Broadcast a JSON payload to all connected clients."""
        for connection in list(self.active_connections):
            try:
                await connection.send_json(data)
            except Exception:
                logger.warning("Failed to broadcast to a client; skipping.")
