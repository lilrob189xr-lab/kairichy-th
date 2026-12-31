// Server-only: true when the Google Places API key is set for this build.
// Home and Locations pages are static, so this is read at build time.
// Adding GOOGLE_PLACES_API_KEY in Vercel shows the reviews again on the next deploy, with no code change.
export const googleReviewsEnabled = (): boolean => Boolean(process.env.GOOGLE_PLACES_API_KEY?.trim());
