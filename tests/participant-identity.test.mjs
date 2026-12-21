import { test } from 'node:test';
import assert from 'node:assert/strict';
import { eligiblePaidTransactions, groupParticipants, participantKey } from '../server/participant-identity.ts';

function order(id, userId, ticketCount = 1, paymentStatus = 'paid') {
  return { id, userId, ticketCount, paymentStatus };
}

test('separate eligible guest orders never collapse into a single null account', () => {
  const a = order('guest-a', null, 2);
  const b = order('guest-b', null, 4);
  const groups = groupParticipants([a, b]);
  assert.equal(groups.length, 2);
  assert.deepEqual(groups.map(group => group.totalTickets), [2, 4]);
  assert.deepEqual(groups.map(group => group.transactions[0].id), ['guest-a', 'guest-b']);
});

test('registered orders retain per-account grouping and ticket totals', () => {
  const groups = groupParticipants([order('o1', 'account-1', 3), order('o2', 'account-1', 5)]);
  assert.equal(groups.length, 1);
  assert.equal(groups[0].totalTickets, 8);
  assert.equal(groups[0].repetitions, 2);
});

test('only paid orders participate, and a previous guest win does not exclude every other guest', () => {
  const rows = [
    order('old-guest', null), order('new-guest', null),
    order('pending-guest', null, 1, 'pending'),
    order('other-account-order', 'previous-winner'),
    order('fresh-account-order', 'another-account'),
  ];
  const winners = [{ transactionId: 'old-guest', userId: null }, { transactionId: 'old-account-order', userId: 'previous-winner' }];
  assert.deepEqual(eligiblePaidTransactions(rows, winners).map(row => row.id), ['new-guest', 'fresh-account-order']);
});

test('account and guest namespaces cannot collide', () => {
  assert.notEqual(participantKey(order('a', 'same')), participantKey(order('same', null)));
});
