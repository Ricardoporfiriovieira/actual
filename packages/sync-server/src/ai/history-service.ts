import { v4 as uuidv4 } from 'uuid';
import * as db from '../account-db';

export async function saveMessage(userId: string, budgetId: string, role: string, content: string) {
  const id = uuidv4();
  await db.run(
    'INSERT INTO ai_messages (id, user_id, budget_id, role, content, created_at) VALUES (?, ?, ?, ?, ?, ?)',
    [id, userId, budgetId, role, content, new Date().toISOString()]
  );
  return id;
}

export async function getHistory(userId: string, budgetId: string, limit = 20) {
  return await db.all(
    'SELECT * FROM ai_messages WHERE user_id = ? AND budget_id = ? ORDER BY created_at DESC LIMIT ?',
    [userId, budgetId, limit]
  );
}
