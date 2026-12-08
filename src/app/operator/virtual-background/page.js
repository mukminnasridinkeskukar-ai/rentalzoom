"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPatch, uploadFile } from "@/components/client";
import { Card, CardTitle, Badge, Button, Modal, Select, Textarea, LoadingPage, EmptyState, Tabs, useToast } from "@/components/ui";

const COLORS = { REQUESTED: "amber", IN_PROGRESS: "blue", REVIEW: "orange", COMPLETED: "green", REVISION: "violet", REJECTED: "red" };
const LABELS = { REQUESTED: "Permintaan Baru", IN_PROGRESS: "Dikerjakan", REVIEW: "Menunggu Review", COMPLETED: "Selesai", REVISION: "Perlu Revisi", REJECTED: "Ditolak" };

export default function VirtualBackgroundOperator() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [tab, setTab] = useState("open");
  const [sel, setSel] = useState(null);
  const [f, setF] = useState({ status: "IN_PROGRESS", resultUrl: "", revisionNote: "" });
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const load = () => apiGet("/api/virtual-backgrounds").then((r) => setItems(r.items)).catch(() => setItems([]));
  useEffect(() => { load(); }, []);
  if (!items) return <LoadingPage />;

  const open = items.filter((v) => ["REQUESTED", "IN_PROGRESS", "REVISION"].includes(v.status));
  const closed = items.filter((v) => ["REVIEW", "COMPLETED", "REJECTED"].includes(v.status));
  const list = tab === "open" ? open : closed;

  const openDetail = (v) => { setSel(v); setF({ status: v.status === "REQUESTED" ? "IN_PROGRESS" : v.status === "REVISION" ? "IN_PROGRESS" : v.status, resultUrl: v.resultUrl || "", revisionNote: v.revisionNote || "" }); };

  const handleFile = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const r = await uploadFile(file);
      setF((x) => ({ ...x, resultUrl: r.url }));
    } catch (e2) { toast.error(e2.message); }
    setUploading(false);
  };

  const save = async () => {
    setBusy(true);
    try {
      const r = await apiPatch("/api/virtual-backgrounds/" + sel.id, { status: f.status, resultUrl: f.resultUrl || undefined, resultName: f.resultUrl ? f.resultUrl.split("/").pop() : undefined, revisionNote: f.revisionNote || undefined });
      toast.success(r.message || "Diperbarui");
      setSel(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardTitle subtitle="Permintaan desain virtual background dari konsumen">Pekerjaan Virtual Background</CardTitle>
        <Tabs tabs={[{ value: "open", label: `Terbuka (${open.length})` }, { value: "closed", label: `Selesai/Review (${closed.length})` }]} active={tab} onChange={setTab} />
      </Card>
      {list.length === 0 ? <Card><EmptyState title="Tidak ada pekerjaan" icon="image" /></Card> : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map((v) => (
            <div key={v.id} className="rounded-2xl border border-slate-200 bg-white shadow-card overflow-hidden">
              {v.logoUrl && <img src={v.logoUrl} alt="Logo" className="w-full h-28 object-cover border-b border-slate-100 bg-slate-50" />}
              <div className="p-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-bold text-slate-800 text-sm truncate">{v.user?.name}</p>
                  <Badge color={COLORS[v.status]}>{LABELS[v.status]}</Badge>
                </div>
                <p className="text-[11px] text-slate-400 mt-0.5">{v.serviceType === "CUSTOM_DESIGN" ? "Desain Custom" : "Standar"} • {new Date(v.createdAt).toLocaleDateString("id-ID")}{v.booking ? ` • ${v.booking.bookingNumber}` : ""}</p>
                <div className="mt-2 text-xs text-slate-600 space-y-0.5">
                  {v.theme && <p><b>Tema:</b> {v.theme}</p>}
                  {v.textContent && <p><b>Teks:</b> {v.textContent}</p>}
                  {v.instructions && <p className="text-slate-500"><b>Instruksi:</b> {v.instructions}</p>}
                  {v.status === "REVISION" && v.revisionNote && <p className="text-violet-600"><b>Revisi:</b> {v.revisionNote}</p>}
                </div>
                {v.referenceUrl && <a href={v.referenceUrl} target="_blank" className="text-xs font-bold text-brand-600 hover:underline mt-2 inline-block">Lihat referensi →</a>}
                {v.resultUrl && <div className="mt-2 rounded-lg border border-slate-200 p-2"><img src={v.resultUrl} alt="Hasil" className="w-full aspect-video object-cover rounded" /></div>}
                <Button size="sm" className="mt-3 w-full" onClick={() => openDetail(v)}>Kelola Pekerjaan</Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!sel} onClose={() => setSel(null)} title={`Kelola Desain — ${sel?.user?.name || ""}`} size="lg">
        {sel && (
          <div className="space-y-3">
            {sel.logoUrl && <img src={sel.logoUrl} alt="Logo" className="max-h-40 rounded-xl border border-slate-200" />}
            <Select label="Status Pekerjaan" value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}>
              {["REQUESTED", "IN_PROGRESS", "REVIEW", "COMPLETED", "REJECTED"].map((s) => <option key={s} value={s}>{LABELS[s]}</option>)}
            </Select>
            <div>
              <span className="block text-xs font-semibold text-slate-600 mb-1.5">Unggah Hasil Desain (PNG/JPG, resolusi 1920×1080 direkomendasikan untuk Zoom)</span>
              <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600 cursor-pointer hover:border-brand-400">
                {uploading ? "Mengunggah..." : "Pilih File Hasil"}
                <input type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={handleFile} disabled={uploading} />
              </label>
              {f.resultUrl && <p className="text-xs text-emerald-600 font-semibold mt-1">✓ {f.resultUrl.split("/").pop()}</p>}
              {f.resultUrl && <img src={f.resultUrl} alt="Preview hasil" className="mt-2 rounded-lg border border-slate-200 w-full aspect-video object-cover" />}
            </div>
            {(f.status === "REJECTED") && <Textarea label="Alasan Penolakan" rows={2} value={f.revisionNote} onChange={(e) => setF({ ...f, revisionNote: e.target.value })} />}
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setSel(null)}>Batal</Button>
              <Button loading={busy} onClick={save}>Simpan & Kirim ke Konsumen</Button>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
