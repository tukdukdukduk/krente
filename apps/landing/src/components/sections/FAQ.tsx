import { motion } from "framer-motion";
import { SectionIntro } from "../ui/SectionIntro";

const faqItems = [
  {
    question: "Who is Centralee for?",
    answer: "Centralee is built for consultants, developers, designers, marketers, fractional operators, and solo agencies that need one system for active client work."
  },
  {
    question: "Does Centralee replace spreadsheets?",
    answer: "It is meant to replace the spreadsheet jobs around leads, project status, invoice follow-ups, source tracking, and client balances by giving you one operating layer."
  },
  {
    question: "Where do users sign up or log in?",
    answer: "The public site explains the product and supports search traffic. Signup, login, and the product itself live at app.centralee.com."
  },
  {
    question: "Does Centralee process payments directly?",
    answer: "The current product handles invoice payment methods, due dates, overdue states, and payment visibility. This page does not claim a full embedded payment gateway."
  }
];

export function FAQ() {
  return (
    <section id="faq" className="border-t border-line bg-surface px-4 py-24 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-4xl">
        <SectionIntro title="Questions before you move in?" />
        <div className="mt-16 grid gap-6">
          {faqItems.map((item, index) => (
            <motion.article 
              key={item.question}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: "-50px" }}
              transition={{ duration: 0.4, delay: index * 0.1 }}
              className="group rounded-2xl border border-line bg-card p-6 shadow-sm transition-all hover:shadow-md hover:border-accent/30"
            >
              <h3 className="text-lg font-bold text-foreground group-hover:text-primary transition-colors">{item.question}</h3>
              <p className="mt-3 text-base leading-relaxed text-foreground/70">{item.answer}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
