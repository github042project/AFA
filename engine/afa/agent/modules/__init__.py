"""Registered adversary modules: recon, social_engineering, account_takeover."""

from afa.agent.modules.account_takeover import AccountTakeoverModule
from afa.agent.modules.recon import ReconModule
from afa.agent.modules.social_engineering import SocialEngineeringModule

__all__ = ["AccountTakeoverModule", "ReconModule", "SocialEngineeringModule"]
