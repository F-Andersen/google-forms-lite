import { paths } from './paths';
import { ButtonLink, PageHeader } from '../shared/ui';

export interface NotFoundProps {
  title?: string;
  description?: string;
}

export const NotFound = ({
  title = 'Page not found',
  description = 'The address does not match any page.',
}: NotFoundProps) => (
  <PageHeader
    eyebrow="Error 404"
    title={title}
    description={description}
    actions={<ButtonLink to={paths.home}>Back to forms</ButtonLink>}
  />
);
