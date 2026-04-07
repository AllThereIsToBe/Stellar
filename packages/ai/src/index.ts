/**
 * @stellar/ai — AI provider registry, RAG pipeline, and prompt templates.
 */

export {
  createRuntime,
  createOpenAICompatibleRuntime,
  createAnthropicRuntime,
  createGeminiRuntime,
  findProvider,
  PROVIDER_DEFAULTS,
  type ProviderConfig,
  type ProviderRuntime,
  type ChatCompletionMessage,
  type ChatCompletionRequest,
  type ChatCompletionResponse,
  type StreamChunk,
} from "./provider-registry.js";

export {
  chunkText,
  tokenize,
  extractKeywords,
  bm25Search,
  cosineSimilarity,
  vectorSearch,
  reciprocalRankFusion,
  hybridSearch,
  assembleContext,
  type ChunkOptions,
} from "./rag.js";

export {
  courseTutorSystem,
  generalAssistantSystem,
  buildAppContext,
  flashcardGenerationPrompt,
  studyPlanPrompt,
} from "./prompts.js";
