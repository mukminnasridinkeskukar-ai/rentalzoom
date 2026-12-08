"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/components/client";
import { Card, CardTitle, Badge, Button, Modal, Input, Textarea, Select, LoadingPage, EmptyState, useToast, Table, StatCard } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

export default function HakAksesOperator() {
  const toast = useToast();
  const [users, setUsers] = useState(null);
  const [modal, setModal] = useState(null);
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: "", email: "", password: "", whatsapp: "", skills: "", workSchedule: "" });

  const load = () => apiGet("/api/admin/users?role=OPERATOR").then((r) => setUsers(r.users)).catch(() => setUsers([]));
  useEffect(() => { load(); }, []);
  if (users === null) return <LoadingPage />;

  const saveAdd = async () => {
    setBusy(true);
    try {
      await apiPost("/api/admin/users", { ...f, role: "OPERATOR" });
      toast.success("Operator ditambahkan");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const saveEdit = async () => {
    setBusy(true);
    try {
      await apiPatch("/api/admin/users/" + sel.id, { name: f.name, whatsapp: f.whatsapp, skills: f.skills, workSchedule: f.workSchedule });
      toast.success("Profil operator diperbarui");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const toggleActive = async (u) => {
    try {
      await apiPatch("/api/admin/users/" + u.id, { status: u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" });
      load();
    } catch (e) { toast.error(e.message); }
  };
  const del = async () => {
    setBusy(true);
    try {
      const r = await apiDelete("/api/admin/users/" + sel.id);
      toast.success(r.message || "Selesai");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };

  const active = users.filter((u) => u.status === "ACTIVE").length;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Total Operator" value={users.length} icon="users" color="blue" />
        <StatCard label="Aktif" value={active} icon="check" color="green" />
        <StatCard label="Nonaktif" value={users.length - active} icon="user" color="gray" />
        <StatCard label="Hak Akses" value="Terbatas" icon="shield" color="purple" sub="tanpa akses harga/rekening/superadmin" />
      </div>

      <Card>
        <CardTitle subtitle="Operator mengelola operasional: verifikasi pembayaran, persetujuan pesanan, meeting Zoom, tugas, dan virtual background. TIDAK dapat mengubah harga global, rekening utama, atau hak akses superadmin."
          action={<Button size="sm" onClick={() => { setF({ name: "", email: "", password: "", whatsapp: "", skills: "", workSchedule: "" }); setModal("add"); }}>+ Tambah Operator</Button>}>
          Manajemen Operator ({users.length})
        </CardTitle>
        {users.length === 0 ? <EmptyState title="Belum ada operator" icon="users" /> : (
          <Table head={["Nama", "Email", "WhatsApp", "Keahlian", "Jadwal Kerja", "Tugas Selesai", "Status", "Aksi"]}>
            {users.map((u) => (
              <tr key={u.id} className="hover:bg-slate-50">
                <td className="py-2.5 pr-4 font-semibold text-slate-700">{u.name}</td>
                <td className="py-2.5 pr-4 text-slate-500">{u.email}</td>
                <td className="py-2.5 pr-4 text-slate-500">{u.whatsapp || "-"}</td>
                <td className="py-2.5 pr-4 text-xs text-slate-500">{u.operatorProfile?.skills || "-"}</td>
                <td className="py-2.5 pr-4 text-xs text-slate-500">{u.operatorProfile?.workSchedule || "-"}</td>
                <td className="py-2.5 pr-4 font-bold text-emerald-600">{u.operatorProfile?.completedTasks || 0}</td>
                <td className="py-2.5 pr-4"><Badge color={u.status === "ACTIVE" ? "green" : "gray"}>{u.status === "ACTIVE" ? "Aktif" : "Nonaktif"}</Badge></td>
                <td className="py-2.5 pr-4">
                  <div className="flex flex-wrap gap-1">
                    <button onClick={() => { setSel(u); setF({ name: u.name, email: u.email, password: "", whatsapp: u.whatsapp || "", skills: u.operatorProfile?.skills || "", workSchedule: u.operatorProfile?.workSchedule || "" }); setModal("edit"); }} className="text-[11px] font-bold text-brand-600 hover:underline">Edit</button>
                    <button onClick={() => toggleActive(u)} className="text-[11px] font-bold text-slate-500 hover:underline">{u.status === "ACTIVE" ? "Nonaktifkan" : "Aktifkan"}</button>
                    <button onClick={() => { setSel(u); setModal("del"); }} className="text-[11px] font-bold text-red-600 hover:underline">Hapus</button>
                  </div>
                </td>
              </tr>
            ))}
          </Table>
        )}
      </Card>

      <Card>
        <CardTitle subtitle="Ringkasan hak akses berbasis peran (RBAC)">Matriks Hak Akses</CardTitle>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="text-left text-[11px] uppercase text-slate-400 border-b border-slate-100">
                <th className="py-2.5 pr-4">Kemampuan</th><th className="py-2.5 pr-4">Konsumen</th><th className="py-2.5 pr-4">Operator</th><th className="py-2.5 pr-4">Superadmin</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {[
                ["Membuat & mengelola pesanan sendiri", "Ya", "-", "-"],
                ["Melihat pesanan semua konsumen", "-", "Ya", "Ya"],
                ["Verifikasi pembayaran", "-", "Ya", "Ya"],
                ["Menyetujui/menolak pesanan", "-", "Ya", "Ya"],
                ["Menyiapkan meeting & link Zoom", "-", "Ya", "Ya"],
                ["Mengerjakan virtual background", "-", "Ya", "Ya"],
                ["Menugaskan operator", "-", "Ya", "Ya"],
                ["Mengubah harga & paket", "-", "-", "Ya"],
                ["Mengelola rekening & QRIS", "-", "-", "Ya"],
                ["Mengelola pengguna & peran", "-", "-", "Ya"],
                ["Laporan, activity log, backup", "-", "-", "Ya"],
                ["Pengaturan sistem", "-", "-", "Ya"],
              ].map(([a, c, o, s]) => (
                <tr key={a} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 text-slate-600">{a}</td>
                  {[c, o, s].map((v, i) => <td key={i} className="py-2.5 pr-4"><Badge color={v === "Ya" ? "green" : "gray"}>{v}</Badge></td>)}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal open={modal === "add"} onClose={() => setModal(null)} title="Tambah Operator" size="lg">
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Nama Lengkap *" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input label="Email *" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <Input label="Password *" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} />
          <Input label="WhatsApp" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
          <div className="sm:col-span-2"><Input label="Keahlian" placeholder="cth: host zoom, desain" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} /></div>
          <div className="sm:col-span-2"><Textarea label="Jadwal Kerja" rows={2} value={f.workSchedule} onChange={(e) => setF({ ...f, workSchedule: e.target.value })} /></div>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button onClick={saveAdd} loading={busy}>Simpan</Button>
        </div>
      </Modal>

      <Modal open={modal === "edit"} onClose={() => setModal(null)} title={`Edit Operator — ${sel?.name}`} size="lg">
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Nama Lengkap" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input label="WhatsApp" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
          <div className="sm:col-span-2"><Input label="Keahlian" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} /></div>
          <div className="sm:col-span-2"><Textarea label="Jadwal Kerja" rows={2} value={f.workSchedule} onChange={(e) => setF({ ...f, workSchedule: e.target.value })} /></div>
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button onClick={saveEdit} loading={busy}>Simpan</Button>
        </div>
      </Modal>

      <Modal open={modal === "del"} onClose={() => setModal(null)} title="Hapus Operator">
        <p className="text-sm text-slate-600">Hapus operator <b>{sel?.name}</b>? Jika memiliki riwayat tugas, akun hanya dinonaktifkan.</p>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button variant="danger" loading={busy} onClick={del}>Lanjutkan</Button>
        </div>
      </Modal>
    </div>
  );
}
