import { useState } from 'react';
import { Sheet } from '@/components/Sheet';
import { GoalForm, type GoalFormProps } from './GoalForm';

// Distributes over the metric union, so `metric` still narrows the rest.
type NoFrame<P> = P extends unknown ? Omit<P, 'frame'> : never;
type Props = NoFrame<GoalFormProps> & {
  open: boolean;
  onDismiss: () => void;
  onClosed?: () => void;
};

// Mount with a new key per visit so the form starts fresh each time the sheet opens.
export function GoalSheet({ open, onDismiss, onClosed, ...form }: Props) {
  // The visit keeps the goal it opened with: the reload behind the closing sheet must not flip the title.
  const [goal] = useState(form.goal);
  const what = form.metric === 'waist' ? ' waist' : '';
  return (
    <GoalForm
      {...({ ...form, goal } as GoalFormProps)}
      frame={(body, footer, writing) => (
        <Sheet
          open={open}
          onDismiss={onDismiss}
          onClosed={onClosed}
          title={goal ? `Edit${what} goal` : `Set a${what} goal`}
          footer={footer}
          locked={writing}
        >
          {body}
        </Sheet>
      )}
    />
  );
}
