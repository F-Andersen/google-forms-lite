import { render } from '@testing-library/react';
import type { RenderResult } from '@testing-library/react';
import { Provider } from 'react-redux';
import { RouterProvider, createMemoryRouter } from 'react-router';
import { baseApi } from '../api/baseApi';
import { routeConfig } from '../app/router';
import { makeStore } from '../app/store';
import type { AppStore } from '../app/store';

export type AppRouter = ReturnType<typeof createMemoryRouter>;

/** Renders the real route tree with a fresh store at the given URL. */
export const renderApp = (url: string): RenderResult & { store: AppStore; router: AppRouter } => {
  const store = makeStore();
  const router = createMemoryRouter(routeConfig, { initialEntries: [url] });
  const result = render(
    <Provider store={store}>
      <RouterProvider router={router} />
    </Provider>,
  );
  return { ...result, store, router };
};

/** Resolves once every mutation in flight has finished, including those started by a page since left. */
export const settleMutations = async (store: AppStore): Promise<void> => {
  await Promise.all(store.dispatch(baseApi.util.getRunningMutationsThunk()));
  // RTK Query actions notify subscribers in batches (autoBatchEnhancer); a plain action flushes them now.
  store.dispatch({ type: 'test/flushNotifications' });
};
