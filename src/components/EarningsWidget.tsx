"use client";

import { useState, useEffect } from "react";
import { subscriptionService } from "@/lib/services/subscriptionService";
import { formatCurrency } from "@/lib/format";
import { TrendingUp, Calendar, DollarSign } from "lucide-react";

interface EarningsWidgetProps {
  organizationId: string;
  currency: string;
}

export default function EarningsWidget({ organizationId, currency }: EarningsWidgetProps) {
  const [todayEarnings, setTodayEarnings] = useState(0);
  const [monthEarnings, setMonthEarnings] = useState(0);
  const [allTimeEarnings, setAllTimeEarnings] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const loadEarnings = async () => {
      setLoading(true);
      try {
        const today = new Date();
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth() + 1;

        const today30DaysAgo = new Date(today);
        today30DaysAgo.setDate(today.getDate() - 30);

        const [todayVal, monthVal, allTimeVal] = await Promise.all([
          subscriptionService.getDailyEarnings(organizationId, today),
          subscriptionService.getMonthlyEarnings(organizationId, year, month),
          subscriptionService.calculateEarnings(organizationId, today30DaysAgo, new Date()),
        ]);

        setTodayEarnings(todayVal);
        setMonthEarnings(monthVal);
        setAllTimeEarnings(allTimeVal);
      } catch {
        // Silent failure
      } finally {
        setLoading(false);
      }
    };

    loadEarnings();
  }, [organizationId]);

  if (loading) {
    return (
      <div className="space-y-4">
        <div className="h-24 animate-pulse rounded-lg bg-gray-100" />
        <div className="h-24 animate-pulse rounded-lg bg-gray-100" />
        <div className="h-24 animate-pulse rounded-lg bg-gray-100" />
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Today&apos;s Earnings</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-gray-900">
              {formatCurrency(todayEarnings, currency)}
            </p>
          </div>
          <DollarSign className="h-4 w-4 text-gray-400" />
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">This Month</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-gray-900">
              {formatCurrency(monthEarnings, currency)}
            </p>
          </div>
          <Calendar className="h-4 w-4 text-gray-400" />
        </div>
      </div>

      <div className="rounded-lg border border-gray-200 bg-white p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-gray-600">Last 30 Days</p>
            <p className="mt-2 text-2xl font-semibold tabular-nums text-gray-900">
              {formatCurrency(allTimeEarnings, currency)}
            </p>
          </div>
          <TrendingUp className="h-4 w-4 text-gray-400" />
        </div>
      </div>
    </div>
  );
}
