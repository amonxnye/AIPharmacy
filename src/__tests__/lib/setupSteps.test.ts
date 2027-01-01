import { getSetupSteps, isSetupComplete, type SetupState } from "@/lib/setupSteps";

const fresh: SetupState = {
  outletCount: 0,
  productCount: 0,
  stockBatchCount: 0,
  planActive: false,
  hasSale: false,
  teamSize: 1,
};

describe("getSetupSteps", () => {
  it("marks nothing done for a new pharmacy", () => {
    const steps = getSetupSteps(fresh);
    expect(steps.map((s) => s.id)).toEqual(["outlet", "product", "stock", "plan", "sale", "team"]);
    expect(steps.some((s) => s.done)).toBe(false);
    expect(isSetupComplete(steps)).toBe(false);
  });

  it("is complete when every required step is done, even without a team", () => {
    const steps = getSetupSteps({
      ...fresh,
      outletCount: 1,
      productCount: 3,
      stockBatchCount: 2,
      planActive: true,
      hasSale: true,
    });
    expect(steps.find((s) => s.id === "team")?.done).toBe(false);
    expect(isSetupComplete(steps)).toBe(true);
  });

  it("counts the team step done once someone besides the owner is added", () => {
    const team = getSetupSteps({ ...fresh, teamSize: 2 }).find((s) => s.id === "team");
    expect(team?.done).toBe(true);
  });
});
