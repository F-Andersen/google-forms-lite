import { hasErrors } from '@forms/shared';
import type { FormEvent } from 'react';
import { getErrorMessage } from '../../../api/apiError';
import { useCreateFormMutation } from '../../../api/formsApi';
import { useAppDispatch, useAppSelector, useAppStore } from '../../../app/hooks';
import { focusFirstInvalidField } from '../../../shared/lib/focus';
import { formBuilderActions, formBuilderSlice } from '../model/formBuilderSlice';
import { selectBuilderErrors, selectCreateFormVariables } from '../model/selectors';

const { selectIsSaving, selectQuestionCount } = formBuilderSlice.selectors;

/**
 * Save flow: validate locally with the shared rules -> createForm mutation.
 * The slice clears the draft once the server accepts it; the created form stays in the
 * mutation result to render the confirmation screen.
 */
export const useSaveForm = () => {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const questionCount = useAppSelector(selectQuestionCount);
  const isSaving = useAppSelector(selectIsSaving);
  const [createForm, { data, error, reset }] = useCreateFormMutation();

  const save = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const state = store.getState();
    if (selectIsSaving(state)) return;

    if (hasErrors(selectBuilderErrors(state))) {
      dispatch(formBuilderActions.saveAttempted());
      focusFirstInvalidField(event?.currentTarget);
      return;
    }

    void createForm(selectCreateFormVariables(state));
  };

  return {
    save,
    isSaving,
    errorMessage: error ? getErrorMessage(error, 'Could not save the form') : null,
    createdForm: data?.createForm ?? null,
    questionCount,
    /** Back to an empty builder after a successful save. */
    startNew: reset,
    discardDraft: () => {
      dispatch(formBuilderActions.builderReset());
      reset();
    },
  };
};
