import academicPrograms from "../../../shared/academicPrograms.json" with { type: "json" };

export const registrationCourses = Object.keys(academicPrograms);
export const registrationDepartments = [...new Set(Object.values(academicPrograms).flat())];

export function getRegistrationDepartmentOptions(course) {
  const courseKey = typeof course === "string" ? course.trim() : "";
  const departments = academicPrograms[courseKey];

  if (!Array.isArray(departments)) return [];

  return departments.map((department) => ({
    value: department,
    label: department,
  }));
}

export function updateRegistrationCourse(form, course) {
  return { ...form, course, department: "" };
}

export function updateRegistrationDepartment(form, department) {
  return { ...form, department };
}

export function validateRegistrationFields({
  phone = "",
  studentId = "",
  roomNumber = "",
  course = "",
  department = "",
  year = "",
}) {
  const errors = {};

  if (phone && (typeof phone !== "string" || !/^\d{10}$/.test(phone))) {
    errors.phone = "Enter exactly 10 digits, using numbers only.";
  }
  if (typeof studentId !== "string" || !/^[A-Za-z0-9]+$/.test(studentId)) {
    errors.studentId = "Student ID is required and may contain only letters and numbers.";
  }
  if (roomNumber && (typeof roomNumber !== "string" || !/^\d{3}$/.test(roomNumber))) {
    errors.roomNumber = "Room number must contain exactly 3 digits.";
  }
  if (!registrationCourses.includes(course)) {
    errors.course = "Choose a supported course.";
  }
  if (!academicPrograms[course]?.includes(department)) {
    errors.department = course
      ? "Choose a department supported by the selected course."
      : "Choose a course before selecting a department.";
  }
  if (!/^\d+$/.test(String(year)) || Number(year) < 1) {
    errors.year = "Enter a positive academic year using digits only.";
  }

  return errors;
}

export { academicPrograms };
