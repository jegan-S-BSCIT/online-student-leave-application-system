const bcrypt = require('bcryptjs');
const { v4: uuidv4 } = require('uuid');
const { getDB, saveDatabase } = require('../config/database');

class User {
  static async create(userData) {
    const db = getDB();
    const {
      studentId,
      name,
      email,
      password,
      role,
      department,
      semester,
      phone,
      parentPhone,
      address
    } = userData;

    const id = uuidv4();
    const hashedPassword = await bcrypt.hash(password, 10);

    db.run(`
      INSERT INTO users (id, studentId, name, email, password, role, department, semester, phone, parentPhone, address)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `, [id, studentId || null, name, email, hashedPassword, role, department || null, semester || null, phone || null, parentPhone || null, address || null]);

    saveDatabase();
    return { id, ...userData, password: undefined };
  }

  static async findByEmail(email) {
    const db = getDB();
    const result = db.exec('SELECT * FROM users WHERE email = ?', [email]);
    if (result.length === 0) return null;
    return this.rowToObject(result[0]);
  }

  static async findById(id) {
    const db = getDB();
    const result = db.exec('SELECT * FROM users WHERE id = ?', [id]);
    if (result.length === 0) return null;
    return this.rowToObject(result[0]);
  }

  static async findByStudentId(studentId) {
    const db = getDB();
    const result = db.exec('SELECT * FROM users WHERE studentId = ?', [studentId]);
    if (result.length === 0) return null;
    return this.rowToObject(result[0]);
  }

  static async findAll(filters = {}) {
    const db = getDB();
    let query = 'SELECT * FROM users WHERE 1=1';
    const params = [];

    if (filters.role) {
      query += ' AND role = ?';
      params.push(filters.role);
    }

    if (filters.department) {
      query += ' AND department = ?';
      params.push(filters.department);
    }

    if (filters.isActive !== undefined) {
      query += ' AND isActive = ?';
      params.push(filters.isActive ? 1 : 0);
    }

    query += ' ORDER BY createdAt DESC';

    const result = db.exec(query, params);
    if (result.length === 0) return [];
    return this.rowsToArray(result[0]);
  }

  static async update(id, updateData) {
    const db = getDB();
    const fields = [];
    const values = [];

    Object.keys(updateData).forEach(key => {
      if (key !== 'id' && key !== 'password' && updateData[key] !== undefined) {
        fields.push(`${key} = ?`);
        values.push(updateData[key]);
      }
    });

    if (updateData.password) {
      const hashedPassword = await bcrypt.hash(updateData.password, 10);
      fields.push('password = ?');
      values.push(hashedPassword);
    }

    if (fields.length === 0) return null;

    fields.push('updatedAt = datetime(\'now\')');
    values.push(id);
    const query = `UPDATE users SET ${fields.join(', ')} WHERE id = ?`;

    db.run(query, values);
    saveDatabase();
    return await User.findById(id);
  }

  static async delete(id) {
    const db = getDB();
    db.run('DELETE FROM users WHERE id = ?', [id]);
    saveDatabase();
    return true;
  }

  static async comparePassword(plainPassword, hashedPassword) {
    return await bcrypt.compare(plainPassword, hashedPassword);
  }

  static async countByRole(role) {
    const db = getDB();
    const result = db.exec('SELECT COUNT(*) as count FROM users WHERE role = ?', [role]);
    if (result.length === 0) return 0;
    return result[0].values[0][0];
  }

  static rowToObject(result) {
    if (!result || !result.values || result.values.length === 0) return null;
    const obj = {};
    result.columns.forEach((col, index) => {
      obj[col] = result.values[0][index];
    });
    obj.isActive = Boolean(obj.isActive);
    return obj;
  }

  static rowsToArray(result) {
    if (!result || !result.values) return [];
    return result.values.map(row => {
      const obj = {};
      result.columns.forEach((col, index) => {
        obj[col] = row[index];
      });
      obj.isActive = Boolean(obj.isActive);
      return obj;
    });
  }
}

module.exports = User;
