// The test reminder says plainly that it will not show while the app is open (iOS) and where to look.
import { describe, it, expect, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { translate } from '@/lib/aerd-language';

vi.mock('@capacitor/core', () => ({ Capacitor: { isNativePlatform: () => true, getPlatform: () => 'ios' } }));
vi.mock('sonner', () => ({ toast: { success: () => {}, error: () => {}, info: () => {} } }));
vi.mock('@capacitor/local-notifications', () => {
  const impl: Record<string, (...a: never[]) => unknown> = {
    checkPermissions: async () => ({ display: 'granted' }), requestPermissions: async () => ({ display: 'granted' }),
    getPending: async () => ({ notifications: [] }), cancel: async () => {}, schedule: async ({ notifications }: { notifications: unknown[] }) => ({ notifications }),
  };
  return { LocalNotifications: new Proxy({}, { get: (_t, prop) => prop === 'then' ? undefined : impl[prop as string] }) };
});
import { ReminderCheck } from '@/components/aerd/treatment-reminder';
import { TEST_REMINDER_EXPECT, TEST_REMINDER_SENT } from '@/lib/aerd-reminders';

describe('Send a test reminder sets the expectation', () => {
  it('before and after sending, the Reminder check says it arrives in about a minute and to look at the lock screen', async () => {
    render(<ReminderCheck />);
    const button = await screen.findByRole('button', { name: /Send a test reminder/ });
    expect(screen.getByTestId('test-reminder-status')).toHaveTextContent(TEST_REMINDER_EXPECT);
    fireEvent.click(button);
    expect(await screen.findByText(TEST_REMINDER_SENT)).toBeInTheDocument();
    expect(TEST_REMINDER_SENT).toMatch(/about a minute.*lock your phone and check the lock screen/);
  });
  it('reads in fr-CA through the translation map', () => {
    for (const s of [TEST_REMINDER_EXPECT, TEST_REMINDER_SENT]) expect(translate(s, 'fr-CA')).toMatch(/environ une minute.*écran de verrouillage/);
  });
});
