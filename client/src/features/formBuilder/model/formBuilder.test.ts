import { LIMITS, QuestionType } from '@forms/shared';
import { describe, expect, it } from 'vitest';
import { makeStore } from '../../../app/store';
import { formBuilderActions as actions, formBuilderSlice } from './formBuilderSlice';
import {
  selectBuilderErrors,
  selectCreateFormVariables,
  selectVisibleBuilderErrors,
} from './selectors';

const setup = () => {
  const store = makeStore();
  const builder = () => store.getState().formBuilder;
  return { store, builder };
};

describe('formBuilder slice', () => {
  it('adds questions with a default option for choice types', () => {
    const { store, builder } = setup();
    store.dispatch(actions.questionAdded(QuestionType.Text));
    store.dispatch(actions.questionAdded(QuestionType.Checkbox));

    const [text, checkbox] = builder().questions;
    expect(text).toMatchObject({ type: QuestionType.Text, options: [] });
    expect(checkbox?.options.map((option) => option.label)).toEqual(['Option 1']);
    expect(text?.id).not.toBe(checkbox?.id);
  });

  it('keeps options when switching away from a choice type and back', () => {
    const { store, builder } = setup();
    store.dispatch(actions.questionAdded(QuestionType.MultipleChoice));
    const id = builder().questions[0]?.id ?? '';
    store.dispatch(actions.optionAdded(id));
    store.dispatch(actions.questionTypeChanged(id, QuestionType.Date));
    store.dispatch(actions.questionTypeChanged(id, QuestionType.Checkbox));

    expect(builder().questions[0]?.options.map((option) => option.label)).toEqual([
      'Option 1',
      'Option 2',
    ]);
  });

  it('reorders, duplicates and removes questions', () => {
    const { store, builder } = setup();
    store.dispatch(actions.questionAdded(QuestionType.Text));
    store.dispatch(actions.questionAdded(QuestionType.Date));
    const [first, second] = builder().questions.map((question) => question.id);

    store.dispatch(actions.questionMoved({ from: 0, to: 1 }));
    expect(builder().questions.map((question) => question.id)).toEqual([second, first]);

    store.dispatch(actions.questionDuplicated(second ?? ''));
    expect(builder().questions).toHaveLength(3);
    expect(builder().questions[1]?.type).toBe(QuestionType.Date);

    store.dispatch(actions.questionRemoved(first ?? ''));
    expect(builder().questions.map((question) => question.type)).toEqual([
      QuestionType.Date,
      QuestionType.Date,
    ]);
  });

  it('never grows the draft past the shared question and option limits', () => {
    const { store, builder } = setup();
    for (let i = 0; i < LIMITS.questionsMax; i += 1) {
      store.dispatch(actions.questionAdded(QuestionType.Checkbox));
    }
    const first = builder().questions[0]?.id ?? '';
    store.dispatch(actions.questionAdded(QuestionType.Text));
    store.dispatch(actions.questionDuplicated(first));

    expect(builder().questions).toHaveLength(LIMITS.questionsMax);
    expect(formBuilderSlice.selectors.selectCanAddQuestion(store.getState())).toBe(false);

    for (let i = 0; i < LIMITS.optionsMax; i += 1) store.dispatch(actions.optionAdded(first));
    expect(builder().questions[0]?.options).toHaveLength(LIMITS.optionsMax);
  });

  it('maps the draft to createForm variables, sending options only for choice questions', () => {
    const { store } = setup();
    store.dispatch(actions.titleChanged('  Survey '));
    store.dispatch(actions.questionAdded(QuestionType.Text));
    store.dispatch(actions.questionAdded(QuestionType.MultipleChoice));
    const [text, choice] = store.getState().formBuilder.questions;
    store.dispatch(actions.questionTitleChanged({ id: text?.id ?? '', title: ' Name ' }));
    store.dispatch(actions.questionRequiredToggled(text?.id ?? ''));
    store.dispatch(actions.questionTitleChanged({ id: choice?.id ?? '', title: 'Color' }));

    expect(selectCreateFormVariables(store.getState())).toEqual({
      title: 'Survey',
      description: null,
      questions: [
        { type: QuestionType.Text, title: 'Name', required: true },
        {
          type: QuestionType.MultipleChoice,
          title: 'Color',
          required: false,
          options: ['Option 1'],
        },
      ],
    });
  });

  it('reveals validation errors only after a save attempt', () => {
    const { store } = setup();
    expect(selectBuilderErrors(store.getState())).toMatchObject({
      title: 'Form title is required',
      questions: 'Add at least one question',
    });
    expect(selectVisibleBuilderErrors(store.getState())).toEqual({});

    store.dispatch(actions.saveAttempted());
    expect(selectVisibleBuilderErrors(store.getState())).toHaveProperty('title');

    store.dispatch(actions.builderReset());
    expect(selectVisibleBuilderErrors(store.getState())).toEqual({});
  });
});
