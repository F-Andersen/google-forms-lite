import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { formFillerActions, formFillerSlice } from '../model/formFillerSlice';

/** Current value and change handlers for a single question. */
export const useAnswerField = (questionId: string) => {
  const dispatch = useAppDispatch();
  const values = useAppSelector((state) =>
    formFillerSlice.selectors.selectAnswerValues(state, questionId),
  );

  return {
    values,
    text: values[0] ?? '',
    isSelected: (optionId: string) => values.includes(optionId),
    setText: (value: string) =>
      dispatch(formFillerActions.textAnswerChanged({ questionId, value })),
    select: (optionId: string) =>
      dispatch(formFillerActions.optionSelected({ questionId, optionId })),
    toggle: (optionId: string) =>
      dispatch(formFillerActions.optionToggled({ questionId, optionId })),
    clear: () => dispatch(formFillerActions.answerCleared(questionId)),
  };
};
