"use client";

import React, { useEffect, useState } from "react";
import { supabase } from "@/lib/supabase";
import {
  Wallet,
  Store,
  ShieldCheck,
  QrCode,
  PlusCircle,
  CheckCircle2,
  XCircle,
  Clock,
  Sparkles,
  Phone,
  MapPin,
  Percent,
} from "lucide-react";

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

  // Müştəri məlumatları
  const [customerPhone, setCustomerPhone] = useState("");
  const [customerBalance, setCustomerBalance] = useState<number>(12.5);
  const [customerCode, setCustomerCode] = useState<string>("BN-8492");

  // Yeni mağaza müraciəti forması
  const [merchantName, setMerchantName] = useState("");
  const [ownerName, setOwnerName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("Bakı");
  const [cashbackRate, setCashbackRate] = useState("5");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  // Kəsbək hesablama (Sahibkar kassası)
  const [saleAmount, setSaleAmount] = useState("");
  const [selectedRate, setSelectedRate] = useState("5");
  const [targetCustomer, setTargetCustomer] = useState("");
  const [txMessage, setTxMessage] = useState("");

  async function loadMerchants() {
    setLoading(true);
    const { data, error } = await supabase
      .from("merchants")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setMerchants(data as Merchant[]);
    }
    setLoading(false);
  }

  useEffect(() => {
    loadMerchants();
  }, []);

  async function handleMerchantApply(e: React.FormEvent) {
    e.preventDefault();
    if (!merchantName.trim() || !phone.trim()) return;

    setSubmitting(true);
    setFeedback(null);

    const payload = {
      name: merchantName.trim(),
      owner_name: ownerName.trim() || "Sahibkar",
      phone: phone.trim(),
      city: city.trim() || "Bakı",
      cashback_rate: Number(cashbackRate) || 5,
      status: "pending",
      is_approved: false,
    };

    const { data, error } = await supabase
      .from("merchants")
      .insert([payload])
      .select()
      .single();

    if (error) {
      setFeedback({
        type: "err",
        text: `Baza xətası: ${error.message}`,
      });
      setSubmitting(false);
      return;
    }

    // Telegram Super Admin botuna dərhal bildiriş göndər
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
    } catch {
      // Bildiriş xətası müraciəti dayandırmır
    }

    setFeedback({
      type: "ok",
      text: "Müraciətiniz qəbul edildi və Super Admin Telegram botuna göndərildi!",
    });
    setMerchantName("");
    setOwnerName("");
    setPhone("");
    setSubmitting(false);
    loadMerchants();
  }

  async function handleAdminStatus(id: string, nextStatus: "active" | "rejected") {
    await supabase
      .from("merchants")
      .update({ status: nextStatus, is_approved: nextStatus === "active" })
      .eq("id", id);
    loadMerchants();
  }

  function handleSimulateCashback(e: React.FormEvent) {
    e.preventDefault();
    const amount = parseFloat(saleAmount);
    const rate = parseFloat(selectedRate);
    if (isNaN(amount) || amount <= 0) return;

    const earned = Number(((amount * rate) / 100).toFixed(2));
    setCustomerBalance((prev) => Number((prev + earned).toFixed(2)));
    setTxMessage(
      `${targetCustomer || customerCode} kodlu müştəriyə ${amount} ₼ alışdan +${earned} ₼ kəsbək əlavə edildi!`
    );
    setSaleAmount("");
  }

  const approvedMerchants = merchants.filter(
    (m) => m.status === "active" || m.is_approved === true
  );

  return (
    <div className="min-h-screen bg-[#090d16] text-slate-100 pb-24">
      {/* Üst Başlıq */}
      <header className="sticky top-0 z-20 border-b border-slate-800/80 bg-[#090d16]/90 backdrop-blur-md px-4 py-4">
        <div className="mx-auto flex max-w-xl items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-emerald-500 font-black text-slate-950 shadow-lg shadow-emerald-500/20">
              -B
            </div>
            <div>
              <h1 className="text-lg font-bold tracking-tight text-white">-Bonus</h1>
              <p className="text-xs text-slate-400">Vahid Kəsbək Şəbəkəsi</p>
            </div>
          </div>
          <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-400">
            Canlı PWA
          </span>
        </div>
      </header>

      <main className="mx-auto max-w-xl px-4 pt-5 space-y-6">
        {/* MÜŞTƏRİ BÖLMƏSİ */}
        {activeTab === "customer" && (
          <>
            {/* Rəqəmsal Kəsbək Kartı */}
            <div className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-emerald-500 via-teal-600 to-cyan-700 p-6 text-white shadow-xl shadow-emerald-950/50">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-emerald-100">
                    Ümumi Kəsbək Balansı
                  </p>
                  <p className="mt-1 text-4xl font-extrabold tracking-tight">
                    {customerBalance.toFixed(2)} ₼
                  </p>
                </div>
                <div className="rounded-2xl bg-white/15 p-3 backdrop-blur-sm">
                  <QrCode className="h-7 w-7 text-white" />
                </div>
              </div>

              <div className="mt-6 flex items-center justify-between border-t border-white/20 pt-4 text-sm">
                <div>
                  <span className="text-emerald-100 text-xs block">Müştəri Kodu</span>
                  <span className="font-mono font-bold tracking-widest text-base">
                    {customerCode}
                  </span>
                </div>
                <button
                  onClick={() =>
                    setCustomerCode(`BN-${Math.floor(1000 + Math.random() * 9000)}`)
                  }
                  className="rounded-xl bg-slate-950/30 px-3 py-1.5 text-xs font-medium hover:bg-slate-950/50 transition"
                >
                  Yeni Kod Yarat
                </button>
              </div>
            </div>

            {/* Sürətli Nömrə ilə Yoxlama */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-4">
              <label className="text-xs font-medium text-slate-400">
                Telefon nömrənizi bağlayın
              </label>
              <div className="mt-2 flex gap-2">
                <input
                  type="tel"
                  placeholder="+994 50 000 00 00"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 focus:border-emerald-500 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={() => setCustomerCode(`BN-${customerPhone.slice(-4) || "8492"}`)}
                  className="shrink-0 rounded-xl bg-emerald-500 px-4 py-2.5 text-sm font-semibold text-slate-950 hover:bg-emerald-400 transition"
                >
                  Yadda saxla
                </button>
              </div>
            </div>

            {/* Partnyor Mağazalar */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-white flex items-center gap-2">
                  <Sparkles className="h-4 w-4 text-emerald-400" />
                  Təsdiqlənmiş Partnyor Mağazalar
                </h2>
                <span className="text-xs text-slate-400">
                  {approvedMerchants.length} mağaza
                </span>
              </div>

              {loading ? (
                <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-6 text-center text-sm text-slate-400">
                  Mağazalar yüklənir...
                </div>
              ) : approvedMerchants.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-6 text-center text-sm text-slate-400">
                  Hələ təsdiqlənmiş mağaza yoxdur. &quot;Sahibkar&quot; bölməsindən ilk mağazanı əlavə edib Telegram-dan təsdiqləyin.
                </div>
              ) : (
                <div className="space-y-2.5">
                  {approvedMerchants.map((m) => (
                    <div
                      key={m.id}
                      className="flex items-center justify-between rounded-2xl border border-slate-800 bg-slate-900/70 p-4"
                    >
                      <div>
                        <h3 className="font-semibold text-white">{m.name}</h3>
                        <p className="mt-0.5 text-xs text-slate-400 flex items-center gap-2">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="h-3 w-3" /> {m.city || "Bakı"}
                          </span>
                          {m.phone && (
                            <span className="inline-flex items-center gap-1">
                              <Phone className="h-3 w-3" /> {m.phone}
                            </span>
                          )}
                        </p>
                      </div>
                      <span className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 px-3 py-1.5 text-sm font-bold text-emerald-400">
                        {m.cashback_rate}% Kəsbək
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </section>
          </>
        )}

        {/* SAHİBKAR BÖLMƏSİ */}
        {activeTab === "merchant" && (
          <div className="space-y-6">
            {/* Kassa / Kəsbək Hesablayıcı */}
            <form
              onSubmit={handleSimulateCashback}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
            >
              <h2 className="text-base font-bold text-white flex items-center gap-2">
                <Percent className="h-5 w-5 text-emerald-400" />
                Müştəriyə Kəsbək Hesabla (Kassa)
              </h2>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-slate-400">Müştəri Kodu</label>
                  <input
                    type="text"
                    placeholder="BN-8492"
                    value={targetCustomer}
                    onChange={(e) => setTargetCustomer(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-xs text-slate-400">Alış Məbləği (₼)</label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="50.00"
                    value={saleAmount}
                    onChange={(e) => setSaleAmount(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-xs text-slate-400">Kəsbək Faizi (%)</label>
                <input
                  type="number"
                  value={selectedRate}
                  onChange={(e) => setSelectedRate(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 transition"
              >
                Kəsbək Əlavə Et
              </button>

              {txMessage && (
                <p className="rounded-xl bg-emerald-500/15 border border-emerald-500/30 p-3 text-xs text-emerald-300">
                  {txMessage}
                </p>
              )}
            </form>

            {/* Yeni Mağaza Qeydiyyat Müraciəti */}
            <form
              onSubmit={handleMerchantApply}
              className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5 space-y-4"
            >
              <div>
                <h2 className="text-base font-bold text-white flex items-center gap-2">
                  <PlusCircle className="h-5 w-5 text-emerald-400" />
                  Yeni Mağaza Qeydiyyatı
                </h2>
                <p className="mt-1 text-xs text-slate-400">
                  Müraciət göndərildikdə Super Admin Telegram botuna dərhal təsdiq bildirişi gedəcək.
                </p>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="text-xs text-slate-400">Mağaza / Obyekt Adı *</label>
                  <input
                    type="text"
                    required
                    placeholder="Məsələn: Grand Kofe"
                    value={merchantName}
                    onChange={(e) => setMerchantName(e.target.value)}
                    className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400">Sahibkarın Adı</label>
                    <input
                      type="text"
                      placeholder="Ad Soyad"
                      value={ownerName}
                      onChange={(e) => setOwnerName(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Əlaqə Nömrəsi *</label>
                    <input
                      type="tel"
                      required
                      placeholder="+994 50 123 45 67"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs text-slate-400">Şəhər</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="text-xs text-slate-400">Kəsbək Faizi (%)</label>
                    <input
                      type="number"
                      min="1"
                      max="50"
                      value={cashbackRate}
                      onChange={(e) => setCashbackRate(e.target.value)}
                      className="mt-1 w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white focus:border-emerald-500 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-xl bg-emerald-500 py-3 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 transition"
              >
                {submitting ? "Göndərilir..." : "Təsdiq Üçün Göndər"}
              </button>

              {feedback && (
                <div
                  className={`rounded-xl p-3 text-xs ${
                    feedback.type === "ok"
                      ? "bg-emerald-500/15 border border-emerald-500/30 text-emerald-300"
                      : "bg-rose-500/15 border border-rose-500/30 text-rose-300"
                  }`}
                >
                  {feedback.text}
                </div>
              )}
            </form>
          </div>
        )}

        {/* SUPER ADMIN BÖLMƏSİ */}
        {activeTab === "admin" && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-base font-bold text-white">Super Admin İdarəetmə</h2>
                <p className="text-xs text-slate-400">
                  Telegram botu ilə sinxronlaşdırılmış müraciətlər
                </p>
              </div>
              <button
                onClick={loadMerchants}
                className="rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
              >
                Yenilə
              </button>
            </div>

            {merchants.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-6 text-center text-sm text-slate-400">
                Hələ heç bir mağaza müraciəti yoxdur.
              </div>
            ) : (
              <div className="space-y-3">
                {merchants.map((m) => (
                  <div
                    key={m.id}
                    className="rounded-2xl border border-slate-800 bg-slate-900/70 p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="font-bold text-white">{m.name}</h3>
                        <p className="text-xs text-slate-400">
                          {m.owner_name || "Sahibkar"} • {m.phone} • {m.city || "Bakı"}
                        </p>
                      </div>
                      <span className="rounded-lg bg-slate-800 px-2.5 py-1 text-xs font-semibold text-emerald-400">
                        {m.cashback_rate}%
                      </span>
                    </div>

                    <div className="flex items-center justify-between border-t border-slate-800 pt-3">
                      <span className="inline-flex items-center gap-1.5 text-xs font-medium">
                        {m.status === "active" || m.is
