import React, { useState } from "react";

import { Box, Typography, Card, Stack, Divider, Grid } from "@mui/material";
import {typographyStyles }from "@/styles/typographyStyles";

import { POROSITY_QUESTIONS } from "@/constants/onboardingData";
import useOnboardingStore from "@/hooks/useOnboardingStore";
import OnboardingIcon from "../onboarding/OnboardingIcon";
import { SURFACE, SLATE, SLATE_TINT, BORDER, questionTitleSx } from "@/styles/curlConcierge";

export default function PorosityStep() {
  const porosity = useOnboardingStore((s) => s.selections.hair_porosity);
  const setPorosity = useOnboardingStore((s) => s.setSelection);

  const handleSelect = (key, value) => {
    setPorosity("hair_porosity", {
      ...(porosity || {}),
      [key]: value,
    });
  };

  return (
    <Box sx={{ maxWidth: 600, mx: "auto" }}>
      {/* Header section instead of pagination buttons */}
      <Typography
        sx={{
          ...typographyStyles.h2,
          ...questionTitleSx,
          fontSize: { xs: "1.5rem", md: "2rem" },
          textAlign: "center",
          mb: 1,
        }}
      >
        Porosity
      </Typography>
      <Typography
        sx={{
          ...typographyStyles.caption,
          textAlign: "center",
          color: "text.secondary",
          mb: 4,
        }}
      >
        Porosity tells us how your hair absorbs and holds moisture. These next
        few questions help us personalise your routine. Answer based on how your
        hair behaves most of the time.
      </Typography>

      <Stack>
        {POROSITY_QUESTIONS.map((questionItem, index) => {
          const selected = porosity?.[questionItem.key] || null;

          return (
            <Box key={questionItem.key}>
              <Typography
                variant="subtitle1"
                mb={3}
                sx={{ ...typographyStyles.h4 }}
              >
                {`${index + 1}. ${questionItem.question}`}
              </Typography>

              <Grid container spacing={2}>
                {questionItem.options.map((option) => {
                  const isChecked = selected === option.value;
                  return (
                    <Grid item xs={12} sm={4} key={option.value}>
                      <Card
                        onClick={() =>
                          handleSelect(questionItem.key, option.value)
                        }
                        sx={{
                          cursor: "pointer",
                          border: isChecked
                            ? `2px solid ${SLATE}`
                            : `2px solid ${BORDER}`,
                          backgroundColor: isChecked ? SLATE_TINT : SURFACE,
                          boxShadow: isChecked ? 3 : 1,
                          display: "flex",
                          flexDirection: "row", // Horizontal on mobile initially
                          alignItems: "center",
                          px: 2,
                          py: 2,
                          gap: 2,
                          transition: "all 0.2s ease",
                          "&:hover": {
                            borderColor: SLATE,
                            backgroundColor: isChecked ? SLATE_TINT : "#FFF7F4",
                          },
                        }}
                        elevation={0}
                      >
                        <Box
                          sx={{
                            width: 48,
                            height: 48,
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0
                          }}
                        >
                          <OnboardingIcon type={option.icon} isChecked={isChecked} />
                        </Box>
                        <Box sx={{ display: "flex", flexDirection: "column", gap: 0.25 }}>
                          <Typography
                            sx={{
                              ...typographyStyles.caption,
                              fontWeight: isChecked ? 600 : 500,
                              color: isChecked ? SLATE : "text.primary",
                              fontSize: "0.9rem",
                              textAlign: "left",
                            }}
                          >
                            {option.label}
                          </Typography>
                          {option.description && (
                            <Typography
                              sx={{
                                fontSize: "0.75rem",
                                color: isChecked ? SLATE : "text.secondary",
                                textAlign: "left",
                                lineHeight: 1.3,
                              }}
                            >
                              {option.description}
                            </Typography>
                          )}
                        </Box>
                      </Card>
                    </Grid>
                  );
                })}
              </Grid>
              <Divider sx={{ my: 5 }} />
            </Box>
          );
        })}
      </Stack>
    </Box>
  );
}
