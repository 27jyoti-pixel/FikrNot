const assert = require('node:assert/strict');
const test = require('node:test');
const jwt = require('jsonwebtoken');
const { validationResult } = require('express-validator');
const User = require('../../models/User');
const Hostel = require('../../models/Hostel');
const env = require('../../config/env');
const { registerValidator, loginValidator } = require('../../utils/validators');
const { authorize, verifyRectorHostelScope } = require('../../middlewares/roleMiddleware');
const FoundReport = require('../../models/FoundReport');
const foundService = require('../found/foundService');
const authService = require('./authService');

const withOverrides = async (overrides, action) => {
  const originals = overrides.map(([target, replacement]) => [
    target,
    Object.fromEntries(Object.keys(replacement).map((key) => [key, target[key]]))
  ]);
  for (const [target, replacement] of overrides) Object.assign(target, replacement);
  try {
    return await action();
  } finally {
    for (const [target, value] of originals) Object.assign(target, value);
  }
};

const registrationValidationErrors = async (email, password) => {
  const request = {
    body: {
      name: 'Validation User',
      email,
      password,
      role: 'student',
      hostelId: '65a000000000000000000002',
      studentId: 'STUVALIDATION',
      phone: '9123456789',
      roomNumber: '201',
      course: 'B.Tech',
      department: 'Computer Science and Engineering',
      year: 1
    }
  };
  await Promise.all(registerValidator.map((validator) => validator.run(request)));
  return validationResult(request).array();
};

test('registration validator accepts the required Gmail email and strong password', async () => {
  const errors = await registrationValidationErrors('Abc1#xyz@gmail.com', 'Abc#12');
  assert.equal(errors.length, 0);
});

test('registration validator rejects email addresses missing each required condition', async () => {
  const invalidEmails = [
    'abc1#xyz@gmail.com',
    'ABC1#XYZ@gmail.com',
    'Abc#xyz@gmail.com',
    'Abc1xyz@gmail.com',
    'Abc1#xyz@example.com',
    'Abc1#xyz@gmail',
    'not-an-email'
  ];

  for (const email of invalidEmails) {
    const errors = await registrationValidationErrors(email, 'Abc#12');
    assert.ok(errors.some((error) => error.path === 'email'), email);
  }
});

test('registration validator rejects short or incomplete passwords', async () => {
  const invalidPasswords = [
    'abcdef',
    'ABC123',
    'Abc123',
    'Ab@1',
    'abcdef!1',
    'ABCDEF!1',
    'Abcdef!',
    'Abcdef1',
    'Abc 12'
  ];

  for (const password of invalidPasswords) {
    const errors = await registrationValidationErrors('Abc1#xyz@gmail.com', password);
    assert.ok(errors.some((error) => error.path === 'password'), password);
  }
});

test('login validation continues to accept existing non-Gmail accounts and legacy passwords', async () => {
  const request = { body: { email: 'legacy@example.edu', password: 'old-pass' } };
  await Promise.all(loginValidator.map((validator) => validator.run(request)));
  assert.equal(validationResult(request).array().length, 0);
});

test('registration validator enforces phone, student ID, and room number formats', async () => {
  const base = {
    name: 'Validation User',
    email: 'Abc1#xyz@gmail.com',
    password: 'Abc#12',
    role: 'student',
    hostelId: '65a000000000000000000002',
    studentId: 'STU2024A',
    phone: '9123456789',
    roomNumber: '201',
    course: 'B.Tech',
    department: 'Computer Science and Engineering',
    year: 1
  };
  const validate = async (overrides) => {
    const request = { body: { ...base, ...overrides } };
    await Promise.all(registerValidator.map((validator) => validator.run(request)));
    return validationResult(request).array();
  };

  assert.equal((await validate({})).length, 0);
  for (const phone of ['123456789', '12345678901', '12345abcde', '12345-7890']) {
    assert.ok((await validate({ phone })).some((error) => error.path === 'phone'), phone);
  }
  assert.equal((await validate({ phone: '' })).some((error) => error.path === 'phone'), false);

  for (const studentId of ['STU 2024', 'STU-2024', '']) {
    assert.ok((await validate({ studentId })).some((error) => error.path === 'studentId'), studentId);
  }

  for (const roomNumber of ['20', '2010', 'A01', '2-1']) {
    assert.ok((await validate({ roomNumber })).some((error) => error.path === 'roomNumber'), roomNumber);
  }
});

