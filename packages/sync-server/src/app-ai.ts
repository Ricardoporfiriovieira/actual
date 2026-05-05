import type { AgentQueryResult } from '@actual-app/core/types/ai-actions';
import type {
  ClassifyPayload,
  ClassifyResponse,
  ClassifyResult,
} from '@actual-app/core/types/classify';
import express from 'express';
import type { Request, RequestHandler, Response } from 'express';

import { getAccountDb } from './account-db.js';
import { generateClassifyPrompt } from './ai/classify-prompt.js';
import * as historyService from './ai/history-service.js';
import { AIWorkerManager } from './ai/manager.js';
import {
  type ActiveProvider,
  DEFAULT_CLAUDE_MODEL,
  DEFAULT_GEMINI_MODEL,
  CLAUDE_MODELS,
  GEMINI_MODELS,
  getModelWithFallback,
} from './ai/providers.js';
import { TransactionFilterer } from './ai/transaction-filterer.js';
import { SecretName, secretsService } from './services/secrets-service.js';
import { validateSession } from './util/validate-user.js';

type UnifiedResponse = {
  type: 'existing' | 'new' | 'rule';
  categoryId?: string;
  ruleName?: string;
  newCategory?: { name: string; groupName: string; groupIsNew: boolean };
};

const db = getAccountDb();
const aiWorkerManager = new AIWorkerManager();

export const handlers = express.Router();

const ensureAuth = (req: Request, res: Response) => {
  const session = validateSession(req, res);
  return session ? session.user_id : null;
};

handlers.post('/set-key', (async (req: Request, res: Response) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  const { provider, key } = req.body;
  const secretName =
    provider === 'gemini'
      ? SecretName.ai_gemini_api_key
      : SecretName.ai_claude_api_key;

  if (!secretName) {
    return res
      .status(400)
      .send({ status: 'error', reason: 'invalid-provider' });
  }

  await secretsService.set(secretName, key);
  res.status(200).send({ success: true });
}) as unknown as RequestHandler);

handlers.get('/opt-in-status', ((req: Request, res: Response) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  const user = db.first('SELECT ai_opt_in FROM users WHERE id = ?', [userId]);
  res
    .set('Cache-Control', 'no-store')
    .status(200)
    .send({ optIn: user?.ai_opt_in === 1 });
}) as unknown as RequestHandler);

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

handlers.get('/provider-config', (async (req: Request, res: Response) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  const [activeProvider, geminiModel, claudeModel] = await Promise.all([
    secretsService.get(SecretName.ai_active_provider),
    secretsService.get(SecretName.ai_gemini_model),
    secretsService.get(SecretName.ai_claude_model),
  ]);

  res.set('Cache-Control', 'no-store').status(200).send({
    activeProvider: (activeProvider ?? 'auto') as ActiveProvider,
    geminiModel: geminiModel ?? DEFAULT_GEMINI_MODEL,
    claudeModel: claudeModel ?? DEFAULT_CLAUDE_MODEL,
    availableGeminiModels: GEMINI_MODELS,
    availableClaudeModels: CLAUDE_MODELS,
  });
}) as unknown as RequestHandler);

handlers.post('/provider-config', (async (req: Request, res: Response) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  const { activeProvider, geminiModel, claudeModel } = req.body as {
    activeProvider?: string;
    geminiModel?: string;
    claudeModel?: string;
  };

  await Promise.all([
    activeProvider !== undefined &&
      secretsService.set(SecretName.ai_active_provider, activeProvider),
    geminiModel !== undefined &&
      secretsService.set(SecretName.ai_gemini_model, geminiModel),
    claudeModel !== undefined &&
      secretsService.set(SecretName.ai_claude_model, claudeModel),
  ]);

  res.status(200).send({ success: true });
}) as unknown as RequestHandler);

