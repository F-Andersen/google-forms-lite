import { hasErrors } from '@forms/shared';
import { useLayoutEffect } from 'react';
import type { FormEvent } from 'react';
import { getErrorMessage } from '../../../api/apiError';
import { useCreateFormMutation } from '../../../api/formsApi';
import { useAppDispatch, useAppSelector, useAppStore } from '../../../app/hooks';
import { focusFirstInvalidField } from '../../../shared/lib/focus';
import { formBuilderActions, formBuilderSlice } from '../model/formBuilderSlice';
import { selectBuilderErrors, selectCreateFormVariables } from '../model/selectors';

const { selectCreatedForm, selectIsSaving, selectQuestionCount, selectSaveError } =
  formBuilderSlice.selectors;

/**
 * Save flow: validate locally with the shared rules -> createForm mutation.
 * The outcome (created form or error) is kept in the slice, so a builder reopened while
 * the request is in flight still shows the confirmation or the error when it ends.
 */
export const useSaveForm = () => {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const questionCount = useAppSelector(selectQuestionCount);
  const isSaving = useAppSelector(selectIsSaving);
  const createdForm = useAppSelector(selectCreatedForm);
  const saveError = useAppSelector(selectSaveError);
  const [createForm] = useCreateFormMutation();

  // Layout effect: a notice left over from an earlier visit is cleared before it is painted.
  useLayoutEffect(() => {
    dispatch(formBuilderActions.builderOpened());
  }, [dispatch]);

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

  const reset = () => dispatch(formBuilderActions.builderReset());

  return {
    save,
    isSaving,
    errorMessage: saveError ? getErrorMessage(saveError, 'Could not save the form') : null,
    createdForm,
    questionCount,
    /** Back to an empty builder after a successful save. */
    startNew: reset,
    discardDraft: reset,
  };
};
