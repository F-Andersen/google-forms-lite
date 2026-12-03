import { validateFormInput } from '@forms/shared';
import type { FieldErrors } from '@forms/shared';
import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '../../../app/store';
import { formBuilderSlice } from './formBuilderSlice';
import { draftToCreateFormVariables, pickQuestionErrors } from './mappers';
import type { DraftQuestion, QuestionFieldErrors } from './types';

const { selectBuilderState } = formBuilderSlice.selectors;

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

/** Errors are revealed only after the first save attempt, then update live. */
export const selectVisibleBuilderErrors = (state: RootState): FieldErrors =>
  selectBuilderState(state).showErrors ? selectBuilderErrors(state) : NO_ERRORS;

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
