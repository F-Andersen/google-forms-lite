import type { InputHTMLAttributes, ReactNode } from 'react';
import { cx } from '../../lib/cx';
import styles from './Choice.module.css';

export type ChoiceProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'type' | 'className'> & {
  type: 'checkbox' | 'radio';
  label: ReactNode;
  /** Small uppercase variant for toolbar toggles such as "Required". */
  compact?: boolean;
  className?: string;
};

/** Native radio / checkbox with its label; keeps full keyboard and screen-reader behaviour. */
export const Choice = ({ type, label, compact, className, ...inputProps }: ChoiceProps) => (
  <label className={cx(styles.choice, compact && styles.compact, className)}>
    <input type={type} {...inputProps} />
    <span className={styles.label}>{label}</span>
  </label>
);
