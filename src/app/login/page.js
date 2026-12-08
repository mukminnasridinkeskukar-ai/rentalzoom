"use client";
import React, { useState } from "react";
import { apiPost } from "@/components/client";
import { useToast } from "@/components/ui";

export default function LoginPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ email: "", password: "" });
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const r = await apiPost("/api/auth/login", form);
      toast.success("Login berhasil, mengalihkan...");
      window.location.href = r.redirect || "/app";
    } catch (e2) {
      toast.error(e2.message);
      setLoading(false);
    }
  };
  return (
    <div className="min-h-screen flex bg-slate-50">
      <div className="hidden lg:flex flex-1 bg-gradient-to-br from-brand-700 via-brand-600 to-accent-700 relative overflow-hidden items-center justify-center p-12">
        <div className="absolute -top-20 -right-20 w-96 h-96 rounded-full bg-white/10 blur-2xl" />
        <div className="absolute bottom-0 -left-24 w-80 h-80 rounded-full bg-accent-400/20 blur-2xl" />
        <div className="relative text-white max-w-md">
          <img src="/icons/icon-192.png" className="w-14 h-14 rounded-2xl mb-5" alt="Logo" />
          <h2 className="text-3xl font-extrabold leading-snug">Selamat Datang Kembali di Zoom Rental Platform</h2>
          <p className="mt-4 text-white/80 text-sm leading-relaxed">Kelola pemesanan, pembayaran, jadwal, dan link Zoom Anda dalam satu dashboard terpusat.</p>
          <div className="mt-8 grid grid-cols-3 gap-3 text-center">
            {[["Konsumen", "Pesan & bayar"], ["Operator", "Verifikasi & atur"], ["Superadmin", "Kelola sistem"]].map(([t, d]) => (
              <div key={t} className="rounded-2xl bg-white/10 p-4">
                <p className="font-bold text-sm">{t}</p>
                <p className="text-[11px] text-white/70 mt-1">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
      <div className="flex-1 flex items-center justify-center p-6">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex justify-center mb-6"><img src="/icons/icon-192.png" className="w-14 h-14 rounded-2xl" alt="Logo" /></div>
          <h1 className="text-2xl font-extrabold text-slate-800">Masuk ke Akun</h1>
          <p className="text-sm text-slate-500 mt-1">Gunakan email dan password terdaftar Anda.</p>
          <form onSubmit={submit} className="mt-7 space-y-4">
            <label className="block">
              <span className="block text-xs font-semibold text-slate-600 mb-1.5">Email</span>
              <input type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="nama@email.com"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-400" />
            </label>
            <label className="block">
              <span className="block text-xs font-semibold text-slate-600 mb-1.5">Password</span>
              <input type="password" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="••••••••"
                className="w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-400" />
            </label>
            <div className="flex justify-end">
              <a href="/lupa-password" className="text-xs font-semibold text-brand-600 hover:underline">Lupa password?</a>
            </div>
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-brand-600 py-3 text-sm font-bold text-white hover:bg-brand-700 transition disabled:opacity-60">
              {loading ? "Memproses..." : "Masuk"}
            </button>
          </form>
          <p className="text-sm text-slate-500 mt-6 text-center">
            Belum punya akun? <a href="/daftar" className="font-bold text-brand-600 hover:underline">Daftar gratis</a>
          </p>
          <div className="mt-8 rounded-2xl bg-slate-100 border border-slate-200 p-4 text-xs text-slate-500">
            <p className="font-bold text-slate-600 mb-1">Akun demo untuk pengujian:</p>
            <p>Superadmin: <code className="font-mono">admin@zoomrental.id / Admin123!</code></p>
            <p>Operator: <code className="font-mono">operator@zoomrental.id / Operator123!</code></p>
            <p>Konsumen: <code className="font-mono">konsumen@zoomrental.id / Konsumen123!</code></p>
          </div>
        </div>
      </div>
    </div>
  );
}