handlers.post('/query', (async (req: Request, res: Response) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  const { query, budgetId, budgetData } = req.body;
  console.log(
    `[ai:query] budgetId:${budgetId} transactions:${budgetData?.transactions?.length ?? 'none'} query="${query}"`,
  );
  const user = db.first('SELECT ai_opt_in FROM users WHERE id = ?', [userId]);
  if (!user || user.ai_opt_in !== 1) {
    return res.status(403).send({ status: 'error', reason: 'not-opted-in' });
  }

  await historyService.saveMessage(userId, budgetId, 'user', query);

  try {
    const result = (await aiWorkerManager.runQuery(userId, budgetId, query, {
      budgetData,
    })) as AgentQueryResult;

    await historyService.saveMessage(
      userId,
      budgetId,
      'assistant',
      result.response,
    );
    res.status(200).send({
      response: result.response,
      pendingActions: result.pendingActions,
    });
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

handlers.post('/classify-transactions', (async (
  req: Request,
  res: Response,
) => {
  const userId = ensureAuth(req, res);
  if (!userId) return;

  const user = db.first('SELECT ai_opt_in FROM users WHERE id = ?', [userId]);
  if (!user || user.ai_opt_in !== 1) {
    return res.status(403).send({ status: 'error', reason: 'not-opted-in' });
  }

  const { transactions, categoryGroups, payees, rules } =
    req.body as ClassifyPayload;

  console.log(
    `[ai:classify-transactions] received ${transactions?.length ?? 0} transactions`,
  );

  const [googleApiKey, anthropicApiKey, activeProvider, geminiModel, claudeModel] =
    await Promise.all([
      secretsService.get(SecretName.ai_gemini_api_key),
      secretsService.get(SecretName.ai_claude_api_key),
      secretsService.get(SecretName.ai_active_provider),
      secretsService.get(SecretName.ai_gemini_model),
      secretsService.get(SecretName.ai_claude_model),
    ]);

  let model;
  try {
    model = getModelWithFallback(
      googleApiKey ?? undefined,
      anthropicApiKey ?? undefined,
      (activeProvider ?? 'auto') as ActiveProvider,
      geminiModel ?? DEFAULT_GEMINI_MODEL,
      claudeModel ?? DEFAULT_CLAUDE_MODEL,
    );
  } catch {
    return res
      .status(503)
      .send({ status: 'error', reason: 'no-api-key-configured' });
  }

  const filterer = new TransactionFilterer();
  const eligible = filterer.filter(transactions ?? []);

  console.log(
    `[ai:classify-transactions] ${eligible.length} eligible after filtering`,
  );

  // Flatten all categories for categoryName resolution
  const allCategories = (categoryGroups ?? []).flatMap(g => g.categories ?? []);

  const results: ClassifyResult[] = [];
  const failed: { transactionId: string; reason: string }[] = [];

  for (const transaction of eligible) {
    try {
      const prompt = generateClassifyPrompt(
        categoryGroups ?? [],
        transaction,
        payees ?? [],
        rules ?? [],
      );

      const response = await model.invoke(prompt);

      // Extract string content from LangChain response
      let content: string;
      if (typeof response.content === 'string') {
        content = response.content;
      } else if (Array.isArray(response.content)) {
        const first = response.content[0];
        const firstUnknown =
          typeof first === 'string'
            ? null
            : (first as unknown as Record<string, unknown>);
        content =
          typeof first === 'string'
            ? first
            : typeof firstUnknown?.text === 'string'
              ? firstUnknown.text
              : JSON.stringify(first);
      } else {
        content = JSON.stringify(response.content);
      }

      // Strip markdown code fences if present
      const jsonStr = content
        .replace(/^```(?:json)?\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

      const unified = JSON.parse(jsonStr) as UnifiedResponse;

      if (unified.type === 'existing' || unified.type === 'rule') {
        // D-02: type:'rule' flattens to type:'existing'
        const categoryId = unified.categoryId ?? '';
        const category = allCategories.find(c => c.id === categoryId);
        results.push({
          transactionId: transaction.id,
          type: 'existing',
          categoryId,
          categoryName: category?.name ?? 'Unknown',
        });
      } else if (unified.type === 'new') {
        // D-01: type:'new' survives as-is
        results.push({
          transactionId: transaction.id,
          type: 'new',
          suggestedCategoryName: unified.newCategory?.name ?? 'Unknown',
        });
      } else {
        failed.push({
          transactionId: transaction.id,
          reason: `Unexpected LLM response type: ${String((unified as unknown as Record<string, unknown>).type)}`,
        });
      }
    } catch (err) {
      failed.push({
        transactionId: transaction.id,
        reason: String(err),
      });
    }
  }

  console.log(
    `[ai:classify-transactions] done — results:${results.length} failed:${failed.length}`,
  );

  const responseBody: ClassifyResponse = { results, failed };
  res.status(200).send(responseBody);
}) as unknown as RequestHandler);
