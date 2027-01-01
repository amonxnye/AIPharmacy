"use client";

import { useState } from "react";
import Sidebar from "@/components/layout/Sidebar";
import Header from "@/components/layout/Header";
import ProtectedRoute from "@/components/ProtectedRoute";
import RoleGuard from "@/components/RoleGuard";
import type { UserRole } from "@/types/user";

// Shared authenticated application shell: auth + organization guard, sidebar,
// header, and optional page-level role enforcement. On small screens the
// sidebar becomes a drawer opened from the header menu button.
export default function AppShell({
  children,
  allowedRoles,
}: {
  children: React.ReactNode;
  allowedRoles?: UserRole[];
}) {
  const [navOpen, setNavOpen] = useState(false);

  const content = allowedRoles ? (
    <RoleGuard allowedRoles={allowedRoles}>{children}</RoleGuard>
  ) : (
    children
  );

  return (
    <ProtectedRoute requireOrganization={true}>
      <div className="flex h-screen overflow-hidden bg-gray-50">
        <div className="hidden md:flex">
          <Sidebar />
        </div>
        {navOpen && (
          <div className="fixed inset-0 z-40 flex md:hidden">
            <div className="absolute inset-0 bg-gray-900/40" onClick={() => setNavOpen(false)} />
            <div className="relative">
              <Sidebar onNavigate={() => setNavOpen(false)} />
            </div>
          </div>
        )}
        <div className="flex flex-1 flex-col overflow-hidden">
          <Header onMenu={() => setNavOpen(true)} />
          <main className="flex-1 overflow-y-auto p-4 sm:p-6">{content}</main>
        </div>
      </div>
    </ProtectedRoute>
  );
}
