"use client";

import { useState, type ComponentProps } from "react";
import Icon from "./Icon";

/** A password box with a button to check what was typed. Put it inside its label. */
export default function PasswordInput(props: Omit<ComponentProps<"input">, "type" | "className">) {
  const [shown, setShown] = useState(false);

  return (
    <span className="relative block">
      <input
        {...props}
        type={shown ? "text" : "password"}
        // Shown passwords must not be auto-corrected or sent to a spell checker.
        autoCapitalize="none"
        spellCheck={false}
        className="field pr-12"
      />
      <button
        type="button"
        onClick={() => setShown(!shown)}
        aria-label={shown ? "Hide password" : "Show password"}
        title={shown ? "Hide password" : "Show password"}
        className="absolute inset-y-0 right-0 mt-1 flex w-11 items-center justify-center rounded-lg text-ink/60 hover:text-ink"
      >
        <Icon name={shown ? "eyeOff" : "eye"} className="size-5" />
      </button>
    </span>
  );
}
