import { afterAll, beforeAll, describe, it, expect } from "vitest";
import request from "supertest";
import { DataSource } from "typeorm";
import { createApp } from "../src/app";
import { createTestDataSource, seedTestFixtures, addMonths, toIsoDate } from "./helpers";

describe("POST /opportunities", () => {
    let dataSource: DataSource;
    let fixtures: Awaited<ReturnType<typeof seedTestFixtures>>;

    beforeAll(async () => {
        dataSource = createTestDataSource();
        await dataSource.initialize();
        fixtures = await seedTestFixtures(dataSource);
    });

    afterAll(async () => {
        await dataSource.destroy();
    });

    it("persists close date and custom fields", async () => {
        const app = createApp(dataSource);
        const closeDate = toIsoDate(addMonths(new Date(), 2));

        const response = await request(app)
            .post("/opportunities")
            .send({
                leadId: fixtures.leadId,
                stageId: fixtures.pendingStageId,
                name: "New deal",
                value: 15000,
                closeDate,
                customFields: { region: "APAC" },
            })
            .expect(200);

        expect(response.body.closeDate).toBe(closeDate);
        expect(response.body.customFields).toEqual({ region: "APAC" });
        expect(response.body.expectedValue).toBe(7500);
    });
});

describe("PUT /opportunities/:id", () => {
    let dataSource: DataSource;
    let fixtures: Awaited<ReturnType<typeof seedTestFixtures>>;

    beforeAll(async () => {
        dataSource = createTestDataSource();
        await dataSource.initialize();
        fixtures = await seedTestFixtures(dataSource);
    });

    afterAll(async () => {
        await dataSource.destroy();
    });

    it("updates close date and clears it when empty", async () => {
        const app = createApp(dataSource);
        const newCloseDate = toIsoDate(addMonths(new Date(), 3));

        const updated = await request(app)
            .put(`/opportunities/${fixtures.pastOpenOppId}`)
            .send({ closeDate: newCloseDate })
            .expect(200);

        expect(updated.body.closeDate).toBe(newCloseDate);

        const cleared = await request(app)
            .put(`/opportunities/${fixtures.pastOpenOppId}`)
            .send({ closeDate: "" })
            .expect(200);

        expect(cleared.body.closeDate).toBeNull();
    });
});

describe("GET /forecast", () => {
    let dataSource: DataSource;
    const now = new Date();
    let currentMonthKey: string;

    beforeAll(async () => {
        dataSource = createTestDataSource();
        await dataSource.initialize();
        await seedTestFixtures(dataSource, now);
        currentMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    });

    afterAll(async () => {
        await dataSource.destroy();
    });

    it("includes only open opportunities in month buckets", async () => {
        const app = createApp(dataSource);
        const response = await request(app).get("/forecast").expect(200);

        expect(response.body.totals.count).toBe(3);
        expect(response.body.totals.expectedValue).toBe(19000);

        const byKey = Object.fromEntries(response.body.buckets.map((b: { key: string }) => [b.key, b]));
        expect(byKey.past).toMatchObject({ count: 1, expectedValue: 5000 });
        expect(byKey.unassigned).toMatchObject({ count: 1, expectedValue: 4000 });
        expect(byKey[currentMonthKey]).toMatchObject({ count: 1, expectedValue: 10000 });
    });

    it("groups by an opportunity custom field", async () => {
        const app = createApp(dataSource);
        const response = await request(app).get("/forecast").query({ groupBy: "region" }).expect(200);

        const currentMonth = response.body.buckets.find((b: { key: string }) => b.key === currentMonthKey);
        expect(currentMonth.groups).toEqual([{ value: "EMEA", count: 1, expectedValue: 10000 }]);

        const past = response.body.buckets.find((b: { key: string }) => b.key === "past");
        expect(past.groups).toEqual([{ value: "NA", count: 1, expectedValue: 5000 }]);

        const unassigned = response.body.buckets.find((b: { key: string }) => b.key === "unassigned");
        expect(unassigned.groups).toEqual([{ value: "Unspecified", count: 1, expectedValue: 4000 }]);
    });

    it("rejects unknown groupBy fields", async () => {
        const app = createApp(dataSource);
        const response = await request(app).get("/forecast").query({ groupBy: "not-a-field" }).expect(400);

        expect(response.body.error).toMatch(/Unknown opportunity field/);
    });
});
