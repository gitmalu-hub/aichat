const sleep = (ms) => new Promise(resolve => setTimeout(resolve, ms));

async function getGeminiResponseSimulated(content, mockResponses) {
    const modelsToTry = [
        "gemini-flash-latest",
        "gemini-2.0-flash",
        "gemini-pro"
    ];
    let lastError;

    for (const modelName of modelsToTry) {
        let attempts = 0;
        while (attempts < 2) {
            try {
                attempts++;
                console.log(`[TEST] Attempt ${attempts} for ${modelName}`);

                // Simulating the API Call
                const response = mockResponses[modelName][attempts - 1];
                if (response.error) {
                    throw new Error(response.error);
                }

                console.log(`[TEST] Success with ${modelName}`);
                return { model: modelName, data: response.data };

            } catch (err) {
                lastError = err;
                const errorMsg = err.message || "";
                console.error(`[TEST] ${modelName} attempt ${attempts} failed:`, errorMsg);

                if (errorMsg.includes('429') || errorMsg.toLowerCase().includes('quota')) {
                    if (attempts < 2) {
                        console.log(`[TEST] Rate limit hit. Retrying model ${modelName} in 100ms...`);
                        await sleep(100);
                        continue;
                    }
                }
                break;
            }
        }
    }

    console.error('[TEST] FATAL: All models failed.');
    throw lastError;
}

const mockScenario = {
    "gemini-flash-latest": [{ error: "429 Too Many Requests" }, { error: "429 Rate Limit" }],
    "gemini-2.0-flash": [{ error: "429 Quota Exceeded" }, { data: "Success Data" }],
    "gemini-pro": [{ data: "Should not reach here" }]
};

getGeminiResponseSimulated("test", mockScenario)
    .then(res => console.log("Final Result:", res))
    .catch(err => console.error("Final Error:", err.message));
