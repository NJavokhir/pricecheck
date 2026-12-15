import { neon } from "@neondatabase/serverless";

let _sql: ReturnType<typeof neon> | null = null;

function client() {
  if (!_sql) {
    const url = process.env.DATABASE_URL;
    if (!url) throw new Error("DATABASE_URL is not set");
    _sql = neon(url);
  }
  return _sql;
}

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

/** Tagged-template query: sql`SELECT ... WHERE id = ${id}` */
export function sql(strings: TemplateStringsArray, ...values: unknown[]): Promise<Row[]> {
  return client()(strings, ...values) as Promise<Row[]>;
}

/** Plain query with $1, $2 placeholders. */
export function query(text: string, params: unknown[] = []): Promise<Row[]> {
  return client().query(text, params) as Promise<Row[]>;
}

export function toVector(v: number[]): string {
  return JSON.stringify(v);
}
