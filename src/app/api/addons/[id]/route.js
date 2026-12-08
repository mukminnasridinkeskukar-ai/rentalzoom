import { db } from "@/lib/db";
import { api, authed, body, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

/** PATCH: ubah layanan tambahan (superadmin). */
export const PATCH = api(async (req, { params }) => {
  const user = await authed("SUPERADMIN");
  const b = await body(req);
  const data = {};
  if (b.name !== undefined) data.name = b.name;
  if (b.description !== undefined) data.description = b.description;
  if (b.price !== undefined) data.price = Math.max(0, Number(b.price));
  if (b.isActive !== undefined) data.isActive = !!b.isActive;
  const addon = await db.addonService.update({ where: { id: params.id }, data });
  await logActivity(user.id, "UPDATE_ADDON", "addon", addon.id);
  return ok({ addon, message: "Layanan tambahan diperbarui." });
});

/** DELETE: nonaktifkan/hapus layanan tambahan (superadmin). */
export const DELETE = api(async (req, { params }) => {
  const user = await authed("SUPERADMIN");
  const used = await db.bookingAddon.count({ where: { addonId: params.id } });
  if (used > 0) {
    await db.addonService.update({ where: { id: params.id }, data: { isActive: false } });
    return ok({ message: "Layanan dipakai transaksi, dinonaktifkan saja." });
  }
  await db.addonService.delete({ where: { id: params.id } });
  await logActivity(user.id, "DELETE_ADDON", "addon", params.id);
  return ok({ message: "Layanan dihapus." });
});
