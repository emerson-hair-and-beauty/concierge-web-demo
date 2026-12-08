"use client";
import React from "react";
import { Box } from "@mui/material";
import useOnboardingStore from "@/hooks/useOnboardingStore";
import { MAIN_CONCERN_OPTIONS } from "@/constants/onboardingData";
import SingleRadioOnboarding from "@/components/onboarding/SingleRadioOnboarding";

// The main problem that the guest wants to solve now. The store keeps the label.
export default function MainConcernStep() {
  const value = useOnboardingStore((s) => s.selections.main_concern);

  const description = {
    title: "What is the main thing you want to solve right now?",
    description: "Pick the one that bothers you most. We start your routine there.",
    footnote: "Main Concern",
  };

  return (
    <Box>
      <SingleRadioOnboarding
        options={MAIN_CONCERN_OPTIONS}
        description={description}
        stepKey="main_concern"
        value={value}
      />
    </Box>
  );
}
