// const crypto = require("crypto");

const Session = require("../models/Session.js");
const Question = require("../models/Question.js");

// Create a new session and linked questions
// @desc    Create a new session and linked questions
// @route   POST /api/sessions/create
// @access  Private
const createSession = async (req, res) => {
  try {
    // console.log("BODY:", req.body);
    const { role, experience, topicsToFocus, description, questions } = req.body;
    const userId = req.user._id;

    // const token = crypto.randomBytes(16).toString("hex");
    // const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000);

    const session = await Session.create({
      user: req.user._id,
      token,
      expiresAt,
      role,
      experience,
      topicsToFocus,
      description,
    });

    const questionDocs = await Promise.all(
      questions.map(async (q) => {
        const question = await Question.create({
          session: session._id,
          question: q.question,
          answer: q.answer,
        });
        return question._id;
      })
    );

    session.questions = questionDocs;
    await session.save();

    res.status(201).json({ success: true, session });
  } catch (error) {
    console.error("CREATE SESSION ERROR:", error);
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Get all sessions for the logged-in user
// @desc    Get all sessions for the logged-in user
// @route   GET /api/sessions/my-sessions
// @access  Private

const getMySessions = async (req, res) => {
  try {
    const sessions = await Session.find({ user: req.user._id })
      .sort({ createdAt: -1 })
      .populate("questions");

    res.status(200).json(sessions);
    console.log("Fetched sessions:", sessions);
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Get a session by ID with populated questions
// @desc    Get a session by ID with populated questions
// @route   GET /api/sessions/:id
// @access  Private

const getSessionById = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id)
      .populate({
        path: "questions",
        options: { sort: { isPinned: -1, createdAt: 1 } },
      })
      .exec();

    if (!session) {
      return res.status(404).json({ success: false, message: "Session not found" });
    }

    res.status(200).json({ success: true, session });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

// Delete a session and its questions
// @desc    Delete a session and its questions
// @route   DELETE /api/sessions/:id
// @access  Private

const deleteSession = async (req, res) => {
  try {
    const session = await Session.findById(req.params.id);

    if (!session) {
      return res.status(404).json({ message: "Session not found" });
    }

    if (session.user.toString() !== req.user.id) {
      return res.status(401).json({ message: "Not authorized to delete this session" });
    }

    await Question.deleteMany({ session: session._id });
    await session.deleteOne();

    res.status(200).json({ success: true, message: "Session deleted Successfully" });
  } catch (error) {
    res.status(500).json({ success: false, message: "Server Error" });
  }
};

module.exports = {
  createSession,
  getMySessions,
  getSessionById,
  deleteSession,
};
