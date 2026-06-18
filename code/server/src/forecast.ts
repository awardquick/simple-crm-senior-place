import { Opportunity } from "./entity/Opportunity";
import { assignForecastBucket, buildForecastBucketDefs } from "./utils/forecast-buckets";

export interface ForecastBucket {
    key: string;
    label: string;
    count: number;
    expectedValue: number;
}

export interface ForecastReport {
    buckets: ForecastBucket[];
    totals: { count: number; expectedValue: number };
}

export function buildForecastReport(opportunities: Opportunity[], now = new Date()): ForecastReport {
    const bucketDefs = buildForecastBucketDefs(now);
    const totalsByKey = new Map<string, { count: number; expectedValue: number }>(
        bucketDefs.map(def => [def.key, { count: 0, expectedValue: 0 }])
    );

    for (const opp of opportunities) {
        const key = assignForecastBucket(opp.closeDate, now);
        const bucket = totalsByKey.get(key)!;
        bucket.count += 1;
        bucket.expectedValue += opp.expectedValue ?? 0;
    }

    const buckets = bucketDefs.map(def => ({
        ...def,
        ...totalsByKey.get(def.key)!,
    }));

    const totals = buckets.reduce(
        (acc, bucket) => ({
            count: acc.count + bucket.count,
            expectedValue: acc.expectedValue + bucket.expectedValue,
        }),
        { count: 0, expectedValue: 0 }
    );

    return { buckets, totals };
}
