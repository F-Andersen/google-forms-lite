import { api } from './generated';
import type { FormQuery, FormResponsesQuery, FormsQuery } from './generated';

const FORM_LIST = { type: 'Form', id: 'LIST' } as const;

/**
 * Cache policy on top of the generated endpoints:
 *  - creating a form refreshes the list;
 *  - submitting a response refreshes that form's responses and the list (response counts).
 */
export const formsApi = api.enhanceEndpoints({
  endpoints: {
    Forms: {
      providesTags: (result) => [
        FORM_LIST,
        ...(result?.forms.map(({ id }) => ({ type: 'Form' as const, id })) ?? []),
      ],
    },
    Form: {
      providesTags: (_result, _error, { id }) => [{ type: 'Form', id }],
    },
    FormResponses: {
      providesTags: (_result, _error, { formId }) => [{ type: 'Response', id: formId }],
    },
    CreateForm: {
      invalidatesTags: [FORM_LIST],
    },
    SubmitResponse: {
      invalidatesTags: (_result, _error, { formId }) => [
        { type: 'Response', id: formId },
        FORM_LIST,
      ],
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
} from './generated';

/** A form with its questions, as returned by the `Form` query. */
export type FormDetails = NonNullable<FormQuery['form']>;
/** A single response, as returned by the `FormResponses` query. */
export type FormResponse = FormResponsesQuery['responses'][number];
/** A form row on the home page. */
export type FormListItem = FormsQuery['forms'][number];
