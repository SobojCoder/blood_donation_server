import { contactService } from "./contact.service.js";

// Create Contact Message
const createContactMessage = async (req, res, next) => {
  try {
    const result = await contactService.createContactMessage(req.body);

    res.status(201).json({
      success: true,
      message: "Your message has been submitted successfully!",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

export const contactController = {
  createContactMessage,
};
