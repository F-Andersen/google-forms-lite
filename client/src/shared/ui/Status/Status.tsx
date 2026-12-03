import type { ReactNode } from 'react';
import { cx } from '../../lib/cx';
import { Button } from '../Button/Button';
import styles from './Status.module.css';

export type StatusTone = 'info' | 'success' | 'warning' | 'error';

const TONE_TAGS: Record<StatusTone, string> = {
  info: 'Note',
  success: 'Done',
  warning: 'Warning',
  error: 'Error',
};

export interface StatusMessageProps {
  tone?: StatusTone;
  children: ReactNode;
  actions?: ReactNode;
}

/** Inline status line. Colour is carried by text and border only. */
export const StatusMessage = ({ tone = 'info', children, actions }: StatusMessageProps) => (
  <div className={cx(styles.message, styles[tone])} role={tone === 'error' ? 'alert' : 'status'}>
    <span className={styles.tag}>{TONE_TAGS[tone]}</span>
    <span className={styles.text}>{children}</span>
    {actions}
  </div>
);

export const LoadingState = ({ label = 'Loading' }: { label?: string }) => (
  <div className={styles.state} role="status" aria-live="polite" aria-busy="true">
    <span className={styles.stateLabel}>{label}…</span>
    <span className={styles.loadingBar} aria-hidden="true" />
  </div>
);

export interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export const ErrorState = ({ message, onRetry }: ErrorStateProps) => (
  <StatusMessage
    tone="error"
    actions={
      onRetry && (
        <Button size="sm" onClick={onRetry}>
          Retry
        </Button>
      )
    }
  >
    {message}
  </StatusMessage>
);

export interface EmptyStateProps {
  title: string;
  children?: ReactNode;
}

export const EmptyState = ({ title, children }: EmptyStateProps) => (
  <div className={styles.state}>
    <span className={styles.stateLabel}>{title}</span>
    {children}
  </div>
);
