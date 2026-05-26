import Payment from "../models/Payment.js";
import School from "../models/School.js";
import User from "../models/User.js";
import { sendEmail } from "../utils/mailer.js";
import { sendSms } from "../utils/sms.js";

// UPLOAD PAYMENT (Parent / Student) — with optional child linkage
export const createPayment = async (req, res) => {
  try {
    const { amount, description, studentId } = req.body;
    const paymentData = {
      user: req.user._id,
      amount: Number(amount) || 0,
      receipt: req.file?.path || null,
      school: req.user.school._id,
      type: "school_fee",
      description: description || "School fee payment",
      status: "pending",
      reference: `EDUPRO-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`,
    };

    if (req.user.role === "parent" && studentId) {
      const student = await User.findOne({ _id: studentId, school: req.user.school._id, role: "student" });
      if (student) {
        paymentData.metadata = { linkedStudentId: studentId, linkedStudentName: student.name };
      }
    }

    const payment = await Payment.create(paymentData);
    req.app.get("io")?.emit("paymentUpdated");
    res.json(payment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ school: req.user.school._id, type: "school_fee" })
      .populate("user", "name email phoneNumber role")
      .sort({ createdAt: -1 });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const updatePaymentStatus = async (req, res) => {
  try {
    const payment = await Payment.findOne({ _id: req.params.id, school: req.user.school._id })
      .populate("user", "name email phoneNumber");
    if (!payment) return res.status(404).json({ message: "Payment not found" });

    payment.status = req.body.status;
    payment.confirmedAt = req.body.status === "approved" ? new Date() : null;
    await payment.save();
    req.app.get("io")?.emit("paymentUpdated");

    if (payment.user?.email) {
      try { await sendEmail({ to: payment.user.email, subject: `EduPro payment ${payment.status}`, text: `Hello ${payment.user.name}, your school fee payment has been ${payment.status}.` }); } catch {}
    }
    res.json(payment);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const getMyPayments = async (req, res) => {
  try {
    const payments = await Payment.find({ school: req.user.school._id, user: req.user._id })
      .populate("user", "name email phoneNumber role")
      .sort({ createdAt: -1 });
    res.json(payments);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const deletePayment = async (req, res) => {
  try {
    const payment = await Payment.findOneAndDelete({ _id: req.params.id, school: req.user.school._id });
    if (!payment) return res.status(404).json({ message: "Payment not found" });
    req.app.get("io")?.emit("paymentUpdated");
    res.json({ message: "Payment deleted" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const clearAllPayments = async (req, res) => {
  try {
    await Payment.deleteMany({ school: req.user.school._id, type: "school_fee" });
    req.app.get("io")?.emit("paymentUpdated");
    res.json({ message: "All payment records cleared" });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

export const generateReceipt = async (req, res) => {
  try {
    const payment = await Payment.findOne({ _id: req.params.id, school: req.user.school._id })
      .populate("user", "name email");
    if (!payment) return res.status(404).json({ message: "Payment not found" });

    if (req.user.role !== "admin" && String(payment.user?._id) !== String(req.user._id)) {
      return res.status(403).json({ message: "Not allowed" });
    }

    const school = await School.findById(req.user.school._id);
    const receipt = {
      receiptNumber: payment.reference || `RCP-${payment._id.toString().slice(-8).toUpperCase()}`,
      schoolName: school?.name || "EduPro School",
      schoolLogo: school?.logo || null,
      studentName: payment.user?.name || "N/A",
      studentEmail: payment.user?.email || "",
      linkedStudent: payment.metadata?.linkedStudentName || null,
      amount: payment.amount,
      currency: payment.currency || "NGN",
      status: payment.status,
      description: payment.description || "School fee payment",
      paymentDate: payment.paidAt || payment.createdAt,
      confirmedAt: payment.confirmedAt || null,
      reference: payment.reference,
      gateway: payment.gateway,
    };
    res.json(receipt);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};
