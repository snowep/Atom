import { getLocalDatabase } from "../src/lib/db/database";

const { sqlite } = getLocalDatabase();
sqlite.close();
process.stdout.write("Local Jianghu database migrations are up to date.\n");
