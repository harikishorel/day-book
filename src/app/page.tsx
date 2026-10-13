import Link from 'next/link';
import { signInWithGoogle } from '@/app/actions/auth';
import { BrandLogo } from '@/components/BrandLogo';
import { CredentialsForm } from '@/components/credentials-form';
import { DayPreview } from '@/components/day-preview';
import { SubmitButton } from '@/components/submit-button';
import { buttonStyles } from '@/components/ui';
import { getSessionUser } from '@/lib/session';

export default async function LandingPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const [user, params] = await Promise.all([getSessionUser(), searchParams]);

  return (
    <div
      className="mx-auto flex min-h-dvh max-w-6xl flex-col px-5 sm:px-8"
      // The installed app draws under the notch and home indicator, so keep content clear of both.
      style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
    >
      <header className="flex items-center justify-between pb-6" style={{ paddingTop: 'max(1.5rem, calc(env(safe-area-inset-top, 0px) + 0.75rem))' }}>
        <BrandLogo markClassName="size-9" wordmarkClassName="text-xl" />
        {user && (
          <Link href="/dashboard" prefetch={true} className={buttonStyles('outline', 'sm')}>
            Open dashboard
          </Link>
        )}
      </header>

      <main className="grid flex-1 items-center gap-12 py-10 lg:grid-cols-[1fr_1.05fr] lg:gap-16 lg:py-16">
        <section>
          <h1 className="max-w-xl text-balance text-4xl font-semibold leading-[1.05] tracking-tight sm:text-5xl">
            Write the day down. Ask it questions later.
          </h1>
          <p className="mt-5 max-w-lg text-lg leading-relaxed text-muted-foreground">
            ReflectHQ keeps a private diary and an official work log in separate workspaces. When someone
            asks what you shipped this month, you ask ReflectHQ.
          </p>

          {params.error && (
            <p
              role="alert"
              className="mt-6 max-w-sm rounded-2xl border border-destructive/40 bg-destructive/5 px-3 py-2 text-sm text-destructive"
            >
              Sign-in did not complete. Use a Google account with a verified email, then try again.
            </p>
          )}

          <div className="mt-8">
            {user ? (
              <Link href="/dashboard" prefetch={true} className={buttonStyles('primary')}>
                Go to your journal
              </Link>
            ) : (
              <form action={signInWithGoogle}>
                <SubmitButton pendingLabel="Redirecting to Google…">Continue with Google</SubmitButton>
              </form>
            )}
          </div>

          {!user && <CredentialsForm />}
        </section>

        <section className="flex justify-center lg:justify-end">
          <DayPreview />
        </section>
      </main>

      <section className="grid gap-8 border-t border-border py-12 sm:grid-cols-3">
        <div>
          <h2 className="font-semibold">Personal stays personal</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Entries in your personal workspace are visible to you alone. Organization admins and super
            admins cannot read or query them.
          </p>
        </div>
        <div>
          <h2 className="font-semibold">Official logs, by module</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Tag work entries with a module such as Frontend or DevOps. Org admins read across their
            members; members see their own.
          </p>
        </div>
        <div>
          <h2 className="font-semibold">Summaries for any range</h2>
          <p className="mt-2 leading-relaxed text-muted-foreground">
            Pick two dates, ask a question, and get accomplishments, ongoing tasks and blockers. Every
            request records its token usage.
          </p>
        </div>
      </section>

      <footer className="border-t border-border py-6 text-sm text-muted-foreground">
        Four colour themes (emerald, indigo, amber and zinc) are available in Settings after you sign in.
      </footer>
    </div>
  );
}
