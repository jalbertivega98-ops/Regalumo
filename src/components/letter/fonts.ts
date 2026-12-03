import localFont from "next/font/local";

/** Las mismas letras que el PDF (SIL OFL, incluidas en assets/fonts), para que la vista previa sea fiel. */
export const cormorant = localFont({
  src: [
    { path: "../../../assets/fonts/cormorant-garamond-latin-500-normal.woff", weight: "500", style: "normal" },
    { path: "../../../assets/fonts/cormorant-garamond-latin-500-italic.woff", weight: "500", style: "italic" },
    { path: "../../../assets/fonts/cormorant-garamond-latin-700-normal.woff", weight: "700", style: "normal" },
  ],
  variable: "--font-carta",
  display: "swap",
});

export const greatVibes = localFont({
  src: "../../../assets/fonts/great-vibes-latin-400-normal.woff",
  variable: "--font-firma",
  display: "swap",
});
