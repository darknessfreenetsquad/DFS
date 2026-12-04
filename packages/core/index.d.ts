/// <reference types="node" />

import { EventEmitter } from 'node:events';

export type DFSConnectionState =
  | 'idle' | 'connecting' | 'connected' | 'disconnecting' | 'disconnected';

export interface DFSAdapter {
  connect(options?: unknown): Promise<unknown> | unknown;
  disconnect(options?: unknown): Promise<unknown> | unknown;
  sendMessage(chatId: string, content: unknown, options?: Record<string, unknown>): Promise<unknown> | unknown;
  on?(event: string, listener: (...args: any[]) => void): unknown;
}

export interface DFSAdapterInfo {
  name: string;
  state: DFSConnectionState;
}

export class DFSBridgeError extends Error {
  code: string;
  constructor(message: string, code?: string, options?: ErrorOptions);
}
export class AdapterNotFoundError extends DFSBridgeError {}
export class AdapterStateError extends DFSBridgeError {}

export class DFSClient extends EventEmitter {
  constructor(options?: { name?: string });
  registerAdapter(name: string, adapter: DFSAdapter): this;
  getState(name: string): DFSConnectionState;
  connect(name: string, options?: unknown): Promise<this>;
  disconnect(name: string, options?: unknown): Promise<this>;
  sendMessage(name: string, chatId: string, content: unknown, options?: Record<string, unknown>): Promise<unknown>;
  listAdapters(): DFSAdapterInfo[];
}

export const STATES: Readonly<Record<string, DFSConnectionState>>;
