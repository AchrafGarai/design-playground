// State that a parent may control (value + onChange) or leave to the component (defaultValue), like an input.
// Reusable for any open/expanded/selected prop. onChange fires in both modes.
import { useState } from "react";

type Options<T> = {
  value: T | undefined;
  defaultValue: T;
  onChange?: (value: T) => void;
};

export function useControllableState<T>({ value, defaultValue, onChange }: Options<T>) {
  const [internal, setInternal] = useState(defaultValue);
  const controlled = value !== undefined;

  const current = controlled ? value : internal;

  const setValue = (next: T) => {
    onChange?.(next);
    if (!controlled) setInternal(next);
  };

  return [current, setValue] as const;
}
