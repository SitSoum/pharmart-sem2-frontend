"use client";

import { useSearchParams } from "next/navigation";
import { EkycFlow } from "@/components/LoginAndRegistration/EkycFlow";

export default function PharmacyKYCContent() {
  const ownerId = useSearchParams().get("owner_id");
  return <EkycFlow ownerId={ownerId} />;
}
