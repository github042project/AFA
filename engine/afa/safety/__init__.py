"""Safety core — wired through every run, not bolted on.

- :mod:`afa.safety.scope`  — allow-list; the agent may reach only the replica.
- :mod:`afa.safety.gate`   — human-approval gate for any step marked ``live``.
- :mod:`afa.safety.audit`  — append-only, ATT&CK-tagged log = the red-team report.
"""
