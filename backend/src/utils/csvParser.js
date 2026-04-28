const csv = require('csv-parser');
const { Readable } = require('stream');

/**
 * Generic raw CSV parser.
 * @param {Buffer} buffer — file buffer from multer
 * @returns {Promise<Object[]>}
 */
const parseCSV = (buffer) =>
  new Promise((resolve, reject) => {
    const rows = [];
    const stream = Readable.from(buffer.toString());
    stream
      .pipe(csv({ mapHeaders: ({ header }) => header.trim().toLowerCase().replace(/\s+/g, '_') }))
      .on('data', (row) => rows.push(row))
      .on('end', () => resolve(rows))
      .on('error', (err) => reject(err));
  });

// ── Required header sets ───────────────────────────────────────
const STUDENT_HEADERS  = ['roll_number', 'name', 'email', 'subject_code', 'department', 'year', 'semester'];
const FACULTY_HEADERS  = ['name', 'email', 'department', 'designation'];
const EXAM_HEADERS     = ['subject_code', 'subject_name', 'date', 'start_time', 'end_time', 'department', 'year', 'semester'];
const ROOM_HEADERS     = ['room_code', 'capacity'];

/**
 * Validate that all required headers are present.
 */
const validateHeaders = (rows, required) => {
  if (!rows || rows.length === 0) return 'CSV file is empty';
  const present = Object.keys(rows[0]);
  const missing = required.filter(h => !present.includes(h));
  return missing.length ? `Missing columns: ${missing.join(', ')}` : null;
};

/**
 * Parse and validate a Students CSV.
 * @returns {{ valid: Object[], errors: string[] }}
 */
const parseStudentsCSV = async (buffer) => {
  const rows = await parseCSV(buffer);
  const headerError = validateHeaders(rows, STUDENT_HEADERS);
  if (headerError) return { valid: [], errors: [headerError] };

  const seen = new Set();
  const errors = [];
  const valid = [];

  rows.forEach((row, i) => {
    const lineNum = i + 2; // account for header row
    const rn = (row.roll_number || '').trim();
    if (!rn)                    { errors.push(`Row ${lineNum}: roll_number is required`); return; }
    if (seen.has(rn))           { errors.push(`Row ${lineNum}: duplicate roll_number '${rn}'`); return; }
    if (!row.name?.trim())      { errors.push(`Row ${lineNum}: name is required`); return; }
    if (!row.subject_code?.trim()) { errors.push(`Row ${lineNum}: subject_code is required`); return; }
    const year = parseInt(row.year);
    if (isNaN(year) || year < 1 || year > 4) { errors.push(`Row ${lineNum}: year must be 1-4`); return; }

    seen.add(rn);
    valid.push({
      roll_number:  rn,
      name:         row.name.trim(),
      email:        row.email?.trim() || null,
      subject_code: row.subject_code.trim(),
      department:   row.department?.trim() || null,
      year:         year,
      semester:     parseInt(row.semester) || null,
      csv_sequence: i + 1  // 1-based position in CSV — used for strict seating order
    });
  });

  return { valid, errors };
};

/**
 * Parse and validate a Faculty CSV.
 * @returns {{ valid: Object[], errors: string[] }}
 */
const parseFacultyCSV = async (buffer) => {
  const rows = await parseCSV(buffer);
  const headerError = validateHeaders(rows, FACULTY_HEADERS);
  if (headerError) return { valid: [], errors: [headerError] };

  const VALID_DESIGNATIONS = ['assistant', 'associate', 'professor'];
  const seen = new Set();
  const errors = [];
  const valid = [];

  rows.forEach((row, i) => {
    const lineNum = i + 2;
    const email = (row.email || '').trim().toLowerCase();
    if (!email)                        { errors.push(`Row ${lineNum}: email is required`); return; }
    if (seen.has(email))               { errors.push(`Row ${lineNum}: duplicate email '${email}'`); return; }
    if (!row.name?.trim())             { errors.push(`Row ${lineNum}: name is required`); return; }
    const desig = (row.designation || '').trim().toLowerCase();
    if (!VALID_DESIGNATIONS.includes(desig)) {
      errors.push(`Row ${lineNum}: designation must be one of: ${VALID_DESIGNATIONS.join(', ')}`);
      return;
    }

    seen.add(email);
    valid.push({
      name:        row.name.trim(),
      email:       email,
      department:  row.department?.trim() || null,
      designation: desig,
      role:        'faculty',
      is_active:   true
    });
  });

  return { valid, errors };
};

