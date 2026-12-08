"use client";
import React, { useEffect, useState } from "react";
import CalendarView from "@/components/CalendarView";
import { apiGet, apiPost, apiDelete } from "@/components/client";
import { Card, CardTitle, Button, Modal, Input, Select, LoadingPage, useToast, Badge, EmptyState } from "@/components/ui";

export default function KalenderAdmin() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [rules, setRules] = useState(null);
  const [special, setSpecial] = useState([]);
  const [modal, setModal] = useState(null);
  const [f, setF] = useState({ date: "", type: "HOLIDAY", note: "", startMinutes: 0, endMinutes: 1439 });
  const [ruleF, setRuleF] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = () => {
    const today = new Date().toISOString().slice(0, 10);
    const in60 = new Date(Date.now() + 60 * 86400000).toISOString().slice(0, 10);
    apiGet(`/api/availability?from=${today}&to=${in60}`).then(setData).catch(() => setData({ events: [], blocks: [], rules: [], settings: {} }));
    apiGet("/api/admin/availability").then((r) => {
      setRules(r.rules);
      setRuleF(r.rules.map((x) => ({ dayOfWeek: x.dayOfWeek, isOpen: x.isOpen, openTime: x.openTime, closeTime: x.closeTime, breakStart: x.breakStart || "", breakEnd: x.breakEnd || "" })));
    }).catch(() => {});
    apiGet("/api/admin/maintenance").then((r) => setSpecial(r.items)).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  if (!data || rules === null) return <LoadingPage />;

  const DOW = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
  const saveRules = async () => {
    setBusy(true);
    try {
      const r = await apiPut("/api/admin/availability", { rules: ruleF });
      toast.success(r.message); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const addSpecial = async () => {
    setBusy(true);
    try {
      await apiPost("/api/admin/maintenance", f);
      toast.success("Jadwal khusus ditambahkan");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const delSpecial = async (id) => {
    try { await apiDelete("/api/admin/maintenance/" + id); toast.success("Dihapus"); load(); } catch (e) { toast.error(e.message); }
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardTitle subtitle="Semua jadwal Zoom + status — gunakan untuk monitoring operasional">Kalender Zoom</CardTitle>
        <CalendarView events={data.events} blocks={data.blocks} rules={data.rules} />
      </Card>

      <Card>
        <CardTitle subtitle="Jam operasional per hari, jam istirahat, dan jadwal libur/maintenance"
          action={<div className="flex gap-2"><Button size="sm" variant="outline" onClick={() => setModal("special")}>+ Libur / Maintenance</Button><Button size="sm" onClick={saveRules} loading={busy}>Simpan Aturan</Button></div>}>
          Pengaturan Jadwal Operasional
        </CardTitle>
        <div className="space-y-2">
          {ruleF.sort((a, b) => a.dayOfWeek - b.dayOfWeek).map((r, i) => (
            <div key={i} className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 p-3">
              <span className="w-20 font-bold text-sm text-slate-700">{DOW[r.dayOfWeek]}</span>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                <input type="checkbox" checked={r.isOpen} onChange={(e) => setRuleF(ruleF.map((x, j) => j === i ? { ...x, isOpen: e.target.checked } : x))} /> Buka
              </label>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>Jam</span>
                <input type="time" className="rounded-lg border border-slate-300 px-2 py-1 text-xs" value={r.openTime} onChange={(e) => setRuleF(ruleF.map((x, j) => j === i ? { ...x, openTime: e.target.value } : x))} disabled={!r.isOpen} />
                <span>s.d.</span>
                <input type="time" className="rounded-lg border border-slate-300 px-2 py-1 text-xs" value={r.closeTime} onChange={(e) => setRuleF(ruleF.map((x, j) => j === i ? { ...x, closeTime: e.target.value } : x))} disabled={!r.isOpen} />
              </div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <span>Istirahat</span>
                <input type="time" className="rounded-lg border border-slate-300 px-2 py-1 text-xs" value={r.breakStart} onChange={(e) => setRuleF(ruleF.map((x, j) => j === i ? { ...x, breakStart: e.target.value } : x))} disabled={!r.isOpen} />
                <span>s.d.</span>
                <input type="time" className="rounded-lg border border-slate-300 px-2 py-1 text-xs" value={r.breakEnd} onChange={(e) => setRuleF(ruleF.map((x, j) => j === i ? { ...x, breakEnd: e.target.value } : x))} disabled={!r.isOpen} />
              </div>
              {!r.isOpen && <Badge color="red">Tutup</Badge>}
            </div>
          ))}
        </div>
        <p className="text-[11px] text-slate-400 mt-3">Jeda antarmeeting, durasi min/maks, batas harian, dan batas waktu reservasi diatur pada halaman Pengaturan Sistem.</p>
      </Card>

      <Card>
        <CardTitle>Jadwal Khusus / Libur / Maintenance</CardTitle>
        {special.length === 0 ? <EmptyState title="Tidak ada jadwal khusus" icon="calendar" /> : (
          <div className="space-y-2">
            {special.map((s) => (
              <div key={s.id} className="flex items-center gap-3 rounded-xl border border-slate-200 p-3">
                <Badge color={{ HOLIDAY: "red", MAINTENANCE: "gray", SPECIAL: "blue" }[s.type]}>{s.type}</Badge>
                <span className="font-semibold text-slate-700 text-sm">{s.date}</span>
                <span className="text-xs text-slate-400">{String(Math.floor(s.startMinutes / 60)).padStart(2, "0")}:{String(s.startMinutes % 60).padStart(2, "0")} - {String(Math.floor(s.endMinutes / 60)).padStart(2, "0")}:{String(s.endMinutes % 60).padStart(2, "0")}</span>
                <span className="text-sm text-slate-500 flex-1 truncate">{s.note}</span>
                <button onClick={() => delSpecial(s.id)} className="text-xs font-bold text-red-600 hover:underline">Hapus</button>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={modal === "special"} onClose={() => setModal(null)} title="Tambah Jadwal Khusus">
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Tanggal *" type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} />
          <Select label="Tipe *" value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
            <option value="HOLIDAY">Hari Libur</option>
            <option value="MAINTENANCE">Maintenance</option>
            <option value="SPECIAL">Khusus</option>
          </Select>
          <Input label="Jam Mulai (menit dari 00:00)" type="number" value={f.startMinutes} onChange={(e) => setF({ ...f, startMinutes: e.target.value })} hint="0 = 00:00, 480 = 08:00" />
          <Input label="Jam Selesai (menit)" type="number" value={f.endMinutes} onChange={(e) => setF({ ...f, endMinutes: e.target.value })} hint="1439 = 23:59 (sepanjang hari)" />
          <div className="sm:col-span-2"><Input label="Catatan" value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} /></div>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button onClick={addSpecial} loading={busy} disabled={!f.date}>Simpan</Button>
        </div>
      </Modal>
    </div>
  );
}
