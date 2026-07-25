// Postgres check constraints aren't reflected as literal unions in the
// generated database.types.ts (columns come back as `string`), so we keep
// the domain literal types here for use in app code.

export type ProfileRole = 'member' | 'admin';
export type ProfileStatus = 'invited' | 'active' | 'disabled';
export type BookingStatus = 'confirmed' | 'cancelled';
export type ProgramStatus = 'draft' | 'published' | 'cancelled';
export type RegistrationStatus = 'registered' | 'waitlisted' | 'cancelled';
export type PaymentStatus = 'unpaid' | 'paid' | 'waived';
export type DurationMinutes = 60 | 90 | 120;
