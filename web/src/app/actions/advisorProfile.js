"use server";

import { supabase } from "@/lib/supabase";

// The columns that `user_metadata` has now. The backend advisor chat reads them
// (app/api/advisor_chat.py, _build_profile and _build_environmental_context).
const CORE_COLUMNS = [
  "first_name",
  "location",
  "texture",
  "density",
  "moisture_behaviour",
  "humidity_response",
  "hair_goals",
  "scalp",
  "damage",
];

// The new profile builder fields. `user_metadata` does not have these columns
// yet. One unknown column makes Supabase reject a whole upsert, so these go in
// a second upsert. When the columns exist, they save with no code change.
const EXTRA_COLUMNS = [
  "emirate",
  "main_concern",
  "current_products",
  "gender",
  "hair_length",
  "in_ac",
  "has_filtration",
  "hair_photo_url",
];

const pick = (profile, columns) =>
  Object.fromEntries(
    columns
      .filter((c) => profile[c] !== undefined && profile[c] !== null && profile[c] !== "")
      .map((c) => [c, profile[c]])
  );

/**
 * Saves the profile builder answers to Supabase `user_metadata` one time,
 * when the guest finishes the builder.
 *
 * @param {string} userId - The guest ID from useAdvisorChat (28 characters, [A-Za-z0-9]).
 * @param {Object} profile - The result of buildAdvisorProfile (utils/advisorProfile.js).
 * @returns {Promise<{success: boolean, extrasSaved?: boolean, error?: string}>}
 */
export async function saveAdvisorProfile(userId, profile) {
  if (typeof userId !== "string" || !/^[A-Za-z0-9_-]{8,128}$/.test(userId)) {
    return { success: false, error: "A valid user ID is required" };
  }
  if (!profile || typeof profile !== "object") {
    return { success: false, error: "A profile is required" };
  }

  const { error: coreError } = await supabase
    .from("user_metadata")
    .upsert(
      { user_id: userId, ...pick(profile, CORE_COLUMNS), updated_at: new Date().toISOString() },
      { onConflict: "user_id" }
    );

  if (coreError) {
    console.error("[saveAdvisorProfile] The profile was not saved:", coreError.message);
    return { success: false, error: coreError.message };
  }

  const extras = pick(profile, EXTRA_COLUMNS);
  if (Object.keys(extras).length === 0) {
    return { success: true, extrasSaved: true };
  }

  const { error: extrasError } = await supabase
    .from("user_metadata")
    .upsert({ user_id: userId, ...extras }, { onConflict: "user_id" });

  if (extrasError) {
    console.error(
      "[saveAdvisorProfile] The core profile saved, but the new fields did not. " +
        `Add these columns to user_metadata: ${Object.keys(extras).join(", ")}. ` +
        `Supabase said: ${extrasError.message}`
    );
    return { success: true, extrasSaved: false };
  }

  return { success: true, extrasSaved: true };
}
