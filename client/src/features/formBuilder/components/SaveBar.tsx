import { pluralize } from '../../../shared/lib/format';
import { Button } from '../../../shared/ui';
import styles from './FormBuilder.module.css';

export interface SaveBarProps {
  questionCount: number;
  isSaving: boolean;
  onDiscard: () => void;
}

export const SaveBar = ({ questionCount, isSaving, onDiscard }: SaveBarProps) => (
  <div className={styles.saveBar}>
    <span className={styles.saveMeta}>Draft · {pluralize(questionCount, 'question')}</span>
    <div className={styles.saveActions}>
      <Button variant="ghost" onClick={onDiscard} disabled={isSaving}>
        Discard
      </Button>
      <Button type="submit" variant="primary" disabled={isSaving} aria-busy={isSaving}>
        {isSaving ? 'Saving…' : 'Save form'}
      </Button>
    </div>
  </div>
);
