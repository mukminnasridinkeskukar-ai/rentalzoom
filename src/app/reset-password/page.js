"use client";
import React, { Suspense, useState } from "react";
import { useSearchParams } from "next/navigation";
import { apiPost } from "@/components/client";
import { useToast } from "@/components/ui";

function ResetForm() {
  const params = useSearchParams();
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [done, setDone] = useState(false);
  const [form, setForm] = useState({ token: params.get("token") || "", password: "", confirmPassword: "" });
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiPost("/api/auth/reset-password", form);
      setDone(true);
      toast.success("Password berhasil diubah. Silakan login.");
    } catch (e2) { toast.error(e2.message); }
    setLoading(false);
  };
  const cls = "w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-200";
  return (
    <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-card p-7">
      <h1 className="text-xl font-extrabold text-slate-800">Atur Password Baru</h1>
      {done ? (
        <div className="mt-6">
          <p className="text-sm text-emerald-600 font-semibold">Password berhasil diubah.</p>
          <a href="/login" className="mt-4 block text-center w-full rounded-xl bg-brand-600 py-3 text-sm font-bold text-white hover:bg-brand-700">Masuk Sekarang</a>
        </div>
      ) : (
        <form onSubmit={submit} className="mt-6 space-y-4">
          <input required placeholder="Token reset" className={cls} value={form.token} onChange={(e) => setForm({ ...form, token: e.target.value })} />
          <input required type="password" placeholder="Password baru (min. 6 karakter)" className={cls} value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} />
          <input required type="password" placeholder="Konfirmasi password baru" className={cls} value={form.confirmPassword} onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })} />
          <button disabled={loading} className="w-full rounded-xl bg-brand-600 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">{loading ? "Menyimpan..." : "Simpan Password Baru"}</button>
        </form>
      )}
    </div>
  );
}
export default function ResetPage() {
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Suspense><ResetForm /></Suspense>
    </div>
  );
}
