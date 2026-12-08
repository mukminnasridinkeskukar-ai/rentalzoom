import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { api, authed, body, bad, ok } from "@/lib/api";
import { notify, logActivity } from "@/lib/notify";
import { createZoomMeetingApi } from "@/lib/zoom";

/** PUT: operator menyimpan info Zoom Meeting (manual atau via Zoom API). */
export const PUT = api(async (req, { params }) => {
  const user = await authed(["OPERATOR", "SUPERADMIN"]);
  const b = await body(req);
  const booking = await db.booking.findUnique({
    where: { id: params.id },
    include: { schedule: true, user: true },
  });
  if (!booking) return bad("Pesanan tidak ditemukan", 404);
  if (!["APPROVED", "ONGOING", "PENDING_APPROVAL"].includes(booking.status))
    return bad("Meeting hanya dapat disiapkan pada pesanan yang disetujui");

  let source = "MANUAL";
  let meetingId = b.meetingId || null;
  let passcode = b.passcode || null;
  let joinUrl = b.joinUrl || null;
  let hostInfo = b.hostInfo || null;

  // Integrasi Zoom API bila dikonfigurasi dan diminta
  if (b.useZoomApi) {
    const sch = booking.schedule.find((x) => x.status !== "CANCELLED") || booking.schedule[0];
    const startAt = sch ? new Date(sch.date + "T00:00:00+07:00") : new Date();
    if (sch) startAt.setMinutes(sch.startMinutes);
    const apiResult = await createZoomMeetingApi({
      topic: booking.eventName,
      startAt,
      durationMinutes: sch ? sch.endMinutes - sch.startMinutes : 60,
    });
    if (apiResult) {
      source = apiResult.source;
      meetingId = apiResult.meetingId;
      passcode = apiResult.passcode;
      joinUrl = apiResult.joinUrl;
      hostInfo = apiResult.hostInfo;
    }
  }

  if (!joinUrl) return bad("Link Zoom wajib diisi (atau aktifkan integrasi Zoom API)");
  if (!meetingId) return bad("Meeting ID wajib diisi");

  const sch = booking.schedule.find((x) => x.status !== "CANCELLED") || booking.schedule[0];
  const startAt = sch ? new Date(sch.date + "T00:00:00+07:00") : null;
  if (sch) startAt.setMinutes(sch.startMinutes);
  const endAt = sch ? new Date(sch.date + "T00:00:00+07:00") : null;
  if (sch) endAt.setMinutes(sch.endMinutes);

  const isNew = !booking.meeting;
  await db.zoomMeeting.upsert({
    where: { bookingId: booking.id },
    create: {
      bookingId: booking.id, meetingId, passcode, joinUrl,
      hostInfo: hostInfo || null, source,
      startAt, endAt, operatorNote: b.operatorNote || null, status: "SCHEDULED",
    },
    update: {
      meetingId, passcode, joinUrl,
      hostInfo: hostInfo === undefined ? undefined : hostInfo,
      source,
      startAt, endAt,
      operatorNote: b.operatorNote === undefined ? undefined : b.operatorNote,
      status: b.status || (booking.meeting?.status === "ENDED" ? "ENDED" : "SCHEDULED"),
    },
  });

  await notify(
    booking.userId,
    isNew ? "Link Zoom Tersedia" : "Informasi Meeting Diperbarui",
    `Informasi Zoom untuk pesanan ${booking.bookingNumber} (${booking.eventName}) telah ${isNew ? "tersedia" : "diperbarui"}. Silakan cek halaman pesanan Anda.`,
    "SUCCESS",
    "/app/pesanan/" + booking.id
  );
  await logActivity(user.id, isNew ? "CREATE_MEETING" : "UPDATE_MEETING", "booking", booking.id, {
    bookingNumber: booking.bookingNumber, meetingId, source,
  });

  return ok({ message: `Informasi meeting disimpan (${source === "ZOOM_API" ? "via Zoom API" : "manual"}). Konsumen telah dinotifikasi.` });
});
