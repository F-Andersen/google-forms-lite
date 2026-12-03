import type { FormListItem } from '../../../api/formsApi';
import { paths } from '../../../app/paths';
import { formatDateTime, formatIndex } from '../../../shared/lib/format';
import { ButtonLink } from '../../../shared/ui';
import styles from './FormsTable.module.css';

export interface FormsTableProps {
  forms: readonly FormListItem[];
}

export const FormsTable = ({ forms }: FormsTableProps) => (
  <table className={styles.table}>
    <caption className="visually-hidden">All forms, newest first</caption>
    <thead>
      <tr>
        <th scope="col" className={styles.num}>
          No.
        </th>
        <th scope="col">Form</th>
        <th scope="col" className={styles.numeric}>
          Responses
        </th>
        <th scope="col">Created</th>
        <th scope="col">
          <span className="visually-hidden">Actions</span>
        </th>
      </tr>
    </thead>
    <tbody>
      {forms.map((form, index) => (
        <tr key={form.id}>
          <td className={styles.num} data-label="No.">
            {formatIndex(forms.length - index)}
          </td>
          <td className={styles.formCell}>
            <span className={styles.title}>{form.title}</span>
            {form.description && <span className={styles.description}>{form.description}</span>}
          </td>
          <td className={styles.numeric} data-label="Responses">
            {form.responseCount}
          </td>
          <td className={styles.date} data-label="Created">
            <time dateTime={form.createdAt}>{formatDateTime(form.createdAt)}</time>
          </td>
          <td className={styles.actions}>
            <ButtonLink
              size="sm"
              variant="primary"
              to={paths.fillForm(form.id)}
              aria-label={`View form: ${form.title}`}
            >
              View form
            </ButtonLink>
            <ButtonLink
              size="sm"
              to={paths.formResponses(form.id)}
              aria-label={`View responses: ${form.title}`}
            >
              Responses
            </ButtonLink>
          </td>
        </tr>
      ))}
    </tbody>
  </table>
);
