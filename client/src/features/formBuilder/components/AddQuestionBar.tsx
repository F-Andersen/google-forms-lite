import type { QuestionType } from '@forms/shared';
import { Button } from '../../../shared/ui';
import { QUESTION_TYPE_OPTIONS } from '../hooks/useQuestionEditor';
import styles from './FormBuilder.module.css';

export interface AddQuestionBarProps {
  onAdd: (type: QuestionType) => void;
}

export const AddQuestionBar = ({ onAdd }: AddQuestionBarProps) => (
  <div className={styles.addBar} role="group" aria-label="Add question">
    <span className={styles.addBarLabel}>Add question</span>
    {QUESTION_TYPE_OPTIONS.map(({ value, label }) => (
      <Button key={value} size="sm" onClick={() => onAdd(value)}>
        + {label}
      </Button>
    ))}
  </div>
);
