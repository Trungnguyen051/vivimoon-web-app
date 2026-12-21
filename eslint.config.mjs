import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  {
    rules: {
      // The codebase's convention for discarding a destructured field is
      // `const { field: _field, ...rest } = obj` — an underscore prefix
      // marks it deliberate, same as unused function params.
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_", destructuredArrayIgnorePattern: "^_" },
      ],
    },
  },
  // Cross-component signals go through a zustand store or `sessionFlag`; #367 and #373
  // each added an ad-hoc one that was caught only at the final review of #365.
  {
    files: ["components/**", "features/**", "app/**"],
    ignores: [
      "**/*.test.{ts,tsx}",
      // The order handoff from checkout to its success page, not a flag.
      "app/[[]locale]/checkout/(flow)/checkout-view.tsx",
      "app/[[]locale]/checkout/success/success-view.tsx",
      "app/[[]locale]/checkout/(flow)/qr/[[]code]/qr-transfer-view.tsx",
    ],
    rules: {
      "no-restricted-syntax": [
        "error",
        { selector: "NewExpression[callee.name='CustomEvent']", message: "Use a zustand store, not a window CustomEvent." },
        { selector: "CallExpression[callee.object.name='window'][callee.property.name='dispatchEvent']", message: "Use a zustand store, not window.dispatchEvent." },
        // A breakpoint as a property key or matchMedia argument; `sizes` attribute strings are neither.
        { selector: "Property[key.value=/^\\(min-width:/]", message: "Use LG_UP from lib/utils/breakpoints." },
        { selector: "CallExpression[callee.property.name='matchMedia'] > Literal[value=/^\\(min-width:/]", message: "Use LG_UP from lib/utils/breakpoints." },
      ],
    },
  },
  {
    files: ["components/**", "features/**", "app/**"],
    ignores: [
      "features/session/**",
      "**/*.test.{ts,tsx}",
      "app/[[]locale]/checkout/(flow)/checkout-view.tsx",
      "app/[[]locale]/checkout/success/success-view.tsx",
      "app/[[]locale]/checkout/(flow)/qr/[[]code]/qr-transfer-view.tsx",
    ],
    rules: {
      "no-restricted-globals": ["error", { name: "sessionStorage", message: "Use sessionFlag from features/session." }],
      "no-restricted-properties": ["error", { object: "window", property: "sessionStorage", message: "Use sessionFlag from features/session." }],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // The agent harness keeps its worktrees here — a second full checkout of this repo,
    // nested inside it. Flat config walks dot-directories, so one appearing turns the
    // lint gate red with hundreds of errors from another branch's code. #125 taught the
    // test guards and vitest the same thing and missed this third door.
    ".claude/**",
  ]),
]);

export default eslintConfig;
