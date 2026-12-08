"use client";
import React from "react";
import OperatorBookingDetail from "@/components/OperatorBookingDetail";

export default function OperatorPesananDetailPage({ params }) {
  return <OperatorBookingDetail bookingId={params?.id} />;
}
