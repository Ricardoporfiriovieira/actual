import { redactum } from 'redactum';

/**
 * Fields that are likely to contain PII and should be passed through the redaction engine.
 */
const SENSITIVE_FIELDS = [
  'notes',
  'description',
  'payee_name',
  'name',
  'address',
  'email',
  'phone',
];

/**
 * Recursively redacts PII from a data structure.
 *
 * @param data The data to redact.
 * @returns The redacted data.
 */
export function redact(data: unknown): unknown {
  if (data === null || data === undefined) {
    return data;
  }

  // Handle arrays
  if (Array.isArray(data)) {
    return data.map(item => redact(item));
  }

  // Handle objects
  if (typeof data === 'object') {
    const redacted: Record<string, unknown> = {};

    for (const [key, value] of Object.entries(
      data as Record<string, unknown>,
    )) {
      if (
        SENSITIVE_FIELDS.includes(key.toLowerCase()) &&
        typeof value === 'string'
      ) {
        // Redact PII from the string using redactum
        redacted[key] = redactum(value).redactedText;
      } else if (typeof value === 'object') {
        // Recursively redact nested objects/arrays
        redacted[key] = redact(value);
      } else {
        // Leave other types as is
        redacted[key] = value;
      }
    }

    return redacted;
  }

  // If it's a primitive and not in a sensitive field, return as is.
  return data;
}
