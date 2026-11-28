"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import { Wallet, Store, ShieldCheck, QrCode, PlusCircle, CheckCircle2, XCircle, Clock, Sparkles, Percent } from "lucide-react";

type Merchant = {
  id: string;
  name: string;
  owner_name?: string;
  phone?: string;
  city?: string;
  cashback_rate: number;
  status: string;
  is_approved?: boolean;
  created_at?: string;
};

export default function HomePage() {
  const [activeTab, setActiveTab] = useState<"customer" | "merchant" | "admin">("customer");
  const [merchants, setMerchants] = useState<Merchant[]>([]);
  const [loading, setLoading] = useState(true);

  const [customerBalance, setCustomerBalance] = useState<number>(12.5);
  const [customerCode, setCustomerCode] = useState<string>("BN-8492");

  const [merchantName, setMerchantName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Bakı");
  const [cashbackRate, setCashbackRate] = useState("5");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<string>("");

  const [saleAmount, setSaleAmount] = useState("");
  const [selectedRate, setSelectedRate] = useState("5");
  const [txMessage, setTxMessage] = useState("");

  async function loadMerchants() {
    setLoading(true);
    const { data } = await supabase.from("merchants").select("*").order("created_at", { ascending: false });
    if (data) setMerchants(data as Merchant[]);
    setLoading(false);
  }

  useEffect(() => {
    loadMerchants();
  }, []);

  async function handleMerchantApply(e: React.FormEvent) {
    e.preventDefault();
    if (!merchantName.trim() || !phone.trim()) return;
    setSubmitting(true);
    setFeedback("");

    const payload = {
      name: merchantName.trim(),
      owner_name: ownerName.trim() || "Sahibkar",
      phone: phone.trim(),
      city: city.trim() || "Bakı",
      cashback_rate: Number(cashbackRate) || 5,
      status: "pending",
      is_approved: false,
    };

    const { data, error } = await supabase.from("merchants").insert([payload]).select().single();
    if (error) {
      setFeedback(`Xəta: ${error.message}`);
      setSubmitting(false);
      return;
    }

    try {
      await fetch("/api/telegram/notify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          merchantId: data?.id || "yeni",
          merchantName: payload.name,
          ownerName: payload.owner_name,
          phone: payload.phone,
          city: payload.city,
          cashbackRate: payload.cashback_rate,
        }),
      });
    } catch {}

    setFeedback("Müraciət göndərildi! Telegram botunu yoxlayın.");
    setMerchantName("");
    setOwnerName("");
    setPhone("");
    setSubmitting(false);
    loadMerchants();
  }

  async function handleAdminStatus(id: string, nextStatus: "active" | "rejected") {
    await supabase.from("merchants").update({ status: nextStatus, is_approved: nextStatus === "active" }).eq("id", id);
    loadMerchants();
  }

  function handleSimulateCashback(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseFloat(saleAmount);
    const rate = parseFloat(selectedRate);
    if (isNaN(amount) || amount <= 0) return;
    const earned = Number(((amount * rate) / 100).toFixed(2));
    setCustomerBalance((prev) => Number((prev + earned).toFixed(2)));
    setTxMessage(`${customerCode} koduna +${earned} ₼ kəsbək əlavə edildi!`);
    setSaleAmount("");
  }

  const approvedMerchants = merchants.filter((m) => m.status === "active" || m.is_approved === true);

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 pb-24">
      <header className="sticky top-0 z-20 border-b border-slate-800 bg-[#090d16]/90 px-4 py-4">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500 font-black text-slate-950">-B</div>
            <div>
              <h1 className="text-lg font-bold text-white">-Bonus</h1>
              <p className="text-xs text-slate-400">Kəsbək Platforması</p>
            </div>
          </div>
          <span className="rounded-full bg-emerald-500/10 px-3 py-1 text-xs text-emerald-400">PWA</span>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 pt-5 space-y-6">
        {activeTab === "customer" && (
          <>
            <div className="rounded-3xl bg-gradient-to-br from-emerald-500 to-teal-700 p-6 text-white">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs uppercase text-emerald-100">Kəsbək Balansı</p>
                  <p className="mt-1 text-4xl font-extrabold">{customerBalance.toFixed(2)} ₼</p>
                </div>
                <QrCode className="h-7 w-7" />
              </div>
              <div className="mt-6 flex items-center justify-between border-t border-white/20 pt-4 text-sm">
                <span className="font-mono font-bold">{customerCode}</span>
                <button
                  type="button"
                  onClick={() => setCustomerCode(`BN-${Math.floor(1000 + Math.random() * 9000)}`)}
                  className="rounded-xl bg-black/25 px-3 py-1.5 text-xs"
                >
                  Yeni Kod
                </button>
              </div>
            </div>

            <section className="space-y-3">
              <h2 className="text-base font-semibold text-white flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-emerald-400" />
                Təsdiqlənmiş Mağazalar ({approvedMerchants.length})
              </h2>
              {loading ? (
                <p className="text-sm text-slate-400">Yüklənir...</p>
              ) : approvedMerchants.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-800 p-5 text-sm text-slate-400">
                  Hələ təsdiqlənmiş mağaza yoxdur.
                </div>
              ) : (
                approvedMerchants.map((m) => (
                  <div key={m.id} className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-4">
                    <div>
                      <h3 className="font-semibold text-white">{m.name}</h3>
                      <p className="text-xs text-slate-400">{m.city || "Bakı"} • {m.phone}</p>
                    </div>
                    <span className="rounded-xl bg-emerald-500/15 px-3 py-1.5 text-sm font-bold text-emerald-400">
                      {m.cashback_rate}%
                    </span>
                  </div>
                ))
              )}
            </section>
          </>
        )}

        {activeTab === "merchant" && (
          <div className="space-y-6">
            <form onSubmit={handleSimulateCashback} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Percent className="h-4 w-4 text-emerald-400" /> Kəsbək Hesabla
              </h2>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="number"
                  step="0.01"
                  placeholder="Məbləğ (₼)"
                  value={saleAmount}
                  onChange={(e) => setSaleAmount(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
                <input
                  type="number"
                  placeholder="Faiz (%)"
                  value={selectedRate}
                  onChange={(e) => setSelectedRate(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white"
                />
              </div>
              <button type="submit" className="w-full rounded-xl bg-emerald-500 py-2.5 text-sm font-bold text-slate-950">
                Əlavə Et
              </button>
              {txMessage && <p className="text-xs text-emerald-300">{txMessage}</p>}
            </form>

            <form onSubmit={handleMerchantApply} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-3">
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <PlusCircle className="h-4 w-4 text-emerald-400" /> Yeni Mağaza Müraciəti
              </h2>
              <input
                type="text"
                required
                placeholder="Mağaza adı *"
                value={merchantName}
                onChange={(e) => setMerchantName(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
              />
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  placeholder="Sahibkar adı"
                  value={ownerName}
                  onChange={(e) => setOwnerName(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
                <input
                  type="tel"
                  required
                  placeholder="Telefon *"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
                <input
                  type="number"
                  value={cashbackRate}
                  onChange={(e) => setCashbackRate(e.target.value)}
                  className="rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 disabled:opacity-50"
              >
                {submitting ? "Göndərilir..." : "Təsdiqə Göndər"}
              </button>
              {feedback && <p className="text-xs text-emerald-300">{feedback}</p>}
            </form>
          </div>
        )}

        {activeTab === "admin" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-white">Müraciətlər</h2>
              <button type="button" onClick={loadMerchants} className="rounded-lg border border-slate-700 px-3 py-1 text-xs">
                Yenilə
              </button>
            </div>
            {merchants.map((m) => (
              <div key={m.id} className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-2">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-bold text-white">{m.name}</h3>
                    <p className="text-xs text-slate-400">{m.phone} • {m.cashback_rate}%</p>
                  </div>
                  <span className="text-xs">
                    {m.status === "active" || m.is_approved ? (
                      <span className="text-emerald-400 flex items-center gap-1"><CheckCircle2 className="h-4 w-4" /> Aktiv</span>
                    ) : m.status === "rejected" ? (
                      <span className="text-rose-400 flex items-center gap-1"><XCircle className="h-4 w-4" /> İmtina</span>
                    ) : (
                      <span className="text-amber-400 flex items-center gap-1"><Clock className="h-4 w-4" /> Gözləmədə</span>
                    )}
                  </span>
                </div>
                <div className="flex gap-2 pt-1">
                  <button type="button" onClick={() => handleAdminStatus(m.id, "active")} className="rounded-lg bg-emerald-500/20 px-3 py-1 text-xs text-emerald-300">
                    Təsdiqlə
                  </button>
                  <button type="button" onClick={() => handleAdminStatus(m.id, "rejected")} className="rounded-lg bg-rose-500/20 px-3 py-1 text-xs text-rose-300">
                    İmtina
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </main>

      <nav className="fixed bottom-0 left-0 right-0 border-t border-slate-800 bg-[#090d16]/95">
        <div className="mx-auto grid max-w-xl grid-cols-3">
          <button type="button" onClick={() => setActiveTab("customer")} className={`flex flex-col items-center py-3 text-xs ${activeTab === "customer" ? "text-emerald-400" : "text-slate-400"}`}>
            <Wallet className="mb-1 h-5 w-5" /> Müştəri
          </button>
          <button type="button" onClick={() => setActiveTab("merchant")} className={`flex flex-col items-center py-3 text-xs ${activeTab === "merchant" ? "text-emerald-400" : "text-slate-400"}`}>
            <Store className="mb-1 h-5 w-5" /> Sahibkar
          </button>
          <button type="button" onClick={() => setActiveTab("admin")} className={`flex flex-col items-center py-3 text-xs ${activeTab === "admin" ? "text-emerald-400" : "text-slate-400"}`}>
            <ShieldCheck className="mb-1 h-5 w-5" /> Admin
          </button>
        </div>
      </nav>
    </div>
  );
}
  
