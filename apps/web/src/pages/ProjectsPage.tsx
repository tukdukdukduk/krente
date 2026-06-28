import { PageShell } from "./PageShell";

export function ProjectsPage() {
  return (
    <PageShell
      description="Show new, active, old, and archived projects with delivery, money, and client-health metrics."
      metrics={["New projects", "Active projects", "Archived projects"]}
      title="Projects"
    />
  );
}
