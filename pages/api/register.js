import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/app/lib/mongodb";
import {
  isPlainObject,
  normalizeEmail,
  readBoundedString,
} from "@/app/lib/validation";

const ALLOWED_GENDERS = new Set(["male", "female", "other"]);
const ALLOWED_GENRES = new Set([
  "All",
  "Biography",
  "Computer",
  "Fiction",
  "Science",
  "Finance",
  "Life",
  "Self",
]);

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", ["POST"]);
    return res.status(405).end(`Method ${req.method} Not Allowed`);
  }

  if (!isPlainObject(req.body)) {
    return res.status(400).json({ error: "Invalid request body" });
  }

  const email = normalizeEmail(req.body.email);
  const password = readBoundedString(req.body.password, {
    minLength: 8,
    maxLength: 128,
    trim: false,
  });
  const name = readBoundedString(req.body.name, { minLength: 1, maxLength: 100 });
  const gender = readBoundedString(req.body.gender, {
    minLength: 1,
    maxLength: 32,
  });
  const genre = readBoundedString(req.body.genre, {
    minLength: 1,
    maxLength: 32,
  });

  if (!email || !name || !gender || !genre) {
    return res
      .status(400)
      .json({ error: "All fields must be valid non-empty values" });
  }

  if (!password) {
    return res.status(400).json({
      error: "Password must be between 8 and 128 characters",
    });
  }

  if (!ALLOWED_GENDERS.has(gender) || !ALLOWED_GENRES.has(genre)) {
    return res.status(400).json({ error: "Invalid gender or genre selection" });
  }

  try {
    const { db } = await connectToDatabase();

    const existingUser = await db.collection("users").findOne({ email });
    if (existingUser) {
      return res.status(400).json({ error: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await db.collection("users").insertOne({
      name,
      genre,
      gender,
      email,
      password: hashedPassword,
      createdAt: new Date(),
    });

    return res.status(201).json({ message: "User registered successfully" });
  } catch (error) {
    console.error("Registration error:", error.message);
    return res.status(500).json({ error: "Internal Server Error" });
  }
}
