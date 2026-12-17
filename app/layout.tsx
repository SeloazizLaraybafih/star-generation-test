import type { Metadata } from "next";
import { DM_Sans } from "next/font/google";
import "./globals.css";

// Brand font: DM Sans, exposed as the --font-dm-sans CSS variable
// which globals.css maps to Tailwind's --font-sans.
const dmSans = DM_Sans({
  variable: "--font-dm-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Star Generation",
  description: "Group Class Enrollment & Billing",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${dmSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-surface text-navy">
        {children}
      </body>
    </html>
  );
}
