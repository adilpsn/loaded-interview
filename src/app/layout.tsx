import type { Metadata, Viewport } from "next";
import { JetBrains_Mono, Newsreader, Reddit_Sans } from "next/font/google";
import "./globals.css";

const sans = Reddit_Sans({ variable: "--font-sans", subsets: ["latin"], weight: ["400", "500", "600"] });
const serif = Newsreader({ variable: "--font-serif", subsets: ["latin"], weight: ["400", "500"], style: ["normal", "italic"] });
const mono = JetBrains_Mono({ variable: "--font-mono", subsets: ["latin"], weight: ["400", "500"] });

export const metadata: Metadata = {
  title: "loaded. Interview practice for one specific job",
  description: "Paste a job ad, answer the questions an interviewer for it would ask, and get scored feedback on every answer.",
};

export const viewport: Viewport = {
  colorScheme: "light dark",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f3f5f4" },
    { media: "(prefers-color-scheme: dark)", color: "#111312" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className={`${sans.variable} ${serif.variable} ${mono.variable}`} suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(location.pathname==="/"&&sessionStorage.getItem("loaded.session"))document.documentElement.dataset.restoring=""}catch(e){}`,
          }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
