import { paths } from '../../../app/paths';
import { ButtonLink, EmptyState, ErrorState, LoadingState, Metrics } from '../../../shared/ui';
import { useFormsOverview } from '../hooks/useFormsOverview';
import { FormsTable } from './FormsTable';

export const FormsOverview = () => {
  const { forms, totals, isLoading, errorMessage, retry } = useFormsOverview();

  if (isLoading) return <LoadingState label="Loading forms" />;
  if (errorMessage) return <ErrorState message={errorMessage} onRetry={retry} />;
  if (forms.length === 0) {
    return (
      <EmptyState title="No forms yet">
        <span>Create the first form to start collecting responses.</span>
        <ButtonLink variant="primary" to={paths.newForm}>
          Create new form
        </ButtonLink>
      </EmptyState>
    );
  }

  return (
    <>
      <Metrics
        label="Totals"
        items={[
          { label: 'Forms', value: totals.forms },
          { label: 'Responses', value: totals.responses },
        ]}
      />
      <FormsTable forms={forms} />
    </>
  );
};
