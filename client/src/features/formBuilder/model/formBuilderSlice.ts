import { LIMITS, QuestionType, isChoiceQuestionType } from '@forms/shared';
import { createSlice, nanoid } from '@reduxjs/toolkit';
import type { PayloadAction } from '@reduxjs/toolkit';
import { formsApi } from '../../../api/formsApi';
import { moveItem } from '../../../shared/lib/array';
import type { DraftQuestion, FormBuilderState } from './types';

export const initialFormBuilderState: FormBuilderState = {
  title: '',
  description: '',
  questions: [],
  showErrors: false,
  isSaving: false,
  lastSave: null,
};

const defaultOptionLabel = (position: number) => `Option ${position}`;

const findQuestion = (state: FormBuilderState, id: string): DraftQuestion | undefined =>
  state.questions.find((question) => question.id === id);

/** Same limits the shared validator enforces; the builder never grows a draft past them. */
const canAddQuestion = (state: FormBuilderState): boolean =>
  state.questions.length < LIMITS.questionsMax;
const canAddOption = (question: DraftQuestion): boolean =>
  question.options.length < LIMITS.optionsMax;

/**
 * Draft of the form being created. Ids are generated in `prepare` callbacks so reducers stay pure.
 * The save lifecycle is tracked here rather than in the component: the draft outlives the builder
 * page, so leaving and reopening it mid-request must neither allow a second save nor keep a saved draft.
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
        if (!canAddQuestion(state)) return;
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
        if (!source || !canAddQuestion(state)) return;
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
        if (!question || !canAddOption(question)) return;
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
    /** A new visit to the builder starts without the notice or error of an earlier one. */
    builderOpened(state) {
      state.lastSave = null;
    },
    /** "Discard" and "Create another": an empty draft. */
    builderReset() {
      return initialFormBuilderState;
    },
  },
  extraReducers: (builder) => {
    const { CreateForm } = formsApi.endpoints;
    builder
      .addMatcher(CreateForm.matchPending, (state) => {
        state.isSaving = true;
        state.lastSave = null;
      })
      .addMatcher(CreateForm.matchFulfilled, (_state, { payload }) => ({
        ...initialFormBuilderState,
        lastSave: {
          status: 'created',
          form: { id: payload.createForm.id, title: payload.createForm.title },
        },
      }))
      .addMatcher(CreateForm.matchRejected, (state, action) => {
        state.isSaving = false;
        state.showErrors = true;
        state.lastSave = {
          status: 'failed',
          error: action.payload ?? action.error,
          variables: action.meta.arg.originalArgs,
        };
      });
  },
  selectors: {
    selectBuilderState: (state) => state,
    selectQuestionIds: (state) => state.questions.map((question) => question.id),
    selectQuestionCount: (state) => state.questions.length,
    selectCanAddQuestion: canAddQuestion,
    selectIsSaving: (state) => state.isSaving,
    selectLastSave: (state) => state.lastSave,
    selectCreatedForm: (state) =>
      state.lastSave?.status === 'created' ? state.lastSave.form : null,
    selectSaveError: (state) => (state.lastSave?.status === 'failed' ? state.lastSave.error : null),
  },
});

export const formBuilderActions = formBuilderSlice.actions;
