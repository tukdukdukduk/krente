const clusterCards = [
  {
    title: "Product pages",
    description: "Feature-led pages for CRM, invoices, contracts, meetings, proposals, retainers, and project tracking.",
    href: "/product/",
  },
  {
    title: "Solutions",
    description: "Persona pages for consultants, developers, designers, marketers, and fractional operators.",
    href: "/solutions/",
  },
  {
    title: "Use cases",
    description: "Operational pages for onboarding, retainers, proposal-to-payment flow, and solo agency systems.",
    href: "/use-cases/",
  },
  {
    title: "Comparisons",
    description: "Commercial pages for people evaluating fragmented freelancer stacks against a connected system.",
    href: "/compare/",
  },
  {
    title: "Pricing",
    description: "Brand-query destination for buyers checking fit, plan expectations, and product value.",
    href: "/pricing/",
  },
  {
    title: "About",
    description: "A clean entity page explaining what Centralee is, who it serves, and why the brand exists.",
    href: "/about/",
  },
  {
    title: "Contact",
    description: "Direct support and contact page that gives Google and users a stable brand destination.",
    href: "/contact/",
  },
];

export function SearchCluster() {
  return (
    <section className="border-b border-border/80 bg-card px-4 py-8 sm:px-6 lg:px-8">
      <div className="mx-auto grid max-w-7xl gap-7 lg:grid-cols-[0.72fr_1.28fr] lg:items-start">
        <div>
          <p className="rule-label">Operating surface</p>
          <p className="mt-3 max-w-sm text-sm leading-6 text-foreground/62">
            The homepage is the front door. The rest of the site keeps product, solution, and search
            intent connected without changing your SEO publishing flow.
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
