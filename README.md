# @yohpal/chat-sdk

A deterministic, event-sourced messaging state engine designed for real-time chat systems with strict consistency guarantees across clients, platforms, and network conditions.

Built as a framework-agnostic SDK with first-class support for React, future Flutter/Dart adapters, and any custom backend via a unified sync protocol.

---

## Core Features

- **Deterministic State Engine**: Guarantees identical state output across any replay of events.
- **Event Sourcing Core**: Message state is derived exclusively from immutable event streams.
- **Infinite Reply Graphs**: Native support for fully recursive message threading.
- **Conflict Resolution**:
  - Last-Write-Wins (LWW) for message edits.
  - Delete Immutability (Soft-delete as a terminal state).
  - Idempotent reaction management.
- **Performance**: High-performance local store with indexed O(1) lookups.
- **Portability**: Zero-dependency core compatible with Browser, Node.js, and React Native.

---

## Installation

```bash
pnpm add @yourorg/chat-sdk
```

---

## Quick Start

```typescript
import { ChatClient } from "@yourorg/chat-sdk";

const client = new ChatClient({
  baseUrl: "https://api.yourbackend.com",
  wsUrl: "wss://api.yourbackend.com",
  appId: "my-app",
});

// Subscribe to reactive message updates
const unsubscribe = client.subscribe("messages", (messages) => {
  console.log("Updated messages:", messages);
});

// Send a message
await client.sendMessage("conversation_1", "Hello world");
```

---

## State Laws (Contract Guarantees)

The SDK enforces six core invariants to ensure data integrity:

1. **Deterministic Replay**: Shuffled events produce identical state.
2. **Delete Immutability**: Deleted messages are terminal and cannot be edited.
3. **Last Write Wins**: The latest `editedAt` timestamp resolves edit conflicts.
4. **Infinite Graph Integrity**: Reply chains resolve recursively at any depth.
5. **Reaction Idempotency**: Duplicate user reactions are automatically ignored.
6. **Event Deduplication**: Duplicate server event IDs are safely skipped.

---

## Architecture

```
┌────────────────────────────┐
│        UI Layer            │
│ (React / Flutter Adapter)  │
└────────────┬───────────────┘
             │ subscribe()
┌────────────▼───────────────┐
│      ChatClient            │
│ - Event ingestion          │
│ - Sync coordination        │
└────────────┬───────────────┘
             │
┌────────────▼───────────────┐
│      MessageStore          │
│ - Indexed state maps       │
│ - Graph resolution         │
│ - Deterministic reducer    │
└────────────┬───────────────┘
             │
┌────────────▼───────────────┐
│     Event Stream (API)     │
│  Backend-agnostic source   │
└────────────────────────────┘
```

---

## Sync Protocol

The SDK is backend-agnostic and only requires events to follow this schema:

```typescript
type Event = {
  eventId: string;
  type: string;
  data: any;
  timestamp: number;
};
```

---

## Development

### Run Contract Tests
```bash
pnpm test
```

### Build Distribution
```bash
pnpm build
```

The build generates dual-module outputs in `dist/`:
- `index.js` (ESM)
- `index.cjs` (CommonJS)
- `index.d.ts` (TypeScript Definitions)

---

## Documentation

- [Architecture Reference](./docs/architecture.md)
- [Sync Protocol Spec](./docs/sync-protocol.md)
- [Event Model Guide](./docs/event-model.md)

---

## Roadmap

- **Phase 1 (Complete)**: Deterministic core engine and contract tests.
- **Phase 2 (Active)**: React UI adapters and hooks API.
- **Phase 3 (Planned)**: Native Flutter/Dart SDK implementation.
- **Phase 4 (Planned)**: Offline-first sync and persistence layers.


Built for scalable real-time systems.
