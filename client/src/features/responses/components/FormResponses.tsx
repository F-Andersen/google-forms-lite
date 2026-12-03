import { NotFound } from '../../../app/NotFound';
import { paths } from '../../../app/paths';
import { formatDateTime, pluralize } from '../../../shared/lib/format';
import {
  ButtonLink,
  EmptyState,
  ErrorState,
  LoadingState,
  Metrics,
  PageHeader,
} from '../../../shared/ui';
import { useFormResponses } from '../hooks/useFormResponses';
import type { ResponsesViewMode } from '../model/responsesViewSlice';
import { QuestionSummaryPanel } from './QuestionSummaryPanel';
import { ResponseDetail } from './ResponseDetail';
import styles from './Responses.module.css';

const MODES: ReadonlyArray<{ value: ResponsesViewMode; label: string }> = [
  { value: 'summary', label: 'Summary' },
  { value: 'individual', label: 'Individual' },
];

export const FormResponses = ({ formId }: { formId: string }) => {
  const view = useFormResponses(formId);
  const { form } = view;

  if (view.isLoading) return <LoadingState label="Loading responses" />;
  if (view.isNotFound) {
    return (
      <NotFound title="Form not found" description="It may have been lost on a server restart." />
    );
  }
  if (view.errorMessage || !form) {
    return <ErrorState message={view.errorMessage ?? 'Form is unavailable'} onRetry={view.retry} />;
  }

  return (
    <>
      <PageHeader
        eyebrow="Responses"
        title={form.title}
        description={form.description}
        actions={
          <ButtonLink variant="primary" to={paths.fillForm(form.id)}>
            Open form
          </ButtonLink>
        }
      />
      <Metrics
        label="Response statistics"
        items={[
          { label: 'Responses', value: view.total },
          { label: 'Questions', value: form.questions.length },
          {
            label: 'Last response',
            value: view.lastSubmittedAt ? formatDateTime(view.lastSubmittedAt) : '—',
          },
        ]}
      />

      {view.total === 0 ? (
        <EmptyState title="No responses yet">
          <span>Share the form link or fill it in yourself to see answers here.</span>
          <ButtonLink to={paths.fillForm(form.id)}>Fill in the form</ButtonLink>
        </EmptyState>
      ) : (
        <>
          <div className={styles.toolbar}>
            <div className={styles.tabs} role="group" aria-label="View">
              {MODES.map(({ value, label }) => (
                <button
                  key={value}
                  type="button"
                  className={styles.tab}
                  aria-pressed={view.mode === value}
                  onClick={() => view.setMode(value)}
                >
                  {label}
                </button>
              ))}
            </div>
            <span className={styles.refreshing} aria-live="polite">
              {view.isRefreshing ? 'Refreshing…' : pluralize(view.total, 'response')}
            </span>
          </div>

          {view.mode === 'summary' ? (
            <div className={styles.stack}>
              {view.summaries.map((summary, index) => (
                <QuestionSummaryPanel key={summary.question.id} summary={summary} index={index} />
              ))}
            </div>
          ) : (
            view.current && <ResponseDetail response={view.current} pager={view.pager} />
          )}
        </>
      )}
    </>
  );
};
