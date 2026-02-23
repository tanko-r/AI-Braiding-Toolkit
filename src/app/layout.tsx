import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Braiding Toolkit",
  description:
    "Iteratively improve AI outputs by braiding responses across multiple models",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="antialiased">{children}</body>
    </html>
  );
}
