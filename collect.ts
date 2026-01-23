import { createPublicClient, http, toBytes } from "viem";
import { mainnet } from "viem/chains";
import { DB, type RegistrationRow, type StateRow } from "./db.ts";

// https://etherscan.io/tx/0x4c3fd67575a9254c553d906af0f2c84789502bae5a6723ea3bc345c5dcbf0751
const OLD_REGISTRAR = "0x6090A6e47849629b7245Dfa1Ca21D94cd15878Ef";
const CREATED_AT_BLOCK = 3605331;
const BLOCK_STEP = 10000;

const client = createPublicClient({
	chain: mainnet,
	transport: http(process.env.MAINNET_RPC ?? "https://eth.drpc.org/"),
});

const replaceState = DB.prepare<unknown, StateRow>(
	"REPLACE INTO state (key,value) VALUES($key,$value)",
);
const insertReg = DB.prepare<unknown, RegistrationRow>(
	"INSERT INTO regs (tx,blockNumber,blockTimestamp,registrationDate,owner,hash) VALUES($tx,$blockNumber,$blockTimestamp,$registrationDate,$owner,$hash)",
);

let block0 = CREATED_AT_BLOCK;
restore();
process.once("SIGINT", () => {
	console.log("\nStopping...");
	shutdown();
});
await sync();
shutdown();

function shutdown() {
	DB.close();
	process.exit();
}

function restore() {
	const state = Object.fromEntries(
		DB.query<StateRow, []>("SELECT * FROM state")
			.all()
			.map((x) => [x.key, x.value]),
	);
	if (state.block0) {
		block0 = Math.max(block0, parseInt(state.block0));
	}
	console.log(`Block: ${block0}`);
}

async function sync() {
	console.time("sync");
	while (true) {
		const t0 = Date.now();
		let block1 = Number(await client.getBlockNumber());
		while (block0 < block1) {
			const { logs, nextBlock } = await fetchLogs(
				block0,
				Math.min(block1, block0 + BLOCK_STEP),
			);
			DB.transaction(() => {
				for (const log of logs) {
					if (
						!log.blockTimestamp ||
						!log.args.registrationDate ||
						!log.args.owner ||
						!log.args.hash
					) {
						console.log(log);
						throw new Error("bug");
					}
					insertReg.run({
						tx: toBytes(log.transactionHash),
						blockNumber: Number(log.blockNumber),
						blockTimestamp: Number(log.blockTimestamp),
						registrationDate: Number(log.args.registrationDate),
						owner: toBytes(log.args.owner),
						hash: toBytes(log.args.hash),
					});
				}
				block0 = nextBlock;
				replaceState.run({ key: "block0", value: String(block0) });
			})();
		}
		if (Date.now() - t0 < 1000) break;
	}
	console.timeEnd("sync");
}

async function fetchLogs(block0: number, block1: number) {
	while (true) {
		const count = block1 - block0;
		try {
			const logs = await client.getLogs({
				address: OLD_REGISTRAR,
				event: {
					type: "event",
					name: "HashRegistered",
					inputs: [
						{ type: "bytes32", name: "hash", indexed: true },
						{ type: "address", name: "owner", indexed: true },
						{ type: "uint256", name: "value" },
						{ type: "uint256", name: "registrationDate" },
					],
				},
				fromBlock: BigInt(block0),
				toBlock: BigInt(block1 - 1),
			});
			console.log(
				`getLogs: [${block0}, ${block1}] (${count}) = ${logs.length}`,
			);
			if (logs.length > 100) {
				const last = logs[logs.length - 1]!.blockNumber;
				if (logs[0]!.blockNumber !== last) {
					const i = logs.findLastIndex((x) => x.blockNumber < last);
					logs.splice(i + 1, logs.length - i);
					block1 = Number(last);
				}
			}
			return { logs, nextBlock: block1 };
		} catch (err) {
			if (count > 1) {
				const less = Math.ceil(count / 5);
				console.log(`getLogs: ${count} => ${less} (retry)`);
				block1 = block0 + less - 1;
				continue;
			}
			throw err;
		}
	}
}
