import { createBrowserRouter } from 'react-router';
import type { RouteObject } from 'react-router';
import { NotFoundPage } from '../pages/NotFoundPage';
import { RouteErrorPage } from '../pages/RouteErrorPage';
import { AppLayout } from './AppLayout';
import { routes } from './paths';

export const routeConfig: RouteObject[] = [
  {
    path: routes.home,
    element: <AppLayout />,
    errorElement: <RouteErrorPage />,
    children: [{ path: '*', element: <NotFoundPage /> }],
  },
];

export const createAppRouter = () => createBrowserRouter(routeConfig);
