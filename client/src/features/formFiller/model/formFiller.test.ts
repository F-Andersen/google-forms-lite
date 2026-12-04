import { describe, expect, it } from 'vitest';
import { makeStore } from '../../../app/store';
import { formFillerActions as actions, selectAnswerInputs } from './formFillerSlice';

describe('formFiller slice', () => {
  it('collects text, single-choice and multi-choice answers', () => {
    const store = makeStore();
    store.dispatch(actions.fillStarted('form-1'));
    store.dispatch(actions.textAnswerChanged({ questionId: 'name', value: '  Ann ' }));
    store.dispatch(actions.optionSelected({ questionId: 'color', optionId: 'red' }));
    store.dispatch(actions.optionSelected({ questionId: 'color', optionId: 'blue' }));
    store.dispatch(actions.optionToggled({ questionId: 'pets', optionId: 'cat' }));
    store.dispatch(actions.optionToggled({ questionId: 'pets', optionId: 'dog' }));
    store.dispatch(actions.optionToggled({ questionId: 'pets', optionId: 'cat' }));
    store.dispatch(actions.textAnswerChanged({ questionId: 'empty', value: '   ' }));

    expect(selectAnswerInputs(store.getState())).toEqual([
      { questionId: 'name', values: ['Ann'] },
      { questionId: 'color', values: ['blue'] },
      { questionId: 'pets', values: ['dog'] },
    ]);
  });

  it('starts from scratch when another form is opened, but not for the same form', () => {
    const store = makeStore();
    store.dispatch(actions.fillStarted('form-1'));
    store.dispatch(actions.textAnswerChanged({ questionId: 'q', value: 'kept' }));
    store.dispatch(actions.fillStarted('form-1'));
    expect(selectAnswerInputs(store.getState())).toHaveLength(1);

    store.dispatch(actions.submitAttempted());
    store.dispatch(actions.fillStarted('form-2'));
    expect(store.getState().formFiller).toEqual({
      formId: 'form-2',
      values: {},
      showErrors: false,
      pendingFormIds: [],
      lastSubmission: null,
    });
  });

  it('clears a single answer and all answers', () => {
    const store = makeStore();
    store.dispatch(actions.fillStarted('form-1'));
    store.dispatch(actions.optionSelected({ questionId: 'a', optionId: 'x' }));
    store.dispatch(actions.optionSelected({ questionId: 'b', optionId: 'y' }));
    store.dispatch(actions.answerCleared('a'));
    expect(selectAnswerInputs(store.getState())).toEqual([{ questionId: 'b', values: ['y'] }]);

    store.dispatch(actions.answersReset());
    expect(store.getState().formFiller.formId).toBe('form-1');
    expect(selectAnswerInputs(store.getState())).toEqual([]);
  });
});
