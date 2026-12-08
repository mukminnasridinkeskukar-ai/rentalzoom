import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { logActivity } from "@/lib/notify";

/** PATCH /api/tasks/[id] — operator memperbarui status tugasnya. */
export const PATCH = api(async (req, { params }) => {
  const user = await authed(["OPERATOR", "SUPERADMIN"]);
  const b = await body(req);
  const task = await db.operatorAssignment.findUnique({ where: { id: params.id }, include: { booking: true } });
  if (!task) return bad("Tugas tidak ditemukan", 404);
  if (user.role !== "SUPERADMIN" && task.operatorId !== user.id) return bad("Anda tidak berhak mengubah tugas ini", 403);
  const status = ["ASSIGNED", "IN_PROGRESS", "DONE", "CANCELLED"].includes(b.status) ? b.status : null;
  if (!status) return bad("Status tidak valid");

  const data = { status };
  if (status === "IN_PROGRESS" && !task.startedAt) data.startedAt = new Date();
  if (status === "DONE") {
    data.finishedAt = new Date();
    if (!task.startedAt) data.startedAt = task.createdAt;
    await db.operatorProfile.updateMany({ where: { userId: task.operatorId }, data: { completedTasks: { increment: 1 } } });
  }
  await db.operatorAssignment.update({ where: { id: task.id }, data });
  await logActivity(user.id, "UPDATE_TASK_" + status, "assignment", task.id, { booking: task.booking.bookingNumber });
  return ok({ message: "Status tugas diperbarui." });
});
