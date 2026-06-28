type PageShellProps = {
  title: string;
  description: string;
  metrics?: string[];
};

export function PageShell({ title, description, metrics = [] }: PageShellProps) {
  return (
    <section>
      <div className="max-w-3xl">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-accent">Centralee</p>
        <h2 className="mt-2 text-3xl font-semibold">{title}</h2>
        <p className="mt-3 text-neutral-600">{description}</p>
      </div>
      {metrics.length > 0 ? (
        <div className="mt-8 grid gap-3 md:grid-cols-3">
          {metrics.map((metric) => (
            <div className="rounded-md border border-line bg-white p-4" key={metric}>
              <p className="text-sm text-neutral-500">{metric}</p>
              <p className="mt-3 text-2xl font-semibold">0</p>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
