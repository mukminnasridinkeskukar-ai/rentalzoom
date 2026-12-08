"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPatch, apiPost, UploadBox } from "@/components/client";
import { Card, CardTitle, Badge, Button, Modal, Input, Textarea, LoadingPage, EmptyState, useToast } from "@/components/ui";

const VB_COLORS = { REQUESTED: "amber", IN_PROGRESS: "blue", REVIEW: "orange", COMPLETED: "green", REVISION: "violet", REJECTED: "red" };
const VB_LABELS = { REQUESTED: "Permintaan Baru", IN_PROGRESS: "Dikerjakan", REVIEW: "Menunggu Review", COMPLETED: "Selesai", REVISION: "Revisi", REJECTED: "Ditolak" };

export default function VirtualBackgroundKonsumen() {
  const toast = useToast();
  const [items, setItems] = useState(null);
  const [modal, setModal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [rev, setRev] = useState({ item: null, note: "" });
  const [f, setF] = useState({ serviceType: "STANDARD", theme: "Profesional Biru", text: "", instructions: "", logoUrl: "", referenceUrl: "" });

  const load = () => apiGet("/api/virtual-backgrounds").then((r) => setItems(r.items)).catch(() => setItems([]));
  useEffect(() => { load(); }, []);
  if (!items) return <LoadingPage />;

  const submit = async () => {
    setBusy(true);
    try {
      await apiPost("/api/virtual-backgrounds", { serviceType: f.serviceType, theme: f.theme, textContent: f.text, instructions: f.instructions, logoUrl: f.logoUrl, referenceUrl: f.referenceUrl });
      toast.success("Permintaan desain terkirim ke operator");
      setModal(false); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const sendRevision = async () => {
    if (!rev.note.trim()) { toast.error("Isi catatan revisi"); return; }
    setBusy(true);
    try {
      await apiPatch("/api/virtual-backgrounds/" + rev.item.id, { action: "request_revision", revisionNote: rev.note });
      toast.success("Permintaan revisi terkirim");
      setRev({ item: null, note: "" }); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardTitle subtitle="Ajukan desain virtual background untuk Zoom Anda dan unduh hasilnya di sini"
          action={<Button size="sm" onClick={() => setModal(true)}>+ Permintaan Baru</Button>}>Virtual Background</CardTitle>
        {items.length === 0 ? (
          <EmptyState title="Belum ada permintaan desain" description="Ajukan permintaan dan operator kami akan membuat desain untuk Anda." icon="image"
            action={<Button size="sm" onClick={() => setModal(true)}>Ajukan Sekarang</Button>} />
        ) : (
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {items.map((v) => (
              <div key={v.id} className="rounded-2xl border border-slate-200 overflow-hidden bg-white shadow-card">
                {v.resultUrl ? (
                  <img src={v.resultUrl} alt="Hasil desain" className="w-full aspect-video object-cover bg-slate-50" />
                ) : (
                  <div className="w-full aspect-video bg-gradient-to-br from-brand-50 to-accent-50 flex flex-col items-center justify-center text-slate-400">
                    <svg className="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                    <p className="text-xs mt-2">Menunggu hasil desain</p>
                  </div>
                )}
                <div className="p-4">
                  <div className="flex items-center justify-between gap-2">
                    <p className="font-bold text-sm text-slate-700 truncate">{v.theme || (v.serviceType === "CUSTOM_DESIGN" ? "Desain Custom" : "Desain Standar")}</p>
                    <Badge color={VB_COLORS[v.status]}>{VB_LABELS[v.status]}</Badge>
                  </div>
                  <p className="text-xs text-slate-400 mt-1 font-mono">{v.serviceType === "CUSTOM_DESIGN" ? "Desain Custom" : "Standar"} • {new Date(v.createdAt).toLocaleDateString("id-ID")}</p>
                  {v.textContent && <p className="text-xs text-slate-500 mt-1">Teks: {v.textContent}</p>}
                  {v.revisionNote && <p className="text-[11px] text-violet-600 mt-1">Revisi: {v.revisionNote}</p>}
                  <div className="flex gap-2 mt-3">
                    {v.resultUrl && ["REVIEW", "COMPLETED"].includes(v.status) && (
                      <>
                        <a href={v.resultUrl} download target="_blank" className="flex-1 text-center rounded-lg bg-brand-600 text-white text-xs font-bold py-2 hover:bg-brand-700">Unduh</a>
                        <button onClick={() => setRev({ item: v, note: "" })} className="flex-1 rounded-lg border border-slate-300 text-slate-600 text-xs font-bold py-2 hover:bg-slate-50">Minta Revisi</button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={modal} onClose={() => setModal(false)} title="Permintaan Virtual Background Baru" size="lg">
        <div className="space-y-3">
          <label className="block">
            <span className="block text-xs font-semibold text-slate-600 mb-1.5">Jenis Layanan</span>
            <div className="grid grid-cols-2 gap-2">
              {[["STANDARD", "Desain Standar"], ["CUSTOM_DESIGN", "Desain Custom (premium)"]].map(([v, l]) => (
                <button key={v} onClick={() => setF({ ...f, serviceType: v })} className={`rounded-xl border-2 p-3 text-sm font-bold transition ${f.serviceType === v ? "border-brand-500 bg-brand-50 text-brand-700" : "border-slate-200 text-slate-500"}`}>{l}</button>
              ))}
            </div>
          </label>
          <Input label="Tema Desain" placeholder="cth: Profesional Biru" value={f.theme} onChange={(e) => setF({ ...f, theme: e.target.value })} />
          <Input label="Teks yang Ditampilkan" placeholder="cth: WEBINAR NASIONAL 2026" value={f.text} onChange={(e) => setF({ ...f, text: e.target.value })} />
          <Textarea label="Instruksi Desain" rows={3} placeholder="Jelaskan keinginan Anda: warna, posisi logo, gaya, dsb." value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })} />
          <UploadBox label="Logo Organisasi" accept="image/png,image/jpeg,image/webp" value={f.logoUrl} onChange={(url) => setF({ ...f, logoUrl: url })} />
          <UploadBox label="Foto / Referensi" accept="image/png,image/jpeg,image/webp" value={f.referenceUrl} onChange={(url) => setF({ ...f, referenceUrl: url })} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal(false)}>Batal</Button>
            <Button onClick={submit} loading={busy}>Kirim Permintaan</Button>
          </div>
        </div>
      </Modal>

      <Modal open={!!rev.item} onClose={() => setRev({ item: null, note: "" })} title="Minta Revisi Desain">
        <p className="text-sm text-slate-500 mb-3">Sertakan detail perubahan yang diinginkan agar operator dapat memproses revisi dengan tepat.</p>
        <Textarea label="Catatan Revisi *" rows={3} value={rev.note} onChange={(e) => setRev({ ...rev, note: e.target.value })} placeholder="cth: ubah warna teks menjadi emas, perbesar logo" />
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setRev({ item: null, note: "" })}>Batal</Button>
          <Button onClick={sendRevision} loading={busy}>Kirim Revisi</Button>
        </div>
      </Modal>
    </div>
  );
}
