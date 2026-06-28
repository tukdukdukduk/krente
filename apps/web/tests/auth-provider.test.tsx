import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AuthProvider, useAuth } from "../src/auth/AuthProvider";

function Probe() {
  const auth = useAuth();

  return (
    <div>
      <span data-testid="loading">{String(auth.isLoading)}</span>
      <span data-testid="authenticated">{String(auth.isAuthenticated)}</span>
    </div>
  );
}

describe("AuthProvider", () => {
  it("exposes loading and authentication state", () => {
    render(
      <AuthProvider>
        <Probe />
      </AuthProvider>
    );

    expect(screen.getByTestId("loading")).toHaveTextContent(/true|false/);
    expect(screen.getByTestId("authenticated")).toHaveTextContent(/true|false/);
  });
});
