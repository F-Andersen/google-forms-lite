import { QuestionType } from '@forms/shared';
import type { GraphQLContext } from './context';

/** Demo data so the app is not empty on first launch (disable with SEED=false). */
export const seedDemoData = ({ forms, responses }: GraphQLContext): void => {
  const form = forms.create({
    title: 'Team offsite survey',
    description: 'Help us plan the spring offsite. Takes about two minutes.',
    questions: [
      { type: QuestionType.Text, title: 'Your name', required: true },
      {
        type: QuestionType.MultipleChoice,
        title: 'Preferred location',
        required: true,
        options: ['Mountains', 'Seaside', 'City'],
      },
      {
        type: QuestionType.Checkbox,
        title: 'Activities you would join',
        options: ['Hiking', 'Workshops', 'Board games', 'Cooking class'],
      },
      { type: QuestionType.Date, title: 'Earliest date you can travel' },
    ],
  });

  const [name, location, activities, date] = form.questions;
  if (!name || !location || !activities || !date) return;
  const optionId = (index: number, options = location.options): string => options[index]?.id ?? '';

  responses.submit({
    formId: form.id,
    answers: [
      { questionId: name.id, values: ['Olena'] },
      { questionId: location.id, values: [optionId(0)] },
      {
        questionId: activities.id,
        values: [optionId(0, activities.options), optionId(1, activities.options)],
      },
      { questionId: date.id, values: ['2027-04-12'] },
    ],
  });
  responses.submit({
    formId: form.id,
    answers: [
      { questionId: name.id, values: ['Taras'] },
      { questionId: location.id, values: [optionId(1)] },
      { questionId: activities.id, values: [optionId(2, activities.options)] },
    ],
  });
};
