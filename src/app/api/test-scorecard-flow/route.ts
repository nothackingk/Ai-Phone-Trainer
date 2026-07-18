import { evaluateTranscript } from "@/lib/scorecard/aiEvaluator";
import { saveScorecardResult } from "@/lib/scorecard/scorecardClient";
import { getActiveScorecardTemplate } from "@/lib/scorecard/scorecardService";

export async function GET() {
    try {
        //THIS IS A LOW-SCORING TEST TRANSCRIPT. Score 12/25. 
        // const transcript = `
        // CUSTOMER: Hi, my car has been making a strange noise.

        // ADVISOR: Can I get your name? 

        // CUSTOMER: John.

        // ADVISOR: What kind of noise are you hearing? 

        // CUSTOMER: Sounds like metal grating.

        // ADVISOR: Okay... 
        // `;



        //THIS IS A HIGH-SCORING TEST TRANSCRIPT. Score 24/25. Might be handing out 5s too easily? 
        // const transcript = `
        // CUSTOMER: Hi, my car has been making a strange noise.

        // ADVISOR: Hi thanks for calling JB Import. My name is Danielle. I'm sorry you're dealing with that. Can I get your name? 

        // CUSTOMER: My name is John.

        // ADVISOR: Thank you John. What year, make, and model is your vehicle?

        // CUSTOMER: It's a 2017 Toyota Camry. 

        // ADVISOR: When did you first notice the noise, and can you describe it to me? 

        // CUSTOMER: I started hearing it yesterday. It sounds like metal grating. 

        // ADVISOR: Thank you John. I recommend you bring it in so we can inspect it properly. Our technicians will identify the cause and make sure there isn't a safety concern. Would you like to schedule a time to come in?
        // `;



        // THIS IS A RUDE ADVISOR TEST TRANSCRIPT. Score 11/25. AI did not confuse rude with incompetent. Correctly evaluated that the advisor asked some investigative questions, but not enough. Evaluated interaction to be terse and brusque.
        // const transcript = `
        // CUSTOMER: Hi, my car has been making a strange noise.

        // ADVISOR: Name?

        // CUSTOMER: My name is John.

        // ADVISOR: What's your vehicle's year, make, and model?

        // CUSTOMER: It's a 2017 Toyota Camry. 

        // ADVISOR: You want to come in tomorrow? 

        // CUSTOMER: I don't have time tomorrow.

        // ADVISOR: Then when do you have time?

        // CUSTOMER: Um. Hang on, let me look at my calendar.

        // ADVISOR: Look, give us a call back when you know when you want to schedule. 
        // `;



        // THIS IS A FRIENDLY, BUT INCOMPETENT TEST TRANSCRIPT. Score 9/25. The AI was able to evaluate the friendly-casual tone the advisor used, which lacked professionalism. There was no resolution, no investigative questions, and no value building. 
        const transcript = `
        CUSTOMER: Hi, my car has been making a strange noise.

        ADVISOR: Hi! Thanks for calling JB Import! My name is Sammy! How are you doing today?

        CUSTOMER: Good, thanks. How are you?

        ADVISOR: I'm great, thanks for asking. We're having some perfect weather today. Anyways, you said your car has been making a strange noise? 
        
        CUSTOMER: Yes.
        
        ADVISOR: Awh, I'm really sorry to hear that. That sucks. Can I get your name, sir?

        CUSTOMER: It's John. 

        ADVISOR: Well, I hope it's nothing too serious...

        CUSTOMER: Yes, I hope so too. 

        ADVISOR: Anyway, have a great day! 
        `;


        // Test session used for scorecard flow validation
        // This session had no existing scorecard results
        const sessionId = "cmrlroevo0000gssmdzz2mqz7";

        const template = await getActiveScorecardTemplate();

        if(!template) {
            return Response.json(
                { error: "No active scorecard template found"},
                { status: 404 }
            );
        }
        
        const result = await evaluateTranscript(
            transcript,
            template
        );

        const saved = await saveScorecardResult(
            sessionId,
            {
                ...result,
                sessionId,
                scorecardTemplateId: template.id
            }
        );

        return Response.json(saved);
    }

    catch (error) {
        console.error(error);

        return Response.json(
            {
                error: "Scorecard flow failed",
                details: String(error)
            },
            { status: 500 }
        );
    }
}