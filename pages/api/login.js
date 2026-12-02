import { connectToDatabase } from "@/app/lib/mongodb";
import {
  isPlainObject,
  normalizeEmail,
  readBoundedString,
} from "@/app/lib/validation";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  const jwtSecret = process.env.JWT_SECRET;
  if (typeof jwtSecret !== "string" || jwtSecret.length === 0) {
    console.error("JWT_SECRET environment variable is not configured");
    return res.status(500).json({ error: "Internal Server Error" });
  }

  if (!isPlainObject(req.body)) {
    return res.status(400).json({ error: "Invalid request body" });
  }

  const email = normalizeEmail(req.body.email);
  const password = readBoundedString(req.body.password, {
    minLength: 1,
    maxLength: 128,
    trim: false,
  });

  if (!email || !password) {
    return res.status(400).json({ error: "Email and password are required" });
  }

  try {
    const { db } = await connectToDatabase();

    // Find the user by normalized string email to prevent operator injection
    const user = await db.collection("users").findOne({ email });
    if (!user || typeof user.password !== "string") {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const isPasswordValid = await bcrypt.compare(password, user.password);
    if (!isPasswordValid) {
      return res.status(401).json({ error: "Invalid email or password" });
    }

    const token = jwt.sign(
      { sub: String(user._id), email: user.email },
      jwtSecret,
      {
        algorithm: "HS256",
        expiresIn: "1h",
      }
    );

    const cookieParts = [
      `token=${token}`,
      "HttpOnly",
      "Path=/",
      "SameSite=Lax",
      "Max-Age=3600",
    ];
    if (process.env.NODE_ENV === "production") {
      cookieParts.push("Secure");
    }
    res.setHeader("Set-Cookie", cookieParts.join("; "));

    return res.status(200).json({ message: "Login successful", token });
  } catch (error) {
    console.error("Login error:", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}
