import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

/** PATCH: ubah paket (superadmin). Harga berlaku untuk pemesanan berikutnya. */
export const PATCH = api(async (req, { params }) => {
  const user = await authed("SUPERADMIN");
  const b = await body(req);
  const data = {};
  for (const k of ["name", "description", "imageUrl", "badge"]) if (b[k] !== undefined) data[k] = b[k];
  for (const k of ["basePrice", "extraHourPrice", "maxParticipants", "sortOrder"]) if (b[k] !== undefined) data[k] = Number(b[k]);
  if (b.baseDurationHours !== undefined) data.baseDurationHours = Number(b.baseDurationHours);
  if (b.features !== undefined) data.features = JSON.stringify(b.features);
  if (b.includedAddons !== undefined) data.includedAddons = JSON.stringify(b.includedAddons);
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  if (b.isCustom !== undefined) data.isCustom = !!b.isCustom;

  const pkg = await db.zoomPackage.update({ where: { id: params.id }, data });
  await logActivity(user.id, "UPDATE_PACKAGE", "package", pkg.id, { name: pkg.name });
  return ok({ package: pkg });
});

/** DELETE: hapus paket (superadmin). Ditolak jika sudah ada pesanan. */
export const DELETE = api(async (req, { params }) => {
  const user = await authed("SUPERADMIN");
  const count = await db.booking.count({ where: { packageId: params.id } });
  if (count > 0) {
    await db.zoomPackage.update({ where: { id: params.id }, data: { isActive: false } });
    await logActivity(user.id, "DEACTIVATE_PACKAGE", "package", params.id);
    return ok({ message: "Paket memiliki riwayat pesanan, sehingga dinonaktifkan (tidak dihapus)." });
  }
  await db.zoomPackage.delete({ where: { id: params.id } });
  await logActivity(user.id, "DELETE_PACKAGE", "package", params.id);
  return ok({ message: "Paket dihapus." });
});
