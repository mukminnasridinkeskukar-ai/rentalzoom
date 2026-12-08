"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/components/client";
import { Card, CardTitle, Badge, Button, Modal, Input, Select, LoadingPage, EmptyState, useToast, Table } from "@/components/ui";
import { formatRupiah, formatDateTime } from "@/lib/constants";

export default function PengaturanHarga() {
  const toast = useToast();
  const [addons, setAddons] = useState(null);
  const [coupons, setCoupons] = useState(null);
  const [modal, setModal] = useState(null);
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [addonF, setAddonF] = useState({ code: "", name: "", description: "", price: 0 });
  const [couponF, setCouponF] = useState({ code: "", type: "PERCENT", value: 10, minAmount: 0, maxDiscount: "", validFrom: "", validUntil: "", usageLimit: "", description: "", isActive: true });

  const load = () => {
    apiGet("/api/addons").then((r) => setAddons(r.addons)).catch(() => setAddons([]));
    apiGet("/api/admin/coupons").then((r) => setCoupons(r.coupons)).catch(() => setCoupons([]));
  };
  useEffect(() => { load(); }, []);
  if (addons === null || coupons === null) return <LoadingPage />;

  const saveAddon = async () => {
    setBusy(true);
    try {
      if (sel?.kind === "addon") await apiPatch("/api/addons/" + sel.id, { name: addonF.name, description: addonF.description, price: Number(addonF.price) });
      else await apiPost("/api/addons", addonF);
      toast.success("Layanan tambahan disimpan");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const saveCoupon = async () => {
    setBusy(true);
    const payload = {
      ...couponF, value: Number(couponF.value), minAmount: Number(couponF.minAmount),
      maxDiscount: couponF.maxDiscount ? Number(couponF.maxDiscount) : null,
      validFrom: couponF.validFrom ? new Date(couponF.validFrom).toISOString() : null,
      validUntil: couponF.validUntil ? new Date(couponF.validUntil).toISOString() : null,
      usageLimit: couponF.usageLimit ? Number(couponF.usageLimit) : null,
    };
    try {
      if (sel?.kind === "coupon") await apiPatch("/api/admin/coupons/" + sel.id, payload);
      else await apiPost("/api/admin/coupons", payload);
      toast.success("Kupon disimpan");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const del = async () => {
    setBusy(true);
    try {
      if (sel.kind === "coupon") await apiDelete("/api/admin/coupons/" + sel.id);
      setModal(null); load(); toast.success("Dihapus");
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  return (
    <div className="space-y-5">
      <Card>
        <CardTitle subtitle="Biaya layanan tambahan yang dapat dipilih konsumen saat memesan"
          action={<Button size="sm" onClick={() => { setSel(null); setAddonF({ code: "", name: "", description: "", price: 0 }); setModal("addon"); }}>+ Layanan Baru</Button>}>
          Biaya Layanan Tambahan
        </CardTitle>
        <Table head={["Kode", "Nama", "Deskripsi", "Harga", "Status", "Aksi"]}>
          {addons.map((a) => (
            <tr key={a.id} className="hover:bg-slate-50">
              <td className="py-2.5 pr-4 font-mono text-xs font-bold text-accent-700">{a.code}</td>
              <td className="py-2.5 pr-4 font-semibold text-slate-700">{a.name}</td>
              <td className="py-2.5 pr-4 text-slate-500 text-xs">{a.description || "-"}</td>
              <td className="py-2.5 pr-4 font-bold text-brand-700">{formatRupiah(a.price)}</td>
              <td className="py-2.5 pr-4"><Badge color={a.isActive ? "green" : "gray"}>{a.isActive ? "Aktif" : "Nonaktif"}</Badge></td>
              <td className="py-2.5 pr-4"><button onClick={() => { setSel({ kind: "addon", ...a }); setAddonF({ code: a.code, name: a.name, description: a.description || "", price: a.price }); setModal("addon"); }} className="text-[11px] font-bold text-brand-600 hover:underline">Edit Harga</button></td>
            </tr>
          ))}
        </Table>
      </Card>

      <Card>
        <CardTitle subtitle="Kode promo dan diskon — digunakan otomatis pada kalkulasi harga backend"
          action={<Button size="sm" variant="purple" onClick={() => { setSel(null); setCouponF({ code: "", type: "PERCENT", value: 10, minAmount: 0, maxDiscount: "", validFrom: "", validUntil: "", usageLimit: "", description: "", isActive: true }); setModal("coupon"); }}>+ Kupon Baru</Button>}>
          Kupon & Promo ({coupons.length})
        </CardTitle>
        {coupons.length === 0 ? <EmptyState title="Belum ada kupon" icon="money" /> : (
          <Table head={["Kode", "Tipe", "Nilai", "Min. Belanja", "Terpakai", "Berlaku", "Status", "Aksi"]}>
            {coupons.map((c) => (
              <tr key={c.id} className="hover:bg-slate-50">
                <td className="py-2.5 pr-4 font-mono font-bold text-slate-700">{c.code}</td>
                <td className="py-2.5 pr-4"><Badge color="purple">{c.type === "PERCENT" ? "Persen" : "Nominal"}</Badge></td>
                <td className="py-2.5 pr-4 font-semibold">{c.type === "PERCENT" ? c.value + "%" : formatRupiah(c.value)}{c.maxDiscount ? ` (maks ${formatRupiah(c.maxDiscount)})` : ""}</td>
                <td className="py-2.5 pr-4 text-slate-500">{formatRupiah(c.minAmount)}</td>
                <td className="py-2.5 pr-4 text-slate-500">{c.usedCount}{c.usageLimit ? "/" + c.usageLimit : ""}</td>
                <td className="py-2.5 pr-4 text-xs text-slate-400">{c.validUntil ? "s.d. " + new Date(c.validUntil).toLocaleDateString("id-ID") : "tanpa batas"}</td>
                <td className="py-2.5 pr-4"><Badge color={c.isActive ? "green" : "gray"}>{c.isActive ? "Aktif" : "Nonaktif"}</Badge></td>
                <td className="py-2.5 pr-4">
                  <div className="flex gap-1">
                    <button onClick={() => { setSel({ kind: "coupon", ...c }); setCouponF({ code: c.code, type: c.type, value: c.value, minAmount: c.minAmount, maxDiscount: c.maxDiscount || "", validFrom: c.validFrom ? c.validFrom.slice(0, 10) : "", validUntil: c.validUntil ? c.validUntil.slice(0, 10) : "", usageLimit: c.usageLimit || "", description: c.description || "", isActive: c.isActive }); setModal("coupon"); }} className="text-[11px] font-bold text-brand-600 hover:underline">Edit</button>
                    <button onClick={() => { setSel({ kind: "coupon", ...c }); setModal("del"); }} className="text-[11px] font-bold text-red-600 hover:underline">Hapus</button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Modal open={modal === "addon"} onClose={() => setModal(null)} title={sel?.kind === "addon" ? "Edit Layanan Tambahan" : "Layanan Tambahan Baru"}>
        <div className="space-y-3">
          {!sel && <Input label="Kode *" placeholder="cth: OPERATOR / VB / DESIGN / TECHNICAL" value={addonF.code} onChange={(e) => setAddonF({ ...addonF, code: e.target.value.toUpperCase() })} />}
          <Input label="Nama *" value={addonF.name} onChange={(e) => setAddonF({ ...addonF, name: e.target.value })} />
          <Input label="Deskripsi" value={addonF.description} onChange={(e) => setAddonF({ ...addonF, description: e.target.value })} />
          <Input label="Harga (IDR) *" type="number" value={addonF.price} onChange={(e) => setAddonF({ ...addonF, price: e.target.value })} />
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
            <Button onClick={saveAddon} loading={busy}>Simpan</Button>
          </div>
        </div>
      </Modal>

      <Modal open={modal === "coupon"} onClose={() => setModal(null)} title={sel?.kind === "coupon" ? `Edit Kupon ${sel.code}` : "Kupon Baru"} size="lg">
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Kode *" placeholder="WELCOME10" value={couponF.code} onChange={(e) => setCouponF({ ...couponF, code: e.target.value.toUpperCase() })} disabled={!!sel} />
          <Select label="Tipe *" value={couponF.type} onChange={(e) => setCouponF({ ...couponF, type: e.target.value })}>
            <option value="PERCENT">Persen (%)</option>
            <option value="FIXED">Nominal (IDR)</option>
          </Select>
          <Input label={couponF.type === "PERCENT" ? "Nilai Persen *" : "Nilai Nominal (IDR) *"} type="number" value={couponF.value} onChange={(e) => setCouponF({ ...couponF, value: e.target.value })} />
          <Input label="Minimal Transaksi (IDR)" type="number" value={couponF.minAmount} onChange={(e) => setCouponF({ ...couponF, minAmount: e.target.value })} />
          {couponF.type === "PERCENT" && <Input label="Maksimal Diskon (IDR, opsional)" type="number" value={couponF.maxDiscount} onChange={(e) => setCouponF({ ...couponF, maxDiscount: e.target.value })} />}
          <Input label="Batas Penggunaan (opsional)" type="number" value={couponF.usageLimit} onChange={(e) => setCouponF({ ...couponF, usageLimit: e.target.value })} />
          <Input label="Berlaku Dari" type="date" value={couponF.validFrom} onChange={(e) => setCouponF({ ...couponF, validFrom: e.target.value })} />
          <Input label="Berlaku Sampai" type="date" value={couponF.validUntil} onChange={(e) => setCouponF({ ...couponF, validUntil: e.target.value })} />
          <div className="sm:col-span-2"><Input label="Deskripsi" value={couponF.description} onChange={(e) => setCouponF({ ...couponF, description: e.target.value })} /></div>
          <label className="flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={couponF.isActive} onChange={(e) => setCouponF({ ...couponF, isActive: e.target.checked })} /> Aktif</label>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button onClick={saveCoupon} loading={busy}>Simpan</Button>
        </div>
      </Modal>

      <Modal open={modal === "del"} onClose={() => setModal(null)} title="Hapus Kupon">
        <p className="text-sm text-slate-600">Hapus kupon <b>{sel?.code}</b>?</p>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button variant="danger" loading={busy} onClick={del}>Hapus</Button>
        </div>
      </Modal>
    </div>
  );
}
