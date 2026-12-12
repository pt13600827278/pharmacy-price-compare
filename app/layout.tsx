import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  title: "药价通 · 药店外卖多平台比价",
  description: "一次搜索，对比美团买药、饿了么买药、京东健康、阿里健康、抖音商城的价格与配送时效。",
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
