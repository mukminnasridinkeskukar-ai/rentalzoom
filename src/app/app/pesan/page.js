"use client";
import React, { useEffect, useMemo, useState } from "react";
import { apiGet, apiPost, UploadBox } from "@/components/client";
import { Card, Button, Badge, Input, Select, Textarea, useToast, Spinner } from "@/components/ui";
import { formatRupiah, minutesToHHmm, formatDate } from "@/lib/constants";

const EVENT_TYPES = ["Seminar / Webinar", "Rapat Perusahaan", "Kelas Online", "Workshop", "Pelatihan", "Ibadah / Kegiatan Komunitas", "Interview", "Lainnya"];
const THEMES = ["Profesional Biru", "Elegan Gelap", "Modern Minimalis", "Ceria Warna", "Formal Emas", "Tanpa Tema Khusus"];

export default function WizardPemesanan() {
  const toast = useToast();
  const [step, setStep] = useState(1);
  const [pkgs, setPkgs] = useState([]);
  const [addons, setAddons] = useState([]);
  const [accounts, setAccounts] = useState([]);
  const [avail, setAvail] = useState({ events: [], rules: [], settings: {} });
  const [breakdown, setBreakdown] = useState(null);
  const [previewing, setPreviewing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [coupon, setCoupon] = useState("");

  const [f, setF] = useState({
    packageId: "", eventName: "", eventType: EVENT_TYPES[0], description: "",
    date: "", startMinutes: null, durationHours: 2, participants: 20,
    addonCodes: [], organization: "", logoUrl: "", notes: "", contactWhatsapp: "",
    vbTheme: THEMES[0], vbText: "", vbInstructions: "",
    paymentMethod: "BANK_TRANSFER",
  });

  useEffect(() => {
    apiGet("/api/packages").then((r) => setPkgs(r.packages)).catch(() => {});
    apiGet("/api/addons").then((r) => setAddons(r.addons)).catch(() => {});
    apiGet("/api/bank-accounts").then((r) => setAccounts(r.accounts)).catch(() => {});
    const today = new Date().toISOString().slice(0, 10);
    apiGet(`/api/availability?from=${today}&to=${today}`).then((r) => setAvail({ events: r.events, rules: r.rules, settings: r.settings })).catch(() => {});
  }, []);

  const pkg = pkgs.find((p) => p.id === f.packageId);
  const set = (k, v) => setF((x) => ({ ...x, [k]: v }));
  const toggleAddon = (code) => {
    setF((x) => ({ ...x, addonCodes: x.addonCodes.includes(code) ? x.addonCodes.filter((c) => c !== code) : [...x.addonCodes, code] }));
  };

  // Harga preview dari BACKEND
  useEffect(() => {
    if (!f.packageId) return;
    setPreviewing(true);
    apiPost("/api/bookings/preview", { packageId: f.packageId, durationHours: f.durationHours, addonCodes: f.addonCodes, couponCode: coupon || null })
      .then((r) => setBreakdown(r.breakdown))
      .catch((e) => { setBreakdown(null); if (coupon) toast.error(e.message); })
      .finally(() => setPreviewing(false));
  }, [f.packageId, f.durationHours, JSON.stringify(f.addonCodes), coupon]);

  // Slot tersedia untuk tanggal terpilih
  const busyForDate = useMemo(() => {
    if (!f.date) return [];
    return avail.events.filter((e) => e.date === f.date);
  }, [f.date, avail.events]);

  const ruleForDate = useMemo(() => {
    if (!f.date) return null;
    const d = new Date(f.date + "T00:00:00").getDay();
    return avail.rules.find((r) => r.dayOfWeek === d);
  }, [f.date, avail.rules]);

  const timeSlots = useMemo(() => {
    if (!ruleForDate || !ruleForDate.isOpen) return [];
    const toMin = (s) => { const [h, m] = s.split(":").map(Number); return h * 60 + (m || 0); };
    const open = toMin(ruleForDate.openTime), close = toMin(ruleForDate.closeTime);
    const slots = [];
    for (let t = open; t + 60 <= close; t += 30) slots.push(t);
    return slots;
  }, [ruleForDate]);

  const slotDisabled = (t) => {
    const end = t + Math.round(f.durationHours * 60);
    if (end > (ruleForDate ? 24 * 60 : 24 * 60)) return true;
    if (ruleForDate?.closeTime) {
      const [h, m] = ruleForDate.closeTime.split(":").map(Number);
      if (end > h * 60 + m) return true;
    }
    if (ruleForDate?.breakStart && ruleForDate?.breakEnd) {
      const bs = ruleForDate.breakStart.split(":").reduce((a, c) => a * 60 + +c, 0);
      const be = ruleForDate.breakEnd.split(":").reduce((a, c) => a * 60 + +c, 0);
      if (t < be && end > bs) return true;
    }
    const buf = avail.settings.bufferMinutes || 0;
    return busyForDate.some((e) => t - buf < e.endMinutes && end + buf > e.startMinutes);
  };

  const validateStep = (s) => {
    if (s === 1 && !f.packageId) { toast.error("Pilih salah satu paket terlebih dahulu"); return false; }
    if (s === 2) {
      if (!f.eventName.trim()) { toast.error("Nama acara wajib diisi"); return false; }
      if (!f.date) { toast.error("Tanggal penggunaan wajib dipilih"); return false; }
      if (f.startMinutes === null) { toast.error("Pilih jam mulai"); return false; }
      if (!f.durationHours || f.durationHours < 1) { toast.error("Durasi minimal 1 jam"); return false; }
      if (!f.participants || f.participants < 1) { toast.error("Isi estimasi jumlah peserta"); return false; }
      if (pkg && f.participants > pkg.maxParticipants) { toast.error(`Maksimal peserta paket ${pkg.name}: ${pkg.maxParticipants}`); return false; }
    }
    if (s === 4 && !f.contactWhatsapp.trim()) { toast.error("Nomor WhatsApp penanggung jawab wajib diisi"); return false; }
    return true;
  };
  const next = () => { if (validateStep(step)) setStep(step + 1); };
  const back = () => setStep(Math.max(1, step - 1));

  const submit = async () => {
    setSubmitting(true);
    try {
      const r = await apiPost("/api/bookings", {
        packageId: f.packageId, eventName: f.eventName, eventType: f.eventType, description: f.description,
        date: f.date, startMinutes: f.startMinutes, durationHours: f.durationHours, participants: Number(f.participants),
        addonCodes: f.addonCodes, organization: f.organization, logoUrl: f.logoUrl, notes:
          [f.notes, f.addonCodes.includes("VB") ? `[VB] Tema: ${f.vbTheme}; Teks: ${f.vbText}; Instruksi: ${f.vbInstructions}` : ""].filter(Boolean).join("\n"),
        contactWhatsapp: f.contactWhatsapp, paymentMethod: f.paymentMethod, couponCode: coupon || null,
      });
      toast.success("Pesanan berhasil dibuat! Mengalihkan ke detail pesanan...");
      setTimeout(() => (window.location.href = "/app/pesanan/" + r.booking.id), 700);
    } catch (e) {
      toast.error(e.message);
      setSubmitting(false);
    }
  };

  const steps = ["Pilih Paket", "Informasi Acara", "Layanan Tambahan", "Info Tambahan", "Ringkasan", "Pembayaran"];
  const Stepper = () => (
    <div className="flex items-center gap-1 overflow-x-auto pb-2">
      {steps.map((s, i) => (
        <React.Fragment key={s}>
          <button onClick={() => i + 1 < step && setStep(i + 1)}
            className={`flex items-center gap-2 whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-bold transition ${step === i + 1 ? "bg-brand-600 text-white" : step > i + 1 ? "bg-emerald-100 text-emerald-700 cursor-pointer" : "bg-slate-100 text-slate-400"}`}>
            <span className={`w-4.5 h-4.5 w-5 h-5 rounded-full flex items-center justify-center text-[10px] ${step === i + 1 ? "bg-white/25" : step > i + 1 ? "bg-emerald-500 text-white" : "bg-slate-200"}`}>{step > i + 1 ? "✓" : i + 1}</span>
            {s}
          </button>
          {i < steps.length - 1 && <span className="w-3 h-0.5 bg-slate-200 shrink-0" />}
        </React.Fragment>
      ))}
    </div>
  );

  return (
    <div className="space-y-5">
      <Card><Stepper /></Card>

      {/* TAHAP 1: PAKET */}
      {step === 1 && (
        <Card>
          <h3 className="font-bold text-slate-800 mb-4">Tahap 1 — Pilih Paket</h3>
          <div className="grid md:grid-cols-2 xl:grid-cols-4 gap-4">
            {pkgs.map((p) => (
              <button key={p.id} onClick={() => set("packageId", p.id)}
                className={`text-left rounded-2xl border-2 p-5 transition ${f.packageId === p.id ? "border-brand-500 bg-brand-50/60 shadow-card" : "border-slate-200 bg-white hover:border-brand-300"}`}>
                <div className="flex items-center justify-between">
                  <p className="font-extrabold text-slate-800">{p.name}</p>
                  {f.packageId === p.id && <Badge color="blue">Dipilih</Badge>}
                </div>
                <p className="text-xs text-slate-500 mt-1 min-h-[32px]">{p.description}</p>
                <p className="mt-2 font-extrabold text-brand-700">{formatRupiah(p.basePrice)}<span className="text-[11px] font-medium text-slate-400"> / {p.baseDurationHours} jam</span></p>
                <p className="text-[11px] text-slate-400">+{formatRupiah(p.extraHourPrice)}/jam • maks {p.maxParticipants} peserta</p>
                <ul className="mt-3 space-y-1.5">
                  {(p.features || []).map((ft, i) => <li key={i} className="text-[11px] text-slate-600 flex gap-1.5"><span className="text-emerald-500">✓</span>{ft}</li>)}
                </ul>
              </button>
            ))}
          </div>
          <div className="flex justify-end mt-5"><Button onClick={next}>Lanjut: Informasi Acara</Button></div>
        </Card>
      )}

      {/* TAHAP 2: INFORMASI ACARA */}
      {step === 2 && (
        <Card>
          <h3 className="font-bold text-slate-800 mb-4">Tahap 2 — Informasi Acara</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <Input label="Nama Acara *" placeholder="cth: Webinar Nasional Digital 2026" value={f.eventName} onChange={(e) => set("eventName", e.target.value)} />
            <Select label="Jenis Acara" value={f.eventType} onChange={(e) => set("eventType", e.target.value)}>
              {EVENT_TYPES.map((t) => <option key={t}>{t}</option>)}
            </Select>
            <Textarea label="Deskripsi Kegiatan" rows={3} placeholder="Jelaskan singkat kegiatan Anda" value={f.description} onChange={(e) => set("description", e.target.value)} />
            <div className="grid grid-cols-2 gap-4">
              <Input label="Tanggal Penggunaan *" type="date" min={new Date().toISOString().slice(0, 10)} value={f.date} onChange={(e) => { set("date", e.target.value); set("startMinutes", null); }} />
              <Input label="Estimasi Jumlah Peserta *" type="number" min={1} max={pkg?.maxParticipants || 500} value={f.participants} onChange={(e) => set("participants", e.target.value)} />
            </div>
          </div>

          <div className="mt-5">
            <p className="text-xs font-semibold text-slate-600 mb-1.5">Durasi Penggunaan *</p>
            <div className="flex flex-wrap gap-2">
              {[1, 1.5, 2, 3, 4, 6, 8].map((d) => (
                <button key={d} onClick={() => set("durationHours", d)}
                  className={`rounded-xl px-4 py-2 text-sm font-bold border-2 transition ${f.durationHours === d ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-500 hover:border-brand-200"}`}>
                  {d} jam
                </button>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="text-xs font-semibold text-slate-600 mb-1.5">Jam Mulai *</p>
            {f.date ? (
              ruleForDate && !ruleForDate.isOpen ? (
                <p className="text-sm text-red-500 font-semibold">Tanggal tersebut tutup ({ruleForDate.openTime === undefined ? "" : "hari libur operasional"}). Silakan pilih tanggal lain.</p>
              ) : (
                <div className="grid grid-cols-4 sm:grid-cols-7 md:grid-cols-10 gap-2">
                  {timeSlots.map((t) => {
                    const disabled = slotDisabled(t);
                    return (
                      <button key={t} disabled={disabled} onClick={() => set("startMinutes", t)}
                        className={`rounded-lg px-2 py-2 text-xs font-bold border transition ${f.startMinutes === t ? "bg-brand-600 text-white border-brand-600" : disabled ? "bg-slate-100 text-slate-300 border-slate-100 cursor-not-allowed line-through" : "bg-white text-slate-600 border-slate-200 hover:border-brand-300"}`}>
                        {minutesToHHmm(t)}
                      </button>
                    );
                  })}
                </div>
              )
            ) : <p className="text-sm text-slate-400">Pilih tanggal terlebih dahulu untuk melihat slot tersedia.</p>}
            {busyForDate.length > 0 && <p className="text-[11px] text-slate-400 mt-2">Slot bergaris = sudah terisi pesanan lain (termasuk jeda antarmeeting {avail.settings.bufferMinutes || 0} menit).</p>}
          </div>

          <div className="flex justify-between mt-6">
            <Button variant="outline" onClick={back}>Kembali</Button>
            <Button onClick={next}>Lanjut: Layanan Tambahan</Button>
          </div>
        </Card>
      )}

      {/* TAHAP 3: LAYANAN TAMBAHAN */}
      {step === 3 && (
        <Card>
          <h3 className="font-bold text-slate-800 mb-4">Tahap 3 — Layanan Tambahan</h3>
          <div className="grid md:grid-cols-2 gap-4">
            {addons.map((a) => {
              const included = pkg?.includedAddons?.includes(a.code);
              const picked = f.addonCodes.includes(a.code) || included;
              return (
                <button key={a.id} disabled={included} onClick={() => toggleAddon(a.code)}
                  className={`text-left rounded-2xl border-2 p-5 transition ${included ? "border-emerald-300 bg-emerald-50/50" : picked ? "border-brand-500 bg-brand-50/60" : "border-slate-200 bg-white hover:border-brand-300"}`}>
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-slate-800 text-sm">{a.name}</p>
                    {included ? <Badge color="green">Termasuk paket</Badge> : picked ? <Badge color="blue">Dipilih</Badge> : null}
                  </div>
                  <p className="text-xs text-slate-500 mt-1">{a.description}</p>
                  <p className="mt-2 font-bold text-accent-700 text-sm">{included ? "Gratis (termasuk paket)" : "+" + formatRupiah(a.price)}</p>
                </button>
              );
            })}
          </div>
          {f.addonCodes.includes("VB") && (
            <div className="mt-5 rounded-2xl bg-slate-50 border border-slate-200 p-5 space-y-4">
              <p className="font-bold text-sm text-slate-700">Detail Virtual Background</p>
              <div className="grid md:grid-cols-2 gap-4">
                <Select label="Tema Desain" value={f.vbTheme} onChange={(e) => set("vbTheme", e.target.value)}>
                  {THEMES.map((t) => <option key={t}>{t}</option>)}
                </Select>
                <Input label="Teks yang Ditampilkan" placeholder="cth: WEBINAR NASIONAL 2026" value={f.vbText} onChange={(e) => set("vbText", e.target.value)} />
              </div>
              <Textarea label="Instruksi Desain" rows={2} placeholder="cth: gunakan logo di pojok kiri atas, warna dominan biru" value={f.vbInstructions} onChange={(e) => set("vbInstructions", e.target.value)} />
            </div>
          )}
          <div className="flex justify-between mt-6">
            <Button variant="outline" onClick={back}>Kembali</Button>
            <Button onClick={next}>Lanjut: Info Tambahan</Button>
          </div>
        </Card>
      )}

      {/* TAHAP 4: INFORMASI TAMBAHAN */}
      {step === 4 && (
        <Card>
          <h3 className="font-bold text-slate-800 mb-4">Tahap 4 — Informasi Tambahan</h3>
          <div className="grid md:grid-cols-2 gap-4">
            <Input label="Nama Organisasi" placeholder="cth: PT Maju Bersama" value={f.organization} onChange={(e) => set("organization", e.target.value)} />
            <Input label="Nomor WhatsApp Penanggung Jawab *" placeholder="cth: 0812xxxxxxx" value={f.contactWhatsapp} onChange={(e) => set("contactWhatsapp", e.target.value)} />
            <div className="md:col-span-2"><UploadBox label="Logo Organisasi (opsional)" accept="image/png,image/jpeg,image/webp" value={f.logoUrl} onChange={(url) => set("logoUrl", url)} hint="PNG/JPG maksimal 5 MB. Logo digunakan untuk virtual background bila layanan dipilih." /></div>
            <div className="md:col-span-2"><Textarea label="Catatan Khusus" rows={3} placeholder="Catatan untuk operator (waktu setup khusus, permintaan tambahan, dsb)" value={f.notes} onChange={(e) => set("notes", e.target.value)} /></div>
          </div>
          <div className="flex justify-between mt-6">
            <Button variant="outline" onClick={back}>Kembali</Button>
            <Button onClick={next}>Lanjut: Ringkasan Pesanan</Button>
          </div>
        </Card>
      )}

      {/* TAHAP 5: RINGKASAN */}
      {step === 5 && (
        <Card>
          <h3 className="font-bold text-slate-800 mb-4">Tahap 5 — Ringkasan Pesanan</h3>
          <div className="grid lg:grid-cols-2 gap-6">
            <div className="space-y-3 text-sm">
              <div className="rounded-xl bg-slate-50 p-4 space-y-2">
                {[["Paket", pkg?.name], ["Nama Acara", f.eventName], ["Jenis Acara", f.eventType],
                  ["Jadwal", f.date && f.startMinutes !== null ? `${formatDate(f.date)} • ${minutesToHHmm(f.startMinutes)} WIB` : "-"],
                  ["Durasi", f.durationHours + " jam"],
                  ["Jumlah Peserta", f.participants + " orang"],
                  ["Organisasi", f.organization || "-"],
                  ["WA Penanggung Jawab", f.contactWhatsapp],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between gap-4"><span className="text-slate-400">{k}</span><span className="font-semibold text-slate-700 text-right">{v}</span></div>
                ))}
              </div>
              {f.addonCodes.length > 0 && (
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="font-semibold text-slate-600 text-xs mb-2">LAYANAN TAMBAHAN</p>
                  <div className="flex flex-wrap gap-2">
                    {f.addonCodes.map((c) => <Badge key={c} color="blue">{addons.find((a) => a.code === c)?.name || c}</Badge>)}
                  </div>
                </div>
              )}
              {f.logoUrl && <div className="rounded-xl bg-slate-50 p-4"><p className="text-xs text-slate-400 font-semibold mb-2">LOGO ORGANISASI</p><img src={f.logoUrl} alt="Logo" className="h-14 rounded-lg border border-slate-200 bg-white object-contain" /></div>}
            </div>
            <div className="rounded-2xl border border-brand-200 bg-brand-50/40 p-5">
              <p className="font-bold text-slate-700 text-sm mb-3">Rincian Biaya <span className="text-[10px] font-medium text-slate-400">(dihitung oleh sistem)</span></p>
              {previewing ? <div className="py-8 flex justify-center"><Spinner /></div> : breakdown ? (
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between"><span className="text-slate-500">Paket {breakdown.basePriceLabel}</span><span className="font-semibold">{formatRupiah(breakdown.basePrice)}</span></div>
                  {breakdown.extraHours > 0 && (
                    <div className="flex justify-between"><span className="text-slate-500">Tambahan {breakdown.extraHours} jam × {formatRupiah(breakdown.extraHourPrice)}</span><span className="font-semibold">{formatRupiah(breakdown.extraHourFee)}</span></div>
                  )}
                  {breakdown.addonLines.map((l) => (
                    <div key={l.code} className="flex justify-between">
                      <span className="text-slate-500">{l.name}{l.included ? " (termasuk paket)" : ""}</span>
                      <span className={`font-semibold ${l.included ? "text-emerald-600" : ""}`}>{l.included ? "Gratis" : formatRupiah(l.price)}</span>
                    </div>
                  ))}
                  <div className="flex justify-between border-t border-brand-200 pt-2"><span className="text-slate-500">Subtotal</span><span className="font-semibold">{formatRupiah(breakdown.subtotal)}</span></div>
                  {breakdown.discount > 0 && (
                    <div className="flex justify-between text-emerald-600"><span>Diskon {breakdown.couponCode ? `(${breakdown.couponCode})` : ""}</span><span className="font-semibold">− {formatRupiah(breakdown.discount)}</span></div>
                  )}
                  <div className="flex justify-between border-t-2 border-brand-300 pt-2.5 mt-1">
                    <span className="font-bold text-slate-700">Total Pembayaran</span>
                    <span className="font-extrabold text-brand-700 text-lg">{formatRupiah(breakdown.total)}</span>
                  </div>
                  <div className="pt-3">
                    <Input label="Kode Promo (opsional)" placeholder="cth: WELCOME10" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} />
                  </div>
                </div>
              ) : <p className="text-sm text-red-500">Gagal menghitung harga. Periksa kembali pilihan Anda.</p>}
            </div>
          </div>
          <div className="flex justify-between mt-6">
            <Button variant="outline" onClick={back}>Kembali</Button>
            <Button onClick={next} disabled={!breakdown || previewing}>Lanjut: Konfirmasi & Pembayaran</Button>
          </div>
        </Card>
      )}

      {/* TAHAP 6: KONFIRMASI & PEMBAYARAN */}
      {step === 6 && (
        <Card>
          <h3 className="font-bold text-slate-800 mb-4">Tahap 6 — Konfirmasi & Pembayaran</h3>
          <div className="rounded-2xl bg-brand-50/60 border border-brand-200 p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-xs text-slate-500 font-semibold">TOTAL PEMBAYARAN</p>
              <p className="text-2xl font-extrabold text-brand-700">{breakdown ? formatRupiah(breakdown.total) : "-"}</p>
            </div>
            <p className="text-xs text-slate-500 max-w-sm">Setelah pesanan dibuat, jadwal Anda direservasi sementara. Selesaikan pembayaran dan unggah bukti transfer sebelum batas waktu agar jadwal tidak dilepaskan.</p>
          </div>

          <p className="text-xs font-semibold text-slate-600 mb-2">METODE PEMBAYARAN</p>
          <div className="grid sm:grid-cols-2 gap-3 mb-5">
            <button onClick={() => set("paymentMethod", "BANK_TRANSFER")}
              className={`rounded-2xl border-2 p-4 text-left transition ${f.paymentMethod === "BANK_TRANSFER" ? "border-brand-500 bg-brand-50/60" : "border-slate-200 hover:border-brand-300"}`}>
              <p className="font-bold text-slate-800 text-sm">Transfer Bank Manual</p>
              <p className="text-xs text-slate-500 mt-1">Transfer ke rekening, unggah bukti, diverifikasi operator.</p>
            </button>
            <button onClick={() => set("paymentMethod", "QRIS")}
              className={`rounded-2xl border-2 p-4 text-left transition ${f.paymentMethod === "QRIS" ? "border-brand-500 bg-brand-50/60" : "border-slate-200 hover:border-brand-300"}`}>
              <p className="font-bold text-slate-800 text-sm">QRIS / Payment Gateway</p>
              <p className="text-xs text-slate-500 mt-1">Pilih QRIS lalu unggah bukti pembayaran QRIS. Gateway otomatis menunggu kredensial admin.</p>
            </button>
          </div>

          {f.paymentMethod === "BANK_TRANSFER" && (
            <div className="space-y-3 mb-5">
              {accounts.length === 0 ? <p className="text-sm text-slate-400">Rekening tujuan akan ditampilkan setelah pesanan dibuat.</p> : accounts.map((a) => (
                <div key={a.id} className="rounded-xl border border-slate-200 bg-white p-4 flex flex-wrap items-center gap-3">
                  <div className="flex-1 min-w-[200px]">
                    <p className="font-bold text-slate-800 text-sm">{a.bankName}</p>
                    <p className="font-mono text-brand-700 font-bold">{a.accountNumber}</p>
                    <p className="text-xs text-slate-500">a.n. {a.accountHolder}</p>
                    {a.instructions && <p className="text-[11px] text-slate-400 mt-1">{a.instructions}</p>}
                  </div>
                  {a.qrisUrl && <img src={a.qrisUrl} alt="QRIS" className="h-20 rounded-lg border border-slate-200" />}
                </div>
              ))}
            </div>
          )}

          <label className="flex items-start gap-3 rounded-xl bg-slate-50 border border-slate-200 p-4 cursor-pointer">
            <input type="checkbox" id="agree" className="mt-1" />
            <span className="text-xs text-slate-500">Saya menyatakan data pesanan benar dan menyetujui syarat & ketentuan serta kebijakan pembatalan yang berlaku.</span>
          </label>

          <div className="flex justify-between mt-6">
            <Button variant="outline" onClick={back}>Kembali</Button>
            <Button variant="success" onClick={submit} loading={submitting}>Buat Pesanan & Reservasi Jadwal</Button>
          </div>
        </Card>
      )}
    </div>
  );
}
