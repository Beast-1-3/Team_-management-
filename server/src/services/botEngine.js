import { GoogleGenerativeAI } from '@google/generative-ai';
import Task from '../models/Task.js';
import User from '../models/User.js';
import { SYSTEM_INSTRUCTION, GEMINI_SCHEMA } from './prompts.js';

// Initialize Gemini API client
let genAI = null;
const getGenAIClient = () => {
  if (!genAI) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'YOUR_GEMINI_API_KEY_HERE') {
      console.warn('Warning: GEMINI_API_KEY is not configured or uses placeholder value.');
      return null;
    }
    genAI = new GoogleGenerativeAI(apiKey);
  }
  return genAI;
};

/**
 * Fuzzy search to match task title for a specific user
 */
const findTaskByTitle = async (title, userId) => {
  if (!title) return null;
  
  // Try to find a task matching this title (case-insensitive) assigned to this user
  let task = await Task.findOne({
    assignedTo: userId,
    title: { $regex: new RegExp(title, 'i') }
  });

  // If not found, try to search globally (case-insensitive)
  if (!task) {
    task = await Task.findOne({
      title: { $regex: new RegExp(title, 'i') }
    });
  }
  
  return task;
};

/**
 * Process the incoming chat message and perform silent database updates
 * @param {string} userMessage - Message sent by developer
 * @param {string} userId - User model ID of the developer
 * @param {Array} chatHistory - Previous chat messages context
 * @param {Object} io - Socket.io instance for database updates push notifications
 * @returns {Promise<Object>} - The Gemini empathetic reply text
 */
export const processUserMessage = async (userMessage, userId, chatHistory, io) => {
  const user = await User.findById(userId);
  if (!user) {
    throw new Error(`User not found with ID ${userId}`);
  }

  // Construct context payload for Gemini
  // Combine user details, active tasks, and history to give full context
  const activeTasks = await Task.find({ assignedTo: userId })
    .select('title status blocker category');
  
  const formattedTasksContext = activeTasks.map(t => 
    `- Title: "${t.title}", Status: "${t.status}", Blocker: ${t.blocker ? `"${t.blocker}"` : 'None'}`
  ).join('\n');

  const formattedHistory = chatHistory.slice(-10).map(msg => 
    `${msg.role === 'user' ? user.name : 'Aria (You)'}: ${msg.content}`
  ).join('\n');

  // Direct prompting context containing the user request and system metadata
  const promptContent = `
DEVELOPER DETAILS:
- Name: ${user.name}
- Role: ${user.role}

CURRENT ASSIGNED TASKS:
${formattedTasksContext || 'No current tasks assigned.'}

RECENT CHAT CONVERSATION HISTORY:
${formattedHistory || 'No previous history.'}

NEW MESSAGE FROM ${user.name}:
"${userMessage}"

Identify and extract any task changes, new tasks, or blockers, and reply. Remember to output JSON matching the required schema.
`;

  const aiClient = getGenAIClient();
  
  // Fallback if no API key is provided
  if (!aiClient) {
    const fallbackReply = `Hey ${user.name}, I'd love to help update your tasks, but the Gemini API Key hasn't been configured yet! You can still manage tasks on the dashboard board. Let me know if there's anything else I can support you with.`;
    return {
      reply: fallbackReply,
      updatesExecuted: { action: 'none', message: 'Gemini API not configured' }
    };
  }

  try {
    const model = aiClient.getGenerativeModel({
      model: 'gemini-2.5-flash',
      systemInstruction: SYSTEM_INSTRUCTION
    });

    const result = await model.generateContent({
      contents: promptContent,
      generationConfig: {
        responseMimeType: "application/json",
        responseSchema: GEMINI_SCHEMA,
        temperature: 0.2
      }
    });

    const text = result.response.text();
    const parsedData = JSON.parse(text);
    
    let dbUpdateStatus = { action: 'none', details: null };

    if (parsedData.shouldUpdateTask && parsedData.taskUpdate) {
      const { action, taskTitle, status, blocker, description } = parsedData.taskUpdate;

      if (action === 'create') {
        const newTask = await Task.create({
          title: taskTitle,
          description: description || 'Created via Aria Assistant',
          status: status || 'To Do',
          assignedTo: userId,
          blocker: blocker || null,
          history: [{
            status: status || 'To Do',
            updatedBy: userId,
            comment: 'Task auto-created via chatbot interaction.'
          }]
        });
        
        const populatedTask = await Task.findById(newTask._id).populate('assignedTo', 'name email role avatar');
        
        if (io) {
          io.emit('task:created', populatedTask);
        }
        
        dbUpdateStatus = { action: 'create', details: populatedTask };
      } 
      else if (action === 'update_status' || action === 'add_blocker' || action === 'resolve_blocker') {
        let task = await findTaskByTitle(taskTitle, userId);
        
        // If task not found but they want to update status/blocker, let's create it automatically!
        if (!task && taskTitle) {
          task = await Task.create({
            title: taskTitle,
            description: 'Created dynamically from chat updates',
            status: status || 'In Progress',
            assignedTo: userId,
            blocker: action === 'add_blocker' ? blocker : null,
            history: [{
              status: status || 'In Progress',
              updatedBy: userId,
              comment: 'Task auto-created on status update via chatbot.'
            }]
          });
        }

        if (task) {
          const updates = {};
          
          if (action === 'update_status' && status) {
            updates.status = status;
            
            // Push history log
            await Task.findByIdAndUpdate(task._id, {
              $push: {
                history: {
                  status,
                  updatedAt: new Date(),
                  updatedBy: userId,
                  comment: `Status updated via Chatbot: "${userMessage}"`
                }
              }
            });
          } 
          else if (action === 'add_blocker' && blocker) {
            updates.blocker = blocker;
          } 
          else if (action === 'resolve_blocker') {
            updates.blocker = null;
          }

          const updatedTask = await Task.findByIdAndUpdate(task._id, updates, {
            new: true
          }).populate('assignedTo', 'name email role avatar');

          if (io) {
            io.emit('task:updated', updatedTask);
          }

          dbUpdateStatus = { action, details: updatedTask };
        }
      }
    }

    return {
      reply: parsedData.reply,
      updatesExecuted: dbUpdateStatus
    };

  } catch (error) {
    console.error('Gemini processing error:', error);
    // Return graceful fallback message to keep conversational flow going
    return {
      reply: `I ran into a small error processing that update, but I'm here. Could you tell me a bit more about the task or blocker you're working through?`,
      updatesExecuted: { action: 'error', error: error.message }
    };
  }
};
