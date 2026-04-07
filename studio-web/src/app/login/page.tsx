'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { BookOpen } from 'lucide-react'

export default function LoginPage() {
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [success, setSuccess] = useState('')

  const supabase = createClient()

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    setSuccess('')

    const email = `${username.toLowerCase()}@local.app`

    if (mode === 'register') {
      // สมัครสมาชิก
      const { error: signUpError } = await supabase.auth.signUp({
        email,
        password
      })

      if (signUpError) {
        if (signUpError.message.includes('already registered')) {
          setError('ชื่อผู้ใช้นี้ถูกใช้ไปแล้ว ลองชื่ออื่นดูครับ')
        } else {
          setError(signUpError.message)
        }
      } else {
        setSuccess('สมัครสำเร็จ! กำลังเข้าสู่ระบบ...')
        setTimeout(() => { window.location.href = '/studio' }, 1000)
      }
    } else {
      // เข้าสู่ระบบ
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password
      })

      if (signInError) {
        setError('ชื่อผู้ใช้หรือรหัสผ่านไม่ถูกต้อง')
      } else {
        window.location.href = '/studio'
      }
    }

    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-[#050510] flex items-center justify-center p-4">
      <div className="w-full max-w-[360px] bg-[#0c0c1b] border border-white/10 rounded-3xl p-8 shadow-2xl relative overflow-hidden">
        {/* Glow effect */}
        <div className="absolute top-0 inset-x-0 h-px bg-gradient-to-r from-transparent via-purple-500/50 to-transparent"></div>

        <div className="flex flex-col items-center mb-8">
          <div className="w-12 h-12 rounded-2xl bg-purple-500/20 text-purple-400 flex items-center justify-center mb-4 border border-purple-500/30">
            <BookOpen size={24} />
          </div>
          <h1 className="text-2xl font-bold text-white mb-2">
            {mode === 'login' ? 'เข้าสู่ระบบ' : 'สมัครสมาชิก'}
          </h1>
          <p className="text-xs text-white/40 text-center">
            {mode === 'login'
              ? 'ใส่ชื่อผู้ใช้และรหัสผ่านเพื่อเข้าใช้งาน'
              : 'สร้างบัญชีใหม่เพื่อเริ่มต้นใช้งาน'}
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="flex mb-6 bg-[#050510] rounded-xl p-1 border border-white/5">
          <button
            type="button"
            onClick={() => { setMode('login'); setError(''); setSuccess(''); }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${mode === 'login' ? 'bg-purple-600/80 text-white shadow-lg' : 'text-white/40 hover:text-white/60'}`}
          >
            เข้าสู่ระบบ
          </button>
          <button
            type="button"
            onClick={() => { setMode('register'); setError(''); setSuccess(''); }}
            className={`flex-1 py-2 text-xs font-semibold rounded-lg transition-all ${mode === 'register' ? 'bg-emerald-600/80 text-white shadow-lg' : 'text-white/40 hover:text-white/60'}`}
          >
            สมัครสมาชิก
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] font-semibold text-white/50 mb-1.5 uppercase tracking-widest">Username</label>
            <input
              type="text"
              value={username}
              onChange={e => setUsername(e.target.value.replace(/[^a-zA-Z0-9]/g, ''))}
              className="w-full bg-[#050510] border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-purple-500/50 transition-colors"
              placeholder="เช่น Admin, Jekdo"
              required
            />
          </div>
          <div>
            <label className="block text-[11px] font-semibold text-white/50 mb-1.5 uppercase tracking-widest">Password</label>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              className="w-full bg-[#050510] border border-white/10 rounded-xl px-4 py-3 text-sm text-white outline-none focus:border-purple-500/50 transition-colors"
              placeholder="รหัสผ่าน (6 ตัวขึ้นไป)"
              required
              minLength={6}
            />
          </div>

          {error && <p className="text-[11px] text-red-400 bg-red-400/10 px-3 py-2.5 rounded-lg border border-red-400/20 text-center">{error}</p>}
          {success && <p className="text-[11px] text-emerald-400 bg-emerald-400/10 px-3 py-2.5 rounded-lg border border-emerald-400/20 text-center">{success}</p>}

          <button
            type="submit"
            disabled={loading || !username || password.length < 6}
            className={`w-full py-3.5 rounded-xl text-sm font-bold text-white transition-all mt-6 shadow-lg ${
              mode === 'login'
                ? 'bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500 shadow-purple-900/40'
                : 'bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 shadow-emerald-900/40'
            } disabled:opacity-30`}
          >
            {loading
              ? 'กำลังดำเนินการ...'
              : mode === 'login'
                ? 'เข้าสู่ระบบ ➔'
                : 'สร้างบัญชีใหม่ ✦'}
          </button>
        </form>
      </div>
    </div>
  )
}
