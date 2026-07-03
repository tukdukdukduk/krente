const clusterCards = [
  {
    title: "Product pages",
    description: "Feature-led pages for CRM, invoices, contracts, meetings, proposals, retainers, and project tracking.",
    href: "/product/"
  },
  {
    title: "Persona pages",
    description: "Landing pages for consultants, freelance developers, designers, marketers, copywriters, and fractional operators.",
    href: "/solutions/"
  },
  {
    title: "Use cases",
    description: "Operational pages covering client onboarding, retainer management, proposal-to-payment flow, and solo agency systems.",
    href: "/use-cases/"
  },
  {
    title: "Comparisons",
    description: "Commercial pages for people evaluating HoneyBook, Bonsai, Dubsado, Moxie, Indy, and Plutio alternatives.",
    href: "/compare/"
  },
  {
    title: "Templates",
    description: "Template pages for contracts, invoices, proposals, change orders, statements of work, and onboarding flows.",
    href: "/templates/"
  },
  {
    title: "Resources",
    description: "Guides, calculators, checklists, and workflow articles built for serious solo professionals.",
    href: "/resources/"
  }
];

export function SearchCluster() {
  return (
    <section className="border-y border-border/50 bg-background px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-8 lg:grid-cols-[0.95fr_1.05fr] lg:items-end">
          <div>
            <p className="text-sm font-semibold uppercase tracking-[0.14em] text-emerald-300">Search footprint</p>
            <h2 className="mt-4 max-w-xl text-4xl font-bold tracking-tight text-foreground md:text-5xl">
              Centralee now ships a real landing-page cluster, not a single thin homepage.
            </h2>
          </div>
          <p className="max-w-2xl text-base leading-7 text-foreground/70">
            These pages target product, persona, comparison, template, and workflow searches with direct paths back to signup. If the homepage is the brand front door, this cluster is the search surface around it.
          </p>
        </div>
        <div className="mt-12 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {clusterCards.map((card) => (
            <a
              key={card.href}
              href={card.href}
              className="rounded-3xl border border-border/60 bg-card/60 p-6 transition-colors hover:border-emerald-400/40 hover:bg-card"
            >
              <h3 className="text-xl font-semibold text-foreground">{card.title}</h3>
              <p className="mt-3 text-sm leading-6 text-foreground/65">{card.description}</p>
              <span className="mt-5 inline-flex text-sm font-semibold text-emerald-300">Open cluster</span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
