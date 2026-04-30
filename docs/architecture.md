# @yourorg/chat-sdk Architecture

## Overview
The `@yourorg/chat-sdk` is a deterministic, event-sourced messaging engine designed for high-performance IM platforms. It serves as the single source of truth for message state on the client, independent of backend implementation details.

## 🧱 1. Zero-Baggage Core

The SDK contains **no backend or framework dependencies**. It is a pure client-side state engine.

Removed:
- NestJS controllers and routing layers
- Database and ORM logic (Prisma)
- Server-side event emitters
- UI frameworks and rendering concerns

Result:
A portable, deterministic engine that can run in:
- browsers
- Node.js
- React Native
- future runtimes

## ⚙️ Event Processing Pipeline

All state changes follow a deterministic pipeline to ensure the local store converges to the correct global state:

**Event** → **Validation** → **Idempotency Check** → **Conflict Resolution (LWW)** → **Graph Hydration** → **Store Update**

This guarantees:
- **Order independence**: Events can arrive in any order.
- **Replay safety**: Replaying the event log rebuilds the exact same state.
- **Consistent final state**: All clients eventually see the same message graph.

## 🧠 Core Components

- **ChatClient**: Public entry point for commands (send, edit, delete, react) and state subscriptions.
- **MessageStore**: Local relational graph that ensures sequence ordering and idempotency.
- **SyncEngine**: Handles delta-based synchronization and gap detection.
- **Transport**: Abstraction for WebSocket (Socket.io) and HTTP communication.

---
Phase 1 complete.

The SDK is now a **standalone, deterministic state engine** that can be distributed independently and integrated into any client application while guaranteeing consistent message state across environments.
