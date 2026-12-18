const { pool } = require('../config/db');

const UPDATABLE_FIELDS = [
  'student_id',
  'full_name',
  'email',
  'phone',
  'gender',
  'department',
  'course',
  'semester',
  'academic_year',
  'enrollment_date',
  'status',
];

/**
 * Escape SQL LIKE wildcard characters so user search input is matched literally.
 * @param {string} value
 * @returns {string}
 */
function escapeLikePattern(value) {
  return value.replace(/[\\%_]/g, '\\$&');
}

const StudentModel = {
  UPDATABLE_FIELDS,

  /**
   * Find a student record by primary key ID.
   * @param {number} id
   * @returns {Promise<object|null>}
   */
  async findById(id) {
    const [rows] = await pool.query('SELECT * FROM students WHERE id = ?', [id]);
    return rows[0] || null;
  },

  /**
   * Check whether a student_id or email already exists, optionally excluding a record ID.
   * @param {{ student_id?: string, email?: string, excludeId?: number }} params
   * @returns {Promise<{ field: 'student_id' | 'email', value: string } | null>}
   */
  async findDuplicate({ student_id, email, excludeId }) {
    const conditions = [];
    const values = [];

    if (student_id) {
      conditions.push('student_id = ?');
      values.push(student_id);
    }

    if (email) {
      conditions.push('email = ?');
      values.push(email);
    }

    if (conditions.length === 0) {
      return null;
    }

    let query = `SELECT id, student_id, email FROM students WHERE (${conditions.join(' OR ')})`;
    if (excludeId !== undefined && excludeId !== null) {
      query += ' AND id != ?';
      values.push(excludeId);
    }
    query += ' LIMIT 1';

    const [rows] = await pool.query(query, values);
    if (rows.length === 0) {
      return null;
    }

    const existing = rows[0];
    if (student_id && existing.student_id.toLowerCase() === student_id.toLowerCase()) {
      return { field: 'student_id', value: existing.student_id };
    }
    return { field: 'email', value: existing.email };
  },

  /**
   * Insert a new student record and return the created row.
   * @param {object} data
   * @returns {Promise<object>}
   */
  async create(data) {
    const query = `
      INSERT INTO students (
        student_id,
        full_name,
        email,
        phone,
        gender,
        department,
        course,
        semester,
        academic_year,
        enrollment_date,
        status
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;

    const values = [
      data.student_id,
      data.full_name,
      data.email,
      data.phone ?? null,
      data.gender ?? null,
      data.department,
      data.course,
      data.semester ?? null,
      data.academic_year ?? null,
      data.enrollment_date ?? null,
      data.status || 'Active',
    ];

    const [result] = await pool.query(query, values);
    return this.findById(result.insertId);
  },

  /**
   * Retrieve paginated students with optional search and filters.
   * @param {{ page: number, limit: number, search?: string, department?: string, status?: string }} options
   * @returns {Promise<{ students: object[], pagination: object }>}
   */
  async findAll({ page = 1, limit = 10, search, department, status }) {
    const whereClauses = [];
    const params = [];

    if (search) {
      const pattern = `%${escapeLikePattern(search)}%`;
      whereClauses.push(
        '(full_name LIKE ? OR student_id LIKE ? OR email LIKE ? OR department LIKE ?)'
      );
      params.push(pattern, pattern, pattern, pattern);
    }

    if (department) {
      whereClauses.push('department = ?');
      params.push(department);
    }

    if (status) {
      whereClauses.push('status = ?');
      params.push(status);
    }

    const whereSql =
      whereClauses.length > 0 ? `WHERE ${whereClauses.join(' AND ')}` : '';

    const countQuery = `SELECT COUNT(*) AS total FROM students ${whereSql}`;
    const [countRows] = await pool.query(countQuery, params);
    const total = Number(countRows[0].total) || 0;

    const totalPages = Math.ceil(total / limit) || 1;
    const offset = (page - 1) * limit;

    const dataQuery = `
      SELECT *
      FROM students
      ${whereSql}
      ORDER BY id DESC
      LIMIT ? OFFSET ?
    `;

    const [rows] = await pool.query(dataQuery, [...params, limit, offset]);

    return {
      students: rows,
      pagination: {
        total,
        page,
        limit,
        totalPages: total === 0 ? 0 : totalPages,
        hasNextPage: total > 0 && page < totalPages,
        hasPrevPage: total > 0 && page > 1,
      },
    };
  },

  /**
   * Update a student record by primary key ID and return the updated row.
   * @param {number} id
   * @param {object} data
   * @returns {Promise<object|null>}
   */
  async updateById(id, data) {
    const setClauses = [];
    const values = [];

    for (const field of UPDATABLE_FIELDS) {
      if (Object.prototype.hasOwnProperty.call(data, field)) {
        setClauses.push(`${field} = ?`);
        values.push(data[field]);
      }
    }

    if (setClauses.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const query = `UPDATE students SET ${setClauses.join(', ')} WHERE id = ?`;
    await pool.query(query, values);

    return this.findById(id);
  },

  /**
   * Delete a student record by primary key ID.
   * @param {number} id
   * @returns {Promise<boolean>} True if a row was deleted.
   */
  async deleteById(id) {
    const [result] = await pool.query('DELETE FROM students WHERE id = ?', [id]);
    return result.affectedRows > 0;
  },

  /**
   * Retrieve aggregate student counts by status and department.
   * @returns {Promise<object>}
   */
  async getStats() {
    const summaryQuery = `
      SELECT
        COUNT(*) AS total_students,
        COALESCE(SUM(CASE WHEN status = 'Active' THEN 1 ELSE 0 END), 0) AS active_students,
        COALESCE(SUM(CASE WHEN status = 'Inactive' THEN 1 ELSE 0 END), 0) AS inactive_students,
        COALESCE(SUM(CASE WHEN status = 'Graduated' THEN 1 ELSE 0 END), 0) AS graduated_students
      FROM students
    `;

    const departmentQuery = `
      SELECT department, COUNT(*) AS count
      FROM students
      GROUP BY department
      ORDER BY count DESC, department ASC
    `;

    const [[summary]] = await pool.query(summaryQuery);
    const [departments] = await pool.query(departmentQuery);

    return {
      totalStudents: Number(summary.total_students) || 0,
      activeStudents: Number(summary.active_students) || 0,
      inactiveStudents: Number(summary.inactive_students) || 0,
      graduatedStudents: Number(summary.graduated_students) || 0,
      departmentCounts: departments.map((row) => ({
        department: row.department,
        count: Number(row.count) || 0,
      })),
    };
  },
};

module.exports = StudentModel;
