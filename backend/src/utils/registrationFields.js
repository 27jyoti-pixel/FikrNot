const academicPrograms = require('../../../shared/academicPrograms.json');

const isPhoneValid = (phone) =>
  typeof phone === 'string' && /^\d{10}$/.test(phone);

const isStudentIdValid = (studentId) =>
  typeof studentId === 'string' && /^[A-Za-z0-9]+$/.test(studentId);

const isRoomNumberValid = (roomNumber) =>
  typeof roomNumber === 'string' && /^\d{3}$/.test(roomNumber);

const isCourseValid = (course) =>
  typeof course === 'string' && Object.hasOwn(academicPrograms, course);

const isDepartmentValid = (course, department) =>
  typeof department === 'string' &&
  Array.isArray(academicPrograms[course]) &&
  academicPrograms[course].includes(department);

const isYearValid = (year) =>
  (typeof year === 'string' || typeof year === 'number') &&
  /^\d+$/.test(String(year)) &&
  Number(year) >= 1;

module.exports = {
  academicPrograms,
  isPhoneValid,
  isStudentIdValid,
  isRoomNumberValid,
  isCourseValid,
  isDepartmentValid,
  isYearValid
};
