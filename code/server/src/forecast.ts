import { Opportunity } from "./entity/Opportunity";
import { assignForecastBucket, buildForecastBucketDefs } from "./utils/forecast-buckets";

export interface ForecastGroup {
    value: string;
    count: number;
    expectedValue: number;
}

export interface ForecastBucket {
    key: string;
    label: string;
    count: number;
    expectedValue: number;
    groups?: ForecastGroup[];
}

export interface ForecastReport {
    buckets: ForecastBucket[];
    totals: { count: number; expectedValue: number };
}

function groupValue(opportunity: Opportunity, fieldName: string): string {
    const raw = opportunity.customFields?.[fieldName];
    if (raw === undefined || raw === null || raw === "") return "Unspecified";
    return String(raw);
}

export function buildForecastReport(
    opportunities: Opportunity[],
    options: { now?: Date; groupBy?: string } = {}
): ForecastReport {
    const now = options.now ?? new Date();
    const { groupBy } = options;
    const bucketDefs = buildForecastBucketDefs(now);
    const totalsByKey = new Map<string, { count: number; expectedValue: number }>(
        bucketDefs.map(def => [def.key, { count: 0, expectedValue: 0 }])
    );
    const groupsByKey = new Map<string, Map<string, { count: number; expectedValue: number }>>();

    for (const opp of opportunities) {
        const key = assignForecastBucket(opp.closeDate, now);
        const bucket = totalsByKey.get(key)!;
        bucket.count += 1;
        bucket.expectedValue += opp.expectedValue ?? 0;

        if (groupBy) {
            if (!groupsByKey.has(key)) groupsByKey.set(key, new Map());
            const groupKey = groupValue(opp, groupBy);
            const groups = groupsByKey.get(key)!;
            if (!groups.has(groupKey)) groups.set(groupKey, { count: 0, expectedValue: 0 });
            const group = groups.get(groupKey)!;
            group.count += 1;
            group.expectedValue += opp.expectedValue ?? 0;
        }
    }

    const buckets = bucketDefs.map(def => {
        const bucket: ForecastBucket = {
            ...def,
            ...totalsByKey.get(def.key)!,
        };

        if (groupBy) {
            const groupsMap = groupsByKey.get(def.key) ?? new Map();
            bucket.groups = [...groupsMap.entries()]
                .map(([value, stats]) => ({ value, ...stats }))
                .sort((a, b) => {
                    if (a.value === "Unspecified") return 1;
                    if (b.value === "Unspecified") return -1;
                    return a.value.localeCompare(b.value);
                });
        }

        return bucket;
    });

    const totals = buckets.reduce(
        (acc, bucket) => ({
            count: acc.count + bucket.count,
            expectedValue: acc.expectedValue + bucket.expectedValue,
        }),
        { count: 0, expectedValue: 0 }
    );

    return { buckets, totals };
}
