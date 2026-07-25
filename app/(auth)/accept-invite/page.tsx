import { AcceptInviteForm } from './accept-invite-form';

export default function AcceptInvitePage() {
  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Welcome to Club Courts</h1>
        <p className="text-sm text-zinc-500">Set a password to finish creating your account.</p>
      </div>
      <AcceptInviteForm />
    </div>
  );
}
