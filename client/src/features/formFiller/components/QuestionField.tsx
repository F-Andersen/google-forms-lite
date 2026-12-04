import { LIMITS, QuestionType } from '@forms/shared';
import { useId } from 'react';
import type { FormQuestion } from '../../../api/formsApi';
import { formatIndex } from '../../../shared/lib/format';
import { Button, Choice } from '../../../shared/ui';
import { useAnswerField } from '../hooks/useAnswerField';
import styles from './FormFiller.module.css';

export interface QuestionFieldProps {
  question: FormQuestion;
  index: number;
  error?: string;
  disabled: boolean;
}

/** One question rendered as a fieldset with the input matching its type. */
export const QuestionField = ({ question, index, error, disabled }: QuestionFieldProps) => {
  const field = useAnswerField(question.id);
  const id = useId();
  const legendId = `${id}-legend`;
  const errorId = `${id}-error`;
  const inputA11y = {
    'aria-invalid': error ? true : undefined,
    'aria-describedby': error ? errorId : undefined,
  } as const;

  const renderInput = () => {
    switch (question.type) {
      case QuestionType.Text:
        return (
          <textarea
            className={styles.textInput}
            rows={2}
            value={field.text}
            maxLength={LIMITS.textAnswerMax}
            placeholder="Your answer"
            aria-labelledby={legendId}
            aria-required={question.required || undefined}
            onChange={(event) => field.setText(event.target.value)}
            {...inputA11y}
          />
        );
      case QuestionType.Date:
        return (
          <input
            type="date"
            className={styles.dateInput}
            value={field.text}
            aria-labelledby={legendId}
            aria-required={question.required || undefined}
            onChange={(event) => field.setText(event.target.value)}
            {...inputA11y}
          />
        );
      case QuestionType.MultipleChoice:
      case QuestionType.Checkbox: {
        const isRadio = question.type === QuestionType.MultipleChoice;
        return (
          <div className={styles.choices}>
            {question.options.map((option) => (
              <Choice
                key={option.id}
                type={isRadio ? 'radio' : 'checkbox'}
                name={question.id}
                value={option.id}
                label={option.label}
                checked={field.isSelected(option.id)}
                onChange={() => (isRadio ? field.select(option.id) : field.toggle(option.id))}
                {...inputA11y}
              />
            ))}
            {isRadio && field.values.length > 0 && !question.required && (
              <Button size="sm" variant="ghost" onClick={field.clear}>
                Clear selection
              </Button>
            )}
          </div>
        );
      }
    }
  };

  return (
    <fieldset
      className={styles.question}
      data-invalid={error ? true : undefined}
      disabled={disabled}
    >
      <legend id={legendId} className={styles.legend}>
        <span className={styles.number}>{formatIndex(index + 1)}</span>
        <span className={styles.questionTitle}>
          {question.title}
          {question.required && (
            <>
              <span className={styles.required} aria-hidden="true">
                {' '}
                *
              </span>
              <span className="visually-hidden"> (required)</span>
            </>
          )}
        </span>
      </legend>
      <div className={styles.answer}>{renderInput()}</div>
      {error && (
        <p id={errorId} className={styles.error} role="alert">
          {error}
        </p>
      )}
    </fieldset>
  );
};
