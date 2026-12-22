import { connect, seed } from "./db.js";
const db = await connect();
try {
  await seed(
    db,
    ["ADMIN", "SERGEY", "REGINA"].map((x) => process.env[x + "_PASSWORD"]),
  );
} finally {
  await db.close();
}
