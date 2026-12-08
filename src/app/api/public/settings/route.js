import { NextResponse } from "next/server";
import { getSettings } from "@/lib/settings";

/** GET /api/public/settings — info publik untuk landing/footer (tanpa data sensitif). */
export async function GET() {
  const s = await getSettings();
  return NextResponse.json({
    ok: true,
    settings: {
      appName: s.appName, appTagline: s.appTagline, address: s.address, email: s.email,
      whatsapp: s.whatsapp, operationalHours: s.operationalHours, operationalDays: s.operationalDays,
      cancellationPolicy: s.cancellationPolicy, terms: s.terms, privacy: s.privacy,
      paymentInstructions: s.paymentInstructions,
    },
  });
}
