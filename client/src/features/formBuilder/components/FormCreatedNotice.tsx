import { paths } from '../../../app/paths';
import { Button, ButtonLink, Panel, StatusMessage } from '../../../shared/ui';
import styles from './FormBuilder.module.css';

export interface FormCreatedNoticeProps {
  form: { id: string; title: string };
  onCreateAnother: () => void;
}

export const FormCreatedNotice = ({ form, onCreateAnother }: FormCreatedNoticeProps) => (
  <Panel index="OK" title="Form saved">
    <div className={styles.created}>
      <StatusMessage tone="success">
        “{form.title}” was created and is ready to collect responses.
      </StatusMessage>
      <div className={styles.createdActions}>
        <ButtonLink variant="primary" to={paths.fillForm(form.id)}>
          Open form
        </ButtonLink>
        <ButtonLink to={paths.formResponses(form.id)}>View responses</ButtonLink>
        <ButtonLink to={paths.home}>All forms</ButtonLink>
        <Button variant="ghost" onClick={onCreateAnother}>
          Create another
        </Button>
      </div>
    </div>
  </Panel>
);
