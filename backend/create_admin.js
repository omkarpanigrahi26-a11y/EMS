const db = require('./src/models');
const bcrypt = require('bcryptjs');
const ensureDatabaseExists = require('./src/config/initDb');

async function createSuperAdmin() {
  await ensureDatabaseExists();
  await db.sequelize.sync();
  
  const email = 'admin@college.edu';
  const existing = await db.User.findOne({ where: { email } });
  
  if (!existing) {
    const salt = await bcrypt.genSalt(10);
    const password_hash = await bcrypt.hash('admin123', salt);
    
    await db.User.create({
      id: require('uuid').v4(),
      name: 'Super Admin',
      email: email,
      password_hash: password_hash,
      role: 'admin',
      is_active: true
    });
    console.log('Super Admin created successfully: admin@college.edu / admin123');
  } else {
    console.log('Super Admin already exists.');
  }
  process.exit(0);
}

createSuperAdmin().catch(console.error);
