import { describe, expect, test } from '@jest/globals';
import { fireEvent, render, screen } from '@testing-library/react-native';
import { useState } from 'react';
import { Pressable, Text } from 'react-native';
import { Overlay, OverlayHost, useSnackbar } from '../overlay';

// The overlay layer renders a screen's sheets outside the screen; it must follow every change the
// screen makes (the log sheet never opened while the layer kept its first, empty snapshot).
function Screen() {
  const [open, setOpen] = useState(false);
  const { showSnack } = useSnackbar();
  return (
    <>
      <Pressable role="button" accessibilityLabel="Open" onPress={() => setOpen(true)} />
      <Pressable role="button" accessibilityLabel="Snack" onPress={() => showSnack('Entry deleted')} />
      <Overlay modal={open}>{open ? <Text>Sheet</Text> : null}</Overlay>
    </>
  );
}

describe('Overlay', () => {
  test('shows what the screen puts in it after a state change', async () => {
    await render(
      <OverlayHost>
        <Screen />
      </OverlayHost>,
    );
    expect(screen.queryByText('Sheet')).toBeNull();
    await fireEvent.press(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByText('Sheet')).toBeTruthy();
  });

  test('shows a snackbar', async () => {
    await render(
      <OverlayHost>
        <Screen />
      </OverlayHost>,
    );
    await fireEvent.press(screen.getByRole('button', { name: 'Snack' }));
    expect(screen.getByText('Entry deleted')).toBeTruthy();
  });
});
