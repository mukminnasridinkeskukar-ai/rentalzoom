"use client";
import React, { useState } from "react";
import { apiPost } from "@/components/client";
import { useToast } from "@/components/ui";

export default function RegisterPage() {
  const toast = useToast();
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", whatsapp: "", organization: "", password: "", confirmPassword: "" });
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });
  const submit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await apiPost("/api/auth/register", form);
      toast.success("Registrasi berhasil! Mengalihkan ke dashboard...");
      setTimeout(() => (window.location.href = "/app"), 600);
    } catch (e2) {
      toast.error(e2.message);
      setLoading(false);
    }
  };
  const cls = "w-full rounded-xl border border-slate-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-brand-200 focus:border-brand-400";
  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-lg">
        <a href="/" className="flex items-center justify-center gap-2.5 mb-6">
          <img src="/icons/icon-192.png" className="w-11 h-11 rounded-2xl" alt="Logo" />
          <span className="font-extrabold text-slate-800 text-lg">Zoom Rental <span className="text-brand-600">Platform</span></span>
        </a>
        <div className="bg-white rounded-3xl border border-slate-200 shadow-card p-7">
          <h1 className="text-xl font-extrabold text-slate-800">Buat Akun Konsumen</h1>
          <p className="text-sm text-slate-500 mt-1">Gratis — mulai pesan layanan Zoom dalam hitungan menit.</p>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <input required placeholder="Nama lengkap" className={cls} value={form.name} onChange={set("name")} />
            <div className="grid sm:grid-cols-2 gap-4">
              <input required type="email" placeholder="Email" className={cls} value={form.email} onChange={set("email")} />
              <input required placeholder="Nomor WhatsApp (cth: 0812xxxxxxx)" className={cls} value={form.whatsapp} onChange={set("whatsapp")} />
            </div>
            <input placeholder="Nama organisasi (opsional)" className={cls} value={form.organization} onChange={set("organization")} />
            <div className="grid sm:grid-cols-2 gap-4">
              <input required type="password" placeholder="Password (min. 6 karakter)" className={cls} value={form.password} onChange={set("password")} />
              <input required type="password" placeholder="Konfirmasi password" className={cls} value={form.confirmPassword} onChange={set("confirmPassword")} />
            </div>
            <button type="submit" disabled={loading} className="w-full rounded-xl bg-brand-600 py-3 text-sm font-bold text-white hover:bg-brand-700 transition disabled:opacity-60">
              {loading ? "Mendaftarkan..." : "Daftar Sekarang"}
            </button>
            <p className="text-[11px] text-slate-400 text-center">Dengan mendaftar, Anda menyetujui <a href="/syarat-ketentuan" className="text-brand-600 font-semibold">Syarat & Ketentuan</a> serta <a href="/kebijakan-privasi" className="text-brand-600 font-semibold">Kebijakan Privasi</a>.</p>
          </form>
          <p className="text-sm text-slate-500 mt-5 text-center">
            Sudah punya akun? <a href="/login" className="font-bold text-brand-600 hover:underline">Masuk</a>
          </p>
        </div>
      </div>
    </div>
  );
}
