import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { notify, notifyStaff, logActivity } from "@/lib/notify";
import { assertNoConflict } from "@/lib/pricing";
import { getSettings } from "@/lib/settings";
import { minutesToHHmm, formatDate } from "@/lib/constants";

async function loadBooking(id) {
  const booking = await db.booking.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, name: true, email: true, whatsapp: true, customerProfile: true } },
      package: true,
      schedule: true,
      addons: true,
      meeting: true,
      payments: { orderBy: { createdAt: "desc" }, include: { bankAccount: true, verifiedBy: { select: { name: true } } } },
      invoice: true,
      assignments: { include: { operator: { select: { id: true, name: true, whatsapp: true } } } },
      refunds: true,
      statusHistory: { orderBy: { createdAt: "asc" } },
      virtualBackgrounds: true,
    },
  });
  if (!booking) throw Object.assign(new Error("Pesanan tidak ditemukan"), { status: 404 });
  return booking;
}

export const GET = api(async (req, { params }) => {
  const user = await authed();
  const booking = await loadBooking(params.id);
  const isOwner = booking.userId === user.id;
  const isStaff = user.role === "SUPERADMIN" || user.role === "OPERATOR";
  if (!isOwner && !isStaff) throw Object.assign(new Error("Anda tidak memiliki hak akses"), { status: 403 });

  // Konsumen tidak boleh melihat catatan internal operator
  const safe = { ...booking };
  // Jadwal aktif (non-cancelled) di depan
  if (safe.schedule?.length > 1) safe.schedule = [...safe.schedule].sort((x, y) => (x.status === "CANCELLED") - (y.status === "CANCELLED"));
  if (!isStaff) {
    delete safe.internalNote;
    if (safe.meeting) {
      // Host info hanya bila diizinkan (assignment HOST/COHOST untuk konsumen)
      const hostGrant = booking.assignments.some((a) => ["HOST", "COHOST"].includes(a.taskType));
      if (!hostGrant && safe.meeting.hostInfo) safe.meeting.hostInfo = null;
    }
    safe.priceSnapshot = booking.priceSnapshot;
  }
  return NextResponse.json({ ok: true, booking: safe });
});

