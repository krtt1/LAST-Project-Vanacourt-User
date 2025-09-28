"use client";

import React, { useState } from "react";
import { PaymentData } from "@/types/payment";
import { uploadPaymentSlip } from "@/lib/api";

interface PaymentTableUserProps {
  payments: PaymentData[];
}

type PaymentMethodKey = "qr" | "bank" | "promptpay" | null;

const PaymentTableUser: React.FC<PaymentTableUserProps> = ({ payments }) => {
  const [expandedRows, setExpandedRows] = useState<Set<string>>(new Set());
  const [uploadingId, setUploadingId] = useState<string | null>(null);
  const [fileMap, setFileMap] = useState<Record<string, File | null>>({});
  const [showMethod, setShowMethod] = useState<Record<string, PaymentMethodKey>>({});
  const [previewQr, setPreviewQr] = useState<string | null>(null);

  const formatDate = (dateStr: string) =>
    new Date(dateStr).toLocaleDateString("th-TH", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
    });

  const formatPrice = (price: number | string) =>
    Number(price).toLocaleString("th-TH", {
      style: "currency",
      currency: "THB",
    });

  const getStatusText = (status?: number) => {
    switch (status) {
      case 1:
        return "กำลังดำเนินการ";
      case 2:
        return "ชำระแล้ว";
      default:
        return "-";
    }
  };

  const getStatusColor = (status?: number) => {
    switch (status) {
      case 1:
        return "bg-yellow-100 text-yellow-800";
      case 2:
        return "bg-green-100 text-green-800";
      default:
        return "bg-gray-100 text-gray-600";
    }
  };

  const toggleRow = (paymentId: string) => {
    setExpandedRows((prev) => {
      const newSet = new Set(prev);
      newSet.has(paymentId) ? newSet.delete(paymentId) : newSet.add(paymentId);
      return newSet;
    });
  };

  const handleFileChange = (paymentId: string, file: File | null) => {
    setFileMap((prev) => ({ ...prev, [paymentId]: file }));
  };

  const handleUpload = async (paymentId: string) => {
    const file = fileMap[paymentId];
    if (!file) return alert("กรุณาเลือกไฟล์ก่อนอัปโหลด");

    try {
      setUploadingId(paymentId);
      await uploadPaymentSlip(paymentId, file);
      alert("อัปโหลดสลิปสำเร็จ");
      setFileMap((prev) => ({ ...prev, [paymentId]: null }));
    } catch (err: any) {
      console.error(err);
      alert(err.message || "เกิดข้อผิดพลาดในการอัปโหลด");
    } finally {
      setUploadingId(null);
    }
  };

  const paymentMethods: { key: PaymentMethodKey; label: string }[] = [
    { key: "qr", label: "QR" },
    { key: "bank", label: "บัญชี" },
    { key: "promptpay", label: "PromptPay" },
  ];

  if (payments.length === 0)
    return <p className="text-gray-500 mt-4">ยังไม่มีข้อมูลการชำระเงิน</p>;

  return (
    <div className="overflow-x-auto mt-4 bg-white p-4 rounded shadow">
      <table className="min-w-full border border-gray-200">
        <thead>
          <tr className="bg-gray-100 text-gray-600 uppercase text-sm">
            <th className="py-3 px-6 text-left">ห้อง</th>
            <th className="py-3 px-6 text-left">วันที่ชำระ</th>
            <th className="py-3 px-6 text-left">รวมเงิน</th>
            <th className="py-3 px-6 text-left">สถานะ</th>
            <th className="py-3 px-6 text-left">ช่องทางการชำระ</th>
            <th className="py-3 px-6 text-left">รายละเอียด</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((p) => {
            const statusNum = Number(p.status ?? p.payment_status ?? 0);
            const elePrice = Number(p.ele_price ?? 0);
            const waterPrice = Number(p.water_price ?? 0);
            const otherPayment = Number(p.other_payment ?? 0);
            const total = Number(p.payment_total ?? 0);
            const roomPrice =
              p.room_price ?? total - elePrice - waterPrice - otherPayment;

            const isExpanded = expandedRows.has(p.payment_id);
            const method = showMethod[p.payment_id] ?? null;

            return (
              <React.Fragment key={p.payment_id}>
                <tr className="border-b border-gray-200 hover:bg-gray-50">
                  <td className="py-3 px-6">{p.room_num}</td>
                  <td className="py-3 px-6">{formatDate(p.payment_date)}</td>
                  <td className="py-3 px-6">{formatPrice(total)}</td>
                  <td className="py-3 px-6">
                    <span
                      className={`px-2 py-1 rounded text-xs font-semibold ${getStatusColor(
                        statusNum
                      )}`}
                    >
                      {getStatusText(statusNum)}
                    </span>
                  </td>
                  <td className="py-3 px-6">
                    {statusNum === 1 ? (
                      <div className="flex flex-col gap-2">
                        {/* ปุ่มเลือกวิธีชำระ */}
                        <div className="flex gap-2 flex-wrap">
                          {paymentMethods.map((m) => (
                            <button
                              key={m.key}
                              onClick={() => {
                                setShowMethod((prev) => ({
                                  ...prev,
                                  [p.payment_id]: m.key,
                                }));
                                if (m.key === "qr") setPreviewQr("/Qr.jpg");
                              }}
                              className={`text-xs px-2 py-1 rounded ${
                                method === m.key
                                  ? "bg-blue-500 text-white"
                                  : "bg-gray-200"
                              }`}
                              type="button"
                            >
                              {m.label}
                            </button>
                          ))}
                        </div>

                        {/* แสดงข้อมูล Bank / PromptPay */}
                        {method && method !== "qr" && (
                          <div className="mt-2 text-xs text-gray-700">
                            {method === "bank" && (
                              <>
                                <p>
                                  <strong>ชื่อบัญชี:</strong> กิตติทัต ศรีมูล
                                </p>
                                <p>
                                  <strong>เลขบัญชี:</strong> 052-141-8931
                                </p>
                                <p>
                                  <strong>ธนาคาร:</strong> กสิกร
                                </p>
                              </>
                            )}
                            {method === "promptpay" && (
                              <>
                                <p>
                                  <strong>PromptPay:</strong> 099-271-9028
                                </p>
                                <p>สแกน QR PromptPay หรือโอนโดยตรง</p>
                              </>
                            )}
                          </div>
                        )}

                        {/* Upload สลิป */}
                        <div className="flex items-center gap-2 mt-1">
                          <label
                            htmlFor={`file-${p.payment_id}`}
                            className="bg-blue-500 hover:bg-blue-700 text-white text-xs py-1 px-2 rounded cursor-pointer"
                          >
                            เลือกไฟล์
                          </label>
                          <input
                            id={`file-${p.payment_id}`}
                            type="file"
                            accept="image/*,.pdf"
                            className="hidden"
                            onChange={(e) =>
                              handleFileChange(
                                p.payment_id,
                                e.target.files?.[0] ?? null
                              )
                            }
                          />
                          <span className="text-xs text-gray-600 truncate max-w-[150px] block">
                            {fileMap[p.payment_id]?.name || "ยังไม่ได้เลือกไฟล์"}
                          </span>
                          <button
                            className="bg-green-500 hover:bg-green-700 text-white text-xs py-1 px-2 rounded disabled:opacity-50 disabled:cursor-not-allowed"
                            disabled={
                              uploadingId === p.payment_id || !fileMap[p.payment_id]
                            }
                            onClick={(e) => {
                              e.stopPropagation();
                              handleUpload(p.payment_id);
                            }}
                            type="button"
                          >
                            {uploadingId === p.payment_id
                              ? "กำลังอัปโหลด..."
                              : "Upload"}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <span className="text-green-600 text-sm">ชำระแล้ว</span>
                    )}
                  </td>
                  <td className="py-3 px-6">
                    <button
                      onClick={() => toggleRow(p.payment_id)}
                      className="bg-gray-200 hover:bg-gray-300 text-gray-800 py-1 px-2 rounded text-xs"
                    >
                      {isExpanded ? "ซ่อนรายละเอียด" : "ดูรายละเอียด"}
                    </button>
                  </td>
                </tr>

                {isExpanded && (
                  <tr className="bg-gray-50">
                    <td colSpan={6} className="px-6 py-3">
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <strong>ค่าห้อง:</strong> {formatPrice(roomPrice)}
                        </div>
                        <div>
                          <strong>ค่าไฟ:</strong> {formatPrice(elePrice)}
                        </div>
                        <div>
                          <strong>ค่าน้ำ:</strong> {formatPrice(waterPrice)}
                        </div>
                        <div>
                          <strong>ค่าใช้จ่ายอื่น:</strong> {formatPrice(otherPayment)}
                        </div>
                      </div>
                    </td>
                  </tr>
                )}
              </React.Fragment>
            );
          })}
        </tbody>
      </table>

      {/* Modal แสดง QR */}
      {previewQr && (
        <div
          className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50"
          onClick={() => setPreviewQr(null)}
          role="dialog"
          aria-modal="true"
        >
          <img
            src={previewQr}
            alt="QR preview"
            className="max-w-full max-h-full rounded shadow-lg"
            onClick={(e) => e.stopPropagation()}
          />
          <button
            className="absolute top-4 right-4 text-white bg-red-500 px-3 py-1 rounded hover:bg-red-700"
            onClick={() => setPreviewQr(null)}
            aria-label="Close modal"
            type="button"
          >
            ปิด
          </button>
        </div>
      )}
    </div>
  );
};

export default PaymentTableUser;
