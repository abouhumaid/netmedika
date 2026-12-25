"""Wallet funding and order payment endpoints."""

from __future__ import annotations

import logging
import secrets
from decimal import Decimal, ROUND_HALF_UP

import httpx
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from backend.api.deps import get_current_user
from backend.core.database import get_db
from backend.core.settings import settings
from backend.model.order import Order, OrderStatus
from backend.model.user import User
from backend.model.wallet import Wallet, WalletTransaction
from backend.schema.wallet import WalletFundingRequest, WalletFundingVerificationRequest

router = APIRouter(prefix="/wallet", tags=["Wallet"])
logger = logging.getLogger(__name__)
PAYSTACK_API = "https://api.paystack.co"


def _naira(kobo: int) -> float:
    return float(Decimal(kobo) / Decimal(100))


def _kobo(naira: Decimal | float) -> int:
    return int((Decimal(str(naira)) * 100).quantize(Decimal("1"), rounding=ROUND_HALF_UP))


def _paystack_headers() -> dict[str, str]:
    secret = settings.paystack_secret_key.get_secret_value().strip()
    if not secret:
        raise HTTPException(status_code=503, detail="Wallet funding is not configured yet.")
    return {"Authorization": f"Bearer {secret}", "Content-Type": "application/json"}


async def _get_or_create_wallet(db: AsyncSession, user_id: int, *, lock: bool = False) -> Wallet:
    statement = select(Wallet).where(Wallet.user_id == user_id)
    if lock:
        statement = statement.with_for_update()
    wallet = (await db.execute(statement)).scalar_one_or_none()
    if wallet is not None:
        return wallet

    wallet = Wallet(user_id=user_id, balance_kobo=0)
    db.add(wallet)
    try:
        await db.commit()
        await db.refresh(wallet)
        if lock:
            wallet = (await db.execute(select(Wallet).where(Wallet.id == wallet.id).with_for_update())).scalar_one()
        return wallet
    except Exception:
        await db.rollback()
        wallet = (await db.execute(select(Wallet).where(Wallet.user_id == user_id))).scalar_one_or_none()
        if wallet is None:
            raise
        return wallet


@router.get("")
async def get_wallet(
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    wallet = await _get_or_create_wallet(db, current_user.id)
    transactions = (await db.execute(
        select(WalletTransaction)
        .where(WalletTransaction.wallet_id == wallet.id)
        .order_by(WalletTransaction.id.desc())
        .limit(20)
    )).scalars().all()
    return {
        "balance": _naira(wallet.balance_kobo),
        "currency": "NGN",
        "transactions": [
            {
                "id": str(item.id),
                "direction": item.direction,
                "amount": _naira(item.amount_kobo),
                "description": item.description,
                "created_at": item.created_at,
            }
            for item in transactions
        ],
    }


@router.post("/fund/initialize")
async def initialize_wallet_funding(
    payload: WalletFundingRequest,
    current_user: User = Depends(get_current_user),
) -> dict:
    headers = _paystack_headers()
    reference = f"NM{secrets.token_hex(16)}"
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.post(
                f"{PAYSTACK_API}/transaction/initialize",
                headers=headers,
                json={
                    "email": current_user.email,
                    "amount": _kobo(payload.amount),
                    "currency": "NGN",
                    "reference": reference,
                    "callback_url": f"{settings.web_app_url.rstrip('/')}/",
                    "metadata": {"user_id": current_user.id, "purpose": "wallet_funding"},
                },
            )
            response.raise_for_status()
            data = response.json().get("data", {})
    except httpx.HTTPError:
        logger.exception("Paystack wallet funding initialization failed for user_id=%s", current_user.id)
        raise HTTPException(status_code=502, detail="Could not start wallet funding with Paystack.") from None

    if not data.get("authorization_url") or data.get("reference") != reference:
        raise HTTPException(status_code=502, detail="Paystack returned an invalid funding session.")
    return {"authorization_url": data["authorization_url"], "reference": reference}


@router.post("/fund/verify")
async def verify_wallet_funding(
    payload: WalletFundingVerificationRequest,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            response = await client.get(
                f"{PAYSTACK_API}/transaction/verify/{payload.reference}",
                headers=_paystack_headers(),
            )
            response.raise_for_status()
            data = response.json().get("data", {})
    except httpx.HTTPError:
        logger.exception("Paystack wallet funding verification failed for reference=%s", payload.reference)
        raise HTTPException(status_code=502, detail="Could not verify this Paystack payment.") from None

    metadata = data.get("metadata") or {}
    try:
        metadata_user_id = int(metadata.get("user_id", -1))
    except (TypeError, ValueError):
        metadata_user_id = -1
    amount_kobo = data.get("amount")
    if (
        data.get("status") != "success"
        or data.get("reference") != payload.reference
        or data.get("currency") != "NGN"
        or metadata_user_id != current_user.id
        or not isinstance(amount_kobo, int)
        or amount_kobo < 10_000
    ):
        raise HTTPException(status_code=400, detail="Paystack has not confirmed a valid wallet payment.")

    wallet = await _get_or_create_wallet(db, current_user.id, lock=True)
    existing = (await db.execute(
        select(WalletTransaction).where(WalletTransaction.reference == payload.reference)
    )).scalar_one_or_none()
    if existing is None:
        wallet.balance_kobo += amount_kobo
        db.add(WalletTransaction(
            wallet_id=wallet.id,
            direction="credit",
            amount_kobo=amount_kobo,
            reference=payload.reference,
            description="Wallet funding via Paystack",
        ))
        await db.commit()
        await db.refresh(wallet)
    return {"amount": _naira(amount_kobo), "balance": _naira(wallet.balance_kobo)}


@router.post("/pay-order/{order_id}")
async def pay_order_with_wallet(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(get_current_user),
) -> dict:
    order = (await db.execute(
        select(Order).where(Order.order_id == order_id, Order.user_id == current_user.id).with_for_update()
    )).scalar_one_or_none()
    if order is None:
        raise HTTPException(status_code=404, detail="Order not found.")

    wallet = await _get_or_create_wallet(db, current_user.id, lock=True)
    reference = f"wallet-order:{order.order_id}"
    existing = (await db.execute(
        select(WalletTransaction).where(WalletTransaction.reference == reference)
    )).scalar_one_or_none()
    if existing is not None and order.status == OrderStatus.PAID:
        return {"message": "This order has already been paid from your wallet.", "balance": _naira(wallet.balance_kobo)}
    if order.status != OrderStatus.VERIFIED:
        raise HTTPException(status_code=400, detail="Only pharmacy-approved orders can be paid.")

    amount_kobo = _kobo(order.total_amount or 0)
    if amount_kobo <= 0:
        raise HTTPException(status_code=400, detail="The pharmacy has not set a payable amount for this order yet.")
    if wallet.balance_kobo < amount_kobo:
        raise HTTPException(status_code=400, detail="Your wallet balance is too low. Add funds to continue.")

    wallet.balance_kobo -= amount_kobo
    order.status = OrderStatus.PAID
    db.add(WalletTransaction(
        wallet_id=wallet.id,
        direction="debit",
        amount_kobo=amount_kobo,
        reference=reference,
        description=f"Payment for order {order.order_id}",
    ))
    await db.commit()
    await db.refresh(wallet)
    return {"message": "Order paid successfully from your wallet.", "balance": _naira(wallet.balance_kobo)}
