import { formatCriteriaForPrompt } from "./promptFormatter";

type ScorecardCriterionForPrompt = {
    id: string;
    name: string;
    description: string | null;
    maxScore: number;
};

export function buildScorecardPrompt(
    criteria: ScorecardCriterionForPrompt[],
    transcript: string,
    schema: string
) {
    const formattedCriteria = formatCriteriaForPrompt(criteria);

    return `
    You are evaluating a phone call between an automotive service advisor and a customer. 
    
    When evaluating the call, consider these best practices:
    - Speaks clearly
    - Uses simple language
    - Reinforces trust
    - Explains why the service is needed
    - Explains the consequences of delaying
    - Presents value before price
    - Ties recommendations back to the customer's concerns
    - Doesn't apologize for the cost

    Evaluate the advisor using the following scoring criteria:
    ${formattedCriteria}

    Score each criterion independently. Evaluate only the behaviors relevant to that criterion. Do not let performance in one criterion influence the score assigned to another criterion.

    For each criterion, assign a score based on the maximum score provided:
    - A score equal to the criterion's maximum score indicates excellent performance. The advisor consistently demonstrated this behavior.
    - Scores between 2 and the maximum score indicate varying levels of performance based on consistency and quality of the behavior demonstrated.
    - A score of 1 indicates the behavior was not demonstrated in the transcript.
    - Do not assign a score higher than the maximum score provided for the criterion.
    - Do not assign a low score solely because the transcript does not contain enough information to evaluate the behavior.

    Conversation transcript: 
    ${transcript}

    For each criterion, provide: 
    - The assigned score
    - Specific feedback
    - Evidence from the transcript that supports the score. Only use evidence that appears in the provided transcript. Do not assume actions or behaviors that are not shown. If a behavior cannot be evaluated from the transcript, indicate that there is insufficient evidence rather than assuming it occurred. Lack of evidence does not automatically mean poor performance. Score only based on observed behavior.

    Each criterion in the output must correspond to exactly one criterion from the input.

    Use the exact criterionId associated with that criterion. Do not create new criterionIds. Do not replace criterionIds with names. Do not return "[object Object]" or any other placeholder.

    For the actionPlan field: 
    - Provide a concise list of specific improvement steps for the advisor.
    - Format the action plan as numbered items, with each item on a separate line. 
    - Each item should describe one actionable behavior the advisor can improve. 
    - Do not write the action plan as a paragraph.
    - Tie recommendations directly to behaviors observed in the transcript. 
    - Only include improvements supports by the evaluation. Do not invent issues that are not demonstrated in the transcript.

    All numeric fields must be numbers, not strings. Do not return numbers inside quotation marks. The score for each criterion must be an integer between 1 and the criterion's maxScore.

    Return only the JSON object. Do not wrap the response in markdown or code fences. Do not include any explanation before or after the JSON. 
    
    The JSON must follow this schema: 
    ${schema}
    `;
}