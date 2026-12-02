import type { HTMLAttributes, ReactNode } from 'react';
import { cx } from '../../lib/cx';
import styles from './Panel.module.css';

export type PanelProps = Omit<HTMLAttributes<HTMLElement>, 'title'> & {
  /** Document-style section number, e.g. "01". */
  index?: string;
  title?: ReactNode;
  actions?: ReactNode;
  /** Remove body padding (for tables and lists that draw their own lines). */
  flush?: boolean;
  highlighted?: boolean;
};

export const Panel = ({
  index,
  title,
  actions,
  flush,
  highlighted,
  className,
  children,
  ...rest
}: PanelProps) => (
  <section className={cx(styles.panel, highlighted && styles.highlighted, className)} {...rest}>
    {(title || actions || index) && (
      <header className={styles.header}>
        {index && <span className={styles.index}>{index}</span>}
        {title && <h2 className={styles.title}>{title}</h2>}
        {actions && <div className={styles.actions}>{actions}</div>}
      </header>
    )}
    <div className={cx(styles.body, flush && styles.flush)}>{children}</div>
  </section>
);
