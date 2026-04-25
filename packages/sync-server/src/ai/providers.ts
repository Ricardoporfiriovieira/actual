import { ChatAnthropic } from '@langchain/anthropic';
import { ChatGoogleGenerativeAI } from '@langchain/google-genai';

export const getPrimaryModel = (apiKey: string) => {
  return new ChatGoogleGenerativeAI({
    apiKey,
    modelName: 'gemini-2.0-flash',
    temperature: 0,
  });
};

export const getFallbackModel = (apiKey: string) => {
  return new ChatAnthropic({
    apiKey,
    modelName: 'claude-3-5-sonnet-latest',
    temperature: 0,
  });
};

export const getModelWithFallback = (
  googleApiKey: string,
  anthropicApiKey: string,
) => {
  const primary = getPrimaryModel(googleApiKey);
  const fallback = getFallbackModel(anthropicApiKey);

  return primary.withFallbacks({
    fallbacks: [fallback],
  });
};
