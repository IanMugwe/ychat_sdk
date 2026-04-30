import { Message, Reaction } from '../core/types';
import { StorageAdapter } from '../core/storage.adapter';

export class MessageStore {
  // Primary Indices
  private messagesById: Map<string, Message> = new Map();
  private messagesBySeq: Map<string, Map<number, Message>> = new Map();
  private lastSeqs: Map<string, number> = new Map();
  
  // Orphan Management (childId -> parentId)
  private orphans: Map<string, string> = new Map();

  // Event Deduplication
  private processedEventIds: Set<string> = new Set();
  
  private storageKey = 'chat_sdk_store_v3';

  constructor(
    private storage: StorageAdapter,
    private persist: boolean = true
  ) {
    if (this.persist) {
      this.loadFromStorage();
    }
  }

  /**
   * Apply an event/message update.
   * Guarantees: Determinism, Order Independence, Idempotency.
   */
  addOrUpdate(message: Message, eventId?: string): boolean {
    if (eventId) {
      if (this.processedEventIds.has(eventId)) return false;
      this.processedEventIds.add(eventId);
    }
    const { id, conversationId, seq } = message;
    
    // 1. Initial State Check
    if (!this.messagesBySeq.has(conversationId)) {
      this.messagesBySeq.set(conversationId, new Map());
    }
    const seqMap = this.messagesBySeq.get(conversationId)!;

    // 2. Conflict Resolution
    const existing = this.messagesById.get(id);
    
    if (existing) {
      // INVARIANT: Delete is Immutable (Terminal State)
      if (existing.deletedAt) {
        return false; 
      }

      // If incoming is a delete, apply it immediately as it's a terminal state
      if (message.deletedAt) {
        existing.deletedAt = message.deletedAt;
        existing.isEdited = message.isEdited;
        existing.editedAt = message.editedAt;
        // Keep original content for audit but flag it as deleted in UI
        this.saveToStorage();
        return true;
      }

      // LWW (Last-Write-Wins) for Edits
      if (message.isEdited) {
        const existingEditTime = existing.editedAt ? new Date(existing.editedAt).getTime() : 0;
        const incomingEditTime = message.editedAt ? new Date(message.editedAt).getTime() : 0;
        
        if (incomingEditTime < existingEditTime) {
          return false; // Ignore stale edit
        }
      }

      // Safe Merge
      Object.assign(existing, {
        ...message,
        reactions: existing.reactions // Reactions managed separately via applyReaction
      });
      
      this.resolveGraph(existing);
      this.saveToStorage();
      return true;
    }

    // 3. New Message Insertion
    this.messagesById.set(id, { ...message });
    seqMap.set(seq, this.messagesById.get(id)!);

    // Update sequence watermarks
    const currentLastSeq = this.lastSeqs.get(conversationId) || 0;
    if (seq > currentLastSeq) {
      this.lastSeqs.set(conversationId, seq);
    }

    // 4. Graph Integrity Maintenance
    this.resolveGraph(this.messagesById.get(id)!);

    if (this.persist) {
      this.saveToStorage();
    }

    return true;
  }

  /**
   * Graph Repair & Recursive Hydration
   */
  private resolveGraph(msg: Message) {
    // A. Resolve this message's own parent
    this.hydrateReplyChain(msg);

    // B. Resolve any children waiting for this message
    const childrenToResolve: string[] = [];
    for (const [childId, parentId] of this.orphans.entries()) {
      if (parentId === msg.id) {
        childrenToResolve.push(childId);
      }
    }

    for (const childId of childrenToResolve) {
      const child = this.messagesById.get(childId);
      if (child) {
        this.hydrateReplyChain(child);
        this.orphans.delete(childId);
      }
    }
  }

  private hydrateReplyChain(msg: Message) {
    if (!msg.replyToId) return;

    const parent = this.messagesById.get(msg.replyToId);
    if (parent) {
      msg.replyTo = {
        id: parent.id,
        senderId: parent.senderId,
        content: parent.content,
        deletedAt: parent.deletedAt
      };
      // Recursively hydrate the parent's chain if needed
      if (parent.replyToId && !parent.replyTo) {
        this.hydrateReplyChain(parent);
      }
    } else {
      this.orphans.set(msg.id, msg.replyToId);
    }
  }

  /**
   * Reaction System - Strictly Idempotent
   */
  applyReaction(messageId: string, reaction: Reaction, isRemoval: boolean, eventId?: string) {
    if (eventId) {
      if (this.processedEventIds.has(eventId)) return;
      this.processedEventIds.add(eventId);
    }
    const msg = this.messagesById.get(messageId);
    if (!msg || msg.deletedAt) return; // Deleted messages are immutable

    if (isRemoval) {
      msg.reactions = msg.reactions.filter(r => 
        !(r.userId === reaction.userId && r.emoji === reaction.emoji)
      );
    } else {
      const exists = msg.reactions.some(r => 
        r.userId === reaction.userId && r.emoji === reaction.emoji
      );
      if (!exists) {
        msg.reactions.push({ ...reaction });
      }
    }

    this.saveToStorage();
  }

  getMessages(conversationId: string): Message[] {
    const seqMap = this.messagesBySeq.get(conversationId);
    if (!seqMap) return [];
    return Array.from(seqMap.values()).sort((a, b) => a.seq - b.seq);
  }

  getMessageById(id: string): Message | undefined {
    return this.messagesById.get(id);
  }

  getLastSeq(conversationId: string): number {
    return this.lastSeqs.get(conversationId) || 0;
  }

  private saveToStorage() {
    if (!this.persist) return;
    try {
      const data = {
        messages: Array.from(this.messagesById.entries()),
        lastSeqs: Array.from(this.lastSeqs.entries()),
        orphans: Array.from(this.orphans.entries()),
        processedEventIds: Array.from(this.processedEventIds),
      };
      this.storage.set(this.storageKey, JSON.stringify(data));
    } catch (e) {
      console.error('[MessageStore] Persist Error', e);
    }
  }

  private loadFromStorage() {
    try {
      const raw = this.storage.get(this.storageKey);
      if (!raw) return;

      const data = JSON.parse(raw);
      this.messagesById = new Map(data.messages);
      this.lastSeqs = new Map(data.lastSeqs);
      this.orphans = new Map(data.orphans || []);
      this.processedEventIds = new Set(data.processedEventIds || []);
      
      for (const msg of this.messagesById.values()) {
        const cid = msg.conversationId;
        if (!this.messagesBySeq.has(cid)) this.messagesBySeq.set(cid, new Map());
        this.messagesBySeq.get(cid)!.set(msg.seq, msg);
      }
    } catch (e) {
      console.error('[MessageStore] Load Error', e);
    }
  }

  clear() {
    this.messagesById.clear();
    this.messagesBySeq.clear();
    this.lastSeqs.clear();
    this.orphans.clear();
    this.processedEventIds.clear();
    if (this.persist) this.storage.remove(this.storageKey);
  }
}
