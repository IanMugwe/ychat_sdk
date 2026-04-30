import { io, Socket } from 'socket.io-client';
import { BaseEvent, SdkConfig } from '../core/types';

export class WsClient {
  private socket: Socket | null = null;
  private onEventCallback: (event: BaseEvent) => void = () => {};

  constructor(private config: SdkConfig) {}

  connect(token: string) {
    this.socket = io(this.config.wsUrl, {
      query: { token, appId: this.config.appId },
      transports: ['websocket'],
    });

    this.socket.on('connect', () => {
      console.log('[WsClient] Connected');
    });

    this.socket.on('message:new', (data: any) => {
      this.onEventCallback(data as BaseEvent);
    });

    this.socket.on('disconnect', () => {
      console.log('[WsClient] Disconnected');
    });
  }

  disconnect() {
    this.socket?.disconnect();
  }

  send(command: string, payload: any): Promise<any> {
    return new Promise((resolve, reject) => {
      if (!this.socket?.connected) {
        return reject(new Error('Socket not connected'));
      }

      this.socket.emit(command, payload, (response: any) => {
        if (response?.error) {
          reject(new Error(response.error));
        } else {
          resolve(response);
        }
      });
    });
  }

  onEvent(callback: (event: BaseEvent) => void) {
    this.onEventCallback = callback;
  }
}
