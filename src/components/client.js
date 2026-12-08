"use client";
import React, { useCallback, useEffect, useState } from "react";

/* ---- Client-side API helper ---- */
export async function apiFetch(url, options = {}) {
  const res = await fetch(url, {
    headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    ...options,
    body: options.body && typeof options.body !== "string" ? JSON.stringify(options.body) : options.body,
  });
  let data = null;
  try { data = await res.json(); } catch { data = null; }
  if (!res.ok) {
    const err = new Error(data?.error || `HTTP ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return data;
}
export const apiGet = (url) => apiFetch(url);
export const apiPost = (url, body) => apiFetch(url, { method: "POST", body });
export const apiPatch = (url, body) => apiFetch(url, { method: "PATCH", body });
export const apiPut = (url, body) => apiFetch(url, { method: "PUT", body });
export const apiDelete = (url) => apiFetch(url, { method: "DELETE" });

export async function uploadFile(file) {
  const fd = new FormData();
  fd.append("file", file);
  const res = await fetch("/api/upload", { method: "POST", body: fd });
  const data = await res.json();
  if (!res.ok) throw new Error(data?.error || "Upload gagal");
  return data;
}

export function downloadUrl(url, filename) {
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || "";
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* ---- Upload button with preview ---- */
export function UploadBox({ label = "Unggah File", accept = "image/png,image/jpeg,image/webp,application/pdf", value, onChange, hint }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState(null);
  const handle = async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    setBusy(true); setErr(null);
    try {
      const r = await uploadFile(f);
      onChange(r.url, r.name);
    } catch (e2) { setErr(e2.message); }
    setBusy(false);
  };
  return (
    <div>
      {label && <span className="block text-xs font-semibold text-slate-600 mb-1.5">{label}</span>}
      <div className="flex items-center gap-3">
        <label className="inline-flex items-center gap-2 rounded-xl border border-dashed border-slate-300 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-600 cursor-pointer hover:border-brand-400 hover:text-brand-600 transition">
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M7 16a4 4 0 01-.88-7.903A5 5 0 1115.9 6L16 6a5 5 0 011 9.9M15 13l-3-3m0 0l-3 3m3-3v12" /></svg>
          {busy ? "Mengunggah..." : "Pilih File"}
          <input type="file" accept={accept} className="hidden" onChange={handle} disabled={busy} />
        </label>
        {value && <span className="text-xs text-emerald-600 font-medium truncate max-w-[180px]">✓ {value.split("/").pop()}</span>}
      </div>
      {hint && <p className="text-[11px] text-slate-400 mt-1">{hint}</p>}
      {err && <p className="text-[11px] text-red-500 mt-1">{err}</p>}
    </div>
  );
}

/* ---- Notification bell + list popover ---- */
export function NotifBell() {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const load = useCallback(async () => {
    try {
      const r = await apiGet("/api/notifications");
      setItems(r.items || []); setUnread(r.unread || 0);
    } catch {}
  }, []);
  useEffect(() => { load(); const t = setInterval(load, 30000); return () => clearInterval(t); }, [load]);
  const markAll = async () => { await apiPatch("/api/notifications", { all: true }); load(); };
  const markOne = async (n) => {
    await apiPatch("/api/notifications", { id: n.id });
    if (n.link) { window.location.href = n.link; return; }
    load();
  };
  return (
    <div className="relative">
      <button onClick={() => { setOpen(!open); load(); }} className="relative p-2 rounded-xl hover:bg-slate-100 text-slate-500">
        <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" /></svg>
        {unread > 0 && <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-red-500 text-white text-[10px] font-bold flex items-center justify-center">{unread > 9 ? "9+" : unread}</span>}
      </button>
      {open && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setOpen(false)} />
          <div className="absolute right-0 mt-2 w-[min(92vw,360px)] bg-white rounded-2xl shadow-pop border border-slate-100 z-50 overflow-hidden">
            <div className="flex items-center justify-between px-4 py-3 border-b border-slate-100">
              <p className="font-bold text-sm text-slate-700">Notifikasi</p>
              {unread > 0 && <button onClick={markAll} className="text-xs text-brand-600 font-semibold hover:underline">Tandai semua dibaca</button>}
            </div>
            <div className="max-h-80 overflow-y-auto divide-y divide-slate-50">
              {items.length === 0 && <p className="text-sm text-slate-400 text-center py-8">Belum ada notifikasi</p>}
              {items.map((n) => (
                <button key={n.id} onClick={() => markOne(n)} className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition ${!n.isRead ? "bg-brand-50/40" : ""}`}>
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-semibold text-slate-700">{n.title}</p>
                    {!n.isRead && <span className="w-2 h-2 rounded-full bg-brand-500 mt-1.5 shrink-0" />}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5 line-clamp-2">{n.message}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{new Date(n.createdAt).toLocaleString("id-ID")}</p>
                </button>
              ))}
            </div>
          </div>
        </>
      )}
    </div>
  );
}

