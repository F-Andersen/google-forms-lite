import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { formBuilderActions, formBuilderSlice } from '../model/formBuilderSlice';
import { selectVisibleBuilderErrors } from '../model/selectors';

/** Title and description of the draft form. */
export const useFormMeta = () => {
  const dispatch = useAppDispatch();
  const { title, description } = useAppSelector(formBuilderSlice.selectors.selectBuilderState);
  const errors = useAppSelector(selectVisibleBuilderErrors);

  return {
    title,
    description,
    errors: { title: errors.title, description: errors.description },
    setTitle: (value: string) => dispatch(formBuilderActions.titleChanged(value)),
    setDescription: (value: string) => dispatch(formBuilderActions.descriptionChanged(value)),
  };
};
