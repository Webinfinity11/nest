import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

const g = globalThis as unknown as { __nestSql?: Sql; __nestSchema?: Promise<void> };

/** Whether a database is configured. Without one the site serves the copy in src/content and the admin panel is read-only. */
export function hasDb(): boolean {
  return Boolean(process.env.DATABASE_URL);
}

/** One pool per process (dev hot reload included), with the tables created on first use. */
export async function db(): Promise<Sql> {
  if (!process.env.DATABASE_URL) throw new Error("DATABASE_URL is not set");
  g.__nestSql ??= postgres(process.env.DATABASE_URL, { max: 5, idle_timeout: 30, onnotice: () => {} });
  const sql = g.__nestSql;
  g.__nestSchema ??= migrate(sql).catch((e) => {
    g.__nestSchema = undefined;
    throw e;
  });
  await g.__nestSchema;
  return sql;
}

async function migrate(sql: Sql) {
  await sql`
    create table if not exists site_content (
      key text primary key,
      data jsonb not null,
      updated_at timestamptz not null default now()
    )`;
  await sql`
    create table if not exists site_draft (
      key text primary key,
      data jsonb not null,
      updated_at timestamptz not null default now()
    )`;
  await sql`
    create table if not exists media (
      id text primary key,
      name text not null,
      mime text not null,
      size integer not null,
      width integer,
      height integer,
      data bytea not null,
      created_at timestamptz not null default now()
    )`;
}