/* ---- Dashboard Shell: sidebar desktop + bottom nav mobile ---- */
export function Shell({ user, menu, basePath, title, children }) {
  const activePath = typeof window !== "undefined" ? window.location.pathname : "";
  const isActive = (href) => {
    if (href === basePath) return activePath === href || activePath === basePath + "/";
    return activePath.startsWith(href);
  };
  const icons = {
    home: "M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6",
    plus: "M12 4v16m8-8H4",
    box: "M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4",
    calendar: "M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z",
    list: "M4 6h16M4 10h16M4 14h16M4 18h16",
    wallet: "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
    video: "M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z",
    image: "M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z",
    bell: "M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9",
    user: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z",
    help: "M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
    check: "M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z",
    users: "M17 20h5v-2a3 3 0 00-5.356-1.857M17 20H7m10 0v-2c0-.656-.126-1.283-.356-1.857M7 20H2v-2a3 3 0 015.356-1.857M7 20v-2c0-.656.126-1.283.356-1.857m0 0a5.002 5.002 0 019.288 0M15 7a3 3 0 11-6 0 3 3 0 016 0zm6 3a2 2 0 11-4 0 2 2 0 014 0zM7 10a2 2 0 11-4 0 2 2 0 014 0z",
    chart: "M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z",
    settings: "M10.325 4.317c.426-1.756 2.924-1.756 3.35 0a1.724 1.724 0 002.573 1.066c1.543-.94 3.31.826 2.37 2.37a1.724 1.724 0 001.065 2.572c1.756.426 1.756 2.924 0 3.35a1.724 1.724 0 00-1.066 2.573c.94 1.543-.826 3.31-2.37 2.37a1.724 1.724 0 00-2.572 1.065c-.426 1.756-2.924 1.756-3.35 0a1.724 1.724 0 00-2.573-1.066c-1.543.94-3.31-.826-2.37-2.37a1.724 1.724 0 00-1.065-2.572c-1.756-.426-1.756-2.924 0-3.35a1.724 1.724 0 001.066-2.573c-.94-1.543.826-3.31 2.37-2.37.996.608 2.296.07 2.572-1.065z M15 12a3 3 0 11-6 0 3 3 0 016 0z",
    shield: "M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.031 9-11.622 0-1.042-.133-2.052-.382-3.016z",
    history: "M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z",
    logout: "M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1",
    database: "M4 7v10c0 2.21 3.582 4 8 4s8-1.79 8-4V7M4 7c0 2.21 3.582 4 8 4s8-1.79 8-4M4 7c0-2.21 3.582-4 8-4s8 1.79 8 4",
    bank: "M3 21h18M5 21V7l8-4v18m0 0h6V11l-6-4M9 9h.01M9 12h.01M9 15h.01M9 18h.01",
    money: "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
    verify: "M9 12l2 2 4-4M7.835 4.697a3.42 3.42 0 001.946-.806 3.42 3.42 0 014.438 0 3.42 3.42 0 001.946.806 3.42 3.42 0 013.138 3.138 3.42 3.42 0 00.806 1.946 3.42 3.42 0 010 4.438 3.42 3.42 0 00-.806 1.946 3.42 3.42 0 01-3.138 3.138 3.42 3.42 0 00-1.946.806 3.42 3.42 0 01-4.438 0 3.42 3.42 0 00-1.946-.806 3.42 3.42 0 01-3.138-3.138 3.42 3.42 0 00-.806-1.946 3.42 3.42 0 010-4.438 3.42 3.42 0 00.806-1.946 3.42 3.42 0 013.138-3.138z",
    clipboard: "M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-3 7h3m-3 4h3m-6-4h.01M9 16h.01",
  };
  const roleLabel = user.role === "SUPERADMIN" ? "Superadmin" : user.role === "OPERATOR" ? "Operator" : "Konsumen";
  const roleBadge = user.role === "SUPERADMIN" ? "purple" : user.role === "OPERATOR" ? "blue" : "green";

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    window.location.href = "/login";
  };

  const NavIcon = ({ name }) => (
    <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
      <path strokeLinecap="round" strokeLinejoin="round" d={(icons[name] || icons.home).split(" M").join(" M")} />
    </svg>
  );

  // menu item: {label, href, icon, badge?}
  return (
    <div className="min-h-screen bg-slate-50/80">
      {/* Sidebar desktop */}
      <aside className="hidden lg:flex fixed inset-y-0 left-0 w-64 bg-white border-r border-slate-200 flex-col z-30">
        <div className="px-5 py-5 flex items-center gap-3 border-b border-slate-100">
          <img src="/icons/icon-192.png" alt="Logo" className="w-9 h-9 rounded-xl" />
          <div>
            <p className="font-extrabold text-slate-800 text-sm leading-tight">Zoom Rental</p>
            <p className="text-[10px] text-slate-400 font-medium tracking-wide">PLATFORM</p>
          </div>
        </div>
        <nav className="flex-1 overflow-y-auto py-4 px-3 space-y-0.5">
          {menu.map((m) => (
            <a key={m.href} href={m.href}
              className={`flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition ${isActive(m.href) ? "bg-brand-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100"}`}>
              <NavIcon name={m.icon} />
              <span className="flex-1">{m.label}</span>
              {m.badge > 0 && <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full ${isActive(m.href) ? "bg-white/25 text-white" : "bg-red-100 text-red-600"}`}>{m.badge}</span>}
            </a>
          ))}
        </nav>
        <div className="p-3 border-t border-slate-100">
          <div className="flex items-center gap-3 px-2 py-2">
            <div className="w-9 h-9 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center font-bold text-sm shrink-0">
              {user.name?.slice(0, 2).toUpperCase()}
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-slate-700 truncate">{user.name}</p>
              <span className="inline-block text-[10px] font-bold px-1.5 rounded bg-accent-100 text-accent-700">{roleLabel}</span>
            </div>
            <button onClick={logout} title="Keluar" className="p-2 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50">
              <svg className="w-4.5 h-4.5 w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d={icons.logout} /></svg>
            </button>
          </div>
        </div>
      </aside>

      {/* Topbar mobile */}
      <header className="lg:hidden sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200">
        <div className="flex items-center justify-between px-4 h-14">
          <div className="flex items-center gap-2.5">
            <img src="/icons/icon-192.png" alt="Logo" className="w-8 h-8 rounded-lg" />
            <span className="font-extrabold text-slate-800 text-sm">{title || "Zoom Rental"}</span>
          </div>
          <NotifBell />
        </div>
      </header>

      {/* Content */}
      <main className="lg:ml-64 pb-24 lg:pb-10">
        <div className="hidden lg:flex items-center justify-between px-8 h-16 border-b border-slate-200 bg-white/70 backdrop-blur sticky top-0 z-30">
          <h1 className="font-bold text-slate-700">{title || ""}</h1>
          <div className="flex items-center gap-2">
            <NotifBell />
            <div className="text-sm text-slate-600 font-medium pl-2 border-l border-slate-200">{user.name}</div>
          </div>
        </div>
        <div className="p-4 lg:p-8 max-w-7xl">{children}</div>
      </main>

      {/* Bottom nav mobile */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white border-t border-slate-200 pb-[env(safe-area-inset-bottom)]">
        <div className="grid grid-cols-5 h-16">
          {menu.slice(0, 5).map((m) => (
            <a key={m.href} href={m.href} className={`flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold ${isActive(m.href) ? "text-brand-600" : "text-slate-400"}`}>
              <NavIcon name={m.icon} />
              <span className="truncate max-w-full px-1">{m.label.split(" ")[0]}</span>
            </a>
          ))}
        </div>
      </nav>
    </div>
  );
}

/* ---- Register service worker ---- */
export function useRegisterSW() {
  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
}

/* ---- PWA install prompt ---- */
export function InstallPwaButton({ className = "" }) {
  const [deferred, setDeferred] = useState(null);
  const [installed, setInstalled] = useState(false);
  useEffect(() => {
    const h = (e) => { e.preventDefault(); setDeferred(e); };
    window.addEventListener("beforeinstallprompt", h);
    window.addEventListener("appinstalled", () => setInstalled(true));
    return () => window.removeEventListener("beforeinstallprompt", h);
  }, []);
  if (installed || !deferred) return null;
  return (
    <button
      onClick={async () => { deferred.prompt(); const { outcome } = await deferred.userChoice; if (outcome === "accepted") setInstalled(true); setDeferred(null); }}
      className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-sm font-semibold bg-accent-600 text-white hover:bg-accent-700 transition ${className}`}>
      <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.8}><path strokeLinecap="round" strokeLinejoin="round" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
      Install App
    </button>
  );
}
