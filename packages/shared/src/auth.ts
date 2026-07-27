import { z } from "zod";
import { agencyPermissionsSchema } from "./agency";

const profileNameSchema = z
  .string()
  .trim()
  .min(2)
  .max(100)
  .regex(/^[\p{L}\p{M}.'’ -]+$/u, "Use letters, spaces, apostrophes, periods, or hyphens only.");

export const freelancerTypes = [
  "web_developer",
  "backend_developer",
  "designer",
  "consultant",
  "mobile_app_developer",
  "marketer",
  "writer_copywriter",
  "video_editor",
  "photographer",
  "virtual_assistant"
] as const;

export const freelancerTypeLabels: Record<(typeof freelancerTypes)[number], string> = {
  web_developer: "Web Developer",
  backend_developer: "Backend Developer",
  designer: "Designer",
  consultant: "Consultant",
  mobile_app_developer: "Mobile App Developer",
  marketer: "Marketer",
  writer_copywriter: "Writer / Copywriter",
  video_editor: "Video Editor",
  photographer: "Photographer",
  virtual_assistant: "Virtual Assistant"
};

export const freelancerTypeSchema = z.enum(freelancerTypes);
export type FreelancerType = z.infer<typeof freelancerTypeSchema>;

export const reservedUsernames = [
  "admin",
  "api",
  "app",
  "auth",
  "billing",
  "dashboard",
  "help",
  "login",
  "mail",
  "settings",
  "signup",
  "support",
  "www"
] as const;

export function normalizeUsername(value: string) {
  return value.trim().toLowerCase();
}

export function isReservedUsername(value: string) {
  return reservedUsernames.includes(normalizeUsername(value) as (typeof reservedUsernames)[number]);
}

export const usernameSchema = z
  .string()
  .transform(normalizeUsername)
  .pipe(
    z
      .string()
      .min(3)
      .max(30)
      .regex(/^[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/, "Use lowercase letters, numbers, and hyphens only.")
      .refine((value) => !isReservedUsername(value), "This username is reserved.")
  );

export const authEmailIntentSchema = z.enum(["signup", "login", "password_help", "welcome"]);
export type AuthEmailIntent = z.infer<typeof authEmailIntentSchema>;

export const TERMS_VERSION = "2026-07-13";
export const PRIVACY_VERSION = "2026-07-13";

export const policyConsentSchema = z.object({
  termsAccepted: z.literal(true),
  privacyAccepted: z.literal(true),
  termsVersion: z.literal(TERMS_VERSION),
  privacyVersion: z.literal(PRIVACY_VERSION)
});

export const authEmailLinkRequestSchema = z.object({
  email: z.string().trim().email(),
  intent: authEmailIntentSchema,
  termsAccepted: z.literal(true).optional(),
  privacyAccepted: z.literal(true).optional(),
  termsVersion: z.literal(TERMS_VERSION).optional(),
  privacyVersion: z.literal(PRIVACY_VERSION).optional()
}).superRefine((value, context) => {
  if (value.intent !== "signup") return;

  const consent = policyConsentSchema.safeParse(value);
  if (!consent.success) {
    context.addIssue({
      code: z.ZodIssueCode.custom,
      message: "Terms and Privacy Policy acceptance is required for signup."
    });
  }
});

export const onboardingProfileSchema = z.object({
  name: profileNameSchema,
  gender: z.string().trim().max(80).optional(),
  dob: z.string().trim().max(40).optional()
});

export const onboardingAvatarSchema = z.object({
  avatarUrl: z.string().url().optional()
});

export const onboardingFreelancerTypeSchema = z.object({
  freelancerType: freelancerTypeSchema
});

export const onboardingCompleteSchema = z.object({
  username: usernameSchema
});

export const updateProfileSchema = z.object({
  name: profileNameSchema.optional(),
  gender: z.string().trim().max(80).optional(),
  dob: z.string().trim().max(40).optional(),
  freelancerType: freelancerTypeSchema.optional(),
  avatarUrl: z.string().url().optional()
});

export const authSessionSchema = z.object({
  authenticated: z.boolean(),
  user: z.object({
    uid: z.string().min(1),
    email: z.string().email().optional(),
    emailVerified: z.boolean(),
    name: z.string().optional()
  }),
  profile: z
    .object({
      onboardingStatus: z.enum(["needs_profile", "needs_freelancer_type", "needs_username", "needs_avatar", "complete"]),
      freelancerType: freelancerTypeSchema.optional(),
      username: z.string().nullable(),
      name: z.string().optional(),
      gender: z.string().optional(),
      dob: z.string().optional(),
      avatarUrl: z.string().optional()
    })
    .nullable(),
  workspace: z
    .object({
      id: z.string().min(1),
      slug: z.string().min(1),
      role: z.enum(['owner', 'member']).optional(),
      agencyMode: z.boolean().optional(),
      permissions: agencyPermissionsSchema.optional(),
      brandName: z.string().optional(),
      logoUrl: z.string().optional(),
      brandColor: z.string().optional(),
      maxSeats: z.number().optional(),
    })
    .nullable(),

  nextRoute: z.string().min(1)
});

export type AuthSession = z.infer<typeof authSessionSchema>;
