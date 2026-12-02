import { formatDateTime, formatIndex } from '../../../shared/lib/format';
import { Button, Panel } from '../../../shared/ui';
import type { PagerModel } from '../hooks/useFormResponses';
import type { AnswerView, ResponseView } from '../model/viewModels';
import styles from './Responses.module.css';

const AnswerValue = ({ values }: Pick<AnswerView, 'values'>) => {
  if (values.length === 0) return <span className={styles.skipped}>— no answer</span>;
  if (values.length === 1) return <>{values[0]}</>;
  return (
    <ul className={styles.answerList}>
      {values.map((value) => (
        <li key={value}>{value}</li>
      ))}
    </ul>
  );
};

export interface ResponseDetailProps {
  response: ResponseView;
  pager: PagerModel;
}

export const ResponseDetail = ({ response, pager }: ResponseDetailProps) => (
  <Panel
    index={`R${formatIndex(pager.index + 1)}`}
    title={
      <>
        Submitted{' '}
        <time dateTime={response.submittedAt}>{formatDateTime(response.submittedAt)}</time>
      </>
    }
    actions={
      <nav className={styles.pager} aria-label="Responses">
        <Button
          size="icon"
          onClick={pager.prev}
          disabled={!pager.canPrev}
          aria-label="Previous response"
        >
          ‹
        </Button>
        <span className={styles.pagerLabel} aria-live="polite">
          {formatIndex(pager.index + 1)} / {formatIndex(pager.total)}
        </span>
        <Button
          size="icon"
          onClick={pager.next}
          disabled={!pager.canNext}
          aria-label="Next response"
        >
          ›
        </Button>
      </nav>
    }
  >
    <dl className={styles.answers}>
      {response.answers.map(({ question, values }, index) => (
        <div key={question.id} className={styles.answerRow}>
          <dt className={styles.answerQuestion}>
            <span className={styles.valueIndex}>{formatIndex(index + 1)}</span>
            {question.title}
          </dt>
          <dd className={styles.answerValue}>
            <AnswerValue values={values} />
          </dd>
        </div>
      ))}
    </dl>
  </Panel>
);
