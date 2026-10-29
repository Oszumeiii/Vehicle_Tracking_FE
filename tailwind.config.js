import forms from '@tailwindcss/forms'
import containerQueries from '@tailwindcss/container-queries'

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: "class",
  theme: {
    extend: {
      colors: {
        "inverse-primary": "#b4c5ff",
        "secondary": "#565e74",
        "on-tertiary-fixed": "#002109",
        "secondary-fixed-dim": "#bec6e0",
        "on-primary-fixed": "#00174b",
        "on-secondary-fixed-variant": "#3f465c",
        "primary-fixed-dim": "#b4c5ff",
        "primary-container": "#2563eb",
        "outline": "#737686",
        "outline-variant": "#c3c6d7",
        "tertiary-fixed": "#7ffc97",
        "surface-container-low": "#eff4ff",
        "tertiary-fixed-dim": "#62df7d",
        "on-primary-container": "#eeefff",
        "surface-container-high": "#dce9ff",
        "on-tertiary": "#ffffff",
        "on-secondary": "#ffffff",
        "surface-variant": "#d3e4fe",
        "on-error-container": "#93000a",
        "error-container": "#ffdad6",
        "tertiary-container": "#007f36",
        "secondary-container": "#dae2fd",
        "surface-tint": "#0053db",
        "on-primary": "#ffffff",
        "on-error": "#ffffff",
        "on-surface": "#0b1c30",
        "primary-fixed": "#dbe1ff",
        "surface-container-highest": "#d3e4fe",
        "surface-bright": "#f8f9ff",
        "on-surface-variant": "#434655",
        "surface-dim": "#cbdbf5",
        "on-background": "#0b1c30",
        "on-secondary-container": "#5c647a",
        "primary": "#004ac6",
        "on-tertiary-fixed-variant": "#005320",
        "surface-container": "#e5eeff",
        "on-secondary-fixed": "#131b2e",
        "surface-container-lowest": "#ffffff",
        "on-primary-fixed-variant": "#003ea8",
        "inverse-on-surface": "#eaf1ff",
        "on-tertiary-container": "#c7ffca",
        "tertiary": "#006329",
        "error": "#ba1a1a",
        "inverse-surface": "#213145",
        "background": "#f8f9ff",
        "surface": "#f8f9ff",
        "secondary-fixed": "#dae2fd"
      },
      borderRadius: {
        "DEFAULT": "0.125rem",
        "lg": "0.25rem",
        "xl": "0.5rem",
        "full": "0.75rem"
      },
      spacing: {
        "space-xl": "2rem",
        "margin": "1.25rem",
        "space-sm": "0.5rem",
        "space-md": "0.75rem",
        "space-xs": "0.25rem",
        "gutter": "1rem",
        "gutter-sm": "0.5rem",
        "space-lg": "1.25rem",
        "margin-sm": "0.75rem"
      },
      fontFamily: {
        "sans": ["Inter", "sans-serif"],
        "mono": ["JetBrains Mono", "monospace"],
        "label-md": ["Inter", "sans-serif"],
        "headline-md": ["Inter", "sans-serif"],
        "headline-sm": ["Inter", "sans-serif"],
        "headline-xl": ["Inter", "sans-serif"],
        "body-sm": ["Inter", "sans-serif"],
        "body-md": ["Inter", "sans-serif"],
        "label-sm": ["Inter", "sans-serif"],
        "code-sm": ["JetBrains Mono", "monospace"],
        "body-lg": ["Inter", "sans-serif"],
        "code-tabular": ["JetBrains Mono", "monospace"],
        "headline-lg": ["Inter", "sans-serif"]
      },
      fontSize: {
        "label-md": ["12px", { lineHeight: "16px", fontWeight: "500" }],
        "headline-md": ["18px", { lineHeight: "24px", letterSpacing: "-0.01em", fontWeight: "600" }],
        "headline-sm": ["15px", { lineHeight: "20px", fontWeight: "600" }],
        "headline-xl": ["28px", { lineHeight: "36px", letterSpacing: "-0.02em", fontWeight: "700" }],
        "body-sm": ["13px", { lineHeight: "18px", fontWeight: "400" }],
        "body-md": ["14px", { lineHeight: "20px", fontWeight: "400" }],
        "label-sm": ["12px", { lineHeight: "16px", letterSpacing: "0.02em", fontWeight: "500" }],
        "code-sm": ["12px", { lineHeight: "16px", fontWeight: "400" }],
        "body-lg": ["15px", { lineHeight: "22px", fontWeight: "400" }],
        "code-tabular": ["13px", { lineHeight: "16px", letterSpacing: "0.03em", fontWeight: "500" }],
        "headline-lg": ["22px", { lineHeight: "28px", letterSpacing: "-0.015em", fontWeight: "600" }]
      }
    }
  },
  plugins: [
    forms,
    containerQueries,
  ],
}
