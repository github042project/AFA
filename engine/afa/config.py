"""Runtime configuration, loaded from environment / .env."""

from __future__ import annotations

from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_prefix="AFA_", env_file=".env", extra="ignore")

    llm_provider: str = "none"  # "none" | "anthropic"
    llm_model: str = "claude-opus-4-8"
    replica_base_url: str = "http://localhost:8001"
    extra_allowed_hosts: str = ""
    audit_dir: str = "./audit"

    @property
    def extra_hosts(self) -> list[str]:
        return [h.strip() for h in self.extra_allowed_hosts.split(",") if h.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
