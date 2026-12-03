import { normalizeAnswerValues } from '@forms/shared';
import type { AnswerInput } from '@forms/shared';
import { createSelector, createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

export interface FormFillerState {
  /** Form whose answers are being collected; switching forms starts from scratch. */
  formId: string | null;
  /** Raw values per question id (text as typed, option ids for choices). */
  values: Record<string, string[]>;
  /** Validation errors are shown only after the first submit attempt. */
  showErrors: boolean;
}

export const initialFormFillerState: FormFillerState = {
  formId: null,
  values: {},
  showErrors: false,
};

interface OptionPayload {
  questionId: string;
  optionId: string;
}

const EMPTY_VALUES: readonly string[] = [];

export const formFillerSlice = createSlice({
  name: 'formFiller',
  initialState: initialFormFillerState,
  reducers: {
    fillStarted(state, action: PayloadAction<string>) {
      if (state.formId === action.payload) return state;
      return { ...initialFormFillerState, formId: action.payload };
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
    /** Clears answers but stays on the same form (after submit or "Clear form"). */
    answersReset(state) {
      return { ...initialFormFillerState, formId: state.formId };
    },
  },
  selectors: {
    selectFillerValues: (state) => state.values,
    selectShowErrors: (state) => state.showErrors,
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
