import { paths } from '../app/paths';
import { ButtonLink, PageHeader } from '../shared/ui';

export interface NotFoundPageProps {
  title?: string;
  description?: string;
}

export const NotFoundPage = ({
  title = 'Page not found',
  description = 'The address does not match any page.',
}: NotFoundPageProps) => (
  <PageHeader
    eyebrow="Error 404"
    title={title}
    description={description}
    actions={<ButtonLink to={paths.home}>Back to forms</ButtonLink>}
  />
);
