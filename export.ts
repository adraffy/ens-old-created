import { keccak256, stringToBytes, toHex } from "viem";
import { DB, type StateRow, type RegRow } from "./db.ts";

console.time("hash");
const hashMap = new Map<string, string>();
for (const label of await Bun.file(
	`${import.meta.dir}/ens-labels/labels.json`,
).json()) {
	const hash = keccak256(stringToBytes(label));
	hashMap.set(hash, label);
}
console.timeEnd("hash");

type Entry = {
	tx: string;
	block: number;
	time: number;
	owner: string;
	hash: string;
	label?: string;
};

console.time("build");
const block0 = DB.query<StateRow, [string]>(
	"SELECT value FROM state WHERE key = ?",
).get("block0")!.value;
const indexed = DB.query("SELECT count(tx) FROM regs").values()![0]![0];
let unknown = 0;
const first = new Set();
const entries: Entry[] = [];
for (const reg of DB.query<RegRow, []>("SELECT * FROM regs").iterate()) {
	const hash = toHex(reg.hash);
	if (first.has(hash)) continue;
	first.add(hash);
	const label = hashMap.get(hash);
	const entry: Entry = {
		tx: toHex(reg.tx),
		block: reg.block,
		time: reg.time,
		owner: toHex(reg.owner),
		hash,
		label,
	};
	if (!label) ++unknown;
	entries.push(entry);
}
console.timeEnd("build");

console.log({
	block0,
	labels: hashMap.size,
	indexed,
	unique: first.size,
	unknown,
});

const outDir = `${import.meta.dir}/output`;

// write database
await Bun.file(`${outDir}/created.json`).write(
	JSON.stringify(entries, null, "\t"),
);

// write unknown hashes
await Bun.file(`${outDir}/unknown.txt`).write(
	entries.flatMap((x) => (x.label ? [] : `${x.hash}\n`)).join(""),
);

// 202501022
// {
//   block0: 24291567,
//   labels: 3394123,
//   indexed: 285286,
//   unique: 274098,
//   unknown: 96454,
// }
