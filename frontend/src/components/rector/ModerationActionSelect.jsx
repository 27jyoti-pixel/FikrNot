import { useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Check, ChevronDown } from "lucide-react";

const ACTIONS = [
  { value: "FLAGGED", label: "Flag for review" },
  { value: "INVALIDATED", label: "Invalidate report" },
  { value: "DUPLICATE", label: "Mark as duplicate" },
];

export default function ModerationActionSelect({ value, onChange, disabled = false }) {
  const id = useId();
  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const optionRefs = useRef([]);
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(Math.max(0, ACTIONS.findIndex((item) => item.value === value)));
  const [position, setPosition] = useState(null);
  const selectedIndex = Math.max(0, ACTIONS.findIndex((item) => item.value === value));
  const listId = `moderation-action-list-${id}`;

  useEffect(() => {
    if (!open) return undefined;
    const placeMenu = () => {
      const rect = triggerRef.current?.getBoundingClientRect();
      if (!rect) return;
      const pad = 8;
      const gap = 6;
      const desiredHeight = ACTIONS.length * 42 + 10;
      const below = Math.max(0, window.innerHeight - rect.bottom - pad - gap);
      const above = Math.max(0, rect.top - pad - gap);
      const openAbove = below < desiredHeight && above > below;
      const maxHeight = Math.min(desiredHeight, openAbove ? above : below);
      const width = Math.min(rect.width, window.innerWidth - pad * 2);
      const left = Math.max(pad, Math.min(rect.left, window.innerWidth - width - pad));
      setPosition({ left, width, maxHeight, top: openAbove ? Math.max(pad, rect.top - gap - maxHeight) : rect.bottom + gap });
    };
    const dismissOutside = (event) => {
      const menu = document.getElementById(listId);
      if (!rootRef.current?.contains(event.target) && !menu?.contains(event.target)) setOpen(false);
    };
    placeMenu();
    document.addEventListener("pointerdown", dismissOutside);
    window.addEventListener("resize", placeMenu);
    window.addEventListener("scroll", placeMenu, true);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      window.removeEventListener("resize", placeMenu);
      window.removeEventListener("scroll", placeMenu, true);
    };
  }, [listId, open]);

  useEffect(() => {
    if (open) optionRefs.current[activeIndex]?.scrollIntoView({ block: "nearest" });
  }, [activeIndex, open]);

  function choose(option) {
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  }

  function onKeyDown(event) {
    if (disabled) return;
    if (!open) {
      if (["ArrowDown", "ArrowUp", "Enter", " "].includes(event.key)) {
        event.preventDefault();
        setActiveIndex(selectedIndex);
        setOpen(true);
      }
      return;
    }
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      setActiveIndex((index) => (index + (event.key === "ArrowDown" ? 1 : -1) + ACTIONS.length) % ACTIONS.length);
    } else if (event.key === "Home" || event.key === "End") {
      event.preventDefault();
      setActiveIndex(event.key === "Home" ? 0 : ACTIONS.length - 1);
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      choose(ACTIONS[activeIndex]);
    } else if (event.key === "Escape") {
      event.preventDefault();
      setOpen(false);
    } else if (event.key === "Tab") {
      setOpen(false);
    }
  }

  const selected = ACTIONS[selectedIndex];
  return (
    <span ref={rootRef} className="moderation-action-select">
      <button
        ref={triggerRef}
        type="button"
        className="moderation-action-trigger"
        role="combobox"
        aria-labelledby="report-moderation-action-label"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-${activeIndex}` : undefined}
        disabled={disabled}
        onClick={() => {
          setActiveIndex(selectedIndex);
          setOpen((current) => !current);
        }}
        onKeyDown={onKeyDown}
      >
        <span>{selected.label}</span>
        <ChevronDown size={17} aria-hidden="true" />
      </button>
      {open && position && createPortal(
        <div
          id={listId}
          className="moderation-action-menu"
          role="listbox"
          aria-label="Moderation actions"
          style={{ left: position.left, top: position.top, width: position.width, maxHeight: position.maxHeight }}
        >
          {ACTIONS.map((option, index) => (
            <div
              ref={(node) => { optionRefs.current[index] = node; }}
              id={`${listId}-${index}`}
              key={option.value}
              role="option"
              aria-selected={option.value === value}
              tabIndex={-1}
              className={`moderation-action-option${option.value === value ? " is-selected" : ""}${index === activeIndex ? " is-active" : ""}`}
              onMouseDown={(event) => event.preventDefault()}
              onMouseEnter={() => setActiveIndex(index)}
              onClick={() => choose(option)}
            >
              <span>{option.label}</span>
              {option.value === value && <Check size={16} aria-hidden="true" />}
            </div>
          ))}
        </div>,
        document.body,
      )}
    </span>
  );
}
