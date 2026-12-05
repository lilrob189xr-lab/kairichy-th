import { Cormorant_Garamond, Inter, IBM_Plex_Sans_Thai, Noto_Sans_Thai } from "next/font/google";

// Shared by the Thai and English root layouts (moved unchanged from the original src/app/layout.tsx).
const cormorant = Cormorant_Garamond({ subsets: ["latin"], weight: ["300", "400", "500", "600"], variable: "--font-cormorant", display: "swap" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });
const plexThai = IBM_Plex_Sans_Thai({ subsets: ["thai", "latin"], weight: ["300", "400", "500", "600"], variable: "--font-plex-thai", display: "swap" });
const notoThai = Noto_Sans_Thai({ subsets: ["thai"], variable: "--font-noto-thai", display: "swap" });

export const fontClassNames = `${cormorant.variable} ${inter.variable} ${plexThai.variable} ${notoThai.variable}`;
