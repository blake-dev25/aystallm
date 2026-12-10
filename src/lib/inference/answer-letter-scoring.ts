import { Tensor, type PreTrainedModel, type PreTrainedTokenizer } from '@huggingface/transformers';
import type { AnswerLetterScores } from '../questions/answer-scoring.ts';
import { ANSWER_LETTERS, type AnswerLetter } from '../questions/question-types.ts';
import { buildQuestionPrompt, type QuestionForModel } from './question-prompt.ts';

export const MAXIMUM_PROMPT_TOKENS = 512;

export const IMMEDIATE_ANSWER_CHAT_TEMPLATE_OPTIONS = {
  add_generation_prompt: true,
  enable_thinking: false
};

export type AnswerLetterTokenIds = readonly [number, number, number, number];

export type AnswerLetterScoring = {
  letterScores: AnswerLetterScores;
  promptTokenCount: number;
};

function findSingleTokenId(tokenizer: PreTrainedTokenizer, letter: AnswerLetter): number {
  const tokenIds = tokenizer.encode(letter, { add_special_tokens: false });
  if (tokenIds.length !== 1) {
    throw new Error(`The answer letter ${letter} is not a single token in this model's tokenizer.`);
  }
  return tokenIds[0];
}

export function findAnswerLetterTokenIds(tokenizer: PreTrainedTokenizer): AnswerLetterTokenIds {
  const [a, b, c, d] = ANSWER_LETTERS.map((letter) => findSingleTokenId(tokenizer, letter));
  return [a, b, c, d];
}

function readFinalTokenScores(
  logits: Tensor,
  letterTokenIds: AnswerLetterTokenIds
): AnswerLetterScores {
  const vocabularySize = logits.dims[logits.dims.length - 1];
  const finalTokenOffset = logits.data.length - vocabularySize;
  const [a, b, c, d] = letterTokenIds.map((tokenId) =>
    Number(logits.data[finalTokenOffset + tokenId])
  );
  return [a, b, c, d];
}

function disposeTensors(outputs: Record<string, unknown>): void {
  for (const output of Object.values(outputs)) {
    if (output instanceof Tensor) {
      output.dispose();
    }
  }
}

export async function scoreAnswerLetters(
  tokenizer: PreTrainedTokenizer,
  model: PreTrainedModel,
  letterTokenIds: AnswerLetterTokenIds,
  question: QuestionForModel
): Promise<AnswerLetterScoring> {
  const inputs = tokenizer.apply_chat_template(
    [{ role: 'user', content: buildQuestionPrompt(question) }],
    IMMEDIATE_ANSWER_CHAT_TEMPLATE_OPTIONS
  );
  const promptTokenCount = inputs.input_ids.dims[1];
  if (promptTokenCount > MAXIMUM_PROMPT_TOKENS) {
    throw new Error(
      `The prompt is ${promptTokenCount} tokens, above the limit of ${MAXIMUM_PROMPT_TOKENS}.`
    );
  }
  const outputs: Record<string, unknown> = await model(inputs);
  try {
    if (!(outputs.logits instanceof Tensor)) {
      throw new Error('The model returned no logits.');
    }
    return { letterScores: readFinalTokenScores(outputs.logits, letterTokenIds), promptTokenCount };
  } finally {
    disposeTensors(outputs);
  }
}
