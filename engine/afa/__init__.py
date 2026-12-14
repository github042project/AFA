"""AFA — Autonomous Fraud Adversary engine.

An AUTHORIZED adversary-emulation framework. Every capability here operates only
against the bundled mock replica (``afa.replica``) seeded with synthetic data.
There is no real PII, no real telecom integration, and the scope allow-list
(``afa.safety.scope``) blocks any target that is not the configured replica host.
"""

__version__ = "0.1.0"
