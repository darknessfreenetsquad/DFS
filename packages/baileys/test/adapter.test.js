'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { BaileysAdapter } = require('../src');

function makeSocket() {
  const ev = new EventEmitter();
  const sent = [];
  return {
    ev,
    sent,
    async sendMessage(chatId, content, options) {
      sent.push({ chatId, content, options });
      return { key: { id: 'sent-1' } };
    }
  };
}

test('wraps an existing socket and forwards incoming messages', async () => {
  const socket = makeSocket();
  const adapter = new BaileysAdapter(socket);
  const received = new Promise(resolve => adapter.once('message', resolve));
  await adapter.connect();
  socket.ev.emit('messages.upsert', {
    messages: [{ key: { id: 'm1', remoteJid: '123@s.whatsapp.net', fromMe: false } }]
  });
  const message = await received;
  assert.equal(message.id, 'm1');
  assert.equal(message.chatId, '123@s.whatsapp.net');
});

test('sends using the existing socket', async () => {
  const socket = makeSocket();
  const adapter = new BaileysAdapter(socket);
  await adapter.connect();
  await adapter.sendMessage('123@s.whatsapp.net', { text: 'hello' });
  assert.equal(socket.sent.length, 1);
});

test('does not close the host socket by default', async () => {
  const socket = makeSocket();
  socket.end = () => { socket.closed = true; };
  const adapter = new BaileysAdapter(socket);
  await adapter.connect();
  await adapter.disconnect();
  assert.equal(socket.closed, undefined);
});

test('can explicitly close the socket when requested', async () => {
  const socket = makeSocket();
  socket.end = () => { socket.closed = true; };
  const adapter = new BaileysAdapter(socket);
  await adapter.connect();
  await adapter.disconnect({ closeSocket: true });
  assert.equal(socket.closed, true);
});

test('normalizes Baileys open and close events', async () => {
  const socket = makeSocket();
  socket.user = undefined;
  const adapter = new BaileysAdapter(socket);
  const updates = [];
  adapter.on('connection.update', update => updates.push(update.state));
  const result = await adapter.connect();
  assert.equal(result.connected, false);
  socket.user = { id: '123@s.whatsapp.net' };
  socket.ev.emit('connection.update', { connection: 'open' });
  socket.ev.emit('connection.update', { connection: 'close' });
  assert.deepEqual(updates, ['connected', 'disconnected']);
});
