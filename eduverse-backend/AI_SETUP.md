# Connect the real AI teacher (free option, phone friendly)

You need two free things: a Google AI Studio API key and a Cloudflare account.

1. Open aistudio.google.com, sign in, press "Get API key", copy the key. Keep it private.
2. Open dash.cloudflare.com, create a free account. Go to Workers & Pages > Create > Worker. Name it `nexora-ai`.
3. Press "Edit code", delete the sample, paste everything from `ai-worker.js`, press Deploy.
4. In the Worker: Settings > Variables and Secrets > Add. Type: Secret. Name: `GEMINI_API_KEY`. Value: your key. Save and deploy.
5. Copy the Worker URL (looks like https://nexora-ai.YOURNAME.workers.dev).
6. In GitHub, edit `nexora-config.js` in the main repo: set `window.NEXORA_AI = "that URL";` and commit.
7. Open NEXORA > Study Helper. The "DEMO MODE" label becomes "AI connected".

Safety built in: the key is never in the website; only requests from ashik-mangalan.github.io are accepted;
messages are limited in length; 20 requests per minute per user; the teacher is told to stay on school topics.
Free tiers have daily limits. If the AI stops answering, the quota may be used up for the day.
Note: written but not tested against the live service. If an answer fails, tell Claude the error text.

Update (v127): ai-worker.js now finds a working Gemini model by itself and reports the real error. If you deployed an older copy, paste the new ai-worker.js into the Worker again and press Deploy.
