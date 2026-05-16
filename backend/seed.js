import bcrypt from "bcryptjs";
import connectDB from "./config/db.js";
import User from "./models/User.model.js";

const seedSuperAdmin = async () => {
  await connectDB();

  // Pehle check karo — kahi superAdmin pehle se exist to nahi karta
  const existing = await User.findOne({ role: "superAdmin" });

  if (existing) {
    console.log("⚠️  SuperAdmin pehle se exist karta hai:", existing.email);
    process.exit(0);
  }

  // Password hash karo
  const hashedPassword = await bcrypt.hash("Admin@123", 10);

  // SuperAdmin banao
  const superAdmin = await User.create({
    name: "Super Admin",
    email: "superadmin@schoolapp.com",
    password: hashedPassword,
    role: "superAdmin",
    collegeId: null,
    isActive: true, // SuperAdmin ko approve ki zaroorat nahi
  });

  console.log("✅ SuperAdmin successfully ban gaya!");
  console.log("📧 Email   :", superAdmin.email);
  console.log("🔑 Password: Admin@123");
  console.log("👉 Pehli login ke baad password zaroor change karna!");

  process.exit(0);
};

seedSuperAdmin();
