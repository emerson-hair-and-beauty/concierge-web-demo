"use client";
import React from "react";
import { Box, Typography, Stack } from "@mui/material";
import { typographyStyles } from "@/styles/typographyStyles";
import useOnboardingStore from "@/hooks/useOnboardingStore";
import { HAIR_GOALS_OPTIONS } from "@/constants/onboardingData";
import CheckIcon from "@mui/icons-material/Check";
import { SURFACE, INK, MUTED_TEXT, SLATE, BORDER, questionTitleSx } from "@/styles/curlConcierge";


export default function HairGoalsStep() {
  const goals = useOnboardingStore((s) => s.selections.hair_goals) || [];
  const setSelection = useOnboardingStore((s) => s.setSelection);

  const toggle = (value) => {
    const current = goals || [];
    const updated = current.includes(value)
      ? current.filter((v) => v !== value)
      : [...current, value];
    setSelection("hair_goals", updated);
  };

  return (
    <Box sx={{ maxWidth: 560, mx: "auto" }}>
      <Typography
        sx={{
          ...typographyStyles.h2,
          ...questionTitleSx,
          fontSize: { xs: "1.5rem", md: "1.9rem" },
          mb: 0.5,
        }}
      >
        What do you want most from your curls?
      </Typography>
      <Typography
        sx={{
          fontSize: "0.9rem",
          color: MUTED_TEXT,
          mb: 3.5,
          lineHeight: 1.6,
        }}
      >
        Select all that apply — we'll prioritise what matters most to you.
      </Typography>

      <Stack spacing={1.5}>
        {HAIR_GOALS_OPTIONS.map((goal) => {
          const isSelected = goals.includes(goal.value);
          return (
            <Box
              key={goal.value}
              onClick={() => toggle(goal.value)}
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                px: 2.5,
                py: 1.75,
                borderRadius: "14px",
                border: "1.5px solid",
                borderColor: isSelected ? SLATE : BORDER,
                bgcolor: isSelected ? "rgba(52, 64, 62, 0.07)" : SURFACE,
                cursor: "pointer",
                transition: "all 0.18s ease",
                "&:hover": {
                  borderColor: SLATE,
                  bgcolor: isSelected
                    ? "rgba(52, 64, 62, 0.1)"
                    : "rgba(52, 64, 62, 0.03)",
                },
              }}
            >
              <Typography
                sx={{
                  fontSize: "0.95rem",
                  fontWeight: isSelected ? 700 : 500,
                  color: isSelected ? SLATE : INK,
                }}
              >
                {goal.label}
              </Typography>
              {isSelected && (
                <Box
                  sx={{
                    width: 24,
                    height: 24,
                    borderRadius: "50%",
                    bgcolor: SLATE,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    flexShrink: 0,
                  }}
                >
                  <CheckIcon sx={{ color: SURFACE, fontSize: 14 }} />
                </Box>
              )}
            </Box>
          );
        })}
      </Stack>

      {goals.length === 0 && (
        <Typography
          sx={{
            textAlign: "center",
            color: MUTED_TEXT,
            fontSize: "0.8rem",
            mt: 3,
          }}
        >
          Select at least one goal to continue
        </Typography>
      )}
    </Box>
  );
}
