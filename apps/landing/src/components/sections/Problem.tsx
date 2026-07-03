import { motion } from "framer-motion";

const frictionPoints = [
  "Leads vanish into email and DMs before they become pipeline.",
  "Client notes, balances, and next actions live in different places.",
  "Project execution loses commercial context once work starts.",
  "Contracts, invoices, and payment follow-up become side systems.",
];

export function Problem() {
  return (
    <section className="border-b border-border/80 bg-background px-4 py-24 sm:px-6 lg:px-8 lg:py-28">
      <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[0.95fr_1.05fr] lg:gap-16">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-80px" }}
          transition={{ duration: 0.7 }}
        >
          <p className="rule-label">Why operations sprawl</p>
          <h2 className="mt-5 max-w-[10ch] text-4xl leading-[1.02] tracking-[-0.04em] text-foreground md:text-5xl">
            Freelance admin is not difficult. It is distributed.
          </h2>
        </motion.div>

        <div className="grid gap-px overflow-hidden rounded-[16px] border border-border/80 bg-border/80">
          {frictionPoints.map((item, index) => (
            <motion.article
              key={item}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.55, delay: index * 0.08 }}
              className="bg-card px-5 py-6 sm:px-6"
            >
              <div className="flex items-start gap-4">
                <span className="rule-label pt-1">0{index + 1}</span>
                <p className="max-w-[50ch] text-[1.02rem] leading-7 text-foreground/72">{item}</p>
              </div>
            </motion.article>
          ))}
          <article className="bg-secondary px-5 py-6 sm:px-6">
            <p className="max-w-[56ch] text-sm leading-6 text-foreground/62">
              Centralee treats operations as one chain, from inquiry to invoice, so the business does
              not need a separate record at each stage.
            </p>
          </article>
        </div>
      </div>
    </section>
  );
}
