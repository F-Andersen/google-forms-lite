import { useFormIdParam } from '../app/useFormIdParam';
import { FormResponses } from '../features/responses';

export const FormResponsesPage = () => {
  const formId = useFormIdParam();
  return <FormResponses key={formId} formId={formId} />;
};
