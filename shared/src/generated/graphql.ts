export type Maybe<T> = T | null;
export type InputMaybe<T> = Maybe<T>;
/** All built-in and custom scalars, mapped to their actual values */
export type Scalars = {
  ID: { input: string; output: string };
  String: { input: string; output: string };
  Boolean: { input: boolean; output: boolean };
  Int: { input: number; output: number };
  Float: { input: number; output: number };
  /** ISO-8601 date-time string, e.g. 2026-01-31T12:00:00.000Z */
  DateTime: { input: string; output: string };
};

/**
 * Answer to a single question. The value shape depends on the question type:
 * TEXT - one free-text value; DATE - one YYYY-MM-DD value;
 * MULTIPLE_CHOICE - one option id; CHECKBOX - zero or more option ids.
 */
export type Answer = {
  __typename?: 'Answer';
  /** The question this answer belongs to. */
  question: Question;
  questionId: Scalars['ID']['output'];
  values: Array<Scalars['String']['output']>;
};

export type AnswerInput = {
  questionId: Scalars['ID']['input'];
  values: Array<Scalars['String']['input']>;
};

export type Form = {
  __typename?: 'Form';
  createdAt: Scalars['DateTime']['output'];
  description?: Maybe<Scalars['String']['output']>;
  id: Scalars['ID']['output'];
  /** Questions in display order. */
  questions: Array<Question>;
  responseCount: Scalars['Int']['output'];
  title: Scalars['String']['output'];
};

export type Mutation = {
  __typename?: 'Mutation';
  /** Fails with BAD_USER_INPUT (extensions.fieldErrors) when the form is invalid. */
  createForm: Form;
  /** Fails with NOT_FOUND for an unknown form and BAD_USER_INPUT for invalid answers. */
  submitResponse: Response;
};

export type MutationCreateFormArgs = {
  description?: InputMaybe<Scalars['String']['input']>;
  questions?: InputMaybe<Array<QuestionInput>>;
  title: Scalars['String']['input'];
};

export type MutationSubmitResponseArgs = {
  answers: Array<AnswerInput>;
  formId: Scalars['ID']['input'];
};

/**
 * A selectable option of a MULTIPLE_CHOICE / CHECKBOX question.
 * Answers reference options by id, so renaming a label never breaks stored answers.
 */
export type Option = {
  __typename?: 'Option';
  id: Scalars['ID']['output'];
  label: Scalars['String']['output'];
};

export type Query = {
  __typename?: 'Query';
  form?: Maybe<Form>;
  /** All forms, newest first. */
  forms: Array<Form>;
  /** All responses of a form, oldest first. Fails with NOT_FOUND for an unknown form. */
  responses: Array<Response>;
};

export type QueryFormArgs = {
  id: Scalars['ID']['input'];
};

export type QueryResponsesArgs = {
  formId: Scalars['ID']['input'];
};

export type Question = {
  __typename?: 'Question';
  id: Scalars['ID']['output'];
  /** Empty for TEXT and DATE questions. */
  options: Array<Option>;
  required: Scalars['Boolean']['output'];
  title: Scalars['String']['output'];
  type: QuestionType;
};

export type QuestionInput = {
  /** Option labels; required for MULTIPLE_CHOICE / CHECKBOX, must be omitted otherwise. */
  options?: InputMaybe<Array<Scalars['String']['input']>>;
  required?: InputMaybe<Scalars['Boolean']['input']>;
  title: Scalars['String']['input'];
  type: QuestionType;
};

export const QuestionType = {
  Checkbox: 'CHECKBOX',
  Date: 'DATE',
  MultipleChoice: 'MULTIPLE_CHOICE',
  Text: 'TEXT',
} as const;

export type QuestionType = (typeof QuestionType)[keyof typeof QuestionType];
export type Response = {
  __typename?: 'Response';
  answers: Array<Answer>;
  formId: Scalars['ID']['output'];
  id: Scalars['ID']['output'];
  submittedAt: Scalars['DateTime']['output'];
};
