import fs from "fs";
import path from "path";

export interface BrandingSettings {
  shopName: string;
  logoUrl: string;
  primaryColor: string;
  secondaryColor: string;
  accentColor: string;
}

const BRANDING_FILE = path.join(process.cwd(), "data", "branding.json");

export const DEFAULT_BRANDING: BrandingSettings = {
  shopName: "JB Import Auto",
  logoUrl: "/jb-logo.png",
  primaryColor: "#002f6b",
  secondaryColor: "#5c7bb1",
  accentColor: "#3b3a39",
};

export function readBranding(): BrandingSettings {
  try {
    const raw = fs.readFileSync(BRANDING_FILE, "utf-8");
    return { ...DEFAULT_BRANDING, ...(JSON.parse(raw) as Partial<BrandingSettings>) };
  } catch {
    return { ...DEFAULT_BRANDING };
  }
}

export function writeBranding(settings: Partial<BrandingSettings>): BrandingSettings {
  const current = readBranding();
  const updated = { ...current, ...settings };
  fs.mkdirSync(path.dirname(BRANDING_FILE), { recursive: true });
  fs.writeFileSync(BRANDING_FILE, JSON.stringify(updated, null, 2));
  return updated;
}
