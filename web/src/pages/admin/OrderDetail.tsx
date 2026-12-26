import React, { useState, useEffect, useCallback } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  Calendar,
  Clock,
  MapPin,
  Pill,
  CreditCard,
  FileText,
  AlertCircle,
  ExternalLink,
  Pencil,
  Check,
  X,
} from 'lucide-react';
import { Button } from '../../components/common/Button';
import { AnimatedBackButton } from '../../components/common/AnimatedBackButton';
import { Card } from '../../components/common/Card';
import { OrderStatusBadge } from '../../components/common/Badge';
import { PageLoadingState } from '../../components/common/LoadingSpinner';
import { ReviewOrderModal } from '../../components/orders/ReviewOrderModal';
import { UpdateStatusModal } from '../../components/orders/UpdateStatusModal';
import { PrescriptionViewerModal } from '../../components/orders/PrescriptionViewerModal';
import { api } from '../../services/api';
import { useNotification } from '../../context/NotificationContext';
import type { Order } from '../../types';
import { formatCurrency, formatDate, resolveMediaUrl } from '../../utils/formatters';

export const OrderDetail: React.FC = () => {
  const { orderId } = useParams<{ orderId: string }>();
  const navigate = useNavigate();
  const { success, error } = useNotification();

  const [order, setOrder] = useState<Order | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals
  const [isReviewOpen, setIsReviewOpen] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [isViewerOpen, setIsViewerOpen] = useState(false);
  const [isEditingBilling, setIsEditingBilling] = useState(false);
  const [billingAmount, setBillingAmount] = useState('');
  const [isSavingBilling, setIsSavingBilling] = useState(false);

  const fetchOrder = useCallback(async () => {
    if (!orderId) return;
    setIsLoading(true);
    try {
      const res = await api.getOrder(orderId);
      setOrder(res.order);
    } catch (err: any) {
      error('Failed to load order', err.message);
    } finally {
      setIsLoading(false);
    }
  }, [orderId, error]);

  useEffect(() => {
    fetchOrder();
  }, [fetchOrder]);

  const handleConfirmPayment = async () => {
    if (!order) return;
    try {
      await api.confirmPaymentReceipt(order.order_id);
      success('Payment Receipt Confirmed', `Order #${order.order_id} marked as Paid.`);
      fetchOrder();
    } catch (err: any) {
      error('Payment Confirmation Failed', err.message);
    }
  };

  const startEditingBilling = () => {
    setBillingAmount(String(order?.total_amount ?? 0));
    setIsEditingBilling(true);
  };

  const handleSaveBilling = async () => {
    if (!order) return;
    const amount = Number(billingAmount);
    if (!Number.isFinite(amount) || amount < 0) {
      error('Invalid billing amount', 'Enter a valid amount of zero or more.');
      return;
    }

    setIsSavingBilling(true);
    try {
      const response = await api.updateOrderBilling(order.order_id, amount);
      setOrder(response.order);
      setIsEditingBilling(false);
      success('Billing updated', 'The charged amount has been updated.');
    } catch (err: any) {
      error('Billing update failed', err.message);
    } finally {
      setIsSavingBilling(false);
    }
  };

  if (isLoading) {
    return <PageLoadingState message={`Loading details for Order ${orderId}...`} />;
  }

  if (!order) {
    return (
      <div className="text-center py-12">
        <h3 className="text-lg font-bold text-slate-800">Order Not Found</h3>
        <p className="text-sm text-slate-500 mt-1">Order #{orderId} could not be retrieved.</p>
        <Button variant="secondary" className="mt-4" onClick={() => navigate('/admin/orders')}>
          Back to Orders
        </Button>
      </div>
    );
  }

  const isRejected = order.status === 'rejected';

  return (
    <div className="space-y-6 max-w-6xl mx-auto animate-in fade-in duration-200">
      {/* Top action bar & back button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <AnimatedBackButton to="/admin/orders">Back</AnimatedBackButton>
      </div>

      {/* Main Order Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-6 shadow-2xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xl sm:text-2xl font-extrabold text-slate-900">
              {order.order_id}
            </span>
            <OrderStatusBadge status={order.status} size="md" />
          </div>
          <div className="flex flex-wrap items-center gap-4 mt-2 text-xs text-slate-500">
            <span className="flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5" /> Placed: {formatDate(order.created_at)}
            </span>
            <span className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" /> Updated: {formatDate(order.updated_at)}
            </span>
          </div>
        </div>

        {/* Primary Action Buttons */}
        <div className="flex items-center gap-2 w-full md:w-auto">
          {order.status === 'pending' && (
            <Button
              size="md"
              variant="primary"
              className="w-full md:w-auto"
              onClick={() => setIsReviewOpen(true)}
            >
              Review Prescription
            </Button>
          )}

          {order.status === 'processing' && (
            <Button
              size="md"
              variant="success"
              className="w-full md:w-auto"
              leftIcon={<CreditCard className="w-4 h-4" />}
              onClick={handleConfirmPayment}
            >
              Confirm Payment Receipt
            </Button>
          )}

          <Button
            size="md"
            variant="secondary"
            className="w-full md:w-auto"
            onClick={() => setIsStatusOpen(true)}
          >
            Change Status
          </Button>
        </div>
      </div>

      {/* Rejection Alert Banner (if rejected) */}
      {isRejected && (
        <div className="bg-rose-50 border border-rose-200 rounded-2xl p-5 flex items-start gap-3.5 text-rose-900">
          <AlertCircle className="w-6 h-6 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <h4 className="text-sm font-bold text-rose-950">Prescription Rejected</h4>
            <p className="text-xs text-rose-800 mt-1 leading-relaxed">
              <span className="font-semibold">Reason provided:</span>{' '}
              {order.rejection_reason || 'No specific reason specified by clinical reviewer.'}
            </p>
          </div>
          <Button
            size="sm"
            variant="secondary"
            onClick={() => setIsReviewOpen(true)}
            className="shrink-0"
          >
            Re-evaluate
          </Button>
        </div>
      )}

      {/* 2-Column Details Grid */}
      <div className="grid grid-cols-1 gap-6">
        {/* Left Column: Medication, Address & Prescription Image */}
        <div className="space-y-6">
          {/* Medication Specs */}
          <Card title="Prescription & Medication Information">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-4 border-b border-slate-100">
              <div>
                <span className="text-xs text-slate-400 font-medium">Medication</span>
                <p className="text-sm font-bold text-slate-900 mt-0.5">
                  {order.medication_name || 'Prescription Upload'}
                </p>
              </div>

              <div>
                <span className="text-xs text-slate-400 font-medium">Dosage Form</span>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">
                  {order.dosage_form || 'Unspecified'}
                </p>
              </div>

              <div>
                <span className="text-xs text-slate-400 font-medium">Prescribed Quantity</span>
                <p className="text-sm font-semibold text-slate-800 mt-0.5">
                  {order.quantity} unit(s)
                </p>
              </div>
            </div>

            {/* Delivery Address */}
            <div className="pt-4 flex items-start gap-3">
              <MapPin className="w-5 h-5 text-pharmacy-600 shrink-0 mt-0.5" />
              <div>
                <span className="text-xs text-slate-400 font-medium">Delivery Destination</span>
                <p className="text-sm font-medium text-slate-800 mt-0.5 leading-relaxed">
                  {order.delivery_address || 'Patient specified pickup / No address recorded'}
                </p>
              </div>
            </div>

            <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <div>
                <span className="text-xs font-medium text-slate-400">Charged billing</span>
                {isEditingBilling ? (
                  <div className="mt-1 flex items-center gap-2">
                    <span className="text-sm font-semibold text-slate-600">₦</span>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      value={billingAmount}
                      onChange={(event) => setBillingAmount(event.target.value)}
                      aria-label="Charged billing amount"
                      className="w-40 rounded-lg border border-slate-200 px-3 py-2 text-sm font-semibold text-slate-800 outline-none focus:border-pharmacy-500 focus:ring-2 focus:ring-pharmacy-100"
                    />
                  </div>
                ) : (
                  <p className="mt-0.5 text-xl font-extrabold text-pharmacy-700">{formatCurrency(order.total_amount)}</p>
                )}
              </div>
              {isEditingBilling ? (
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="ghost" disabled={isSavingBilling} leftIcon={<X className="h-3.5 w-3.5" />} onClick={() => setIsEditingBilling(false)}>Cancel</Button>
                  <Button size="sm" variant="primary" isLoading={isSavingBilling} leftIcon={<Check className="h-3.5 w-3.5" />} onClick={() => void handleSaveBilling()}>Save billing</Button>
                </div>
              ) : (
                <Button size="sm" variant="outline" leftIcon={<Pencil className="h-3.5 w-3.5" />} onClick={startEditingBilling}>Edit billing</Button>
              )}
            </div>

            {order.status === 'processing' && (
              <div className="mt-4 border-t border-slate-100 pt-4">
                <Button size="md" variant="success" className="w-full sm:w-auto" onClick={handleConfirmPayment}>
                  Confirm Payment Receipt
                </Button>
                <p className="mt-1.5 text-[11px] text-slate-500">Marks status as PAID after pharmacy bank reconciliation.</p>
              </div>
            )}
          </Card>

          {/* Prescription Document Preview Card */}
          <Card
            title="Prescription Document / Photo"
            subtitle="Uploaded by patient during mobile check-in"
            headerAction={
              order.prescription_image ? (
                <Button
                  size="sm"
                  variant="outline"
                  leftIcon={<ExternalLink className="w-3.5 h-3.5" />}
                  onClick={() => setIsViewerOpen(true)}
                >
                  Expand Document
                </Button>
              ) : null
            }
          >
            {order.prescription_image ? (
              <div
                onClick={() => setIsViewerOpen(true)}
                className="group relative bg-slate-950 rounded-xl overflow-hidden cursor-pointer max-h-96 flex items-center justify-center p-3"
              >
                <img
                  src={resolveMediaUrl(order.prescription_image)}
                  alt="Prescription Document"
                  className="max-h-80 w-auto object-contain rounded transition-transform group-hover:scale-105"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (!target.src.includes(':8000') && order.prescription_image) {
                      target.src = `http://localhost:8000/${order.prescription_image.replace(/^\//, '')}`;
                    }
                  }}
                />
                <div className="absolute inset-0 bg-slate-900/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center text-white font-medium text-sm gap-2">
                  <FileText className="w-5 h-5" />
                  <span>Click to Zoom & Rotate</span>
                </div>
              </div>
            ) : (
              <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200">
                <Pill className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-sm font-semibold text-slate-700">No Physical File Attached</p>
                <p className="text-xs text-slate-500 mt-0.5">
                  This order was submitted directly using the medication name input.
                </p>
              </div>
            )}
          </Card>
        </div>

      </div>

      {/* Review Modal */}
      <ReviewOrderModal
        order={order}
        isOpen={isReviewOpen}
        onClose={() => setIsReviewOpen(false)}
        onSuccess={fetchOrder}
      />

      {/* Status Modal */}
      <UpdateStatusModal
        order={order}
        isOpen={isStatusOpen}
        onClose={() => setIsStatusOpen(false)}
        onSuccess={fetchOrder}
      />

      {/* Prescription Viewer */}
      <PrescriptionViewerModal
        isOpen={isViewerOpen}
        onClose={() => setIsViewerOpen(false)}
        imageUrl={order.prescription_image}
        orderId={order.order_id}
        medicationName={order.medication_name}
        patientName={order.user_name}
      />
    </div>
  );
};
