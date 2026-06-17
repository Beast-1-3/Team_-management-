import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import dotenv from 'dotenv';
import connectDB from './config/db.js';
import User from './models/User.js';
import Task from './models/Task.js';

// Load route controllers
import { getTasks, getTask, createTask, updateTask, deleteTask } from './controllers/taskController.js';
import { handleBotMessage } from './controllers/botController.js';

// Load environment config
dotenv.config();

// Connect to Database
connectDB();

const app = express();
const server = http.createServer(app);

// Socket.io Server initialization
const io = new Server(server, {
  cors: {
    origin: '*', // For development flexibility; restrict in production
    methods: ['GET', 'POST', 'PUT', 'DELETE']
  }
});

// Expose Socket.io instance to Express controllers via app registry
app.set('io', io);

// Middleware
app.use(cors());
app.use(express.json());

// Socket.io event listeners
io.on('connection', (socket) => {
  console.log(`Socket client connected: ${socket.id}`);
  
  socket.on('disconnect', () => {
    console.log(`Socket client disconnected: ${socket.id}`);
  });
});

// Seed API endpoint and automatic seeding function
const seedDatabase = async () => {
  try {
    const userCount = await User.countDocuments();
    if (userCount > 0) {
      console.log('Database already seeded. Skipping auto-seeding.');
      return;
    }

    console.log('Database is empty. Seeding default team and tasks...');

    // 1. Create Users
    const users = await User.create([
      {
        name: 'Sarah Chen',
        email: 'sarah@company.com',
        password: 'password123',
        role: 'Team Lead',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Sarah'
      },
      {
        name: 'Alex Rivera',
        email: 'alex@company.com',
        password: 'password123',
        role: 'Developer',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Alex'
      },
      {
        name: 'Elena Rostova',
        email: 'elena@company.com',
        password: 'password123',
        role: 'Designer',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Elena'
      },
      {
        name: 'Marcus Brody',
        email: 'marcus@company.com',
        password: 'password123',
        role: 'Product Manager',
        avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=Marcus'
      }
    ]);

    console.log(`Seeded ${users.length} users successfully.`);

    // 2. Create Initial Tasks
    const tasks = await Task.create([
      {
        title: 'Backend DB Configuration',
        description: 'Set up Mongoose connection pools and schema architectures.',
        status: 'Done',
        assignedTo: users[1]._id,
        category: 'Database'
      },
      {
        title: 'Dashboard Bento Grid UI',
        description: 'Implement a beautiful dashboard displaying key metrics and kanban columns.',
        status: 'In Progress',
        assignedTo: users[1]._id,
        category: 'Frontend'
      },
      {
        title: 'Design Figma System V2',
        description: 'Create high-fidelity mocks and component systems for dark mode.',
        status: 'In Review',
        assignedTo: users[2]._id,
        category: 'Design'
      },
      {
        title: 'Write API Documentation',
        description: 'Publish clear Swagger/Postman docs for task and AI endpoints.',
        status: 'To Do',
        assignedTo: users[3]._id,
        category: 'Product'
      }
    ]);

    console.log(`Seeded ${tasks.length} tasks successfully.`);
  } catch (error) {
    console.error('Seeding database failed:', error);
  }
};

// Trigger database seeding check
seedDatabase();

// Route mappings
const router = express.Router();

// Users API
router.get('/users', async (req, res, next) => {
  try {
    const users = await User.find().select('-password');
    res.json({ success: true, count: users.length, data: users });
  } catch (error) {
    next(error);
  }
});

router.post('/users', async (req, res, next) => {
  try {
    const { name, email, password, role, avatar } = req.body;
    const user = await User.create({ name, email, password, role, avatar });
    const userObj = user.toObject();
    delete userObj.password;
    res.status(201).json({ success: true, data: userObj });
  } catch (error) {
    next(error);
  }
});

// Tasks CRUD API
router.route('/tasks')
  .get(getTasks)
  .post(createTask);

router.route('/tasks/:id')
  .get(getTask)
  .put(updateTask)
  .delete(deleteTask);

// Bot Messaging API
router.post('/bot/message', handleBotMessage);

// Manual Seeding Trigger
router.post('/seed', async (req, res, next) => {
  try {
    await User.deleteMany({});
    await Task.deleteMany({});
    await seedDatabase();
    res.status(200).json({ success: true, message: 'Database reset and seeded successfully!' });
  } catch (error) {
    next(error);
  }
});

// Register router under API path prefix
app.use('/api/v1', router);

// Health check endpoint
app.get('/health', (req, res) => {
  res.status(200).json({ status: 'healthy', timestamp: new Date() });
});

// Custom Asynchronous Try-Catch Global Error Handling Middleware
app.use((err, req, res, next) => {
  console.error('SERVER ERROR INTERCEPTED:', err);

  // Mongoose validation errors
  let errorResponse = {
    success: false,
    error: err.message || 'Server Error'
  };

  let statusCode = 500;

  if (err.name === 'ValidationError') {
    statusCode = 400;
    errorResponse.error = Object.values(err.errors).map(val => val.message).join(', ');
  }

  // Mongoose duplicate key
  if (err.code === 11000) {
    statusCode = 400;
    errorResponse.error = 'Duplicate field value entered';
  }

  // Mongoose bad ObjectId format
  if (err.name === 'CastError') {
    statusCode = 400;
    errorResponse.error = `Resource not found with format of ${err.value}`;
  }

  res.status(statusCode).json(errorResponse);
});

// Initialize server listening port
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`Server running in ${process.env.NODE_ENV || 'development'} mode on port ${PORT}`);
});
