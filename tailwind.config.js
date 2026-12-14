/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        /**
         * Marca: amarelo-mel em superfícies e bordô nos tons escuros.
         * Os tons 600+ mantêm contraste forte para textos sobre fundos claros.
         */
        brasa: {
          50: "#fdf9ee",
          100: "#fbf0d2",
          200: "#f6e0a3",
          300: "#efc96a",
          400: "#e5ad38",
          500: "#d1911f",
          600: "#7f2540",
          700: "#6c1e36",
          800: "#591a2d",
          900: "#471525",
          950: "#2b0b16",
        },
        /**
         * Amarelo mel — acento quente para destaques, selos e ícones.
         * Use mel-700 ou superior para texto pequeno sobre fundo claro.
         */
        mel: {
          50: "#fdf9ee",
          100: "#fbf0d2",
          200: "#f6e0a3",
          300: "#efc96a",
          400: "#e5ad38",
          500: "#d1911f",
          600: "#b27516",
          700: "#8e5a13",
          800: "#714711",
          900: "#5a390f",
          950: "#2f1d06",
        },
        /**
         * Terracota — reservado a erros, cancelamentos e ações destrutivas.
         * Difere do bordô primário o suficiente para não confundir os estados.
         */
        vinho: {
          50: "#fcf4f1",
          100: "#fae6df",
          200: "#f4c9bd",
          300: "#e9a291",
          400: "#d9745d",
          500: "#c25038",
          600: "#a23a27",
          700: "#862f20",
          800: "#6f2b1f",
          900: "#5d271e",
          950: "#33110b",
        },
        /** Verde oliva — confirmações e pedidos entregues. */
        success: {
          50: "#f3f6f0",
          100: "#e6ecdf",
          200: "#ccd9c2",
          300: "#a9bf9d",
          400: "#82a073",
          500: "#628654",
          600: "#4c6d41",
          700: "#3d5735",
          800: "#33462d",
          900: "#2b3a27",
          950: "#141d12",
        },
        /**
         * Cinza seda — base neutra quente para superfícies, textos e bordas.
         * 400 em diante mantém contraste mínimo de 4,5:1 sobre o creme.
         */
        carvao: {
          50: "#f9f7f4",
          100: "#f1eee8",
          200: "#e5e0d8",
          300: "#cdc5b8",
          400: "#71695b",
          500: "#5f584c",
          600: "#4e483e",
          700: "#3e3931",
          800: "#2c2822",
          900: "#1e1b17",
          950: "#12100d",
        },
        creme: "#f4f1ec",
      },
      fontFamily: {
        display: ["'Fraunces'", "'Georgia'", "serif"],
        sans: ["'Inter'", "system-ui", "sans-serif"],
      },
      boxShadow: {
        card: "0 2px 4px rgba(18,16,13,0.04), 0 14px 34px -14px rgba(18,16,13,0.22)",
        float: "0 26px 70px -22px rgba(18,16,13,0.5)",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(12px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        "fade-in": {
          "0%": { opacity: "0" },
          "100%": { opacity: "1" },
        },
        "slide-in": {
          "0%": { transform: "translateX(-100%)" },
          "100%": { transform: "translateX(0)" },
        },
        shimmer: {
          "0%": { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.5s cubic-bezier(0.22, 1, 0.36, 1) both",
        "fade-in": "fade-in 0.3s ease-out both",
        "slide-in": "slide-in 0.35s cubic-bezier(0.22, 1, 0.36, 1) both",
        shimmer: "shimmer 2.5s linear infinite",
      },
    },
  },
  plugins: [],
};
