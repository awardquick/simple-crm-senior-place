import { describe, it, expect } from "vitest";
import { buildForecastReport } from "../src/forecast";
import { Opportunity } from "../src/entity/Opportunity";

const june2026 = new Date(2026, 5, 15);

function makeOpportunity(overrides: {
    closeDate?: string | null;
    expectedValue?: number;
    customFields?: Record<string, string | number>;
}): Opportunity {
    return {
        id: 1,
        lead: { id: 1, firstName: "A", lastName: "B", age: 30, phoneNumber: "555" },
        stage: { id: 1, name: "Negotiation", status: "pending", conversionLikelihood: 0.5, order: 1 },
        value: 10000,
        expectedValue: overrides.expectedValue ?? 5000,
        closeDate: overrides.closeDate ?? undefined,
        customFields: overrides.customFields ?? {},
    } as Opportunity;
}

describe("buildForecastReport", () => {
    it("aggregates open opportunities into month buckets", () => {
        const opps = [
            makeOpportunity({ closeDate: "2026-05-01", expectedValue: 1000 }),
            makeOpportunity({ closeDate: "2026-06-10", expectedValue: 2000 }),
            makeOpportunity({ closeDate: null, expectedValue: 500 }),
            makeOpportunity({ closeDate: "2026-12-01", expectedValue: 3000 }),
        ];

        const report = buildForecastReport(opps, { now: june2026 });

        expect(report.totals).toEqual({ count: 4, expectedValue: 6500 });

        const byKey = Object.fromEntries(report.buckets.map(b => [b.key, b]));
        expect(byKey.past).toMatchObject({ count: 1, expectedValue: 1000 });
        expect(byKey["2026-06"]).toMatchObject({ count: 1, expectedValue: 2000 });
        expect(byKey.unassigned).toMatchObject({ count: 1, expectedValue: 500 });
        expect(byKey.beyond).toMatchObject({ count: 1, expectedValue: 3000 });
    });

    it("groups buckets by a custom field with Unspecified for missing values", () => {
        const opps = [
            makeOpportunity({ closeDate: "2026-06-10", expectedValue: 2000, customFields: { region: "NA" } }),
            makeOpportunity({ closeDate: "2026-06-20", expectedValue: 3000, customFields: { region: "EMEA" } }),
            makeOpportunity({ closeDate: "2026-06-25", expectedValue: 1000, customFields: {} }),
        ];

        const report = buildForecastReport(opps, { now: june2026, groupBy: "region" });
        const june = report.buckets.find(b => b.key === "2026-06")!;

        expect(june.count).toBe(3);
        expect(june.expectedValue).toBe(6000);
        expect(june.groups).toEqual([
            { value: "EMEA", count: 1, expectedValue: 3000 },
            { value: "NA", count: 1, expectedValue: 2000 },
            { value: "Unspecified", count: 1, expectedValue: 1000 },
        ]);
    });
});
