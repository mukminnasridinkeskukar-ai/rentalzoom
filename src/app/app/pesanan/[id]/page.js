"use client";
import React from "react";
import DetailBooking from "@/components/DetailBooking";

export default function PesananDetailPage({ params }) {
  return <DetailBooking id={params?.id} />;
}
