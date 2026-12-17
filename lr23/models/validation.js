'use strict';

class ValidationError extends Error {
  constructor(message) {
    super(message);
    this.name = 'ValidationError';
    this.code = 'VALIDATION_ERROR';
  }
}

const GROUP_RE = /^ББМО-\d{2}-\d{2}$/u;
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/u;

function validateStudent(input, { partial = false } = {}) {
  const data = { ...input };
  const errors = [];

  if (!partial || Object.prototype.hasOwnProperty.call(data, 'name')) {
    if (typeof data.name !== 'string' || data.name.trim().length < 2 || data.name.trim().length > 100) {
      errors.push('name должен быть от 2 до 100 символов');
    } else {
      data.name = data.name.trim();
    }
  }

  if (!partial || Object.prototype.hasOwnProperty.call(data, 'group_name')) {
    if (typeof data.group_name !== 'string' || !GROUP_RE.test(data.group_name)) {
      errors.push('group_name должен иметь формат ББМО-XX-XX');
    }
  }

  if (!partial || Object.prototype.hasOwnProperty.call(data, 'course')) {
    const course = Number(data.course);
    if (!Number.isInteger(course) || course < 1 || course > 4) {
      errors.push('course должен быть целым от 1 до 4');
    } else {
      data.course = course;
    }
  }

  if (!partial || Object.prototype.hasOwnProperty.call(data, 'grade')) {
    if (data.grade === null || data.grade === undefined || data.grade === '') {
      data.grade = null;
    } else {
      const grade = Number(data.grade);
      if (!Number.isFinite(grade) || grade < 0 || grade > 5) {
        errors.push('grade должен быть от 0 до 5 или null');
      } else {
        data.grade = grade;
      }
    }
  }

  if (Object.prototype.hasOwnProperty.call(data, 'email') && data.email !== null && data.email !== '') {
    if (typeof data.email !== 'string' || !EMAIL_RE.test(data.email)) {
      errors.push('email должен быть корректным адресом');
    }
  } else if (Object.prototype.hasOwnProperty.call(data, 'email')) {
    data.email = null;
  }

  if (errors.length) throw new ValidationError(errors.join('; '));
  return data;
}

function validateGroup(input) {
  const name = input && input.name;
  if (typeof name !== 'string' || !GROUP_RE.test(name)) {
    throw new ValidationError('name группы должен иметь формат ББМО-XX-XX');
  }
  return { name };
}

module.exports = { ValidationError, validateStudent, validateGroup, GROUP_RE };
