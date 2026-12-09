"use client";
import React from "react";
import {
  Box,
  Typography,
  TextField,
  MenuItem,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
} from "@mui/material";
import { typographyStyles } from "@/styles/typographyStyles";
import useOnboardingStore from "@/hooks/useOnboardingStore";
import { UAE_EMIRATES, UAE_COUNTRY, GENDER_OPTIONS, HAIR_LENGTH_OPTIONS } from "@/constants/onboardingData";
import { SURFACE, INK, BODY_TEXT, MUTED_TEXT, SLATE, BORDER, BORDER_STRONG, questionTitleSx } from "@/styles/curlConcierge";


export default function AboutYouStep() {
  const selections = useOnboardingStore((s) => s.selections);
  const setSelection = useOnboardingStore((s) => s.setSelection);

  const handleField = (key) => (e) => setSelection(key, e.target.value);

  // The guest picks an emirate. The country goes into `location`, because the
  // backend reads `location` as a country.
  const handleEmirate = (e) => {
    setSelection("emirate", e.target.value);
    setSelection("location", UAE_COUNTRY);
  };

  return (
    <Box sx={{ maxWidth: 520, mx: "auto" }}>
      <Typography
        sx={{
          ...typographyStyles.h2,
          ...questionTitleSx,
          fontSize: { xs: "1.5rem", md: "1.9rem" },
          mb: 0.5,
        }}
      >
        About You
      </Typography>
      <Typography
        sx={{
          fontSize: "0.9rem",
          color: MUTED_TEXT,
          mb: 3.5,
          lineHeight: 1.6,
        }}
      >
        Help us personalise your curl profile.
      </Typography>

      <Stack spacing={3}>
        {/* First Name */}
        <TextField
          label="First Name"
          variant="outlined"
          fullWidth
          value={selections.first_name || ""}
          onChange={handleField("first_name")}
          sx={fieldSx}
        />

        {/* Location */}
        <TextField
          label="Emirate"
          variant="outlined"
          select
          fullWidth
          value={selections.emirate || ""}
          onChange={handleEmirate}
          sx={fieldSx}
        >
          {UAE_EMIRATES.map((c) => (
            <MenuItem key={c} value={c}>
              {c}
            </MenuItem>
          ))}
        </TextField>

        {/* Gender */}
        <Box>
          <Typography
            sx={{
              fontSize: "0.8rem",
              fontWeight: 600,
              color: MUTED_TEXT,
              letterSpacing: "0.05em",
              mb: 1.5,
              textTransform: "uppercase",
            }}
          >
            Gender
          </Typography>
          <Box sx={{ display: "flex", flexWrap: "wrap", gap: 1.5 }}>
            {GENDER_OPTIONS.map((g) => (
              <Box
                key={g.value}
                onClick={() => setSelection("gender", g.value)}
                sx={{
                  px: 2.5,
                  py: 1,
                  borderRadius: "6px",
                  border: "1.5px solid",
                  borderColor:
                    selections.gender === g.value ? SLATE : BORDER_STRONG,
                  bgcolor:
                    selections.gender === g.value
                      ? "rgba(52, 64, 62, 0.07)"
                      : "transparent",
                  cursor: "pointer",
                  transition: "all 0.18s ease",
                  "&:hover": {
                    borderColor: SLATE,
                  },
                }}
              >
                <Typography
                  sx={{
                    fontSize: "0.9rem",
                    fontWeight: selections.gender === g.value ? 700 : 500,
                    color: selections.gender === g.value ? SLATE : BODY_TEXT,
                  }}
                >
                  {g.label}
                </Typography>
              </Box>
            ))}
          </Box>
        </Box>

        {/* Hair Length */}
        <Box>
          <Typography
            sx={{
              fontSize: "0.8rem",
              fontWeight: 600,
              color: MUTED_TEXT,
              letterSpacing: "0.05em",
              mb: 1.5,
              textTransform: "uppercase",
            }}
          >
            Hair Length
          </Typography>
          <Stack spacing={1}>
            {HAIR_LENGTH_OPTIONS.map((opt) => (
              <Box
                key={opt.value}
                onClick={() => setSelection("hair_length", opt.value)}
                sx={{
                  px: 2.5,
                  py: 1.5,
                  borderRadius: "8px",
                  border: "1.5px solid",
                  borderColor:
                    selections.hair_length === opt.value
                      ? SLATE
                      : BORDER,
                  bgcolor:
                    selections.hair_length === opt.value
                      ? "rgba(52, 64, 62, 0.07)"
                      : SURFACE,
                  cursor: "pointer",
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  transition: "all 0.18s ease",
                  "&:hover": {
                    borderColor: SLATE,
                  },
                }}
              >
                <Typography
                  sx={{
                    fontSize: "0.9rem",
                    fontWeight: selections.hair_length === opt.value ? 700 : 500,
                    color:
                      selections.hair_length === opt.value ? SLATE : INK,
                  }}
                >
                  {opt.label}
                </Typography>
                <Typography sx={{ fontSize: "0.78rem", color: MUTED_TEXT }}>
                  {opt.description}
                </Typography>
              </Box>
            ))}
          </Stack>
        </Box>
      </Stack>
    </Box>
  );
}

const fieldSx = {
  "& .MuiOutlinedInput-root": {
    borderRadius: "8px",
    bgcolor: SURFACE,
    "&.Mui-focused .MuiOutlinedInput-notchedOutline": {
      borderColor: SLATE,
    },
  },
  "& .MuiInputLabel-root.Mui-focused": {
    color: SLATE,
  },
};
