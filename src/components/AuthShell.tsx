import Brand from "./Brand";

export default function AuthShell({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: React.ReactNode;
}) {
  return (
    <main className="grid min-h-screen md:grid-cols-[minmax(0,5fr)_minmax(0,6fr)]">
      <aside className="hidden flex-col justify-between bg-brand p-12 text-white md:flex">
        <Brand light />
        <div className="max-w-sm space-y-3">
          <p className="figure text-3xl leading-snug font-semibold">
            Wallets, spending, loans and investments in one place.
          </p>
          <p className="text-sm text-white/70">Your data is private to your account.</p>
        </div>
        <span />
      </aside>

      <section className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 md:hidden">
            <Brand />
          </div>
          <h1 className="text-3xl">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-gray-600">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </section>
    </main>
  );
}