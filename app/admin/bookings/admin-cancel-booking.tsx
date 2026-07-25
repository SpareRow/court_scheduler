'use client';

import { useTransition } from 'react';
import { cancelBookingAction } from '@/lib/actions/bookings';

export function AdminCancelBooking({ bookingId }: { bookingId: string }) {
  const [pending, startTransition] = useTransition();
  return (
    <button
      disabled={pending}
      onClick={() => {
        if (confirm('Cancel this booking?')) {
          startTransition(() => cancelBookingAction(bookingId));
        }
      }}
      className="text-sm text-red-600 hover:underline disabled:opacity-50"
    >
      {pending ? 'Cancelling…' : 'Cancel'}
    </button>
  );
}
