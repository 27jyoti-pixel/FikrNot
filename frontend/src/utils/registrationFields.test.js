import assert from "node:assert/strict";
import test from "node:test";
import {
  academicPrograms,
  getRegistrationDepartmentOptions,
  registrationCourses,
  registrationDepartments,
  updateRegistrationCourse,
  updateRegistrationDepartment,
  validateRegistrationFields,
} from "./registrationFields.js";

const validFields = {
  phone: "9123456789",
  studentId: "STU2024A",
  roomNumber: "201",
  course: "B.Tech",
  department: "Computer Science and Engineering",
  year: "4",
};

test("registration field validation accepts valid values and optional blank phone/room", () => {
  assert.deepEqual(validateRegistrationFields(validFields), {});
  assert.deepEqual(
    validateRegistrationFields({ ...validFields, phone: "", roomNumber: "" }),
    {},
  );
});

test("phone requires exactly ten numeric digits when supplied", () => {
  for (const phone of ["123456789", "12345678901", "12345abcde", "12345-7890", "123 567890"]) {
    assert.ok(validateRegistrationFields({ ...validFields, phone }).phone, phone);
  }
});

test("student ID is required and accepts only ASCII letters and digits", () => {
  for (const studentId of ["", "STU 2024", "STU-2024", "STU_2024"]) {
    assert.ok(validateRegistrationFields({ ...validFields, studentId }).studentId, studentId);
  }
  assert.equal(validateRegistrationFields({ ...validFields, studentId: "STU2024A" }).studentId, undefined);
});

test("room number requires exactly three numeric digits when supplied", () => {
  for (const roomNumber of ["20", "2010", "A01", "2-1", "2 1"]) {
    assert.ok(validateRegistrationFields({ ...validFields, roomNumber }).roomNumber, roomNumber);
  }
});

test("course and department validation uses the shared supported program pairs", () => {
  for (const course of ["B.Tech", "M.Tech", "BBA", "MBA", "BCA", "MCA", "B.Sc.", "M.Sc.", "B.Com", "M.Com", "BA", "MA", "LL.B.", "LL.M.", "B.Pharm", "Pharm.D", "MBBS", "B.Sc. Nursing"]) {
    assert.ok(registrationCourses.includes(course), course);
    assert.ok(academicPrograms[course].length > 0, course);
  }
  assert.ok(academicPrograms["B.Tech"].includes("Computer Science and Engineering"));
  assert.ok(academicPrograms["M.Tech"].includes("Artificial Intelligence & Data Science"));
  assert.ok(academicPrograms.BBA.includes("AI For Business"));
  assert.ok(academicPrograms.MBA.includes("Business Analytics"));

  for (const course of ["", "Ph.D.", "BSc", "Not a Parul program"]) {
    assert.ok(validateRegistrationFields({ ...validFields, course }).course, course);
  }
  for (const department of ["", "CAD/CAM", "Unknown Department"]) {
    assert.ok(validateRegistrationFields({ ...validFields, department }).department, department);
  }
  assert.deepEqual(
    validateRegistrationFields({
      ...validFields,
      course: "M.Tech",
      department: "CAD/CAM",
      year: "1",
    }),
    {},
  );
  assert.ok(validateRegistrationFields({
    ...validFields,
    course: "MBA",
    department: "Computer Science and Engineering",
  }).department);
});

test("department dropdown options are generated from the selected course value", () => {
  for (const course of registrationCourses) {
    const options = getRegistrationDepartmentOptions(course);
    assert.ok(options.length > 0, `${course} should populate the Department dropdown`);
    assert.deepEqual(
      options,
      academicPrograms[course].map((department) => ({
        value: department,
        label: department,
      })),
    );
  }

  for (const course of ["B.Tech", "M.Tech", "BBA", "MBA"]) {
    assert.ok(getRegistrationDepartmentOptions(course).length > 0, course);
  }
  assert.deepEqual(getRegistrationDepartmentOptions(" B.Tech "), getRegistrationDepartmentOptions("B.Tech"));
  assert.deepEqual(getRegistrationDepartmentOptions("unsupported"), []);
});

test("Rector filter data stays in sync with registration courses and unique departments", () => {
  assert.deepEqual(registrationCourses, Object.keys(academicPrograms));
  assert.deepEqual(registrationDepartments, [...new Set(Object.values(academicPrograms).flat())]);
  assert.equal(registrationDepartments.length, new Set(registrationDepartments).size);
});

test("course and department dropdown state flows through options and resets on course change", () => {
  let form = { course: "", department: "" };

  for (const course of ["B.Tech", "M.Tech", "BBA", "MBA"]) {
    form = updateRegistrationCourse(form, course);
    assert.equal(form.course, course);
    assert.equal(form.department, "");

    const options = getRegistrationDepartmentOptions(form.course);
    assert.ok(options.length > 0, `${course} has visible dropdown options`);
    const selectedOption = options[0];
    assert.ok(selectedOption.label);

    form = updateRegistrationDepartment(form, selectedOption.value);
    assert.equal(form.department, selectedOption.value);
  }

  assert.notDeepEqual(
    getRegistrationDepartmentOptions("B.Tech"),
    getRegistrationDepartmentOptions("MBA"),
  );
});

test("year requires a positive whole number written with digits only", () => {
  for (const year of ["", "abc", "2.5", "2!", "0", "-1"]) {
    assert.ok(validateRegistrationFields({ ...validFields, year }).year, year);
  }
  assert.equal(validateRegistrationFields({ ...validFields, year: "4" }).year, undefined);
});
