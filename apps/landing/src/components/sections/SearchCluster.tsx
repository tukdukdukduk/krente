const clusterCards = [
  {
    title: "Freelance business management software",
    description: "The main category page defining a connected system for serious client work.",
    href: "/product/",
  },
  {
    title: "Best freelance CRM",
    description: "A CRM angle built around one client record from lead to paid delivery.",
    href: "/compare/freelancer-crm-software/",
  },
  {
    title: "Freelance operating system",
    description: "Own the category frame around coherence, calm, and the connected commercial chain.",
    href: "/product/freelance-operating-system/",
  },
  {
    title: "Bonsai alternative",
    description: "High-intent switching page for solos leaving per-seat pricing and workflow sprawl.",
    href: "/compare/bonsai-alternatives/",
  },
  {
    title: "HoneyBook alternative",
    description: "Comparison page targeting buyers re-evaluating fit after HoneyBook's pricing changes.",
    href: "/compare/honeybook-alternatives/",
  },
  {
    title: "Dubsado alternative",
    description: "A simpler, out-of-the-box alternative page for buyers tired of setup tax.",
    href: "/compare/dubsado-alternatives/",
  },
  {
    title: "CRM for consultants",
    description: "Persona page for consultants who need pipeline, agreements, invoicing, and delivery context together.",
    href: "/solutions/consultant-crm/",
  },
  {
    title: "Software for solo agencies",
    description: "Persona page for lean agencies that need firm-grade client operations without team-scale overhead.",
    href: "/solutions/solo-agencies/",
  },
];

export function SearchCluster() {
  return (
    <section className="border-b border-border/80 bg-card px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-7 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
        <div>
          <p className="rule-label">Operating surface</p>
          <p className="mt-3 max-w-sm text-sm leading-6 text-foreground/62">
            The homepage is the authority page. These links push relevance into the highest-intent
            category, comparison, and persona pages from the research.
          </p>
        </div>
        <div className="grid gap-px overflow-hidden rounded-[16px] border border-border/80 bg-border/80 sm:grid-cols-2 xl:grid-cols-4">
          {clusterCards.map((card) => (
            <a
              key={card.href}
              href={card.href}
              className="bg-card px-5 py-5 transition-colors hover:bg-secondary"
            >
              <h2 className="text-base font-semibold tracking-[-0.02em] text-foreground">{card.title}</h2>
              <p className="mt-2 text-sm leading-6 text-foreground/62">{card.description}</p>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}
