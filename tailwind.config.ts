import type { Config } from "tailwindcss";

export default {
  darkMode: ["class"],
  content: ["./pages/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./app/**/*.{ts,tsx}", "./src/**/*.{ts,tsx}"],
  prefix: "",
  theme: {
    container: {
      center: true,
      padding: "1rem",
      screens: {
        sm: "640px",
        md: "768px",
        lg: "1024px",
      },
    },
    extend: {
      fontFamily: {
        sans: ["Pretendard", "-apple-system", "BlinkMacSystemFont", "system-ui", "sans-serif"],
      },
      // 앱(10TO10-FE) AppTextStyles 토큰. 굵기는 font-* 로 따로 지정한다.
      fontSize: {
        headnumber: ["28px", { lineHeight: "26px", letterSpacing: "-0.4px" }],
        "headline-main": ["24px", { lineHeight: "32px", letterSpacing: "-0.2px" }],
        headline: ["20px", { lineHeight: "28px", letterSpacing: "-0.2px" }],
        "title-lg": ["18px", { lineHeight: "26px", letterSpacing: "-0.4px" }],
        "title-md": ["16px", { lineHeight: "21px", letterSpacing: "-0.2px" }],
        "body-md": ["14px", { lineHeight: "20px", letterSpacing: "-0.2px" }],
        "body-sm": ["12px", { lineHeight: "18px", letterSpacing: "-0.2px" }],
        "caption-lg": ["13px", { lineHeight: "16px", letterSpacing: "-0.2px" }],
        "caption-md": ["11px", { lineHeight: "16px", letterSpacing: "-0.2px" }],
        "caption-ss": ["10px", { lineHeight: "14px", letterSpacing: "-0.2px" }],
      },
      colors: {
        // 앱(10TO10-FE) AppColors / AppPalette 와 같은 값
        app: {
          main: "#50E3C2",
          green: "#8DECD8",
          green2: "#4CCFB2",
          "primary-dark": "#2CC4A8",
          "primary-deep": "#167D68",
          "primary-70": "#BDF5EA",
          mint: "#E6FAF5",
          "mint-light": "#F2FFFC",
          yellow: "#F4BE37",
          "yellow-bg": "#FFF9E5",
          blue: "#15BDFF",
          "blue-bg": "#DFF5FF",
          purple: "#6C43D0",
          "purple-bg": "#F7F4FF",
          coral: "#B94636",
          "coral-bg": "#FFF0EC",
          error: "#EF4444",
          "error-strong": "#D12525",
          "error-bg": "#FFEFEF",
          favorite: "#E52E2E",
          text: "#242628",
          "text-body": "#4A4A4A",
          "text-sub": "#6F7173",
          "text-disabled": "#A1A3A5",
          gray: {
            50: "#F5F5F5",
            100: "#ECEEF0",
            200: "#D6D6D6",
            300: "#BABCBE",
            400: "#A1A3A5",
            500: "#9B9B9B",
            600: "#6F7173",
            700: "#56585A",
            800: "#4A4A4A",
            900: "#1A1A1A",
          },
        },
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        gutter: "hsl(var(--gutter))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        edumap: {
          mint: "#50E3C2",
          "mint-light": "#E9FBF7",
          "mint-dark": "#2BC9A4",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
        xl: "0.75rem",
        "2xl": "1rem",
      },
      keyframes: {
        "accordion-down": {
          from: { height: "0" },
          to: { height: "var(--radix-accordion-content-height)" },
        },
        "accordion-up": {
          from: { height: "var(--radix-accordion-content-height)" },
          to: { height: "0" },
        },
        "fade-up": {
          from: { opacity: "0", transform: "translateY(8px)" },
          to: { opacity: "1", transform: "translateY(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "200% 0" },
          "100%": { backgroundPosition: "-200% 0" },
        },
        "typing-dot": {
          "0%, 60%, 100%": { opacity: "0.35", transform: "scale(0.85)" },
          "30%": { opacity: "1", transform: "scale(1.15)" },
        },
      },
      animation: {
        "accordion-down": "accordion-down 0.2s ease-out",
        "accordion-up": "accordion-up 0.2s ease-out",
        "fade-up": "fade-up 0.45s ease-out",
        shimmer: "shimmer 1.4s infinite",
        "typing-dot": "typing-dot 1.2s infinite ease-in-out",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
} satisfies Config;
