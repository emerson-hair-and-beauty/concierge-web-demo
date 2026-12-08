"use client";

import React, { useState, useCallback } from "react";
import { Box } from "@mui/material";
import { useRouter } from "next/navigation";
import useOnboardingStore from "@/hooks/useOnboardingStore";
import { useUserData } from "@/hooks/useUserData";
import { calculatePorosityLevel } from "@/utils/porosityScoring";
import ProfileBuilder from "@/components/onboarding/ProfileBuilder";
import ProfileCreatingStep from "@/components/steps/ProfileCreatingStep";
import GoogleAuthStep from "@/components/steps/GoogleAuthStep";
import { syncToKlaviyo } from "@/app/actions/klaviyo";

const LIGHT_BG = "#FDFCF9";

// The full-app onboarding (ADVISOR_ONLY = false): the profile builder, then
// Google sign-in, then the profile page. In advisor-only mode, src/proxy.js
// sends /onboarding to "/", and AdvisorHome uses the same ProfileBuilder.
export default function Onboarding() {
  const [phase, setPhase] = useState("questions"); // "questions" | "google" | "loading"
  const router = useRouter();

  const selections = useOnboardingStore((s) => s.selections) || {};
  const setSelection = useOnboardingStore((s) => s.setSelection);
  const saveSummary = useOnboardingStore((s) => s.saveSummary);
  const { user } = useUserData();

  const handleSyncAndProgress = async (authUser = null) => {
    try {
      const emailToSync = authUser?.email || user?.email;
      if (emailToSync) {
        const klaviyoData = {
          email: emailToSync,
          first_name: selections.first_name,
          location: selections.location,
          gender: selections.gender,
          hair_length: selections.hair_length,
          texture: selections.texture,
          density: selections.density,
          moisture_behaviour: calculatePorosityLevel(selections.hair_porosity),
          humidity_response: selections.humidity_response,
          hair_goals: selections.hair_goals,
          hair_photo_url: selections.hair_photo_url || null,
        };
        syncToKlaviyo(klaviyoData).catch(err => console.error("Klaviyo sync failed:", err));
      }
    } catch (e) {
      console.error("Error preparing Klaviyo data:", e);
    }
    setPhase("loading");
  };

  const handleQuestionsComplete = () => {
    if (user) {
      handleSyncAndProgress();
    } else {
      setPhase("google");
    }
  };

  const handleLoadingComplete = useCallback(() => {
    if (selections.hair_porosity && !selections.moisture_behaviour) {
      const level = calculatePorosityLevel(selections.hair_porosity);
      setSelection("moisture_behaviour", level);
    }
    if (user) {
      saveSummary(user.uid);
    }
    router.push("/profile");
  }, [selections, user, saveSummary, setSelection, router]);

  // Google Auth Screen
  if (phase === "google") {
    return (
      <Box sx={{ height: ["100vh", "100dvh"], display: "flex", flexDirection: "column", bgcolor: LIGHT_BG, overflow: "hidden" }}>
        <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", px: 3 }}>
          <GoogleAuthStep onComplete={handleSyncAndProgress} />
        </Box>
      </Box>
    );
  }

  // Loading Screen
  if (phase === "loading") {
    return (
      <Box sx={{ height: ["100vh", "100dvh"], display: "flex", flexDirection: "column", bgcolor: LIGHT_BG, overflow: "hidden" }}>
        <Box sx={{ flex: 1, display: "flex", alignItems: "center", justifyContent: "center", px: { xs: 3, md: 6 } }}>
          <ProfileCreatingStep onComplete={handleLoadingComplete} />
        </Box>
      </Box>
    );
  }

  return <ProfileBuilder onComplete={handleQuestionsComplete} />;
}
