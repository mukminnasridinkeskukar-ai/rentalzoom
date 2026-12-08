"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPatch, apiPut, uploadFile } from "@/components/client";
import { Card, CardTitle, Badge, Button, Modal, Input, Textarea, Select, LoadingPage, useToast, ErrorState } from "@/components/ui";
import { BOOKING_STATUS, PAYMENT_STATUS, TASK_TYPE, formatRupiah, formatDateTime, formatDate, minutesToHHmm } from "@/lib/constants";

export default function OperatorBookingDetail({ bookingId }) {
  const toast = useToast();
  const [b, setB] = useState(null);
  const [err, setErr] = useState(null);
  const [operators, setOperators] = useState([]);
  const [busy, setBusy] = useState(false);
  const [modal, setModal] = useState(null); // reject | verify | meeting | assign | fix | reschedule
  const [form, setForm] = useState({ reason: "", note: "", meetingId: "", passcode: "", joinUrl: "", hostInfo: "", operatorNote: "", useZoomApi: false, operatorId: "", taskType: "HOST" });

  const load = () => {
    apiGet("/api/bookings/" + bookingId).then((r) => setB(r.booking)).catch((e) => setErr(e.message));
    apiGet("/api/operators").then((r) => setOperators(r.users)).catch(() => {});
  };
  useEffect(() => { load(); }, [bookingId]);

  if (err) return <ErrorState message={err} onRetry={() => { setErr(null); load(); }} />;
  if (!b) return <LoadingPage />;

  const sch = (b.schedule.find((x) => x.status !== "CANCELLED") || b.schedule[0]);
  const meta = BOOKING_STATUS[b.status] || {};
  const verifyPayment = b.payments.find((p) => p.status === "PENDING_VERIFICATION");
  const paid = b.payments.find((p) => p.status === "SUCCESS");
  const canAct = b.status !== "COMPLETED" && b.status !== "CANCELLED";

  const act = async (fn) => {
    setBusy(true);
    try {
      const r = await fn();
      toast.success(r.message || "Berhasil");
      setModal(null);
      load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  const openModal = (name) => {
    if (name === "meeting" && b.meeting) {
      setForm((f) => ({ ...f, meetingId: b.meeting.meetingId || "", passcode: b.meeting.passcode || "", joinUrl: b.meeting.joinUrl || "", hostInfo: b.meeting.hostInfo || "", operatorNote: b.meeting.operatorNote || "" }));
    }
    setModal(name);
  };

  const titleMap = { reject: "Tolak Pesanan", verify: "Verifikasi Pembayaran", meeting: "Informasi Zoom Meeting", assign: "Tugaskan Operator", fix: "Minta Perbaikan Data", reschedule: "Perubahan Jadwal Diajukan" };

  return (
    <div className="space-y-5">
      {/* Header + aksi */}
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-extrabold text-slate-800">{b.eventName}</h2>
              <Badge color={meta.color}>{meta.label}</Badge>
              {b.rescheduleStatus === "PENDING" && <Badge color="violet">Permintaan ubah jadwal</Badge>}
            </div>
            <p className="text-xs text-slate-400 font-mono mt-1">{b.bookingNumber} • Konsumen: <b>{b.user?.name}</b> ({b.user?.email}) • WA: {b.user?.whatsapp || b.contactWhatsapp || "-"}</p>
            {b.rejectReason && <p className="mt-2 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 border border-red-100"><b>Alasan penolakan:</b> {b.rejectReason}</p>}
            {b.internalNote && <p className="mt-2 text-sm text-slate-600 bg-slate-100 rounded-lg px-3 py-2"><b>Catatan internal:</b> {b.internalNote}</p>}
          </div>
          {canAct && (
            <div className="flex flex-wrap gap-2">
              {verifyPayment && <Button variant="success" onClick={() => openModal("verify")}>Verifikasi Pembayaran</Button>}
              {b.status === "PENDING_APPROVAL" && <Button onClick={() => openModal("assign")}>Setujui Pesanan</Button>}
              {b.status === "PENDING_APPROVAL" && <Button variant="danger" onClick={() => openModal("reject")}>Tolak</Button>}
              {["APPROVED", "ONGOING"].includes(b.status) && <Button onClick={() => openModal("meeting")}>{b.meeting?.joinUrl ? "Ubah Info Meeting" : "Siapkan Zoom Meeting"}</Button>}
              {b.status === "APPROVED" && <Button variant="purple" onClick={() => act(() => apiPatch("/api/bookings/" + bookingId, { action: "start_meeting" }))}>Mulai Meeting</Button>}
              {["APPROVED", "ONGOING"].includes(b.status) && <Button variant="success" onClick={() => act(() => apiPatch("/api/bookings/" + bookingId, { action: "complete" }))}>Tandai Selesai</Button>}
              {b.status === "PENDING_APPROVAL" && <Button variant="outline" onClick={() => openModal("fix")}>Minta Perbaikan</Button>}
            </div>
          )}
        </div>
      </Card>

      {/* Permintaan ubah jadwal */}
      {b.rescheduleStatus === "PENDING" && (
        <Card className="border-violet-300 bg-violet-50/50">
          <CardTitle subtitle="Konsumen mengajukan perubahan jadwal">Permintaan Perubahan Jadwal</CardTitle>
          {(() => { const p = JSON.parse(b.rescheduleProposed || "{}"); return (
            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm font-semibold text-slate-700">Jadwal baru: {formatDate(p.date)} • {minutesToHHmm(p.startMinutes)} - {minutesToHHmm(p.endMinutes)} ({p.durationHours} jam)</p>
              <div className="flex gap-2">
                <Button variant="success" size="sm" loading={busy} onClick={() => act(() => apiPatch("/api/bookings/" + bookingId, { action: "apply_reschedule", accept: true }))}>Setujui</Button>
                <Button variant="outline" size="sm" loading={busy} onClick={() => act(() => apiPatch("/api/bookings/" + bookingId, { action: "apply_reschedule", accept: false }))}>Tolak</Button>
              </div>
            </div>
          ); })()}
        </Card>
      )}

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Detail */}
        <Card className="lg:col-span-2">
          <CardTitle>Detail Pesanan</CardTitle>
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
            {[
              ["Paket", b.packageName], ["Jenis Acara", b.eventType || "-"],
              ["Tanggal", sch ? formatDate(sch.date) : "-"],
              ["Waktu", sch ? `${minutesToHHmm(sch.startMinutes)} - ${minutesToHHmm(sch.endMinutes)} WIB` : "-"],
              ["Peserta", b.participants + " orang"], ["Organisasi", b.organization || "-"],
              ["WA Penanggung Jawab", b.contactWhatsapp || "-"],
              ["Reservasi berlaku s.d.", b.reservationExpiry && b.status === "PENDING_PAYMENT" ? formatDateTime(b.reservationExpiry) : "-"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-dashed border-slate-100 pb-2">
                <span className="text-slate-400">{k}</span><span className="font-semibold text-slate-700 text-right">{v}</span>
              </div>
            ))}
          </div>
          {b.description && <p className="mt-3 text-sm text-slate-600"><b>Deskripsi:</b> {b.description}</p>}
          {b.notes && <p className="mt-2 text-sm text-slate-600 whitespace-pre-wrap"><b>Catatan konsumen:</b> {b.notes}</p>}
          {(b.addons || []).length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {b.addons.map((a, i) => <Badge key={i} color={a.included ? "green" : "purple"}>{a.name}{a.included ? " (termasuk)" : ""}</Badge>)}
            </div>
          )}
          {b.logoUrl && <img src={b.logoUrl} alt="Logo" className="mt-3 h-14 rounded-lg border border-slate-200 object-contain bg-white" />}
        </Card>

        <div className="space-y-5">
          {/* Pembayaran */}
          <Card>
            <CardTitle>Pembayaran</CardTitle>
            <div className="space-y-2.5">
              {b.payments.map((p) => {
                const pm = PAYMENT_STATUS[p.status] || {};
                return (
                  <div key={p.id} className="rounded-xl border border-slate-200 p-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-mono text-slate-400">{p.paymentNumber}</span>
                      <Badge color={pm.color}>{pm.label}</Badge>
                    </div>
                    <p className="text-sm font-bold text-slate-700 mt-1">{formatRupiah(p.amount)}</p>
                    {p.proofUrl && (
                      <a href={p.proofUrl} target="_blank" className="mt-2 block">
                        <img src={p.proofUrl} alt="Bukti" className="max-h-40 rounded-lg border border-slate-200 object-contain w-full bg-slate-50" />
                        <span className="text-xs font-bold text-brand-600 hover:underline">Buka bukti transfer</span>
                      </a>
                    )}
                    {p.note && <p className="text-[11px] text-slate-500 mt-1">Catatan: {p.note}</p>}
                    {p.verifiedBy && <p className="text-[10px] text-slate-400 mt-1">Diverifikasi {p.verifiedBy.name} • {formatDateTime(p.verifiedAt)}</p>}
                  </div>
                );
              })}
              {b.payments.length === 0 && <p className="text-sm text-slate-400">Belum ada tagihan.</p>}
            </div>
          </Card>

          {/* Tugas operator */}
          <Card>
            <CardTitle>Operator Ditugaskan</CardTitle>
            {(b.assignments || []).length === 0 ? <p className="text-sm text-slate-400">Belum ada operator ditugaskan.</p> : (
              <div className="space-y-2">
                {b.assignments.map((a) => (
                  <div key={a.id} className="rounded-xl border border-slate-200 p-3 flex items-center justify-between">
                    <div>
                      <p className="text-sm font-bold text-slate-700">{a.operator?.name}</p>
                      <p className="text-[11px] text-slate-400">{TASK_TYPE[a.taskType]} • {formatDateTime(a.createdAt)}</p>
                    </div>
                    <Badge color={{ ASSIGNED: "amber", IN_PROGRESS: "blue", DONE: "green", CANCELLED: "gray" }[a.status]}>{{ ASSIGNED: "Ditugaskan", IN_PROGRESS: "Dikerjakan", DONE: "Selesai", CANCELLED: "Batal" }[a.status]}</Badge>
                  </div>
                ))}
              </div>
            )}
          </Card>

          {/* Refund */}
          {(b.refunds || []).length > 0 && (
            <Card><CardTitle>Refund</CardTitle>
              {b.refunds.map((r) => <p key={r.id} className="text-sm text-slate-600">{formatRupiah(r.amount)} — {r.status === "PROCESSED" ? "diproses" : r.status === "REJECTED" ? "ditolak" : "menunggu admin"}</p>)}
            </Card>
          )}
        </div>
      </div>

      {/* Meeting aktif */}
      {b.meeting?.joinUrl && (
        <Card className="border-emerald-300 bg-emerald-50/40">
          <CardTitle subtitle={`Sumber: ${b.meeting.source === "ZOOM_API" ? "Zoom API" : "Input manual"} • Status: ${b.meeting.status}`}>Informasi Zoom Meeting</CardTitle>
          <div className="grid sm:grid-cols-3 gap-3 text-sm">
            <div className="rounded-xl bg-white border border-slate-200 p-3"><p className="text-[10px] text-slate-400 font-bold">MEETING ID</p><p className="font-mono font-bold">{b.meeting.meetingId}</p></div>
            <div className="rounded-xl bg-white border border-slate-200 p-3"><p className="text-[10px] text-slate-400 font-bold">PASSCODE</p><p className="font-mono font-bold">{b.meeting.passcode || "—"}</p></div>
            <div className="rounded-xl bg-white border border-slate-200 p-3"><p className="text-[10px] text-slate-400 font-bold">HOST INFO</p><p className="font-semibold truncate">{b.meeting.hostInfo || "Operator"}</p></div>
            <div className="rounded-xl bg-brand-600 text-white p-3 sm:col-span-3"><p className="text-[10px] text-white/70 font-bold">JOIN URL</p><p className="font-mono text-sm break-all">{b.meeting.joinUrl}</p></div>
          </div>
        </Card>
      )}

      {/* Riwayat status */}
      <Card>
        <CardTitle>Riwayat Perubahan Pesanan</CardTitle>
        <div className="space-y-2.5">
          {(b.statusHistory || []).map((h, i) => (
            <div key={i} className="text-sm flex flex-wrap items-center gap-2">
              <Badge color="gray">{h.toStatus.replace(/_/g, " ")}</Badge>
              <span className="text-xs text-slate-400">{formatDateTime(h.createdAt)} • {h.byName || "sistem"}</span>
              {h.note && <span className="text-xs text-slate-500">— {h.note}</span>}
            </div>
          ))}
        </div>
      </Card>

      {/* ===== Modals ===== */}
      <Modal open={modal === "verify"} onClose={() => setModal(null)} title="Verifikasi Pembayaran" size="lg">
        {verifyPayment && (
          <div className="space-y-4">
            <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm">
              <p className="font-bold text-slate-800">{formatRupiah(verifyPayment.amount)}</p>
              <p className="text-xs text-slate-500 font-mono">{verifyPayment.paymentNumber}</p>
              {verifyPayment.reference && <p className="text-xs text-slate-500">Ref: {verifyPayment.reference}</p>}
              {verifyPayment.proofUrl && <img src={verifyPayment.proofUrl} alt="Bukti transfer" className="mt-3 max-h-72 rounded-lg border border-slate-200 object-contain w-full bg-white" />}
            </div>
            <Textarea label="Catatan (wajib bila menolak)" rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="cth: nominal tidak sesuai / bukti tidak jelas" />
            <div className="flex justify-end gap-2">
              <Button variant="danger" loading={busy} onClick={() => act(() => apiPatch("/api/bookings/" + bookingId, { action: "verify_payment", approve: false, note: form.note }))}>Tolak Pembayaran</Button>
              <Button variant="success" loading={busy} onClick={() => act(() => apiPatch("/api/bookings/" + bookingId, { action: "verify_payment", approve: true, note: form.note }))}>Setujui Pembayaran</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={modal === "reject"} onClose={() => setModal(null)} title="Tolak Pesanan">
        <Textarea label="Alasan Penolakan *" rows={3} value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="cth: dokumen tidak lengkap / jadwal tidak dapat diproses" />
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button variant="danger" loading={busy} onClick={() => act(() => apiPatch("/api/bookings/" + bookingId, { action: "reject", reason: form.reason }))}>Tolak Pesanan</Button>
        </div>
      </Modal>

      <Modal open={modal === "assign"} onClose={() => setModal(null)} title="Setujui Pesanan & Tugaskan Operator">
        <p className="text-sm text-slate-500 mb-3">Sistem akan memeriksa ulang bentrok jadwal sebelum persetujuan.</p>
        <Select label="Operator (opsional)" value={form.operatorId} onChange={(e) => setForm({ ...form, operatorId: e.target.value, taskType: e.target.value ? form.taskType : "HOST" })}>
          <option value="">— Tanpa assignment —</option>
          {operators.map((o) => <option key={o.id} value={o.id}>{o.name} ({o._count?.assignments || 0} tugas)</option>)}
        </Select>
        {form.operatorId && (
          <Select label="Jenis Tugas" className="mt-3" value={form.taskType} onChange={(e) => setForm({ ...form, taskType: e.target.value })}>
            {Object.entries(TASK_TYPE).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
          </Select>
        )}
        <Textarea label="Catatan Internal (opsional)" className="mt-3" rows={2} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} />
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button variant="success" loading={busy} onClick={() => act(() => apiPatch("/api/bookings/" + bookingId, { action: "approve", operatorId: form.operatorId || null, internalNote: form.note }))}>Setujui Pesanan</Button>
        </div>
      </Modal>

      <Modal open={modal === "meeting"} onClose={() => setModal(null)} title="Informasi Zoom Meeting" size="lg">
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
            <input type="checkbox" checked={form.useZoomApi} onChange={(e) => setForm({ ...form, useZoomApi: e.target.checked })} />
            Buat otomatis via Zoom API (jika integrasi terkonfigurasi)
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            <Input label="Meeting ID *" placeholder="cth: 842 1234 5678" value={form.meetingId} onChange={(e) => setForm({ ...form, meetingId: e.target.value })} />
            <Input label="Passcode" placeholder="cth: 7Kd9#x2" value={form.passcode} onChange={(e) => setForm({ ...form, passcode: e.target.value })} />
          </div>
          <Input label="Join URL *" placeholder="https://zoom.us/j/..." value={form.joinUrl} onChange={(e) => setForm({ ...form, joinUrl: e.target.value })} />
          <Input label="Informasi Host" placeholder="cth: Host: operator@zoomrental.id (co-host aktif)" value={form.hostInfo} onChange={(e) => setForm({ ...form, hostInfo: e.target.value })} hint="Jangan pernah menuliskan password akun utama atau Host Key di sini." />
          <Textarea label="Catatan untuk Konsumen" rows={2} value={form.operatorNote} onChange={(e) => setForm({ ...form, operatorNote: e.target.value })} placeholder="cth: mohon bergabung 10 menit sebelum acara" />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
            <Button loading={busy} onClick={() => act(() => apiPut("/api/bookings/" + bookingId + "/meeting", form))}>Simpan & Kirim ke Konsumen</Button>
          </div>
        </div>
      </Modal>

      <Modal open={modal === "fix"} onClose={() => setModal(null)} title="Minta Konsumen Memperbaiki Data">
        <Textarea label="Catatan Perbaikan *" rows={3} value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="cth: mohon lengkapi deskripsi acara dan unggah logo" />
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button loading={busy} onClick={() => act(() => apiPatch("/api/bookings/" + bookingId, { action: "request_fix", note: form.note }))}>Kirim ke Konsumen</Button>
        </div>
      </Modal>
    </div>
  );
}
