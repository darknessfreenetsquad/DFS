/// <reference types="node" />

import { EventEmitter } from 'node:events';

export interface BaileysSocketLike {
  ev: {
    on(event: string, listener: (...args: any[]) => void): unknown;
    off?(event: string, listener: (...args: any[]) => void): unknown;
    removeListener?(event: string, listener: (...args: any[]) => void): unknown;
  };
  sendMessage(chatId: string, content: unknown, options?: Record<string, unknown>): Promise<unknown>;
  end?(): void;
  logout?(): Promise<unknown>;
}

export interface BaileysAdapterOptions {
  forwardIncomingMessages?: boolean;
  forwardConnectionUpdates?: boolean;
}

export class BaileysAdapter extends EventEmitter {
  constructor(socket: BaileysSocketLike, options?: BaileysAdapterOptions);
  connect(): Promise<{ connected: boolean }>;
  disconnect(options?: { closeSocket?: boolean }): Promise<this>;
  sendMessage(chatId: string, content: unknown, options?: Record<string, unknown>): Promise<unknown>;
}
