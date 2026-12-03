import { useState } from 'react';
import { Sheet } from '@/components/Sheet';
import { TargetStepsForm, type TargetStepsFormProps } from './TargetStepsForm';

type Props = Omit<TargetStepsFormProps, 'frame'> & {
  open: boolean;
  onDismiss: () => void;
  onClosed?: () => void;
};

// Mount with a new key per visit so the form starts fresh each time the sheet opens.
export function TargetStepsSheet({ open, onDismiss, onClosed, target: targetProp, ...form }: Props) {
  // The visit keeps the target it opened with: the reload behind the closing sheet must not refill the input.
  const [target] = useState(targetProp);
  return (
    <TargetStepsForm
      {...form}
      target={target}
      frame={(body, footer, writing) => (
        <Sheet open={open} onDismiss={onDismiss} onClosed={onClosed} title="Daily steps target" footer={footer} locked={writing}>
          {body}
        </Sheet>
      )}
    />
  );
}
