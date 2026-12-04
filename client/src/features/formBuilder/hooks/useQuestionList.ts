import type { QuestionType } from '@forms/shared';
import { shallowEqual } from 'react-redux';
import { useAppDispatch, useAppSelector } from '../../../app/hooks';
import { useDragReorder } from '../../../shared/lib/useDragReorder';
import { formBuilderActions, formBuilderSlice } from '../model/formBuilderSlice';
import { selectVisibleBuilderErrors } from '../model/selectors';

/** Ordered question ids plus add / drag-and-drop reorder. Editors subscribe to their own question. */
export const useQuestionList = () => {
  const dispatch = useAppDispatch();
  const questionIds = useAppSelector(formBuilderSlice.selectors.selectQuestionIds, shallowEqual);
  const listError = useAppSelector(selectVisibleBuilderErrors).questions;
  const canAddQuestion = useAppSelector(formBuilderSlice.selectors.selectCanAddQuestion);

  const drag = useDragReorder((from, to) =>
    dispatch(formBuilderActions.questionMoved({ from, to })),
  );

  return {
    questionIds,
    listError,
    drag,
    canAddQuestion,
    addQuestion: (type: QuestionType) => dispatch(formBuilderActions.questionAdded(type)),
  };
};
