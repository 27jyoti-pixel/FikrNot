const EMAIL_FORMAT = /^[A-Za-z0-9!#$%&'*+/=?^_`{|}~.-]+@[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?(?:\.[A-Za-z0-9](?:[A-Za-z0-9-]*[A-Za-z0-9])?)+$/;

export function getRegistrationEmailRequirements(email = "") {
  const value = String(email);
  const atIndex = value.lastIndexOf("@");
  const username = atIndex > 0 ? value.slice(0, atIndex) : "";
  const format = EMAIL_FORMAT.test(value) &&
    !username.startsWith(".") &&
    !username.endsWith(".") &&
    !username.includes("..");

  return {
    format,
    domain: value.endsWith("@gmail.com"),
    uppercase: /[A-Z]/.test(username),
    lowercase: /[a-z]/.test(username),
    number: /[0-9]/.test(username),
    special: /[!#$%&'*+/=?^_`{|}~-]/.test(username),
  };
}

export function getRegistrationPasswordRequirements(password = "") {
  const value = String(password);
  return {
    length: value.length >= 6,
    uppercase: /[A-Z]/.test(value),
    lowercase: /[a-z]/.test(value),
    number: /[0-9]/.test(value),
    special: /[^A-Za-z0-9\s]/.test(value),
  };
}

export const allRequirementsMet = (requirements) =>
  Object.values(requirements).every(Boolean);
