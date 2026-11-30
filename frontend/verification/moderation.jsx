import React from "react";
import { createRoot } from "react-dom/client";
import ModerationControl from "../src/components/rector/ModerationControl.jsx";
import "../src/styles/index.css";

const root = document.querySelector("#root");
createRoot(root).render(<ModerationControl type="found" id="verification-only" />);

const results = document.querySelector("#results");
const waitForRender = () => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve)));
const fail = (message) => { throw new Error(message); };
const assert = (condition, message) => { if (!condition) fail(message); };
const click = (selector) => {
  const element = document.querySelector(selector);
  assert(element, `Missing element: ${selector}`);
  element.click();
  return element;
};
const press = (element, key) => element.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));

document.querySelector("#run-checks").addEventListener("click", async () => {
  const passed = [];
  const check = (condition, message) => { assert(condition, message); passed.push(message); };
  results.textContent = "Running…";
  try {
    click(".moderation-panel button.button");
    await waitForRender();
    const trigger = document.querySelector(".moderation-action-trigger");
    const textarea = document.querySelector(".moderation-reason");
    check(trigger?.getAttribute("role") === "combobox", "Action trigger exposes combobox semantics.");
    check(document.querySelector(".moderation-action-menu") === null, "Action menu starts closed.");

    const valueSetter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value").set;
    valueSetter.call(textarea, "Long reason text for scrolling. ".repeat(24));
    textarea.dispatchEvent(new InputEvent("input", { bubbles: true, inputType: "insertText" }));
    await waitForRender();
    const textareaStyle = getComputedStyle(textarea);
    check(textareaStyle.resize === "none", "Reason textarea cannot be resized.");
    check(parseFloat(textareaStyle.height) === 96, "Reason textarea computes to 96px high.");
    check(textareaStyle.overflowY === "auto" && textarea.scrollHeight > textarea.clientHeight, "Long reason text remains scrollable inside the field.");

    trigger.click();
    await waitForRender();
    let menu = document.querySelector(".moderation-action-menu");
    let options = [...menu.querySelectorAll('[role="option"]')];
    check(menu.getAttribute("role") === "listbox" && options.length === 3, "Opened menu is a three-option listbox.");
    const menuStyle = getComputedStyle(menu);
    const rect = menu.getBoundingClientRect();
    check(menuStyle.backgroundColor === "rgb(255, 254, 250)" && menuStyle.color === "rgb(33, 69, 54)", "Menu uses off-white and forest-green theme colors.");
    check(rect.width > 0 && rect.height > 0 && rect.top >= 0 && rect.left >= 0 && rect.bottom <= innerHeight && rect.right <= innerWidth, "Menu is visible within the viewport.");
    check(Number(menuStyle.zIndex) >= 10000, "Menu is layered above surrounding content.");

    options[2].dispatchEvent(new MouseEvent("mouseover", { bubbles: true, relatedTarget: document.body }));
    await waitForRender();
    options = [...document.querySelectorAll('.moderation-action-menu [role="option"]')];
    check(options[2].classList.contains("is-active") && getComputedStyle(options[2]).backgroundColor === "rgb(238, 243, 236)", "Pointer hover state uses pale sage without browser-blue highlight.");

    press(trigger, "Home");
    await waitForRender();
    press(trigger, "ArrowDown");
    await waitForRender();
    options = [...document.querySelectorAll('.moderation-action-menu [role="option"]')];
    check(options[1].classList.contains("is-active"), "Keyboard navigation moves to the next active option.");
    press(trigger, "Enter");
    await waitForRender();
    check(trigger.textContent.includes("Invalidate report"), "Keyboard selection updates the form action.");

    trigger.click();
    await waitForRender();
    let selected = document.querySelector('.moderation-action-menu [aria-selected="true"]');
    check(selected?.textContent.includes("Invalidate report") && getComputedStyle(selected).backgroundColor === "rgb(226, 235, 223)", "Selected option uses pale sage selected styling.");
    document.querySelector('.moderation-action-menu [role="option"]:last-child').click();
    await waitForRender();
    check(trigger.textContent.includes("Mark as duplicate"), "Pointer selection preserves the duplicate action value.");

    trigger.click();
    await waitForRender();
    press(trigger, "Escape");
    await waitForRender();
    check(document.querySelector(".moderation-action-menu") === null, "Escape dismisses the menu.");
    trigger.click();
    await waitForRender();
    press(trigger, "Tab");
    await waitForRender();
    check(document.querySelector(".moderation-action-menu") === null, "Tab dismisses the menu.");
    trigger.click();
    await waitForRender();
    document.querySelector(".moderation-panel h3").dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
    await waitForRender();
    check(document.querySelector(".moderation-action-menu") === null, "Clicking outside dismisses the menu.");

    results.textContent = `PASS (${passed.length})\n${passed.map((message) => `✓ ${message}`).join("\n")}`;
  } catch (error) {
    results.textContent = `FAIL\n${error.message}\n${passed.map((message) => `✓ ${message}`).join("\n")}`;
  }
});
