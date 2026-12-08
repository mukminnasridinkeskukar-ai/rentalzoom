import { db } from "@/lib/db";
import { api, authed, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

export const DELETE = api(async (req, { params }) => {
  const admin = await authed("SUPERADMIN");
  await db.maintenanceSchedule.delete({ where: { id: params.id } });
  await logActivity(admin.id, "DELETE_SPECIAL_SCHEDULE", "maintenance", params.id);
  return ok({ message: "Jadwal khusus dihapus." });
});
