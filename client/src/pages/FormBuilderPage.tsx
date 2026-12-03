import { FormBuilder } from '../features/formBuilder';
import { PageHeader } from '../shared/ui';

export const FormBuilderPage = () => (
  <>
    <PageHeader
      eyebrow="Form builder"
      title="New form"
      description="Add questions, arrange them by dragging the handle or with the arrow buttons, then save. The draft is kept while you move around the app."
    />
    <FormBuilder />
  </>
);
