import { z } from "zod";

export const requestIdSchema = z.string().min(1);

export const apiSuccessSchema = <T extends z.ZodTypeAny>(data: T) =>
  z.object({
    data,
    requestId: requestIdSchema
  });

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.string().min(1),
    message: z.string().min(1),
    details: z.record(z.unknown()).optional()
  }),
  requestId: requestIdSchema
});

export const clientSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  companyName: z.string().optional(),
  email: z.string().email().optional(),
  phone: z.string().optional(),
  status: z.enum(["lead", "active", "archived"]).default("active"),
  projectNames: z.array(z.string()).default([])
});

export const leadSchema = z.object({
  id: z.string().min(1),
  title: z.string().min(1),
  clientId: z.string().optional(),
  source: z.string().min(1),
  stage: z.enum(["new", "contacted", "qualified", "proposal", "won", "lost"]),
  value: z.number().nonnegative().default(0),
  currency: z.string().length(3).default("INR")
});

export const invoiceSchema = z.object({
  id: z.string().min(1),
  invoiceNumber: z.string().min(1),
  clientId: z.string().min(1),
  status: z.enum(["draft", "sent", "paid", "overdue", "void"]),
  currency: z.string().length(3).default("INR"),
  total: z.number().nonnegative(),
  paymentMethodIds: z.array(z.string()).default([])
});

export const imageKitSignatureRequestSchema = z.object({
  workspaceId: z.string().min(1),
  context: z.enum(["client-logo", "invoice-attachment", "contract-attachment", "project-file"])
});

export type Client = z.infer<typeof clientSchema>;
export type Lead = z.infer<typeof leadSchema>;
export type Invoice = z.infer<typeof invoiceSchema>;
export type ImageKitSignatureRequest = z.infer<typeof imageKitSignatureRequestSchema>;

export * from "./auth";
