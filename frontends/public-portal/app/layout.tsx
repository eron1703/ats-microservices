import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Careers - ATS Job Portal",
  description: "Find your next career opportunity",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
