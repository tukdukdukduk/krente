import { motion } from "framer-motion";
import { SectionIntro } from "../ui/SectionIntro";

const faqItems = [
  {
    question: "Who is Centralee built for?",
    answer:
      "Centralee is built for consultants, developers, designers, marketers, fractional operators, and small client teams that need one operating record for active freelance work.",
  },
  {
    question: "Is this meant to replace spreadsheets and loose docs?",
    answer:
      "That is the point. The product is meant to absorb the spreadsheet jobs around pipeline, client records, project visibility, agreements, invoicing, and follow-up so the business is not rebuilt manually each week.",
  },
  {
    question: "Does Centralee guarantee project outcomes, payment recovery, or counterparty conduct?",
    answer:
      "No. Centralee provides software only. It does not guarantee user identity, freelancer performance, client payment behavior, legal compliance, fraud prevention, or recovery of funds in a dispute.",
  },
  {
    question: "Where do signup and login happen?",
    answer:
      "The marketing site explains the system. Signup, login, and product access live at app.centralee.com.",
  },
];

export function FAQ() {
  return (
    <section id="faq" className="bg-card px-4 py-24 sm:px-6 lg:px-8 lg:py-28">
      <div className="mx-auto max-w-7xl">
        <div className="grid gap-10 lg:grid-cols-[0.72fr_1.28fr]">
          <SectionIntro
            alignment="left"
            title="Questions buyers usually settle before switching their operating stack."
            body="The answers stay direct. This page should make the operating model clear without pretending software eliminates commercial judgment."
          />

          <div className="grid gap-px overflow-hidden rounded-[18px] border border-border/80 bg-border/80">
            {faqItems.map((item, index) => (
              <motion.article
                key={item.question}
                initial={{ opacity: 0, y: 12 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "-30px" }}
                transition={{ duration: 0.4, delay: index * 0.06 }}
                className="bg-background px-5 py-6 sm:px-6"
              >
                <div className="flex items-start gap-4">
                  <span className="rule-label pt-1">{String(index + 1).padStart(2, "0")}</span>
                  <div>
                    <h3 className="text-xl tracking-[-0.03em] text-foreground">{item.question}</h3>
                    <p className="mt-3 max-w-[56ch] text-[0.98rem] leading-7 text-foreground/64">{item.answer}</p>
                  </div>
                </div>
              </motion.article>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
