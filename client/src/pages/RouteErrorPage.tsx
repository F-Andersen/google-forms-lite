import { isRouteErrorResponse, useRouteError } from 'react-router';
import { paths } from '../app/paths';
import { ButtonLink, PageHeader } from '../shared/ui';

const describeError = (error: unknown): string => {
  if (isRouteErrorResponse(error)) return `${error.status} ${error.statusText}`;
  if (error instanceof Error) return error.message;
  return 'Unexpected error';
};

/** Last-resort boundary for render errors inside routes. */
export const RouteErrorPage = () => {
  const error = useRouteError();
  return (
    <main style={{ maxWidth: 960, margin: '0 auto', padding: '32px 16px' }}>
      <PageHeader
        eyebrow="Application error"
        title="Something broke"
        description={describeError(error)}
        actions={
          <ButtonLink to={paths.home} reloadDocument>
            Reload app
          </ButtonLink>
        }
      />
    </main>
  );
};
