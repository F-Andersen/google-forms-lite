import { LIMITS, QUESTION_TYPES, QUESTION_TYPE_LABELS, isChoiceQuestionType } from '@forms/shared';
import type { QuestionType } from '@forms/shared';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import type { SelectOption } from '../../../shared/ui';
import { formBuilderActions, formBuilderSlice } from '../model/formBuilderSlice';
import { selectQuestionById, selectQuestionErrors, selectQuestionIndex } from '../model/selectors';

export const QUESTION_TYPE_OPTIONS: readonly SelectOption<QuestionType>[] = QUESTION_TYPES.map(
  (type) => ({ value: type, label: QUESTION_TYPE_LABELS[type] }),
);

/** Everything a single question editor needs: its data, errors, position and bound actions. */
export const useQuestionEditor = (id: string) => {
  const dispatch = useAppDispatch();
  const question = useAppSelector((state) => selectQuestionById(state, id));
  const index = useAppSelector((state) => selectQuestionIndex(state, id));
  const total = useAppSelector(formBuilderSlice.selectors.selectQuestionCount);
  const canDuplicate = useAppSelector(formBuilderSlice.selectors.selectCanAddQuestion);
  const errors = useAppSelector((state) => selectQuestionErrors(state, id));
  const a = formBuilderActions;

  return {
    question,
    index,
    errors,
    isChoice: question ? isChoiceQuestionType(question.type) : false,
    canMoveUp: index > 0,
    canMoveDown: index < total - 1,
    canDuplicate,
    canAddOption: (question?.options.length ?? 0) < LIMITS.optionsMax,
    canRemoveOption: (question?.options.length ?? 0) > 1,

    setTitle: (title: string) => dispatch(a.questionTitleChanged({ id, title })),
    setType: (type: QuestionType) => dispatch(a.questionTypeChanged(id, type)),
    toggleRequired: () => dispatch(a.questionRequiredToggled(id)),
    duplicate: () => dispatch(a.questionDuplicated(id)),
    remove: () => dispatch(a.questionRemoved(id)),
    moveUp: () => dispatch(a.questionMoved({ from: index, to: index - 1 })),
    moveDown: () => dispatch(a.questionMoved({ from: index, to: index + 1 })),

    addOption: () => dispatch(a.optionAdded(id)),
    setOptionLabel: (optionId: string, label: string) =>
      dispatch(a.optionLabelChanged({ questionId: id, optionId, label })),
    removeOption: (optionId: string) => dispatch(a.optionRemoved({ questionId: id, optionId })),
  };
};

export type QuestionEditorModel = ReturnType<typeof useQuestionEditor>;
