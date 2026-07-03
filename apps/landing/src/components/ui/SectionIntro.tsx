import { motion } from "framer-motion";

interface SectionIntroProps {
  title: string;
  body?: string;
  alignment?: "center" | "left";
}

export function SectionIntro({ title, body, alignment = "center" }: SectionIntroProps) {
  return (
    <div className={`max-w-3xl ${alignment === "center" ? "mx-auto text-center" : "text-left"}`}>
      <motion.h2 
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-100px" }}
        transition={{ duration: 0.6 }}
        className="text-3xl font-semibold leading-[1.05] tracking-[-0.03em] text-foreground md:text-5xl"
      >
        {title}
      </motion.h2>
      {body && (
        <motion.p 
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, margin: "-100px" }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className={`mt-5 max-w-2xl text-[1.02rem] leading-7 text-foreground/66 ${alignment === "center" ? "mx-auto" : ""}`}
        >
          {body}
        </motion.p>
      )}
    </div>
  );
}
