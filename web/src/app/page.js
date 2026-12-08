"use client";

import dynamic from "next/dynamic";
import { ADVISOR_ONLY } from "@/config/features";
import AdvisorHome from "@/components/advisor/AdvisorHome";

// This page must stay a client component. In a server component, next/dynamic
// still loads LandingPage on "/", and LandingPage imports useUserData. With no
// signed-in user, useUserData clears the onboarding store, which deletes a
// guest's profile builder answers on every reload.
const LandingPage = dynamic(() => import("@/components/landing/LandingPage"));

// In advisor-only mode, the home page is the advisor flow (see src/config/features.js).
export default function HomePage() {
  return ADVISOR_ONLY ? <AdvisorHome /> : <LandingPage />;
}
