import { MessageStore } from '../src/state/message.store';
import { MemoryStorageAdapter } from '../src/core/storage.adapter';
import { Message, Reaction } from '../src/core/types';

/**
 * SDK Contract Law Enforcement Layer
 * Validates the core invariants of the deterministic messaging engine.
 */
async function runContractTests() {
  console.log('🚀 Running SDK Contract Tests (Law Enforcement Layer)...\n');

  const createStore = () => new MessageStore(new MemoryStorageAdapter(), false);

  // LAW 1: Deterministic Replay
  console.log('⚖️ LAW 1: Deterministic Replay');
  const eventLog: Message[] = Array.from({ length: 20 }, (_, i) => ({
    id: `m${i}`,
    content: `msg ${i}`,
    senderId: 'u1',
    conversationId: 'c1',
    seq: i,
    isEdited: false,
    reactions: [],
    createdAt: Date.now() + i,
    source: 'user'
  }));

  const runReplay = (events: Message[]) => {
    const store = createStore();
    events.forEach(e => store.addOrUpdate(e));
    return store.getMessages('c1').map(m => m.id).join(',');
  };

  const s1 = runReplay([...eventLog]);
  const s2 = runReplay([...eventLog].sort(() => Math.random() - 0.5));
  const s3 = runReplay([...eventLog].reverse());

  if (s1 === s2 && s1 === s3) {
    console.log('✅ Passed: Shuffled events produce identical state.');
  } else {
    throw new Error('FAILED: Determinism breach detected!');
  }

  // LAW 2: Delete Immutability
  console.log('\n⚖️ LAW 2: Delete Immutability');
  const store2 = createStore();
  const m1: Message = { id: 'm1', content: 'Base', senderId: 'u1', conversationId: 'c1', seq: 1, isEdited: false, reactions: [], createdAt: Date.now(), source: 'user' };
  store2.addOrUpdate(m1);
  store2.addOrUpdate({ ...m1, deletedAt: Date.now() });
  store2.addOrUpdate({ ...m1, content: 'MODIFIED', isEdited: true, editedAt: Date.now() + 1000 });

  const result2 = store2.getMessageById('m1');
  if (result2?.content === 'Base' && result2?.deletedAt) {
    console.log('✅ Passed: Deleted messages are terminal.');
  } else {
    throw new Error('FAILED: Delete immutability breach!');
  }

  // LAW 3: LWW Edit Ordering
  console.log('\n⚖️ LAW 3: LWW Edit Ordering');
  const store3 = createStore();
  const now = Date.now();
  store3.addOrUpdate(m1);
  store3.addOrUpdate({ ...m1, content: 'NEW', isEdited: true, editedAt: now + 2000 });
  store3.addOrUpdate({ ...m1, content: 'OLD', isEdited: true, editedAt: now + 1000 });

  if (store3.getMessageById('m1')?.content === 'NEW') {
    console.log('✅ Passed: Last-Write-Wins enforced.');
  } else {
    throw new Error('FAILED: Older edit overwrote newer edit!');
  }

  // LAW 4: Infinite Graph Integrity
  console.log('\n⚖️ LAW 4: Infinite Graph Integrity');
  const store4 = createStore();
  const c1: Message = { id: 'root', content: 'R', senderId: 'u1', conversationId: 'c1', seq: 10, isEdited: false, reactions: [], createdAt: Date.now(), source: 'user' };
  const c2: Message = { ...c1, id: 'child', replyToId: 'root', seq: 11 };
  const c3: Message = { ...c1, id: 'grandchild', replyToId: 'child', seq: 12 };

  store4.addOrUpdate(c2);
  store4.addOrUpdate(c3);
  store4.addOrUpdate(c1);

  const gc = store4.getMessageById('grandchild');
  if (gc?.replyTo?.id === 'child' && store4.getMessageById('child')?.replyTo?.id === 'root') {
    console.log('✅ Passed: Recursive reply graph resolved.');
  } else {
    throw new Error('FAILED: Graph integrity breach!');
  }

  // LAW 5: Reaction Idempotency
  console.log('\n⚖️ LAW 5: Reaction Idempotency');
  const store5 = createStore();
  store5.addOrUpdate(m1);
  const react = { userId: 'u1', emoji: '🔥', createdAt: Date.now() };
  
  store5.applyReaction('m1', react, false);
  store5.applyReaction('m1', react, false);
  if (store5.getMessageById('m1')?.reactions.length === 1) {
    console.log('✅ Passed: Duplicate reactions ignored.');
  } else {
    throw new Error('FAILED: Duplicate reaction allowed!');
  }

  // LAW 6: Event ID Deduplication
  console.log('\n⚖️ LAW 6: Event ID Deduplication');
  const store6 = createStore();
  const msg6: Message = { id: 'm6', content: 'Base', senderId: 'u1', conversationId: 'c1', seq: 6, isEdited: false, reactions: [], createdAt: Date.now(), source: 'user' };
  
  const eventId = 'evt_123';
  store6.addOrUpdate(msg6, eventId);
  store6.addOrUpdate({ ...msg6, content: 'DUPLICATE' }, eventId);
  
  if (store6.getMessageById('m6')?.content === 'Base') {
    console.log('✅ Passed: Duplicate event IDs ignored.');
  } else {
    throw new Error('FAILED: Duplicate event ID was processed!');
  }

  console.log('\n✨ ALL CONTRACT LAWS VERIFIED.\n');
}

runContractTests().catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
