'use strict';
'use client';

import React, { useState, useEffect } from 'react';
import { 
  Heart, 
  Users, 
  Trophy, 
  Camera, 
  ArrowRight, 
  EyeOff, 
  MessageSquare,
  Sparkles,
  Lock,
  Loader2
} from 'lucide-react';

// Creator profile configuration (easy to modify)
const CREATOR_INFO = {
  name: "The Genius King",
  avatar: "/genius_king_logo.jpg",
  bio: "ยกระดับสติปัญญาและกระบวนการคิด ร่วมสนับสนุนการผลิตเนื้อหาเชิงลึก เพื่อปลดปล่อยศักยภาพสูงสุดในตัวคุณ"
};

const PRESETS = [99, 199, 499, 999, 1999, 4999];

interface DonationCard {
  id: string;
  donor_name: string;
  amount: number;
  message?: string;
  avatar_url?: string;
  is_anonymous: boolean;
  created_at: string;
}

export default function Home() {
  // Stats state
  const [stats, setStats] = useState({
    totalRaised: 0,
    totalDonors: 0,
    topDonor: null as { name: string; amount: number } | null
  });
  const [donations, setDonations] = useState<DonationCard[]>([]);
  const [loading, setLoading] = useState(true);

  // Form states
  const [donorName, setDonorName] = useState('');
  const [customAmount, setCustomAmount] = useState('');
  const [selectedPreset, setSelectedPreset] = useState<number | null>(199);
  const [message, setMessage] = useState('');
  const [avatarBase64, setAvatarBase64] = useState<string>('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');

  // Fetch stats and donations
  const fetchStatsAndDonations = async () => {
    try {
      const res = await fetch('/api/donations');
      const data = await res.json();
      if (data.success) {
        setDonations(data.donations);
        setStats(data.stats);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const runFetch = () => {
      void fetchStatsAndDonations();
    };

    const initialFetch = window.setTimeout(runFetch, 0);
    // Poll updates every 6 seconds
    const interval = window.setInterval(runFetch, 6000);
    return () => {
      window.clearTimeout(initialFetch);
      window.clearInterval(interval);
    };
  }, []);

  // Determine current selected amount
  const currentAmount = selectedPreset !== null ? selectedPreset : Number(customAmount) || 0;

  // Handle Preset Selection
  const handlePresetSelect = (amount: number) => {
    setSelectedPreset(amount);
    setCustomAmount('');
  };

  // Handle Custom Amount Change
  const handleCustomAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    if (value === '' || (/^\d+$/).test(value)) {
      setCustomAmount(value);
      setSelectedPreset(null);
    }
  };

  // Handle Image Upload (Converts to base64)
  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > 2 * 1024 * 1024) {
      setFormError('ขนาดไฟล์ภาพต้องไม่เกิน 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = () => {
      setAvatarBase64(reader.result as string);
      setFormError('');
    };
    reader.readAsDataURL(file);
  };

  // Clear Image
  const handleRemoveImage = () => {
    setAvatarBase64('');
  };

  // Submit Donation Form
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    const finalName = isAnonymous ? 'ผู้สนับสนุนนิรนาม' : donorName.trim();
    if (!finalName) {
      setFormError('กรุณากรอกชื่อของคุณ หรือเลือกบริจาคแบบไม่เผยชื่อ');
      return;
    }

    if (currentAmount <= 0) {
      setFormError('กรุณาเลือกหรือระบุจำนวนเงินที่ต้องการบริจาค');
      return;
    }

    setSubmitting(true);

    try {
      const response = await fetch('/api/checkout-session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          donor_name: finalName,
          amount: currentAmount,
          message: message.trim(),
          avatar_url: avatarBase64,
          is_anonymous: isAnonymous
        }),
      });

      const data = await response.json();
      setSubmitting(false);

      if (data.success && data.url) {
        // Redirect to Stripe or Mock checkout
        window.location.href = data.url;
      } else {
        setFormError(data.error || 'เกิดข้อผิดพลาดในการทำรายการ');
      }
    } catch (err) {
      console.error(err);
      setFormError('ไม่สามารถเชื่อมต่อเซิร์ฟเวอร์ได้ในขณะนี้');
      setSubmitting(false);
    }
  };

  // Helper to determine donation tier based on amount
  const getDonationTier = (amount: number) => {
    if (amount >= 2000) return 'diamond';
    if (amount >= 500) return 'gold';
    if (amount >= 100) return 'silver';
    return 'bronze';
  };

  // Get tier styling classes
  const getTierClasses = (tier: string) => {
    switch (tier) {
      case 'diamond': return {
        border: 'tier-diamond',
        badge: 'bg-purple-500/10 text-purple-300 border border-purple-500/20 shadow-[0_0_10px_rgba(167,139,250,0.15)]',
        label: 'COSMIC DIAMOND',
        text: 'from-purple-300 to-yellow-300 font-extrabold'
      };
      case 'gold': return {
        border: 'tier-gold',
        badge: 'bg-yellow-500/10 text-yellow-400 border border-yellow-500/20 shadow-[0_0_10px_rgba(234,179,8,0.2)]',
        label: 'ROYAL GOLD',
        text: 'from-yellow-300 to-yellow-500 font-bold'
      };
      case 'silver': return {
        border: 'tier-silver',
        badge: 'bg-slate-300/10 text-slate-300 border border-slate-300/20',
        label: 'SILVER',
        text: 'from-slate-200 to-slate-400 font-medium'
      };
      default: return {
        border: 'tier-bronze',
        badge: 'bg-amber-700/10 text-amber-500 border border-amber-700/20',
        label: 'BRONZE',
        text: 'from-amber-600 to-amber-800 font-normal'
      };
    }
  };

  // Format date helper
  const formatRelativeTime = (isoString: string) => {
    const date = new Date(isoString);
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 1000 / 60);
    const diffHours = Math.floor(diffMins / 60);
    const diffDays = Math.floor(diffHours / 24);

    if (diffMins < 1) return 'เมื่อสักครู่นี้';
    if (diffMins < 60) return `${diffMins} นาทีที่แล้ว`;
    if (diffHours < 24) return `${diffHours} ชั่วโมงที่แล้ว`;
    if (diffDays < 30) return `${diffDays} วันที่แล้ว`;
    
    return date.toLocaleDateString('th-TH', { 
      day: 'numeric', 
      month: 'short', 
      year: '2-digit' 
    });
  };

  // Calculated target percentage
  // Active tier settings for form preview
  const activeTier = getDonationTier(currentAmount);
  const activeTierConfig = getTierClasses(activeTier);

  return (
    <div className="min-h-screen text-gray-200">
      {/* Dynamic Aurora Top Glow */}
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full max-w-7xl h-60 bg-[radial-gradient(ellipse_at_top,rgba(234,179,8,0.12),rgba(139,92,246,0.06),transparent_60%)] pointer-events-none z-0"></div>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 py-8 md:py-16 relative z-10">
        
        {/* Main Grid Layout */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* LEFT SECTION (Col 5): Profile details, Stats, and Target Goal */}
          <div className="lg:col-span-5 flex flex-col gap-6 lg:sticky lg:top-8">
            
            {/* Host Details Glass Card */}
            <div className="glass-panel rounded-3xl p-6 md:p-8 relative overflow-hidden shadow-2xl">
              <div className="absolute top-0 right-0 w-32 h-32 bg-purple-500/5 rounded-full blur-2xl pointer-events-none"></div>
              
              <div className="flex flex-col items-center text-center">
                {/* Profile Image container with glowing ring */}
                <div className="relative group mb-5">
                  <div className="absolute -inset-1 bg-gradient-to-tr from-yellow-600 via-amber-500 to-yellow-300 rounded-full blur-md opacity-75 group-hover:opacity-100 transition duration-300"></div>
                  <img 
                    src={CREATOR_INFO.avatar} 
                    alt={CREATOR_INFO.name} 
                    className="relative w-24 h-24 rounded-full object-cover border-2 border-[#090a0f] shadow-inner"
                  />
                </div>

                <h1 className="text-2xl md:text-3xl font-black tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-white via-gray-100 to-gray-400">
                  {CREATOR_INFO.name}
                </h1>
                
                <p className="mt-3 text-sm text-gray-400 leading-relaxed font-light">
                  {CREATOR_INFO.bio}
                </p>
              </div>
            </div>

            {/* Stats Dashboard */}
            <div className="glass-panel rounded-2xl p-5 shadow-md flex items-center gap-4 bg-gradient-to-r from-[#161821]/80 to-[#10121a]/85">
              <div className="p-3.5 rounded-xl bg-yellow-500/10 text-yellow-500 border border-yellow-500/20">
                <Users className="w-6 h-6" />
              </div>
              <div>
                <span className="text-xs text-gray-400 block font-medium">จำนวนผู้ร่วมสนับสนุนช่องทั้งหมด</span>
                <span className="text-xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white via-yellow-100 to-yellow-500">
                  {stats.totalDonors.toLocaleString()} คน
                </span>
              </div>
            </div>

            {/* Top Donor Showcase */}
            {stats.topDonor && (
              <div className="glass-panel rounded-2xl p-5 border border-yellow-500/20 shadow-md relative overflow-hidden bg-gradient-to-r from-[#161821]/80 to-[#1e1b0c]/50">
                <div className="absolute top-0 right-0 w-24 h-24 bg-yellow-500/5 rounded-full blur-2xl pointer-events-none"></div>
                <div className="flex items-center gap-4">
                  <div className="p-3 rounded-lg bg-yellow-500/20 text-yellow-400 border border-yellow-500/30 shadow-[0_0_10px_rgba(234,179,8,0.2)]">
                    <Trophy className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-[10px] text-yellow-500 font-bold uppercase tracking-widest block">TOP SUPPORTER ผู้สนับสนุนสูงสุด</span>
                    <span className="text-sm font-bold text-gray-200 block truncate max-w-[200px]">{stats.topDonor.name}</span>
                    <span className="text-xs text-yellow-500 font-extrabold">฿{stats.topDonor.amount.toLocaleString()}</span>
                  </div>
                </div>
              </div>
            )}

          </div>

          {/* RIGHT SECTION (Col 7): Donation Form + Live Preview Card + Donor Wall */}
          <div className="lg:col-span-7 flex flex-col gap-8">
            
            {/* Interactive Donation Form Card */}
            <form onSubmit={handleSubmit} className="glass-panel rounded-3xl p-6 md:p-8 shadow-2xl relative">
              <h2 className="text-xl md:text-2xl font-black text-transparent bg-clip-text bg-gradient-to-r from-white to-gray-400 mb-6 flex items-center gap-2">
                <Sparkles className="w-5 h-5 text-yellow-500" /> ร่วมสนับสนุน The Genius King
              </h2>

              {/* Form Input fields */}
              <div className="flex flex-col gap-5">
                
                {/* Name field */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wider">
                    ชื่อผู้สนับสนุน <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    disabled={isAnonymous}
                    value={donorName}
                    onChange={(e) => setDonorName(e.target.value)}
                    maxLength={50}
                    placeholder={isAnonymous ? "บริจาคโดยไม่เปิดเผยชื่อ" : "กรอกชื่อเล่น / ชื่อเรียกของคุณ"}
                    className="w-full py-3.5 px-4 rounded-xl glass-input text-white focus:outline-none text-sm placeholder:text-gray-600 disabled:opacity-40 disabled:cursor-not-allowed"
                  />
                </div>

                {/* Preset Amounts Grid */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-2.5 uppercase tracking-wider">
                    เลือกจำนวนเงินบริจาค (บาท)
                  </label>
                  <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
                    {PRESETS.map((amt) => (
                      <button
                        key={amt}
                        type="button"
                        onClick={() => handlePresetSelect(amt)}
                        className={`py-3 px-1 rounded-xl border text-sm font-black transition-all ${
                          selectedPreset === amt
                            ? 'bg-gradient-to-tr from-amber-500 to-yellow-600 border-transparent text-white shadow-md shadow-yellow-500/15'
                            : 'bg-[#0d0e12]/40 border-white/5 text-gray-400 hover:text-gray-200 hover:border-white/10'
                        }`}
                      >
                        ฿{amt}
                      </button>
                    ))}
                  </div>
                  
                  {/* Custom Amount input */}
                  <div className="mt-3 relative">
                    <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm text-gray-500 font-bold">฿</span>
                    <input
                      type="text"
                      placeholder="ระบุจำนวนเงินที่ต้องการบริจาคเอง..."
                      value={customAmount}
                      onChange={handleCustomAmountChange}
                      className="w-full py-3.5 pl-9 pr-14 rounded-xl glass-input text-white focus:outline-none text-sm"
                    />
                    <span className="absolute right-4 top-1/2 -translate-y-1/2 text-xs text-gray-500 font-semibold uppercase">บาท THB</span>
                  </div>
                </div>

                {/* Optional Message Field */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wider">
                    ข้อความสนับสนุนอวยพร (ไม่บังคับ)
                  </label>
                  <textarea
                    rows={3}
                    maxLength={300}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="เขียนข้อความส่งถึง The Genius King..."
                    className="w-full py-3.5 px-4 rounded-xl glass-input text-white focus:outline-none text-sm placeholder:text-gray-600 resize-none"
                  ></textarea>
                  <div className="flex justify-end text-[10px] text-gray-500 mt-1.5 font-mono">
                    {message.length} / 300 ตัวอักษร
                  </div>
                </div>

                {/* Profile Image Attachment (Base64) */}
                <div>
                  <label className="block text-xs font-semibold text-gray-400 mb-2 uppercase tracking-wider">
                    รูปโปรไฟล์ของคุณ (ไม่บังคับ)
                  </label>
                  <div className="flex items-center gap-4">
                    {/* Circle Image Preview */}
                    <div className="w-14 h-14 rounded-full border border-white/10 bg-[#0d0e12]/60 overflow-hidden flex items-center justify-center shrink-0 relative group">
                      {avatarBase64 ? (
                        <>
                          <img src={avatarBase64} alt="avatar preview" className="w-full h-full object-cover" />
                          <button
                            type="button"
                            onClick={handleRemoveImage}
                            className="absolute inset-0 bg-black/60 opacity-0 group-hover:opacity-100 flex items-center justify-center text-xs text-red-400 font-bold transition duration-200"
                          >
                            ลบรูป
                          </button>
                        </>
                      ) : (
                        <Camera className="w-6 h-6 text-gray-600" />
                      )}
                    </div>
                    
                    {/* Input Button */}
                    <div className="relative overflow-hidden cursor-pointer flex-1">
                      <input
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        onChange={handleImageChange}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full"
                      />
                      <div className="w-full py-3.5 px-4 border border-dashed border-white/10 rounded-xl bg-[#0d0e12]/30 text-xs text-center text-gray-400 font-medium hover:border-white/20 hover:text-gray-200 transition">
                        {avatarBase64 ? 'เปลี่ยนรูปภาพของคุณ' : 'คลิกเพื่อเลือกไฟล์รูปภาพ (JPG, PNG, WEBP)'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Anonymous Toggle */}
                <div className="py-2.5 px-4 rounded-xl bg-[#0d0e12]/40 border border-white/5 flex justify-between items-center">
                  <div className="flex items-center gap-2.5">
                    <div className="p-1.5 rounded-lg bg-gray-500/10 text-gray-400 border border-white/5">
                      <EyeOff className="w-4 h-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-semibold text-gray-300">บริจาคแบบไม่เปิดเผยตัวตน</h4>
                      <p className="text-[10px] text-gray-500">ซ่อนชื่อและรูปโปรไฟล์ของคุณบนบอร์ดสาธารณะ</p>
                    </div>
                  </div>
                  
                  {/* Slider Toggle */}
                  <button
                    type="button"
                    onClick={() => setIsAnonymous(!isAnonymous)}
                    className={`w-11 h-6 rounded-full transition-colors duration-200 ease-in-out flex items-center px-0.5 ${
                      isAnonymous ? 'bg-yellow-500' : 'bg-gray-800'
                    }`}
                  >
                    <div className={`bg-white w-5 h-5 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                      isAnonymous ? 'translate-x-5' : 'translate-x-0'
                    }`}></div>
                  </button>
                </div>

                {/* Errors display */}
                {formError && (
                  <p className="text-xs font-semibold text-red-500 text-center bg-red-500/15 py-2.5 px-4 rounded-xl border border-red-500/20">
                    {formError}
                  </p>
                )}

                {/* Submit Action Button */}
                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-4 mt-2 bg-gradient-to-r from-amber-500 to-yellow-600 hover:from-amber-400 hover:to-yellow-500 disabled:from-amber-800 disabled:to-yellow-950 text-white font-bold rounded-2xl shadow-lg transition duration-200 transform hover:-translate-y-0.5 active:translate-y-0 flex items-center justify-center gap-2"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="w-5 h-5 animate-spin" />
                      กำลังส่งข้อมูลไปยังระบบชำระเงิน...
                    </>
                  ) : (
                    <>
                      สแกนพร้อมเพย์ / บัตรเครดิต ฿{currentAmount.toLocaleString()} <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>

              </div>
            </form>

            {/* LIVE DYNAMIC PREVIEW CARD */}
            <div className="flex flex-col gap-2">
              <span className="text-[10px] font-bold text-gray-500 uppercase tracking-widest px-2">LIVE CARD PREVIEW (ตัวอย่างการแสดงผลบนบอร์ด)</span>
              
              <div className={`glass-panel rounded-2xl p-5 transition-all duration-300 ${activeTierConfig.border}`}>
                {/* Shimmer header for diamonds/gold */}
                <div className="flex justify-between items-start">
                  <div className="flex items-center gap-3">
                    {/* Avatar preview */}
                    <div className="w-10 h-10 rounded-full border border-white/10 bg-[#0d0e12]/60 overflow-hidden flex items-center justify-center shrink-0">
                      {isAnonymous ? (
                        <EyeOff className="w-5 h-5 text-gray-500" />
                      ) : avatarBase64 ? (
                        <img src={avatarBase64} alt="preview avatar" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full bg-gradient-to-tr from-yellow-600/20 to-amber-500/20 flex items-center justify-center font-bold text-sm text-yellow-500">
                          {donorName ? donorName.charAt(0).toUpperCase() : '?'}
                        </div>
                      )}
                    </div>
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-sm font-bold text-gray-200">
                          {isAnonymous ? 'ผู้สนับสนุนนิรนาม' : donorName.trim() || 'ชื่อผู้สนับสนุนของคุณ'}
                        </span>
                        {isAnonymous && <Lock className="w-3.5 h-3.5 text-gray-500" />}
                      </div>
                      <span className="text-[10px] text-gray-500">เมื่อสักครู่นี้</span>
                    </div>
                  </div>

                  {/* Tier Badge */}
                  <span className={`text-[9px] font-black tracking-widest px-2.5 py-1 rounded-full ${activeTierConfig.badge}`}>
                    {activeTierConfig.label} ฿{currentAmount.toLocaleString()}
                  </span>
                </div>
                
                {/* Message display */}
                {message.trim() && (
                  <div className="mt-4 pt-3 border-t border-white/5 flex gap-2">
                    <MessageSquare className="w-4 h-4 text-yellow-500/50 shrink-0 mt-0.5" />
                    <p className="text-sm font-medium text-gray-300 italic">
                      &ldquo;{message.trim()}&rdquo;
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* LIVE DONOR WALL SECTION */}
            <div className="flex flex-col gap-4">
              <div className="flex justify-between items-center px-2">
                <h3 className="text-lg font-bold text-gray-200 flex items-center gap-2">
                  <Users className="w-5 h-5 text-yellow-500" /> บอร์ดผู้สนับสนุนล่าสุด (Donor Wall)
                </h3>
                <span className="text-xs text-gray-500 flex items-center gap-1.5 bg-emerald-500/5 text-emerald-400 border border-emerald-500/10 px-2 py-0.5 rounded-full">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-ping"></span> Live Updates
                </span>
              </div>

              {/* Grid of donations */}
              {loading ? (
                <div className="glass-panel rounded-3xl p-12 text-center text-gray-500 flex flex-col items-center justify-center gap-4">
                  <Loader2 className="w-8 h-8 animate-spin text-yellow-500" />
                  <p className="text-sm">กำลังโหลดรายชื่อผู้สนับสนุน...</p>
                </div>
              ) : donations.length === 0 ? (
                <div className="glass-panel rounded-3xl p-12 text-center text-gray-500 border border-dashed border-white/5">
                  <Heart className="w-12 h-12 text-gray-700 mx-auto mb-3" />
                  <p className="text-sm font-medium">ยังไม่มีรายชื่อผู้บริจาคในระบบ</p>
                  <p className="text-xs text-gray-600 mt-1 leading-relaxed">ร่วมบริจาคเพื่อสนับสนุนช่อง The Genius King และปลดล็อกศักยภาพตัวคุณเป็นคนแรก!</p>
                </div>
              ) : (
                <div className="flex flex-col gap-3">
                  {donations.map((d) => {
                    const tier = getDonationTier(d.amount);
                    const tierConfig = getTierClasses(tier);
                    return (
                      <div 
                        key={d.id} 
                        className={`glass-panel rounded-2xl p-5 hover:translate-x-1 hover:border-white/20 transition-all duration-300 ${tierConfig.border}`}
                      >
                        <div className="flex justify-between items-start">
                          <div className="flex items-center gap-3">
                            {/* Avatar */}
                            <div className="w-10 h-10 rounded-full border border-white/10 bg-[#0d0e12]/60 overflow-hidden flex items-center justify-center shrink-0">
                              {d.is_anonymous ? (
                                <EyeOff className="w-5 h-5 text-gray-500" />
                              ) : d.avatar_url ? (
                                <img src={d.avatar_url} alt={d.donor_name} className="w-full h-full object-cover" />
                              ) : (
                                <div className="w-full h-full bg-gradient-to-tr from-yellow-600/20 to-amber-500/20 flex items-center justify-center font-bold text-sm text-yellow-500">
                                  {d.donor_name.charAt(0).toUpperCase()}
                                </div>
                              )}
                            </div>
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-sm font-bold text-gray-200">
                                  {d.is_anonymous ? 'ผู้สนับสนุนนิรนาม' : d.donor_name}
                                </span>
                                {d.is_anonymous && <Lock className="w-3.5 h-3.5 text-gray-500" />}
                              </div>
                              <span className="text-[10px] text-gray-500">{formatRelativeTime(d.created_at)}</span>
                            </div>
                          </div>

                          {/* Tier Badge */}
                          <span className={`text-[9px] font-black tracking-widest px-2.5 py-1 rounded-full ${tierConfig.badge}`}>
                            {tierConfig.label} ฿{d.amount.toLocaleString()}
                          </span>
                        </div>
                        
                        {/* Message */}
                        {d.message && (
                          <div className="mt-4 pt-3 border-t border-white/5 flex gap-2">
                            <MessageSquare className="w-4 h-4 text-yellow-500/50 shrink-0 mt-0.5" />
                            <p className="text-sm font-medium text-gray-300 italic">
                              &ldquo;{d.message}&rdquo;
                            </p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

          </div>

        </div>

      </div>
    </div>
  );
}
