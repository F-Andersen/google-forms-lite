import { StatusMessage } from '../../../shared/ui';
import { useSaveForm } from '../hooks/useSaveForm';
import styles from './FormBuilder.module.css';
import { FormCreatedNotice } from './FormCreatedNotice';
import { FormMetaEditor } from './FormMetaEditor';
import { QuestionList } from './QuestionList';
import { SaveBar } from './SaveBar';

export const FormBuilder = () => {
  const { save, isSaving, errorMessage, createdForm, questionCount, startNew, discardDraft } =
    useSaveForm();

  if (createdForm) {
    return <FormCreatedNotice form={createdForm} onCreateAnother={startNew} />;
  }

  return (
    <form className={styles.builder} onSubmit={save} noValidate aria-label="Form builder">
      <fieldset className={styles.draftFields} disabled={isSaving}>
        <FormMetaEditor />
        <QuestionList />
      </fieldset>
      {errorMessage && <StatusMessage tone="error">{errorMessage}</StatusMessage>}
      <SaveBar questionCount={questionCount} isSaving={isSaving} onDiscard={discardDraft} />
    </form>
  );
};
