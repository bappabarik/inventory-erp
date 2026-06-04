// src/app/layout.tsx
import './globals.css';
import { Inter } from 'next/font/google';
import { StoreProvider } from "@/components/providers/StoreProvider";

const inter = Inter({ subsets: ['latin'] });

export const metadata = {
  title: 'Cloud ERP Pro',
  description: 'The modern SaaS ERP for Indian Retail.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <StoreProvider>
          {/* Notice: No AppShell here! Just the raw children */}
          {children}
        </StoreProvider>
      </body>
    </html>
  );
}