import { isRecord } from './apiError';
import type { GraphqlExtraOptions } from './graphqlBaseQuery';
import { api } from './generated';
import type { FormResponsesQuery, FormsQuery } from './generated';

const FORM_LIST = { type: 'Form', id: 'LIST' } as const;
const formTag = (id: string) => ({ type: 'Form', id }) as const;
const responsesTag = (formId: string) => ({ type: 'Response', id: formId }) as const;

/** The operation's root field must be present with the right shape, or the request fails. */
const expectField = (
  name: string,
  check: (value: unknown) => boolean,
): { extraOptions: GraphqlExtraOptions } => ({
  extraOptions: { isResult: (data) => check(data[name]) },
});
const isRecordOrNull = (value: unknown): boolean => value === null || isRecord(value);

/**
 * Cache policy on top of the generated endpoints. Mutations invalidate only when they succeed,
 * so a rejected request never drops or refetches cached data:
 *  - creating a form refreshes the list;
 *  - submitting a response refreshes that form's responses and its list row (`responseCount`).
 * The `Form` query holds only the form definition, which never changes, so it provides no tags.
 * Every endpoint also checks that its root field came back, so a malformed result is an error.
 */
export const formsApi = api.enhanceEndpoints({
  endpoints: {
    Forms: {
      ...expectField('forms', Array.isArray),
      providesTags: (result) => [FORM_LIST, ...(result?.forms.map(({ id }) => formTag(id)) ?? [])],
    },
    Form: expectField('form', isRecordOrNull),
    FormResponses: {
      ...expectField('responses', Array.isArray),
      providesTags: (_result, _error, { formId }) => [responsesTag(formId)],
    },
    CreateForm: {
      ...expectField('createForm', isRecord),
      invalidatesTags: (result) => (result ? [FORM_LIST] : []),
    },
    SubmitResponse: {
      ...expectField('submitResponse', isRecord),
      invalidatesTags: (result, _error, { formId }) =>
        result ? [responsesTag(formId), formTag(formId)] : [],
    },
  },
});

export const {
  useFormsQuery,
  useFormQuery,
  useFormResponsesQuery,
  useCreateFormMutation,
  useSubmitResponseMutation,
} = formsApi;

export type {
  CreateFormMutationVariables,
  QuestionFieldsFragment as FormQuestion,
  SubmitResponseMutationVariables,
} from './generated';

/** A single response, as returned by the `FormResponses` query. */
export type FormResponse = FormResponsesQuery['responses'][number];
/** A form row on the home page. */
export type FormListItem = FormsQuery['forms'][number];
