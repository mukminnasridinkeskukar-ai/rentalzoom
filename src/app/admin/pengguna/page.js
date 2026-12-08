"use client";
import React, { useEffect, useState } from "react";
import { apiGet, apiPost, apiPatch, apiDelete } from "@/components/client";
import { Card, CardTitle, Badge, Button, Modal, Input, Select, LoadingPage, EmptyState, Tabs, useToast, Table } from "@/components/ui";
import { formatDateTime } from "@/lib/constants";

export default function ManajemenPengguna() {
  const toast = useToast();
  const [users, setUsers] = useState(null);
  const [role, setRole] = useState("CONSUMER");
  const [q, setQ] = useState("");
  const [modal, setModal] = useState(null); // add | edit | delete | reset
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [f, setF] = useState({ name: "", email: "", whatsapp: "", password: "", role: "CONSUMER", skills: "", workSchedule: "" });
  const [newPw, setNewPw] = useState(null);

  const load = () => apiGet("/api/admin/users?" + (role ? "role=" + role : "") + (q ? "&q=" + encodeURIComponent(q) : "")).then((r) => setUsers(r.users)).catch(() => setUsers([]));
  useEffect(() => { load(); }, [role, q]);
  if (users === null) return <LoadingPage />;

  const openEdit = (u) => {
    setSel(u);
    setF({ name: u.name, email: u.email, whatsapp: u.whatsapp || "", password: "", role: u.role, skills: u.operatorProfile?.skills || "", workSchedule: u.operatorProfile?.workSchedule || "" });
    setModal("edit");
  };
  const saveAdd = async () => {
    setBusy(true);
    try {
      await apiPost("/api/admin/users", f);
      toast.success("Pengguna dibuat");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const saveEdit = async () => {
    setBusy(true);
    try {
      await apiPatch("/api/admin/users/" + sel.id, { name: f.name, whatsapp: f.whatsapp, role: f.role, skills: f.skills, workSchedule: f.workSchedule });
      toast.success("Pengguna diperbarui");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const doDelete = async () => {
    setBusy(true);
    try {
      const r = await apiDelete("/api/admin/users/" + sel.id);
      toast.success(r.message || "Selesai");
      setModal(null); load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const doReset = async () => {
    setBusy(true);
    try {
      const r = await apiPatch("/api/admin/users/" + sel.id, { resetPassword: true });
      setNewPw(r.newPassword);
      load();
    } catch (e) { toast.error(e.message); }
    setBusy(false);
  };
  const toggleStatus = async (u) => {
    try {
      await apiPatch("/api/admin/users/" + u.id, { status: u.status === "ACTIVE" ? "INACTIVE" : "ACTIVE" });
      toast.success("Status diubah");
      load();
    } catch (e) { toast.error(e.message); }
  };

  const roleTabs = [
    { value: "CONSUMER", label: "Konsumen" },
    { value: "OPERATOR", label: "Operator" },
    { value: "SUPERADMIN", label: "Superadmin" },
    { value: "", label: "Semua" },
  ];
  return (
    <div className="space-y-4">
      <Card>
        <CardTitle subtitle="Kelola seluruh pengguna, peran, dan status akun"
          action={<Button size="sm" onClick={() => { setF({ name: "", email: "", whatsapp: "", password: "", role: role || "CONSUMER", skills: "", workSchedule: "" }); setModal("add"); }}>+ Tambah Pengguna</Button>}>
          Pengguna ({users.length})
        </CardTitle>
        <Input placeholder="Cari nama / email..." value={q} onChange={(e) => setQ(e.target.value)} />
        <div className="mt-3"><Tabs tabs={roleTabs} active={role} onChange={setRole} /></div>
        <div className="mt-4">
          {users.length === 0 ? <EmptyState title="Tidak ada pengguna" icon="users" /> : (
            <Table head={["Nama", "Email", "WA", "Peran", "Status", "Pesanan", "Terdaftar", "Aksi"]}>
              {users.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50">
                  <td className="py-2.5 pr-4 font-semibold text-slate-700">{u.name}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{u.email}</td>
                  <td className="py-2.5 pr-4 text-slate-500">{u.whatsapp || "-"}</td>
                  <td className="py-2.5 pr-4">
                    <Badge color={{ CONSUMER: "green", OPERATOR: "blue", SUPERADMIN: "purple" }[u.role]}>{u.role}</Badge>
                  </td>
                  <td className="py-2.5 pr-4"><Badge color={u.status === "ACTIVE" ? "green" : "gray"}>{u.status === "ACTIVE" ? "Aktif" : "Nonaktif"}</Badge></td>
                  <td className="py-2.5 pr-4 text-slate-500">{u._count?.bookings || 0}</td>
                  <td className="py-2.5 pr-4 text-xs text-slate-400">{formatDateTime(u.createdAt)}</td>
                  <td className="py-2.5 pr-4">
                    <div className="flex flex-wrap gap-1">
                      <button onClick={() => openEdit(u)} className="text-[11px] font-bold text-brand-600 hover:underline">Edit</button>
                      <button onClick={() => { setSel(u); setModal("reset"); }} className="text-[11px] font-bold text-amber-600 hover:underline">Reset PW</button>
                      <button onClick={() => toggleStatus(u)} className="text-[11px] font-bold text-slate-500 hover:underline">{u.status === "ACTIVE" ? "Nonaktifkan" : "Aktifkan"}</button>
                      {u.role !== "SUPERADMIN" && <button onClick={() => { setSel(u); setModal("delete"); }} className="text-[11px] font-bold text-red-600 hover:underline">Hapus</button>}
                    </div>
                  </td>
                </tr>
              ))}
            </Table>
          )}
        </div>
      </Card>

      <Modal open={modal === "add"} onClose={() => setModal(null)} title="Tambah Pengguna" size="lg">
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Nama Lengkap *" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input label="Email *" type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} />
          <Input label="WhatsApp" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
          <Input label="Password *" value={f.password} onChange={(e) => setF({ ...f, password: e.target.value })} placeholder="min. 6 karakter" />
          <Select label="Peran *" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
            <option value="CONSUMER">Konsumen</option>
            <option value="OPERATOR">Operator</option>
            <option value="SUPERADMIN">Superadmin</option>
          </Select>
          {f.role === "OPERATOR" && (
            <>
              <Input label="Keahlian" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} />
              <Input label="Jadwal Kerja" value={f.workSchedule} onChange={(e) => setF({ ...f, workSchedule: e.target.value })} />
            </>
          )}
        </div>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button onClick={saveAdd} loading={busy}>Simpan</Button>
        </div>
      </Modal>

      <Modal open={modal === "edit"} onClose={() => setModal(null)} title={`Edit Pengguna — ${sel?.name}`} size="lg">
        <div className="grid sm:grid-cols-2 gap-3">
          <Input label="Nama Lengkap" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
          <Input label="WhatsApp" value={f.whatsapp} onChange={(e) => setF({ ...f, whatsapp: e.target.value })} />
          <Select label="Peran" value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })}>
            <option value="CONSUMER">Konsumen</option>
            <option value="OPERATOR">Operator</option>
            <option value="SUPERADMIN">Superadmin</option>
          </Select>
          {f.role === "OPERATOR" && (
            <>
              <Input label="Keahlian" value={f.skills} onChange={(e) => setF({ ...f, skills: e.target.value })} />
              <Input label="Jadwal Kerja" value={f.workSchedule} onChange={(e) => setF({ ...f, workSchedule: e.target.value })} />
            </>
          )}
        </div>
        <p className="text-[11px] text-slate-400 mt-2">Email tidak dapat diubah. Gunakan reset password bila konsumen lupa password.</p>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button onClick={saveEdit} loading={busy}>Simpan Perubahan</Button>
        </div>
      </Modal>

      <Modal open={modal === "reset"} onClose={() => setModal(null)} title="Reset Password Pengguna">
        {newPw ? (
          <div className="space-y-3">
            <p className="text-sm text-slate-600">Password baru untuk <b>{sel?.name}</b> telah dihasilkan (hanya ditampilkan sekali):</p>
            <code className="block bg-slate-100 rounded-xl p-3 font-mono text-center text-lg font-bold tracking-wide">{newPw}</code>
            <Button className="w-full" onClick={() => { setModal(null); setNewPw(null); }}>Selesai</Button>
          </div>
        ) : (
          <div className="space-y-4">
            <p className="text-sm text-slate-600">Sistem akan menghasilkan password baru yang aman untuk akun <b>{sel?.name}</b> ({sel?.email}). Pengguna akan mendapat notifikasi.</p>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
              <Button variant="danger" loading={busy} onClick={doReset}>Reset Password</Button>
            </div>
          </div>
        )}
      </Modal>

      <Modal open={modal === "delete"} onClose={() => setModal(null)} title="Hapus / Nonaktifkan Pengguna">
        <p className="text-sm text-slate-600">Jika <b>{sel?.name}</b> memiliki riwayat pesanan, akun hanya akan dinonaktifkan agar data transaksi tetap utuh. Jika tidak, akun dihapus permanen.</p>
        <div className="flex justify-end gap-2 mt-4">
          <Button variant="outline" onClick={() => setModal(null)}>Batal</Button>
          <Button variant="danger" loading={busy} onClick={doDelete}>Lanjutkan</Button>
        </div>
      </Modal>
    </div>
  );
}
