"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import {
  LayoutDashboard,
  Package,
  ShoppingCart,
  Users,
  Building2,
  Settings,
  LogOut,
  HelpCircle,
  MessageSquare,
  Truck,
  CreditCard,
  Loader2,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuth } from "@/contexts/AuthContext";
import { PAGE_ROLES } from "@/components/RoleGuard";

const navigation = [
  { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard, description: "View sales and inventory overview" },
  { name: "Inventory", href: "/inventory", icon: Package, description: "Manage products and batches" },
  { name: "POS", href: "/pos", icon: ShoppingCart, description: "Process sales and transactions" },
  { name: "Procurement", href: "/procurement", icon: Truck, description: "Order and track stock" },
  { name: "Subscription", href: "/subscription", icon: CreditCard, description: "Manage your plan" },
  { name: "Outlets", href: "/outlets", icon: Building2, description: "Manage pharmacy branches" },
  { name: "Staff", href: "/staff", icon: Users, description: "Manage team members" },
  { name: "Settings", href: "/settings", icon: Settings, description: "Configure your account" },
];

const ROLE_LABELS: Record<string, string> = {
  owner: "Owner",
  manager: "Manager",
  pharmacist: "Pharmacist",
  cashier: "Cashier",
  inventory_officer: "Inventory Officer",
};

export default function Sidebar({ onNavigate }: { onNavigate?: () => void } = {}) {
  const pathname = usePathname();
  const router = useRouter();
  const { globalProfile, currentMembership, signOut } = useAuth();
  const [signingOut, setSigningOut] = useState(false);

  const displayName = globalProfile?.displayName || "User";
  const initials = displayName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);
  const roleLabel = ROLE_LABELS[currentMembership?.role || ""] || "Member";

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      router.push("/auth/login");
    } catch (error) {
      console.error("Sign out error:", error);
      setSigningOut(false);
    }
  };

  return (
    <div className="flex h-full w-64 flex-col border-r border-gray-200 bg-white text-gray-700">
      {/* Logo */}
      <div className="flex h-16 items-center border-b border-gray-200 px-6">
        <Link
          href="/dashboard"
          onClick={onNavigate}
          className="text-lg font-semibold text-gray-900 hover:text-teal-700"
          aria-label="Go to dashboard"
        >
          AI-Pharmacy
        </Link>
      </div>

      {/* Navigation — filtered by role */}
      <nav className="flex-1 space-y-1 px-3 py-4 overflow-y-auto">
        {navigation
          .filter((item) => {
            const allowed = PAGE_ROLES[item.href];
            if (!allowed) return true;
            return currentMembership?.role && allowed.includes(currentMembership.role);
          })
          .map((item) => {
            const isActive = pathname === item.href;
            return (
              <Link
                key={item.name}
                href={item.href}
                aria-current={isActive ? "page" : undefined}
                title={item.description}
                onClick={onNavigate}
                className={cn(
                  "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium",
                  "hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-teal-600/20",
                  isActive && "bg-gray-100 text-gray-900"
                )}
              >
                <item.icon className={cn("h-4 w-4 flex-shrink-0", isActive ? "text-teal-600" : "text-gray-400")} />
                <span>{item.name}</span>
              </Link>
            );
          })}
      </nav>

      {/* Help & Feedback */}
      <div className="space-y-1 border-t border-gray-200 px-3 py-2">
        <a
          href="mailto:support@aipharmacy.com"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          title="Contact support"
        >
          <HelpCircle className="h-4 w-4 flex-shrink-0" />
          Help & Support
        </a>
        <a
          href="mailto:feedback@aipharmacy.com?subject=AIPharmacy Feedback"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-500 hover:bg-gray-100 hover:text-gray-900 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
          title="Send feedback"
        >
          <MessageSquare className="h-4 w-4 flex-shrink-0" />
          Send Feedback
        </a>
      </div>

      {/* User Section */}
      <div className="border-t border-gray-200 p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-gray-100 text-xs font-semibold text-gray-700">
            {initials}
          </div>
          <div className="flex-1 min-w-0">
            <p className="truncate text-sm font-medium text-gray-900">{displayName}</p>
            <p className="text-xs text-gray-500">{roleLabel}</p>
          </div>
          <button
            onClick={handleSignOut}
            disabled={signingOut}
            className="rounded p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
            title="Sign out"
            aria-label="Sign out"
          >
            {signingOut ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <LogOut className="h-4 w-4" />
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
