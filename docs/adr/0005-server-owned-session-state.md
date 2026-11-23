# The server owns the conversation, the client never sends roles

Sessions and their turns are stored in Supabase, and the server rebuilds the messages array (system, user, assistant) for every call. The client sends only the Candidate's latest answer. Keeping history in the browser would be simpler, but it lets anyone forge an assistant turn and steer the model, which defeats the input guard.
