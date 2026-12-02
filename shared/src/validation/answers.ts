import { LIMITS } from '../constants';
import { QuestionType } from '../generated/graphql';
import type { AnswerInput, Option, Question } from '../generated/graphql';
import { isIsoDate } from './date';
import type { FieldErrors } from './types';

/** Minimal question shape needed to validate answers (fits both stored records and query results). */
export type ValidatableQuestion = Pick<Question, 'id' | 'type' | 'required'> & {
  options: ReadonlyArray<Pick<Option, 'id'>>;
};

/** Trims values, drops blanks and duplicates. Shared so client and server agree on the shape. */
export const normalizeAnswerValues = (values: readonly string[]): string[] => [
  ...new Set(values.map((value) => value.trim()).filter(Boolean)),
];

const validateValues = (
  question: ValidatableQuestion,
  values: readonly string[],
): string | null => {
  if (values.length === 0) {
    return question.required ? 'This question is required' : null;
  }

  switch (question.type) {
    case QuestionType.Text: {
      if (values.length > 1) return 'Only one answer is allowed';
      const [text = ''] = values;
      return text.length > LIMITS.textAnswerMax ? `Up to ${LIMITS.textAnswerMax} characters` : null;
    }
    case QuestionType.Date: {
      if (values.length > 1) return 'Only one date is allowed';
      const [date = ''] = values;
      return isIsoDate(date) ? null : 'Enter a valid date';
    }
    case QuestionType.MultipleChoice:
    case QuestionType.Checkbox: {
      if (question.type === QuestionType.MultipleChoice && values.length > 1) {
        return 'Select only one option';
      }
      const optionIds = new Set(question.options.map((option) => option.id));
      return values.every((value) => optionIds.has(value)) ? null : 'Unknown option selected';
    }
  }
};

/**
 * Validates a submission against the form's questions.
 * Expects values already normalized with {@link normalizeAnswerValues}.
 */
export const validateAnswers = (
  questions: readonly ValidatableQuestion[],
  answers: readonly AnswerInput[],
): FieldErrors => {
  const errors: FieldErrors = {};
  const questionIds = new Set(questions.map((question) => question.id));
  const valuesByQuestion = new Map<string, readonly string[]>();

  for (const answer of answers) {
    if (!questionIds.has(answer.questionId)) {
      errors.answers = `Unknown question: ${answer.questionId}`;
    } else if (valuesByQuestion.has(answer.questionId)) {
      errors.answers = `Duplicate answer for question: ${answer.questionId}`;
    } else {
      valuesByQuestion.set(answer.questionId, answer.values);
    }
  }

  for (const question of questions) {
    const message = validateValues(question, valuesByQuestion.get(question.id) ?? []);
    if (message) errors[question.id] = message;
  }

  return errors;
};
