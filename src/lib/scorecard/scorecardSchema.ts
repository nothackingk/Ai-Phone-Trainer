export const scorecardSchema = `json
{
    "schemaVersion": "1.0",
    "sessionId": "string",
    "scorecardTemplateId": "string",
    "totalScore": "<sum of all criterion scores>",
    "maxScore": "<sum of all maximum criterion scores>",
    "summary": "string",
    "actionPlan": "string",
    "criteria": [
        {
            "criterionId": "string",
            "name": "string",
            "score": "<assigned score>",
            "maxScore": "<maximum score for this criterion>",
            "feedback": "string",
            "evidence": "string"
        }
    ]
}
`;