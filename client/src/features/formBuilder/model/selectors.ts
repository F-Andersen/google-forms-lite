import { hasErrors, validateFormInput } from '@forms/shared';
import type { FieldErrors } from '@forms/shared';
import { createSelector } from '@reduxjs/toolkit';
import { getFieldErrors } from '../../../api/apiError';
import type { RootState } from '../../../app/store';
import { isJsonEqual } from '../../../shared/lib/equal';
import { formBuilderSlice } from './formBuilderSlice';
import { draftToCreateFormVariables, pickQuestionErrors } from './mappers';
import type { DraftQuestion, QuestionFieldErrors } from './types';

const { selectBuilderState, selectLastSave } = formBuilderSlice.selectors;

export const selectCreateFormVariables = createSelector(
  [
    (state: RootState) => selectBuilderState(state).title,
    (state: RootState) => selectBuilderState(state).description,
    (state: RootState) => selectBuilderState(state).questions,
  ],
  (title, description, questions) => draftToCreateFormVariables({ title, description, questions }),
);

/** Same rules the server applies; computed from the draft on every change. */
export const selectBuilderErrors = createSelector([selectCreateFormVariables], (variables) =>
  validateFormInput(variables),
);

const NO_ERRORS: FieldErrors = {};

/**
 * Field errors from a rejected save, only while the draft is exactly what the server rejected:
 * their keys are index based, so after any edit they may point at the wrong field.
 */
const selectServerFieldErrors = createSelector(
  [selectCreateFormVariables, selectLastSave],
  (variables, lastSave): FieldErrors =>
    lastSave?.status === 'failed' && isJsonEqual(lastSave.variables, variables)
      ? getFieldErrors(lastSave.error)
      : NO_ERRORS,
);

/**
 * Errors are revealed only after the first save attempt, then update live.
 * Server field errors are a fallback: the shared rules normally catch everything first.
 */
export const selectVisibleBuilderErrors = (state: RootState): FieldErrors => {
  if (!selectBuilderState(state).showErrors) return NO_ERRORS;
  const localErrors = selectBuilderErrors(state);
  return hasErrors(localErrors) ? localErrors : selectServerFieldErrors(state);
};

export const selectQuestionById = (state: RootState, id: string): DraftQuestion | undefined =>
  selectBuilderState(state).questions.find((question) => question.id === id);

export const selectQuestionIndex = (state: RootState, id: string): number =>
  selectBuilderState(state).questions.findIndex((question) => question.id === id);

const NO_QUESTION_ERRORS: QuestionFieldErrors = { optionErrors: {} };

/** Memoized per (errors, index, question) so each editor re-renders only when its errors change. */
export const selectQuestionErrors = createSelector(
  [selectVisibleBuilderErrors, selectQuestionIndex, selectQuestionById],
  (errors, index, question): QuestionFieldErrors =>
    question ? pickQuestionErrors(errors, index, question) : NO_QUESTION_ERRORS,
);
