"use client";

import React, { useState } from "react";
import {
  Box,
  Button,
  LinearProgress,
  Typography,
  useTheme,
  useMediaQuery,
  Fade,
} from "@mui/material";
import { typographyStyles } from "@/styles/typographyStyles";
import useOnboardingStore from "@/hooks/useOnboardingStore";
import { POROSITY_QUESTIONS } from "@/constants/onboardingData";
import {
  BLUSH,
  INK,
  MUTED_TEXT,
  SLATE,
  SLATE_DARK,
  BORDER,
  BORDER_STRONG,
  SANS,
} from "@/styles/curlConcierge";

// Steps
import AboutYouStep from "@/components/steps/AboutYouStep";
import HairTextureStep from "@/components/steps/HairTextureStep";
import HairDensityStep from "@/components/steps/HairDensityStep";
import PorosityStep from "@/components/steps/PorosityStep";
import HumidityResponseStep from "@/components/steps/HumidityResponseStep";
import HairGoalsStep from "@/components/steps/HairGoalsStep";
import ScalpConditionStep from "@/components/steps/ScalpConditionStep";
import TreatmentHistoryStep from "@/components/steps/TreatmentHistoryStep";
import AcUsageStep from "@/components/steps/AcUsageStep";
import WaterFiltrationStep from "@/components/steps/WaterFiltrationStep";
import MainConcernStep from "@/components/steps/MainConcernStep";
import CurrentProductsStep from "@/components/steps/CurrentProductsStep";

const DARK_GREEN = "#2D5A4A";
const SAGE = "#95ABA1";
const LIGHT_BG = "#FDFCF9";
const SAND_GOLD = "#FFD97B";

// ─────────────────────────────────────────────────────────────
// SCREEN 0: Welcome — no progress bar, full-page splash
// ─────────────────────────────────────────────────────────────
function WelcomeScreen({ onStart }) {
  return (
    <Fade in timeout={800}>
      <Box
        sx={{
          height: ["100vh", "100dvh"],
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          bgcolor: DARK_GREEN,
          color: "#FFF",
          textAlign: "center",
          px: 3,
          position: "relative",
          overflow: "hidden",
          "&::before": {
            content: '""',
            position: "absolute",
            top: "-30%",
            right: "-20%",
            width: "60vw",
            height: "60vw",
            borderRadius: "50%",
            bgcolor: "rgba(255,255,255,0.04)",
            pointerEvents: "none",
          },
          "&::after": {
            content: '""',
            position: "absolute",
            bottom: "-20%",
            left: "-15%",
            width: "50vw",
            height: "50vw",
            borderRadius: "50%",
            bgcolor: "rgba(255,255,255,0.03)",
            pointerEvents: "none",
          },
        }}
      >
        <Typography
          sx={{
            fontWeight: 800,
            letterSpacing: 3,
            fontSize: { xs: "0.8rem", md: "0.9rem" },
            color: SAND_GOLD,
            mb: 5,
            position: "relative",
            zIndex: 2,
          }}
        >
          EMERSON
        </Typography>

        <Box sx={{ position: "relative", zIndex: 2, maxWidth: 480 }}>
          <Typography
            sx={{
              fontSize: { xs: "2.4rem", md: "3.2rem" },
              fontWeight: 800,
              lineHeight: 1.15,
              letterSpacing: "-0.02em",
              mb: 2.5,
            }}
          >
            Welcome to{" "}
            <Box component="span" sx={{ color: SAND_GOLD, fontStyle: "italic", fontWeight: 400 }}>
              Emerson
            </Box>
          </Typography>

          <Typography
            sx={{
              fontSize: { xs: "0.95rem", md: "1.1rem" },
              color: "rgba(255,255,255,0.75)",
              lineHeight: 1.7,
              mb: 2,
            }}
          >
            Where curl care meets intelligence.
          </Typography>

          <Typography
            sx={{
              fontSize: { xs: "0.88rem", md: "1rem" },
              color: "rgba(255,255,255,0.6)",
              lineHeight: 1.7,
              mb: 6,
              maxWidth: 380,
              mx: "auto",
            }}
          >
            Create your personalised curl profile and discover exactly what your hair needs.
          </Typography>

          <Button
            variant="contained"
            size="large"
            onClick={onStart}
            sx={{
              bgcolor: SAND_GOLD,
              color: DARK_GREEN,
              px: 6,
              py: 2,
              borderRadius: "100px",
              fontWeight: 800,
              fontSize: "1rem",
              textTransform: "none",
              boxShadow: "0 8px 32px rgba(255,217,123,0.35)",
              "&:hover": {
                bgcolor: "#ffcf45",
                transform: "translateY(-2px)",
                boxShadow: "0 12px 40px rgba(255,217,123,0.45)",
              },
              transition: "all 0.25s ease",
            }}
          >
            Create My Curl Profile
          </Button>

          <Typography
            sx={{
              fontSize: "0.75rem",
              color: "rgba(255,255,255,0.35)",
              mt: 3,
            }}
          >
            Takes 30–45 seconds
          </Typography>
        </Box>
      </Box>
    </Fade>
  );
}

