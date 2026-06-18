import { describe, it, expect } from "vitest";
import { assignForecastBucket, buildForecastBucketDefs } from "../src/utils/forecast-buckets";

const june2026 = new Date(2026, 5, 15);

describe("assignForecastBucket", () => {
    it("returns unassigned when close date is missing", () => {
        expect(assignForecastBucket(null, june2026)).toBe("unassigned");
        expect(assignForecastBucket(undefined, june2026)).toBe("unassigned");
    });

    it("returns past for dates before the current month", () => {
        expect(assignForecastBucket("2026-05-31", june2026)).toBe("past");
        expect(assignForecastBucket("2025-12-01", june2026)).toBe("past");
    });

    it("returns month keys for the current month and next five months", () => {
        expect(assignForecastBucket("2026-06-01", june2026)).toBe("2026-06");
        expect(assignForecastBucket("2026-11-30", june2026)).toBe("2026-11");
    });

    it("returns beyond for dates six or more months out", () => {
        expect(assignForecastBucket("2026-12-01", june2026)).toBe("beyond");
        expect(assignForecastBucket("2027-06-15", june2026)).toBe("beyond");
    });
});

describe("buildForecastBucketDefs", () => {
    it("returns nine buckets in order", () => {
        const buckets = buildForecastBucketDefs(june2026);
        expect(buckets).toHaveLength(9);
        expect(buckets.map(b => b.key)).toEqual([
            "past",
            "2026-06",
            "2026-07",
            "2026-08",
            "2026-09",
            "2026-10",
            "2026-11",
            "beyond",
            "unassigned",
        ]);
    });
});
