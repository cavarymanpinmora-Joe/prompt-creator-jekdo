'use strict';
'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { CreditCard, QrCode, ShieldCheck, Loader2 } from 'lucide-react';

function MockCheckoutContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams.get('session_id');

  const [paymentMethod, setPaymentMethod] = useState<'card' | 'promptpay'>('promptpay');
  const [donorName, setDonorName] = useState<string>('');
  const [amount, setAmount] = useState<number>(0);
  const [message, setMessage] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [processing, setProcessing] = useState<boolean>(false);
  const [error, setError] = useState<string>('');

  // Form states for card
  const [cardNumber, setCardNumber] = useState('4242 4242 4242 4242');
  const [expiry, setExpiry] = useState('12/28');
  const [cvc, setCvc] = useState('123');

  // Fetch pending donation details (from the list of all donations)
  useEffect(() => {
    if (!sessionId) {
      return;
    }

    async function fetchDonation() {
      try {
        const res = await fetch('/api/donations');
        const data = await res.json();
        if (data.success) {
          // Look inside public list or we can search. Since we don't return pending donations in GET /api/donations,
          // we can query a simulated API or just load statistics.
          // For simplicity, we can fetch all donations. Wait, GET /api/donations only returns completed ones!
          // So let's write a simple fetch or we can pass parameters in the redirect if we want,
          // but wait! We can fetch it by calling a new api, or since the backend has db.ts,
          // let's fetch it from a new quick endpoint or just store it in local storage.
          // Wait, let's write an endpoint to fetch donation details by session_id,
          // or we can write a simple endpoint or just read it.
          // Let's create an endpoint GET /api/checkout-session?session_id=... to return the pending donation details!
          // That is very clean and standard!
          const sessRes = await fetch(`/api/checkout-session?session_id=${sessionId}`);
          if (sessRes.ok) {
            const sessData = await sessRes.json();
            if (sessData.success) {
              setDonorName(sessData.donation.donor_name);
              setAmount(sessData.donation.amount);
              setMessage(sessData.donation.message);
              setLoading(false);
              return;
            }
          }
          setError('ไม่พบข้อมูลการชำระเงิน หรือเซสชันหมดอายุแล้ว');
        } else {
          setError('ไม่สามารถเชื่อมต่อฐานข้อมูลได้');
        }
      } catch (err) {
        console.error(err);
        setError('เกิดข้อผิดพลาดในการดึงข้อมูล');
      } finally {
        setLoading(false);
      }
    }

    fetchDonation();
  }, [sessionId]);

  const handlePayment = async () => {
    if (!sessionId) return;
    setProcessing(true);
    setError('');

    // Simulate network delay
    await new Promise((resolve) => setTimeout(resolve, 2000));

    try {
      const res = await fetch('/api/simulate-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ session_id: sessionId }),
      });

      const data = await res.json();
      if (data.success) {
        router.push(`/success?session_id=${sessionId}`);
      } else {
        setError(data.error || 'การชำระเงินล้มเหลว');
        setProcessing(false);
      }
    } catch (err) {
      console.error(err);
      setError('เกิดข้อผิดพลาดในการตรวจสอบการจ่ายเงิน');
      setProcessing(false);
    }
  };

  if (!sessionId) {
    return (
      <div className="min-h-screen bg-[#0d0e12] flex items-center justify-center text-white font-sans p-6">
        <div className="bg-[#161821]/80 backdrop-blur-md border border-red-500/30 rounded-2xl p-8 max-w-md w-full text-center shadow-xl">
          <h2 className="text-2xl font-bold text-red-500 mb-4">เกิดข้อผิดพลาด</h2>
          <p className="text-gray-300 mb-6">ไม่พบรหัสเซสชันสำหรับการชำระเงิน</p>
          <button
            onClick={() => router.push('/')}
            className="w-full py-3 bg-gray-800 hover:bg-gray-700 text-white rounded-xl font-semibold transition"
          >
            กลับสู่หน้าหลัก
          </button>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d0e12] flex items-center justify-center text-white font-sans">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-cyan-500" />
          <p className="text-gray-400 font-medium">กำลังเตรียมช่องทางการชำระเงิน...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-[#0d0e12] flex items-center justify-center text-white font-sans p-6">
        <div className="bg-[#161821]/80 backdrop-blur-md border border-red-500/30 rounded-2xl p-8 max-w-md w-full text-center shadow-xl">
          <h2 className="text-2xl font-bold text-red-500 mb-4">เกิดข้อผิดพลาด</h2>
          <p className="text-gray-300 mb-6">{error}</p>
          <button
            onClick={() => router.push('/')}
            className="w-full py-3 bg-gray-800 hover:bg-gray-700 text-white rounded-xl font-semibold transition"
          >
            กลับสู่หน้าหลัก
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0d0e12] text-white font-sans flex flex-col justify-between">
      {/* Top Brand Bar */}
      <header className="border-b border-white/5 py-4 px-6 flex justify-between items-center bg-[#0d0e12]/80 backdrop-blur-md sticky top-0 z-50">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-500 to-purple-600 flex items-center justify-center font-bold text-sm tracking-wider">
            ST
          </div>
          <span className="font-semibold text-lg tracking-wide text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400">
            Stripe <span className="text-xs bg-cyan-500/10 text-cyan-400 px-2 py-0.5 rounded-full ml-1 border border-cyan-500/20">TEST MODE</span>
          </span>
        </div>
        <div className="flex items-center gap-1.5 text-xs text-emerald-400 bg-emerald-500/10 px-3 py-1 rounded-full border border-emerald-500/20 font-medium">
          <ShieldCheck className="w-3.5 h-3.5" /> Secure Checkout
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 flex flex-col md:flex-row max-w-5xl w-full mx-auto p-4 md:p-8 gap-8 items-center justify-center">
        {/* Left Side: Summary */}
        <div className="w-full md:w-5/12 flex flex-col gap-6">
          <div className="bg-[#161821]/40 border border-white/5 rounded-2xl p-6 backdrop-blur-sm shadow-xl">
            <span className="text-xs font-semibold text-cyan-400 tracking-wider uppercase">Donation Summary</span>
            <div className="mt-4 flex items-baseline gap-1">
              <span className="text-5xl font-black tracking-tight text-white">฿{amount.toLocaleString()}</span>
              <span className="text-lg font-medium text-gray-400">THB</span>
            </div>
            <div className="h-px bg-white/5 my-4"></div>
            <div className="flex flex-col gap-3">
              <div className="flex justify-between text-sm">
                <span className="text-gray-400">ผู้บริจาค</span>
                <span className="font-semibold text-gray-200">{donorName}</span>
              </div>
              {message && (
                <div className="flex justify-between text-sm items-start gap-4">
                  <span className="text-gray-400 shrink-0">ข้อความ</span>
                  <span className="font-medium text-gray-300 text-right italic">&ldquo;{message}&rdquo;</span>
                </div>
              )}
            </div>
          </div>
          <p className="text-xs text-gray-500 text-center md:text-left px-2 leading-relaxed">
            นี่คือระบบจำลองหน้าชำระเงินของ Stripe เพื่อทดสอบการรับชำระเงินในสกุลเงินบาท (THB) ของทางพร้อมเพย์และบัตรเครดิต ก่อนที่จะเชื่อมต่อบัญชี Stripe จริง
          </p>
        </div>

        {/* Right Side: Payment Methods Form */}
        <div className="w-full md:w-7/12 bg-[#161821]/80 border border-white/10 rounded-3xl p-6 md:p-8 backdrop-blur-md shadow-2xl relative overflow-hidden">
          {/* Card Glow */}
          <div className="absolute top-0 right-0 w-48 h-48 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>

          <h3 className="text-xl font-bold text-gray-100 mb-6 flex items-center gap-2">
            เลือกวิธีการชำระเงิน
          </h3>

          {/* Payment Tabs */}
          <div className="grid grid-cols-2 gap-4 mb-6">
            <button
              onClick={() => setPaymentMethod('promptpay')}
              className={`flex items-center justify-center gap-2.5 py-4 px-4 rounded-xl border font-semibold text-sm transition ${
                paymentMethod === 'promptpay'
                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400 shadow-md'
                  : 'bg-[#0f1016]/60 border-white/5 text-gray-400 hover:text-gray-200 hover:border-white/10'
              }`}
            >
              <QrCode className="w-4.5 h-4.5" /> PromptPay QR
            </button>
            <button
              onClick={() => setPaymentMethod('card')}
              className={`flex items-center justify-center gap-2.5 py-4 px-4 rounded-xl border font-semibold text-sm transition ${
                paymentMethod === 'card'
                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-400 shadow-md'
                  : 'bg-[#0f1016]/60 border-white/5 text-gray-400 hover:text-gray-200 hover:border-white/10'
              }`}
            >
              <CreditCard className="w-4.5 h-4.5" /> บัตรเครดิต
            </button>
          </div>

          {/* Tab Content */}
          <div className="bg-[#0f1016]/60 border border-white/5 rounded-2xl p-6 mb-6">
            {paymentMethod === 'promptpay' ? (
              <div className="flex flex-col items-center text-center">
                {/* PromptPay Header */}
                <div className="flex items-center justify-center gap-2 mb-4 bg-white px-3 py-1 rounded-lg">
                  {/* Mock PromptPay Logo */}
                  <span className="text-[#002f6c] font-black text-sm tracking-wider">Prompt <span className="text-[#00a3e0]">Pay</span></span>
                </div>
                <p className="text-xs text-gray-400 mb-6 max-w-sm">
                  สแกน QR Code ด้านล่างนี้เพื่อชำระเงินด้วยแอปธนาคารบนมือถือ
                </p>

                {/* Mock QR Code Container */}
                <div className="bg-white p-5 rounded-2xl shadow-xl relative group">
                  <div className="w-48 h-48 relative bg-gray-100 flex items-center justify-center border-4 border-gray-200 rounded-xl overflow-hidden">
                    {/* Simulated QR Code Lines */}
                    <div className="absolute inset-0 bg-[radial-gradient(#111_20%,transparent_20%)] bg-[size:10px_10px] opacity-80"></div>
                    <div className="absolute top-4 left-4 w-12 h-12 border-4 border-[#002f6c] rounded-md bg-white"></div>
                    <div className="absolute top-4 right-4 w-12 h-12 border-4 border-[#002f6c] rounded-md bg-white"></div>
                    <div className="absolute bottom-4 left-4 w-12 h-12 border-4 border-[#002f6c] rounded-md bg-white"></div>
                    {/* Center Logo */}
                    <div className="w-10 h-10 bg-white rounded-lg shadow-md z-10 flex items-center justify-center font-bold text-[9px] text-[#002f6c] border border-gray-200">
                      TH QR
                    </div>
                  </div>
                  {/* Scanning scanlines effect */}
                  <div className="absolute inset-0 border border-cyan-400 rounded-2xl pointer-events-none group-hover:scale-105 transition-transform duration-300"></div>
                  <div className="absolute top-0 left-0 right-0 h-0.5 bg-gradient-to-r from-transparent via-cyan-400 to-transparent animate-[bounce_2s_infinite]"></div>
                </div>

                <div className="mt-5 text-center">
                  <span className="text-xs font-semibold text-gray-500">บัญชีผู้รับเงิน:</span>
                  <p className="text-sm font-semibold text-gray-300">Jekdo Donation Service (ST_MOCK)</p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-4">
                {/* Credit Card inputs mock */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">หมายเลขบัตร</label>
                  <input
                    type="text"
                    value={cardNumber}
                    onChange={(e) => setCardNumber(e.target.value)}
                    className="w-full py-3 px-4 bg-[#0d0e12]/60 border border-white/10 rounded-xl text-white focus:outline-none focus:border-cyan-500 transition text-sm tracking-widest"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">วันหมดอายุ</label>
                    <input
                      type="text"
                      value={expiry}
                      onChange={(e) => setExpiry(e.target.value)}
                      placeholder="MM/YY"
                      className="w-full py-3 px-4 bg-[#0d0e12]/60 border border-white/10 rounded-xl text-white focus:outline-none focus:border-cyan-500 transition text-sm text-center"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">CVC</label>
                    <input
                      type="text"
                      value={cvc}
                      onChange={(e) => setCvc(e.target.value)}
                      placeholder="123"
                      className="w-full py-3 px-4 bg-[#0d0e12]/60 border border-white/10 rounded-xl text-white focus:outline-none focus:border-cyan-500 transition text-sm text-center"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-1.5 uppercase tracking-wider">ชื่อบนบัตร</label>
                  <input
                    type="text"
                    placeholder="NAME SURNAME"
                    defaultValue={donorName.toUpperCase()}
                    className="w-full py-3 px-4 bg-[#0d0e12]/60 border border-white/10 rounded-xl text-white focus:outline-none focus:border-cyan-500 transition text-sm uppercase"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Action Button */}
          <button
            onClick={handlePayment}
            disabled={processing}
            className="w-full py-4 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 disabled:from-cyan-800 disabled:to-purple-900 text-white font-bold rounded-2xl shadow-lg transition duration-200 transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-3"
          >
            {processing ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                กำลังตรวจสอบการโอนเงิน...
              </>
            ) : (
              <>
                ชำระเงิน ฿{amount.toLocaleString()} (จำลอง)
              </>
            )}
          </button>

          {/* Extra Stripe info */}
          <p className="text-center text-[10px] text-gray-500 mt-4 leading-relaxed">
            โดยการคลิกปุ่มด้านบนนี้ ถือว่าคุณยอมรับว่านี่เป็นการทำธุรกรรมจำลองเพื่อการพัฒนาซอฟต์แวร์ จะไม่มีการเรียกเก็บเงินจริงในบัตรเครดิตหรือบัญชีพร้อมเพย์ของคุณ
          </p>
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-white/5 py-4 text-center text-xs text-gray-600 bg-[#0d0e12]">
        © {new Date().getFullYear()} Stripe Testing Sandbox. Powered by Antigravity AI.
      </footer>
    </div>
  );
}

export default function MockCheckout() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0d0e12] flex items-center justify-center text-white">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
      </div>
    }>
      <MockCheckoutContent />
    </Suspense>
  );
}
