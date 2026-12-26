import { copyFileSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";

/** The part of expo-sqlite the app uses, on Node's own SQLite. */
export const defaultDatabaseDirectory = mkdtempSync(join(tmpdir(), "openpanda-"));
let copies = 0;

class Database {
  private db: DatabaseSync;
  constructor(private path: string) {
    this.db = new DatabaseSync(path);
  }
  getAllSync = (sql: string, params: any[] = []) => this.db.prepare(sql).all(...params);
  getFirstSync = (sql: string, params: any[] = []) => this.db.prepare(sql).get(...params) ?? null;
  runSync = (sql: string, params: any[] = []) => this.db.prepare(sql).run(...params);
  execSync = (sql: string) => this.db.exec(sql);
  closeSync = () => this.db.close();
  serializeSync = () => new Uint8Array(readFileSync(this.path));
  withTransactionSync(run: () => void) {
    this.db.exec("BEGIN");
    try {
      run();
      this.db.exec("COMMIT");
    } catch (e) {
      this.db.exec("ROLLBACK");
      throw e;
    }
  }
  replaceWith(source: Database) {
    this.db.close();
    copyFileSync(source.path, this.path);
    this.db = new DatabaseSync(this.path);
  }
}

export const openDatabaseSync = (name: string, _: object, directory: string) =>
  new Database(join(directory, name));

export function deserializeDatabaseSync(bytes: Uint8Array) {
  const path = join(defaultDatabaseDirectory, `copy-${copies++}.db`);
  writeFileSync(path, bytes);
  return new Database(path);
}

export const backupDatabaseSync = (o: { sourceDatabase: Database; destDatabase: Database }) =>
  o.destDatabase.replaceWith(o.sourceDatabase);

export const deleteDatabaseSync = (name: string, directory: string) =>
  rmSync(join(directory, name));
