# Quantelligence Q95 · Public CPU testnet

**Online experimental network. No monetary value.** Anyone can try to append a test block to the same history. A single operator sequences submissions. This pilot has no token allocations, transfers, withdrawals, mainnet conversion, persistent wallet or ASIC support. The operator can stop or reset it. Availability depends on shared free hosting quotas.

[Download Q95 for Windows, Linux or macOS](https://github.com/addmorddwssd/quantelligence/archive/refs/heads/mining-q95.zip) · [Live history and current tip](https://cfouzxvxxnescntwyoeh.supabase.co/functions/v1/q95-testnet?start=0)

## Start / Inicio

Extract the ZIP. Use Python 3.10+ and cryptography installed in the same interpreter. On Windows, if needed, run `py -3 -m pip install cryptography`. Review the source. Double-click **Q95.cmd** to start a single CPU mining session. No administrator privileges, passwords or deposits required. Stop with Ctrl+C.

En Windows extrae el ZIP y abre **Q95.cmd**. Cada ejecución intenta añadir un bloque de prueba y termina. Busca el mensaje ACEPTADO y el informe Q95 en Downloads. Si aparece SIN CONFIRMAR, comprueba el historial antes de repetir. No introduzcas claves ni envíes dinero.

On Linux or macOS use `python3 -I -B miner.py`. Add `--check` to validate the history without mining. On Windows the check command is `py -3 -I -B miner.py --check`.

## Protocol

The client validates the chain from a fixed genesis, uses one CPU process and submits at most six attempts with a two-minute mining budget plus network time. Every run creates a temporary Ed25519 key. Public keys, nonces, signatures, block hashes and acceptance times are public. The hosting provider can see network metadata. No secret keys are transmitted. No background service runs.

The coordinator accepts at most one block per height, with a 15-second minimum interval after the first block and a 10,000-block test limit. A signed ASCII message binds the network, height, parent, temporary public key and nonce. SHA-256 must start with five hexadecimal zeroes. The server verifies signatures and work. A database uniqueness constraint settles races. Independent checks detect invalid records but cannot prevent operator censorship or history replacement.

For review, index.ts is the public gateway and schema.sql defines storage. Only miner.py and the optional Windows launcher are needed to participate. Never run the database schema as part of mining.
