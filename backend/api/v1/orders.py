from __future__ import annotations

import logging
from typing import Annotated

from fastapi import (
    APIRouter,
    Depends,
    File,
    Form,
    HTTPException,
    Query,
    Request,
    UploadFile,
)
from slowapi import Limiter
from slowapi.util import get_remote_address
from sqlalchemy.ext.asyncio import AsyncSession

from backend.api.deps import require_admin, require_authenticated
from backend.core.database import get_db
from backend.model.order import OrderStatus
from backend.model.user import User
from backend.schema.order import (
    OrderResponse,
    OrderSummary,
    ReviewDecision,
    ReviewOrderRequest,
    UpdateOrderBillingRequest,
    UpdateOrderStatusRequest,
)
from backend.services.email import (
    is_email_configured,
    send_order_completed_email,
    send_order_created_email,
)
from backend.services.order import OrderService
from backend.services.notification import NotificationService
from backend.services.file_upload import FileUploadService

logger = logging.getLogger(__name__)

limiter = Limiter(key_func=get_remote_address)
_order_service = OrderService()
_notification_service = NotificationService()
_file_upload = FileUploadService()

router = APIRouter(prefix="/orders", tags=["orders"])


async def _order_summary(order) -> OrderSummary:
    image_url = await _file_upload.resolve_image_url(order.prescription_image)
    return OrderSummary.from_order(order, prescription_image=image_url)


async def _order_summaries(orders) -> list[OrderSummary]:
    image_urls = await _file_upload.resolve_image_urls(
        [order.prescription_image for order in orders]
    )
    return [
        OrderSummary.from_order(order, prescription_image=image_url)
        for order, image_url in zip(orders, image_urls)
    ]


# ── Endpoints ────────────────────────────────────────────────────────────────

@router.post("/create", response_model=OrderResponse, status_code=201)
@limiter.limit("10/minute")
async def create_order(
    request: Request,
    db: Annotated[AsyncSession, Depends(get_db)],
    dosage_form: str | None = Form(None),
    medicine_name: str | None = Form(None),
    uploaded_image: UploadFile | None = File(None),
    quantity: int = Form(1),
    delivery_address: str | None = Form(None),
    current_user: User = Depends(require_authenticated),
) -> OrderResponse:
    new_order = await _order_service.create_order(
        db=db,
        current_user=current_user,
        dosage_form=dosage_form,
        medicine_name=medicine_name,
        uploaded_image=uploaded_image,
        quantity=quantity,
        delivery_address=delivery_address,
    )
    # Build the response while the committed ORM instance is still available.
    # A later rollback after a notification failure can expire ORM attributes,
    # causing a 500 even though the order was already saved successfully.
    created_response = OrderResponse(
        order_id=new_order.order_id,
        user_id=new_order.user_id,
        dosage_form=new_order.dosage_form,
        medication_name=new_order.medication_name,
        prescription_image=await _file_upload.resolve_image_url(new_order.prescription_image),
        delivery_address=new_order.delivery_address,
        status=new_order.status,
        created_at=new_order.created_at,
        updated_at=new_order.updated_at,
        message="Order created successfully",
    )
    if is_email_configured():
        try:
            await send_order_created_email(
                email=current_user.email,
                username=current_user.username,
                order_id=new_order.order_id,
                medication_name=new_order.medication_name,
                quantity=new_order.quantity,
            )
        except Exception:
            logger.exception(
                "Order created but confirmation email failed for order_id=%s",
                new_order.order_id,
            )
    else:
        logger.warning("Order created without email notification; SMTP is not configured")
    try:
        await _notification_service.notify_admins_new_order(
            db,
            order_id=new_order.order_id,
            customer_name=current_user.username,
            medication_name=new_order.medication_name,
        )
    except Exception:
        await db.rollback()
        logger.exception("Order created but admin notification could not be saved for order_id=%s", new_order.order_id)
    return created_response


@router.get("/my-orders", response_model=dict)
async def get_my_orders(
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_authenticated),
) -> dict:
    orders, total = await _order_service.list_for_user(db, current_user.id, skip=skip, limit=limit)
    return {
        "user_id": current_user.id,
        "total_orders": total,
        "pending_orders": await _order_service.count_pending_for_user(db, current_user.id),
        "orders": await _order_summaries(orders),
    }


@router.patch("/update-quantity/{order_id}", response_model=dict)
async def update_order_quantity(
    order_id: str,
    quantity: int = Query(..., ge=1, le=99),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_authenticated),
) -> dict:
    old_qty, new_qty = await _order_service.update_quantity(db, order_id, quantity, current_user.id)
    return {
        "success": True,
        "message": "Quantity updated successfully.",
        "order_id": order_id,
        "old_quantity": old_qty,
        "new_quantity": new_qty,
    }


