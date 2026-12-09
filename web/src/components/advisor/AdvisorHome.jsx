"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Box, Button, GlobalStyles, Typography } from "@mui/material";
import { ThemeProvider } from "@mui/material/styles";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import AdvisorChat from "@/components/routine/AdvisorChat";
import ProfileBuilder from "@/components/onboarding/ProfileBuilder";
import ProfileCreatingStep from "@/components/steps/ProfileCreatingStep";
import useOnboardingStore from "@/hooks/useOnboardingStore";
import { getAdvisorGuestId } from "@/hooks/useAdvisorChat";
import { saveAdvisorProfile } from "@/app/actions/advisorProfile";
import { buildAdvisorProfile, isProfileComplete } from "@/utils/advisorProfile";
import {
  BLUSH,
  INK,
  BODY_TEXT,
  MUTED_TEXT,
  SLATE,
  SLATE_DARK,
  RULE,
  SERIF,
  SANS,
  curlConciergeTheme,
} from "@/styles/curlConcierge";

// The builder question that the guest is on. It is set when the guest starts
// the builder and removed when the profile is done. On a later visit the
// builder opens at this question.
const BUILDER_STEP_KEY = "curl_concierge_builder_step";
// Set when the guest finishes the profile builder. On a later visit the chat
// opens at once with the saved profile.
const PROFILE_DONE_KEY = "curl_concierge_profile_done";
const SAVE_TIMEOUT_MS = 8000;

const noopSubscribe = () => () => {};
// -1 when the guest has not started the builder.
const getBuilderStepSnapshot = () => {
  try {
    const step = Number.parseInt(window.localStorage.getItem(BUILDER_STEP_KEY), 10);
    return Number.isInteger(step) && step >= 0 ? step : -1;
  } catch {
    return -1;
  }
};
const getServerBuilderStepSnapshot = () => -1;
const getServerProfileDoneSnapshot = () => false;
const saveBuilderStep = (step) => {
  try {
    window.localStorage.setItem(BUILDER_STEP_KEY, String(step));
  } catch {
    // Without storage, the builder opens at the first question on the next visit.
  }
};
const getProfileDoneSnapshot = () => {
  try {
    return window.localStorage.getItem(PROFILE_DONE_KEY) === "1";
  } catch {
    return false;
  }
};

// Saves the profile to Supabase. A slow or failed save does not stop the guest:
// the first chat message carries the same facts. Failures go to the console.
const saveProfileWithTimeout = async (profile) => {
  const timeout = new Promise((resolve) =>
    setTimeout(() => resolve({ success: false, error: "timeout" }), SAVE_TIMEOUT_MS)
  );
  try {
    const result = await Promise.race([saveAdvisorProfile(getAdvisorGuestId(), profile), timeout]);
    if (!result?.success) {
      console.error("[AdvisorHome] The profile was not saved:", result?.error);
    } else if (result.extrasSaved === false) {
      console.error("[AdvisorHome] The new profile fields were not saved. See the server log.");
    }
    return result;
  } catch (error) {
    console.error("[AdvisorHome] The profile save failed:", error);
    return { success: false, error: error?.message };
  }
};

// The home screen in advisor-only mode (see src/config/features.js).
// Guests do not sign in. The flow is:
//   1. The welcome screen: one line and one button.
//   2. The curl profile builder (the same steps as /onboarding, plus the new questions).
//   3. The "creating your profile" screen, while the profile saves to Supabase.
//   4. The full-page advisor chat. Its first message sends the profile.
// The Curl Concierge theme (styles/curlConcierge.js) covers the whole guest flow.
export default function AdvisorHome() {
  return (
    <ThemeProvider theme={curlConciergeTheme}>
      {/* The page colour also shows beside the chat column and when a phone scrolls past the end. */}
      <GlobalStyles styles={{ body: { backgroundColor: `${BLUSH} !important` } }} />
      <AdvisorFlow />
    </ThemeProvider>
  );
}

