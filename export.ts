import { keccak256, stringToBytes, toHex } from "viem";
import { DB, type StateRow, type RegistrationRow } from "./db.ts";

console.time("hash");
const hashMap = new Map<string, string>();
for (const label of await Bun.file(
	`${import.meta.dir}/ens-labels/labels.json`,
).json()) {
	const hash = keccak256(stringToBytes(label));
	hashMap.set(hash, label);
}
console.timeEnd("hash");

type Entry = [
	tx: string,
	blockNumber: number,
	blockTimestamp: number,
	registrationDate: number,
	owner: string,
	hash: string,
	label?: string,
];

console.time("build");
const block0 = DB.query<StateRow, [string]>(
	"SELECT value FROM state WHERE key = ?",
).get("block0")!.value;
const indexed = DB.query("SELECT count(tx) FROM regs").values()![0]![0];
const unknown: string[] = [];
const first = new Set();
const entries: Entry[] = [];
for (const reg of DB.query<RegistrationRow, []>(
	"SELECT * FROM regs",
).iterate()) {
	const hash = toHex(reg.hash);
	if (first.has(hash)) continue;
	first.add(hash);
	const label = hashMap.get(hash);
	const entry: Entry = [
		toHex(reg.tx),
		reg.blockNumber,
		reg.blockTimestamp,
		reg.registrationDate,
		toHex(reg.owner),
		hash,
	];
	if (label) {
		entry.push(label);
	} else {
		unknown.push(hash);
	}
	entries.push(entry);
}
console.timeEnd("build");

console.log({
	block0,
	labels: hashMap.size,
	indexed,
	unique: first.size,
	unknown: unknown.length,
});

const outDir = `${import.meta.dir}/output`;

// write database
await Bun.file(`${outDir}/db.json`).write(
	JSON.stringify(entries, null, "\t"),
);

// write labelhash => blockTimestamp
await Bun.file(`${outDir}/created.json`).write(
	JSON.stringify(Object.fromEntries(entries.map(x => [x[5], x[2]])), null, "\t"),
);

// write unknown labelhashes
await Bun.file(`${outDir}/unknown.txt`).write(
	unknown.map((x) => `${x}\n`).join(""),
);

// 202501023
// {
//   block0: 24299821,
//   labels: 3394123,
//   indexed: 285286,
//   unique: 274098,
//   unknown: 96454,
// }