// ─────────────────────────────────────────────────────────────
// MAIN ONBOARDING FLOW
// ─────────────────────────────────────────────────────────────

const QUESTION_STEPS = [
  {
    key: "about_you",
    title: "About You",
    component: <AboutYouStep />,
    validate: (sel) => !!(sel.first_name?.trim() && sel.emirate && sel.gender && sel.hair_length),
  },
  {
    key: "hair_texture",
    title: "Curl Pattern",
    component: <HairTextureStep />,
    validate: (sel) => !!sel.texture,
  },
  {
    key: "hair_density",
    title: "Hair Density",
    component: <HairDensityStep />,
    validate: (sel) => !!sel.density,
  },
  {
    key: "hair_porosity",
    title: "Moisture Behaviour",
    component: <PorosityStep />,
    validate: (sel) =>
      sel.hair_porosity &&
      POROSITY_QUESTIONS.every(
        (q) => sel.hair_porosity[q.key] !== undefined && sel.hair_porosity[q.key] !== null
      ),
  },
  {
    key: "humidity_response",
    title: "Humidity Response",
    component: <HumidityResponseStep />,
    validate: (sel) => !!sel.humidity_response,
  },
  {
    key: "scalp_condition",
    title: "Scalp Health",
    component: <ScalpConditionStep />,
    validate: (sel) => !!sel.scalp_condition,
  },
  {
    key: "treatment_history",
    title: "Treatment History",
    component: <TreatmentHistoryStep />,
    validate: (sel) => !!sel.is_damaged,
  },
  {
    key: "ac_usage",
    title: "Climate Exposure",
    component: <AcUsageStep />,
    validate: (sel) => !!sel.in_ac,
  },
  {
    key: "water_filtration",
    title: "Water Quality",
    component: <WaterFiltrationStep />,
    validate: (sel) => !!sel.has_filtration,
  },
  {
    key: "hair_goals",
    title: "Curl Goals",
    component: <HairGoalsStep />,
    validate: (sel) => Array.isArray(sel.hair_goals) && sel.hair_goals.length > 0,
  },
  {
    key: "main_concern",
    title: "Main Concern",
    component: <MainConcernStep />,
    validate: (sel) => !!sel.main_concern,
  },
  {
    key: "current_products",
    title: "Current Products",
    component: <CurrentProductsStep />,
    validate: () => true, // Optional step
  },
];

const TOTAL_QUESTION_STEPS = QUESTION_STEPS.length;

// The step to open at. It is the saved step, but not a step after the first
// step that has a missing answer (for example, when the stored answers were cleared).
const resumeStep = (savedStep, selections) => {
  const step = Number.isInteger(savedStep)
    ? Math.min(Math.max(savedStep, 0), TOTAL_QUESTION_STEPS - 1)
    : 0;
  const firstIncomplete = QUESTION_STEPS.findIndex((s) => !s.validate(selections));
  return firstIncomplete === -1 ? step : Math.min(step, firstIncomplete);
};

