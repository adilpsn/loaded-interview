---
status: accepted
---

# Next.js instead of the course-recommended Streamlit

The course recommends Streamlit, but we build on Next.js because two goals need a web frontend: rendering model-generated UI through A2UI (whose official renderers include React but no Python or Streamlit renderer) and a hand-designed interface that Streamlit's fixed widgets cannot deliver. We accept the costs: a second language beyond the course's Python track, A2UI packages still at 0.x, and more architecture to explain at review.

## Consequences

- Whether A2UI is used at all is decided separately, by a spike measuring how often the chosen model produces valid, renderable A2UI.
