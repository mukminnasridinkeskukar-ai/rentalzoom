"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/components/client";
import { Card, CardTitle, Badge, Button, Modal, Input, Select, Textarea, LoadingPage, EmptyState, useToast } from "@/components/ui";
import { formatRupiah } from "@/lib/constants";

const EMPTY = { name: "", description: "", basePrice: 100000, baseDurationHours: 1, extraHourPrice: 50000, maxParticipants: 100, featuresText: "", badge: "", isCustom: false, isActive: true, sortOrder: 0 };

export default function ManajemenPaket() {
  const toast = useToast();
  const [pkgs, setPkgs] = useState(null);
  const [addons, setAddons] = useState([]);
  const [modal, setModal] = useState(null);
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState(EMPTY);

  const load = () => {
    apiGet("/api/packages").then((r) => setPkgs(r.packages)).catch(() => setPkgs([]));
    apiGet("/api/addons").then((r) => setAddons(r.addons)).catch(() => {});
  };
  useEffect(() => { load(); }, []);
  if (pkgs === null) return <LoadingPage />;

  const openAdd = () => { setF(EMPTY); setSel(null); setModal("form"); };
  const openEdit = (p) => {
    setSel(p);
    setF({
      name: p.name, description: p.description || "", basePrice: p.basePrice, baseDurationHours: p.baseDurationHours,
      extraHourPrice: p.extraHourPrice, maxParticipants: p.maxParticipants, featuresText: (p.features || []).join("\n"),
      badge: p.badge || "", isCustom: p.isCustom, isActive: p.isActive, sortOrder: p.sortOrder,
      includedAddons: p.includedAddons || [],
    });
    setModal("form");
  };
  const save = async () => {
    setBusy(true);
    const payload = {
      name: f.name, description: f.description, basePrice: Number(f.basePrice), baseDurationHours: Number(f.baseDurationHours),
      extraHourPrice: Number(f.extraHourPrice), maxParticipants: Number(f.maxParticipants),
      features: (f.featuresText || "").split("\n").map((x) => x.trim()).filter(Boolean),
      badge: f.badge || null, isCustom: f.isCustom, isActive: f.isActive, sortOrder: Number(f.sortOrder),
      includedAddons: f.includedAddons || [],
    };
    try {
      if (sel) { await apiPatch("/api/packages/" + sel.id, payload); toast.success("Paket diperbarui. Harga berlaku untuk pemesanan berikutnya."); }
      else { await apiPost("/api/packages", payload); toast.success("Paket dibuat"); }
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const del = async () => {
    setBusy(true);
    try {
      const r = await apiDelete("/api/packages/" + sel.id);
      toast.success(r.message || "Selesai");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const toggleIncluded = (code) => {
    const cur = f.includedAddons || [];
    setF({ ...f, includedAddons: cur.includes(code) ? cur.filter((c) => c !== code) : [...cur, code] });
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardTitle subtitle="Paket aktif langsung digunakan dalam pemesanan berikutnya. Pesanan lama tetap memakai snapshot harga."
          action={<Button size="sm" onClick={openAdd}>+ Paket Baru</Button>}>
          Daftar Paket ({pkgs.length})
        </CardTitle>
        {pkgs.length === 0 ? <EmptyState title="Belum ada paket" icon="box" /> : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {pkgs.map((p) => (
              <div key={p.id} className={`rounded-2xl border p-5 ${p.isActive ? "border-slate-200 bg-white" : "border-slate-200 bg-slate-50 opacity-70"}`}>
                <div className="flex items-center justify-between">
                  <p className="font-extrabold text-slate-800">{p.name}</p>
                  <div className="flex gap-1.5">
                    {p.badge && <Badge color="purple">{p.badge}</Badge>}
                    <Badge color={p.isActive ? "green" : "gray"}>{p.isActive ? "Aktif" : "Nonaktif"}</Badge>
                  </div>
                </div>
                <p className="text-xs text-slate-500 mt-1">{p.description}</p>
                <p className="mt-2 text-xl font-extrabold text-brand-700">{formatRupiah(p.basePrice)}</p>
                <p className="text-[11px] text-slate-400">{p.baseDurationHours} jam • +{formatRupiah(p.extraHourPrice)}/jam • maks {p.maxParticipants} peserta</p>
                <ul className="mt-2 space-y-1">
                  {(p.features || []).map((ft, i) => <li key={i} className="text-[11px] text-slate-600 flex gap-1.5"><span className="text-emerald-500">✓</span>{ft}</li>)}
                </ul>
                {(p.includedAddons || []).length > 0 && (
                  <p className="text-[11px] text-emerald-600 font-semibold mt-2">Termasuk: {(p.includedAddons || []).join(", ")}</p>
                )}
                <div className="flex gap-2 mt-4">
                  <Button size="sm" variant="outline" className="flex-1" onClick={() => openEdit(p)}>Edit</Button>
                  <Button size="sm" variant="danger" onClick={() => { setSel(p); setModal("delete"); }}>Hapus</Button>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      <Modal open={modal === "form"} onClose={() => setModal(null)} title={sel ? `Edit Paket — ${sel.name}` : "Paket Baru"} size="lg">
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Nama Paket *" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input label="Badge (opsional)" placeholder="cth: Terpopuler" value={f.badge} onChange={(e) => setF({ ...f, badge: e.target.value })} />
          <div className="sm:col-span-2"><Textarea label="Deskripsi" rows={2} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} /></div>
          <Input label="Harga Dasar (IDR) *" type="number" value={f.basePrice} onChange={(e) => setF({ ...f, basePrice: e.target.value })} />
          <Input label="Durasi Dasar (jam) *" type="number" step="0.5" value={f.baseDurationHours} onChange={(e) => setF({ ...f, baseDurationHours: e.target.value })} />
          <Input label="Harga per Jam Tambahan (IDR)" type="number" value={f.extraHourPrice} onChange={(e) => setF({ ...f, extraHourPrice: e.target.value })} />
          <Input label="Kapasitas Peserta" type="number" value={f.maxParticipants} onChange={(e) => setF({ ...f, maxParticipants: e.target.value })} />
          <Input label="Urutan Tampil" type="number" value={f.sortOrder} onChange={(e) => setF({ ...f, sortOrder: e.target.value })} />
          <div className="sm:col-span-2">
            <Textarea label="Fasilitas (satu per baris)" rows={4} value={f.featuresText} onChange={(e) => setF({ ...f, featuresText: e.target.value })} placeholder={"Sewa Zoom\nLink meeting\nTanpa operator"} />
          </div>
          <div className="sm:col-span-2">
            <p className="text-xs font-semibold text-slate-600 mb-1.5">Layanan Tambahan Termasuk dalam Paket</p>
            <div className="flex flex-wrap gap-2">
              {addons.map((a) => (
                <button key={a.code} onClick={() => toggleIncluded(a.code)}
                  className={`rounded-full px-3 py-1.5 text-xs font-bold border-2 transition ${(f.includedAddons || []).includes(a.code) ? "border-emerald-500 bg-emerald-50 text-emerald-700" : "border-slate-200 text-slate-500"}`}>
                  {(f.includedAddons || []).includes(a.code) ? "✓ " : "+ "}{a.name}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={f.isCustom} onChange={(e) => setF({ ...f, isCustom: e.target.checked })} /> Paket Custom (harga menyesuaikan kebutuhan)
          </label>
          <label className="flex items-center gap-2 text-sm text-slate-600">
            <input type="checkbox" checked={f.isActive} onChange={(e) => setF({ ...f, isActive: e.target.checked })} /> Status aktif
          </label>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button onClick={save} loading={busy}>{sel ? "Simpan Perubahan" : "Buat Paket"}</Button>
        </div>
      </Modal>

      <Modal open={modal === "delete"} onClose={() => setModal(null)} title="Hapus Paket">
        <p className="text-sm text-slate-600">Paket dengan riwayat pesanan otomatis dinonaktifkan (bukan dihapus) untuk menjaga integritas transaksi.</p>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button variant="danger" loading={busy} onClick={del}>Lanjutkan</Button>
        </div>
      </Modal>
    </div>
  );
}