function AdvisorFlow() {
  // null: use the stored flags. Otherwise "builder" | "creating" | "chat".
  const [stage, setStage] = useState(null);
  const [chatKey, setChatKey] = useState(0);
  const [autoStart, setAutoStart] = useState(false);
  const [editing, setEditing] = useState(false);
  const savePromiseRef = useRef(null);

  const selections = useOnboardingStore((s) => s.selections);
  const profile = useMemo(() => buildAdvisorProfile(selections || {}), [selections]);

  const savedBuilderStep = useSyncExternalStore(noopSubscribe, getBuilderStepSnapshot, getServerBuilderStepSnapshot);
  const profileDone = useSyncExternalStore(noopSubscribe, getProfileDoneSnapshot, getServerProfileDoneSnapshot);

  const currentStage =
    stage ||
    (profileDone && isProfileComplete(profile) ? "chat" : savedBuilderStep >= 0 ? "builder" : "welcome");

  useEffect(() => {
    // Wake the Render backend while the guest goes through the profile builder.
    fetch("/api/advisor/warmup").catch(() => {});
  }, []);

  const handleStart = () => {
    saveBuilderStep(0);
    setStage("builder");
  };

  const handleBuilderComplete = () => {
    savePromiseRef.current = saveProfileWithTimeout(profile);
    setStage("creating");
  };

  // ProfileCreatingStep calls this after its 3.5 s animation. The chat opens
  // when the save is also done (or after SAVE_TIMEOUT_MS).
  const handleCreatingComplete = useCallback(async () => {
    await savePromiseRef.current;
    try {
      window.localStorage.setItem(PROFILE_DONE_KEY, "1");
      // Remove the step only now. A reload on the "creating" screen then opens
      // the last builder question, not the welcome screen.
      window.localStorage.removeItem(BUILDER_STEP_KEY);
    } catch {
      // Without storage, the guest sees the builder again on the next visit.
    }
    setEditing(false);
    setAutoStart(true);
    setChatKey((k) => k + 1);
    setStage("chat");
  }, []);

  const handleEditProfile = () => {
    setEditing(true);
    setStage("builder");
  };

  if (currentStage === "builder") {
    // A guest who edits a finished profile starts at the first question, and
    // the step is not saved: a reload during an edit opens the chat.
    return (
      <ProfileBuilder
        showWelcome={false}
        key={editing ? "edit" : "new"}
        initialStep={editing ? 0 : Math.max(savedBuilderStep, 0)}
        onStepChange={editing ? undefined : saveBuilderStep}
        completeLabel="Take Me to Curl Concierge"
        onComplete={handleBuilderComplete}
      />
    );
  }

  if (currentStage === "creating") {
    return (
      <Box sx={{ height: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", px: 3, bgcolor: BLUSH }}>
        <ProfileCreatingStep onComplete={handleCreatingComplete} />
      </Box>
    );
  }

  if (currentStage === "chat") {
    return (
      <AdvisorChat
        key={chatKey}
        variant="page"
        profile={profile}
        autoStart={autoStart}
        persistChat
        onEditProfile={handleEditProfile}
      />
    );
  }

  return (
    <Box
      sx={{
        minHeight: "100dvh",
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        textAlign: "center",
        px: 3.5,
        py: 5,
        bgcolor: BLUSH,
      }}
    >
      <Box sx={{ maxWidth: 560, width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Typography
          sx={{
            fontFamily: SANS,
            letterSpacing: "0.3em",
            fontWeight: 500,
            fontSize: { xs: "0.6875rem", md: "0.8125rem" },
            color: MUTED_TEXT,
            mb: { xs: 2.75, md: 3.5 },
          }}
        >
          EMERSON
        </Typography>

        <Typography
          component="h1"
          sx={{
            fontFamily: SERIF,
            fontSize: { xs: "2.625rem", sm: "3.5rem", md: "4.5rem" },
            fontWeight: 500,
            letterSpacing: "-0.01em",
            lineHeight: 1.05,
            color: INK,
          }}
        >
          Curl Concierge
        </Typography>

        <Typography
          sx={{
            fontFamily: SANS,
            fontSize: { xs: "1.0625rem", md: "1.375rem" },
            color: BODY_TEXT,
            mt: { xs: 1.75, md: 2.25 },
          }}
        >
          Your curls, understood.
        </Typography>

        <Box
          aria-hidden="true"
          sx={{ width: { xs: 40, md: 56 }, height: "1px", bgcolor: RULE, my: { xs: 3.25, md: 4.25 } }}
        />

        <Typography
          sx={{
            fontFamily: SANS,
            fontSize: { xs: "0.875rem", md: "1rem" },
            lineHeight: 1.55,
            color: MUTED_TEXT,
            maxWidth: { xs: 320, md: 420 },
            mb: { xs: 3.75, md: 4.5 },
          }}
        >
          Answer a few questions about your curls. Then get a routine and product picks made for you.
        </Typography>

        <Button
          variant="contained"
          size="large"
          endIcon={<ArrowForwardRoundedIcon />}
          onClick={handleStart}
          disableElevation
          sx={{
            fontFamily: SANS,
            width: "100%",
            maxWidth: { xs: 300, md: 340 },
            minHeight: { xs: 52, md: 58 },
            bgcolor: SLATE,
            color: "#FFFFFF",
            borderRadius: "6px",
            textTransform: "none",
            fontWeight: 600,
            fontSize: { xs: "0.9375rem", md: "1.0625rem" },
            "&:hover": { bgcolor: SLATE_DARK },
            "&:focus-visible": { outline: `2px solid ${INK}`, outlineOffset: "3px" },
          }}
        >
          Create My Curl Profile
        </Button>

        <Typography
          sx={{
            fontFamily: SANS,
            color: MUTED_TEXT,
            mt: { xs: 2, md: 2.25 },
            fontSize: { xs: "0.75rem", md: "0.875rem" },
          }}
        >
          No sign-in needed · Takes about 2 minutes
        </Typography>
      </Box>
    </Box>
  );
}
