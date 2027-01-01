// The steps a new pharmacy takes to go from sign-up to its first sale.
// The dashboard shows them as a checklist until every required step is done.

export interface SetupState {
  outletCount: number;
  productCount: number;
  stockBatchCount: number;
  planActive: boolean;
  hasSale: boolean;
  teamSize: number; // active staff plus pending invites, owner included
}

export interface SetupStep {
  id: "outlet" | "product" | "stock" | "plan" | "sale" | "team";
  title: string;
  hint: string;
  href: string;
  action: string;
  done: boolean;
  optional: boolean;
}

export function getSetupSteps(s: SetupState): SetupStep[] {
  return [
    {
      id: "outlet",
      title: "Add your first outlet",
      hint: "The shop where you sell. You can add more later.",
      href: "/onboarding/branch",
      action: "Add outlet",
      done: s.outletCount > 0,
      optional: false,
    },
    {
      id: "product",
      title: "Add a product",
      hint: "Name, price and unit. Tick “Add initial stock” to record what is on the shelf.",
      href: "/inventory",
      action: "Add product",
      done: s.productCount > 0,
      optional: false,
    },
    {
      id: "stock",
      title: "Record stock with batch and expiry",
      hint: "Add it with a new product, or receive a purchase order.",
      href: "/procurement",
      action: "Receive stock",
      done: s.stockBatchCount > 0,
      optional: false,
    },
    {
      id: "plan",
      title: "Activate your plan",
      hint: "UGX 100,000 a month by mobile money. Needed to record sales.",
      href: "/subscription",
      action: "Activate",
      done: s.planActive,
      optional: false,
    },
    {
      id: "sale",
      title: "Make your first sale",
      hint: "Open the till, add items, take payment, print the receipt.",
      href: "/pos",
      action: "Open POS",
      done: s.hasSale,
      optional: false,
    },
    {
      id: "team",
      title: "Invite your team",
      hint: "Give cashiers and pharmacists their own logins.",
      href: "/staff",
      action: "Invite",
      done: s.teamSize > 1,
      optional: true,
    },
  ];
}

export function isSetupComplete(steps: SetupStep[]): boolean {
  return steps.every((step) => step.done || step.optional);
}
