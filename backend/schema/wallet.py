"""Wallet API request schemas."""

from decimal import Decimal

from pydantic import BaseModel, Field


class WalletFundingRequest(BaseModel):
    amount: Decimal = Field(..., ge=100, le=1_000_000, decimal_places=2)


class WalletFundingVerificationRequest(BaseModel):
    reference: str = Field(..., min_length=8, max_length=100)
