import { NextResponse } from "next/server";
import { api, authed, body, bad, ok } from "@/lib/api";
import { computePrice } from "@/lib/pricing";

/** POST /api/bookings/preview — hitung rincian biaya di backend tanpa membuat pesanan. */
export const POST = api(async (req) => {
  const user = await authed("CONSUMER");
  const b = await body(req);
  if (!b.packageId) return bad("Paket wajib dipilih");
  try {
    const result = await computePrice({
      packageId: b.packageId,
      durationHours: b.durationHours || 1,
      addonCodes: b.addonCodes || [],
      couponCode: b.couponCode || null,
    });
    return ok({ breakdown: result.breakdown });
  } catch (e) {
    return bad(e.message);
  }
});
