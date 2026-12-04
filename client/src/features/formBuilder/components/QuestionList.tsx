import { cx } from '../../../shared/lib/cx';
import { EmptyState } from '../../../shared/ui';
import { useQuestionList } from '../hooks/useQuestionList';
import { AddQuestionBar } from './AddQuestionBar';
import styles from './FormBuilder.module.css';
import { QuestionEditor } from './QuestionEditor';

export const QuestionList = () => {
  const { questionIds, listError, drag, canAddQuestion, addQuestion } = useQuestionList();

  return (
    <>
      {questionIds.length === 0 ? (
        <EmptyState title="No questions yet">
          <span>Add the first question using the buttons below.</span>
        </EmptyState>
      ) : (
        <ol className={styles.list} aria-label="Questions">
          {questionIds.map((id, index) => (
            <li
              key={id}
              className={cx(
                styles.listItem,
                drag.dragIndex === index && styles.dragging,
                drag.overIndex === index && drag.dragIndex !== index && styles.dropTarget,
              )}
              {...drag.getItemProps(index)}
            >
              <QuestionEditor id={id} handleProps={drag.getHandleProps(index)} />
            </li>
          ))}
        </ol>
      )}
      {listError && (
        <p className={styles.listError} role="alert">
          {listError}
        </p>
      )}
      <AddQuestionBar onAdd={addQuestion} disabled={!canAddQuestion} />
    </>
  );
};
