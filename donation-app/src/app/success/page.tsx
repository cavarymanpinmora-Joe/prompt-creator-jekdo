'use strict';
'use client';

import React, { useEffect, useState, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { CheckCircle2, Heart, ArrowRight, Loader2 } from 'lucide-react';
import confetti from 'canvas-confetti';

interface DonationDetails {
  donor_name: string;
  amount: number;
  message?: string;
  is_anonymous: boolean;
  status: 'pending' | 'completed' | 'failed';
}

function SuccessPageContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const sessionId = searchParams.get('session_id');

  const [loading, setLoading] = useState<boolean>(true);
  const [donation, setDonation] = useState<DonationDetails | null>(null);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    // Run initial confetti explosion
    triggerConfetti();

    if (!sessionId) {
      setError('ไม่พบรหัสเซสชันชำระเงิน');
      setLoading(false);
      return;
    }

    async function verifyAndFetch() {
      try {
        const res = await fetch(`/api/checkout-session?session_id=${sessionId}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success) {
            setDonation(data.donation);
            
            // If the donation was verified, trigger extra confetti!
            if (data.donation.status === 'completed') {
              triggerConfettiBig();
            }
          } else {
            setError('ไม่พบข้อมูลการชำระเงินในระบบ');
          }
        } else {
          setError('ไม่สามารถเรียกข้อมูลการจ่ายเงินได้');
        }
      } catch (err) {
        console.error(err);
        setError('เกิดข้อผิดพลาดในการโหลดข้อมูลสำเร็จ');
      } finally {
        setLoading(false);
      }
    }

    verifyAndFetch();
  }, [sessionId]);

  const triggerConfetti = () => {
    confetti({
      particleCount: 100,
      spread: 70,
      origin: { y: 0.6 }
    });
  };

  const triggerConfettiBig = () => {
    const duration = 3 * 1000;
    const end = Date.now() + duration;

    (function frame() {
      confetti({
        particleCount: 5,
        angle: 60,
        spread: 55,
        origin: { x: 0 },
        colors: ['#06b6d4', '#8b5cf6', '#eab308']
      });
      confetti({
        particleCount: 5,
        angle: 120,
        spread: 55,
        origin: { x: 1 },
        colors: ['#06b6d4', '#8b5cf6', '#eab308']
      });

      if (Date.now() < end) {
        requestAnimationFrame(frame);
      }
    }());
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0d0e12] flex items-center justify-center text-white font-sans">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-10 h-10 animate-spin text-purple-500" />
          <p className="text-gray-400 font-medium">กำลังยืนยันยอดเงินบริจาคของคุณ...</p>
        </div>
      </div>
    );
  }

  if (error || !donation) {
    return (
      <div className="min-h-screen bg-[#0d0e12] flex items-center justify-center text-white font-sans p-6">
        <div className="bg-[#161821]/80 backdrop-blur-md border border-red-500/30 rounded-2xl p-8 max-w-md w-full text-center shadow-xl">
          <h2 className="text-2xl font-bold text-red-500 mb-4">การทำรายการไม่สมบูรณ์</h2>
          <p className="text-gray-300 mb-6">{error || 'เกิดข้อผิดพลาดในการตรวจสอบรายการ'}</p>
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
    <div className="min-h-screen bg-[#0d0e12] text-white font-sans flex items-center justify-center p-4 relative overflow-hidden">
      {/* Background gradients */}
      <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-purple-600/10 rounded-full blur-3xl pointer-events-none"></div>
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-cyan-500/10 rounded-full blur-3xl pointer-events-none"></div>

      <div className="max-w-md w-full bg-[#161821]/80 border border-white/10 rounded-3xl p-6 md:p-8 backdrop-blur-md shadow-2xl relative text-center flex flex-col items-center">
        {/* Animated Check Icon */}
        <div className="w-20 h-20 bg-gradient-to-tr from-cyan-500 to-purple-600 rounded-full flex items-center justify-center mb-6 shadow-lg shadow-purple-500/20 relative animate-[pulse_2s_infinite]">
          <CheckCircle2 className="w-10 h-10 text-white" />
        </div>

        <span className="text-xs font-semibold text-cyan-400 tracking-wider uppercase">Payment Successful</span>
        <h1 className="text-3xl font-black mt-2 tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-gray-200 to-gray-400">
          ขอบคุณสำหรับการสนับสนุน!
        </h1>
        
        {/* Donor Summary Card */}
        <div className="w-full bg-[#0d0e12]/60 border border-white/5 rounded-2xl p-5 mt-6 mb-8 text-left">
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs text-gray-500">ผู้บริจาค</span>
            <span className="text-sm font-bold text-gray-200">
              {donation.is_anonymous ? 'ผู้สนับสนุนนิรนาม (Anonymous)' : donation.donor_name}
            </span>
          </div>
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs text-gray-500">ยอดเงินสนับสนุน</span>
            <span className="text-base font-black text-cyan-400">฿{donation.amount.toLocaleString()}</span>
          </div>
          {donation.message && (
            <div className="mt-3 pt-3 border-t border-white/5">
              <span className="text-xs text-gray-500 block mb-1">ข้อความสนับสนุน</span>
              <p className="text-sm font-medium text-gray-300 italic">
                &ldquo;{donation.message}&rdquo;
              </p>
            </div>
          )}
        </div>

        {/* Action buttons */}
        <div className="w-full flex flex-col gap-3">
          <button
            onClick={() => router.push('/')}
            className="w-full py-4 bg-gradient-to-r from-cyan-500 to-purple-600 hover:from-cyan-400 hover:to-purple-500 text-white font-bold rounded-xl shadow-lg transition duration-200 transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2"
          >
            กลับสู่หน้าหลัก <ArrowRight className="w-4 h-4" />
          </button>
          
          <button
            onClick={triggerConfetti}
            className="w-full py-3 bg-[#0d0e12]/40 hover:bg-[#0d0e12]/80 border border-white/5 text-gray-400 hover:text-gray-200 rounded-xl text-xs font-semibold transition flex items-center justify-center gap-1.5"
          >
            <Heart className="w-3.5 h-3.5 text-red-500 animate-pulse" /> ฉลองอีกรอบ!
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SuccessPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#0d0e12] flex items-center justify-center text-white">
        <Loader2 className="w-8 h-8 animate-spin text-cyan-500" />
      </div>
    }>
      <SuccessPageContent />
    </Suspense>
  );
}
