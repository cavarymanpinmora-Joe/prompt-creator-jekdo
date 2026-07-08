import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Donation Support | สนับสนุนครีเอเตอร์ที่คุณรัก",
  description: "ร่วมสนับสนุนนักสร้างสรรค์ผลงาน (Creator) ด้วยยอดบริจาคพร้อมเพย์หรือบัตรเครดิตที่รวดเร็วและปลอดภัย แสดงผลข้อความอวยพรและรูปโปรไฟล์ของคุณบนบอร์ดผู้สนับสนุนได้ทันที",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="th" className="h-full antialiased">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
