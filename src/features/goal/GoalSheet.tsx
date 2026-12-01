import { useState } from 'react';
import { Sheet } from '@/components/Sheet';
import { GoalForm, type GoalFormProps } from './GoalForm';

type Props = Omit<GoalFormProps, 'frame'> & {
  open: boolean;
  onDismiss: () => void;
  onClosed?: () => void;
};

// Mount with a new key per visit so the form starts fresh each time the sheet opens.
export function GoalSheet({ open, onDismiss, onClosed, goal: goalProp, ...form }: Props) {
  // The visit keeps the goal it opened with: the reload behind the closing sheet must not flip the title.
  const [goal] = useState(goalProp);
  return (
    <GoalForm
      {...form}
      goal={goal}
      frame={(body, footer, writing) => (
        <Sheet
          open={open}
          onDismiss={onDismiss}
          onClosed={onClosed}
          title={goal ? 'Edit goal' : 'Set a goal'}
          footer={footer}
          locked={writing}
        >
          {body}
        </Sheet>
      )}
    />
  );
}
