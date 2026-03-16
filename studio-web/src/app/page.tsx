import Link from "next/link";

export default function Home() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center relative z-10 p-8">
      <div className="text-center mb-12">
        <h1 className="text-5xl font-bold mb-4 bg-gradient-to-r from-purple-400 to-blue-400 bg-clip-text text-transparent">
          Video Automation Studio
        </h1>
        <p className="text-slate-400 text-lg max-w-xl mx-auto">
          สร้างคลิปวิดีโอ YouTube อัตโนมัติด้วย AI — ตั้งแต่หัวข้อ ไปจนถึงวิดีโอสำเร็จรูป
        </p>
      </div>
      <Link
        href="/studio"
        className="px-10 py-4 rounded-2xl text-lg font-semibold text-white
          bg-gradient-to-r from-purple-600 to-indigo-600 hover:from-purple-500 hover:to-indigo-500
          transition-all duration-300 shadow-lg shadow-purple-900/40 hover:shadow-purple-700/50
          hover:-translate-y-0.5"
      >
        🚀 เปิด AI Studio
      </Link>
    </main>
  );
}
