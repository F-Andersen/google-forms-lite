import { createBrowserRouter } from 'react-router';
import type { RouteObject } from 'react-router';
import { FormBuilderPage } from '../pages/FormBuilderPage';
import { FormFillerPage } from '../pages/FormFillerPage';
import { FormResponsesPage } from '../pages/FormResponsesPage';
import { HomePage } from '../pages/HomePage';
import { RouteErrorPage } from '../pages/RouteErrorPage';
import { AppLayout } from './AppLayout';
import { NotFound } from './NotFound';
import { routes } from './paths';

export const routeConfig: RouteObject[] = [
  {
    path: routes.home,
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [
      { index: true, element: <HomePage /> },
      { path: routes.newForm, element: <FormBuilderPage /> },
      { path: routes.fillForm, element: <FormFillerPage /> },
      { path: routes.formResponses, element: <FormResponsesPage /> },
      { path: '*', element: <NotFound /> },
    ],
  },
];

export const createAppRouter = () => createBrowserRouter(routeConfig);
