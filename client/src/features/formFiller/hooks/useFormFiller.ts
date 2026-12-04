import { hasErrors, validateAnswers } from '@forms/shared';
import type { FieldErrors } from '@forms/shared';
import { useEffect, useMemo } from 'react';
import type { FormEvent } from 'react';
import { getErrorMessage, getFieldErrors } from '../../../api/apiError';
import { useFormQuery, useSubmitResponseMutation } from '../../../api/formsApi';
import type { FormQuestion } from '../../../api/formsApi';
import { useAppDispatch, useAppSelector, useAppStore } from '../../../app/hooks';
import { focusFirstInvalidField } from '../../../shared/lib/focus';
import { formFillerActions, formFillerSlice, selectAnswerInputs } from '../model/formFillerSlice';

const NO_QUESTIONS: readonly FormQuestion[] = [];
const NO_ERRORS: FieldErrors = {};

const { selectIsSubmitting, selectShowErrors } = formFillerSlice.selectors;

/**
 * Loads the form, keeps answers in the store, validates them with the shared rules
 * and submits them with the `submitResponse` mutation. The slice clears the answers
 * once the server accepts them.
 */
export const useFormFiller = (formId: string) => {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const formQuery = useFormQuery({ id: formId });
  const [submitResponse, submission] = useSubmitResponseMutation();
  const answers = useAppSelector(selectAnswerInputs);
  const showErrors = useAppSelector(selectShowErrors);
  const isSubmitting = useAppSelector((state) => selectIsSubmitting(state, formId));

  useEffect(() => {
    dispatch(formFillerActions.fillStarted(formId));
  }, [dispatch, formId]);

  const form = formQuery.data?.form ?? null;
  const questions = form?.questions ?? NO_QUESTIONS;

  const localErrors = useMemo(
    () => (showErrors ? validateAnswers(questions, answers) : NO_ERRORS),
    [showErrors, questions, answers],
  );
  // Server-side field errors are a fallback: the shared rules normally catch everything first.
  const errors = hasErrors(localErrors) ? localErrors : getFieldErrors(submission.error);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectIsSubmitting(store.getState(), formId)) return;

    dispatch(formFillerActions.submitAttempted());
    if (hasErrors(validateAnswers(questions, answers))) {
      focusFirstInvalidField(event.currentTarget);
      return;
    }

    void submitResponse({ formId, answers });
  };

  return {
    form,
    questions,
    errors,
    isLoading: formQuery.isLoading,
    loadError: formQuery.error ? getErrorMessage(formQuery.error, 'Could not load the form') : null,
    isNotFound: formQuery.isSuccess && !form,
    retry: () => void formQuery.refetch(),

    submit,
    isSubmitting,
    isSubmitted: submission.isSuccess,
    submitError: submission.error
      ? getErrorMessage(submission.error, 'Could not submit the form')
      : null,
    submitAnother: submission.reset,
    clear: () => dispatch(formFillerActions.answersReset()),
  };
};
