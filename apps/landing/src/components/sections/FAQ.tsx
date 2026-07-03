import { motion } from "framer-motion";
import { SectionIntro } from "../ui/SectionIntro";

const faqItems = [
  {
    question: "Who is Centralee for?",
    answer: "Centralee is built for elite freelancers and solo service providers who manage leads, clients, projects, invoices, contracts, and meetings."
  },
  {
    question: "Does Centralee replace spreadsheets?",
    answer: "It replaces the spreadsheet jobs that track leads, project status, invoice follow-ups, source spend, and client balances. It gives you a unified database."
  },
  {
    question: "Where do users sign up or log in?",
    answer: "The public site explains the product. Signup, login, and the dashboard all happen at app.centralee.com in a secure environment."
  },
  {
    question: "Does Centralee process payments directly?",
    answer: "The current product manages invoice payment methods, due dates, overdue states, and payment visibility. Payment-gateway processing is not claimed here."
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
              className="group rounded-2xl border border-line bg-white p-6 shadow-sm transition-all hover:shadow-md hover:border-accent/30"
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
