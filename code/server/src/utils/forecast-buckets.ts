function monthKey(year: number, month: number): string {
    return `${year}-${String(month + 1).padStart(2, "0")}`;
}

function parseCloseDate(closeDate: string): { year: number; month: number } {
    const [year, month] = closeDate.split("-").map(Number);
    return { year, month: month - 1 };
}

export function assignForecastBucket(closeDate: string | null | undefined, now: Date): string {
    if (!closeDate) return "unassigned";

    const { year, month } = parseCloseDate(closeDate);
    const closeIndex = year * 12 + month;
    const nowIndex = now.getFullYear() * 12 + now.getMonth();

    if (closeIndex < nowIndex) return "past";
    if (closeIndex >= nowIndex + 6) return "beyond";
    return monthKey(year, month);
}

export function buildForecastBucketDefs(now = new Date()): { key: string; label: string }[] {
    const buckets: { key: string; label: string }[] = [{ key: "past", label: "Past Due" }];

    for (let i = 0; i < 6; i++) {
        const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
        buckets.push({
            key: monthKey(d.getFullYear(), d.getMonth()),
            label: d.toLocaleDateString("en-US", { month: "short", year: "numeric" }),
        });
    }

    buckets.push({ key: "beyond", label: "6+ Months Out" });
    buckets.push({ key: "unassigned", label: "No Close Date" });
    return buckets;
}
