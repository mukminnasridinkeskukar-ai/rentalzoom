"use client";
import React, { useState } from "react";
import { apiPost } from "@/components/client";
import { useToast } from "@/components/ui";

export default function ForgotPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [email, setEmail] = useState("");
  const [token, setToken] = useState(null);
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await apiPost("/api/auth/forgot-password", { email });
      setToken(r.resetToken || "");
      toast.info(r.message || "Permintaan dibuat.");
    } catch (e2) { toast.error(e2.message); }
    setLoading(false);
  };
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-card p-7">
        <h1 className="text-xl font-extrabold text-slate-800">Lupa Password</h1>
        <p className="text-sm text-slate-500 mt-1">Masukkan email terdaftar untuk membuat token reset password (berlaku 1 jam).</p>
        {token === null ? (
          <form onSubmit={submit} className="mt-6 space-y-4">
            <input required type="email" placeholder="Email terdaftar" value={email} onChange={(e) => setEmail(e.target.value)}
              className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-200" />
            <button disabled={loading} className="w-full rounded-xl bg-brand-600 py-3 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60">
              {loading ? "Memproses..." : "Buat Token Reset"}
            </button>
          </form>
        ) : (
          <div className="mt-6 space-y-4">
            <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800">
              Token reset berhasil dibuat. Karena gateway email/WhatsApp belum terhubung, token ditampilkan langsung:
              <code className="block mt-2 font-mono text-xs bg-white rounded-lg p-2.5 break-all border border-emerald-200">{token || "—"}</code>
            </div>
            <a href={`/reset-password?token=${token}`} className="block text-center w-full rounded-xl bg-brand-600 py-3 text-sm font-bold text-white hover:bg-brand-700">
              Lanjut Atur Password Baru
            </a>
            <a href="/login" className="block text-center text-sm font-semibold text-slate-500 hover:text-brand-600">Kembali ke halaman masuk</a>
          </div>
        )}
      </div>
    </div>
  );
}
