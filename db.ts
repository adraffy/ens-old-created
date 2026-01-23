import { Database } from "bun:sqlite";

export const DB = new Database(`${import.meta.dir}/db.sqlite`, {
	strict: true,
});

export type StateRow = { key: string; value: string };

DB.run(`CREATE TABLE IF NOT EXISTS state (
	key STRING PRIMARY KEY, 
	value STRING
)`);

export type RegistrationRow = {
	tx: Uint8Array;
	blockNumber: number;
	blockTimestamp: number;
	registrationDate: number;
	owner: Uint8Array;
	hash: Uint8Array;
};

DB.run(`CREATE TABLE IF NOT EXISTS regs (
	tx BLOB,
	blockNumber INTEGER,
	blockTimestamp INTEGER,
	registrationDate INTEGER,
	owner BLOB,
	hash BLOB
)`);
