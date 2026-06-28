import { describe, expect, it } from "vitest";
import { clientSchema, imageKitSignatureRequestSchema, leadSchema } from "../src/index";

describe("shared schemas", () => {
  it("defaults client records to active with no projects", () => {
    const client = clientSchema.parse({
      id: "client_1",
      name: "Apoorv"
    });

    expect(client.status).toBe("active");
    expect(client.projectNames).toEqual([]);
  });

  it("requires lead source so pipeline metrics can group acquisition channels", () => {
    expect(() =>
      leadSchema.parse({
        id: "lead_1",
        title: "Website redesign",
        source: "",
        stage: "new"
      })
    ).toThrow();
  });

  it("accepts documented ImageKit upload contexts", () => {
    expect(
      imageKitSignatureRequestSchema.parse({
        workspaceId: "workspace_1",
        context: "invoice-attachment"
      })
    ).toEqual({
      workspaceId: "workspace_1",
      context: "invoice-attachment"
    });
  });
});
