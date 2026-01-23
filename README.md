# ens-old-created

Creation dates for [old](https://etherscan.io/address/0x6090A6e47849629b7245Dfa1Ca21D94cd15878Ef) ENS registrations.

* `bun collect.ts` — index old registrar contract
    * [`db.ts`](./db.ts) &rarr; [`db.sqlite`](./db.sqlite)
* `bun export.ts` — produce JSON output
    * [`db.json`](./output//db.json)  ([row type](./export.ts#L14-L22))
    * [`created.json`](./output/created.json) — `labelhash` &rarr; `blockTimestamp`
    * [`unknown.txt`](./output/unknown.txt) — unknown `labelhash`

### Setup

* `bun i`

### Resources

* [Label Database](https://github.com/adraffy/ens-labels/)
* [Labelhash⁻¹](https://adraffy.github.io/ens-labels/demo.html)
* [Brute-force Labelhash Preimage](https://raffy.antistupid.com/eth/ens-brute.html)
* [Old Registrar Lookup](https://raffy.antistupid.com/eth/ens-old.html)
