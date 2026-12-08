import { getSessionUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { getSettings } from "@/lib/settings";
import { notFound, redirect } from "next/navigation";
import { formatRupiah, formatDate, minutesToHHmm } from "@/lib/constants";

export default async function InvoicePage({ params }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const invoice = await db.invoice.findUnique({
    where: { number: params.number },
    include: {
      booking: {
        include: {
          user: true, addons: true, schedule: true, payments: true, package: true,
        },
      },
    },
  });
  if (!invoice) notFound();
  const isOwner = invoice.booking.userId === user.id;
  const isStaff = user.role === "SUPERADMIN" || user.role === "OPERATOR";
  if (!isOwner && !isStaff) redirect("/app");

  const s = await getSettings();
  const b = invoice.booking;
  const sch = b.schedule[0];
  const snapshot = (() => { try { return JSON.parse(b.priceSnapshot || "{}"); } catch { return {}; } })();
  const successPay = b.payments.find((p) => p.status === "SUCCESS");

  return (
    <div className="min-h-screen bg-slate-100 py-8">
      <div className="max-w-3xl mx-auto px-4">
        <div className="flex justify-between items-center mb-5 no-print">
          <a href={user.role === "CONSUMER" ? "/app/pesanan/" + b.id : "/operator/pesanan/" + b.id} className="text-sm font-bold text-brand-600 hover:underline">← Kembali ke pesanan</a>
          <span className="text-xs text-slate-400">Gunakan tombol Print → Save as PDF untuk mengunduh</span>
        </div>
        <div className="print-area bg-white rounded-2xl shadow-card p-8 md:p-10">
          <div className="flex items-start justify-between gap-6 border-b-2 border-brand-600 pb-6">
            <div className="flex items-center gap-3">
              <img src="/icons/icon-192.png" alt="Logo" className="w-12 h-12 rounded-xl" />
              <div>
                <p className="font-extrabold text-slate-800 text-lg">{s.appName}</p>
                <p className="text-xs text-slate-500">{s.companyInfo}</p>
                <p className="text-xs text-slate-500">{s.address}</p>
                <p className="text-xs text-slate-500">{s.email} • {s.whatsapp}</p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-[10px] font-extrabold tracking-widest text-brand-600">INVOICE</p>
              <p className="font-mono font-bold text-slate-800">{invoice.number}</p>
              <p className={`text-xs font-bold mt-1 px-2 py-0.5 rounded-full inline-block ${invoice.status === "PAID" ? "bg-emerald-100 text-emerald-700" : invoice.status === "REFUNDED" ? "bg-violet-100 text-violet-700" : "bg-amber-100 text-amber-700"}`}>
                {invoice.status === "PAID" ? "LUNAS" : invoice.status === "REFUNDED" ? "DIREFUND" : invoice.status === "PENDING_VERIFICATION" ? "MENUNGGU VERIFIKASI" : "BELUM DIBAYAR"}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-6 py-6 text-sm">
            <div>
              <p className="text-[10px] font-bold text-slate-400 tracking-wide mb-1">DITAGIHKAN KEPADA</p>
              <p className="font-bold text-slate-800">{b.user?.name}</p>
              <p className="text-slate-500">{b.user?.email}</p>
              <p className="text-slate-500">{b.contactWhatsapp || b.user?.whatsapp || ""}</p>
              {b.organization && <p className="text-slate-500">{b.organization}</p>}
            </div>
            <div className="text-right">
              <p className="text-[10px] font-bold text-slate-400 tracking-wide mb-1">DETAIL</p>
              <p className="text-slate-600">No. Booking: <b className="font-mono">{b.bookingNumber}</b></p>
              <p className="text-slate-600">Tanggal Invoice: {formatDate(invoice.issuedAt)}</p>
              {invoice.dueAt && <p className="text-slate-600">Batas Bayar: {new Date(invoice.dueAt).toLocaleString("id-ID")}</p>}
              <p className="text-slate-600">Metode: {successPay ? (successPay.method === "BANK_TRANSFER" ? "Transfer Bank" : successPay.method) : b.payments[0]?.method === "BANK_TRANSFER" ? "Transfer Bank" : "Payment Gateway"}</p>
            </div>
          </div>

          <div className="rounded-xl bg-slate-50 border border-slate-200 p-4 text-sm mb-6">
            <p className="font-bold text-slate-800">{b.eventName}</p>
            <p className="text-slate-500 mt-0.5">
              {sch ? `${formatDate(sch.date)} • ${minutesToHHmm(sch.startMinutes)} - ${minutesToHHmm(sch.endMinutes)} WIB • ${b.participants} peserta` : "-"}
            </p>
          </div>

          <table className="w-full text-sm">
            <thead>
              <tr className="border-b-2 border-slate-200 text-left text-[10px] font-bold tracking-wide text-slate-400 uppercase">
                <th className="py-2">Uraian</th><th className="py-2 text-right">Jumlah</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              <tr><td className="py-2.5">Paket <b>{b.packageName}</b> ({snapshot.baseDurationHours || "-"} jam pertama)</td><td className="py-2.5 text-right font-semibold">{formatRupiah(b.basePrice)}</td></tr>
              {b.extraHourFee > 0 && (
                <tr><td className="py-2.5">Tambahan durasi {b.extraHours} jam × {formatRupiah(snapshot.extraHourPrice || 0)}/jam</td><td className="py-2.5 text-right font-semibold">{formatRupiah(b.extraHourFee)}</td></tr>
              )}
              {(b.addons || []).filter((a) => a.price > 0).map((a, i) => (
                <tr key={i}><td className="py-2.5">{a.name}</td><td className="py-2.5 text-right font-semibold">{formatRupiah(a.price)}</td></tr>
              ))}
              {(b.addons || []).filter((a) => a.included).map((a, i) => (
                <tr key={"inc" + i}><td className="py-2.5">{a.name} <span className="text-[10px] text-emerald-600 font-bold">(termasuk paket)</span></td><td className="py-2.5 text-right text-emerald-600 font-semibold">Gratis</td></tr>
              ))}
              {b.discount > 0 && (
                <tr><td className="py-2.5">Diskon {b.couponCode ? `(${b.couponCode})` : ""}</td><td className="py-2.5 text-right text-emerald-600 font-semibold">− {formatRupiah(b.discount)}</td></tr>
              )}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-slate-800">
                <td className="py-3 font-extrabold text-slate-800">TOTAL PEMBAYARAN</td>
                <td className="py-3 text-right font-extrabold text-brand-700 text-lg">{formatRupiah(invoice.amount)}</td>
              </tr>
            </tfoot>
          </table>

          {b.payments.length > 0 && (
            <div className="mt-6 text-xs text-slate-500">
              <p className="font-bold text-slate-600 mb-1">STATUS PEMBAYARAN</p>
              {b.payments.map((p) => (
                <p key={p.id}>{p.paymentNumber} — {p.status.replace(/_/g, " ")}{p.verifiedAt ? ` (diverifikasi ${new Date(p.verifiedAt).toLocaleDateString("id-ID")}${p.verifiedBy ? " oleh " + p.verifiedBy.name : ""})` : ""}</p>
              ))}
            </div>
          )}

          <div className="mt-8 pt-5 border-t border-slate-200 text-[11px] text-slate-400 leading-relaxed">
            <p>{s.paymentInstructions}</p>
            <p className="mt-1">Invoice ini dibuat otomatis oleh sistem {s.appName}. Harga tersimpan sebagai snapshot saat pesanan dibuat dan tidak berubah meskipun harga paket diperbarui.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
