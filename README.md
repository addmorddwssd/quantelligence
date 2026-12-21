# Quantelligence Q94 · CPU mining pilot

**Experimental software. Test units have no economic value.** Each run starts a fresh, independent chain. There is no public mainnet, pool, exchange, persistent balance or conversion to a future coin. This pilot does not accept deposits or use existing wallets.

## Start in Windows

Download the [pilot ZIP](https://github.com/addmorddwssd/quantelligence/archive/refs/heads/mining-q94.zip) and extract it. Use Python 3.10+ with the cryptography package. If the package is missing, install it in the same interpreter with `py -3 -m pip install cryptography`. Review the source and double-click **Q94.cmd**. No administrator account is required.

The default mode uses one CPU process to mine six blocks locally, checks their links and proof of work, writes a JSON history under your home folder in Quantelligence-Q94 and stops. It opens no listener and uses no ASIC. Stop early with Ctrl+C. Keys exist only during the run. Keep history files private if you do not want to share test addresses and timestamps.

## Command line

From the extracted folder, use Python 3 with cryptography installed. On Windows substitute `py -3` for `python3`.

| Command | Purpose |
| --- | --- |
| `python3 -I -B mine.py` | Mine a local session |
| `python3 -I -B mine.py check PATH.json` | Check a six-block pilot history relative to its own genesis |
| `python3 -I -B mine.py test` | Exercise both peers over loopback and reject modified history |
| `python3 -I -B mine.py host` | Start one temporary session on a trusted private LAN |
| `python3 -I -B mine.py join` | Join from a second computer using the private invitation |

The optional LAN prompts are in Spanish. The host chooses a private IPv4 address if prompted. Copy the full IP/code invitation privately to the second computer within five minutes. Never post it in issues. The session uses TCP 33990 and authenticates messages with the shared code. History is unencrypted. Do not expose the port to the internet. Use only with a trusted participant.

Peers take turns mining three blocks each and exchange four signed test payments. Compare the final SHA256 on both machines. This is a scheduled exercise, not open competition or distributed consensus. Verification checks the submitted history internally and cannot establish that it belongs to a global chain.

## Español

Extrae el ZIP y abre **Q94.cmd** para minar seis bloques de prueba en tu PC. Si falta la dependencia, consulta la instalación de arriba. Para dos equipos de confianza en la misma red, ejecuta el modo host en uno y join en el otro. Cada sesión empieza de cero. Las unidades no se pueden cobrar ni transferir fuera del ensayo. No envíes contraseñas, claves, invitaciones ni archivos de cartera.
