import { defineEcConfig } from "@astrojs/starlight/expressive-code";

export default defineEcConfig({
  // Starlight applies its UI theme colors before this supported hook.
  // Give both light editor and terminal frames the same warm paper so
  // their syntax tokens retain contrast on the actual code surface.
  customizeTheme(theme) {
    if (theme.type === "light") {
      theme.styleOverrides.frames = {
        ...theme.styleOverrides.frames,
        editorBackground: "#f5efe0",
        terminalBackground: "#f5efe0",
      };
    }
    return theme;
  },
});