// The curl profile builder: the welcome screen and the question steps.
// The answers go into useOnboardingStore. The parent decides what happens next:
// onComplete runs when the guest taps "Create My Curl Profile" on the last step.
// showWelcome={false} starts at a question: initialStep (0 is the first question).
// onStepChange(step) runs each time the guest goes to a different question.
// completeLabel is the text of the button on the last question.
export default function ProfileBuilder({
  onComplete,
  showWelcome = true,
  initialStep = 0,
  onStepChange,
  completeLabel = "Create My Curl Profile",
}) {
  const selections = useOnboardingStore((s) => s.selections) || {};
  const [screen, setScreen] = useState(() => (showWelcome ? -1 : resumeStep(initialStep, selections)));
  const theme = useTheme();
  const isMobile = useMediaQuery(theme.breakpoints.down("sm"));

  const goToStep = (step) => {
    setScreen(step);
    if (onStepChange) onStepChange(step);
  };

  const isFirstQuestion = screen === 0;
  const isLastQuestion = screen === TOTAL_QUESTION_STEPS - 1;

  const currentStep = screen >= 0 && screen < TOTAL_QUESTION_STEPS ? QUESTION_STEPS[screen] : null;
  const isCurrentStepValid = currentStep ? currentStep.validate(selections) : false;

  const progress = screen >= 0 && screen < TOTAL_QUESTION_STEPS ? ((screen + 1) / TOTAL_QUESTION_STEPS) * 100 : 0;

  const handleNext = () => {
    if (isLastQuestion) {
      if (onComplete) onComplete();
    } else {
      goToStep(screen + 1);
    }
  };

  const handleBack = () => {
    if (screen > 0) goToStep(screen - 1);
  };

  // Welcome Screen
  if (screen === -1) {
    return <WelcomeScreen onStart={() => goToStep(0)} />;
  }

  // Question Steps
  return (
    <Box sx={{ height: ["100vh", "100dvh"], display: "flex", flexDirection: "column", bgcolor: BLUSH, overflow: "hidden" }}>
      <Box sx={{ width: "100%", px: { xs: 2.5, sm: 4, md: 8 }, pt: { xs: 2.5, md: 4 }, pb: 1.5, flexShrink: 0 }}>
        <Box sx={{ maxWidth: "800px", mx: "auto" }}>
          <Box sx={{ display: "flex", justifyContent: "space-between", alignItems: "center", mb: 1.5 }}>
            <Typography sx={{ fontFamily: SANS, fontWeight: 500, letterSpacing: "0.3em", fontSize: "0.72rem", color: MUTED_TEXT }}>EMERSON</Typography>
            <Typography variant="body2" sx={{ ...typographyStyles, fontWeight: 500, fontSize: "0.82rem", color: MUTED_TEXT }}>Step {screen + 1} of {TOTAL_QUESTION_STEPS}</Typography>
          </Box>
          <LinearProgress variant="determinate" value={progress} sx={{ height: { xs: 4, md: 5 }, borderRadius: 4, bgcolor: "rgba(43, 39, 37, 0.08)", "& .MuiLinearProgress-bar": { bgcolor: SLATE, borderRadius: 4, transition: "transform 0.4s ease" } }} />
          <Typography sx={{ ...typographyStyles, color: MUTED_TEXT, fontWeight: 500, fontSize: { xs: "0.72rem", md: "0.8rem" }, mt: 1.25, letterSpacing: "0.16em", textTransform: "uppercase" }}>{currentStep?.title}</Typography>
        </Box>
      </Box>

      <Box sx={{ flexGrow: 1, overflowY: "auto", width: "100%", px: { xs: 2.5, sm: 4, md: 8 }, pb: 4, display: "flex", flexDirection: "column", alignItems: "center" }}>
        <Fade in key={screen} timeout={350}>
          <Box sx={{ width: "100%", maxWidth: "800px", mt: { xs: 2, md: 3 } }}>{currentStep?.component}</Box>
        </Fade>
      </Box>

      <Box sx={{ width: "100%", px: { xs: 2.5, sm: 4, md: 8 }, py: { xs: 2, md: 2.5 }, flexShrink: 0, bgcolor: BLUSH, borderTop: `1px solid ${BORDER}` }}>
        <Box sx={{ maxWidth: "800px", mx: "auto", display: "flex", justifyContent: "space-between", gap: 2 }}>
          <Button onClick={handleBack} disabled={isFirstQuestion} variant="outlined" size={isMobile ? "medium" : "large"} sx={{ fontFamily: SANS, minWidth: { xs: "84px", sm: 120 }, px: { xs: 1.5, sm: 2.75 }, color: INK, borderColor: BORDER_STRONG, borderRadius: "6px", textTransform: "none", fontWeight: 600, "&:hover": { borderColor: INK, bgcolor: "rgba(43, 39, 37, 0.04)" }, "&.Mui-disabled": { borderColor: BORDER, color: "rgba(43, 39, 37, 0.35)" } }}>Previous</Button>
          <Button onClick={handleNext} variant="contained" disabled={!isCurrentStepValid} size={isMobile ? "medium" : "large"} sx={{ fontFamily: SANS, minWidth: { xs: "160px", sm: 200 }, px: { xs: 1.5, sm: 2.75 }, borderRadius: "6px", textTransform: "none", fontWeight: 600, fontSize: { xs: "0.92rem", md: "1rem" }, bgcolor: SLATE, color: "#FFFFFF", boxShadow: "none", "&:hover": { bgcolor: SLATE_DARK, boxShadow: "none" }, "&.Mui-disabled": { bgcolor: "rgba(52, 64, 62, 0.28)", color: "rgba(255, 255, 255, 0.92)" } }}>{isLastQuestion ? completeLabel : "Next Step"}</Button>
        </Box>
      </Box>
    </Box>
  );
}
