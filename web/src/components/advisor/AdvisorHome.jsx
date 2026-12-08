"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { Box, Button, Typography } from "@mui/material";
import SpaIcon from "@mui/icons-material/Spa";
import ArrowForwardRoundedIcon from "@mui/icons-material/ArrowForwardRounded";
import AdvisorChat from "@/components/routine/AdvisorChat";

const STARTED_SESSION_KEY = "curl_concierge_started";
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

// The home screen in advisor-only mode (see src/config/features.js).
// Guests start right away without Google sign-in: one clear line explaining
// what the app does, one button to start, then the guided chat conversation.
export default function AdvisorHome() {
  const [startedNow, setStartedNow] = useState(false);
  const startedInSession = useSyncExternalStore(
    noopSubscribe,
    getStartedSnapshot,
    getServerStartedSnapshot
  );
  const started = startedNow || startedInSession;

  useEffect(() => {
    // Wake the Render backend while the guest reads the welcome screen and
    // taps through the 4 local intake questions.
    fetch("/api/advisor/warmup").catch(() => {});
  }, []);

  const handleStart = () => {
    setStartedNow(true);
    try {
      window.sessionStorage.setItem(STARTED_SESSION_KEY, "1");
    } catch {
      // Ignore storage failures in restricted private-browsing modes.
    }
  };

  if (started) {
    return <AdvisorChat variant="page" />;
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
          Get a personalised curl routine and product picks for your hair in 4 quick taps.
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
          Find My Routine
        </Button>

        <Typography
          variant="caption"
          sx={{
            color: "#948473",
            mt: 2,
            fontSize: "0.78rem",
          }}
        >
          No sign-in needed · Takes about 30 seconds
        </Typography>
      </Box>
    </Box>
  );
}
