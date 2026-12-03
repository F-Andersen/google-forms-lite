import { createSlice } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';

export type ResponsesViewMode = 'summary' | 'individual';

export interface ResponsesViewState {
  formId: string | null;
  mode: ResponsesViewMode;
  /** Index of the response shown in the "individual" mode. */
  selectedIndex: number;
}

export const initialResponsesViewState: ResponsesViewState = {
  formId: null,
  mode: 'summary',
  selectedIndex: 0,
};

/** UI state of the responses page; the responses themselves live in the RTK Query cache. */
export const responsesViewSlice = createSlice({
  name: 'responsesView',
  initialState: initialResponsesViewState,
  reducers: {
    viewOpened(state, action: PayloadAction<string>) {
      if (state.formId !== action.payload) {
        state.formId = action.payload;
        state.selectedIndex = 0;
      }
    },
    modeChanged(state, action: PayloadAction<ResponsesViewMode>) {
      state.mode = action.payload;
    },
    responseSelected(state, action: PayloadAction<number>) {
      state.selectedIndex = Math.max(0, action.payload);
    },
  },
  selectors: {
    selectResponsesView: (state) => state,
  },
});

export const responsesViewActions = responsesViewSlice.actions;
