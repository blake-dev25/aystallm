import type { CandidateModel } from '#lib/inference/candidate-models.ts';
import type { InferenceClient } from '#lib/inference/inference-client.ts';
import type {
  InferenceDevice,
  ModelLoadProgress,
  ModelLoadReport
} from '#lib/inference/inference-worker-messages.ts';
import type { PresentedQuestion } from '#lib/questions/question-types.ts';
import { readBrowserEnvironment, type BrowserEnvironment } from './test-harness-environment.ts';
import { answerTestHarnessQuestions, type TestHarnessAnswer } from './test-harness-questions.ts';
import { summarizeTestHarnessAnswers, type TestHarnessSummary } from './test-harness-summary.ts';
import { waitUnlessAborted } from './wait-unless-aborted.ts';

export type TestHarnessReport = {
  model: CandidateModel;
  device: InferenceDevice;
  askedEveryAnswerOrder: boolean;
  recordedAt: string;
  environment: BrowserEnvironment;
  load: ModelLoadReport | null;
  stopped: boolean;
  failureMessage: string | null;
  summary: TestHarnessSummary | null;
  answers: TestHarnessAnswer[];
};

export type TestHarnessRun = {
  client: InferenceClient;
  model: CandidateModel;
  device: InferenceDevice;
  askedEveryAnswerOrder: boolean;
  presentedQuestions: readonly PresentedQuestion[];
  stopSignal: AbortSignal;
  onLoadProgress: (progress: ModelLoadProgress) => void;
  onAnsweringStarted: () => void;
  onAnswer: (answerCount: number) => void;
};

export async function runTestHarnessForModel(run: TestHarnessRun): Promise<TestHarnessReport> {
  const { client, model, device, presentedQuestions, stopSignal } = run;
  const answers: TestHarnessAnswer[] = [];
  let load: ModelLoadReport | null = null;
  let failureMessage: string | null = null;

  try {
    load = await waitUnlessAborted(
      client.loadModel(model.id, device, run.onLoadProgress),
      stopSignal
    );
    run.onAnsweringStarted();
    await waitUnlessAborted(
      answerTestHarnessQuestions(presentedQuestions, client.answerQuestion, (answer) => {
        answers.push(answer);
        run.onAnswer(answers.length);
      }),
      stopSignal
    );
  } catch (error) {
    if (!stopSignal.aborted) {
      failureMessage = error instanceof Error ? error.message : String(error);
    }
  }

  return {
    model,
    device,
    askedEveryAnswerOrder: run.askedEveryAnswerOrder,
    recordedAt: new Date().toISOString(),
    environment: await readBrowserEnvironment(),
    load,
    stopped: stopSignal.aborted,
    failureMessage,
    summary: answers.length > 0 ? summarizeTestHarnessAnswers(answers) : null,
    answers
  };
}
