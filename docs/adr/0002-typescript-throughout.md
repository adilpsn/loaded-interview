# TypeScript throughout, no Python backend

All LLM calls, guards and evals live in TypeScript inside the Next.js app rather than in a Python (FastAPI) backend, even though the course and Sprint 2 lean Python. One language, one runtime and one deploy keep the whole system explainable end to end, and A2UI ships a TypeScript agent SDK. We give up Python's richer eval tooling and direct reuse in Sprint 2.
