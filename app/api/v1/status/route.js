import { Client } from "pg";

export const dynamic = "force-dynamic";

export async function GET() {
  const client = new Client({
    host: process.env.POSTGRES_HOST,
    port: Number(process.env.POSTGRES_PORT),
    user: process.env.POSTGRES_USER,
    password: process.env.POSTGRES_PASSWORD,
    database: process.env.POSTGRES_DB,
  });

  await client.connect();

  try {
    const versionResult = await client.query("SHOW server_version;");
    const maxConnectionsResult = await client.query("SHOW max_connections;");
    const openedConnectionsResult = await client.query(
      "SELECT count(*)::int AS count FROM pg_stat_database WHERE datname = $1;",
      [process.env.POSTGRES_DB],
    );

    return Response.json({
      updated_at: new Date().toISOString(),
      dependencies: {
        database: {
          // No Postgres 19 o `SHOW server_version` inclui o sufixo da
          // distribuição (ex.: "19.0 (Debian ...)"); mantemos só o número.
          version: versionResult.rows[0].server_version.split(" ")[0],
          max_connections: Number(maxConnectionsResult.rows[0].max_connections),
          opened_connections: openedConnectionsResult.rows[0].count,
        },
      },
    });
  } finally {
    await client.end();
  }
}
