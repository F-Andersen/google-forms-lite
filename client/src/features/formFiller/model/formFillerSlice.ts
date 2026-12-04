import { normalizeAnswerValues } from '@forms/shared';
import type { AnswerInput, FieldErrors } from '@forms/shared';
import { createSelector, createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { getFieldErrors } from '../../../api/apiError';
import type { QueryError } from '../../../api/apiError';
import { formsApi } from '../../../api/formsApi';
import type { SubmitResponseMutationVariables } from '../../../api/formsApi';
import { isJsonEqual } from '../../../shared/lib/equal';

export type SubmissionOutcome =
  | { status: 'submitted' }
  /** `answers` are exactly what the server rejected, to tell whether its field errors still apply. */
  | { status: 'failed'; error: QueryError; answers: SubmitResponseMutationVariables['answers'] };

export interface FormFillerState {
  /** Form whose answers are being collected; switching forms starts from scratch. */
  formId: string | null;
  /** Raw values per question id (text as typed, option ids for choices). */
  values: Record<string, string[]>;
  /** Validation errors are shown only after the first submit attempt. */
  showErrors: boolean;
  /** Forms with a submission in flight, including forms whose page has closed. */
  pendingFormIds: string[];
  /** How the last submission for `formId` ended during this visit; survives leaving the page mid-request. */
  lastSubmission: SubmissionOutcome | null;
}

export const initialFormFillerState: FormFillerState = {
  formId: null,
  values: {},
  showErrors: false,
  pendingFormIds: [],
  lastSubmission: null,
};

interface OptionPayload {
  questionId: string;
  optionId: string;
}

const EMPTY_VALUES: readonly string[] = [];

const clearAnswers = (state: FormFillerState): void => {
  state.values = {};
  state.showErrors = false;
};

const finishSubmission = (state: FormFillerState, formId: string): void => {
  state.pendingFormIds = state.pendingFormIds.filter((id) => id !== formId);
};

/**
 * Answers being collected for one form. The submission lifecycle is tracked here, keyed by form id,
 * because answers outlive the page: reopening it mid-request must not allow a second submission,
 * and a request that completes after the user moved on to another form must not clear that form.
 */
export const formFillerSlice = createSlice({
  name: 'formFiller',
  initialState: initialFormFillerState,
  reducers: {
    /** A new visit: keeps the answers of the same form, but not the outcome of an earlier visit. */
    fillStarted(state, action: PayloadAction<string>) {
      state.lastSubmission = null;
      if (state.formId === action.payload) return;
      state.formId = action.payload;
      clearAnswers(state);
    },
    textAnswerChanged(state, action: PayloadAction<{ questionId: string; value: string }>) {
      state.values[action.payload.questionId] = [action.payload.value];
    },
    optionSelected(state, action: PayloadAction<OptionPayload>) {
      state.values[action.payload.questionId] = [action.payload.optionId];
    },
    optionToggled(state, action: PayloadAction<OptionPayload>) {
      const { questionId, optionId } = action.payload;
      const current = state.values[questionId] ?? [];
      state.values[questionId] = current.includes(optionId)
        ? current.filter((id) => id !== optionId)
        : [...current, optionId];
    },
    answerCleared(state, action: PayloadAction<string>) {
      state.values[action.payload] = [];
    },
    submitAttempted(state) {
      state.showErrors = true;
    },
    /** "Clear form": clears answers but stays on the same form. */
    answersReset(state) {
      clearAnswers(state);
      state.lastSubmission = null;
    },
    /** "Submit another response": back from the confirmation to an empty form. */
    submissionDismissed(state) {
      state.lastSubmission = null;
    },
  },
  extraReducers: (builder) => {
    const { SubmitResponse } = formsApi.endpoints;
    builder
      .addMatcher(SubmitResponse.matchPending, (state, { meta }) => {
        const { formId } = meta.arg.originalArgs;
        state.pendingFormIds.push(formId);
        if (formId === state.formId) state.lastSubmission = null;
      })
      .addMatcher(SubmitResponse.matchFulfilled, (state, { meta }) => {
        const { formId } = meta.arg.originalArgs;
        finishSubmission(state, formId);
        if (formId !== state.formId) return;
        clearAnswers(state);
        state.lastSubmission = { status: 'submitted' };
      })
      .addMatcher(SubmitResponse.matchRejected, (state, action) => {
        const { formId, answers } = action.meta.arg.originalArgs;
        finishSubmission(state, formId);
        if (formId !== state.formId) return;
        state.lastSubmission = { status: 'failed', error: action.payload ?? action.error, answers };
      });
  },
  selectors: {
    selectFillerValues: (state) => state.values,
    selectShowErrors: (state) => state.showErrors,
    selectIsSubmitting: (state, formId: string) => state.pendingFormIds.includes(formId),
    selectLastSubmission: (state) => state.lastSubmission,
    selectIsSubmitted: (state) => state.lastSubmission?.status === 'submitted',
    selectSubmitError: (state) =>
      state.lastSubmission?.status === 'failed' ? state.lastSubmission.error : null,
    selectAnswerValues: (state, questionId: string): readonly string[] =>
      state.values[questionId] ?? EMPTY_VALUES,
  },
});

export const formFillerActions = formFillerSlice.actions;

/** Submission payload: normalized, empty answers dropped (same normalization as the server). */
export const selectAnswerInputs = createSelector(
  [formFillerSlice.selectors.selectFillerValues],
  (values): AnswerInput[] =>
    Object.entries(values)
      .map(([questionId, raw]) => ({ questionId, values: normalizeAnswerValues(raw) }))
      .filter((answer) => answer.values.length > 0),
);

const NO_ERRORS: FieldErrors = {};

/** Field errors from a rejected submission, only while the answers are exactly what the server rejected. */
export const selectServerFieldErrors = createSelector(
  [selectAnswerInputs, formFillerSlice.selectors.selectLastSubmission],
  (answers, lastSubmission): FieldErrors =>
    lastSubmission?.status === 'failed' && isJsonEqual(lastSubmission.answers, answers)
      ? getFieldErrors(lastSubmission.error)
      : NO_ERRORS,
);
