import mongoose from 'mongoose';

const statusUpdateSchema = new mongoose.Schema({
  status: {
    type: String,
    enum: ['To Do', 'In Progress', 'In Review', 'Done'],
    required: true
  },
  updatedAt: {
    type: Date,
    default: Date.now
  },
  updatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  comment: String
}, { _id: false });

const taskSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Please provide a task title'],
      trim: true,
      maxlength: [100, 'Task title cannot be more than 100 characters']
    },
    description: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: {
        values: ['To Do', 'In Progress', 'In Review', 'Done'],
        message: '{VALUE} is not a supported status'
      },
      default: 'To Do'
    },
    assignedTo: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'A task must be assigned to a user']
    },
    blocker: {
      type: String,
      trim: true,
      default: null // null or empty string means not blocked. Any text describes the blocker
    },
    category: {
      type: String,
      trim: true,
      default: 'General'
    },
    history: [statusUpdateSchema]
  },
  {
    timestamps: true
  }
);

// Indexing for faster queries and sorted lookups
taskSchema.index({ status: 1, assignedTo: 1 });
taskSchema.index({ createdAt: -1 });

const Task = mongoose.model('Task', taskSchema);
export default Task;
