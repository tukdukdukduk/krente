import { describe, expect, it } from "vitest";
import { clientSchema, imageKitSignatureRequestSchema, leadSchema, leadSourceSchema } from "../src/index";

describe("shared schemas", () => {
  it("defaults client records to active with no projects", () => {
    const client = clientSchema.parse({
      id: "client_1",
      name: "Apoorv"
    });

    expect(client.status).toBe("active");
    expect(client.projectNames).toEqual([]);
  });

  it("models lead sources as paid, free, or mixed acquisition channels", () => {
    const source = leadSourceSchema.parse({
      id: "source_1",
      name: "Facebook",
      category: "social",
      costType: "paid"
    });

    expect(source).toMatchObject({
      name: "Facebook",
      category: "social",
      costType: "paid",
      status: "active"
    });
  });

  it("keeps captured leads out of the pipeline by default", () => {
    const lead = leadSchema.parse({
      id: "lead_1",
      title: "Website redesign",
      sourceName: "Referral",
      sourceCostType: "free"
    });

    expect(lead.pipelineStatus).toBe("not_started");
    expect(lead.pipelineStage).toBeNull();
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
