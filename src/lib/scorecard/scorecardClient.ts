export async function saveScorecardResult(
    sessionId: string, 
    scorecard: unknown
) {
    const response = await fetch(
        `http://localhost:3000/api/sessions/${sessionId}/scorecard`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify(scorecard),
        }
    );

    if (!response.ok) {
        throw new Error("Failed to save scorecard");
    }

    return response.json();
}