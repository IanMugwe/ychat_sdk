# @yourorg/chat-sdk

Standalone repository for the deterministic messaging engine and its adapters.

## 🚀 Overview
The `@yourorg/chat-sdk` is a high-performance, event-sourced messaging engine designed for professional IM platforms. It provides a framework-agnostic "Truth Layer" for message state, reactions, and threading.

## 📁 Structure
- `packages/sdk-core`: The core messaging engine.
- `docs/`: Technical specifications and architecture guides.

## ⚙️ Core Concepts
- **Deterministic Replay**: State is fully reconstructible from events.
- **Sequence Integrity**: Strict ordering via backend-assigned `seq`.
- **Relational Graph**: Native support for nested replies and reactions.
- **Runtime Agnostic**: Runs in Browser, Node.js, and React Native.

## 🛠️ Quick Start
```bash
pnpm install
pnpm build
pnpm test
```

---
Phase 1 complete.

The SDK is now a **standalone, deterministic state engine** that can be distributed independently and integrated into any client application while guaranteeing consistent message state across environments.
