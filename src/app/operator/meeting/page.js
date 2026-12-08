"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPut } from "@/components/client";
import { Card, CardTitle, Badge, Button, Modal, Input, Textarea, LoadingPage, EmptyState, Tabs, useToast } from "@/components/ui";
import { formatDate, minutesToHHmm } from "@/lib/constants";

export default function ManajemenMeeting() {
  const toast = useToast();
  const [data, setData] = useState(null);
  const [tab, setTab] = useState("todo");
  const [sel, setSel] = useState(null);
  const [f, setF] = useState({ meetingId: "", passcode: "", joinUrl: "", hostInfo: "", operatorNote: "", useZoomApi: false });
  const [busy, setBusy] = useState(false);

  const load = () => apiGet("/api/bookings").then((r) => setData(r.bookings)).catch(() => setData([]));
  useEffect(() => { load(); }, []);
  if (data === null) return <LoadingPage />;

  const todo = data.filter((b) => ["APPROVED"].includes(b.status));
  const scheduled = data.filter((b) => b.meeting?.joinUrl && ["APPROVED", "ONGOING"].includes(b.status));
  const list = tab === "todo" ? todo : scheduled;

  const open = (b) => {
    setSel(b);
    setF({
      meetingId: b.meeting?.meetingId || "", passcode: b.meeting?.passcode || "",
      joinUrl: b.meeting?.joinUrl || "", hostInfo: b.meeting?.hostInfo || "",
      operatorNote: b.meeting?.operatorNote || "", useZoomApi: false,
    });
  };
  const save = async () => {
    setBusy(true);
    try {
      const r = await apiPut("/api/bookings/" + sel.id + "/meeting", f);
      toast.success(r.message);
      setSel(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardTitle subtitle="Siapkan atau perbarui Meeting ID, Passcode, dan link Zoom lalu kirim ke konsumen">Manajemen Zoom Meeting</CardTitle>
        <Tabs tabs={[{ value: "todo", label: `Perlu Setup (${todo.length})` }, { value: "done", label: `Sudah Disiapkan (${scheduled.length})` }]} active={tab} onChange={setTab} />
      </Card>
      {list.length === 0 ? <Card><EmptyState title={tab === "todo" ? "Tidak ada meeting yang perlu disiapkan" : "Belum ada meeting disiapkan"} icon="video" /></Card> : (
        <div className="space-y-3">
          {list.map((b) => (
            <div key={b.id} className="bg-white rounded-2xl border border-slate-200 shadow-card p-4 flex flex-wrap items-center gap-3">
              <div className="flex-1 min-w-[220px]">
                <div className="flex items-center gap-2 flex-wrap">
                  <p className="font-bold text-slate-800">{b.eventName}</p>
                  {b.status === "ONGOING" && <Badge color="violet">Berlangsung</Badge>}
                  {b.rescheduleStatus === "PENDING" && <Badge color="amber">Ganti jadwal?</Badge>}
                </div>
                <p className="text-xs text-slate-400 font-mono mt-0.5">{b.bookingNumber} • {b.user?.name}</p>
                <p className="text-sm text-slate-600 mt-1">{b.schedule[0] ? formatDate(b.schedule[0].date) + " • " + minutesToHHmm(b.schedule[0].startMinutes) + " - " + minutesToHHmm(b.schedule[0].endMinutes) + " WIB" : "-"}</p>
              </div>
              {b.meeting?.joinUrl ? (
                <div className="text-xs text-right">
                  <p className="font-mono text-slate-500">{b.meeting.meetingId}</p>
                  <a href={b.meeting.joinUrl} target="_blank" className="text-brand-600 font-bold hover:underline">Buka link →</a>
                </div>
              ) : <Badge color="amber">Menunggu setup</Badge>}
              <Button size="sm" onClick={() => open(b)}>{b.meeting?.joinUrl ? "Ubah Info" : "Siapkan"}</Button>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!sel} onClose={() => setSel(null)} title={`Zoom Meeting — ${sel?.eventName || ""}`} size="lg">
        <div className="space-y-3">
          <label className="flex items-center gap-2 text-sm font-semibold text-slate-600">
            <input type="checkbox" checked={f.useZoomApi} onChange={(e) => setF({ ...f, useZoomApi: e.target.checked })} />
            Buat otomatis via Zoom API (jika integrasi terkonfigurasi)
          </label>
          <div className="grid sm:grid-cols-2 gap-3">
            <Input label="Meeting ID *" placeholder="842 1234 5678" value={f.meetingId} onChange={(e) => setF({ ...f, meetingId: e.target.value })} />
            <Input label="Passcode" value={f.passcode} onChange={(e) => setF({ ...f, passcode: e.target.value })} />
          </div>
          <Input label="Join URL *" placeholder="https://zoom.us/j/..." value={f.joinUrl} onChange={(e) => setF({ ...f, joinUrl: e.target.value })} />
          <Input label="Informasi Host" value={f.hostInfo} onChange={(e) => setF({ ...f, hostInfo: e.target.value })} hint="Jangan tuliskan password akun utama Zoom atau Host Key." />
          <Textarea label="Catatan untuk Konsumen" rows={2} value={f.operatorNote} onChange={(e) => setF({ ...f, operatorNote: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setSel(null)}>Batal</Button>
            <Button loading={busy} onClick={save}>Simpan & Kirim ke Konsumen</Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
