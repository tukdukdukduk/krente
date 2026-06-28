import { PageShell } from "./PageShell";

export function PipelinePage() {
  return (
    <PageShell
      description="Track acquisition channels such as Facebook ads, referrals, and organic traffic against spend, lead quality, and revenue."
      metrics={["Ad spend", "Won revenue", "Cost per lead"]}
      title="Pipeline"
    />
  );
}
