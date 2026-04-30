import { HttpClient } from '../transport/http.client';
import { MessageStore } from '../state/message.store';
import { Message } from '../core/types';

export class SyncEngine {
  private isSyncing: Map<string, boolean> = new Map();

  constructor(
    private httpClient: HttpClient,
    private store: MessageStore
  ) {}

  /**
   * Check for gaps in sequence. 
   * If a gap is detected (e.g. received seq 10 but last was 8), trigger a resync.
   */
  handleIncoming(message: Message, token: string, eventId?: string): boolean {
    const lastSeq = this.store.getLastSeq(message.conversationId);
    
    // 1. Perfect Next Message
    if (message.seq === lastSeq + 1) {
      return this.store.addOrUpdate(message, eventId);
    }

    // 2. Duplicate or Old (We still apply it in case it's an update like an edit)
    if (message.seq <= lastSeq) {
      this.store.addOrUpdate(message, eventId);
      return false;
    }

    // 3. Gap Detected (message.seq > lastSeq + 1)
    console.warn(`[SyncEngine] Gap detected in ${message.conversationId}: lastSeq ${lastSeq}, incoming seq ${message.seq}`);
    this.resync(message.conversationId, token);
    
    // We still store the out-of-order message to prevent data loss while syncing
    this.store.addOrUpdate(message, eventId);
    return false; 
  }

  /**
   * Resync a specific conversation
   */
  async resync(conversationId: string, token: string) {
    if (this.isSyncing.get(conversationId)) return;
    
    this.isSyncing.set(conversationId, true);
    const lastSeq = this.store.getLastSeq(conversationId);

    try {
      const missingMessages = await this.httpClient.sync(conversationId, lastSeq, token);
      
      missingMessages.forEach(msg => this.store.addOrUpdate(msg));
      console.log(`[SyncEngine] Gap filled for ${conversationId}. New lastSeq: ${this.store.getLastSeq(conversationId)}`);
    } catch (error) {
      console.error(`[SyncEngine] Sync failed for ${conversationId}:`, error);
    } finally {
      this.isSyncing.set(conversationId, false);
    }
  }

  async resyncAll(activeConversationIds: string[], token: string) {
    if (activeConversationIds.length === 0) return;
    console.log('[SyncEngine] Resyncing all conversations...');
    await Promise.all(activeConversationIds.map(id => this.resync(id, token)));
  }
}
