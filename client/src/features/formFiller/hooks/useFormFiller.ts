import { hasErrors, validateAnswers } from '@forms/shared';
import type { FieldErrors } from '@forms/shared';
import { useLayoutEffect, useMemo } from 'react';
import type { FormEvent } from 'react';
import { getErrorMessage } from '../../../api/apiError';
import { useFormQuery, useSubmitResponseMutation } from '../../../api/formsApi';
import type { FormQuestion } from '../../../api/formsApi';
import { useAppDispatch, useAppSelector, useAppStore } from '../../../app/hooks';
import { focusFirstInvalidField } from '../../../shared/lib/focus';
import {
  formFillerActions,
  formFillerSlice,
  selectAnswerInputs,
  selectServerFieldErrors,
} from '../model/formFillerSlice';

const NO_QUESTIONS: readonly FormQuestion[] = [];
const NO_ERRORS: FieldErrors = {};

const { selectIsSubmitted, selectIsSubmitting, selectShowErrors, selectSubmitError } =
  formFillerSlice.selectors;

/**
 * Loads the form, keeps answers in the store, validates them with the shared rules
 * and submits them with the `submitResponse` mutation. The slice clears the answers once
 * the server accepts them and keeps the outcome, so a page reopened mid-request still shows it.
 */
export const useFormFiller = (formId: string) => {
  const dispatch = useAppDispatch();
  const store = useAppStore();
  const formQuery = useFormQuery({ id: formId });
  const [submitResponse] = useSubmitResponseMutation();
  const answers = useAppSelector(selectAnswerInputs);
  const showErrors = useAppSelector(selectShowErrors);
  const isSubmitting = useAppSelector((state) => selectIsSubmitting(state, formId));
  const isSubmitted = useAppSelector(selectIsSubmitted);
  const submitError = useAppSelector(selectSubmitError);
  const serverErrors = useAppSelector(selectServerFieldErrors);

  // Layout effect: state left from another form or an earlier visit is replaced before it is painted.
  useLayoutEffect(() => {
    dispatch(formFillerActions.fillStarted(formId));
  }, [dispatch, formId]);

  const form = formQuery.data?.form ?? null;
  const questions = form?.questions ?? NO_QUESTIONS;

  const localErrors = useMemo(
    () => (showErrors ? validateAnswers(questions, answers) : NO_ERRORS),
    [showErrors, questions, answers],
  );
  // Server-side field errors are a fallback: the shared rules normally catch everything first.
  const errors = hasErrors(localErrors) ? localErrors : serverErrors;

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
    isSubmitted,
    submitError: submitError ? getErrorMessage(submitError, 'Could not submit the form') : null,
    submitAnother: () => dispatch(formFillerActions.submissionDismissed()),
    clear: () => dispatch(formFillerActions.answersReset()),
  };
};
