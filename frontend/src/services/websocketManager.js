export const CONNECTION_STATUS = {
  CONNECTED: 'connected',
  RECONNECTING: 'reconnecting',
  CONNECTING: 'connecting',
  DISCONNECTED: 'disconnected'
};

const MAX_RECONNECT_DELAY_MS = 10000;
const BASE_RECONNECT_DELAY_MS = 500;

function isSocketOpen(socket) {
  return socket && socket.readyState === WebSocket.OPEN;
}

export class WebSocketManager {
  constructor({ urls, onStatusChange, onJsonMessage, onBinaryMessage }) {
    this.urls = (urls || []).filter(Boolean);
    this.onStatusChange = onStatusChange;
    this.onJsonMessage = onJsonMessage;
    this.onBinaryMessage = onBinaryMessage;

    this.socket = null;
    this.reconnectTimer = null;
    this.reconnectAttempts = 0;
    this.urlIndex = 0;
    this.messageQueue = [];
    this.isDestroyed = false;
    this.status = CONNECTION_STATUS.DISCONNECTED;
  }

  init() {
    if (this.socket || this.isDestroyed) return;
    this.connect();
  }

  destroy() {
    this.isDestroyed = true;

    if (this.reconnectTimer) {
      window.clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }

    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }

    this.setStatus(CONNECTION_STATUS.DISCONNECTED);
  }

  setStatus(status) {
    this.status = status;
    this.onStatusChange?.(status);
  }

  connect() {
    if (this.isDestroyed || this.urls.length === 0) return;
    if (this.socket && (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING)) {
      return;
    }

    this.setStatus(this.reconnectAttempts > 0 ? CONNECTION_STATUS.RECONNECTING : CONNECTION_STATUS.CONNECTING);

    const socket = new WebSocket(this.urls[this.urlIndex]);
    socket.binaryType = 'arraybuffer';

    socket.onopen = () => {
      this.reconnectAttempts = 0;
      this.setStatus(CONNECTION_STATUS.CONNECTED);
      this.flushQueue();
    };

    socket.onmessage = async (event) => {
      if (typeof event.data === 'string') {
        try {
          const payload = JSON.parse(event.data);
          this.onJsonMessage?.(payload);
        } catch {
          this.onJsonMessage?.({ error: 'invalid_json', message: 'Invalid JSON payload from server.' });
        }
        return;
      }

      const binaryPayload = event.data instanceof Blob ? await event.data.arrayBuffer() : event.data;
      this.onBinaryMessage?.(binaryPayload);
    };

    socket.onerror = () => {
      if (!this.isDestroyed) {
        this.setStatus(CONNECTION_STATUS.RECONNECTING);
      }
    };

    socket.onclose = () => {
      this.socket = null;

      if (this.isDestroyed) {
        this.setStatus(CONNECTION_STATUS.DISCONNECTED);
        return;
      }

      this.scheduleReconnect();
    };

    this.socket = socket;
  }

  scheduleReconnect() {
    if (this.reconnectTimer || this.isDestroyed) return;

    this.reconnectAttempts += 1;
    this.setStatus(CONNECTION_STATUS.RECONNECTING);

    if (this.reconnectAttempts % 3 === 0 && this.urls.length > 1) {
      this.urlIndex = (this.urlIndex + 1) % this.urls.length;
    }

    const exponentialDelay = Math.min(
      BASE_RECONNECT_DELAY_MS * Math.pow(2, this.reconnectAttempts - 1),
      MAX_RECONNECT_DELAY_MS
    );
    const jitterDelay = Math.floor(Math.random() * 200);

    this.reconnectTimer = window.setTimeout(() => {
      this.reconnectTimer = null;
      this.connect();
    }, exponentialDelay + jitterDelay);
  }

  enqueueMessage(message) {
    this.messageQueue.push(message);
  }

  flushQueue() {
    if (!isSocketOpen(this.socket) || this.messageQueue.length === 0) return;

    const queuedMessages = [...this.messageQueue];
    this.messageQueue = [];

    for (const message of queuedMessages) {
      const sent = message.type === 'json' ? this.sendJson(message.payload, false) : this.sendBinary(message.payload, false);
      if (!sent) {
        this.enqueueMessage(message);
        break;
      }
    }
  }

  sendJson(payload, queueIfClosed = true) {
    if (!isSocketOpen(this.socket)) {
      if (queueIfClosed) this.enqueueMessage({ type: 'json', payload });
      return false;
    }

    this.socket.send(JSON.stringify(payload));
    return true;
  }

  sendBinary(payload, queueIfClosed = true) {
    if (!isSocketOpen(this.socket)) {
      if (queueIfClosed) this.enqueueMessage({ type: 'binary', payload });
      return false;
    }

    this.socket.send(payload);
    return true;
  }

  getQueueLength() {
    return this.messageQueue.length;
  }
}
