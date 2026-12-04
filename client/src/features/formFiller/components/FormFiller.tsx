import { paths } from '../../../app/paths';
import { pluralize } from '../../../shared/lib/format';
import {
  Button,
  ButtonLink,
  ErrorState,
  LoadingState,
  PageHeader,
  Panel,
  StatusMessage,
} from '../../../shared/ui';
import { NotFound } from '../../../app/NotFound';
import { useFormFiller } from '../hooks/useFormFiller';
import styles from './FormFiller.module.css';
import { QuestionField } from './QuestionField';

export const FormFiller = ({ formId }: { formId: string }) => {
  const filler = useFormFiller(formId);
  const { form } = filler;

  if (filler.isLoading) return <LoadingState label="Loading form" />;
  if (filler.loadError) return <ErrorState message={filler.loadError} onRetry={filler.retry} />;
  if (filler.isNotFound || !form) {
    return (
      <NotFound title="Form not found" description="It may have been lost on a server restart." />
    );
  }

  const header = (
    <PageHeader
      eyebrow={`Form · ${pluralize(form.questions.length, 'question')}`}
      title={form.title}
      description={form.description}
      actions={<ButtonLink to={paths.formResponses(form.id)}>Responses</ButtonLink>}
    />
  );

  if (filler.isSubmitted) {
    return (
      <>
        {header}
        <Panel index="OK" title="Response recorded">
          <div className={styles.done}>
            <StatusMessage tone="success">Form submitted successfully. Thank you!</StatusMessage>
            <div className={styles.submitActions}>
              <Button variant="primary" onClick={filler.submitAnother}>
                Submit another response
              </Button>
              <ButtonLink to={paths.formResponses(form.id)}>View responses</ButtonLink>
              <ButtonLink to={paths.home}>All forms</ButtonLink>
            </div>
          </div>
        </Panel>
      </>
    );
  }

  return (
    <>
      {header}
      <form className={styles.form} onSubmit={filler.submit} noValidate aria-label={form.title}>
        {form.questions.some((question) => question.required) && (
          <p className={styles.requiredNote}>* Required question</p>
        )}
        <div className={styles.questions}>
          {form.questions.map((question, index) => (
            <QuestionField
              key={question.id}
              question={question}
              index={index}
              error={filler.errors[question.id]}
              disabled={filler.isSubmitting}
            />
          ))}
        </div>
        {filler.submitError && <StatusMessage tone="error">{filler.submitError}</StatusMessage>}
        <div className={styles.submitBar}>
          <Button variant="ghost" onClick={filler.clear} disabled={filler.isSubmitting}>
            Clear form
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={filler.isSubmitting}
            aria-busy={filler.isSubmitting}
          >
            {filler.isSubmitting ? 'Submitting…' : 'Submit'}
          </Button>
        </div>
      </form>
    </>
  );
};
