-- CodeMate NZ — Supabase schema
-- Run this in the Supabase SQL editor before using the application.

-- Enable pgvector extension
create extension if not exists vector;

-- Document chunks table
create table if not exists document_chunks (
  id uuid primary key default gen_random_uuid(),
  content text not null,
  embedding vector(1024),
  document_name text,
  clause_ref text,
  revision_date text,
  page_number int,
  created_at timestamptz default now()
);

-- Index for fast vector similarity search
create index if not exists document_chunks_embedding_idx
  on document_chunks
  using ivfflat (embedding vector_cosine_ops)
  with (lists = 100);

-- Vector similarity search function
create or replace function match_chunks(
  query_embedding vector(1024),
  match_count int default 5
)
returns table (
  id uuid,
  content text,
  document_name text,
  clause_ref text,
  revision_date text,
  similarity float
)
language sql stable
as $$
  select
    id,
    content,
    document_name,
    clause_ref,
    revision_date,
    1 - (embedding <=> query_embedding) as similarity
  from document_chunks
  order by embedding <=> query_embedding
  limit match_count;
$$;

-- Seed a few placeholder chunks for development/testing
insert into document_chunks (content, embedding, document_name, clause_ref, revision_date, page_number)
values
  (
    'B1 Structure: Buildings must be constructed to withstand all reasonably likely combinations of loads, including dead loads, live loads, wind loads, earthquake loads, snow loads, and other relevant loads. Clause B1.3.1 requires that structural members have adequate strength and stability to avoid collapse.',
    array_fill(0.0, array[1024])::vector(1024),
    'NZ Building Code Clause B1 Structure',
    'B1.3.1',
    'Amendment 15 (2019)',
    1
  ),
  (
    'H1 Energy Efficiency: Buildings must be constructed to provide adequate thermal resistance of the building envelope. For Climate Zone 2 (most of the North Island), minimum R-values are: roof R2.9, walls R1.9, underfloor R1.3, windows R0.26. Clause H1/AS1 3.2.',
    array_fill(0.0, array[1024])::vector(1024),
    'NZ Building Code Clause H1 Energy Efficiency',
    'H1/AS1 3.2',
    'Amendment 2 (2021)',
    4
  ),
  (
    'D1 Access Routes: All buildings must have at least one accessible entrance at or near grade level. Stairways serving as the primary means of access must have: treads not less than 250mm going, risers not more than 190mm, and a consistent rise and going throughout. Clause D1/AS1 2.1.',
    array_fill(0.0, array[1024])::vector(1024),
    'NZ Building Code Clause D1 Access Routes',
    'D1/AS1 2.1',
    'Amendment 4 (2018)',
    2
  ),
  (
    'C Protection from Fire: Clause C/AS1 requires that escape routes in residential buildings with more than one storey must be protected against fire for a sufficient period to allow occupants to evacuate. Smoke alarms must be installed in every sleeping room and in corridors or hallways adjacent to sleeping areas.',
    array_fill(0.0, array[1024])::vector(1024),
    'NZ Building Code Clause C Fire',
    'C/AS1 4.3',
    'Amendment 6 (2020)',
    8
  ),
  (
    'E2 External Moisture: The building envelope must be designed and constructed to prevent the penetration of water that could cause undue dampness, or damage to building elements. Clause E2/AS1 specifies cladding systems, flashings, and drainage planes for external walls.',
    array_fill(0.0, array[1024])::vector(1024),
    'NZ Building Code Clause E2 External Moisture',
    'E2/AS1 9.1',
    'Amendment 8 (2022)',
    12
  );
