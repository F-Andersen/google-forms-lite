import type { QuestionType } from '@forms/shared';

/**
 * Storage records. They intentionally differ from GraphQL types:
 * computed fields (Form.responseCount, Answer.question) are resolved on demand.
 */
export interface OptionRecord {
  readonly id: string;
  readonly label: string;
}

export interface QuestionRecord {
  readonly id: string;
  readonly type: QuestionType;
  readonly title: string;
  readonly required: boolean;
  readonly options: readonly OptionRecord[];
}

export interface FormRecord {
  readonly id: string;
  readonly title: string;
  readonly description: string | null;
  readonly questions: readonly QuestionRecord[];
  readonly createdAt: string;
}

export interface AnswerRecord {
  readonly questionId: string;
  readonly values: readonly string[];
}

export interface ResponseRecord {
  readonly id: string;
  readonly formId: string;
  readonly answers: readonly AnswerRecord[];
  readonly submittedAt: string;
}

/** Parent value of `Answer` resolvers: the answer plus its form id, needed to resolve `Answer.question`. */
export interface AnswerParent extends AnswerRecord {
  readonly formId: string;
}
