import dynamic from "next/dynamic";
import { ADVISOR_ONLY } from "@/config/features";
import AdvisorHome from "@/components/advisor/AdvisorHome";

const LandingPage = dynamic(() => import("@/components/landing/LandingPage"));

// In advisor-only mode, the home page is the advisor chat (see src/config/features.js)
// without loading the Firebase auth/Firestore bundle.
export default function HomePage() {
  return ADVISOR_ONLY ? <AdvisorHome /> : <LandingPage />;
}