@router.delete("/delete/{order_id}", response_model=dict)
async def delete_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_authenticated),
) -> dict:
    deleted_id, deleted_name = await _order_service.delete_order(db, order_id, current_user)
    return {
        "success": True,
        "message": "Order deleted successfully.",
        "order_id": deleted_id,
        "medication_name": deleted_name,
    }


@router.post("/delete/{order_id}", response_model=dict)
async def delete_order_via_post(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_authenticated),
) -> dict:
    """Backward-compatible POST alias for :func:`delete_order`."""
    return await delete_order(order_id=order_id, db=db, current_user=current_user)


@router.get("/user/{user_id}", response_model=dict)
async def get_user_orders(
    user_id: int,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=20, ge=1, le=50),
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_authenticated),
) -> dict:
    if current_user.id != user_id and not getattr(current_user, "is_admin", False):
        raise HTTPException(status_code=403, detail="Not authorized to view these orders.")

    orders, total = await _order_service.list_for_user(db, user_id, skip=skip, limit=limit)
    return {
        "user_id": user_id,
        "total_orders": total,
        "orders": await _order_summaries(orders),
    }


@router.get("/all", response_model=dict)
async def get_all_orders(
    status_filter: str | None = Query(default=None, alias="status"),
    search: str | None = Query(default=None, min_length=1),
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=200),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
) -> dict:
    orders, total = await _order_service.list_all_admin(
        db,
        status=status_filter,
        search=search,
        skip=skip,
        limit=limit,
    )
    return {
        "total_orders": total,
        "orders": await _order_summaries(orders),
    }


@router.get("/{order_id}", response_model=dict)
async def get_order(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_authenticated),
) -> dict:
    order = await _order_service.get_by_order_id(
        db,
        order_id,
        requesting_user=current_user,
        require_owner_or_admin=True,
    )
    return {"order": await _order_summary(order)}


@router.patch("/{order_id}/review", response_model=dict)
async def review_order(
    order_id: str,
    payload: ReviewOrderRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
) -> dict:
    order = await _order_service.review_status(db, order_id, payload)
    action = "accepted" if payload.decision == ReviewDecision.ACCEPT else "rejected"
    return {
        "success": True,
        "message": f"Order {action} successfully.",
        "order": await _order_summary(order),
    }


@router.patch("/{order_id}/billing", response_model=dict)
async def update_order_billing(
    order_id: str,
    payload: UpdateOrderBillingRequest,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
) -> dict:
    order = await _order_service.update_billing(db, order_id, payload.total_amount)
    return {
        "success": True,
        "message": "Order billing updated successfully.",
        "order": await _order_summary(order),
    }


@router.post("/{order_id}/confirm-payment", response_model=dict)
async def confirm_payment(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    current_user: User = Depends(require_authenticated),
) -> dict:
    order = await _order_service.confirm_payment_by_user(db, order_id, current_user.id)
    logger.info(
        "Payment confirmed by user %s for order %s — status → PROCESSING",
        current_user.id, order_id,
    )
    return {
        "success": True,
        "message": "Payment confirmation received. Your order is now being processed.",
        "order_id": order.order_id,
        "status": order.status.value,
    }


@router.post("/{order_id}/confirm-payment-receipt", response_model=dict)
async def confirm_payment_receipt(
    order_id: str,
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
) -> dict:
    order = await _order_service.confirm_payment_receipt_by_admin(db, order_id)
    logger.info(
        "Payment receipt confirmed by admin for order %s — status → PAID",
        order_id,
    )
    return {
        "success": True,
        "message": "Payment receipt confirmed. Order marked as paid.",
        "order": await _order_summary(order),
    }


@router.patch("/{order_id}/status", response_model=dict)
async def update_order_status_admin(
    order_id: str,
    payload: UpdateOrderStatusRequest | None = None,
    status: str | None = Query(default=None),
    db: AsyncSession = Depends(get_db),
    _: User = Depends(require_admin),
) -> dict:
    requested_status = payload.status.value if payload is not None else status
    if requested_status is None:
        raise HTTPException(status_code=422, detail="A status value is required.")
    old_status, order = await _order_service.update_status_by_admin(db, order_id, requested_status)
    if old_status != OrderStatus.COMPLETED and order.status == OrderStatus.COMPLETED:
        if order.owner and order.owner.email and is_email_configured():
            try:
                await send_order_completed_email(
                    email=order.owner.email,
                    username=order.owner.username,
                    order_id=order.order_id,
                    medication_name=order.medication_name,
                )
            except Exception:
                logger.exception(
                    "Order completed but notification email failed for order_id=%s",
                    order.order_id,
                )
        else:
            logger.warning("Order completed without email notification for order_id=%s", order.order_id)
    logger.info(
        "Order status updated by admin for order %s — status: %s → %s",
        order_id, old_status, order.status.value,
    )
    return {
        "success": True,
        "message": f"Order status updated successfully to '{order.status.value}'.",
        "order": await _order_summary(order),
    }
