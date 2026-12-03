import { LIMITS } from '@forms/shared';
import { Panel, TextAreaField, TextField } from '../../../shared/ui';
import { useFormMeta } from '../hooks/useFormMeta';
import styles from './FormBuilder.module.css';

export const FormMetaEditor = () => {
  const { title, description, errors, setTitle, setDescription } = useFormMeta();

  return (
    <Panel index="01" title="Form details">
      <div className={styles.metaFields}>
        <TextField
          label="Form title"
          required
          large
          value={title}
          maxLength={LIMITS.formTitleMax}
          placeholder="Untitled form"
          error={errors.title}
          onChange={(event) => setTitle(event.target.value)}
        />
        <TextAreaField
          label="Description"
          value={description}
          maxLength={LIMITS.formDescriptionMax}
          placeholder="What is this form about? (optional)"
          error={errors.description}
          onChange={(event) => setDescription(event.target.value)}
        />
      </div>
    </Panel>
  );
};
