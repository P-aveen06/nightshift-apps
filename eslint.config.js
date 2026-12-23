import js from "@eslint/js";
import sonarjs from "eslint-plugin-sonarjs";
import globals from "globals";

export default [
    { ignores: ["node_modules/", "site/", ".apps/", ".build/", ".test/"] },
    js.configs.recommended,
    sonarjs.configs.recommended,
    { rules: { "no-unused-vars": ["error", { argsIgnorePattern: "^_" }] } },
    { files: ["src/**/*.js", "pages/**/*.js"], languageOptions: { globals: globals.browser } },
    { files: ["scripts/**/*.js", "test/**/*.js"], languageOptions: { globals: globals.node } },
];
