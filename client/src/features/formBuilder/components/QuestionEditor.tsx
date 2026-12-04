import { LIMITS, QuestionType } from '@forms/shared';
import type { HTMLAttributes } from 'react';
import { formatIndex } from '../../../shared/lib/format';
import { Button, Choice, Panel, SelectField, TextField } from '../../../shared/ui';
import { QUESTION_TYPE_OPTIONS, useQuestionEditor } from '../hooks/useQuestionEditor';
import styles from './FormBuilder.module.css';
import { OptionsEditor } from './OptionsEditor';

const ANSWER_PREVIEW: Partial<Record<QuestionType, string>> = {
  [QuestionType.Text]: 'Short answer text',
  [QuestionType.Date]: 'Respondent picks a date · DD / MM / YYYY',
};

export interface QuestionEditorProps {
  id: string;
  handleProps: HTMLAttributes<HTMLElement>;
}

export const QuestionEditor = ({ id, handleProps }: QuestionEditorProps) => {
  const editor = useQuestionEditor(id);
  const { question, index } = editor;
  if (!question) return null;

  const number = formatIndex(index + 1);

  return (
    <Panel
      index={`Q${number}`}
      aria-label={`Question ${index + 1}`}
      title={<span className="visually-hidden">Question {index + 1}</span>}
      actions={
        <>
          <span
            className={styles.handle}
            title="Drag to reorder"
            aria-hidden="true"
            {...handleProps}
          >
            ⋮⋮
          </span>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Move question ${index + 1} up`}
            title="Move up"
            disabled={!editor.canMoveUp}
            onClick={editor.moveUp}
          >
            ↑
          </Button>
          <Button
            size="icon"
            variant="ghost"
            aria-label={`Move question ${index + 1} down`}
            title="Move down"
            disabled={!editor.canMoveDown}
            onClick={editor.moveDown}
          >
            ↓
          </Button>
        </>
      }
    >
      <div className={styles.questionBody}>
        <div className={styles.questionHead}>
          <TextField
            label="Question"
            required
            value={question.title}
            maxLength={LIMITS.questionTitleMax}
            placeholder="Question title"
            error={editor.errors.title}
            onChange={(event) => editor.setTitle(event.target.value)}
          />
          <SelectField
            label="Answer type"
            value={question.type}
            options={QUESTION_TYPE_OPTIONS}
            onValueChange={editor.setType}
          />
        </div>

        {editor.isChoice ? (
          <OptionsEditor question={question} editor={editor} />
        ) : (
          <p className={styles.preview} aria-hidden="true">
            {ANSWER_PREVIEW[question.type]}
          </p>
        )}

        <div className={styles.questionFooter}>
          <Choice
            type="checkbox"
            compact
            label="Required"
            checked={question.required}
            onChange={editor.toggleRequired}
          />
          <div className={styles.footerActions}>
            <Button
              size="sm"
              variant="ghost"
              disabled={!editor.canDuplicate}
              onClick={editor.duplicate}
            >
              Duplicate
            </Button>
            <Button size="sm" variant="danger" onClick={editor.remove}>
              Delete
            </Button>
          </div>
        </div>
      </div>
    </Panel>
  );
};
