export interface SdkConfig {
  baseUrl: string;
  wsUrl: string;
  appId: string;
}

export enum ConnectionState {
  DISCONNECTED = 'DISCONNECTED',
  CONNECTING = 'CONNECTING',
  SYNCING = 'SYNCING',
  CONNECTED = 'CONNECTED',
}

export interface Message {
  id: string;
  content: string;
  senderId: string;
  conversationId: string;
  seq: number;
  clientMsgId?: string;
  replyToId?: string;
  replyTo?: MessagePreview;
  isEdited: boolean;
  editedAt?: number | string | Date;
  deletedAt?: number | string | Date;
  reactions: Reaction[];
  createdAt: number | string | Date;
  updatedAt?: number | string | Date;
  source: string;
}

export interface MessagePreview {
  id: string;
  senderId: string;
  content: string;
  deletedAt?: number | string | Date;
}

export interface Reaction {
  userId: string;
  emoji: string;
  createdAt: number | string | Date;
}

export interface BaseEvent {
  eventId: string;
  type: string;
  appId?: string;
  userId?: string;
  timestamp: number;
  data: any;
}
