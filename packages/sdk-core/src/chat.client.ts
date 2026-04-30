import { SdkConfig, Message, ConnectionState, BaseEvent, Reaction } from './core/types';
import { WsClient } from './transport/ws.client';
import { HttpClient } from './transport/http.client';
import { MessageStore } from './state/message.store';
import { SyncEngine } from './sync/sync.engine';
import { EventEmitter } from './events/event.emitter';
import { ConnectionManager } from './core/connection.manager';
import { BrowserStorageAdapter, MemoryStorageAdapter, StorageAdapter } from './core/storage.adapter';

export type SubscriptionType = 'messages' | 'connection' | 'reactions';

export class ChatClient {
  private wsClient: WsClient;
  private httpClient: HttpClient;
  private store: MessageStore;
  private syncEngine: SyncEngine;
  private events: EventEmitter;
  private connectionManager: ConnectionManager;
  private token: string | null = null;
  private storage: StorageAdapter;

  constructor(private config: SdkConfig) {
    this.storage = typeof window !== 'undefined' 
      ? new BrowserStorageAdapter() 
      : new MemoryStorageAdapter();

    this.wsClient = new WsClient(config);
    this.httpClient = new HttpClient(config);
    this.store = new MessageStore(this.storage);
    this.syncEngine = new SyncEngine(this.httpClient, this.store);
    this.events = new EventEmitter();
    
    this.connectionManager = new ConnectionManager(
      (state) => {
        this.events.emit('connection:state', state);
        this.notifySubscribers('connection', state);
      },
      () => this.performConnectAndSync()
    );

    this.setupWsHandlers();
  }

  /**
   * Reactive Subscription API
   * Enables UI frameworks to bind to SDK state changes deterministically.
   */
  subscribe(type: SubscriptionType, callback: (data: any) => void) {
    this.events.on(`sub:${type}`, callback);
    // Initial emission for immediate UI hydration
    if (type === 'connection') callback(this.getConnectionState());
    return () => this.events.off(`sub:${type}`, callback);
  }

  private notifySubscribers(type: SubscriptionType, data: any) {
    this.events.emit(`sub:${type}`, data);
  }

  private setupWsHandlers() {
    this.wsClient.onEvent((event: BaseEvent) => {
      const { type, data, eventId } = event;

      switch (type) {
        case 'message.created.v1':
        case 'message.edited.v1':
        case 'message.deleted.v1': {
          const msg = data.message as Message;
          const isNew = type === 'message.created.v1';
          
          if (isNew) {
            const added = this.syncEngine.handleIncoming(msg, this.token || '', eventId);
            if (added) {
              this.events.emit('message:new', msg);
              this.notifySubscribers('messages', this.getMessages(msg.conversationId));
            }
          } else {
            this.store.addOrUpdate(msg, eventId);
            this.events.emit('message:updated', msg);
            this.notifySubscribers('messages', this.getMessages(msg.conversationId));
          }
          break;
        }

        case 'message.reaction_added.v1':
        case 'message.reaction_removed.v1': {
          const isRemoval = type === 'message.reaction_removed.v1';
          const reaction: Reaction = {
            userId: data.userId,
            emoji: data.emoji,
            createdAt: Date.now()
          };
          this.store.applyReaction(data.messageId, reaction, isRemoval, eventId);
          
          const msg = this.store.getMessageById(data.messageId);
          if (msg) {
            this.notifySubscribers('reactions', { messageId: data.messageId, reactions: msg.reactions });
            // Also notify message update to keep whole conversation in sync
            this.notifySubscribers('messages', this.getMessages(msg.conversationId));
          }
          break;
        }

        default:
          this.events.emit(type, data);
      }
    });
  }

  private async performConnectAndSync() {
    if (!this.token) throw new Error('Token required for connection');
    this.wsClient.connect(this.token);
    this.connectionManager.setState(ConnectionState.SYNCING);
    // In production, you'd fetch active conversation IDs from a local user store
    const activeIds: string[] = []; 
    await this.syncEngine.resyncAll(activeIds, this.token);
    this.connectionManager.handleSuccess();
  }

  async connect(token: string) {
    this.token = token;
    await this.connectionManager.connect();
  }

  async sendMessage(conversationId: string, content: string, replyToId?: string): Promise<any> {
    const clientMsgId = `c_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    return this.wsClient.send('message.send', {
      conversationId,
      content,
      clientMsgId,
      replyToId,
    });
  }

  async editMessage(messageId: string, newContent: string): Promise<any> {
    return this.wsClient.send('message.edit', { messageId, newContent });
  }

  async deleteMessage(messageId: string): Promise<any> {
    return this.wsClient.send('message.delete', { messageId });
  }

  async react(messageId: string, emoji: string): Promise<any> {
    return this.wsClient.send('message.react', { messageId, emoji });
  }

  async unreact(messageId: string, emoji: string): Promise<any> {
    return this.wsClient.send('message.unreact', { messageId, emoji });
  }

  getMessages(conversationId: string): Message[] {
    return this.store.getMessages(conversationId);
  }

  getConnectionState(): ConnectionState {
    return this.connectionManager.getState();
  }
}