test('registration validator requires a supported course and its matching department', async () => {
  const base = {
    name: 'Validation User',
    email: 'Abc1#xyz@gmail.com',
    password: 'Abc#12',
    role: 'student',
    hostelId: '65a000000000000000000002',
    studentId: 'STU2024A',
    phone: '',
    roomNumber: '',
    course: 'B.Tech',
    department: 'Computer Science and Engineering',
    year: 1
  };
  const validate = async (overrides) => {
    const request = { body: { ...base, ...overrides } };
    await Promise.all(registerValidator.map((validator) => validator.run(request)));
    return validationResult(request).array();
  };

  assert.equal((await validate({})).length, 0);
  for (const course of ['Ph.D.', '']) {
    assert.ok((await validate({ course })).some((error) => error.path === 'course'), course);
  }
  assert.ok((await validate({ department: 'CAD/CAM' }))
    .some((error) => error.path === 'department'));
  assert.ok((await validate({ department: 'Unknown Department' }))
    .some((error) => error.path === 'department'));
  assert.ok((await validate({ department: '' }))
    .some((error) => error.path === 'department'));

  for (const year of ['abc', '2.5', '2!', 0, '']) {
    assert.ok((await validate({ year })).some((error) => error.path === 'year'), String(year));
  }
  assert.equal((await validate({ year: '4' })).length, 0);
  assert.equal((await validate({ course: 'M.Tech', department: 'CAD/CAM', year: 1 })).length, 0);
});

function makeUser({
  id = '65a000000000000000000001',
  email = 'rector@example.edu',
  role = 'rector',
  employeeId,
  hostelId = '65a000000000000000000002',
  password = 'valid-demo-password',
  isActive = true
} = {}) {
  return {
    _id: id,
    email,
    role,
    employeeId,
    hostelId,
    isActive,
    async comparePassword(candidate) { return candidate === password; },
    toJSON() { return { _id: id, email, role, hostelId, employeeId }; }
  };
}

test('valid Rector credentials pass the normal bcrypt verification path and receive a Rector JWT', async () => {
  const rector = makeUser({ password: 'correct-password' });
  await withOverrides([[User, { findOne: () => ({ select: async () => rector }) }]], async () => {
    const result = await authService.loginUser('RECTOR@example.edu', 'correct-password');
    assert.equal(result.user.role, 'rector');
    assert.equal(jwt.verify(result.token, env.JWT_SECRET).id, rector._id);
  });
});

test('invalid Rector passwords are rejected', async () => {
  const rector = makeUser({ password: 'correct-password' });
  await withOverrides([[User, { findOne: () => ({ select: async () => rector }) }]], async () => {
    await assert.rejects(
      authService.loginUser('rector@example.edu', 'wrong-password'),
      (error) => error.statusCode === 401
    );
  });
});

test('the shared login service continues to authenticate valid Student credentials', async () => {
  const student = makeUser({ role: 'student', password: 'student-password' });
  await withOverrides([[User, { findOne: () => ({ select: async () => student }) }]], async () => {
    const result = await authService.loginUser('rector@example.edu', 'student-password');
    assert.equal(result.user.role, 'student');
    assert.equal(jwt.verify(result.token, env.JWT_SECRET).id, student._id);
  });
});

