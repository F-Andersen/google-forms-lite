import { api } from './generated';
import type { FormResponsesQuery, FormsQuery } from './generated';

const FORM_LIST = { type: 'Form', id: 'LIST' } as const;
const formTag = (id: string) => ({ type: 'Form', id }) as const;
const responsesTag = (formId: string) => ({ type: 'Response', id: formId }) as const;

/**
 * Cache policy on top of the generated endpoints. Mutations invalidate only when they succeed,
 * so a rejected request never drops or refetches cached data:
 *  - creating a form refreshes the list;
 *  - submitting a response refreshes that form's responses and its list row (`responseCount`).
 * The `Form` query holds only the form definition, which never changes, so it provides no tags.
 */
export const formsApi = api.enhanceEndpoints({
  endpoints: {
    Forms: {
      providesTags: (result) => [FORM_LIST, ...(result?.forms.map(({ id }) => formTag(id)) ?? [])],
    },
    FormResponses: {
      providesTags: (_result, _error, { formId }) => [responsesTag(formId)],
    },
    CreateForm: {
      invalidatesTags: (result) => (result ? [FORM_LIST] : []),
    },
    SubmitResponse: {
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
