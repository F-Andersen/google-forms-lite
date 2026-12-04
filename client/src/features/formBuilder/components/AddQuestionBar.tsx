import { LIMITS } from '@forms/shared';
import type { QuestionType } from '@forms/shared';
import { Button } from '../../../shared/ui';
import { QUESTION_TYPE_OPTIONS } from '../hooks/useQuestionEditor';
import styles from './FormBuilder.module.css';

export interface AddQuestionBarProps {
  onAdd: (type: QuestionType) => void;
  disabled: boolean;
}

export const AddQuestionBar = ({ onAdd, disabled }: AddQuestionBarProps) => (
  <div className={styles.addBar} role="group" aria-label="Add question">
    <span className={styles.addBarLabel}>
      {disabled ? `Limit of ${LIMITS.questionsMax} questions reached` : 'Add question'}
    </span>
    {QUESTION_TYPE_OPTIONS.map(({ value, label }) => (
      <Button key={value} size="sm" disabled={disabled} onClick={() => onAdd(value)}>
        + {label}
      </Button>
    ))}
  </div>
);
