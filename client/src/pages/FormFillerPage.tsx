import { useFormIdParam } from '../app/useFormIdParam';
import { FormFiller } from '../features/formFiller';

export const FormFillerPage = () => {
  const formId = useFormIdParam();
  // key: a different form gets a fresh component (and mutation) state.
  return <FormFiller key={formId} formId={formId} />;
};
