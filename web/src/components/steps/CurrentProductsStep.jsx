"use client";
import React from "react";
import { Box, Chip, TextField, Typography } from "@mui/material";
import useOnboardingStore from "@/hooks/useOnboardingStore";
import { typographyStyles } from "@/styles/typographyStyles";
import { NO_ROUTINE_LABEL } from "@/constants/onboardingData";
import { SURFACE, MUTED_TEXT, SLATE, SLATE_DARK, SLATE_TINT, questionTitleSx } from "@/styles/curlConcierge";


// The products that the guest uses now. This step is optional: the guest can
// type a list, tap "I don't have a set routine yet", or go to the next step.
export default function CurrentProductsStep() {
  const value = useOnboardingStore((s) => s.selections.current_products);
  const setSelection = useOnboardingStore((s) => s.setSelection);

  const noRoutine = value === NO_ROUTINE_LABEL;

  const handleText = (e) => {
    const text = e.target.value;
    setSelection("current_products", text.trim() ? text : null);
  };

  const toggleNoRoutine = () => {
    setSelection("current_products", noRoutine ? null : NO_ROUTINE_LABEL);
  };

  return (
    <Box sx={{ maxWidth: 600, mx: "auto" }}>
      <Typography
        sx={{
          ...typographyStyles.h2,
          ...questionTitleSx,
          fontSize: { xs: "1.5rem", md: "2rem" },
          mb: 0.5,
        }}
      >
        What products do you use right now?
      </Typography>
      <Typography
        sx={{
          ...typographyStyles.caption,
          color: MUTED_TEXT,
          fontSize: { xs: "0.85rem", md: "1rem" },
          mb: 3,
        }}
      >
        List the products from a normal wash week. This step is optional.
      </Typography>

      <TextField
        fullWidth
        multiline
        minRows={3}
        placeholder="For example: sulfate-free shampoo, a leave-in conditioner, and a curl cream"
        value={noRoutine ? "" : value || ""}
        onChange={handleText}
        disabled={noRoutine}
        sx={{
          "& .MuiOutlinedInput-root": {
            borderRadius: "8px",
            background: SURFACE,
            "&.Mui-focused .MuiOutlinedInput-notchedOutline": { borderColor: SLATE },
          },
        }}
      />

      <Chip
        label={NO_ROUTINE_LABEL}
        onClick={toggleNoRoutine}
        variant={noRoutine ? "filled" : "outlined"}
        sx={{
          mt: 2,
          fontWeight: 600,
          borderColor: SLATE,
          color: noRoutine ? "#FFF" : SLATE,
          bgcolor: noRoutine ? SLATE : "transparent",
          "&:hover": { bgcolor: noRoutine ? SLATE_DARK : SLATE_TINT },
        }}
      />
    </Box>
  );
}
