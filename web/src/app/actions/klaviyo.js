"use server";

/**
 * Server action to sync user profile data to Klaviyo.
 * This runs securely on the server, so we can use the Private API Key.
 */
export async function syncToKlaviyo(profileData) {
  // Support both KLAVIYO_PRIVATE_KEY and KLAVIYO_PRIVATE_API_KEY
  const privateKey = process.env.KLAVIYO_PRIVATE_API_KEY || process.env.KLAVIYO_PRIVATE_KEY;
  const listId = process.env.KLAVIYO_LIST_ID;

  if (!privateKey) {
    console.error("Klaviyo API Key is missing from environment variables.");
    return { success: false, error: "Configuration error" };
  }

  const {
    email,
    first_name,
    location,
    gender,
    hair_length,
    texture,
    density,
    moisture_behaviour,
    humidity_response,
    hair_goals,
    hair_photo_url,
  } = profileData;

  const headers = {
    Authorization: `Klaviyo-API-Key ${privateKey}`,
    accept: "application/vnd.api+json",
    "content-type": "application/vnd.api+json",
    revision: "2024-02-15",
  };

  let profileId = null;

  // 1. Create or Update Profile in Klaviyo
  try {
    const profileResponse = await fetch("https://a.klaviyo.com/api/profiles/", {
      method: "POST",
      headers,
      body: JSON.stringify({
        data: {
          type: "profile",
          attributes: {
            email: email,
            first_name: first_name,
            properties: {
              Country: location,
              Gender: gender,
              "Hair Length": hair_length,
              "Curl Pattern": texture,
              "Hair Density": density,
              "Moisture Behaviour": moisture_behaviour,
              "Humidity Response": humidity_response,
              "Hair Goals": hair_goals,
              "Hair Photo": hair_photo_url,
            },
          },
        },
      }),
    });

    const profileJson = await profileResponse.json();

    if (profileResponse.ok) {
      profileId = profileJson.data?.id;
    } else if (profileResponse.status === 409) {
      // Profile already exists, fetch the ID by searching for the email
      console.log(`Profile with email ${email} already exists. Fetching ID...`);
      const searchResponse = await fetch(`https://a.klaviyo.com/api/profiles/?filter=equals(email,"${email}")`, {
        method: "GET",
        headers,
      });
      const searchJson = await searchResponse.json();
      profileId = searchJson.data?.[0]?.id;
      
      // Also update the existing profile with the new hair data
      if (profileId) {
        await fetch(`https://a.klaviyo.com/api/profiles/${profileId}/`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            data: {
              type: "profile",
              id: profileId,
              attributes: {
                properties: {
                  Country: location,
                  Gender: gender,
                  "Hair Length": hair_length,
                  "Curl Pattern": texture,
                  "Hair Density": density,
                  "Moisture Behaviour": moisture_behaviour,
                  "Humidity Response": humidity_response,
                  "Hair Goals": hair_goals,
                  "Hair Photo": hair_photo_url,
                },
              },
            },
          }),
        });
      }
    } else {
      console.error("Klaviyo Profile API error:", profileJson);
      throw new Error(profileJson.errors?.[0]?.detail || "Failed to sync profile");
    }

    // 2. Add to List if listId is provided
    if (listId && profileId) {
      const listResponse = await fetch(`https://a.klaviyo.com/api/lists/${listId}/relationships/profiles/`, {
        method: "POST",
        headers,
        body: JSON.stringify({
          data: [{ type: "profile", id: profileId }],
        }),
      });

      if (!listResponse.ok) {
        const listJson = await listResponse.json();
        // If profile is already in the list, Klaviyo returns a conflict, which is fine
        if (listResponse.status !== 409) {
          console.warn("Klaviyo List API warning:", listJson);
        }
      }
    }

    return { success: true };
  } catch (error) {
    console.error("Sync to Klaviyo failed:", error);
    return { success: false, error: error.message };
  }
}

/**
 * Server action to sync a guest's Curl Concierge chat intake and recommended
 * routine/products to Klaviyo at the end of the advisor chat.
 */
