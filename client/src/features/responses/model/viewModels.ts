import { QuestionType, isChoiceQuestionType } from '@forms/shared';
import type { FormQuestion, FormResponse } from '../../../api/formsApi';
import { formatCalendarDate } from '../../../shared/lib/format';

export const REMOVED_OPTION_LABEL = '(unknown option)';

/** Raw stored values -> human-readable strings (option ids -> labels, ISO dates -> "03 Dec 2026"). */
export const formatAnswerValues = (question: FormQuestion, values: readonly string[]): string[] => {
  if (isChoiceQuestionType(question.type)) {
    const labels = new Map(question.options.map((option) => [option.id, option.label]));
    return values.map((value) => labels.get(value) ?? REMOVED_OPTION_LABEL);
  }
  if (question.type === QuestionType.Date) return values.map(formatCalendarDate);
  return [...values];
};

export interface AnswerView {
  question: FormQuestion;
  /** Empty when the question was skipped. */
  values: string[];
}

export interface ResponseView {
  id: string;
  submittedAt: string;
  answers: AnswerView[];
}

/** One response joined with the form's questions, in question order (skipped ones included). */
export const buildResponseView = (
  questions: readonly FormQuestion[],
  response: FormResponse,
): ResponseView => {
  const valuesByQuestion = new Map(
    response.answers.map((answer) => [answer.questionId, answer.values]),
  );
  return {
    id: response.id,
    submittedAt: response.submittedAt,
    answers: questions.map((question) => ({
      question,
      values: formatAnswerValues(question, valuesByQuestion.get(question.id) ?? []),
    })),
  };
};

export interface OptionTally {
  id: string;
  label: string;
  count: number;
  /** Share of all responses that picked this option, 0..1. */
  share: number;
}

interface SummaryBase {
  question: FormQuestion;
  answeredCount: number;
}

export type QuestionSummary =
  | (SummaryBase & { kind: 'choice'; options: OptionTally[] })
  | (SummaryBase & { kind: 'values'; values: string[] });

/** Per-question aggregation for the summary tab. */
export const buildQuestionSummaries = (
  questions: readonly FormQuestion[],
  responses: readonly FormResponse[],
): QuestionSummary[] =>
  questions.map((question) => {
    // Values of every response that answered this question.
    const answered = responses.flatMap((response) => {
      const answer = response.answers.find(({ questionId }) => questionId === question.id);
      return answer && answer.values.length > 0 ? [answer.values] : [];
    });

    if (isChoiceQuestionType(question.type)) {
      const counts = new Map<string, number>();
      answered.flat().forEach((id) => counts.set(id, (counts.get(id) ?? 0) + 1));
      return {
        kind: 'choice',
        question,
        answeredCount: answered.length,
        options: question.options.map((option) => {
          const count = counts.get(option.id) ?? 0;
          return {
            id: option.id,
            label: option.label,
            count,
            share: responses.length ? count / responses.length : 0,
          };
        }),
      };
    }

    return {
      kind: 'values',
      question,
      answeredCount: answered.length,
      values: answered.flatMap((values) => formatAnswerValues(question, values)),
    };
  });

export const formatShare = (share: number): string => `${Math.round(share * 100)}%`;
