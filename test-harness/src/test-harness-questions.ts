import type { ModelAnswer } from '#lib/inference/inference-worker-messages.ts';
import type { QuestionForModel } from '#lib/inference/question-prompt.ts';
import { isCorrectAnswer, type AnswerLetterScores } from '#lib/questions/answer-scoring.ts';
import { presentQuestionWithCorrectAnswerAt } from '#lib/questions/question-presentation.ts';
import {
  ANSWER_POSITIONS,
  DIFFICULTIES,
  type AnswerPosition,
  type Difficulty,
  type PresentedQuestion,
  type Question
} from '#lib/questions/question-types.ts';

export type TestHarnessAnswer = {
  questionId: string;
  difficulty: Difficulty;
  correctPosition: AnswerPosition;
  pickedPosition: AnswerPosition;
  isCorrect: boolean;
  letterScores: AnswerLetterScores;
  promptTokenCount: number;
  responseMilliseconds: number;
};

function interleaveQuestionsByDifficulty(pool: readonly Question[]): Question[] {
  const questionsByDifficulty = DIFFICULTIES.map((difficulty) =>
    pool.filter((question) => question.difficulty === difficulty)
  );
  const roundCount = Math.max(...questionsByDifficulty.map((questions) => questions.length));
  return Array.from({ length: roundCount }, (_, round) =>
    questionsByDifficulty.flatMap((questions) => questions.slice(round, round + 1))
  ).flat();
}

export function selectTestHarnessQuestions(
  pool: readonly Question[],
  questionCount: number
): Question[] {
  return interleaveQuestionsByDifficulty(pool).slice(0, questionCount);
}

export function presentQuestionInEveryPosition(question: Question): PresentedQuestion[] {
  return ANSWER_POSITIONS.map((correctPosition) =>
    presentQuestionWithCorrectAnswerAt(question, correctPosition)
  );
}

function presentQuestionsWithCorrectAnswerRotatedPerDifficulty(
  questions: readonly Question[]
): PresentedQuestion[] {
  const askedCountByDifficulty = new Map<Difficulty, number>();
  return questions.map((question) => {
    const askedCount = askedCountByDifficulty.get(question.difficulty) ?? 0;
    askedCountByDifficulty.set(question.difficulty, askedCount + 1);
    const startingPosition = DIFFICULTIES.indexOf(question.difficulty);
    const correctPosition =
      ANSWER_POSITIONS[(startingPosition + askedCount) % ANSWER_POSITIONS.length];
    return presentQuestionWithCorrectAnswerAt(question, correctPosition);
  });
}

export function presentTestHarnessQuestions(
  questions: readonly Question[],
  askEveryAnswerOrder: boolean
): PresentedQuestion[] {
  return askEveryAnswerOrder
    ? questions.flatMap(presentQuestionInEveryPosition)
    : presentQuestionsWithCorrectAnswerRotatedPerDifficulty(questions);
}

export async function answerTestHarnessQuestions(
  presentedQuestions: readonly PresentedQuestion[],
  answerQuestion: (question: QuestionForModel) => Promise<ModelAnswer>,
  onAnswer: (answer: TestHarnessAnswer) => void
): Promise<void> {
  for (const presentedQuestion of presentedQuestions) {
    const { question, choices, correctPosition } = presentedQuestion;
    const modelAnswer = await answerQuestion({ questionText: question.question, choices });
    onAnswer({
      questionId: question.id,
      difficulty: question.difficulty,
      correctPosition,
      pickedPosition: modelAnswer.pickedPosition,
      isCorrect: isCorrectAnswer(presentedQuestion, modelAnswer.pickedPosition),
      letterScores: modelAnswer.letterScores,
      promptTokenCount: modelAnswer.promptTokenCount,
      responseMilliseconds: modelAnswer.responseMilliseconds
    });
  }
}
