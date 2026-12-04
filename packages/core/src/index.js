'use strict';

const { EventEmitter } = require('node:events');
const {
  DFSBridgeError,
  AdapterNotFoundError,
  AdapterStateError
} = require('./errors');

const STATES = Object.freeze({
  IDLE: 'idle',
  CONNECTING: 'connecting',
  CONNECTED: 'connected',
  DISCONNECTING: 'disconnecting',
  DISCONNECTED: 'disconnected'
});

function assertAdapter(adapter) {
  if (!adapter || typeof adapter !== 'object') {
    throw new TypeError('adapter must be an object');
  }
  for (const method of ['connect', 'disconnect', 'sendMessage']) {
    if (typeof adapter[method] !== 'function') {
      throw new TypeError(`adapter.${method} must be a function`);
    }
  }
}

class DFSClient extends EventEmitter {
  constructor(options = {}) {
    super();
    this.options = { name: options.name || 'dfs-client' };
    this.adapters = new Map();
    this.states = new Map();
  }

  registerAdapter(name, adapter) {
    if (typeof name !== 'string' || !name.trim()) {
      throw new TypeError('adapter name must be a non-empty string');
    }
    assertAdapter(adapter);
    if (this.adapters.has(name)) {
      throw new DFSBridgeError(`Adapter "${name}" is already registered.`, 'ADAPTER_ALREADY_REGISTERED');
    }
    this.adapters.set(name, adapter);
    this.states.set(name, STATES.IDLE);

    if (typeof adapter.on === 'function') {
      adapter.on('message', message => this.emit('message', { adapter: name, message }));
      adapter.on('qr', qr => this.emit('qr', { adapter: name, qr }));
      adapter.on('connection.update', update => {
        this.states.set(name, update.state || this.states.get(name));
        this.emit('connection.update', { adapter: name, ...update });
      });
      adapter.on('error', error => this.emit('adapter.error', { adapter: name, error }));
    }
    this.emit('adapter.registered', { adapter: name });
    return this;
  }

  getState(name) {
    if (!this.adapters.has(name)) throw new AdapterNotFoundError(name);
    return this.states.get(name);
  }

  async connect(name, options) {
    const adapter = this.adapters.get(name);
    if (!adapter) throw new AdapterNotFoundError(name);
    const current = this.states.get(name);
    if (current === STATES.CONNECTED || current === STATES.CONNECTING) return this;
    this.states.set(name, STATES.CONNECTING);
    this.emit('connection.update', { adapter: name, state: STATES.CONNECTING });
    try {
      const result = await adapter.connect(options);
      if (result?.connected === false) return this;
      if (this.states.get(name) === STATES.CONNECTING) {
        this.states.set(name, STATES.CONNECTED);
        this.emit('connection.update', { adapter: name, state: STATES.CONNECTED });
      }
      return this;
    } catch (error) {
      this.states.set(name, STATES.DISCONNECTED);
      this.emit('connection.update', { adapter: name, state: STATES.DISCONNECTED, error });
      throw error;
    }
  }

  async disconnect(name, options) {
    const adapter = this.adapters.get(name);
    if (!adapter) throw new AdapterNotFoundError(name);
    this.states.set(name, STATES.DISCONNECTING);
    this.emit('connection.update', { adapter: name, state: STATES.DISCONNECTING });
    try {
      await adapter.disconnect(options);
      this.states.set(name, STATES.DISCONNECTED);
      this.emit('connection.update', { adapter: name, state: STATES.DISCONNECTED });
      return this;
    } catch (error) {
      this.states.set(name, STATES.DISCONNECTED);
      this.emit('connection.update', { adapter: name, state: STATES.DISCONNECTED, error });
      throw error;
    }
  }

  async sendMessage(name, chatId, content, options = {}) {
    const adapter = this.adapters.get(name);
    if (!adapter) throw new AdapterNotFoundError(name);
    if (this.states.get(name) !== STATES.CONNECTED) {
      throw new AdapterStateError(`Adapter "${name}" is not connected.`);
    }
    if (typeof chatId !== 'string' || !chatId.trim()) {
      throw new TypeError('chatId must be a non-empty string');
    }
    if (content === undefined || content === null) {
      throw new TypeError('content is required');
    }
    return adapter.sendMessage(chatId, content, options);
  }

  listAdapters() {
    return [...this.adapters.keys()].map(name => ({
      name,
      state: this.states.get(name)
    }));
  }
}

module.exports = { DFSClient, STATES, ...require('./errors') };
