import type { ReactNode } from 'react';
import styles from './Metrics.module.css';

export interface Metric {
  label: string;
  value: ReactNode;
}

/** Key figures in one row separated by vertical rules (no cards). */
export const Metrics = ({ items, label }: { items: readonly Metric[]; label: string }) => (
  <dl className={styles.metrics} aria-label={label}>
    {items.map((item) => (
      <div key={item.label} className={styles.metric}>
        <dt className={styles.label}>{item.label}</dt>
        <dd className={styles.value}>{item.value}</dd>
      </div>
    ))}
  </dl>
);
