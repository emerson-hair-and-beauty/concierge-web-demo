import { calculatePorosityLevel } from "@/utils/porosityScoring";
import { UAE_COUNTRY, HAIR_LENGTH_OPTIONS } from "@/constants/onboardingData";

// "Medium (shoulder to mid-back)" for the value "medium". A value that is not
// in the list (for example, from an older version of the builder) shows as it is.
const hairLengthText = (value) => {
  const option = HAIR_LENGTH_OPTIONS.find((o) => o.value === value);
  return option ? `${option.label} (${option.description.toLowerCase()})` : value;
};

// Turns the profile builder answers (useOnboardingStore selections) into one
// flat profile. The keys match the Supabase `user_metadata` columns, because
// the backend advisor chat reads the profile from that table.
export function buildAdvisorProfile(selections = {}) {
  const porosity =
    selections.hair_porosity && Object.values(selections.hair_porosity).some(Boolean)
      ? calculatePorosityLevel(selections.hair_porosity)
      : selections.moisture_behaviour || null;

  return {
    first_name: selections.first_name?.trim() || null,
    emirate: selections.emirate || null,
    location: selections.emirate ? UAE_COUNTRY : selections.location || null,
    gender: selections.gender || null,
    hair_length: selections.hair_length || null,
    hair_photo_url: selections.hair_photo_url || null,
    texture: selections.texture || null,
    density: selections.density || null,
    moisture_behaviour: porosity,
    humidity_response: selections.humidity_response || null,
    scalp: selections.scalp_condition || null,
    damage: selections.is_damaged || null,
    in_ac: selections.in_ac || null,
    has_filtration: selections.has_filtration || null,
    hair_goals: Array.isArray(selections.hair_goals) ? selections.hair_goals : [],
    main_concern: selections.main_concern || null,
    current_products: selections.current_products?.trim() || null,
  };
}

// True when the guest finished the builder. The builder makes these fields required.
export function isProfileComplete(profile) {
  return !!(profile?.texture && profile?.moisture_behaviour && profile?.main_concern);
}

// The first chat message after the builder. It gives the backend the profile
// as plain facts. It does not ask for a routine, because the backend first asks
// a question that tests its most likely cause.
export function buildProfileMessage(profile) {
  const facts = [
    ["Name", profile.first_name],
    ["Location", profile.emirate ? `${profile.emirate}, UAE` : profile.location],
    ["Curl pattern", profile.texture],
    ["Density", profile.density],
    ["Hair length", hairLengthText(profile.hair_length)],
    ["Porosity", profile.moisture_behaviour],
    ["In humid weather", profile.humidity_response],
    ["Scalp", profile.scalp],
    ["Chemical treatment in the last 24 months", profile.damage],
    ["Time in air conditioning", profile.in_ac],
    ["Water filter", profile.has_filtration],
    ["Goals", profile.hair_goals?.length ? profile.hair_goals.join(", ") : null],
    ["Main concern", profile.main_concern],
    ["Current products", profile.current_products || "Not given"],
  ];

  return [
    "Here is my curl profile.",
    ...facts.filter(([, value]) => value).map(([label, value]) => `${label}: ${value}.`),
  ].join(" ");
}

// The shape that syncAdvisorRoutineToKlaviyo (app/actions/klaviyo.js) expects.
export function buildKlaviyoIntake(profile) {
  if (!profile) return {};
  return {
    hair_type: profile.texture,
    hair_type_label: profile.texture,
    porosity: profile.moisture_behaviour,
    porosity_label: profile.moisture_behaviour,
    concern: profile.main_concern,
    concern_label: profile.main_concern,
    current_products: profile.current_products,
  };
}
