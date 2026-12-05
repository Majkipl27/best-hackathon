-- PROJECT.md §7: migration 0 enables pgvector before any table uses vector(...).
CREATE EXTENSION IF NOT EXISTS vector;