test('demo Rector login authenticates only the configured, marked Rector and assigned demo hostel', async () => {
  const previous = {
    email: env.DEMO_RECTOR_EMAIL,
    password: env.DEMO_RECTOR_PASSWORD,
    hostel: env.DEMO_HOSTEL_NAME
  };
  env.DEMO_RECTOR_EMAIL = 'demo@example.edu';
  env.DEMO_RECTOR_PASSWORD = 'a-secure-demo-password';
  env.DEMO_HOSTEL_NAME = 'FikrNot Demo Hostel';
  const demo = makeUser({
    email: env.DEMO_RECTOR_EMAIL,
    employeeId: authService.DEMO_RECTOR_EMPLOYEE_ID,
    password: env.DEMO_RECTOR_PASSWORD
  });
  try {
    await withOverrides([
      [User, {
        findOne: () => ({ select: async () => demo }),
        findById: async () => demo
      }],
      [Hostel, { findById: async () => ({ name: env.DEMO_HOSTEL_NAME }) }]
    ], async () => {
      const result = await authService.loginDemoRector();
      assert.equal(result.user.role, 'rector');
      assert.equal(jwt.verify(result.token, env.JWT_SECRET).id, demo._id);
    });
  } finally {
    env.DEMO_RECTOR_EMAIL = previous.email;
    env.DEMO_RECTOR_PASSWORD = previous.password;
    env.DEMO_HOSTEL_NAME = previous.hostel;
  }
});

test('demo credentials are disclosed only after the marked account and password are verified', async () => {
  const previous = [env.DEMO_RECTOR_EMAIL, env.DEMO_RECTOR_PASSWORD, env.DEMO_HOSTEL_NAME];
  env.DEMO_RECTOR_EMAIL = 'demo@example.edu';
  env.DEMO_RECTOR_PASSWORD = 'a-secure-demo-password';
  env.DEMO_HOSTEL_NAME = 'FikrNot Demo Hostel';
  const demo = makeUser({
    email: env.DEMO_RECTOR_EMAIL,
    employeeId: authService.DEMO_RECTOR_EMPLOYEE_ID,
    password: env.DEMO_RECTOR_PASSWORD
  });
  try {
    await withOverrides([
      [User, { findOne: () => ({ select: async () => demo }) }],
      [Hostel, { findById: async () => ({ name: env.DEMO_HOSTEL_NAME }) }]
    ], async () => {
      assert.deepEqual(await authService.getDemoRectorCredentials(), {
        email: env.DEMO_RECTOR_EMAIL,
        password: env.DEMO_RECTOR_PASSWORD
      });
    });
  } finally {
    [env.DEMO_RECTOR_EMAIL, env.DEMO_RECTOR_PASSWORD, env.DEMO_HOSTEL_NAME] = previous;
  }
});

test('demo credentials stay hidden when the configured email belongs to a non-demo account', async () => {
  const previous = [env.DEMO_RECTOR_EMAIL, env.DEMO_RECTOR_PASSWORD, env.DEMO_HOSTEL_NAME];
  env.DEMO_RECTOR_EMAIL = 'real-rector@example.edu';
  env.DEMO_RECTOR_PASSWORD = 'a-secure-demo-password';
  env.DEMO_HOSTEL_NAME = 'FikrNot Demo Hostel';
  const realRector = makeUser({
    email: env.DEMO_RECTOR_EMAIL,
    employeeId: 'REAL-RECTOR',
    password: env.DEMO_RECTOR_PASSWORD
  });
  try {
    await withOverrides([
      [User, { findOne: () => ({ select: async () => realRector }) }],
      [Hostel, { findById: async () => ({ name: env.DEMO_HOSTEL_NAME }) }]
    ], async () => {
      await assert.rejects(
        authService.getDemoRectorCredentials(),
        (error) => error.statusCode === 503
      );
    });
  } finally {
    [env.DEMO_RECTOR_EMAIL, env.DEMO_RECTOR_PASSWORD, env.DEMO_HOSTEL_NAME] = previous;
  }
});

