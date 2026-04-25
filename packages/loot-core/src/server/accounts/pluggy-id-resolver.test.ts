import { describe, expect, it } from 'vitest';

import {
  generateSyntheticId,
  normalizePayee,
  resolvePluggyTransaction,
} from './pluggy-id-resolver';

describe('resolvePluggyTransaction', () => {
  it('uses endToEndId when paymentData is present', () => {
    const raw = {
      id: 'pluggy-uuid-1234',
      date: '2024-03-15',
      amount: -150.5,
      description: 'PIX - João Silva',
      descriptionRaw: 'PIX - João Silva',
      paymentData: {
        endToEndId: 'E12345678202403151200ABC1234567890',
      },
    };
    const result = resolvePluggyTransaction(raw);
    expect(result.imported_id).toBe('E12345678202403151200ABC1234567890');
  });

  it('uses reference when it is not a UUID and paymentData is absent', () => {
    const raw = {
      id: 'pluggy-uuid-5678',
      date: '2024-03-20',
      amount: -89.9,
      description: 'COMPRA NO DEBITO - Mercado Livre',
      descriptionRaw: 'COMPRA NO DEBITO - Mercado Livre',
      reference: '123456789',
    };
    const result = resolvePluggyTransaction(raw);
    expect(result.imported_id).toBe('123456789');
  });

  it('uses providerId when it is not a UUID and no reference is present', () => {
    const raw = {
      id: 'pluggy-uuid-abcd',
      date: '2024-04-01',
      amount: -200.0,
      description: 'COMPRA Loja XYZ',
      descriptionRaw: 'COMPRA Loja XYZ',
      providerId: 'NSU-987654321',
    };
    const result = resolvePluggyTransaction(raw);
    expect(result.imported_id).toBe('NSU-987654321');
  });

  it('generates a synthetic ID when reference is a UUID', () => {
    const raw = {
      id: 'pluggy-uuid-efgh',
      date: '2024-04-10',
      amount: -50.0,
      description: 'TRANSFERENCIA FULANO',
      descriptionRaw: 'TRANSFERENCIA FULANO',
      reference: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
    };
    const result = resolvePluggyTransaction(raw);
    expect(result.imported_id).not.toBe('a1b2c3d4-e5f6-7890-abcd-ef1234567890');
    expect(result.imported_id).toMatch(/^[0-9a-f]{64}$/);
  });

  it('falls back to Pluggy id when no stable identifier can be derived', () => {
    const raw = {
      id: 'pluggy-fallback-id',
      date: '2024-05-01',
      amount: -10.0,
      description: 'TED EMPRESA',
      descriptionRaw: 'TED EMPRESA',
    };
    const result = resolvePluggyTransaction(raw);
    expect(result.imported_id).toBe('pluggy-fallback-id');
  });

  it('returns normalized payee from resolvePluggyTransaction', () => {
    const raw = {
      id: 'pluggy-pix-id',
      date: '2024-03-15',
      amount: -50.0,
      description: 'PIX - Fulano Silva',
      descriptionRaw: 'PIX - Fulano Silva',
      paymentData: {
        endToEndId: 'E12345678202403151200ABC0000000001',
      },
    };
    const result = resolvePluggyTransaction(raw);
    expect(result.normalized_payee).toBe('Fulano Silva');
  });

  it('re-importing the same transaction produces the same synthetic ID', async () => {
    const raw = {
      id: 'pluggy-uuid-1',
      date: '2024-06-01',
      amount: -75.25,
      description: 'Supermercado ABC',
      descriptionRaw: 'Supermercado ABC',
    };
    const first = await resolvePluggyTransaction(raw);
    const second = await resolvePluggyTransaction({ ...raw });
    expect(first.imported_id).toBe(second.imported_id);
  });
});

describe('normalizePayee', () => {
  it('strips PIX prefix', () => {
    expect(normalizePayee('PIX - Fulano Silva')).toBe('Fulano Silva');
  });

  it('strips COMPRA NO DEBITO prefix', () => {
    expect(normalizePayee('COMPRA NO DEBITO - Mercado Livre')).toBe(
      'Mercado Livre',
    );
  });

  it('strips COMPRA prefix', () => {
    expect(normalizePayee('COMPRA Loja XYZ')).toBe('Loja XYZ');
  });

  it('strips PAGTO prefix', () => {
    expect(normalizePayee('PAGTO Conta de Luz')).toBe('Conta de Luz');
  });

  it('strips PAGAMENTO DE BOLETO prefix', () => {
    expect(normalizePayee('PAGAMENTO DE BOLETO - Telefônica')).toBe(
      'Telefônica',
    );
  });

  it('strips TRANSFERENCIA prefix', () => {
    expect(normalizePayee('TRANSFERENCIA FULANO')).toBe('FULANO');
  });

  it('strips TED prefix', () => {
    expect(normalizePayee('TED EMPRESA S.A.')).toBe('EMPRESA S.A.');
  });

  it('strips DOC prefix', () => {
    expect(normalizePayee('DOC FORNECEDOR LTDA')).toBe('FORNECEDOR LTDA');
  });

  it('trims whitespace after stripping', () => {
    expect(normalizePayee('PIX -  João  ')).toBe('João');
  });

  it('returns unchanged string when no prefix matches', () => {
    expect(normalizePayee('Mercado Livre')).toBe('Mercado Livre');
  });

  it('handles empty string gracefully', () => {
    expect(normalizePayee('')).toBe('');
  });
});

describe('generateSyntheticId', () => {
  it('produces a 64-char hex SHA-256 hash', async () => {
    const id = generateSyntheticId('2024-03-15', -15050, 'Supermercado ABC');
    expect(id).toMatch(/^[0-9a-f]{64}$/);
  });

  it('is deterministic for the same inputs', async () => {
    const first = await generateSyntheticId(
      '2024-03-15',
      -15050,
      'Supermercado ABC',
    );
    const second = await generateSyntheticId(
      '2024-03-15',
      -15050,
      'Supermercado ABC',
    );
    expect(first).toBe(second);
  });

  it('differs when date changes', async () => {
    const id1 = await generateSyntheticId(
      '2024-03-15',
      -15050,
      'Supermercado ABC',
    );
    const id2 = await generateSyntheticId(
      '2024-03-16',
      -15050,
      'Supermercado ABC',
    );
    expect(id1).not.toBe(id2);
  });

  it('differs when amount changes', async () => {
    const id1 = await generateSyntheticId(
      '2024-03-15',
      -15050,
      'Supermercado ABC',
    );
    const id2 = await generateSyntheticId(
      '2024-03-15',
      -15051,
      'Supermercado ABC',
    );
    expect(id1).not.toBe(id2);
  });

  it('differs when description changes', async () => {
    const id1 = await generateSyntheticId(
      '2024-03-15',
      -15050,
      'Supermercado ABC',
    );
    const id2 = await generateSyntheticId(
      '2024-03-15',
      -15050,
      'Supermercado XYZ',
    );
    expect(id1).not.toBe(id2);
  });

  it('uses trimmed descriptionRaw to ensure stability', async () => {
    const id1 = await generateSyntheticId(
      '2024-03-15',
      -15050,
      'Supermercado ABC',
    );
    const id2 = await generateSyntheticId(
      '2024-03-15',
      -15050,
      '  Supermercado ABC  ',
    );
    expect(id1).toBe(id2);
  });
});