/**
 * Parse and validate an Exams CSV.
 * @returns {{ valid: Object[], errors: string[] }}
 */
const parseExamsCSV = async (buffer) => {
  const rows = await parseCSV(buffer);
  const headerError = validateHeaders(rows, EXAM_HEADERS);
  if (headerError) return { valid: [], errors: [headerError] };

  const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
  const TIME_RE = /^\d{2}:\d{2}(:\d{2})?$/;
  const seen = new Set();
  const errors = [];
  const valid = [];

  rows.forEach((row, i) => {
    const lineNum = i + 2;
    const code = (row.subject_code || '').trim();
    const date = (row.date || '').trim();
    const key = `${code}|${date}`;

    if (!code)                     { errors.push(`Row ${lineNum}: subject_code is required`); return; }
    if (!date || !DATE_RE.test(date)) { errors.push(`Row ${lineNum}: date must be YYYY-MM-DD`); return; }
    if (!TIME_RE.test(row.start_time)) { errors.push(`Row ${lineNum}: start_time must be HH:MM`); return; }
    if (!TIME_RE.test(row.end_time))   { errors.push(`Row ${lineNum}: end_time must be HH:MM`); return; }
    if (seen.has(key))             { errors.push(`Row ${lineNum}: duplicate exam for subject '${code}' on '${date}'`); return; }

    seen.add(key);
    valid.push({
      subject_code: code,
      subject_name: row.subject_name?.trim() || code,
      date:         date,
      start_time:   row.start_time.trim(),
      end_time:     row.end_time.trim(),
      department:   row.department?.trim() || null,
      year:         parseInt(row.year) || null,
      semester:     parseInt(row.semester) || null
    });
  });

  return { valid, errors };
};

/**
 * Parse and validate a Rooms CSV with strict regex checking.
 * @returns {{ valid: Object[], errors: string[] }}
 */
const parseRoomsCSV = async (buffer) => {
  const rows = await parseCSV(buffer);
  const headerError = validateHeaders(rows, ROOM_HEADERS);
  if (headerError) return { valid: [], errors: [headerError] };

  const CODE_RE = /^([A-Z])-([0-9])([0-9]{2})$/;
  const blockMap = { N: 'North', S: 'South', J: 'Junction' };
  
  const seen = new Set();
  const errors = [];
  const valid = [];

  rows.forEach((row, i) => {
    const lineNum = i + 2;
    const rawCode = (row.room_code || '').trim();
    const cap = parseInt(row.capacity);

    if (!rawCode) { errors.push(`Row ${lineNum}: room_code is required`); return; }
    if (isNaN(cap) || cap < 1) { errors.push(`Row ${lineNum}: capacity must be a positive integer`); return; }
    if (seen.has(rawCode)) { errors.push(`Row ${lineNum}: duplicate room_code '${rawCode}'`); return; }

    const match = rawCode.match(CODE_RE);
    if (!match) {
      errors.push(`Row ${lineNum}: Invalid format '${rawCode}'. Expected format: [Block]-[Floor][RoomNumber] (e.g., N-510)`);
      return;
    }

    const block = match[1];
    const floor = parseInt(match[2]);
    const roomNumber = parseInt(match[3]);
    const blockName = blockMap[block] || 'Unknown Block';

    seen.add(rawCode);
    valid.push({
      raw_code:    rawCode,
      block,
      block_name:  blockName,
      floor,
      room_number: roomNumber,
      capacity:    cap,
      is_available: true,
      csv_sequence: i + 1  // 1-based position — allocation must follow this order
    });
  });

  return { valid, errors };
};

module.exports = {
  parseCSV,
  parseStudentsCSV,
  parseFacultyCSV,
  parseExamsCSV,
  parseRoomsCSV
};
