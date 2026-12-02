import type * as Types from '@forms/shared';
import type { DocumentTypeDecoration } from '@graphql-typed-document-node/core';
import { baseApi } from './baseApi';
/** Internal type. DO NOT USE DIRECTLY. */
type Exact<T extends { [key: string]: unknown }> = { [K in keyof T]: T[K] };
/** Internal type. DO NOT USE DIRECTLY. */
export type Incremental<T> =
  T | { [P in keyof T]?: P extends ' $fragmentName' | '__typename' ? T[P] : never };
export type AnswerInput = {
  questionId: string;
  values: Array<string>;
};

export type QuestionInput = {
  /** Option labels; required for MULTIPLE_CHOICE / CHECKBOX, must be omitted otherwise. */
  options?: Array<string> | null | undefined;
  required?: boolean | null | undefined;
  title: string;
  type: QuestionType;
};

export type QuestionType = 'CHECKBOX' | 'DATE' | 'MULTIPLE_CHOICE' | 'TEXT';

export type QuestionFieldsFragment = {
  id: string;
  type: Types.QuestionType;
  title: string;
  required: boolean;
  options: Array<{ id: string; label: string }>;
};

export type FormSummaryFragment = {
  id: string;
  title: string;
  description: string | null;
  responseCount: number;
  createdAt: string;
};

export type FormsQueryVariables = Exact<{ [key: string]: never }>;

export type FormsQuery = {
  forms: Array<{
    id: string;
    title: string;
    description: string | null;
    responseCount: number;
    createdAt: string;
  }>;
};

export type FormQueryVariables = Exact<{
  id: string;
}>;

export type FormQuery = {
  form: {
    id: string;
    title: string;
    description: string | null;
    responseCount: number;
    createdAt: string;
    questions: Array<{
      id: string;
      type: Types.QuestionType;
      title: string;
      required: boolean;
      options: Array<{ id: string; label: string }>;
    }>;
  } | null;
};

export type CreateFormMutationVariables = Exact<{
  title: string;
  description?: string | null | undefined;
  questions?: Array<Types.QuestionInput> | Types.QuestionInput | null | undefined;
}>;

export type CreateFormMutation = {
  createForm: {
    id: string;
    title: string;
    description: string | null;
    responseCount: number;
    createdAt: string;
  };
};

export type FormResponsesQueryVariables = Exact<{
  formId: string;
}>;

export type FormResponsesQuery = {
  responses: Array<{
    id: string;
    submittedAt: string;
    answers: Array<{ questionId: string; values: Array<string> }>;
  }>;
};

export type SubmitResponseMutationVariables = Exact<{
  formId: string;
  answers: Array<Types.AnswerInput> | Types.AnswerInput;
}>;

export type SubmitResponseMutation = {
  submitResponse: { id: string; formId: string; submittedAt: string };
};

export class TypedDocumentString<TResult, TVariables>
  extends String
  implements DocumentTypeDecoration<TResult, TVariables>
{
  __apiType?: NonNullable<DocumentTypeDecoration<TResult, TVariables>['__apiType']>;
  private value: string;
  public __meta__?: Record<string, any> | undefined;

  constructor(value: string, __meta__?: Record<string, any> | undefined) {
    super(value);
    this.value = value;
    this.__meta__ = __meta__;
  }

  override toString(): string & DocumentTypeDecoration<TResult, TVariables> {
    return this.value;
  }
}
export const QuestionFieldsFragmentDoc = new TypedDocumentString(
  `
    fragment QuestionFields on Question {
  id
  type
  title
  required
  options {
    id
    label
  }
}
    `,
  { fragmentName: 'QuestionFields' },
);
export const FormSummaryFragmentDoc = new TypedDocumentString(
  `
    fragment FormSummary on Form {
  id
  title
  description
  responseCount
  createdAt
}
    `,
  { fragmentName: 'FormSummary' },
);
export const FormsDocument = new TypedDocumentString(`
    query Forms {
  forms {
    ...FormSummary
  }
}
    fragment FormSummary on Form {
  id
  title
  description
  responseCount
  createdAt
}`);
export const FormDocument = new TypedDocumentString(`
    query Form($id: ID!) {
  form(id: $id) {
    ...FormSummary
    questions {
      ...QuestionFields
    }
  }
}
    fragment QuestionFields on Question {
  id
  type
  title
  required
  options {
    id
    label
  }
}
fragment FormSummary on Form {
  id
  title
  description
  responseCount
  createdAt
}`);
export const CreateFormDocument = new TypedDocumentString(`
    mutation CreateForm($title: String!, $description: String, $questions: [QuestionInput!]) {
  createForm(title: $title, description: $description, questions: $questions) {
    ...FormSummary
  }
}
    fragment FormSummary on Form {
  id
  title
  description
  responseCount
  createdAt
}`);
export const FormResponsesDocument = new TypedDocumentString(`
    query FormResponses($formId: ID!) {
  responses(formId: $formId) {
    id
    submittedAt
    answers {
      questionId
      values
    }
  }
}
    `);
export const SubmitResponseDocument = new TypedDocumentString(`
    mutation SubmitResponse($formId: ID!, $answers: [AnswerInput!]!) {
  submitResponse(formId: $formId, answers: $answers) {
    id
    formId
    submittedAt
  }
}
    `);

const injectedRtkApi = baseApi.injectEndpoints({
  endpoints: (build) => ({
    Forms: build.query<FormsQuery, FormsQueryVariables | void>({
      query: (variables) => ({ document: FormsDocument as unknown as string, variables }),
    }),
    Form: build.query<FormQuery, FormQueryVariables>({
      query: (variables) => ({ document: FormDocument as unknown as string, variables }),
    }),
    CreateForm: build.mutation<CreateFormMutation, CreateFormMutationVariables>({
      query: (variables) => ({ document: CreateFormDocument as unknown as string, variables }),
    }),
    FormResponses: build.query<FormResponsesQuery, FormResponsesQueryVariables>({
      query: (variables) => ({ document: FormResponsesDocument as unknown as string, variables }),
    }),
    SubmitResponse: build.mutation<SubmitResponseMutation, SubmitResponseMutationVariables>({
      query: (variables) => ({ document: SubmitResponseDocument as unknown as string, variables }),
    }),
  }),
});

export { injectedRtkApi as api };
export const {
  useFormsQuery,
  useLazyFormsQuery,
  useFormQuery,
  useLazyFormQuery,
  useCreateFormMutation,
  useFormResponsesQuery,
  useLazyFormResponsesQuery,
  useSubmitResponseMutation,
} = injectedRtkApi;
