import { LIMITS, QuestionType } from '@forms/shared';
import { Button, TextField } from '../../../shared/ui';
import type { QuestionEditorModel } from '../hooks/useQuestionEditor';
import type { DraftQuestion } from '../model/types';
import styles from './FormBuilder.module.css';

export interface OptionsEditorProps {
  question: DraftQuestion;
  editor: QuestionEditorModel;
}

export const OptionsEditor = ({ question, editor }: OptionsEditorProps) => {
  const marker = question.type === QuestionType.MultipleChoice ? '( )' : '[ ]';

  return (
    <fieldset className={styles.fieldset}>
      <legend className="visually-hidden">Options</legend>
      <ol className={styles.options}>
        {question.options.map((option, position) => (
          <li key={option.id} className={styles.optionRow}>
            <span className={styles.optionMarker} aria-hidden="true">
              {marker}
            </span>
            <TextField
              label={`Option ${position + 1}`}
              hideLabel
              value={option.label}
              maxLength={LIMITS.optionLabelMax}
              error={editor.errors.optionErrors[option.id]}
              onChange={(event) => editor.setOptionLabel(option.id, event.target.value)}
            />
            <Button
              size="icon"
              variant="ghost"
              aria-label={`Remove option ${position + 1}`}
              title="Remove option"
              disabled={!editor.canRemoveOption}
              onClick={() => editor.removeOption(option.id)}
            >
              ×
            </Button>
          </li>
        ))}
      </ol>
      {editor.errors.options && (
        <p className={styles.listError} role="alert">
          {editor.errors.options}
        </p>
      )}
      <Button
        size="sm"
        variant="ghost"
        onClick={editor.addOption}
        disabled={question.options.length >= LIMITS.optionsMax}
      >
        + Add option
      </Button>
    </fieldset>
  );
};
