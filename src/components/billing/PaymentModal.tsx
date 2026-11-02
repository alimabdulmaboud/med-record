"use client";

import React, { useState, useEffect, useMemo } from 'react';
import {
  X,
  CheckCircle2,
  AlertCircle,
  CreditCard,
  Banknote,
  QrCode,
  Smartphone,
  ExternalLink,
  Receipt,
  Loader2,
  Copy,
  Check,
  ShieldCheck,
  Percent,
} from 'lucide-react';
import {
  Invoice,
  PaymentMethod,
  PaymentTransaction,
} from '@/lib/billing/types';
import {
  roundToTwo,
  validatePaymentSplit,
  calculatePaymentStatus,
} from '@/lib/billing/payment-service';
import {
  applyPaymentToInvoice,
  getBillingRepository,
} from '@/lib/billing/paymob-service';

export interface PaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice?: Invoice | null;
  patientName?: string;
  patientId?: string;
  clinicId?: string;
  defaultAmount?: number;
  onPaymentSuccess?: (
    transaction: PaymentTransaction,
    updatedInvoice: Invoice
  ) => void;
}

interface PaymentOption {
  id: PaymentMethod;
  name: string;
  englishName: string;
  icon: React.ReactNode;
  badge?: string;
  description: string;
}

export function PaymentModal({
  isOpen,
  onClose,
  invoice: propInvoice,
  patientName = 'المريض',
  patientId = 'pat-default',
  clinicId = 'clinic-1',
  defaultAmount,
  onPaymentSuccess,
}: PaymentModalProps) {
  // Current active invoice, synthesized if not provided directly
  const [activeInvoice, setActiveInvoice] = useState<Invoice>(() => {
    if (propInvoice) return propInvoice;
    const now = new Date().toISOString();
    return {
      id: `inv-temp-${Date.now()}`,
      clinic_id: clinicId,
      patient_id: patientId,
      invoice_number: `INV-${Date.now().toString().slice(-6)}`,
      subtotal: defaultAmount || 500,
      discount: 0,
      tax: 0,
      total: defaultAmount || 500,
      paid_amount: 0,
      status: 'unpaid',
      currency: 'EGP',
      created_at: now,
      updated_at: now,
    };
  });

  useEffect(() => {
    if (propInvoice) {
      setActiveInvoice(propInvoice);
    }
  }, [propInvoice]);

  const invoiceTotal = activeInvoice.total;
  const currentPaid = activeInvoice.paid_amount;
  const remainingDue = Math.max(0, roundToTwo(invoiceTotal - currentPaid));

  // Form State
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethod>('cash');
  const [enteredAmount, setEnteredAmount] = useState<string>(
    String(remainingDue > 0 ? remainingDue : 0)
  );
  const [notes, setNotes] = useState<string>('');
  const [valuMonths, setValuMonths] = useState<number>(6);
  const [isCopied, setIsCopied] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [successInfo, setSuccessInfo] = useState<{
    transaction: PaymentTransaction;
    updatedInvoice: Invoice;
  } | null>(null);

  // Sync remaining due to enteredAmount when invoice changes
  useEffect(() => {
    if (isOpen) {
      setEnteredAmount(String(remainingDue > 0 ? remainingDue : 0));
      setErrorMessage(null);
      setSuccessInfo(null);
      setIsSubmitting(false);
    }
  }, [isOpen, remainingDue]);

  // Handle ESC key press
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && isOpen && !isSubmitting) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSubmitting, onClose]);

  // Real-time payment split validation
  const paymentValidation = useMemo(() => {
    const num = parseFloat(enteredAmount);
    if (isNaN(num)) {
      return {
        isValid: false,
        remaining: remainingDue,
        error: 'يرجى إدخال مبلغ صحيح',
      };
    }
    return validatePaymentSplit(invoiceTotal, currentPaid, num);
  }, [invoiceTotal, currentPaid, enteredAmount, remainingDue]);

  const numericEntered = parseFloat(enteredAmount) || 0;

  // Available Payment Methods
  const paymentOptions: PaymentOption[] = [
    {
      id: 'cash',
      name: 'نقدًا',
      englishName: 'Cash',
      icon: <Banknote className="w-5 h-5 text-emerald-600" />,
      description: 'سداد نقدي مباشر في خزينة الاستقبال',
    },
    {
      id: 'card',
      name: 'بطاقة بنكية / فيزا',
      englishName: 'Credit Card (POS)',
      icon: <CreditCard className="w-5 h-5 text-blue-600" />,
      description: 'ماكينة نقاط البيع POS بالاستقبال',
    },
    {
      id: 'paymob',
      name: 'بوابة Paymob',
      englishName: 'Paymob Gateway',
      icon: <ExternalLink className="w-5 h-5 text-indigo-600" />,
      badge: 'دفع أونلاين',
      description: 'رابط دفع أونلاين للبطاقات والمحافظ عبر Paymob',
    },
    {
      id: 'fawry',
      name: 'كود فوري',
      englishName: 'Fawry Reference',
      icon: <QrCode className="w-5 h-5 text-amber-600" />,
      badge: 'كود سداد',
      description: 'رمز دفع فوري صالح لدى أكثر من 160 ألف نقطة بيع',
    },
    {
      id: 'valu',
      name: 'تقسيط ڤاليو (valU)',
      englishName: 'valU Installments',
      icon: <Percent className="w-5 h-5 text-rose-600" />,
      badge: 'تقسيط',
      description: 'برامج تقسيط بدون فوائد أو مقدم حتى 12 شهراً',
    },
    {
      id: 'instapay',
      name: 'تحويل إنستاباي',
      englishName: 'InstaPay Transfer',
      icon: <Smartphone className="w-5 h-5 text-teal-600" />,
      badge: 'تحويل فوري',
      description: 'تحويل بنكي لحظي لحساب العيادة عبر IPA',
    },
    {
      id: 'vodafone_cash',
      name: 'فودافون كاش ومحافظ',
      englishName: 'Vodafone Cash & Wallets',
      icon: <Smartphone className="w-5 h-5 text-red-600" />,
      badge: 'محفظة',
      description: 'سداد فوري عبر محفظة فودافون كاش والمحافظ الذكية',
    },
  ];

  // Quick Amount Selectors
  const handleQuickAmount = (type: 'full' | 'half') => {
    if (type === 'full') {
      setEnteredAmount(String(remainingDue));
    } else if (type === 'half') {
      setEnteredAmount(String(roundToTwo(remainingDue / 2)));
    }
  };

  // Mock static codes for gateway demonstration
  const fawryCode = '982411753';
  const instapayAddress = 'bseha-clinic@instapay';
  const vodafoneCashNumber = '01099887766';

  const handleCopy = (text: string) => {
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text);
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2500);
    }
  };

  // Handle Payment Submission
  const handleSubmitPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!paymentValidation.isValid) {
      setErrorMessage(paymentValidation.error || 'المبلغ المدخل غير صالح');
      return;
    }

    setIsSubmitting(true);

    try {
      // Simulate real-time gateway communication latency
      await new Promise((resolve) => setTimeout(resolve, 400));

      const repo = getBillingRepository();
      const gatewayRef =
        selectedMethod === 'paymob'
          ? `pm-online-${Date.now()}`
          : selectedMethod === 'fawry'
          ? `fawry-${fawryCode}`
          : selectedMethod === 'valu'
          ? `valu-${Date.now()}-${valuMonths}m`
          : selectedMethod === 'instapay'
          ? `insta-${Date.now()}`
          : null;

      const result = applyPaymentToInvoice(activeInvoice, numericEntered, {
        method: selectedMethod,
        gatewayReference: gatewayRef || undefined,
        recordedBy: 'reception-desk',
        notes: notes.trim() || undefined,
      });

      await repo.saveInvoice(result.updatedInvoice);
      await repo.saveTransaction(result.transaction);
      await repo.logAudit(result.auditEntry);

      setActiveInvoice(result.updatedInvoice);
      setSuccessInfo({
        transaction: result.transaction,
        updatedInvoice: result.updatedInvoice,
      });

      onPaymentSuccess?.(result.transaction, result.updatedInvoice);
    } catch (err: any) {
      setErrorMessage(err.message || 'حدث خطأ أثناء تسجيل الدفع');
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200"
      dir="rtl"
      role="dialog"
      aria-modal="true"
      aria-labelledby="payment-modal-title"
    >
      <div className="relative w-full max-w-2xl bg-white rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shadow-inner">
              <Receipt className="w-6 h-6" />
            </div>
            <div>
              <h2
                id="payment-modal-title"
                className="text-lg font-extrabold text-slate-900 flex items-center gap-2"
              >
                <span>تسجيل سداد الفاتورة</span>
                <span className="text-xs font-mono font-bold bg-blue-100 text-blue-800 px-2.5 py-0.5 rounded-lg">
                  #{activeInvoice.invoice_number}
                </span>
              </h2>
              <p className="text-xs text-slate-500 font-medium mt-0.5">
                المريض: <span className="text-slate-800 font-bold">{patientName}</span>
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            disabled={isSubmitting}
            className="w-9 h-9 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-200/60 transition-colors flex items-center justify-center"
            aria-label="إغلاق النافذة"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="p-6 overflow-y-auto space-y-5">
          {/* Success Banner */}
          {successInfo ? (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 text-center space-y-4 animate-in zoom-in-95">
              <div className="w-16 h-16 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto shadow-inner">
                <CheckCircle2 className="w-9 h-9" />
              </div>
              <div className="space-y-1">
                <h3 className="text-lg font-extrabold text-emerald-900">
                  تم تسجيل الدفع بنجاح!
                </h3>
                <p className="text-sm text-emerald-700">
                  تم سداد مبلغ{' '}
                  <span className="font-extrabold font-mono text-base">
                    {successInfo.transaction.amount} ج.م
                  </span>{' '}
                  بواسطة (
                  {
                    paymentOptions.find((p) => p.id === successInfo.transaction.method)
                      ?.name
                  }
                  ).
                </p>
              </div>

              <div className="bg-white rounded-xl p-3 border border-emerald-200 text-xs text-slate-600 flex justify-around">
                <div>
                  <span className="text-slate-400 block">إجمالي الفاتورة</span>
                  <span className="font-bold text-slate-800">
                    {successInfo.updatedInvoice.total} ج.م
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">المدفوع التراكمي</span>
                  <span className="font-bold text-emerald-600">
                    {successInfo.updatedInvoice.paid_amount} ج.م
                  </span>
                </div>
                <div>
                  <span className="text-slate-400 block">حالة الفاتورة</span>
                  <span
                    className={`font-bold px-2 py-0.5 rounded-md ${
                      successInfo.updatedInvoice.status === 'paid'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-amber-100 text-amber-800'
                    }`}
                  >
                    {successInfo.updatedInvoice.status === 'paid'
                      ? 'خالصة بالكامل'
                      : 'مدفوعة جزئياً'}
                  </span>
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl shadow-md transition-all text-sm min-h-[44px]"
              >
                إغلاق
              </button>
            </div>
          ) : (
            <form onSubmit={handleSubmitPayment} className="space-y-5">
              {/* Invoice Financial Summary Cards */}
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-50 rounded-2xl p-3.5 border border-slate-200/80 text-center">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    إجمالي الفاتورة
                  </span>
                  <p className="text-lg font-extrabold text-slate-900 mt-0.5">
                    {invoiceTotal} <span className="text-xs font-normal">ج.م</span>
                  </p>
                </div>

                <div className="bg-emerald-50/60 rounded-2xl p-3.5 border border-emerald-200/80 text-center">
                  <span className="text-[11px] font-semibold text-emerald-700 block">
                    المدفوع سابقاً
                  </span>
                  <p className="text-lg font-extrabold text-emerald-700 mt-0.5">
                    {currentPaid} <span className="text-xs font-normal">ج.م</span>
                  </p>
                </div>

                <div className="bg-blue-50/70 rounded-2xl p-3.5 border border-blue-200 text-center">
                  <span className="text-[11px] font-semibold text-blue-700 block">
                    المتبقي للسداد
                  </span>
                  <p className="text-lg font-extrabold text-blue-700 mt-0.5">
                    {remainingDue} <span className="text-xs font-normal">ج.م</span>
                  </p>
                </div>
              </div>

              {/* Payment Method Selector */}
              <div className="space-y-2.5">
                <label className="block text-xs font-extrabold text-slate-800">
                  طريقة السداد المعتمدة
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-52 overflow-y-auto p-1">
                  {paymentOptions.map((option) => {
                    const isSelected = selectedMethod === option.id;
                    return (
                      <button
                        key={option.id}
                        type="button"
                        onClick={() => setSelectedMethod(option.id)}
                        className={`flex items-start gap-3 p-3 rounded-2xl border text-right transition-all min-h-[58px] ${
                          isSelected
                            ? 'bg-blue-50/60 border-blue-600 shadow-sm ring-1 ring-blue-600/20'
                            : 'bg-white border-slate-200 hover:border-slate-300 hover:bg-slate-50/50'
                        }`}
                      >
                        <div className="shrink-0 mt-0.5">{option.icon}</div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1">
                            <span className="font-extrabold text-xs text-slate-900 truncate">
                              {option.name}
                            </span>
                            {option.badge && (
                              <span className="text-[10px] font-bold px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700">
                                {option.badge}
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 leading-tight mt-0.5 truncate">
                            {option.description}
                          </p>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Dynamic Gateway Details Section */}
              {selectedMethod === 'paymob' && (
                <div className="bg-indigo-50/70 border border-indigo-200 rounded-2xl p-4 space-y-2.5 text-xs text-indigo-900">
                  <div className="flex items-center justify-between">
                    <span className="font-bold flex items-center gap-1.5">
                      <ExternalLink className="w-4 h-4 text-indigo-600" />
                      بوابة الدفع الإلكتروني Paymob
                    </span>
                    <span className="bg-indigo-200/70 text-indigo-800 px-2 py-0.5 rounded-full text-[10px] font-bold">
                      بطاقات / محافظ
                    </span>
                  </div>
                  <p className="text-slate-600 leading-relaxed">
                    يتم إنشاء معاملة مشفرة عبر بوابة Paymob برقم الفاتورة #{activeInvoice.invoice_number}.
                    ستقوم البوابة بالتحقق من صحة الدفع عبر Webhook الموثق بـ HMAC-SHA512.
                  </p>
                </div>
              )}

              {selectedMethod === 'fawry' && (
                <div className="bg-amber-50/80 border border-amber-200 rounded-2xl p-4 space-y-3 text-xs text-amber-900">
                  <div className="flex items-center justify-between">
                    <span className="font-bold flex items-center gap-1.5">
                      <QrCode className="w-4 h-4 text-amber-600" />
                      كود سداد فوري (Fawry Reference)
                    </span>
                    <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded-full text-[10px] font-bold">
                      صالح 48 ساعة
                    </span>
                  </div>
                  <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-amber-200">
                    <div className="space-y-0.5">
                      <span className="text-[10px] text-slate-500 block">رقم دفع فوري للمريض:</span>
                      <span className="font-mono text-base font-extrabold text-slate-900 tracking-wider">
                        {fawryCode}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleCopy(fawryCode)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-amber-100 hover:bg-amber-200 text-amber-900 rounded-lg font-bold text-xs transition-colors"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'تم النسخ' : 'نسخ الكود'}</span>
                    </button>
                  </div>
                </div>
              )}

              {selectedMethod === 'instapay' && (
                <div className="bg-teal-50/80 border border-teal-200 rounded-2xl p-4 space-y-3 text-xs text-teal-900">
                  <div className="flex items-center justify-between">
                    <span className="font-bold flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-teal-600" />
                      عنوان إنستاباي للعيادة (IPA)
                    </span>
                    <span className="bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full text-[10px] font-bold">
                      تحويل بنكي لحظي
                    </span>
                  </div>
                  <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-teal-200">
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {instapayAddress}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(instapayAddress)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-teal-100 hover:bg-teal-200 text-teal-900 rounded-lg font-bold text-xs transition-colors"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'تم النسخ' : 'نسخ العنوان'}</span>
                    </button>
                  </div>
                </div>
              )}

              {selectedMethod === 'valu' && (
                <div className="bg-rose-50/70 border border-rose-200 rounded-2xl p-4 space-y-3 text-xs text-rose-900">
                  <div className="flex items-center justify-between">
                    <span className="font-bold flex items-center gap-1.5">
                      <Percent className="w-4 h-4 text-rose-600" />
                      خطة تقسيط ڤاليو (valU Installment)
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    {[3, 6, 9, 12].map((m) => (
                      <button
                        key={m}
                        type="button"
                        onClick={() => setValuMonths(m)}
                        className={`flex-1 py-2 rounded-xl font-bold transition-all text-xs border ${
                          valuMonths === m
                            ? 'bg-rose-600 text-white border-rose-600 shadow-sm'
                            : 'bg-white text-slate-700 border-rose-200 hover:bg-rose-50'
                        }`}
                      >
                        {m} أشهر
                      </button>
                    ))}
                  </div>
                  <p className="text-slate-600 text-[11px]">
                    القسط الشهري التقريبي:{' '}
                    <span className="font-bold font-mono text-slate-900">
                      {roundToTwo(numericEntered / valuMonths)} ج.م/شهر
                    </span>
                  </p>
                </div>
              )}

              {selectedMethod === 'vodafone_cash' && (
                <div className="bg-red-50/70 border border-red-200 rounded-2xl p-4 space-y-3 text-xs text-red-900">
                  <div className="flex items-center justify-between">
                    <span className="font-bold flex items-center gap-1.5">
                      <Smartphone className="w-4 h-4 text-red-600" />
                      رقم محفظة العيادة فودافون كاش
                    </span>
                  </div>
                  <div className="flex items-center justify-between bg-white p-3 rounded-xl border border-red-200">
                    <span className="font-mono font-bold text-slate-900 text-sm">
                      {vodafoneCashNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(vodafoneCashNumber)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 bg-red-100 hover:bg-red-200 text-red-900 rounded-lg font-bold text-xs transition-colors"
                    >
                      {isCopied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{isCopied ? 'تم النسخ' : 'نسخ الرقم'}</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Amount Input with Quick-Pay buttons */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="payment-amount-input"
                    className="block text-xs font-extrabold text-slate-800"
                  >
                    المبلغ المراد سداده الآن
                  </label>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => handleQuickAmount('full')}
                      className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-blue-100 text-blue-800 hover:bg-blue-200 transition-colors"
                    >
                      سداد المتبقي بالكامل (100%)
                    </button>
                    {remainingDue > 10 && (
                      <button
                        type="button"
                        onClick={() => handleQuickAmount('half')}
                        className="px-2.5 py-1 text-[11px] font-bold rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors"
                      >
                        50%
                      </button>
                    )}
                  </div>
                </div>

                <div className="relative">
                  <input
                    id="payment-amount-input"
                    type="number"
                    step="0.01"
                    min="1"
                    max={remainingDue}
                    value={enteredAmount}
                    onChange={(e) => setEnteredAmount(e.target.value)}
                    className={`w-full bg-slate-50 border rounded-2xl py-3 px-4 text-base font-extrabold text-slate-900 focus:outline-none focus:ring-2 transition-all font-mono ${
                      !paymentValidation.isValid
                        ? 'border-rose-400 focus:ring-rose-500 bg-rose-50/30'
                        : 'border-slate-200 focus:ring-blue-500'
                    }`}
                    placeholder="0.00"
                  />
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    ج.م
                  </div>
                </div>

                {/* Real-time remaining calculation */}
                <div className="flex items-center justify-between text-xs pt-1">
                  {paymentValidation.isValid ? (
                    <span className="text-slate-500">
                      المتبقي بعد هذه العملية:{' '}
                      <span className="font-extrabold font-mono text-slate-900">
                        {paymentValidation.remaining} ج.م
                      </span>
                    </span>
                  ) : (
                    <span className="text-rose-600 font-bold flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{paymentValidation.error}</span>
                    </span>
                  )}
                </div>
              </div>

              {/* Error Message */}
              {errorMessage && (
                <div className="flex items-center gap-2 p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 font-medium">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex items-center gap-3 pt-3 border-t border-slate-100">
                <button
                  type="submit"
                  disabled={!paymentValidation.isValid || isSubmitting || remainingDue <= 0}
                  className="flex-1 py-3 px-5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-slate-300 disabled:cursor-not-allowed text-white font-extrabold text-sm shadow-md hover:shadow-lg transition-all flex items-center justify-center gap-2 min-h-[44px]"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>جارٍ معالجة السداد...</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>
                        تأكيد الدفع ({paymentValidation.isValid ? numericEntered : 0} ج.م)
                      </span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  onClick={onClose}
                  disabled={isSubmitting}
                  className="py-3 px-5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-sm transition-colors min-h-[44px]"
                >
                  إلغاء
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