/** PATCH: aksi pada pesanan oleh konsumen / operator / admin. */
export const PATCH = api(async (req, { params }) => {
  const user = await authed();
  const b = await body(req);
  const action = String(b.action || "");
  const booking = await loadBooking(params.id);
  const isOwner = booking.userId === user.id;
  const isAdmin = user.role === "SUPERADMIN";
  const isOperator = user.role === "OPERATOR" || isAdmin;
  const settings = await getSettings();

  const addLog = (toStatus, note) =>
    db.bookingStatusLog.create({
      data: { bookingId: booking.id, fromStatus: booking.status, toStatus, note, byUserId: user.id, byName: user.name },
    });

  switch (action) {
    // ---------- KONSUMEN ----------
    case "upload_proof": {
      if (!isOwner) return bad("Anda tidak memiliki hak akses", 403);
      if (booking.status !== "PENDING_PAYMENT") return bad("Pesanan tidak sedang menunggu pembayaran");
      if (!b.proofUrl) return bad("Bukti transfer wajib diunggah");
      const payment = booking.payments.find((p) => ["PENDING", "PENDING_VERIFICATION", "REJECTED"].includes(p.status));
      if (!payment) return bad("Tidak ada tagihan aktif");
      await db.payment.update({
        where: { id: payment.id },
        data: { status: "PENDING_VERIFICATION", proofUrl: b.proofUrl, bankAccountId: b.bankAccountId || null, reference: b.reference || null, note: b.note || null, paidAt: new Date() },
      });
      await db.invoice.updateMany({ where: { bookingId: booking.id }, data: { status: "PENDING_VERIFICATION" } });
      await notifyStaff("Bukti Pembayaran Diterima", `Konsumen ${booking.user.name} mengunggah bukti pembayaran untuk pesanan ${booking.bookingNumber}. Segera verifikasi.`, "WARNING", `/operator/pesanan/${booking.id}`);
      await notify(user.id, "Pembayaran Diterima", `Bukti pembayaran untuk pesanan ${booking.bookingNumber} diterima dan sedang diverifikasi operator.`, "INFO", "/app/pesanan/" + booking.id);
      await logActivity(user.id, "UPLOAD_PROOF", "booking", booking.id, { bookingNumber: booking.bookingNumber });
      return ok({ message: "Bukti pembayaran terkirim, menunggu verifikasi operator." });
    }

    case "request_reschedule": {
      if (!isOwner) return bad("Anda tidak memiliki hak akses", 403);
      if (!["PENDING_PAYMENT", "PENDING_APPROVAL", "APPROVED"].includes(booking.status))
        return bad("Perubahan jadwal hanya dapat diajukan sebelum meeting berlangsung");
      if (!b.date || b.startMinutes === undefined || !b.durationHours)
        return bad("Tanggal, jam, dan durasi baru wajib diisi");
      const endMinutes = Number(b.startMinutes) + Math.round(Number(b.durationHours) * 60);
      await assertNoConflict({ date: b.date, startMinutes: Number(b.startMinutes), endMinutes, excludeBookingId: booking.id, buffer: settings.bufferMinutes || 0 });
      await db.booking.update({
        where: { id: booking.id },
        data: { rescheduleProposed: JSON.stringify({ date: b.date, startMinutes: Number(b.startMinutes), endMinutes, durationHours: Number(b.durationHours) }), rescheduleStatus: "PENDING" },
      });
      await notifyStaff("Permintaan Perubahan Jadwal", `${booking.user.name} mengajukan perubahan jadwal untuk pesanan ${booking.bookingNumber} ke ${formatDate(b.date)} ${minutesToHHmm(b.startMinutes)}.`, "WARNING", `/operator/pesanan/${booking.id}`);
      await logActivity(user.id, "REQUEST_RESCHEDULE", "booking", booking.id, { bookingNumber: booking.bookingNumber });
      return ok({ message: "Permintaan perubahan jadwal terkirim, menunggu persetujuan operator." });
    }

    case "cancel": {
      if (!isOwner && !isStaff) return bad("Anda tidak memiliki hak akses", 403);
      if (!["PENDING_PAYMENT", "PENDING_APPROVAL", "APPROVED"].includes(booking.status))
        return bad("Pesanan tidak dapat dibatalkan pada status saat ini");
      const reason = String(b.reason || "").slice(0, 500) || (isOwner ? "Dibatalkan konsumen" : `Dibatalkan oleh ${user.name}`);
      const paid = booking.payments.find((p) => p.status === "SUCCESS");
      await db.$transaction([
        db.booking.update({ where: { id: booking.id }, data: { status: "CANCELLED", cancelReason: reason } }),
        db.bookingSchedule.updateMany({ where: { bookingId: booking.id }, data: { status: "CANCELLED" } }),
        db.payment.updateMany({ where: { bookingId: booking.id, status: { in: ["PENDING", "PENDING_VERIFICATION"] } }, data: { status: "EXPIRED" } }),
        ...(booking.meeting ? [db.zoomMeeting.update({ where: { id: booking.meeting.id }, data: { status: "CANCELLED" } })] : []),
        ...(paid ? [db.refund.create({ data: { paymentId: paid.id, bookingId: booking.id, amount: paid.amount, reason, status: "REQUESTED" } })] : []),
        addLog("CANCELLED", reason),
      ]);
      await notify(booking.userId, "Pesanan Dibatalkan", `Pesanan ${booking.bookingNumber} telah dibatalkan.${paid ? " Permintaan refund sedang diproses." : ""}`, "DANGER", "/app/pesanan/" + booking.id);
      await logActivity(user.id, "CANCEL_BOOKING", "booking", booking.id, { bookingNumber: booking.bookingNumber, reason });
      return ok({ message: "Pesanan dibatalkan." + (paid ? " Refund akan diproses admin." : "") });
    }

    // ---------- OPERATOR / ADMIN ----------
    case "verify_payment": {
      if (!isOperator) return bad("Anda tidak memiliki hak akses", 403);
      const payment = booking.payments.find((p) => ["PENDING_VERIFICATION", "REJECTED"].includes(p.status));
      if (!payment) return bad("Tidak ada pembayaran yang menunggu verifikasi");
      const approve = !!b.approve;
      const note = String(b.note || "").slice(0, 500);

      if (approve) {
        await db.$transaction([
          db.payment.update({ where: { id: payment.id }, data: { status: "SUCCESS", verifiedById: user.id, verifiedAt: new Date() } }),
          db.booking.update({ where: { id: booking.id }, data: { status: "PENDING_APPROVAL" } }),
          db.invoice.updateMany({ where: { bookingId: booking.id }, data: { status: "PAID" } }),
          db.bookingSchedule.updateMany({ where: { bookingId: booking.id, status: { not: "CANCELLED" } }, data: { status: "CONFIRMED" } }),
          addLog("PENDING_APPROVAL", "Pembayaran terverifikasi, menunggu persetujuan pesanan"),
        ]);
        await notify(booking.userId, "Pembayaran Berhasil", `Pembayaran untuk pesanan ${booking.bookingNumber} telah terverifikasi. Pesanan menunggu persetujuan operator.`, "SUCCESS", "/app/pesanan/" + booking.id);
        await logActivity(user.id, "VERIFY_PAYMENT_OK", "payment", payment.id, { bookingNumber: booking.bookingNumber });
        return ok({ message: "Pembayaran terverifikasi. Pesanan menunggu persetujuan." });
      } else {
        await db.$transaction([
          db.payment.update({ where: { id: payment.id }, data: { status: "REJECTED", verifiedById: user.id, verifiedAt: new Date(), note: note || "Bukti tidak valid" } }),
          db.invoice.updateMany({ where: { bookingId: booking.id }, data: { status: "REJECTED" } }),
          addLog(booking.status, "Pembayaran ditolak: " + (note || "bukti tidak valid")),
        ]);
        await notify(booking.userId, "Pembayaran Ditolak", `Pembayaran untuk pesanan ${booking.bookingNumber} ditolak. ${note || "Silakan unggah ulang bukti transfer yang benar."}`, "DANGER", "/app/pesanan/" + booking.id);
        await logActivity(user.id, "VERIFY_PAYMENT_REJECT", "payment", payment.id, { bookingNumber: booking.bookingNumber, note });
        return ok({ message: "Pembayaran ditolak." });
      }
    }

    case "approve": {
      if (!isOperator) return bad("Anda tidak memiliki hak akses", 403);
      const paidOk = booking.payments.some((p) => p.status === "SUCCESS");
      if (!paidOk) return bad("Pembayaran belum terverifikasi, pesanan tidak dapat disetujui");
      if (!["PENDING_APPROVAL", "APPROVED"].includes(booking.status)) return bad("Status pesanan tidak dapat disetujui");

      // Cek ulang konflik jadwal sebelum menyetujui
      for (const s of booking.schedule) {
        await assertNoConflict({ date: s.date, startMinutes: s.startMinutes, endMinutes: s.endMinutes, excludeBookingId: booking.id, buffer: settings.bufferMinutes || 0 });
      }

      const internalNote = String(b.internalNote || "").slice(0, 1000);
      const updated = await db.$transaction([
        db.booking.update({ where: { id: booking.id }, data: { status: "APPROVED", ...(internalNote ? { internalNote } : {}) } }),
        db.bookingSchedule.updateMany({ where: { bookingId: booking.id, status: { not: "CANCELLED" } }, data: { status: "CONFIRMED" } }),
        db.zoomMeeting.upsert({
          where: { bookingId: booking.id },
          create: { bookingId: booking.id, status: "SCHEDULED" },
          update: {},
        }),
        addLog("APPROVED", "Pesanan disetujui oleh operator. Menunggu penyiapan Zoom Meeting."),
      ]);

      // Auto-assign operator jika dipilih
      if (b.operatorId) {
        await db.operatorAssignment.create({
          data: { bookingId: booking.id, operatorId: b.operatorId, taskType: booking.addons.some((a) => a.name.toLowerCase().includes("operator")) ? "HOST" : "TECHNICAL", status: "ASSIGNED" },
        });
      }
      await notify(booking.userId, "Pesanan Disetujui", `Pesanan ${booking.bookingNumber} telah disetujui. Link Zoom akan tersedia setelah meeting disiapkan oleh operator.`, "SUCCESS", "/app/pesanan/" + booking.id);
      await logActivity(user.id, "APPROVE_BOOKING", "booking", booking.id, { bookingNumber: booking.bookingNumber });
      return ok({ message: "Pesanan disetujui. Silakan siapkan Zoom Meeting." });
    }

    case "reject": {
      if (!isOperator) return bad("Anda tidak memiliki hak akses", 403);
      const reason = String(b.reason || "").trim();
      if (!reason || reason.length < 5) return bad("Alasan penolakan wajib diisi (min. 5 karakter)");
      await db.$transaction([
        db.booking.update({ where: { id: booking.id }, data: { status: "REJECTED", rejectReason: reason } }),
        db.bookingSchedule.updateMany({ where: { bookingId: booking.id }, data: { status: "CANCELLED" } }),
        db.payment.updateMany({ where: { bookingId: booking.id, status: { in: ["PENDING", "PENDING_VERIFICATION"] } }, data: { status: "EXPIRED" } }),
        addLog("REJECTED", "Ditolak: " + reason),
      ]);
      const paid = booking.payments.find((p) => p.status === "SUCCESS");
      if (paid) await db.refund.create({ data: { paymentId: paid.id, bookingId: booking.id, amount: paid.amount, reason, status: "REQUESTED" } });
      await notify(booking.userId, "Pesanan Ditolak", `Pesanan ${booking.bookingNumber} ditolak. Alasan: ${reason}`, "DANGER", "/app/pesanan/" + booking.id);
      await logActivity(user.id, "REJECT_BOOKING", "booking", booking.id, { bookingNumber: booking.bookingNumber, reason });
      return ok({ message: "Pesanan ditolak." });
    }

    case "request_fix": {
      if (!isOperator) return bad("Anda tidak memiliki hak akses", 403);
      const note = String(b.note || "").trim();
      if (!note) return bad("Catatan perbaikan wajib diisi");
      await db.booking.update({ where: { id: booking.id }, data: { internalNote: note } });
      await notify(booking.userId, "Perbaikan Data Diperlukan", `Operator meminta perbaikan data untuk pesanan ${booking.bookingNumber}: ${note}`, "WARNING", "/app/pesanan/" + booking.id);
      await logActivity(user.id, "REQUEST_FIX", "booking", booking.id, { bookingNumber: booking.bookingNumber });
      return ok({ message: "Catatan perbaikan dikirim ke konsumen." });
    }

    case "apply_reschedule": {
      if (!isOperator) return bad("Anda tidak memiliki hak akses", 403);
      if (booking.rescheduleStatus !== "PENDING" || !booking.rescheduleProposed)
        return bad("Tidak ada permintaan perubahan jadwal aktif");
      const prop = JSON.parse(booking.rescheduleProposed);
      const accept = !!b.accept;
      if (accept) {
        await assertNoConflict({ date: prop.date, startMinutes: prop.startMinutes, endMinutes: prop.endMinutes, excludeBookingId: booking.id, buffer: settings.bufferMinutes || 0 });
        const old = booking.schedule[0];
        await db.$transaction([
          db.bookingSchedule.updateMany({ where: { bookingId: booking.id }, data: { status: "CANCELLED" } }),
          db.bookingSchedule.create({ data: { bookingId: booking.id, date: prop.date, startMinutes: prop.startMinutes, endMinutes: prop.endMinutes, status: booking.status === "APPROVED" ? "CONFIRMED" : "RESERVED" } }),
          db.booking.update({ where: { id: booking.id }, data: { rescheduleStatus: "APPLIED", rescheduleProposed: null } }),
          ...(booking.meeting ? [db.zoomMeeting.update({ where: { id: booking.meeting.id }, data: { status: "SCHEDULED" } })] : []),
          addLog(booking.status, `Jadwal diubah ke ${formatDate(prop.date)} ${minutesToHHmm(prop.startMinutes)}`),
        ]);
        await notify(booking.userId, "Jadwal Berubah", `Jadwal pesanan ${booking.bookingNumber} diubah ke ${formatDate(prop.date)}, ${minutesToHHmm(prop.startMinutes)}.`, "WARNING", "/app/pesanan/" + booking.id);
      } else {
        await db.booking.update({ where: { id: booking.id }, data: { rescheduleStatus: "REJECTED", rescheduleProposed: null } });
        await notify(booking.userId, "Perubahan Jadwal Ditolak", `Permintaan perubahan jadwal untuk pesanan ${booking.bookingNumber} tidak disetujui operator.`, "DANGER", "/app/pesanan/" + booking.id);
      }
      await logActivity(user.id, accept ? "APPLY_RESCHEDULE" : "REJECT_RESCHEDULE", "booking", booking.id, { bookingNumber: booking.bookingNumber });
      return ok({ message: accept ? "Jadwal berhasil diubah." : "Permintaan perubahan jadwal ditolak." });
    }

    case "start_meeting": {
      if (!isOperator) return bad("Anda tidak memiliki hak akses", 403);
      if (booking.status !== "APPROVED") return bad("Pesanan belum disetujui");
      await db.$transaction([
        db.booking.update({ where: { id: booking.id }, data: { status: "ONGOING" } }),
        db.bookingSchedule.updateMany({ where: { bookingId: booking.id, status: { not: "CANCELLED" } }, data: { status: "ONGOING" } }),
        ...(booking.meeting ? [db.zoomMeeting.update({ where: { id: booking.meeting.id }, data: { status: "ONGOING" } })] : []),
        addLog("ONGOING", "Meeting sedang berlangsung"),
      ]);
      await notify(booking.userId, "Meeting Berlangsung", `Meeting untuk pesanan ${booking.bookingNumber} sedang berlangsung.`, "INFO", "/app/pesanan/" + booking.id);
      await logActivity(user.id, "START_MEETING", "booking", booking.id, { bookingNumber: booking.bookingNumber });
      return ok({ message: "Status diubah menjadi sedang berlangsung." });
    }

    case "complete": {
      if (!isOperator) return bad("Anda tidak memiliki hak akses", 403);
      if (!["APPROVED", "ONGOING"].includes(booking.status)) return bad("Pesanan tidak dapat diselesaikan");
      await db.$transaction([
        db.booking.update({ where: { id: booking.id }, data: { status: "COMPLETED" } }),
        db.bookingSchedule.updateMany({ where: { bookingId: booking.id, status: { not: "CANCELLED" } }, data: { status: "DONE" } }),
        ...(booking.meeting ? [db.zoomMeeting.update({ where: { id: booking.meeting.id }, data: { status: "ENDED" } })] : []),
        db.operatorAssignment.updateMany({ where: { bookingId: booking.id, status: { in: ["ASSIGNED", "IN_PROGRESS"] } }, data: { status: "DONE", finishedAt: new Date() } }),
        addLog("COMPLETED", "Meeting selesai"),
      ]);
      await db.operatorProfile.updateMany({
        where: { userId: { in: booking.assignments.map((a) => a.operatorId) } },
        data: { completedTasks: { increment: 1 } },
      });
      await notify(booking.userId, "Meeting Selesai", `Meeting untuk pesanan ${booking.bookingNumber} telah selesai. Terima kasih telah menggunakan layanan kami.`, "SUCCESS", "/app/pesanan/" + booking.id);
      await logActivity(user.id, "COMPLETE_BOOKING", "booking", booking.id, { bookingNumber: booking.bookingNumber });
      return ok({ message: "Pesanan ditandai selesai." });
    }

    default:
      return bad("Aksi tidak dikenali");
  }
});
