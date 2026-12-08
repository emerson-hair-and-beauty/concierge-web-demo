"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Box, Button, Typography } from "@mui/material";
import SpaIcon from "@mui/icons-material/Spa";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import AdvisorChat from "@/components/routine/AdvisorChat";
import ProfileBuilder from "@/components/onboarding/ProfileBuilder";
import ProfileCreatingStep from "@/components/steps/ProfileCreatingStep";
import useOnboardingStore from "@/hooks/useOnboardingStore";
import { getAdvisorGuestId } from "@/hooks/useAdvisorChat";
import { saveAdvisorProfile } from "@/app/actions/advisorProfile";
import { buildAdvisorProfile, isProfileComplete } from "@/utils/advisorProfile";

const STARTED_SESSION_KEY = "curl_concierge_started";
// Set when the guest finishes the profile builder. On a later visit the chat
// opens at once with the saved profile.
const PROFILE_DONE_KEY = "curl_concierge_profile_done";
const SAVE_TIMEOUT_MS = 8000;
const ESPRESSO = "#3D3024";
const ESPRESSO_DARK = "#261D15";
const MUTED_EARTH = "#756657";
const ACCENT_SAND = "#EFE8DF";

const noopSubscribe = () => () => {};
const getStartedSnapshot = () => {
  try {
    return window.sessionStorage.getItem(STARTED_SESSION_KEY) === "1";
  } catch {
    return false;
  }
};
const getServerStartedSnapshot = () => false;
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
export default function AdvisorHome() {
  // null: use the stored flags. Otherwise "builder" | "creating" | "chat".
  const [stage, setStage] = useState(null);
  const [chatKey, setChatKey] = useState(0);
  const [autoStart, setAutoStart] = useState(false);
  const [editing, setEditing] = useState(false);
  const savePromiseRef = useRef(null);

  const selections = useOnboardingStore((s) => s.selections);
  const profile = useMemo(() => buildAdvisorProfile(selections || {}), [selections]);

  const startedInSession = useSyncExternalStore(noopSubscribe, getStartedSnapshot, getServerStartedSnapshot);
  const profileDone = useSyncExternalStore(noopSubscribe, getProfileDoneSnapshot, getServerStartedSnapshot);

  const currentStage =
    stage ||
    (profileDone && isProfileComplete(profile) ? "chat" : startedInSession ? "builder" : "welcome");

  useEffect(() => {
    // Wake the Render backend while the guest goes through the profile builder.
    fetch("/api/advisor/warmup").catch(() => {});
  }, []);

  const handleStart = () => {
    setStage("builder");
    try {
      window.sessionStorage.setItem(STARTED_SESSION_KEY, "1");
    } catch {
      // Ignore storage failures in restricted private-browsing modes.
    }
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
    return <ProfileBuilder showWelcome={false} key={editing ? "edit" : "new"} onComplete={handleBuilderComplete} />;
  }

  if (currentStage === "creating") {
    return (
      <Box sx={{ height: "100dvh", display: "flex", alignItems: "center", justifyContent: "center", px: 3, bgcolor: "#FDFCF9" }}>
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
        px: 3,
        py: 5,
        background:
          "radial-gradient(circle at 50% 0%, rgba(139, 115, 85, 0.14) 0%, rgba(253, 252, 249, 0) 65%), #FDFCF9",
      }}
    >
      <Box sx={{ maxWidth: 380, width: "100%", display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Typography
          variant="overline"
          sx={{
            letterSpacing: "0.22em",
            fontWeight: 700,
            fontSize: "0.7rem",
            color: "#8B7355",
            mb: 2.5,
          }}
        >
          EMERSON
        </Typography>

        <Box
          sx={{
            width: 56,
            height: 56,
            borderRadius: "18px",
            bgcolor: ACCENT_SAND,
            border: "1px solid rgba(61, 48, 36, 0.1)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            mb: 2.5,
          }}
        >
          <SpaIcon sx={{ fontSize: 28, color: ESPRESSO }} />
        </Box>

        <Typography
          component="h1"
          sx={{
            fontSize: { xs: "1.85rem", sm: "2.15rem" },
            fontWeight: 700,
            letterSpacing: "-0.02em",
            lineHeight: 1.15,
            color: ESPRESSO_DARK,
            mb: 1.5,
          }}
        >
          Curl Concierge
        </Typography>

        <Typography
          sx={{
            fontSize: { xs: "0.98rem", sm: "1.05rem" },
            lineHeight: 1.55,
            color: MUTED_EARTH,
            mb: 4,
            maxWidth: 340,
          }}
        >
          Answer a few questions about your curls. Then get a personalised routine and product picks.
        </Typography>

        <Button
          variant="contained"
          size="large"
          endIcon={<ArrowForwardRoundedIcon />}
          onClick={handleStart}
          disableElevation
          sx={{
            width: "100%",
            maxWidth: 280,
            minHeight: 52,
            bgcolor: ESPRESSO,
            color: "#FFFFFF",
            borderRadius: "16px",
            textTransform: "none",
            fontWeight: 600,
            fontSize: "1rem",
            boxShadow: "0 10px 24px rgba(61, 48, 36, 0.18)",
            "&:hover": {
              bgcolor: ESPRESSO_DARK,
              boxShadow: "0 12px 28px rgba(38, 29, 21, 0.24)",
            },
          }}
        >
          Create My Curl Profile
        </Button>

        <Typography
          variant="caption"
          sx={{
            color: "#948473",
            mt: 2,
            fontSize: "0.78rem",
          }}
        >
          No sign-in needed · Takes about 2 minutes
        </Typography>
      </Box>
    </Box>
  );
}
