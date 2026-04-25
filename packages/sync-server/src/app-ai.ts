import express from 'express';
import * as historyService from './ai/history-service';
import * as db from './account-db';
// Assuming AIWorkerManager exists
import { AIWorkerManager } from './ai/manager'; 

export const handlers = express.Router();

handlers.post('/opt-in', async (req, res) => {
  const { optIn } = req.body;
  const userId = req.session.userId; 
  if (!userId) return res.status(401).send('Unauthorized');
  
  await db.run('UPDATE auth SET ai_opt_in = ? WHERE id = ?', [optIn ? 1 : 0, userId]);
  res.status(200).send({ success: true });
});

handlers.post('/query', async (req, res) => {
  const { query, budgetId, budgetEncryptionKey } = req.body;
  const userId = req.session.userId;
  if (!userId) return res.status(401).send('Unauthorized');

  const user = await db.first('SELECT ai_opt_in FROM auth WHERE id = ?', [userId]);
  if (!user || user.ai_opt_in !== 1) {
    return res.status(403).send('Not opted in');
  }

  // Save user query
  await historyService.saveMessage(userId, budgetId, 'user', query);

  // Get history
  const history = await historyService.getHistory(userId, budgetId, 10);

  try {
    // Run AI Query
    const response = await AIWorkerManager.runQuery(query, history, budgetEncryptionKey);
    
    // Save response
    await historyService.saveMessage(userId, budgetId, 'assistant', response);
    
    res.status(200).send({ response });
  } catch (_err) {
    res.status(500).send('Error processing query');
  }
});

handlers.get('/history', async (req, res) => {
  const { budgetId } = req.query;
  const userId = req.session.userId;
  if (!userId) return res.status(401).send('Unauthorized');
  
  const history = await historyService.getHistory(userId, budgetId as string, 50);
  res.status(200).send({ history });
});
