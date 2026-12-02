import { combineSlices, configureStore } from '@reduxjs/toolkit';
import { setupListeners } from '@reduxjs/toolkit/query';
import { baseApi } from '../api/baseApi';
import { formBuilderSlice } from '../features/formBuilder/model/formBuilderSlice';
import { formFillerSlice } from '../features/formFiller/model/formFillerSlice';
import { responsesViewSlice } from '../features/responses/model/responsesViewSlice';

/**
 * Server state (forms list, current form, responses) lives in the RTK Query cache (`api`);
 * client-only state lives in feature slices.
 */
export const rootReducer = combineSlices(
  baseApi,
  formBuilderSlice,
  formFillerSlice,
  responsesViewSlice,
);

export type RootState = ReturnType<typeof rootReducer>;

export const makeStore = (preloadedState?: Partial<RootState>) => {
  const store = configureStore({
    reducer: rootReducer,
    preloadedState,
    middleware: (getDefaultMiddleware) => getDefaultMiddleware().concat(baseApi.middleware),
  });
  setupListeners(store.dispatch);
  return store;
};

export type AppStore = ReturnType<typeof makeStore>;
export type AppDispatch = AppStore['dispatch'];
