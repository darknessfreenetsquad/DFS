'use strict';

class DFSBridgeError extends Error {
  constructor(message, code = 'DFS_ERROR', options = {}) {
    super(message, options);
    this.name = 'DFSBridgeError';
    this.code = code;
  }
}

class AdapterNotFoundError extends DFSBridgeError {
  constructor(name) {
    super(`Adapter "${name}" is not registered.`, 'ADAPTER_NOT_FOUND');
    this.name = 'AdapterNotFoundError';
  }
}

class AdapterStateError extends DFSBridgeError {
  constructor(message) {
    super(message, 'ADAPTER_STATE_ERROR');
    this.name = 'AdapterStateError';
  }
}

module.exports = { DFSBridgeError, AdapterNotFoundError, AdapterStateError };
