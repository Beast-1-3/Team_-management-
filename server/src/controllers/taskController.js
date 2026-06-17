import Task from '../models/Task.js';
import User from '../models/User.js';

// Helper to broadcast socket events
const broadcastTaskUpdate = (req, eventName, data) => {
  const io = req.app.get('io');
  if (io) {
    io.emit(eventName, data);
    console.log(`Socket broadcast emitted: ${eventName}`);
  } else {
    console.warn('Socket.io server instance (io) not found on app. Cannot broadcast.');
  }
};

// @desc    Get all tasks with assignee populated
// @route   GET /api/v1/tasks
// @access  Public
export const getTasks = async (req, res, next) => {
  try {
    const tasks = await Task.find()
      .populate('assignedTo', 'name email role avatar')
      .sort({ updatedAt: -1 });
    
    res.status(200).json({
      success: true,
      count: tasks.length,
      data: tasks
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Get single task
// @route   GET /api/v1/tasks/:id
// @access  Public
export const getTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id).populate('assignedTo', 'name email role avatar');
    
    if (!task) {
      return res.status(404).json({
        success: false,
        error: `Task not found with id of ${req.params.id}`
      });
    }

    res.status(200).json({
      success: true,
      data: task
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Create new task
// @route   POST /api/v1/tasks
// @access  Public
export const createTask = async (req, res, next) => {
  try {
    const { title, description, status, assignedTo, blocker, category } = req.body;

    // Verify user exists
    const userExists = await User.findById(assignedTo);
    if (!userExists) {
      return res.status(400).json({
        success: false,
        error: `Assigned user ${assignedTo} does not exist.`
      });
    }

    const task = await Task.create({
      title,
      description,
      status: status || 'To Do',
      assignedTo,
      blocker: blocker || null,
      category: category || 'General',
      history: [{
        status: status || 'To Do',
        updatedBy: assignedTo,
        comment: 'Initial task creation'
      }]
    });

    const populatedTask = await Task.findById(task._id).populate('assignedTo', 'name email role avatar');

    // Emit live WebSocket update
    broadcastTaskUpdate(req, 'task:created', populatedTask);

    res.status(201).json({
      success: true,
      data: populatedTask
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Update task
// @route   PUT /api/v1/tasks/:id
// @access  Public
export const updateTask = async (req, res, next) => {
  try {
    const { title, description, status, assignedTo, blocker, category, comment } = req.body;
    let task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: `Task not found with id of ${req.params.id}`
      });
    }

    const updates = {};
    if (title !== undefined) updates.title = title;
    if (description !== undefined) updates.description = description;
    if (category !== undefined) updates.category = category;
    if (blocker !== undefined) updates.blocker = blocker || null; // Normalize empty strings to null
    
    if (assignedTo !== undefined) {
      const userExists = await User.findById(assignedTo);
      if (!userExists) {
        return res.status(400).json({
          success: false,
          error: `Assigned user ${assignedTo} does not exist.`
        });
      }
      updates.assignedTo = assignedTo;
    }

    // Handle status change history
    if (status !== undefined && status !== task.status) {
      updates.status = status;
      
      // Add to status history
      const historyUpdate = {
        status,
        updatedAt: new Date(),
        updatedBy: assignedTo || task.assignedTo,
        comment: comment || 'Status updated'
      };
      
      await Task.findByIdAndUpdate(
        req.params.id,
        { $push: { history: historyUpdate } }
      );
    }

    task = await Task.findByIdAndUpdate(req.params.id, updates, {
      new: true,
      runValidators: true
    }).populate('assignedTo', 'name email role avatar');

    // Emit live WebSocket update
    broadcastTaskUpdate(req, 'task:updated', task);

    res.status(200).json({
      success: true,
      data: task
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete task
// @route   DELETE /api/v1/tasks/:id
// @access  Public
export const deleteTask = async (req, res, next) => {
  try {
    const task = await Task.findById(req.params.id);

    if (!task) {
      return res.status(404).json({
        success: false,
        error: `Task not found with id of ${req.params.id}`
      });
    }

    await task.deleteOne();

    // Emit live WebSocket delete event
    broadcastTaskUpdate(req, 'task:deleted', { id: req.params.id });

    res.status(200).json({
      success: true,
      data: {}
    });
  } catch (error) {
    next(error);
  }
};
