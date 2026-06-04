// src/app/(dashboard)/layout.tsx
import { getServerSession } from "next-auth/next";
import { authOptions } from "@/lib/auth";
import { redirect } from "next/navigation";
import {AppShell} from "@/components/layout/AppShell";
import SubscriptionGuard from "@/components/auth/SubscriptionGuard";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const session = await getServerSession(authOptions);

  // 1. Kick unauthenticated users out immediately
  if (!session) {
    redirect("/login");
  }

  return (
    // 2. Wrap the private routes in the Sidebar navigation
    <AppShell>
      {/* 3. Ensure they have paid their bill before showing the page */}
      <SubscriptionGuard>
        {children}
      </SubscriptionGuard>
    </AppShell>
  );
}