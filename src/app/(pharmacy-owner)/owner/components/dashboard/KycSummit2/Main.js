"use client";

import React, { useEffect, useState } from "react";
import api from "@/lib/axios";

import { EkycFlow } from "@/components/LoginAndRegistration/EkycFlow";
import RenderStatus from "./RenderStatus";

// PharmacyKYC is the dashboard's eKYC page for an owner who is not approved yet: the same
// steps as onboarding, with the admin's review status (for example a rejection note) on top.
export default function PharmacyKYC({ ownerId }) {
  const [statusData, setStatusData] = useState(null);

  useEffect(() => {
    if (!ownerId) return;
    api
      .get(`/owners/${ownerId}/ekyc/review-status`)
      .then((res) => setStatusData(res.data))
      .catch(() => {});
  }, [ownerId]);

  return (
    <EkycFlow
      ownerId={ownerId}
      banner={<RenderStatus statusData={statusData} />}
      showDashboardLink={false}
    />
  );
}