test('demo login explains that server setup is required when demo secrets are missing', async () => {
  const previousEmail = env.DEMO_RECTOR_EMAIL;
  const previousPassword = env.DEMO_RECTOR_PASSWORD;
  env.DEMO_RECTOR_EMAIL = '';
  env.DEMO_RECTOR_PASSWORD = '';
  try {
    await assert.rejects(
      authService.loginDemoRector(),
      (error) =>
        error.statusCode === 503 &&
        error.diagnosticCode === 'DEMO_RECTOR_CONFIG_MISSING' &&
        /not configured on this server/i.test(error.message) &&
        /use your Rector credentials/i.test(error.message)
    );
  } finally {
    env.DEMO_RECTOR_EMAIL = previousEmail;
    env.DEMO_RECTOR_PASSWORD = previousPassword;
  }
});

test('demo login gives a safe unavailable response when no provisioned account exists', async () => {
  const previous = [env.DEMO_RECTOR_EMAIL, env.DEMO_RECTOR_PASSWORD];
  env.DEMO_RECTOR_EMAIL = 'demo@example.edu';
  env.DEMO_RECTOR_PASSWORD = 'a-secure-demo-password';
  try {
    await withOverrides([[User, { findOne: () => ({ select: async () => null }) }]], async () => {
      await assert.rejects(
        authService.loginDemoRector(),
        (error) => error.statusCode === 503 &&
          error.diagnosticCode === 'DEMO_RECTOR_LOGIN_REJECTED' &&
          /unavailable/i.test(error.message)
      );
    });
  } finally {
    env.DEMO_RECTOR_EMAIL = previous[0];
    env.DEMO_RECTOR_PASSWORD = previous[1];
  }
});

test('public registration rejects the Rector role and service registration always creates a Student', async () => {
  const request = {
    body: {
      name: 'Public User', email: 'Public1#User@gmail.com', password: 'Password#1',
      role: 'rector', hostelId: '65a000000000000000000002', studentId: 'STU001',
      phone: '9123456789', roomNumber: '201', course: 'B.Tech',
      department: 'Computer Science and Engineering', year: 1
    }
  };
  await Promise.all(registerValidator.map((validator) => validator.run(request)));
  assert.ok(validationResult(request).array().some((error) => error.path === 'role'));

  const created = [];
  const student = makeUser({ role: 'student', id: '65a000000000000000000003' });
  await withOverrides([
    [User, {
      findOne: async () => null,
      create: async (data) => { created.push(data); return student; }
    }],
    [Hostel, { findById: async () => ({ isActive: true }) }]
  ], async () => {
    const result = await authService.registerStudent({
      name: 'Public User', email: 'Public1#User@gmail.com', password: 'Password#1',
      role: 'rector', hostelId: '65a000000000000000000002', studentId: 'STU001',
      phone: '9123456789', roomNumber: '201', course: 'B.Tech',
      department: 'Computer Science and Engineering', year: 1
    });
    assert.equal(result.user.role, 'student');
    assert.equal(created[0].role, 'student');
  });
});

test('Student tokens are denied Rector-only routes and Rectors cannot cross hostel scope', () => {
  let statusCode;
  let responseBody;
  const response = {
    status(code) { statusCode = code; return this; },
    json(body) { responseBody = body; return body; }
  };
  const middleware = authorize('rector');
  middleware({ user: { role: 'student' } }, response, () => assert.fail('must reject'));
  assert.equal(statusCode, 403);
  assert.equal(responseBody.success, false);
  assert.equal(
    verifyRectorHostelScope({ user: { role: 'rector', hostelId: 'hostel-a' } }, null, 'hostel-b'),
    false
  );
});

test('Rector found-report listings remain pinned to the assigned hostel despite a query override', async () => {
  let countFilter;
  let findFilter;
  const chain = {
    populate() { return this; },
    sort() { return this; },
    skip() { return this; },
    limit: async () => []
  };
  await withOverrides([[
    FoundReport,
    {
      countDocuments: async (filter) => { countFilter = filter; return 0; },
      find: (filter) => { findFilter = filter; return chain; }
    }
  ]], async () => {
    await foundService.getFoundReports(
      { role: 'rector', hostelId: 'demo-hostel' },
      { hostelId: 'real-hostel', page: 1, limit: 10 }
    );
  });
  assert.equal(countFilter.hostelId, 'demo-hostel');
  assert.equal(findFilter.hostelId, 'demo-hostel');
});
