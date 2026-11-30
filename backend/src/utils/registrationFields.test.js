const assert = require('node:assert/strict');
const test = require('node:test');
const {
  academicPrograms,
  isCourseValid,
  isDepartmentValid,
} = require('./registrationFields');

test('registration course validation uses the shared Parul University program map', () => {
  for (const course of ['B.Tech', 'M.Tech', 'BBA', 'MBA', 'BCA', 'MCA', 'B.Sc.', 'M.Sc.', 'B.Com', 'M.Com', 'BA', 'MA', 'LL.B.', 'LL.M.', 'B.Pharm', 'Pharm.D', 'MBBS', 'B.Sc. Nursing']) {
    assert.equal(isCourseValid(course), true, course);
    assert.ok(academicPrograms[course].length > 0, course);
  }

  for (const course of ['', 'BSc', 'Ph.D.', 'Not a Parul program']) {
    assert.equal(isCourseValid(course), false, course);
  }
});

test('registration department validation rejects unsupported and incompatible values', () => {
  assert.equal(isDepartmentValid('B.Tech', 'Computer Science and Engineering'), true);
  assert.equal(isDepartmentValid('M.Tech', 'CAD/CAM'), true);
  assert.equal(isDepartmentValid('BBA', 'AI For Business'), true);
  assert.equal(isDepartmentValid('MBA', 'Business Analytics'), true);
  assert.equal(isDepartmentValid('LL.B.', 'Integrated B.A. LL.B. (Hons.)'), true);
  assert.equal(isDepartmentValid('LL.M.', 'Intellectual Property Rights'), true);
  assert.equal(isDepartmentValid('MBA', 'Computer Science and Engineering'), false);
  assert.equal(isDepartmentValid('B.Tech', 'Unknown department'), false);
  assert.equal(isDepartmentValid('Unknown course', 'General'), false);
});