export async function syncAdvisorRoutineToKlaviyo({
  email,
  intake = {},
  products = [],
  routineSummary = "",
}) {
  const trimmedEmail = (email || "").trim();
  if (!trimmedEmail) {
    return { success: false, error: "Email is required" };
  }

  const privateKey = process.env.KLAVIYO_PRIVATE_API_KEY || process.env.KLAVIYO_PRIVATE_KEY;
  const listId = process.env.KLAVIYO_LIST_ID;

  if (!privateKey) {
    console.error("Klaviyo API Key is missing from environment variables.");
    return { success: false, error: "Email service is not configured yet." };
  }

  const headers = {
    Authorization: `Klaviyo-API-Key ${privateKey}`,
    accept: "application/vnd.api+json",
    "content-type": "application/vnd.api+json",
    revision: "2024-02-15",
  };

  // Only include non-empty properties so existing Klaviyo profile fields are preserved.
  const properties = {
    "Advisor Source": "Curl Concierge Chat",
  };
  if (intake.hair_type_label || intake.hair_type) {
    properties["Curl Pattern"] = intake.hair_type_label || intake.hair_type;
  }
  if (intake.porosity_label || intake.porosity) {
    properties["Moisture Behaviour"] = intake.porosity_label || intake.porosity;
  }
  if (intake.concern_label || intake.concern) {
    properties["Primary Hair Concern"] = intake.concern_label || intake.concern;
  }
  if (intake.current_products) {
    properties["Current Hair Products"] = intake.current_products;
  }
  if (Array.isArray(products) && products.length > 0) {
    properties["Recommended Products"] = products
      .map((p) => [p.brand, p.name].filter(Boolean).join(" — ") || p.name)
      .filter(Boolean);
    const productLinks = products
      .filter((p) => p.url)
      .map((p) => `${p.name}: ${p.url}`);
    if (productLinks.length > 0) {
      properties["Recommended Product Links"] = productLinks;
    }
  }
  if (routineSummary) {
    properties["Advisor Routine Summary"] = routineSummary.slice(0, 1500);
  }

  let profileId = null;

  try {
    const profileResponse = await fetch("https://a.klaviyo.com/api/profiles/", {
      method: "POST",
      headers,
      body: JSON.stringify({
        data: {
          type: "profile",
          attributes: {
            email: trimmedEmail,
            properties,
          },
        },
      }),
    });

    const profileJson = await profileResponse.json();

    if (profileResponse.ok) {
      profileId = profileJson.data?.id;
    } else if (profileResponse.status === 409) {
      profileId = profileJson.errors?.[0]?.meta?.duplicate_profile_id || null;

      if (!profileId) {
        const searchResponse = await fetch(
          `https://a.klaviyo.com/api/profiles/?filter=equals(email,"${encodeURIComponent(trimmedEmail)}")`,
          { method: "GET", headers }
        );
        const searchJson = await searchResponse.json();
        profileId = searchJson.data?.[0]?.id;
      }

      if (profileId) {
        await fetch(`https://a.klaviyo.com/api/profiles/${profileId}/`, {
          method: "PATCH",
          headers,
          body: JSON.stringify({
            data: {
              type: "profile",
              id: profileId,
              attributes: { properties },
            },
          }),
        });
      }
    } else {
      console.error("Klaviyo Profile API error:", profileJson);
      throw new Error(profileJson.errors?.[0]?.detail || "Failed to save email");
    }

    if (listId && profileId) {
      const listResponse = await fetch(
        `https://a.klaviyo.com/api/lists/${listId}/relationships/profiles/`,
        {
          method: "POST",
          headers,
          body: JSON.stringify({
            data: [{ type: "profile", id: profileId }],
          }),
        }
      );

      if (!listResponse.ok && listResponse.status !== 409) {
        const listJson = await listResponse.json().catch(() => ({}));
        console.warn("Klaviyo List API warning:", listJson);
      }
    }

    return { success: true };
  } catch (error) {
    console.error("Sync advisor routine to Klaviyo failed:", error);
    return { success: false, error: error.message || "Could not save your email right now." };
  }
}

