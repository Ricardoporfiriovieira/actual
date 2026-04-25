# AI Backend Stack

## LangChain Libraries

- **langchain (1.3.4)**: High-level API for `createAgent` and `tool`.
- **@langchain/core (1.1.41)**: Base interfaces.
- **@langchain/google-genai (2.1.28)**: Gemini integration.
- **@langchain/anthropic (1.3.27)**: Claude integration.
- **zod (4.3.6)**: Schema validation for tools.

## Encryption & Security

- **node:crypto**: Built-in module for AES-256-GCM encryption at rest.
- **argon2 (0.44.0)**: Secure key derivation.

## Fallback Strategy

Use LangChain's native `.withFallbacks()` method:

```typescript
const modelWithFallback = primaryModel.withFallbacks({
  fallbacks: [fallbackModel],
});
```

## Tool Layer

Use the `tool()` utility for semantic tool definitions:

```typescript
import { tool } from "langchain";
import { z } from "zod";

export const myTool = tool(async (input) => { ... }, {
  name: "my_tool",
  description: "...",
  schema: z.object({ ... })
});
```
