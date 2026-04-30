# Sync Protocol Specification

The Sync Protocol defines the communication contract between the client SDK and the messaging backend. It ensures that all platforms (Web, iOS, Android) maintain a consistent and deterministic message state.

## 🧱 The Contract

It serves as the shared contract between:
- **SDK** (deterministic state engine)
- **Backend** (authoritative event source)
- **Future clients** (e.g., Flutter, native mobile SDKs)

The protocol explicitly defines:
- **Event structure**: (type, seq, timestamps, payloads)
- **Ordering guarantees**: (sequence-based strict ordering)
- **Conflict resolution**: (Last-Write-Wins expectations for edits)
- **Replay requirements**: (Payloads required for deterministic state reconstruction)

## 📡 Detection (Gap Detection)
When the client receives a message with `seq > lastSeq + 1`, a gap is detected.

## 🔁 Recovery (Sync Fetch)
The client must fetch missing messages from the backend to fill the gap:
`GET /sync/:conversationId?lastSeq={lastSeq}`

## 📦 Message Payload Format
```json
{
  "id": "string",
  "content": "string",
  "seq": "number",
  "replyToId": "string?",
  "isEdited": "boolean",
  "deletedAt": "timestamp?",
  "reactions": [
    { "userId": "string", "emoji": "string" }
  ]
}
```

## ⚖️ Deterministic Rule
`ApplyEvent(State, Event) -> NewState`
The application of an event must be idempotent. Metadata updates (edits) must follow the **Last-Write-Wins (LWW)** rule using the `editedAt` timestamp.
