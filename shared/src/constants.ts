import { QuestionType } from './generated/graphql';

/** Limits enforced by both the form builder (UX) and the server (authority). */
export const LIMITS = {
  formTitleMax: 200,
  formDescriptionMax: 2000,
  questionsMax: 100,
  questionTitleMax: 500,
  optionsMax: 50,
  optionLabelMax: 200,
  textAnswerMax: 5000,
} as const;

export const QUESTION_TYPES: readonly QuestionType[] = [
  QuestionType.Text,
  QuestionType.MultipleChoice,
  QuestionType.Checkbox,
  QuestionType.Date,
];

export const QUESTION_TYPE_LABELS: Readonly<Record<QuestionType, string>> = {
  [QuestionType.Text]: 'Text',
  [QuestionType.MultipleChoice]: 'Multiple choice',
  [QuestionType.Checkbox]: 'Checkboxes',
  [QuestionType.Date]: 'Date',
};

const CHOICE_TYPES: ReadonlySet<QuestionType> = new Set([
  QuestionType.MultipleChoice,
  QuestionType.Checkbox,
]);

/** Choice questions carry a list of options and are answered with option ids. */
export const isChoiceQuestionType = (type: QuestionType): boolean => CHOICE_TYPES.has(type);

/** GraphQL error codes the server puts into `extensions.code`. */
export const ErrorCode = {
  BadUserInput: 'BAD_USER_INPUT',
  NotFound: 'NOT_FOUND',
} as const;

export type ErrorCode = (typeof ErrorCode)[keyof typeof ErrorCode];
