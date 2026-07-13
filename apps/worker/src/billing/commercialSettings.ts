import type { Env } from "../env";
import { getAdminDocument } from "../admin/adminStore";

export const defaultCommercialSettings = {
  founderSeatLimit: 50,
  founderDisplayPriceInr: 8000,
  founderDisplayPriceUsd: 88,
  founderOriginalPriceUsd: 220,
  annualDiscountPercent: 17,
  indiaBasicMonthly: 499,
  indiaOperationalMonthly: 999,
  indiaProMonthly: 1999,
  indiaAgencyMonthly: 4999,
  internationalBasicMonthly: 7,
  internationalOperationalMonthly: 15,
  internationalProMonthly: 29,
  internationalAgencyMonthly: 59,
  supportEmail: "support@centralee.com",
  maintenanceMode: false,
  announcement: ""
};

export type CommercialSettings = typeof defaultCommercialSettings;

export async function getCommercialSettings(env: Env): Promise<CommercialSettings & Record<string, unknown>> {
  const stored = await getAdminDocument(env, "adminSettings/commercial");
  const values = Object.fromEntries(
    Object.keys(defaultCommercialSettings).flatMap((key) => stored?.[key] === undefined ? [] : [[key, stored[key]]])
  );
  return { ...defaultCommercialSettings, ...values };
}
