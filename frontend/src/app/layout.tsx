import type { Metadata } from "next";
import { Inter, Playfair_Display, JetBrains_Mono } from "next/font/google";
import { AuthProvider } from "@/context/AuthContext";
import "./globals.css";

const sans = Inter({
  variable: "--font-sans",
  subsets: ["latin"],
});

const serif = Playfair_Display({
  variable: "--font-serif",
  subsets: ["latin"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CareerSync | AI Resume-to-Job Matching Platform",
  description:
    "Parse resumes, calculate AI-powered fit scores, uncover skill gaps, generate STAR bullet points, and shortlist top candidates with Groq & Gemini AI.",
  openGraph: {
    title: "CareerSync | AI Resume-to-Job Matching Platform",
    description:
      "Evaluate resume fit, uncover hidden skill gaps, and rank applicants in seconds with AI.",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="en"
      className={`${sans.variable} ${serif.variable} ${mono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#0b0614] text-purple-50 selection:bg-pink-500 selection:text-white font-sans">
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
