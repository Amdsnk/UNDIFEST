export interface ParticipantTransaction {
  id: string;
  userId: string | null;
  paymentStatus: string;
  ticketCount: number;
}

export interface PreviousWinner {
  transactionId: string;
  userId: string | null;
}

export interface ParticipantGroup<T extends ParticipantTransaction> {
  userId: string | null;
  totalTickets: number;
  repetitions: number;
  transactions: T[];
}

// A guest checkout does not contain a verified account identifier. The paid
// order ID is its stable identity, rather than null or an unverified phone.
export function participantKey(transaction: ParticipantTransaction): string {
  return transaction.userId
    ? `account:${transaction.userId}`
    : `guest-order:${transaction.id}`;
}

export function eligiblePaidTransactions<T extends ParticipantTransaction>(
  transactions: readonly T[],
  previousWinners: readonly PreviousWinner[],
): T[] {
  const winningOrders = new Set(previousWinners.map(winner => winner.transactionId));
  const winningAccounts = new Set(
    previousWinners.flatMap(winner => winner.userId ? [winner.userId] : []),
  );

  return transactions.filter(transaction =>
    transaction.paymentStatus === "paid" &&
    !winningOrders.has(transaction.id) &&
    (!transaction.userId || !winningAccounts.has(transaction.userId)),
  );
}

export function groupParticipants<T extends ParticipantTransaction>(
  transactions: readonly T[],
): ParticipantGroup<T>[] {
  const groups = new Map<string, ParticipantGroup<T>>();

  for (const transaction of transactions) {
    const key = participantKey(transaction);
    let group = groups.get(key);
    if (!group) {
      group = {
        userId: transaction.userId,
        totalTickets: 0,
        repetitions: 0,
        transactions: [],
      };
      groups.set(key, group);
    }
    group.totalTickets += transaction.ticketCount;
    group.repetitions += 1;
    group.transactions.push(transaction);
  }

  return Array.from(groups.values());
}
