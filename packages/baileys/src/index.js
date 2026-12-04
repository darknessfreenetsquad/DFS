'use strict';

const { EventEmitter } = require('node:events');

/**
 * Wrap an existing Baileys socket. DFS deliberately does not create the socket,
 * own authentication credentials, or replace the host bot's connection lifecycle.
 */
class BaileysAdapter extends EventEmitter {
  constructor(socket, options = {}) {
    super();
    if (!socket || !socket.ev || typeof socket.sendMessage !== 'function') {
      throw new TypeError('A valid Baileys socket with ev and sendMessage is required');
    }
    this.socket = socket;
    this.options = {
      forwardIncomingMessages: options.forwardIncomingMessages !== false,
      forwardConnectionUpdates: options.forwardConnectionUpdates !== false
    };
    this.bound = false;
    this._onMessages = event => {
      for (const message of event?.messages || []) {
        if (message?.key?.fromMe) continue;
        this.emit('message', {
          id: message.key?.id || null,
          chatId: message.key?.remoteJid || null,
          senderId: message.key?.participant || message.key?.remoteJid || null,
          fromMe: Boolean(message.key?.fromMe),
          timestamp: message.messageTimestamp || null,
          raw: message
        });
      }
    };
    this._onConnection = update => {
      const state = update?.connection;
      if (state) this.emit('connection.update', { state });
      if (update?.qr) this.emit('qr', update.qr);
    };
  }

  async connect() {
    if (!this.bound) {
      if (this.options.forwardIncomingMessages) {
        this.socket.ev.on('messages.upsert', this._onMessages);
      }
      if (this.options.forwardConnectionUpdates) {
        this.socket.ev.on('connection.update', this._onConnection);
      }
      this.bound = true;
    }
    return this;
  }

  async disconnect(options = {}) {
    if (this.bound) {
      this.socket.ev.off?.('messages.upsert', this._onMessages);
      this.socket.ev.off?.('connection.update', this._onConnection);
      this.socket.ev.removeListener?.('messages.upsert', this._onMessages);
      this.socket.ev.removeListener?.('connection.update', this._onConnection);
      this.bound = false;
    }
    // By default, do not close the socket: the host bot owns its lifecycle.
    if (options.closeSocket === true) {
      if (typeof this.socket.end === 'function') this.socket.end();
      else if (typeof this.socket.logout === 'function') await this.socket.logout();
    }
    return this;
  }

  async sendMessage(chatId, content, options = {}) {
    return this.socket.sendMessage(chatId, content, options);
  }
}

module.exports = { BaileysAdapter };
