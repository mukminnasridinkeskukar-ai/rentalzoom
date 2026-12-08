"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPatch, apiPost, UploadBox } from "@/components/client";
import { Card, CardTitle, Badge, Button, Modal, Input, Textarea, LoadingPage, useToast, ErrorState } from "@/components/ui";
import { BOOKING_STATUS, PAYMENT_STATUS, formatRupiah, formatDateTime, formatDate, minutesToHHmm } from "@/lib/constants";

export default function DetailPesanan({ id }) {
  const toast = useToast();
  const [b, setB] = useState(null);
  const [err, setErr] = useState(null);
  const [accounts, setAccounts] = useState([]);
  const [payModal, setPayModal] = useState(false);
  const [cancelModal, setCancelModal] = useState(false);
  const [reschedModal, setReschedModal] = useState(false);
  const [vbModal, setVbModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [proof, setProof] = useState({ url: "", ref: "" });
  const [bankId, setBankId] = useState("");
  const [cancelReason, setCancelReason] = useState("");
  const [resched, setResched] = useState({ date: "", startMinutes: 480, durationHours: 2 });
  const [vb, setVb] = useState({ theme: "", text: "", instructions: "", logoUrl: "" });

  const load = () => {
    apiGet("/api/bookings/" + id).then((r) => setB(r.booking)).catch((e) => setErr(e.message));
    apiGet("/api/bank-accounts").then((r) => setAccounts(r.accounts)).catch(() => {});
  };
  useEffect(() => { load(); }, [id]);

  if (err) return <ErrorState message={err} onRetry={() => { setErr(null); load(); }} />;
  if (!b) return <LoadingPage />;

  const sch = (b.schedule.find((x) => x.status !== "CANCELLED") || b.schedule[0]);
  const meta = BOOKING_STATUS[b.status] || {};
  const activePayment = b.payments.find((p) => ["PENDING", "PENDING_VERIFICATION", "REJECTED"].includes(p.status));
  const successPayment = b.payments.find((p) => p.status === "SUCCESS");
  const canPay = b.status === "PENDING_PAYMENT";
  const canCancel = ["PENDING_PAYMENT", "PENDING_APPROVAL", "APPROVED"].includes(b.status);
  const canResched = ["PENDING_PAYMENT", "PENDING_APPROVAL", "APPROVED"].includes(b.status);
  const showZoom = ["APPROVED", "ONGOING", "COMPLETED"].includes(b.status) && b.meeting?.joinUrl;
  const hostGrant = (b.assignments || []).some((a) => ["HOST", "COHOST"].includes(a.taskType));

  const act = async (fn, successMsg) => {
    setBusy(true);
    try {
      const r = await fn();
      toast.success(r.message || successMsg || "Berhasil");
      load();
      return r;
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  const submitProof = async () => {
    if (!proof.url) { toast.error("Unggah bukti transfer terlebih dahulu"); return; }
    setBusy(true);
    try {
      const r = await apiPatch("/api/bookings/" + id, { action: "upload_proof", proofUrl: proof.url, reference: proof.ref, bankAccountId: bankId || null });
      toast.success(r.message);
      setPayModal(false);
      load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  const doCancel = async () => {
    if (cancelReason.trim().length < 5) { toast.error("Tuliskan alasan pembatalan (min. 5 karakter)"); return; }
    setBusy(true);
    try {
      const r = await apiPatch("/api/bookings/" + id, { action: "cancel", reason: cancelReason });
      toast.success(r.message);
      setCancelModal(false);
      load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  const doResched = async () => {
    setBusy(true);
    try {
      const r = await apiPatch("/api/bookings/" + id, { action: "request_reschedule", date: resched.date, startMinutes: Number(resched.startMinutes), durationHours: Number(resched.durationHours) });
      toast.success(r.message);
      setReschedModal(false);
      load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  const submitVb = async () => {
    setBusy(true);
    try {
      await apiPost("/api/virtual-backgrounds", { bookingId: id, serviceType: "STANDARD", theme: vb.theme, textContent: vb.text, instructions: vb.instructions, logoUrl: vb.logoUrl || b.logoUrl });
      toast.success("Permintaan virtual background terkirim");
      setVbModal(false);
      load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  const snapshot = (() => { try { return JSON.parse(b.priceSnapshot || "{}"); } catch { return {}; } })();

  return (
    <div className="space-y-5">
      {/* Header */}
      <Card>
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-lg font-extrabold text-slate-800">{b.eventName}</h2>
              <Badge color={meta.color}>{meta.label}</Badge>
              {b.rescheduleStatus === "PENDING" && <Badge color="amber">Perubahan jadwal diajukan</Badge>}
              {b.rescheduleStatus === "REJECTED" && <Badge color="red">Perubahan jadwal ditolak</Badge>}
            </div>
            <p className="text-xs text-slate-400 font-mono mt-1">Booking: {b.bookingNumber} • Dibuat {formatDateTime(b.createdAt)}</p>
            {b.rejectReason && <p className="mt-2 text-sm text-red-600 bg-red-50 rounded-lg px-3 py-2 border border-red-100"><b>Alasan penolakan:</b> {b.rejectReason}</p>}
            {b.cancelReason && <p className="mt-2 text-sm text-slate-500 bg-slate-50 rounded-lg px-3 py-2"><b>Alasan pembatalan:</b> {b.cancelReason}</p>}
          </div>
          <div className="flex flex-wrap gap-2 no-print">
            {canPay && <Button onClick={() => setPayModal(true)}>Bayar / Unggah Bukti</Button>}
            {canResched && <Button variant="outline" onClick={() => { setResched(sch ? { date: sch.date, startMinutes: sch.startMinutes, durationHours: Math.round((sch.endMinutes - sch.startMinutes) / 60) } : resched); setReschedModal(true); }}>Ubah Jadwal</Button>}
            {canCancel && <Button variant="danger" onClick={() => setCancelModal(true)}>Batalkan</Button>}
          </div>
        </div>
      </Card>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Detail acara */}
        <Card className="lg:col-span-2">
          <CardTitle>Detail Acara</CardTitle>
          <div className="grid sm:grid-cols-2 gap-x-6 gap-y-2.5 text-sm">
            {[
              ["Paket", b.packageName], ["Jenis Acara", b.eventType || "-"],
              ["Tanggal", sch ? formatDate(sch.date) : "-"],
              ["Waktu", sch ? `${minutesToHHmm(sch.startMinutes)} - ${minutesToHHmm(sch.endMinutes)} WIB` : "-"],
              ["Durasi", snapshot.durationHours ? snapshot.durationHours + " jam" : "-"],
              ["Peserta", b.participants + " orang"],
              ["Organisasi", b.organization || "-"],
              ["WA Penanggung Jawab", b.contactWhatsapp || "-"],
            ].map(([k, v]) => (
              <div key={k} className="flex justify-between gap-3 border-b border-dashed border-slate-100 pb-2">
                <span className="text-slate-400">{k}</span><span className="font-semibold text-slate-700 text-right">{v}</span>
              </div>
            ))}
          </div>
          {b.description && <div className="mt-4"><p className="text-xs font-semibold text-slate-500 mb-1">Deskripsi</p><p className="text-sm text-slate-600 whitespace-pre-wrap">{b.description}</p></div>}
          {b.notes && <div className="mt-3"><p className="text-xs font-semibold text-slate-500 mb-1">Catatan Khusus</p><p className="text-sm text-slate-600 whitespace-pre-wrap">{b.notes}</p></div>}
          {b.logoUrl && <div className="mt-3 flex items-center gap-3"><img src={b.logoUrl} alt="Logo" className="h-12 rounded-lg border border-slate-200 object-contain bg-white" /><span className="text-xs text-slate-400">Logo organisasi</span></div>}
          {(b.addons || []).length > 0 && (
            <div className="mt-4 flex flex-wrap gap-2">
              {b.addons.map((a, i) => <Badge key={i} color={a.included ? "green" : "purple"}>{a.name}{a.included ? " (termasuk)" : ` • ${formatRupiah(a.price)}`}</Badge>)}
            </div>
          )}
        </Card>

        {/* Rincian biaya + invoice */}
        <div className="space-y-5">
          <Card>
            <CardTitle>Rincian Biaya</CardTitle>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between"><span className="text-slate-500">Paket</span><span className="font-semibold">{formatRupiah(b.basePrice)}</span></div>
              {b.extraHourFee > 0 && <div className="flex justify-between"><span className="text-slate-500">Tambahan durasi</span><span className="font-semibold">{formatRupiah(b.extraHourFee)}</span></div>}
              {b.addonFee > 0 && <div className="flex justify-between"><span className="text-slate-500">Layanan tambahan</span><span className="font-semibold">{formatRupiah(b.addonFee)}</span></div>}
              {b.discount > 0 && <div className="flex justify-between text-emerald-600"><span>Diskon {b.couponCode ? `(${b.couponCode})` : ""}</span><span className="font-semibold">− {formatRupiah(b.discount)}</span></div>}
              <div className="flex justify-between border-t-2 border-brand-200 pt-2"><span className="font-bold">Total</span><span className="font-extrabold text-brand-700">{formatRupiah(b.total)}</span></div>
            </div>
            {b.invoice && (
              <a href={`/invoice/${b.invoice.number}`} target="_blank"
                className="mt-4 inline-flex items-center gap-2 text-xs font-bold text-brand-600 hover:underline">
                <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M12 10v6m0 0l-3-3m3 3l3-3m-3-9a9 9 0 110 18 9 9 0 010-18z" /></svg>
                Unduh Invoice PDF ({b.invoice.number})
              </a>
            )}
          </Card>

          {/* Pembayaran */}
          <Card>
            <CardTitle subtitle={activePayment ? `No. ${activePayment.paymentNumber}` : undefined}>Pembayaran</CardTitle>
            {b.payments.length === 0 ? <p className="text-sm text-slate-400">Belum ada tagihan.</p> : (
              <div className="space-y-2.5">
                {b.payments.map((p) => {
                  const pm = PAYMENT_STATUS[p.status] || {};
                  return (
                    <div key={p.id} className="rounded-xl border border-slate-200 p-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-mono text-slate-400">{p.paymentNumber}</span>
                        <Badge color={pm.color}>{pm.label}</Badge>
                      </div>
                      <p className="text-sm font-bold text-slate-700 mt-1">{formatRupiah(p.amount)} • {p.method === "BANK_TRANSFER" ? "Transfer Bank" : p.method}</p>
                      {p.status === "REJECTED" && p.note && <p className="text-[11px] text-red-500 mt-1">Catatan: {p.note}</p>}
                      {canPay && p.status === "REJECTED" && <Button size="sm" variant="outline" className="mt-2" onClick={() => { setProof({ url: "", ref: "" }); setPayModal(true); }}>Unggah Ulang Bukti</Button>}
                    </div>
                  );
                })}
              </div>
            )}
          </Card>

          {/* Refund */}
          {(b.refunds || []).length > 0 && (
            <Card>
              <CardTitle>Refund</CardTitle>
              {b.refunds.map((r) => (
                <div key={r.id} className="text-sm flex items-center justify-between py-1.5">
                  <span>{formatRupiah(r.amount)} — {r.reason?.slice(0, 40)}</span>
                  <Badge color={r.status === "PROCESSED" ? "green" : r.status === "REJECTED" ? "red" : "amber"}>{r.status === "PROCESSED" ? "Diproses" : r.status === "REJECTED" ? "Ditolak" : "Menunggu"}</Badge>
                </div>
              ))}
            </Card>
          )}
        </div>
      </div>

      {/* Zoom meeting */}
      {showZoom && (
        <Card className="border-emerald-300 bg-gradient-to-br from-emerald-50/80 to-white">
          <CardTitle subtitle={`Status: ${b.meeting.status === "ONGOING" ? "Berlangsung" : b.meeting.status === "ENDED" ? "Berakhir" : "Terjadwal"} • Sumber: ${b.meeting.source === "ZOOM_API" ? "Zoom API" : "Manual oleh operator"}`}>Informasi Zoom Meeting</CardTitle>
          <div className="grid sm:grid-cols-2 gap-4">
            <div className="rounded-xl bg-white border border-emerald-200 p-4">
              <p className="text-[10px] font-bold text-slate-400 tracking-wide">MEETING ID</p>
              <p className="font-mono font-bold text-slate-800 text-lg">{b.meeting.meetingId || "-"}</p>
            </div>
            <div className="rounded-xl bg-white border border-emerald-200 p-4">
              <p className="text-[10px] font-bold text-slate-400 tracking-wide">PASSCODE</p>
              <p className="font-mono font-bold text-slate-800 text-lg">{b.meeting.passcode || "Tidak ada"}</p>
            </div>
            <div className="rounded-xl bg-brand-600 text-white p-4 sm:col-span-2 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-[10px] font-bold text-white/70 tracking-wide">JOIN URL</p>
                <p className="font-mono text-sm break-all">{b.meeting.joinUrl}</p>
              </div>
              <a href={b.meeting.joinUrl} target="_blank" rel="noreferrer"
                className="rounded-xl bg-white px-4 py-2 text-sm font-bold text-brand-700 hover:bg-brand-50 shrink-0">
                Gabung Meeting →
              </a>
            </div>
            {hostGrant && b.meeting.hostInfo && (
              <div className="rounded-xl bg-accent-50 border border-accent-200 p-4 sm:col-span-2">
                <p className="text-[10px] font-bold text-accent-500 tracking-wide">INFORMASI HOST (Anda diberikan hak host/co-host)</p>
                <p className="text-sm text-accent-800 font-semibold mt-1">{b.meeting.hostInfo}</p>
                <p className="text-[11px] text-accent-600 mt-1">Gunakan hak host dengan bijak. Anda tidak memegang password akun utama Zoom.</p>
              </div>
            )}
            {b.meeting.operatorNote && <p className="text-xs text-slate-500 sm:col-span-2">Catatan operator: {b.meeting.operatorNote}</p>}
          </div>
        </Card>
      )}

      {/* Virtual background pesanan */}
      {(b.virtualBackgrounds || []).length > 0 && (
        <Card>
          <CardTitle>Virtual Background Pesanan Ini</CardTitle>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {b.virtualBackgrounds.map((v) => (
              <div key={v.id} className="rounded-xl border border-slate-200 overflow-hidden">
                {v.resultUrl ? <img src={v.resultUrl} alt={v.resultName || "Hasil"} className="w-full aspect-video object-cover bg-slate-50" /> : <div className="w-full aspect-video bg-slate-100 flex items-center justify-center text-xs text-slate-400">Belum ada hasil</div>}
                <div className="p-3">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold text-slate-600">{v.theme || "Desain"}</span>
                    <Badge color={{ REQUESTED: "amber", IN_PROGRESS: "blue", REVIEW: "orange", COMPLETED: "green", REVISION: "violet", REJECTED: "red" }[v.status] || "gray"}>{{ REQUESTED: "Permintaan", IN_PROGRESS: "Dikerjakan", REVIEW: "Review", COMPLETED: "Selesai", REVISION: "Revisi", REJECTED: "Ditolak" }[v.status]}</Badge>
                  </div>
                  {v.resultUrl && <a href={v.resultUrl} download target="_blank" className="mt-2 inline-block text-xs font-bold text-brand-600 hover:underline">Unduh hasil</a>}
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Riwayat status */}
      <Card>
        <CardTitle>Riwayat Perubahan Status</CardTitle>
        <div className="space-y-3">
          {(b.statusHistory || []).map((h, i) => (
            <div key={i} className="flex gap-3 text-sm">
              <div className="flex flex-col items-center">
                <span className="w-2.5 h-2.5 rounded-full bg-brand-500 mt-1" />
                {i < b.statusHistory.length - 1 && <span className="w-0.5 flex-1 bg-slate-100 my-1" />}
              </div>
              <div className="pb-2">
                <p className="font-semibold text-slate-700">{h.toStatus.replace(/_/g, " ")} <span className="text-xs text-slate-400 font-normal">— {formatDateTime(h.createdAt)} • oleh {h.byName || "sistem"}</span></p>
                {h.note && <p className="text-xs text-slate-500 mt-0.5">{h.note}</p>}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* Modals */}
      <Modal open={payModal} onClose={() => setPayModal(false)} title="Pembayaran Pesanan" size="lg">
        <div className="space-y-4">
          <div className="rounded-xl bg-brand-50 border border-brand-200 p-4">
            <p className="text-xs text-slate-500">Total yang harus dibayar</p>
            <p className="text-2xl font-extrabold text-brand-700">{formatRupiah(b.total)}</p>
            {b.reservationExpiry && b.status === "PENDING_PAYMENT" && <p className="text-[11px] text-red-500 font-semibold mt-1">Batas waktu: {formatDateTime(b.reservationExpiry)}</p>}
          </div>
          {accounts.map((a) => (
            <button key={a.id} onClick={() => setBankId(a.id)} className={`w-full text-left rounded-xl border-2 p-4 transition ${bankId === a.id ? "border-brand-500 bg-brand-50/60" : "border-slate-200"}`}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <p className="font-bold text-sm text-slate-800">{a.bankName} — <span className="font-mono">{a.accountNumber}</span></p>
                  <p className="text-xs text-slate-500">a.n. {a.accountHolder}</p>
                </div>
                {a.qrisUrl && <img src={a.qrisUrl} alt="QRIS" className="h-16 rounded border border-slate-200" />}
              </div>
              {a.instructions && <p className="text-[11px] text-slate-400 mt-2">{a.instructions}</p>}
            </button>
          ))}
          <UploadBox label="Bukti Transfer *" accept="image/png,image/jpeg,image/webp,application/pdf" value={proof.url} onChange={(url) => setProof({ ...proof, url })} hint="Unggah foto/screenshot bukti transfer (PNG/JPG/PDF, maks 5 MB)" />
          <Input label="Nomor Referensi Transfer (opsional)" placeholder="cth: TRF-123456789" value={proof.ref} onChange={(e) => setProof({ ...proof, ref: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setPayModal(false)}>Batal</Button>
            <Button onClick={submitProof} loading={busy}>Kirim Bukti Pembayaran</Button>
          </div>
        </div>
      </Modal>

      <Modal open={cancelModal} onClose={() => setCancelModal(false)} title="Batalkan Pesanan">
        <p className="text-sm text-slate-500 mb-4">Pembatalan permanen dan jadwal akan dilepaskan. Jika pembayaran sudah terverifikasi, permintaan refund otomatis dibuat untuk diproses admin.</p>
        <Textarea label="Alasan Pembatalan *" rows={3} value={cancelReason} onChange={(e) => setCancelReason(e.target.value)} placeholder="cth: acara ditunda oleh pihak penyelenggara" />
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setCancelModal(false)}>Tutup</Button>
          <Button variant="danger" onClick={doCancel} loading={busy}>Ya, Batalkan Pesanan</Button>
        </div>
      </Modal>

      <Modal open={reschedModal} onClose={() => setReschedModal(false)} title="Ajukan Perubahan Jadwal">
        <p className="text-sm text-slate-500 mb-4">Operator akan memeriksa ketersediaan slot baru. Sistem otomatis memeriksa bentrok jadwal.</p>
        <div className="grid grid-cols-3 gap-3">
          <Input label="Tanggal Baru *" type="date" value={resched.date} onChange={(e) => setResched({ ...resched, date: e.target.value })} />
          <Input label="Jam Mulai *" type="time" value={minutesToHHmm(Number(resched.startMinutes))} onChange={(e) => { const [h, m] = e.target.value.split(":").map(Number); setResched({ ...resched, startMinutes: h * 60 + m }); }} />
          <Input label="Durasi (jam) *" type="number" min={1} max={8} value={resched.durationHours} onChange={(e) => setResched({ ...resched, durationHours: e.target.value })} />
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setReschedModal(false)}>Tutup</Button>
          <Button onClick={doResched} loading={busy} disabled={!resched.date}>Kirim Permintaan</Button>
        </div>
      </Modal>

      <Modal open={vbModal} onClose={() => setVbModal(false)} title="Tambah Permintaan Virtual Background">
        <div className="space-y-3">
          <Input label="Tema Desain" placeholder="cth: Profesional Biru" value={vb.theme} onChange={(e) => setVb({ ...vb, theme: e.target.value })} />
          <Input label="Teks yang Ditampilkan" placeholder="cth: WEBINAR NASIONAL 2026" value={vb.text} onChange={(e) => setVb({ ...vb, text: e.target.value })} />
          <Textarea label="Instruksi Desain" rows={2} value={vb.instructions} onChange={(e) => setVb({ ...vb, instructions: e.target.value })} />
          <UploadBox label="Logo (opsional)" accept="image/png,image/jpeg,image/webp" value={vb.logoUrl} onChange={(url) => setVb({ ...vb, logoUrl: url })} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setVbModal(false)}>Tutup</Button>
            <Button onClick={submitVb} loading={busy}>Kirim Permintaan</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
