"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";
import { useAuth } from "@/contexts/AuthContext";
import { useOrganization } from "@/contexts/OrganizationContext";
import { productService } from "@/lib/services/productService";
import { salesService } from "@/lib/services/salesService";
import { staffService } from "@/lib/services/staffService";
import { inviteService } from "@/lib/services/inviteService";
import { formatCurrency } from "@/lib/format";
import { bucketDailyTotals, startOfDayNDaysAgo, type DayTotal } from "@/lib/salesTrend";
import { getSetupSteps, isSetupComplete, type SetupStep } from "@/lib/setupSteps";
import type { Sale } from "@/types/sale";
import { AlertCircle, Check, ChevronRight, Loader2 } from "lucide-react";

const LOW_STOCK_THRESHOLD = 20;
const EXPIRY_WINDOW_DAYS = 30;
const TREND_DAYS = 7;

interface StockRow {
  productId: string;
  name: string;
  quantity: number;
}

export default function DashboardPage() {
  const { userProfile, currentMembership } = useAuth();
  const { organization, selectedBranch, branches } = useOrganization();

  const orgId = userProfile?.organizationId;
  const currency = organization?.currency || "USD";
  const branch = selectedBranch || null;

  const [loading, setLoading] = useState(true);
  const [salesToday, setSalesToday] = useState({ total: 0, count: 0 });
  const [productCount, setProductCount] = useState(0);
  const [lowStock, setLowStock] = useState<StockRow[]>([]);
  const [expiringCount, setExpiringCount] = useState(0);
  const [recentSales, setRecentSales] = useState<Sale[]>([]);
  const [trend, setTrend] = useState<DayTotal[]>([]);
  const [setupSteps, setSetupSteps] = useState<SetupStep[] | null>(null);

  const canManage = ["owner", "manager"].includes(currentMembership?.role || "");
  const sub = organization?.subscription;
  const planActive = !!sub && sub.status === "active" && new Date() <= sub.endDate;

  const load = useCallback(async () => {
    if (!orgId) {
      setLoading(false);
      return;
    }
    setLoading(true);
    try {
      const [products, batches, weekSales, recent] = await Promise.all([
        productService.getProducts(orgId),
        productService.getStockBatches(orgId, branch?.id),
        salesService.getSalesSince(orgId, startOfDayNDaysAgo(TREND_DAYS), branch?.id),
        salesService.getRecentSales(orgId, branch?.id, 5),
      ]);

      const days = bucketDailyTotals(weekSales, TREND_DAYS);
      const todayStart = days[days.length - 1].date;
      setTrend(days);
      setSalesToday({
        total: days[days.length - 1].total,
        count: weekSales.filter((x) => x.createdAt >= todayStart).length,
      });
      setProductCount(products.length);
      setRecentSales(recent);

      // Setup checklist for owners and managers. It must never break the
      // dashboard, so failures here only hide the checklist.
      if (canManage) {
        try {
          const [staff, invites, anySale] = await Promise.all([
            staffService.getAll(orgId),
            inviteService.getPendingInvites(orgId),
            recent.length > 0 ? Promise.resolve(recent) : salesService.getRecentSales(orgId, undefined, 1),
          ]);
          setSetupSteps(
            getSetupSteps({
              outletCount: branches.length,
              productCount: products.length,
              stockBatchCount: batches.length,
              planActive,
              hasSale: anySale.length > 0,
              teamSize: staff.length + invites.length,
            })
          );
        } catch (err) {
          console.error("Error loading setup steps:", err);
          setSetupSteps(null);
        }
      }

      const nameById: Record<string, string> = {};
      products.forEach((p) => (nameById[p.id] = p.name));

      const qtyByProduct: Record<string, number> = {};
      const soon = new Date();
      soon.setDate(soon.getDate() + EXPIRY_WINDOW_DAYS);
      let expiring = 0;
      for (const b of batches) {
        qtyByProduct[b.productId] = (qtyByProduct[b.productId] || 0) + b.quantity;
        if (b.quantity > 0 && b.expiryDate <= soon) expiring += 1;
      }
      setExpiringCount(expiring);

      const low: StockRow[] = Object.entries(qtyByProduct)
        .filter(([, qty]) => qty <= LOW_STOCK_THRESHOLD)
        .map(([productId, quantity]) => ({
          productId,
          name: nameById[productId] || "Unknown product",
          quantity,
        }))
        .sort((a, b) => a.quantity - b.quantity)
        .slice(0, 6);
      setLowStock(low);
    } catch (err) {
      console.error("Error loading dashboard:", err);
    } finally {
      setLoading(false);
    }
  }, [orgId, branch, branches.length, canManage, planActive]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading) {
    return (
      <div className="flex h-96 items-center justify-center">
        <Loader2 className="h-10 w-10 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-semibold text-gray-900">
          {organization?.name || "Pharmacy"}
        </h1>
        <p className="mt-1 text-sm text-gray-500">
          {new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" })}
        </p>
      </div>

      {setupSteps && !isSetupComplete(setupSteps) && <SetupChecklist steps={setupSteps} />}

      {/* Main metric — Sales Today (focal point) */}
      <div className="rounded-lg border border-gray-200 bg-white p-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm text-gray-600">Sales today</p>
            <p className="mt-1 text-5xl font-semibold tabular-nums text-gray-900">
              {formatCurrency(salesToday.total, currency)}
            </p>
            <p className="mt-2 text-sm text-gray-500">
              {salesToday.count} transaction{salesToday.count === 1 ? "" : "s"}
            </p>
          </div>
          <p className="text-sm text-gray-500 tabular-nums">
            Last {TREND_DAYS} days{" "}
            <span className="font-medium text-gray-900">
              {formatCurrency(trend.reduce((sum, d) => sum + d.total, 0), currency)}
            </span>
          </p>
        </div>
        <SalesTrend days={trend} currency={currency} />
      </div>

      {/* Secondary metrics grid */}
      <div className="grid gap-6 sm:grid-cols-3">
        {/* Products */}
        <div className="rounded-lg bg-white p-6 border border-gray-200">
          <p className="text-sm text-gray-600">Products</p>
          <p className="mt-2 text-3xl font-semibold text-gray-900">
            {productCount.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-gray-500">
            {branch ? branch.name : `${branches.length} outlet${branches.length === 1 ? "" : "s"}`}
          </p>
        </div>

        {/* Expiring Soon */}
        {expiringCount > 0 && (
          <div className="rounded-lg bg-white p-6 border border-gray-200">
            <div className="flex items-center gap-2">
              <AlertCircle className="h-4 w-4 text-gray-400" />
              <p className="text-sm text-gray-600">Expiring</p>
            </div>
            <p className="mt-2 text-3xl font-semibold text-gray-900">
              {expiringCount}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Next {EXPIRY_WINDOW_DAYS} days
            </p>
          </div>
        )}

        {/* Low Stock Count */}
        {lowStock.length > 0 && (
          <div className="rounded-lg bg-white p-6 border border-gray-200">
            <p className="text-sm text-gray-600">Low Stock</p>
            <p className="mt-2 text-3xl font-semibold text-gray-900">
              {lowStock.length}
            </p>
            <p className="mt-1 text-xs text-gray-500">
              Below {LOW_STOCK_THRESHOLD} units
            </p>
          </div>
        )}
      </div>

      {/* Lists */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Sales */}
        <div className="rounded-lg bg-white p-6 border border-gray-200">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Recent Sales</h2>
          {recentSales.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">
              No sales yet. Completed transactions appear here.
            </p>
          ) : (
            <div className="space-y-3">
              {recentSales.map((sale) => (
                <div
                  key={sale.id}
                  className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {sale.receiptNumber}
                    </p>
                    <p className="text-xs text-gray-500">
                      {sale.items.length} item{sale.items.length === 1 ? "" : "s"} · {sale.cashierName}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-medium text-gray-900 tabular-nums">
                      {formatCurrency(sale.total, currency)}
                    </p>
                    <p className="text-xs text-gray-500">
                      {sale.createdAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Low Stock Items */}
        <div className="rounded-lg bg-white p-6 border border-gray-200">
          <h2 className="text-sm font-semibold text-gray-900 mb-4">Low Stock</h2>
          {lowStock.length === 0 ? (
            <p className="py-8 text-center text-sm text-gray-500">
              No items below {LOW_STOCK_THRESHOLD} units.
            </p>
          ) : (
            <div className="space-y-3">
              {lowStock.map((item) => (
                <div
                  key={item.productId}
                  className="flex items-center justify-between py-2 border-b border-gray-100 last:border-0"
                >
                  <p className="text-sm text-gray-900">{item.name}</p>
                  <p className="text-sm font-medium text-gray-600 tabular-nums">
                    {item.quantity}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function SalesTrend({ days, currency }: { days: DayTotal[]; currency: string }) {
  const max = Math.max(...days.map((d) => d.total), 0);
  return (
    <div className="mt-6">
      <div className="flex h-24 items-end gap-2" role="img" aria-label={`Sales for the last ${days.length} days`}>
        {days.map((d, i) => {
          const isToday = i === days.length - 1;
          const pct = max > 0 ? Math.max((d.total / max) * 100, d.total > 0 ? 4 : 0) : 0;
          return (
            <div key={d.date.toISOString()} className="flex h-full flex-1 flex-col justify-end">
              <div
                className={`w-full rounded-sm ${isToday ? "bg-teal-600" : "bg-gray-300"}`}
                style={{ height: pct > 0 ? `${pct}%` : "1px" }}
                title={`${d.date.toLocaleDateString(undefined, { weekday: "short", day: "numeric", month: "short" })}: ${formatCurrency(d.total, currency)}`}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex gap-2">
        {days.map((d) => (
          <p key={d.date.toISOString()} className="flex-1 text-center text-xs text-gray-500">
            {d.date.toLocaleDateString(undefined, { weekday: "short" })}
          </p>
        ))}
      </div>
    </div>
  );
}

function SetupChecklist({ steps }: { steps: SetupStep[] }) {
  const required = steps.filter((s) => !s.optional);
  const doneCount = required.filter((s) => s.done).length;
  const next = steps.find((s) => !s.done);
  return (
    <section className="rounded-lg border border-gray-200 bg-white p-6" aria-labelledby="setup-title">
      <div className="flex items-baseline justify-between gap-4">
        <h2 id="setup-title" className="text-sm font-semibold text-gray-900">
          Set up your pharmacy
        </h2>
        <p className="text-sm tabular-nums text-gray-500">
          {doneCount} of {required.length} done
        </p>
      </div>
      <div className="mt-4 h-1 w-full rounded-full bg-gray-100">
        <div className="h-1 rounded-full bg-teal-600" style={{ width: `${(doneCount / required.length) * 100}%` }} />
      </div>
      <ol className="mt-4 divide-y divide-gray-100">
        {steps.map((step) => {
          const isNext = step === next;
          return (
            <li key={step.id} className="flex items-center gap-4 py-3">
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
                  step.done ? "border-teal-600 bg-teal-600 text-white" : "border-gray-300"
                }`}
                aria-hidden="true"
              >
                {step.done && <Check className="h-3 w-3" />}
              </span>
              <div className="min-w-0 flex-1">
                <p className={`text-sm ${step.done ? "text-gray-500 line-through" : "font-medium text-gray-900"}`}>
                  {step.title}
                  {step.optional && <span className="ml-2 text-xs font-normal text-gray-500">Optional</span>}
                  <span className="sr-only">{step.done ? " (done)" : " (to do)"}</span>
                </p>
                {!step.done && <p className="mt-1 text-xs text-gray-500">{step.hint}</p>}
              </div>
              {!step.done && (
                <Link
                  href={step.href}
                  className={`inline-flex shrink-0 items-center gap-1 rounded-lg px-3 py-2 text-sm font-medium ${
                    isNext
                      ? "bg-teal-600 text-white hover:bg-teal-700"
                      : "border border-gray-300 text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {step.action}
                  <ChevronRight className="h-4 w-4" />
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
