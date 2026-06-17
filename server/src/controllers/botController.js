import { processUserMessage } from '../services/botEngine.js';
import User from '../models/User.js';

// @desc    Process chatbot message and update tasks
// @route   POST /api/v1/bot/message
// @access  Public
export const handleBotMessage = async (req, res, next) => {
  try {
    const { message, userId, chatHistory } = req.body;

    if (!message) {
      return res.status(400).json({
        success: false,
        error: 'Please provide a message'
      });
    }

    let targetUserId = userId;

    // Developer convenience: if userId is not provided, fetch the first user in the database
    if (!targetUserId) {
      const firstUser = await User.findOne();
      if (firstUser) {
        targetUserId = firstUser._id;
      } else {
        return res.status(400).json({
          success: false,
          error: 'No users found in database to assign chatbot conversation. Please seed users first.'
        });
      }
    }

    // Retrieve Socket.io instance from Express app registry
    const io = req.app.get('io');

    const result = await processUserMessage(
      message,
      targetUserId,
      chatHistory || [],
      io
    );

    res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    next(error);
  }
};
