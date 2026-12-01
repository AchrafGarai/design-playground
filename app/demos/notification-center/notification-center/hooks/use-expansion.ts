// Which cards are expanded (decisions §8, §21).
//
// Uncontrolled cards live in an internal Set; controlled ones (an `expanded` prop) register themselves in
// `controls`. EVERY path that opens or closes a card (click, Enter, Escape, dismiss, single mode, handle.expand)
// goes through `requestExpanded`, which always calls the card's onExpandedChange and only writes internal state when
// the card is uncontrolled. That is what makes controlled mode trustworthy.
import * as React from "react";
import type { NotificationId } from "../api";
import type { StoredNotification } from "../store";

export interface ItemControl {
  controlled: boolean;
  value: boolean;
  onChange?: (expanded: boolean) => void;
}

export function useExpansion(itemsRef: React.RefObject<readonly StoredNotification[]>, mode: "single" | "multiple") {
  const [expandedSet, setExpandedSet] = React.useState<ReadonlySet<NotificationId>>(() => new Set());
  const setRef = React.useRef(expandedSet);
  setRef.current = expandedSet;
  const controls = React.useRef(new Map<NotificationId, ItemControl>());

  const isExpanded = React.useCallback((id: NotificationId) => {
    const ctl = controls.current.get(id);
    return ctl?.controlled ? ctl.value : setRef.current.has(id);
  }, []);

  const requestExpanded = React.useCallback(
    function request(id: NotificationId, value: boolean) {
      // Single mode: opening one closes the others, through the same path (so controlled ones are told).
      if (value && mode === "single") {
        for (const other of itemsRef.current ?? [])
          if (other.id !== id && isExpanded(other.id)) request(other.id, false);
      }
      if (isExpanded(id) === value) return;
      const ctl = controls.current.get(id);
      ctl?.onChange?.(value);
      if (ctl?.controlled) return;
      const next = new Set(setRef.current);
      if (value) next.add(id);
      else next.delete(id);
      setRef.current = next;
      setExpandedSet(next);
    },
    [itemsRef, mode, isExpanded],
  );

  return { expandedSet, isExpanded, requestExpanded, controls };
}
