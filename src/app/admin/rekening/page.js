"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/components/client";
import { Card, CardTitle, Badge, Button, Modal, Input, Textarea, UploadBox, LoadingPage, EmptyState, useToast } from "@/components/ui";

const EMPTY = { bankName: "", accountNumber: "", accountHolder: "", logoUrl: "", qrisUrl: "", instructions: "", isActive: true, sortOrder: 0 };

export default function RekeningBank() {
  const toast = useToast();
  const [accounts, setAccounts] = useState(null);
  const [modal, setModal] = useState(null);
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState(EMPTY);

  const load = () => apiGet("/api/admin/bank-accounts").then((r) => setAccounts(r.accounts)).catch(() => setAccounts([]));
  useEffect(() => { load(); }, []);
  if (accounts === null) return <LoadingPage />;

  const save = async () => {
    setBusy(true);
    try {
      if (sel) { await apiPatch("/api/admin/bank-accounts/" + sel.id, f); toast.success("Rekening diperbarui"); }
      else { await apiPost("/api/admin/bank-accounts", f); toast.success("Rekening ditambahkan"); }
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const del = async () => {
    setBusy(true);
    try {
      const r = await apiDelete("/api/admin/bank-accounts/" + sel.id);
      toast.success(r.message || "Selesai");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardTitle subtitle="Beberapa rekening dapat aktif bersamaan; konsumen memilih saat membayar"
          action={<Button size="sm" onClick={() => { setF(EMPTY); setSel(null); setModal("form"); }}>+ Rekening Baru</Button>}>
          Rekening Bank & QRIS ({accounts.length})
        </CardTitle>
        {accounts.length === 0 ? <EmptyState title="Belum ada rekening" description="Tambahkan rekening tujuan pembayaran dan QRIS." icon="bank" /> : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {accounts.map((a) => (
              <div key={a.id} className={`rounded-2xl border p-5 ${a.isActive ? "border-slate-200 bg-white shadow-card" : "border-slate-200 bg-slate-50 opacity-70"}`}>
                <div className="flex items-center justify-between">
                  <p className="font-extrabold text-slate-800">{a.bankName}</p>
                  <Badge color={a.isActive ? "green" : "gray"}>{a.isActive ? "Aktif" : "Nonaktif"}</Badge>
                </div>
                <p className="font-mono font-bold text-brand-700 text-lg mt-2">{a.accountNumber}</p>
                <p className="text-xs text-slate-500">a.n. {a.accountHolder}</p>
                {a.instructions && <p className="text-[11px] text-slate-400 mt-2">{a.instructions}</p>}
                <div className="flex gap-3 mt-3">
                  {a.qrisUrl && <img src={a.qrisUrl} alt="QRIS" className="h-20 rounded-lg border border-slate-200" />}
                  {a.logoUrl && <img src={a.logoUrl} alt="Logo bank" className="h-10 self-center rounded border border-slate-200 object-contain" />}
                </div>
                <div className="flex gap-2 mt-4">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => { setSel(a); setF({ ...EMPTY, ...a }); setModal("form"); }}>Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => { setSel(a); setModal("del"); }}>Hapus</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={modal === "form"} onClose={() => setModal(null)} title={sel ? "Edit Rekening" : "Rekening Baru"} size="lg">
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Nama Bank *" value={f.bankName} onChange={(e) => setF({ ...f, bankName: e.target.value })} />
          <Input label="Nomor Rekening *" value={f.accountNumber} onChange={(e) => setF({ ...f, accountNumber: e.target.value })} />
          <Input label="Nama Pemilik Rekening *" value={f.accountHolder} onChange={(e) => setF({ ...f, accountHolder: e.target.value })} />
          <Input label="Urutan Tampil" type="number" value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: e.target.value })} />
          <div className="sm:col-span-2"><UploadBox label="Logo Bank (opsional)" accept="image/png,image/jpeg,image/webp" value={f.logoUrl} onChange={(url) => setF({ ...f, logoUrl: url })} /></div>
          <div className="sm:col-span-2"><UploadBox label="QRIS (opsional)" accept="image/png,image/jpeg,image/webp" value={f.qrisUrl} onChange={(url) => setF({ ...f, qrisUrl: url })} hint="Tampilkan gambar QRIS agar konsumen dapat memindai" /></div>
          <div className="sm:col-span-2"><Textarea label="Instruksi Pembayaran" rows={2} value={f.instructions} onChange={(e) => setF({ ...f, instructions: e.target.value })} placeholder="cth: gunakan mobile banking dan sertakan kode unik" /></div>
          <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Status aktif</label>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button onClick={save} loading={busy}>Simpan</Button>
        </div>
      </Modal>

      <Modal open={modal === "del"} onClose={() => setModal(null)} title="Hapus Rekening">
        <p className="text-sm text-slate-600">Rekening dengan riwayat transaksi hanya dinonaktifkan. Lanjutkan menghapus <b>{sel?.bankName} — {sel?.accountNumber}</b>?</p>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button variant="danger" loading={busy} onClick={del}>Hapus</Button>
        </div>
      </Modal>
    </div>
  );
}
