import type { Metadata } from "next";
import { Space_Grotesk, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const grotesk = Space_Grotesk({
  subsets: ["latin"],
  weight: ["500", "600", "700"],
  variable: "--font-grotesk",
});
const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jbmono = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jbmono" });

export const metadata: Metadata = {
  title: "Memora // Personal Archive",
  description: "A memory archive for the people you meet",
  icons: {
    icon: "/Memora.ico",
    apple: "/apple-icon.png",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={`${grotesk.variable} ${inter.variable} ${jbmono.variable} font-body text-fog`}>
        <div className="max-w-5xl mx-auto px-6 py-10">
          <header className="mb-12">
            <div className="flex items-baseline justify-between pb-4">
              <div>
                <p className="font-mono text-[10px] text-cyan uppercase tracking-[0.3em] mb-1 flex items-center gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-cyan status-dot inline-block" />
                  SYSTEM // ONLINE
                </p>
                <a href="/" className="flex items-center gap-2.5">
                  <img src="/memora-logo.png" alt="" width={34} height={34} className="flex-none" />
                  <span className="font-display font-bold text-3xl text-fog tracking-tight">
                    Memora
                  </span>
                </a>
              </div>
              <div className="flex items-center gap-3">
                <a
                  href="/ask"
                  className="font-mono text-xs uppercase tracking-widest text-magenta border border-magenta/50 px-3 py-1.5 hover:bg-magenta hover:text-void transition-colors"
                >
                  Ask AI
                </a>
                <a
                  href="/people/new"
                  className="font-mono text-xs uppercase tracking-widest text-cyan border border-cyan/50 px-3 py-1.5 hover:bg-cyan hover:text-void transition-colors"
                >
                  + New Entry
                </a>
              </div>
            </div>
            <div className="h-px bg-gradient-to-r from-cyan/50 via-cyan/10 to-transparent" />
          </header>
          {children}
        </div>
      </body>
    </html>
  );
}
