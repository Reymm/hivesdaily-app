// Fleet payment gate, also run in CI against the built web app (scripts/check-no-foreign-payments.mjs).
import { describe, expect, it } from 'vitest';
// @ts-expect-error plain ES module script, no types
import { findForeignPayments, findMissingOwnPayments } from '../../scripts/check-no-foreign-payments.mjs';

describe('payment gate', () => {
  it("the source carries no other fleet app's Stripe links or RevenueCat keys", () => {
    expect(findForeignPayments(['src', 'public']).filter((h: string) => !h.startsWith('src/test/'))).toEqual([]);
  });
  it('the source carries every one of this app\'s own Stripe links and RevenueCat keys', () => {
    expect(findMissingOwnPayments(['src'])).toEqual([]);
  });
});
