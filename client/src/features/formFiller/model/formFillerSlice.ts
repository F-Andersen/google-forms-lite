import { normalizeAnswerValues } from '@forms/shared';
import type { AnswerInput } from '@forms/shared';
import { createSelector, createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { formsApi } from '../../../api/formsApi';

export interface FormFillerState {
  /** Form whose answers are being collected; switching forms starts from scratch. */
  formId: string | null;
  /** Raw values per question id (text as typed, option ids for choices). */
  values: Record<string, string[]>;
  /** Validation errors are shown only after the first submit attempt. */
  showErrors: boolean;
  /** Forms with a submission in flight, including forms whose page has closed. */
  pendingFormIds: string[];
}

export const initialFormFillerState: FormFillerState = {
  formId: null,
  values: {},
  showErrors: false,
  pendingFormIds: [],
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
    fillStarted(state, action: PayloadAction<string>) {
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
    answersReset: clearAnswers,
  },
  extraReducers: (builder) => {
    const { SubmitResponse } = formsApi.endpoints;
    builder
      .addMatcher(SubmitResponse.matchPending, (state, { meta }) => {
        state.pendingFormIds.push(meta.arg.originalArgs.formId);
      })
      .addMatcher(SubmitResponse.matchFulfilled, (state, { meta }) => {
        const { formId } = meta.arg.originalArgs;
        finishSubmission(state, formId);
        if (formId === state.formId) clearAnswers(state);
      })
      .addMatcher(SubmitResponse.matchRejected, (state, { meta }) => {
        finishSubmission(state, meta.arg.originalArgs.formId);
      });
  },
  selectors: {
    selectFillerValues: (state) => state.values,
    selectShowErrors: (state) => state.showErrors,
    selectIsSubmitting: (state, formId: string) => state.pendingFormIds.includes(formId),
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
