import assert from "node:assert/strict";
import test from "node:test";
import {
  allRequirementsMet,
  getRegistrationEmailRequirements,
  getRegistrationPasswordRequirements,
} from "./registrationValidation.js";

test("registration email requirements accept the specified Gmail pattern", () => {
  assert.equal(
    allRequirementsMet(getRegistrationEmailRequirements("Abc1#xyz@gmail.com")),
    true,
  );
});

test("registration email requirements reject every missing or invalid condition", () => {
  const invalidEmails = [
    "abc1#xyz@gmail.com",
    "ABC1#XYZ@gmail.com",
    "Abc#xyz@gmail.com",
    "Abc1xyz@gmail.com",
    "Abc1#xyz@example.com",
    "Abc1#xyz@gmail",
    "Abc..1#xyz@gmail.com",
  ];

  for (const email of invalidEmails) {
    assert.equal(
      allRequirementsMet(getRegistrationEmailRequirements(email)),
      false,
      email,
    );
  }
});

test("registration password requirements accept strong examples", () => {
  for (const password of ["Test@123", "Abc#12", "Strong!9"]) {
    assert.equal(
      allRequirementsMet(getRegistrationPasswordRequirements(password)),
      true,
      password,
    );
  }
});

test("registration password requirements reject short or incomplete passwords", () => {
  const invalidPasswords = [
    "abcdef",
    "ABC123",
    "Abc123",
    "Ab@1",
    "abcdef!1",
    "ABCDEF!1",
    "Abcdef!",
    "Abcdef1",
    "Abc 12",
  ];

  for (const password of invalidPasswords) {
    assert.equal(
      allRequirementsMet(getRegistrationPasswordRequirements(password)),
      false,
      password,
    );
  }
});
