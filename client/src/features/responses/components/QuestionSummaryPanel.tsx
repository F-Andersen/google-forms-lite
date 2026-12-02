import { QUESTION_TYPE_LABELS } from '@forms/shared';
import { formatIndex, pluralize } from '../../../shared/lib/format';
import { Panel } from '../../../shared/ui';
import { formatShare } from '../model/viewModels';
import type { OptionTally, QuestionSummary } from '../model/viewModels';
import styles from './Responses.module.css';

const ChoiceTally = ({ options }: { options: readonly OptionTally[] }) => (
  <table className={styles.tally}>
    <thead>
      <tr>
        <th scope="col">Option</th>
        <th scope="col" className={styles.barCell}>
          <span className="visually-hidden">Share</span>
        </th>
        <th scope="col" className={styles.numeric}>
          Count
        </th>
        <th scope="col" className={styles.numeric}>
          %
        </th>
      </tr>
    </thead>
    <tbody>
      {options.map((option) => (
        <tr key={option.id}>
          <td className={styles.optionLabel}>{option.label}</td>
          <td className={styles.barCell} aria-hidden="true">
            <div className={styles.bar}>
              <span className={styles.barFill} style={{ width: formatShare(option.share) }} />
            </div>
          </td>
          <td className={styles.numeric}>{option.count}</td>
          <td className={styles.numeric}>{formatShare(option.share)}</td>
        </tr>
      ))}
    </tbody>
  </table>
);

const ValueList = ({ values }: { values: readonly string[] }) =>
  values.length === 0 ? (
    <p className={styles.skipped}>No answers yet</p>
  ) : (
    <ol className={styles.values}>
      {values.map((value, index) => (
        // Answers are plain strings and may repeat, so the position is part of the key.
        <li key={`${index}-${value}`}>
          <span className={styles.valueIndex}>{formatIndex(index + 1)}</span>
          <span>{value}</span>
        </li>
      ))}
    </ol>
  );

export interface QuestionSummaryPanelProps {
  summary: QuestionSummary;
  index: number;
}

export const QuestionSummaryPanel = ({ summary, index }: QuestionSummaryPanelProps) => (
  <Panel
    index={`Q${formatIndex(index + 1)}`}
    title={summary.question.title}
    actions={
      <span className={styles.meta}>
        {QUESTION_TYPE_LABELS[summary.question.type]} · {pluralize(summary.answeredCount, 'answer')}
      </span>
    }
  >
    {summary.kind === 'choice' ? (
      <ChoiceTally options={summary.options} />
    ) : (
      <ValueList values={summary.values} />
    )}
  </Panel>
);
