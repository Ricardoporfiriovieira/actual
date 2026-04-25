const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const PAYEE_PREFIXES: RegExp[] = [
  /^PIX\s+-\s+/i,
  /^COMPRA\s+NO\s+DEBITO\s+-\s+/i,
  /^COMPRA\s+/i,
  /^PAGAMENTO\s+DE\s+BOLETO\s+-\s+/i,
  /^PAGTO\s+/i,
  /^TRANSFERENCIA\s+/i,
  /^TED\s+/i,
  /^DOC\s+/i,
];

export function normalizePayee(name: string): string {
  const result = name;
  for (const pattern of PAYEE_PREFIXES) {
    const stripped = result.replace(pattern, '');
    if (stripped !== result) {
      return stripped.trim();
    }
  }
  return result.trim();
}

export async function generateSyntheticId(
  date: string,
  amountInCents: number,
  descriptionRaw: string,
): Promise<string> {
  const payload = `${date}|${amountInCents}|${descriptionRaw.trim()}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(payload);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

type PluggyPaymentData = {
  endToEndId?: string;
};

type PluggyRawTransaction = {
  id: string;
  date: string;
  amount: number;
  description?: string;
  descriptionRaw?: string;
  reference?: string;
  providerId?: string;
  paymentData?: PluggyPaymentData;
};

type ResolvedPluggyTransaction = {
  imported_id: string;
  normalized_payee: string;
};

function isUUID(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export async function resolvePluggyTransaction(
  raw: PluggyRawTransaction,
): Promise<ResolvedPluggyTransaction> {
  const descriptionRaw = raw.descriptionRaw ?? raw.description ?? '';
  const normalized_payee = normalizePayee(descriptionRaw);

  const endToEndId = raw.paymentData?.endToEndId;
  if (endToEndId) {
    return { imported_id: endToEndId, normalized_payee };
  }

  if (raw.reference && !isUUID(raw.reference)) {
    return { imported_id: raw.reference, normalized_payee };
  }

  if (raw.providerId && !isUUID(raw.providerId)) {
    return { imported_id: raw.providerId, normalized_payee };
  }

  if (descriptionRaw) {
    const amountInCents = Math.round(raw.amount * 100);
    const syntheticId = await generateSyntheticId(
      raw.date,
      amountInCents,
      descriptionRaw,
    );
    return { imported_id: syntheticId, normalized_payee };
  }

  return { imported_id: raw.id, normalized_payee };
}
