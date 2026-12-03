import { QuestionType, isChoiceQuestionType } from '@forms/shared';
import { createSlice, nanoid } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { moveItem } from '../../../shared/lib/array';
import type { DraftQuestion, FormBuilderState } from './types';

export const initialFormBuilderState: FormBuilderState = {
  title: '',
  description: '',
  questions: [],
  showErrors: false,
};

const defaultOptionLabel = (position: number) => `Option ${position}`;

const findQuestion = (state: FormBuilderState, id: string): DraftQuestion | undefined =>
  state.questions.find((question) => question.id === id);

/**
 * Draft of the form being created. Ids are generated in `prepare` callbacks so reducers stay pure.
 */
export const formBuilderSlice = createSlice({
  name: 'formBuilder',
  initialState: initialFormBuilderState,
  reducers: {
    titleChanged(state, action: PayloadAction<string>) {
      state.title = action.payload;
    },
    descriptionChanged(state, action: PayloadAction<string>) {
      state.description = action.payload;
    },

    questionAdded: {
      reducer(state, action: PayloadAction<{ id: string; type: QuestionType; optionId: string }>) {
        const { id, type, optionId } = action.payload;
        state.questions.push({
          id,
          type,
          title: '',
          required: false,
          options: isChoiceQuestionType(type)
            ? [{ id: optionId, label: defaultOptionLabel(1) }]
            : [],
        });
      },
      prepare: (type: QuestionType = QuestionType.Text) => ({
        payload: { id: nanoid(), type, optionId: nanoid() },
      }),
    },
    questionRemoved(state, action: PayloadAction<string>) {
      state.questions = state.questions.filter((question) => question.id !== action.payload);
    },
    questionDuplicated: {
      reducer(state, action: PayloadAction<{ sourceId: string; id: string }>) {
        const { sourceId, id } = action.payload;
        const index = state.questions.findIndex((question) => question.id === sourceId);
        const source = state.questions[index];
        if (!source) return;
        state.questions.splice(index + 1, 0, {
          ...source,
          id,
          options: source.options.map((option, position) => ({
            ...option,
            id: `${id}-${position}`,
          })),
        });
      },
      prepare: (sourceId: string) => ({ payload: { sourceId, id: nanoid() } }),
    },
    questionMoved(state, action: PayloadAction<{ from: number; to: number }>) {
      state.questions = moveItem(state.questions, action.payload.from, action.payload.to);
    },
    questionTitleChanged(state, action: PayloadAction<{ id: string; title: string }>) {
      const question = findQuestion(state, action.payload.id);
      if (question) question.title = action.payload.title;
    },
    questionRequiredToggled(state, action: PayloadAction<string>) {
      const question = findQuestion(state, action.payload);
      if (question) question.required = !question.required;
    },
    questionTypeChanged: {
      reducer(state, action: PayloadAction<{ id: string; type: QuestionType; optionId: string }>) {
        const { id, type, optionId } = action.payload;
        const question = findQuestion(state, id);
        if (!question) return;
        question.type = type;
        if (isChoiceQuestionType(type) && question.options.length === 0) {
          question.options.push({ id: optionId, label: defaultOptionLabel(1) });
        }
      },
      prepare: (id: string, type: QuestionType) => ({ payload: { id, type, optionId: nanoid() } }),
    },

    optionAdded: {
      reducer(state, action: PayloadAction<{ questionId: string; optionId: string }>) {
        const question = findQuestion(state, action.payload.questionId);
        if (!question) return;
        question.options.push({
          id: action.payload.optionId,
          label: defaultOptionLabel(question.options.length + 1),
        });
      },
      prepare: (questionId: string) => ({ payload: { questionId, optionId: nanoid() } }),
    },
    optionLabelChanged(
      state,
      action: PayloadAction<{ questionId: string; optionId: string; label: string }>,
    ) {
      const option = findQuestion(state, action.payload.questionId)?.options.find(
        ({ id }) => id === action.payload.optionId,
      );
      if (option) option.label = action.payload.label;
    },
    optionRemoved(state, action: PayloadAction<{ questionId: string; optionId: string }>) {
      const question = findQuestion(state, action.payload.questionId);
      if (!question) return;
      question.options = question.options.filter(({ id }) => id !== action.payload.optionId);
    },

    saveAttempted(state) {
      state.showErrors = true;
    },
    builderReset() {
      return initialFormBuilderState;
    },
  },
  selectors: {
    selectBuilderState: (state) => state,
    selectQuestionIds: (state) => state.questions.map((question) => question.id),
  },
});

export const formBuilderActions = formBuilderSlice.actions;
