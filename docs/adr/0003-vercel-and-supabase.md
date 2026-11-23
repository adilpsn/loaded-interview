# Deployed on Vercel with Supabase (Postgres and pgvector)

The app is deployed publicly so a reviewer can use it from a link, which means the OpenRouter key must be protected by server-side cost and abuse controls. Supabase provides the Postgres store for Sessions and Question History and pgvector for near-duplicate question detection, in place of an embedded local vector store that would not survive serverless deploys. Candidates are identified by an anonymous browser ID rather than a login.
