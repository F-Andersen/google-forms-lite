import { useId } from 'react';
import type {
  InputHTMLAttributes,
  ReactNode,
  SelectHTMLAttributes,
  TextareaHTMLAttributes,
} from 'react';
import { cx } from '../../lib/cx';
import styles from './Field.module.css';

interface FieldShellProps {
  label: ReactNode;
  /** Visually hide the label but keep it for screen readers. */
  hideLabel?: boolean;
  required?: boolean;
  hint?: ReactNode;
  error?: string;
  className?: string;
}

/** Wires label, hint and error to the control via ids (a11y) and renders the shared layout. */
const useFieldIds = (error?: string, hint?: ReactNode) => {
  const id = useId();
  const hintId = hint ? `${id}-hint` : undefined;
  const errorId = error ? `${id}-error` : undefined;
  return {
    id,
    hintId,
    errorId,
    describedBy: [errorId, hintId].filter(Boolean).join(' ') || undefined,
  };
};

const FieldShell = ({
  id,
  hintId,
  errorId,
  label,
  hideLabel,
  required,
  hint,
  error,
  className,
  children,
}: FieldShellProps & { id: string; hintId?: string; errorId?: string; children: ReactNode }) => (
  <div className={cx(styles.field, className)}>
    <label htmlFor={id} className={cx(styles.label, hideLabel && 'visually-hidden')}>
      {label}
      {required && (
        <span className={styles.required} aria-hidden="true">
          *
        </span>
      )}
    </label>
    {children}
    {hint && !error && (
      <span id={hintId} className={styles.hint}>
        {hint}
      </span>
    )}
    {error && (
      <span id={errorId} className={styles.error} role="alert">
        {error}
      </span>
    )}
  </div>
);

export type TextFieldProps = FieldShellProps &
  Omit<InputHTMLAttributes<HTMLInputElement>, 'className'> & { large?: boolean };

export const TextField = ({
  label,
  hideLabel,
  hint,
  error,
  className,
  large,
  required,
  ...inputProps
}: TextFieldProps) => {
  const ids = useFieldIds(error, hint);
  return (
    <FieldShell {...ids} {...{ label, hideLabel, hint, error, className, required }}>
      <input
        id={ids.id}
        className={cx(styles.control, large && styles.large)}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
        aria-required={required || undefined}
        {...inputProps}
      />
    </FieldShell>
  );
};

export type TextAreaFieldProps = FieldShellProps &
  Omit<TextareaHTMLAttributes<HTMLTextAreaElement>, 'className'>;

export const TextAreaField = ({
  label,
  hideLabel,
  hint,
  error,
  className,
  required,
  ...textareaProps
}: TextAreaFieldProps) => {
  const ids = useFieldIds(error, hint);
  return (
    <FieldShell {...ids} {...{ label, hideLabel, hint, error, className, required }}>
      <textarea
        id={ids.id}
        className={styles.control}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
        aria-required={required || undefined}
        {...textareaProps}
      />
    </FieldShell>
  );
};

export interface SelectOption<TValue extends string> {
  value: TValue;
  label: string;
}

export type SelectFieldProps<TValue extends string> = FieldShellProps &
  Omit<SelectHTMLAttributes<HTMLSelectElement>, 'className' | 'value' | 'onChange'> & {
    value: TValue;
    options: readonly SelectOption<TValue>[];
    onValueChange: (value: TValue) => void;
  };

export const SelectField = <TValue extends string>({
  label,
  hideLabel,
  hint,
  error,
  className,
  required,
  options,
  value,
  onValueChange,
  ...selectProps
}: SelectFieldProps<TValue>) => {
  const ids = useFieldIds(error, hint);
  const byValue = new Map<string, TValue>(options.map((option) => [option.value, option.value]));
  return (
    <FieldShell {...ids} {...{ label, hideLabel, hint, error, className, required }}>
      <select
        id={ids.id}
        className={styles.control}
        value={value}
        onChange={(event) => {
          const next = byValue.get(event.target.value);
          if (next !== undefined) onValueChange(next);
        }}
        aria-invalid={error ? true : undefined}
        aria-describedby={ids.describedBy}
        {...selectProps}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
    </FieldShell>
  );
};
