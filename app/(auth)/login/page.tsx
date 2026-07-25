import { LoginForm } from './login-form';

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <div className="flex flex-col gap-6">
      <div>
        <h1 className="text-xl font-semibold">Club Courts</h1>
        <p className="text-sm text-zinc-500">Sign in to book a court or register for a program.</p>
      </div>
      {error === 'invite-link-expired' && (
        <p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800 dark:bg-amber-950 dark:text-amber-200">
          That invite link has expired. Ask an admin to resend your invite.
        </p>
      )}
      <LoginForm />
    </div>
  );
}
