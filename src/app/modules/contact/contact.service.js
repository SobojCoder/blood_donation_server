import ContactMessage, { CONTACT_SUBJECTS } from "./contact.model.js";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[+\d][\d\s-]{6,}$/;

const createError = (message, statusCode) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const formatContactMessage = (entry) => ({
  _id: String(entry._id),
  name: entry.name ?? "",
  email: entry.email ?? "",
  phone: entry.phone ?? "",
  subject: entry.subject ?? "",
  message: entry.message ?? "",
  status: entry.status ?? "new",
  createdAt: entry.createdAt ?? null,
  updatedAt: entry.updatedAt ?? null,
});

// Create Contact Message
const createContactMessage = async (payload = {}) => {
  const name = String(payload.name ?? "").trim();
  const email = String(payload.email ?? "").trim().toLowerCase();
  const phone = String(payload.phone ?? "").trim();
  const subject = String(payload.subject ?? "").trim();
  const message = String(payload.message ?? "").trim();

  if (!name) {
    throw createError("Your name is required.", 400);
  }

  if (name.length > 120) {
    throw createError("Name must be 120 characters or fewer.", 400);
  }

  if (!email) {
    throw createError("Email address is required.", 400);
  }

  if (email.length > 254 || !EMAIL_PATTERN.test(email)) {
    throw createError("Enter a valid email address.", 400);
  }

  if (phone && !PHONE_PATTERN.test(phone)) {
    throw createError("Enter a valid phone number.", 400);
  }

  if (!CONTACT_SUBJECTS.includes(subject)) {
    throw createError("Please select a valid subject.", 400);
  }

  if (!message) {
    throw createError("Please write a message.", 400);
  }

  if (message.length < 5) {
    throw createError("Message must be at least 5 characters.", 400);
  }

  if (message.length > 2000) {
    throw createError("Message must be 2000 characters or fewer.", 400);
  }

  const created = await ContactMessage.create({
    name,
    email,
    phone,
    subject,
    message,
  });

  return formatContactMessage(created);
};

export const contactService = {
  createContactMessage,
};
