declare module 'ws' {
  import { EventEmitter } from 'node:events';
  export class WebSocket extends EventEmitter {
    static readonly OPEN: number;
    static readonly CLOSED: number;
    readyState: number;
    constructor(address: string, options?: any);
    send(data: string | Buffer): void;
    close(code?: number, reason?: string): void;
  }
  export class WebSocketServer extends EventEmitter {
    constructor(options?: any);
    handleUpgrade(request: any, socket: any, head: any, callback: (socket: WebSocket) => void): void;
  }
}
