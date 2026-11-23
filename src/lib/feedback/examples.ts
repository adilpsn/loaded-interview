import type { AnswerFeedback } from "./schema";

export type FewShotExample = {
  targetRole: { title: string; seniority: "junior" | "mid" | "senior" };
  question: string;
  answer: string;
  feedback: AnswerFeedback;
};

export const FEW_SHOT_EXAMPLES: FewShotExample[] = [
  {
    targetRole: { title: "Software Engineer", seniority: "mid" },
    question: "Tell me about a time you found and fixed a security issue.",
    answer:
      "While adding a CSV export to our admin dashboard, I noticed the existing invoice download endpoint took an invoice ID from the URL and never checked that it belonged to the logged-in customer. Nobody had flagged it and it was not my ticket, but I owned exports for that quarter so I treated it as mine. I confirmed it in staging by downloading another test account's invoice, then told my lead and our security contact the same day rather than fixing it quietly. I wrote the fix as an ownership check in a shared middleware, so all 14 routes that loaded customer resources by ID got it, not just this one, and added an integration test that tries cross-account access on each route. We shipped it within 24 hours, the access logs showed no evidence of past exploitation, and the middleware is now required in our route template.",
    feedback: {
      questionType: "behavioural",
      overallScore: 5,
      star: {
        situation: { level: "strong", note: "Concrete context: an unchecked invoice ID on a customer-facing endpoint." },
        task: { level: "strong", note: "Clear ownership, explicitly taken on although it was not assigned." },
        action: { level: "strong", note: "Specific, owned steps: reproduced, escalated, fixed at the shared layer, added tests." },
        result: { level: "strong", note: "Quantified (14 routes, 24 hours) with a lasting process change." },
      },
      rubric: null,
      strengths: [
        "Fixed the class of bug in shared middleware instead of patching one route.",
        "Escalated promptly and checked logs for past exploitation.",
        "Result is concrete and includes a lasting change to the route template.",
      ],
      improvements: [
        "Briefly mention how you prioritised this against your planned export work.",
      ],
      summary:
        "An excellent, fully owned STAR answer with a quantified result and a systemic fix; only the trade-off with planned work is left implicit.",
    },
  },
  {
    targetRole: { title: "Data Scientist", seniority: "mid" },
    question: "Tell me about a time you had to explain a technical result to a non-technical audience.",
    answer:
      "I had to present the results of a churn model to the marketing team. They didn't really understand the technical side so I tried to keep it simple and avoid jargon. I used some charts and explained what the model was doing at a high level. I think it went well overall and they seemed to understand it better by the end.",
    feedback: {
      questionType: "behavioural",
      overallScore: 2,
      star: {
        situation: { level: "weak", note: "A churn model presentation to marketing, but no stakes or context." },
        task: { level: "missing", note: "What the audience needed to decide or do is never stated." },
        action: { level: "weak", note: "\"Kept it simple\" and \"used some charts\" are generic; no specific technique." },
        result: { level: "weak", note: "\"I think it went well\" is unverified; no decision or outcome is named." },
      },
      rubric: null,
      strengths: ["Picks a relevant situation and recognises the need to avoid jargon."],
      improvements: [
        "State what the audience had to decide, so the task is clear.",
        "Describe one concrete technique, such as translating model scores into expected customers saved.",
        "End with an observable outcome, like the campaign they launched or a metric that moved.",
      ],
      summary:
        "The story is relevant but vague throughout, with no clear task and an unverified result, so key STAR parts are weak or missing.",
    },
  },
  {
    targetRole: { title: "Backend Engineer", seniority: "mid" },
    question: "How would you rate-limit a public API?",
    answer:
      "I would use a token bucket algorithm. Each API key gets a bucket with a maximum number of tokens, and tokens are refilled at a fixed rate. Every request takes a token, and if the bucket is empty the API returns 429 Too Many Requests. I'd store the counters in Redis so that all the API servers share the same limits. You can also return headers like X-RateLimit-Remaining so clients know how many requests they have left. Another option is a fixed window counter, which is simpler but allows bursts at the window boundary.",
    feedback: {
      questionType: "technical",
      overallScore: 3,
      star: null,
      rubric: [
        { criterion: "correctness", score: 4, note: "Token bucket, 429 and the fixed-window boundary burst are all described accurately." },
        { criterion: "depth", score: 2, note: "No atomicity of the Redis update, no behaviour when Redis is down, no per-endpoint or per-tenant limits." },
        { criterion: "clarity", score: 4, note: "Logical order from algorithm to storage to client signalling." },
        { criterion: "role_relevance", score: 3, note: "Reasonable for mid-level but stays at textbook level for a production API." },
      ],
      strengths: [
        "Chooses a sound algorithm and explains it correctly.",
        "Recognises that limits must be shared across servers.",
      ],
      improvements: [
        "Explain how to make the Redis check-and-decrement atomic, for example with a Lua script.",
        "Say whether you fail open or closed if Redis is unavailable, and why.",
        "Mention Retry-After and how limits differ by plan or endpoint.",
      ],
      summary:
        "Correct and clear but generic: the core algorithm is right, while the production concerns a mid-level engineer should raise are missing.",
    },
  },
];
