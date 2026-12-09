import { Box, Card, Typography } from "@mui/material";
import { typographyStyles } from "../../styles/typographyStyles";
import RadioButtonCheckedIcon from "@mui/icons-material/RadioButtonChecked";
import RadioButtonUncheckedIcon from "@mui/icons-material/RadioButtonUnchecked";
import OnboardingIcon from "./OnboardingIcon";
import { SURFACE, SLATE, SLATE_TINT, BORDER } from "@/styles/curlConcierge";

export default function RadioOptionCard({ option, isChecked }) {
  const isImagePath = typeof option.icon === "string" && (option.icon.startsWith("/") || option.icon.startsWith("http"));
  const isIconIdentifier = typeof option.icon === "string" && !isImagePath;

  return (
    <Card
      sx={{
        display: "flex",
        flexDirection: "row",
        alignItems: "center",
        p: { xs: 2, md: 3 },
        gap: { xs: 2, md: 3 },
        userSelect: "none",
        borderRadius: "8px",
        backgroundColor: isChecked ? SLATE_TINT : SURFACE,
        border: isChecked ? `2px solid ${SLATE}` : `2px solid ${BORDER}`,
        WebkitTapHighlightColor: "transparent",
        transition: "background-color 0.2s, border-color 0.2s",
        boxShadow: "none",
        "&:hover": {
          borderColor: SLATE,
          backgroundColor: isChecked ? SLATE_TINT : "#FFF7F4",
        },
      }}
    >
      {/* Icon Section */}
      <Box sx={{ 
        display: "flex", 
        width: 64,
        height: 64,
        alignItems: "center",
        justifyContent: "center",
        flexShrink: 0
      }}>
        {isImagePath ? (
          <Box
            component="img"
            src={option.icon}
            alt={option.label}
            sx={{
              width: "100%",
              height: "100%",
              objectFit: "contain",
              mixBlendMode: "multiply", 
              opacity: isChecked ? 1 : 0.85, 
              transition: "all 0.3s ease",
              transform: isChecked ? "scale(1.1)" : "scale(1)",
            }}
          />
        ) : isIconIdentifier ? (
          <OnboardingIcon type={option.icon} isChecked={isChecked} />
        ) : (
          option.icon
        )}
      </Box>

      {/* Text Section */}
      <Box sx={{ flex: 1, textAlign: "left" }}>
        <Typography
          variant="subtitle1"
          sx={{
            ...typographyStyles,
            fontWeight: 600,
            color: isChecked ? SLATE : "text.primary",
          }}
        >
          {option.label}
        </Typography>
        <Typography
          variant="body2"
          sx={{
            ...typographyStyles,
            color: "text.secondary",
            fontSize: { xs: "0.8rem", sm: "0.875rem" },
          }}
        >
          {option.description}
        </Typography>
      </Box>

      {/* Radio Button Section */}
      <Box sx={{ display: "flex" }}>
        {isChecked ? (
          <RadioButtonCheckedIcon sx={{ color: SLATE }} />
        ) : (
          <RadioButtonUncheckedIcon
            // 3.5:1 contrast on the card. A paler circle is hard to see.
            sx={{ color: "rgba(43, 39, 37, 0.55)" }}
          />
        )}
      </Box>
    </Card>
  );
}
