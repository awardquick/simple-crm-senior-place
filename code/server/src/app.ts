import { DataSource } from "typeorm";
import { Lead } from "./entity/Lead";
import { CustomField } from "./entity/CustomField";
import { Stage } from "./entity/Stage";
import { Opportunity } from "./entity/Opportunity";
import { AppSetting } from "./entity/AppSetting";
import { buildForecastReport } from "./forecast";
import express from "express";

export function createApp(dataSource: DataSource) {
    const app = express();
    app.use(express.json());

    app.get("/settings", async (req, res) => {
        const settings = await dataSource.manager.getRepository(AppSetting).find();
        res.json(settings);
    });

    app.put("/settings/:key", async (req, res) => {
        const setting = await dataSource.manager.getRepository(AppSetting).findOne({ where: { key: req.params.key } });
        if (!setting) {
            const created = new AppSetting();
            created.key = req.params.key;
            created.value = req.body.value;
            await dataSource.manager.getRepository(AppSetting).save(created);
            res.json(created);
            return;
        }
        setting.value = req.body.value;
        await dataSource.manager.getRepository(AppSetting).save(setting);

        if (setting.key === "wonStageLikelihood" || setting.key === "lostStageLikelihood") {
            const status = setting.key === "wonStageLikelihood" ? "won" : "lost";
            const newLikelihood = parseFloat(setting.value);
            const stagesRepo = dataSource.manager.getRepository(Stage);
            const oppsRepo = dataSource.manager.getRepository(Opportunity);
            const stages = await stagesRepo.find({ where: { status } });
            for (const stage of stages) {
                const stageOpps = await oppsRepo.find({ where: { stage: { id: stage.id } } });
                stage.expectedValue = stageOpps.reduce((sum, opp) => sum + opp.value * newLikelihood, 0);
                await stagesRepo.save(stage);
            }
        }

        res.json(setting);
    });

    app.get("/custom-fields", async (req, res) => {
        const fields = await dataSource.manager.getRepository(CustomField).find();
        res.json(fields);
    });

    app.post("/custom-fields", async (req, res) => {
        const field = new CustomField();
        field.name = req.body.name;
        field.label = req.body.label;
        if (req.body.entity) field.entity = req.body.entity;
        if (req.body.type) field.type = req.body.type;
        try {
            await dataSource.manager.getRepository(CustomField).save(field);
            res.json(field);
        } catch (error) {
            res.status(400).json({ error: "Field name already exists" });
        }
    });

    app.delete("/custom-fields/:id", async (req, res) => {
        await dataSource.manager.getRepository(CustomField).delete(req.params.id);
        res.json({ success: true });
    });

    app.get("/leads", async (req, res) => {
        const leads = await dataSource.manager.getRepository(Lead).find();
        res.json(leads);
    });

    app.post("/leads", async (req, res) => {
        const lead = new Lead();
        lead.firstName = req.body.firstName;
        lead.lastName = req.body.lastName;
        lead.age = req.body.age;
        lead.phoneNumber = req.body.phoneNumber;
        lead.customFields = req.body.customFields || {};
        await dataSource.manager.getRepository(Lead).save(lead);
        res.json(lead);
    });

    app.put("/leads/:id", async (req, res) => {
        const lead = await dataSource.manager.getRepository(Lead).findOne({ where: { id: parseInt(req.params.id) } });
        lead.firstName = req.body.firstName;
        lead.lastName = req.body.lastName;
        lead.age = req.body.age;
        lead.phoneNumber = req.body.phoneNumber;
        lead.customFields = req.body.customFields || {};
        await dataSource.manager.getRepository(Lead).save(lead);
        res.json(lead);
    });

    app.get("/stages", async (req, res) => {
        const stages = await dataSource.manager.getRepository(Stage).find({ order: { order: "ASC" } });
        res.json(stages);
    });

    app.post("/stages", async (req, res) => {
        const stage = new Stage();
        stage.name = req.body.name;
        stage.status = req.body.status;
        stage.conversionLikelihood = req.body.conversionLikelihood;
        const maxOrder = await dataSource.manager
            .getRepository(Stage)
            .createQueryBuilder("stage")
            .select("MAX(stage.order)", "max")
            .getRawOne();
        stage.order = (maxOrder.max || 0) + 1;
        await dataSource.manager.getRepository(Stage).save(stage);
        res.json(stage);
    });

    app.put("/stages/:id", async (req, res) => {
        const stage = await dataSource.manager.getRepository(Stage).findOne({ where: { id: parseInt(req.params.id) } });
        stage.name = req.body.name;
        stage.status = req.body.status;
        stage.conversionLikelihood = req.body.conversionLikelihood;
        if (req.body.order !== undefined) stage.order = req.body.order;
        await dataSource.manager.getRepository(Stage).save(stage);
        res.json(stage);
    });

    app.delete("/stages/:id", async (req, res) => {
        await dataSource.manager.getRepository(Stage).delete(req.params.id);
        res.json({ success: true });
    });

    app.get("/opportunities", async (req, res) => {
        const opportunities = await dataSource.manager.getRepository(Opportunity).find();
        res.json(opportunities);
    });

    app.post("/opportunities", async (req, res) => {
        const settings = await dataSource.manager.getRepository(AppSetting).find();
        const minValue = parseFloat(settings.find(s => s.key === "minimumOpportunityValue")?.value ?? "0");
        const wonLikelihood = parseFloat(settings.find(s => s.key === "wonStageLikelihood")?.value ?? "1");
        const lostLikelihood = parseFloat(settings.find(s => s.key === "lostStageLikelihood")?.value ?? "0");

        if (req.body.value < minValue) {
            res.status(400).json({ error: `Value must be at least ${minValue}` });
            return;
        }

        const opp = new Opportunity();
        opp.lead = await dataSource.manager.getRepository(Lead).findOne({ where: { id: req.body.leadId } });
        opp.stage = await dataSource.manager.getRepository(Stage).findOne({ where: { id: req.body.stageId } });
        opp.value = req.body.value;
        opp.name = req.body.name;
        opp.customFields = req.body.customFields || {};
        if (req.body.closeDate !== undefined) opp.closeDate = req.body.closeDate || null;
        const likelihood =
            opp.stage.status === "won" ? wonLikelihood : opp.stage.status === "lost" ? lostLikelihood : opp.stage.conversionLikelihood;
        opp.expectedValue = opp.value * likelihood;
        await dataSource.manager.getRepository(Opportunity).save(opp);

        opp.stage.expectedValue = (opp.stage.expectedValue || 0) + opp.expectedValue;
        await dataSource.manager.getRepository(Stage).save(opp.stage);

        res.json(opp);
    });

    app.put("/opportunities/:id", async (req, res) => {
        const settings = await dataSource.manager.getRepository(AppSetting).find();
        const minValue = parseFloat(settings.find(s => s.key === "minimumOpportunityValue")?.value ?? "0");
        const wonLikelihood = parseFloat(settings.find(s => s.key === "wonStageLikelihood")?.value ?? "1");
        const lostLikelihood = parseFloat(settings.find(s => s.key === "lostStageLikelihood")?.value ?? "0");

        const opp = await dataSource.manager.getRepository(Opportunity).findOne({ where: { id: parseInt(req.params.id) } });
        const oldExpectedValue = opp.expectedValue || 0;
        const oldStage = opp.stage;
        if (req.body.stageId) opp.stage = await dataSource.manager.getRepository(Stage).findOne({ where: { id: req.body.stageId } });
        if (req.body.value !== undefined) {
            if (req.body.value < minValue) {
                res.status(400).json({ error: `Value must be at least ${minValue}` });
                return;
            }
            opp.value = req.body.value;
        }
        if (req.body.name !== undefined) opp.name = req.body.name;
        if (req.body.customFields) opp.customFields = req.body.customFields;
        if (req.body.closeDate !== undefined) opp.closeDate = req.body.closeDate || null;
        const likelihood =
            opp.stage.status === "won" ? wonLikelihood : opp.stage.status === "lost" ? lostLikelihood : opp.stage.conversionLikelihood;
        opp.expectedValue = opp.value * likelihood;
        await dataSource.manager.getRepository(Opportunity).save(opp);

        if (oldStage.id !== opp.stage.id) {
            oldStage.expectedValue = (oldStage.expectedValue || 0) - oldExpectedValue;
            await dataSource.manager.getRepository(Stage).save(oldStage);
            opp.stage.expectedValue = (opp.stage.expectedValue || 0) + opp.expectedValue;
            await dataSource.manager.getRepository(Stage).save(opp.stage);
        } else {
            opp.stage.expectedValue = (opp.stage.expectedValue || 0) - oldExpectedValue + opp.expectedValue;
            await dataSource.manager.getRepository(Stage).save(opp.stage);
        }

        res.json(opp);
    });

    app.delete("/opportunities/:id", async (req, res) => {
        const opp = await dataSource.manager.getRepository(Opportunity).findOne({ where: { id: parseInt(req.params.id) } });
        if (opp) {
            opp.stage.expectedValue = (opp.stage.expectedValue || 0) - (opp.expectedValue || 0);
            await dataSource.manager.getRepository(Stage).save(opp.stage);
            await dataSource.manager.getRepository(Opportunity).delete(req.params.id);
        }
        res.json({ success: true });
    });

    app.get("/pipeline", async (req, res) => {
        const stages = await dataSource.manager.getRepository(Stage).find({ order: { order: "ASC" } });
        const opportunities = await dataSource.manager.getRepository(Opportunity).find();

        let totalValue = 0;
        let expectedValue = 0;

        const byStage = stages.map(stage => {
            const stageOpps = opportunities.filter(opp => opp.stage.id === stage.id);
            const stageTotal = stageOpps.reduce((sum, opp) => sum + opp.value, 0);
            const stageExpected = stageOpps.reduce((sum, opp) => sum + (opp.expectedValue ?? 0), 0);

            totalValue += stageTotal;
            expectedValue += stageExpected;

            return {
                stage,
                count: stageOpps.length,
                totalValue: stageTotal,
                expectedValue: stageExpected,
            };
        });

        res.json({ totalValue, expectedValue, byStage });
    });

    app.get("/forecast", async (req, res) => {
        const opportunities = await dataSource.manager.getRepository(Opportunity).find();
        const openOpportunities = opportunities.filter(opp => opp.stage.status === "pending");

        let groupBy: string | undefined;
        if (req.query.groupBy) {
            const fieldName = String(req.query.groupBy);
            const field = await dataSource.manager
                .getRepository(CustomField)
                .findOne({ where: { name: fieldName, entity: "opportunity" } });
            if (!field) {
                res.status(400).json({ error: `Unknown opportunity field: ${fieldName}` });
                return;
            }
            groupBy = fieldName;
        }

        res.json(buildForecastReport(openOpportunities, { groupBy }));
    });

    return app;
}
