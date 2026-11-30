const EMAIL_VALIDATION_MESSAGE =
  'Email must end with @gmail.com and contain at least one uppercase letter, lowercase letter, number and special character before the domain.';
const PASSWORD_VALIDATION_MESSAGE =
  'Password must be at least 6 characters long and contain an uppercase letter, lowercase letter, number and special character.';

const isRegistrationEmailValid = (email) => {
  if (typeof email !== 'string') return false;
  const atIndex = email.lastIndexOf('@');
  if (atIndex < 1 || !email.endsWith('@gmail.com')) return false;

  const username = email.slice(0, atIndex);
  return /[A-Z]/.test(username) &&
    /[a-z]/.test(username) &&
    /[0-9]/.test(username) &&
    /[!#$%&'*+/=?^_`{|}~-]/.test(username);
};

const isRegistrationPasswordValid = (password) =>
  typeof password === 'string' &&
  password.length >= 6 &&
  /[A-Z]/.test(password) &&
  /[a-z]/.test(password) &&
  /[0-9]/.test(password) &&
  /[^A-Za-z0-9\s]/.test(password);

module.exports = {
  EMAIL_VALIDATION_MESSAGE,
  PASSWORD_VALIDATION_MESSAGE,
  isRegistrationEmailValid,
  isRegistrationPasswordValid
};
