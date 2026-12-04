'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { EventEmitter } = require('node:events');
const { DFSClient, STATES, AdapterStateError, AdapterNotFoundError } = require('../src');

class MockAdapter extends EventEmitter {
  async connect() {}
  async disconnect() {}
  async sendMessage(chatId, content) {
    return { chatId, content, sent: true };
  }
}

test('registers adapters and starts idle', () => {
  const client = new DFSClient();
  client.registerAdapter('mock', new MockAdapter());
  assert.equal(client.getState('mock'), STATES.IDLE);
  assert.deepEqual(client.listAdapters(), [{ name: 'mock', state: STATES.IDLE }]);
});

test('connects and sends a message', async () => {
  const client = new DFSClient();
  client.registerAdapter('mock', new MockAdapter());
  await client.connect('mock');
  assert.equal(client.getState('mock'), STATES.CONNECTED);
  assert.deepEqual(await client.sendMessage('mock', 'chat-1', { text: 'hello' }), {
    chatId: 'chat-1', content: { text: 'hello' }, sent: true
  });
});

test('prevents sending while disconnected', async () => {
  const client = new DFSClient();
  client.registerAdapter('mock', new MockAdapter());
  await assert.rejects(
    client.sendMessage('mock', 'chat-1', 'hello'),
    AdapterStateError
  );
});

test('reports unknown adapters', () => {
  const client = new DFSClient();
  assert.throws(() => client.getState('missing'), AdapterNotFoundError);
});

test('forwards adapter messages through the core event emitter', () => {
  const client = new DFSClient();
  const adapter = new MockAdapter();
  client.registerAdapter('mock', adapter);
  const received = new Promise(resolve => client.once('message', resolve));
  adapter.emit('message', { id: 'm1', text: 'hello' });
  return received.then(event => {
    assert.equal(event.adapter, 'mock');
    assert.equal(event.message.id, 'm1');
  });
});
