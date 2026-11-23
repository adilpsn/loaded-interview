# Layered input guard instead of a defensive prompt alone

Every Candidate input passes three layers: deterministic code rules (length limits, Job URL page size, stripping text that imitates our delimiters or system messages), then a cheap classifier call that labels the input on-topic, off-topic or injection as structured JSON, then the defensive system prompt on the main call. A defensive prompt alone is brittle against injection; each extra layer costs latency and money, so the self-jailbreak spreadsheet measures every layer on its own and combined to justify keeping it.
