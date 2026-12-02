import { hasErrors } from '@forms/shared';
import type { FormEvent } from 'react';
import { getErrorMessage } from '../../../api/apiError';
import { useCreateFormMutation } from '../../../api/formsApi';
import { useAppDispatch, useAppSelector, useAppStore } from '../../../app/hooks';
import { focusFirstInvalidField } from '../../../shared/lib/focus';
import { formBuilderActions, formBuilderSlice } from '../model/formBuilderSlice';
import { selectBuilderErrors, selectCreateFormVariables } from '../model/selectors';

/**
 * Save flow: validate locally with the shared rules -> createForm mutation -> reset the draft.
 * The created form stays in the mutation result to render the confirmation screen.
 */
export const useSaveForm = () => {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const questionCount = useAppSelector(
    (state) => formBuilderSlice.selectors.selectBuilderState(state).questions.length,
  );
  const [createForm, { data, error, isLoading, reset }] = useCreateFormMutation();

  const save = async (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    const state = store.getState();

    if (hasErrors(selectBuilderErrors(state))) {
      dispatch(formBuilderActions.saveAttempted());
      focusFirstInvalidField(event?.currentTarget);
      return;
    }

    const result = await createForm(selectCreateFormVariables(state));
    if ('data' in result) dispatch(formBuilderActions.builderReset());
  };

  return {
    save,
    isSaving: isLoading,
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
