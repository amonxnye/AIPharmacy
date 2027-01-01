import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebaseAdmin";

// Only these roles may pay for the organization's plan.
const BILLING_ROLES = ["owner", "manager"];

export async function POST(request: NextRequest) {
  try {
    const { organizationId, transactionType } = await request.json();

    // Verify authorization header exists
    const authHeader = request.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    if (typeof organizationId !== "string" || !organizationId) {
      return NextResponse.json({ error: "Missing organization" }, { status: 400 });
    }

    // Verify the Firebase ID token, then check the caller is an active owner or
    // manager of this organization (the same membership doc the rules use).
    let uid: string;
    try {
      uid = (await adminAuth().verifyIdToken(authHeader.slice("Bearer ".length))).uid;
    } catch {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const member = await adminDb()
      .doc(`organizations/${organizationId}/users/${uid}`)
      .get();
    const role = member.get("role");
    if (!member.exists || member.get("status") === "suspended" || !BILLING_ROLES.includes(role)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }

    const ioTecClientId = process.env.IOTEC_CLIENT_ID;
    const ioTecSecret = process.env.IOTEC_SECRET;
    const ioTecApiUrl = process.env.IOTEC_API_URL || "https://api.iotecpay.com";

    if (!ioTecClientId || !ioTecSecret) {
      console.error("ioTec credentials not configured");
      return NextResponse.json(
        { error: "Payment service not configured" },
        { status: 500 }
      );
    }

    const paymentPayload = {
      client_id: ioTecClientId,
      amount: 100000,
      currency: "UGX",
      description: `AI-Pharmacy Subscription - ${transactionType === "subscription_renewal" ? "Renewal" : "New"}`,
      merchant_reference: `SUB-${organizationId}-${Date.now()}`,
      success_url: `${process.env.NEXT_PUBLIC_APP_URL}/subscription?status=success&transaction={transaction_id}`,
      failure_url: `${process.env.NEXT_PUBLIC_APP_URL}/subscription?status=failed`,
      // The Next.js webhook route is retired (returns 410). Payments are
      // confirmed by the handleIoTecPaymentWebhook Cloud Function.
      webhook_url:
        process.env.IOTEC_WEBHOOK_URL ||
        `https://us-central1-${process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID}.cloudfunctions.net/handleIoTecPaymentWebhook`,
    };

    const response = await fetch(`${ioTecApiUrl}/payments/create`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${ioTecSecret}`,
      },
      body: JSON.stringify(paymentPayload),
    });

    if (!response.ok) {
      const errorData = await response.text();
      console.error("ioTec API error:", errorData);
      return NextResponse.json(
        { error: "Failed to create payment link" },
        { status: 500 }
      );
    }

    const paymentData = await response.json();

    return NextResponse.json({
      paymentLink: paymentData.payment_link,
      transactionId: paymentData.transaction_id,
    });
  } catch (error) {
    console.error("Payment initiation error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}
