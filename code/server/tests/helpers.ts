import "reflect-metadata";
import { DataSource } from "typeorm";
import { Lead } from "../src/entity/Lead";
import { CustomField } from "../src/entity/CustomField";
import { Stage } from "../src/entity/Stage";
import { Opportunity } from "../src/entity/Opportunity";
import { AppSetting } from "../src/entity/AppSetting";

export function createTestDataSource() {
    return new DataSource({
        type: "sqlite",
        database: ":memory:",
        synchronize: true,
        entities: [Lead, CustomField, Stage, Opportunity, AppSetting],
    });
}

export function toIsoDate(date: Date): string {
    return date.toISOString().slice(0, 10);
}

export function addMonths(date: Date, months: number): Date {
    return new Date(date.getFullYear(), date.getMonth() + months, 15);
}

export interface TestFixtures {
    leadId: number;
    pendingStageId: number;
    wonStageId: number;
    pastOpenOppId: number;
    currentOpenOppId: number;
    unassignedOpenOppId: number;
    wonOppId: number;
}

export async function seedTestFixtures(dataSource: DataSource, now = new Date()): Promise<TestFixtures> {
    await dataSource.manager.getRepository(AppSetting).save([
        Object.assign(new AppSetting(), { key: "minimumOpportunityValue", value: "1000" }),
        Object.assign(new AppSetting(), { key: "wonStageLikelihood", value: "1.0" }),
        Object.assign(new AppSetting(), { key: "lostStageLikelihood", value: "0.0" }),
    ]);

    await dataSource.manager.getRepository(CustomField).save(
        Object.assign(new CustomField(), { name: "region", label: "Region", entity: "opportunity", type: "text" })
    );

    const pendingStage = await dataSource.manager.getRepository(Stage).save(
        Object.assign(new Stage(), { name: "Negotiation", status: "pending", conversionLikelihood: 0.5, order: 1 })
    );
    const wonStage = await dataSource.manager.getRepository(Stage).save(
        Object.assign(new Stage(), { name: "Deal Signed", status: "won", conversionLikelihood: 1.0, order: 2 })
    );

    const lead = await dataSource.manager.getRepository(Lead).save(
        Object.assign(new Lead(), {
            firstName: "Test",
            lastName: "Lead",
            age: 30,
            phoneNumber: "555-0001",
            customFields: {},
        })
    );

    const pastOpen = await dataSource.manager.getRepository(Opportunity).save(
        Object.assign(new Opportunity(), {
            lead,
            stage: pendingStage,
            name: "Past open deal",
            value: 10000,
            expectedValue: 5000,
            closeDate: toIsoDate(addMonths(now, -1)),
            customFields: { region: "NA" },
        })
    );

    const currentOpen = await dataSource.manager.getRepository(Opportunity).save(
        Object.assign(new Opportunity(), {
            lead,
            stage: pendingStage,
            name: "Current month deal",
            value: 20000,
            expectedValue: 10000,
            closeDate: toIsoDate(addMonths(now, 0)),
            customFields: { region: "EMEA" },
        })
    );

    const unassignedOpen = await dataSource.manager.getRepository(Opportunity).save(
        Object.assign(new Opportunity(), {
            lead,
            stage: pendingStage,
            name: "No close date deal",
            value: 8000,
            expectedValue: 4000,
            closeDate: null,
            customFields: {},
        })
    );

    const wonOpp = await dataSource.manager.getRepository(Opportunity).save(
        Object.assign(new Opportunity(), {
            lead,
            stage: wonStage,
            name: "Won deal",
            value: 50000,
            expectedValue: 50000,
            closeDate: toIsoDate(addMonths(now, 0)),
            customFields: { region: "APAC" },
        })
    );

    return {
        leadId: lead.id,
        pendingStageId: pendingStage.id,
        wonStageId: wonStage.id,
        pastOpenOppId: pastOpen.id,
        currentOpenOppId: currentOpen.id,
        unassignedOpenOppId: unassignedOpen.id,
        wonOppId: wonOpp.id,
    };
}
