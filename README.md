````md
# @ychat/sdk

Core deterministic messaging engine for Chat.

![npm](https://img.shields.io/npm/v/@ychat/sdk)
![license](https://img.shields.io/npm/l/@ychat/sdk)

---

## Installation

```bash
npm install @ychat/sdk
````

or

```bash
pnpm add @ychat/sdk
```

---

## Quick Start

```ts
import { YourClient } from "@ychat/sdk";

const client = new YourClient({
  apiKey: "YOUR_API_KEY",
});

client.init();
```

---

## Send a Message

```ts
await client.sendMessage({
  to: "user_id",
  text: "Hello!",
});
```

---

## Listen for Messages

```ts
client.on("message", (msg) => {
  console.log(msg);
});
```

---

## Configuration

```ts
const client = new YourClient({
  apiKey: "YOUR_API_KEY",
  baseUrl: "https://api.ychat.io",
  timeout: 5000,
});
```

---

## Requirements

* Node.js 16+
* npm or pnpm

```
```
