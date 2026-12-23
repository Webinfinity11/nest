import type { Metadata } from "next";
import { Noto_Sans_Georgian } from "next/font/google";
import "./admin.css";

const noto = Noto_Sans_Georgian({ subsets: ["georgian", "latin"], variable: "--font-noto", display: "swap" });

export const metadata: Metadata = { title: "ადმინ პანელი | Nest Group", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ka" className={noto.variable}>
      <body className="adm">{children}</body>
    </html>
  );
}
