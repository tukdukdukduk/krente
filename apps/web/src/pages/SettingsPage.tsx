import { PageShell } from "./PageShell";

export function SettingsPage() {
  return (
    <PageShell
      description="Manage profile, email, password reset, payment methods, workspace settings, and account deletion."
      metrics={["Payment methods", "Security actions", "Workspace settings"]}
      title="Settings"
    />
  );
}
