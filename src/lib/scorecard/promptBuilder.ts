export function buildScorecardPrompt(criteria, transcript, schema) {
    return `
    You are evaluating a phone call between an automotive service advisor and a customer. 
    
    When evaluating the call, consider these best practices:
    - Speaks clearly
    - Uses simple language
    - Reinforces trust
    - Explains why the service is needed
    - Explains the consequences of delaying
    - Presents value before price
    - Ties recommendations back to the customer’s concerns
    - Doesn’t apologize for the cost

    Evaluate the advisor using the following scoring criteria:
    ${criteria}

    Score each criterion independently. Evaluate only the behaviors relevant to that criterion. Do not let performance in one criterion influence the score assigned to another criterion.

    For each criterion, assign a score based on the maximum score provided:
    - A score equal to the criterion's maximum score indicates excellent performance. The advisor consistently demonstrated this behavior.
    - Scores between 2 and the maximum score indicate varying levels of performance based on consistency and quality of the behavior demonstrated.
    - A score of 1 indicates poor performance.  The behavior was not demonstrated.
    - Do not assign a score higher than the maximum score provided for the criterion.

    Conversation transcript: 
    ${transcript}

    For each criterion, provide: 
    - The assigned score
    - Specific feedback
    - Evidence from the transcript that supports the score. Only use evidence that appears in the provided transcript. Do not assume actions or behaviors that are not shown. If a behavior cannot be evaluated from the transcript, indicate that there is insufficient evidence rather than assuming it occurred.

    For each evaluated criterion, return the criterionId exactly as provided. Do not modify or generate new criterion IDs.

    Return only the JSON object. Do not wrap the response in markdown or code fences. Do not include any explanation before or after the JSON. 
    
    The JSON must follow this schema: 
    ${schema}
    `;
}