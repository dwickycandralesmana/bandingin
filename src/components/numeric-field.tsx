"use client";

import { useLayoutEffect, useRef } from "react";
import { X } from "lucide-react";
import {
  caretFromLogicalPosition,
  formatRupiahInput,
  parseQuantityPaste,
  parseRupiahEdit,
  parseRupiahPaste,
} from "@/lib/input";
import { cn } from "@/lib/utils";

export function NumericField({
  id,
  label,
  accessibleLabel,
  value,
  onChange,
  money = false,
  suffix,
  error,
  onBlur,
  placeholder = "0",
  className,
}: {
  id: string;
  label: string;
  accessibleLabel: string;
  value: string;
  onChange: (value: string) => void;
  money?: boolean;
  suffix?: string;
  error?: string;
  onBlur?: () => void;
  placeholder?: string;
  className?: string;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const display = money ? formatRupiahInput(value) : value;
  useLayoutEffect(() => {
    if (caret.current !== null && inputRef.current === document.activeElement) {
      inputRef.current?.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  });
  const editMoney = (text: string, position: number) => {
    const logical = text.slice(0, position).replace(/[^\d,-]/g, "").length;
    const next = parseRupiahEdit(text);
    caret.current = caretFromLogicalPosition(formatRupiahInput(next), logical);
    onChange(next);
    // Deleting only a separator may leave the value unchanged; restore immediately too.
    if (next === value && inputRef.current) {
      inputRef.current.value = display;
      inputRef.current.setSelectionRange(caret.current, caret.current);
      caret.current = null;
    }
  };
  return (
    <div className={cn("min-w-0", className)}>
      <label className="field-label" htmlFor={id}>
        {label}
        {suffix && <span className="ml-1 font-normal">({suffix})</span>}
      </label>
      <div
        className={cn(
          "input-shell",
          error &&
            "border-danger-foreground focus-within:ring-danger-foreground/15",
        )}
      >
        {money && (
          <span className="select-none text-sm font-medium text-muted-foreground">
            Rp
          </span>
        )}
        <input
          ref={inputRef}
          id={id}
          aria-label={accessibleLabel}
          aria-invalid={!!error}
          aria-describedby={error ? `${id}-error` : undefined}
          inputMode="decimal"
          autoComplete="off"
          spellCheck={false}
          enterKeyHint="next"
          placeholder={placeholder}
          value={display}
          onBlur={onBlur}
          maxLength={30}
          onPaste={(event) => {
            event.preventDefault();
            const field = event.currentTarget;
            const pasted = event.clipboardData.getData("text");
            const parsed = money
              ? parseRupiahPaste(pasted)
              : parseQuantityPaste(pasted);
            const fullSelection =
              field.selectionStart === 0 &&
              field.selectionEnd === field.value.length;
            if (fullSelection || !value) {
              caret.current = (
                money ? formatRupiahInput(parsed) : parsed
              ).length;
              onChange(parsed);
            } else {
              const replacement = money ? formatRupiahInput(parsed) : parsed;
              const text =
                field.value.slice(0, field.selectionStart ?? 0) +
                replacement +
                field.value.slice(field.selectionEnd ?? 0);
              if (money)
                editMoney(
                  text,
                  (field.selectionStart ?? 0) + replacement.length,
                );
              else onChange(text);
            }
          }}
          onKeyDown={(event) => {
            const field = event.currentTarget;
            const start = field.selectionStart ?? 0;
            if (
              money &&
              field.selectionStart === field.selectionEnd &&
              event.key === "Backspace" &&
              start > 1 &&
              display[start - 1] === "."
            ) {
              event.preventDefault();
              editMoney(
                display.slice(0, start - 2) + display.slice(start),
                start - 2,
              );
            } else if (
              money &&
              field.selectionStart === field.selectionEnd &&
              event.key === "Delete" &&
              display[start] === "."
            ) {
              event.preventDefault();
              editMoney(
                display.slice(0, start) + display.slice(start + 2),
                start,
              );
            }
          }}
          onChange={(event) => {
            let text = event.target.value;
            const position = event.target.selectionStart ?? text.length;
            if (money) {
              const data = (event.nativeEvent as InputEvent).data;
              if (data === "." && !text.includes(","))
                text = `${text.slice(0, position - 1)},${text.slice(position)}`;
              editMoney(text, position);
            } else onChange(text);
          }}
          className="min-w-0 w-full bg-transparent text-[20px] font-semibold tracking-tight text-foreground outline-none placeholder:font-normal placeholder:text-muted-foreground"
        />
        <button
          type="button"
          className={cn(
            "input-clear -my-2 -mr-3 flex size-11 shrink-0 cursor-pointer items-center justify-center rounded-lg text-muted-foreground hover:bg-muted",
            !value && "!invisible",
          )}
          aria-label={`Kosongkan ${accessibleLabel.toLowerCase()}`}
          onPointerDown={(event) => event.preventDefault()}
          onClick={() => {
            onChange("");
            inputRef.current?.focus();
          }}
        >
          <X className="size-3.5" />
        </button>
      </div>
      {error && (
        <p id={`${id}-error`} className="mt-1.5 text-xs text-danger-foreground">
          {error}
        </p>
      )}
    </div>
  );
}
