import { Database } from "bun:sqlite";

export const DB = new Database(`${import.meta.dir}/db.sqlite`, {
	strict: true,
});

export type StateRow = { key: string; value: string };

DB.run(`CREATE TABLE IF NOT EXISTS state (
	key STRING PRIMARY KEY, 
	value STRING
)`);

export type RegRow = {
	tx: Uint8Array;
	block: number;
	time: number;
	owner: Uint8Array;
	hash: Uint8Array;
};

DB.run(`CREATE TABLE IF NOT EXISTS regs (
	tx BLOB,
	block INTEGER,
	time INTEGER,
	owner BLOB,
	hash BLOB
)`);
