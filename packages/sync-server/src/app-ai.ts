import express, { type Request, type RequestHandler, type Response } from 'express';

import { getAccountDb } from './account-db.js';
import * as historyService from './ai/history-service.js';
import { AIWorkerManager } from './ai/manager.js';
import type { BudgetPayload } from './ai/worker.js';
import { validateSession } from './util/validate-user.js';

const db = getAccountDb();
const aiWorkerManager = new AIWorkerManager();

export const handlers = express.Router();

const ensureAuth = (req: Request, res: Response) => {
  const session = validateSession(req, res);
  return session ? session.user_id : null;
};

handlers.post('/opt-in', (async (req: Request, res: Response) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  const { optIn } = req.body;
  db.mutate('UPDATE users SET ai_opt_in = ? WHERE id = ?', [
    optIn ? 1 : 0,
    userId,
  ]);
  res.status(200).send({ success: true });
}) as unknown as RequestHandler);

handlers.post('/query', (async (req: Request, res: Response) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  const { query, budgetId, budgetData } = req.body as {
    query: string;
    budgetId: string;
    budgetData?: BudgetPayload;
  };

  if (
    budgetData &&
    (!Array.isArray(budgetData.transactions) ||
      !Array.isArray(budgetData.accounts) ||
      !Array.isArray(budgetData.categories))
  ) {
    return res
      .status(400)
      .send({ status: 'error', reason: 'invalid-budget-data' });
  }

  const user = db.first('SELECT ai_opt_in FROM users WHERE id = ?', [userId]);
  if (!user || user.ai_opt_in !== 1) {
    return res.status(403).send({ status: 'error', reason: 'not-opted-in' });
  }

  await historyService.saveMessage(userId, budgetId, 'user', query);

  try {
    const response = await aiWorkerManager.runQuery(userId, budgetId, query, {
      budgetData: budgetData ?? {
        transactions: [],
        accounts: [],
        categories: [],
      },
    });
    await historyService.saveMessage(
      userId,
      budgetId,
      'assistant',
      JSON.stringify(response),
    );
    res.status(200).send({ response });
  } catch (err) {
    console.error('AI query error:', err);
    res
      .status(500)
      .send({ status: 'error', reason: 'internal-error', detail: String(err) });
  }
}) as unknown as RequestHandler);

handlers.get('/history', (async (req: Request, res: Response) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  const { budgetId } = req.query;
  const history = await historyService.getHistory(
    userId,
    budgetId as string,
    50,
  );
  res.status(200).send({ history });
}) as unknown as RequestHandler);
