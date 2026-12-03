import { Sheet } from '@/components/Sheet';
import { LogForm, type LogFormProps } from './LogForm';

type Props = Omit<LogFormProps, 'frame'> & {
  open: boolean;
  onDismiss: () => void;
  onClosed?: () => void;
};

// Mount with a new key per visit so the form starts fresh each time the sheet opens.
export function LogSheet({ open, onDismiss, onClosed, ...form }: Props) {
  return (
    <LogForm
      {...form}
      frame={(body, footer, writing) => (
        <Sheet
          open={open}
          onDismiss={onDismiss}
          onClosed={onClosed}
          title={form.mode === 'new' ? 'Log entry' : `Edit ${form.type}`}
          footer={footer}
          locked={writing}
        >
          {body}
        </Sheet>
      )}
    />
  );
}
