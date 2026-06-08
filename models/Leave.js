const { v4: uuidv4 } = require('uuid');
const { getDB, saveDatabase } = require('../config/database');

class Leave {
  static async create(leaveData) {
    const db = getDB();
    const {
      studentId,
      studentName,
      studentEmail,
      department,
      semester,
      leaveType,
      startDate,
      endDate,
      reason,
      document
    } = leaveData;

    const id = uuidv4();

    db.run(`
      INSERT INTO leaves (id, studentId, studentName, studentEmail, department, semester, leaveType, startDate, endDate, reason, document, status)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending')
    `, [id, studentId, studentName, studentEmail, department, semester, leaveType, startDate, endDate, reason, document || null]);

    saveDatabase();
    return { id, ...leaveData, status: 'pending' };
  }

  static async findById(id) {
    const db = getDB();
    const result = db.exec('SELECT * FROM leaves WHERE id = ?', [id]);
    if (result.length === 0) return null;
    return this.rowToObject(result[0]);
  }

  static async findByStudentId(studentId) {
    const db = getDB();
    const result = db.exec('SELECT * FROM leaves WHERE studentId = ? ORDER BY submittedAt DESC', [studentId]);
    if (result.length === 0) return [];
    return this.rowsToArray(result[0]);
  }

  static async findAll(filters = {}) {
    const db = getDB();
    let query = 'SELECT * FROM leaves WHERE 1=1';
    const params = [];

    if (filters.status) {
      query += ' AND status = ?';
      params.push(filters.status);
    }

    if (filters.studentId) {
      query += ' AND studentId = ?';
      params.push(filters.studentId);
    }

    if (filters.facultyId) {
      query += ' AND facultyId = ?';
      params.push(filters.facultyId);
    }

    if (filters.department) {
      query += ' AND department = ?';
      params.push(filters.department);
    }

    if (filters.leaveType) {
      query += ' AND leaveType = ?';
      params.push(filters.leaveType);
    }

    if (filters.startDate) {
      query += ' AND startDate >= ?';
      params.push(filters.startDate);
    }

    if (filters.endDate) {
      query += ' AND endDate <= ?';
      params.push(filters.endDate);
    }

    query += ' ORDER BY submittedAt DESC';

    if (filters.limit) {
      query += ' LIMIT ?';
      params.push(parseInt(filters.limit));
    }

    const result = db.exec(query, params);
    if (result.length === 0) return [];
    return this.rowsToArray(result[0]);
  }

  static async update(id, updateData) {
    const db = getDB();
    const fields = [];
    const values = [];

    Object.keys(updateData).forEach(key => {
      if (key !== 'id' && updateData[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(updateData[key]);
      }
    });

    if (fields.length === 0) return null;

    fields.push('updatedAt = datetime(\'now\')');
    values.push(id);
    const query = `UPDATE leaves SET ${fields.join(', ')} WHERE id = ?`;

    db.run(query, values);
    saveDatabase();
    return await Leave.findById(id);
  }

  static async updateStatus(id, status, facultyId, remarks) {
    const db = getDB();
    db.run(`
      UPDATE leaves 
      SET status = ?, facultyId = ?, facultyRemarks = ?, facultyActionDate = datetime('now'), updatedAt = datetime('now')
      WHERE id = ?
    `, [status, facultyId, remarks, id]);

    saveDatabase();
    return await Leave.findById(id);
  }

  static async delete(id) {
    const db = getDB();
    db.run('DELETE FROM leaves WHERE id = ?', [id]);
    saveDatabase();
    return true;
  }

  static async countByStatus(status) {
    const db = getDB();
    const result = db.exec('SELECT COUNT(*) as count FROM leaves WHERE status = ?', [status]);
    if (result.length === 0) return 0;
    return result[0].values[0][0];
  }

  static async getStats(filters = {}) {
    const db = getDB();
    let query = 'SELECT status, COUNT(*) as count FROM leaves WHERE 1=1';
    const params = [];

    if (filters.studentId) {
      query += ' AND studentId = ?';
      params.push(filters.studentId);
    }

    if (filters.department) {
      query += ' AND department = ?';
      params.push(filters.department);
    }

    query += ' GROUP BY status';

    const result = db.exec(query, params);
    if (result.length === 0) return [];
    return this.rowsToArray(result[0]);
  }

  static rowToObject(result) {
    if (!result || !result.values || result.values.length === 0) return null;
    const obj = {};
    result.columns.forEach((col, index) => {
      obj[col] = result.values[0][index];
    });
    return obj;
  }

  static rowsToArray(result) {
    if (!result || !result.values) return [];
    return result.values.map(row => {
      const obj = {};
      result.columns.forEach((col, index) => {
        obj[col] = row[index];
      });
      return obj;
    });
  }
}

module.exports = Leave;
