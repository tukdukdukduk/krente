import { Footer } from "./components/layout/Footer";
import { Header } from "./components/layout/Header";
import { FAQ } from "./components/sections/FAQ";
import { Features } from "./components/sections/Features";
import { Hero } from "./components/sections/Hero";
import { Problem } from "./components/sections/Problem";
import { SearchCluster } from "./components/sections/SearchCluster";
import { Workflow } from "./components/sections/Workflow";

export default function App() {
  return (
    <div className="min-h-screen bg-background text-foreground">
      <Header />
      <main>
        <Hero />
        <Problem />
        <Features />
        <SearchCluster />
        <Workflow />
        <FAQ />
      </main>
      <Footer />
    </div>
  );
}
