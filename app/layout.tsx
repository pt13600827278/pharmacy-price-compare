import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "药价通 · 药店外卖竞对门店比价运营",
  description: "对标美团闪购竞对门店：同条码比价、调价建议、热销缺品分析，辅助药店外卖日常运营。",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>
        <Script
          async
          src="https://cdn.jsdelivr.net/npm/@tencent-ai/workbuddy-analytics@latest/lib/analytics.global.js"
          strategy="afterInteractive"
        />
        {children}
      </body>
    </html>
  );
}
