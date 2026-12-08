import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { notify, notifyStaff, logActivity } from "@/lib/notify";

/** PATCH: update pekerjaan virtual background oleh operator, atau revisi oleh konsumen. */
export const PATCH = api(async (req, { params }) => {
  const user = await authed();
  const b = await body(req);
  const vb = await db.virtualBackground.findUnique({ where: { id: params.id }, include: { user: true, booking: true } });
  if (!vb) return bad("Data tidak ditemukan", 404);
  const isOwner = vb.userId === user.id;
  const isOperator = user.role === "OPERATOR" || user.role === "SUPERADMIN";

  // Konsumen: ajukan revisi
  if (b.action === "request_revision") {
    if (!isOwner) return bad("Anda tidak memiliki hak akses", 403);
    if (!["REVIEW", "COMPLETED"].includes(vb.status)) return bad("Hasil belum tersedia untuk direview");
    const note = String(b.revisionNote || "").trim();
    if (!note) return bad("Catatan revisi wajib diisi");
    await db.virtualBackground.update({
      where: { id: vb.id },
      data: { status: "REVISION", revisionNote: note },
    });
    await notifyStaff("Revisi Virtual Background", `${vb.user.name} mengajukan revisi: ${note}`, "WARNING", "/operator/virtual-background");
    await logActivity(user.id, "REQUEST_VB_REVISION", "virtual_background", vb.id);
    return ok({ message: "Permintaan revisi terkirim." });
  }

  // Operator: update status & hasil
  if (!isOperator) return bad("Anda tidak memiliki hak akses", 403);
  const allowed = ["REQUESTED", "IN_PROGRESS", "REVIEW", "COMPLETED", "REJECTED"];
  const data = {};
  if (b.status) {
    if (!allowed.includes(b.status)) return bad("Status tidak valid");
    data.status = b.status;
    if (b.status === "COMPLETED" && !vb.resultUrl && !b.resultUrl) return bad("Unggah hasil desain sebelum menandai selesai");
  }
  if (b.resultUrl !== undefined) data.resultUrl = b.resultUrl;
  if (b.resultName !== undefined) data.resultName = b.resultName;
  if (b.operatorId !== undefined) data.operatorId = user.id;
  if (b.revisionNote !== undefined) data.revisionNote = b.revisionNote;

  const updated = await db.virtualBackground.update({ where: { id: vb.id }, data: { ...data, operatorId: user.id } });

  if (updated.status === "COMPLETED") {
    await notify(vb.userId, "Hasil Virtual Background Tersedia", `Desain virtual background Anda telah selesai dan dapat diunduh.`, "SUCCESS", "/app/virtual-background");
  } else if (updated.status === "REVIEW") {
    await notify(vb.userId, "Hasil Desain Dikirim", `Operator telah mengirimkan hasil desain untuk Anda review.`, "INFO", "/app/virtual-background");
  } else if (updated.status === "REJECTED") {
    await notify(vb.userId, "Permintaan Desain Ditolak", `Permintaan desain Anda ditolak operator. ${updated.revisionNote || ""}`, "DANGER", "/app/virtual-background");
  }
  await logActivity(user.id, "UPDATE_VB_" + updated.status, "virtual_background", vb.id);
  return ok({ item: updated, message: "Status pekerjaan diperbarui." });
});
