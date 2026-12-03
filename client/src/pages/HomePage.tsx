import { paths } from '../app/paths';
import { FormsOverview } from '../features/forms';
import { ButtonLink, PageHeader } from '../shared/ui';

export const HomePage = () => (
  <>
    <PageHeader
      eyebrow="Register"
      title="Forms"
      description="Every form created on this server. Open a form to fill it in, or review what has been submitted."
      actions={
        <ButtonLink variant="primary" to={paths.newForm}>
          + Create new form
        </ButtonLink>
      }
    />
    <FormsOverview />
  </>
);
