import React, { useState, useEffect } from 'react';
import Sidebar from './components/Sidebar';
import Dashboard from './features/Dashboard';
import ChatInterface from './components/ChatInterface';

const API_BASE_URL = 'http://localhost:5001/api/v1';


function App() {
  const [team, setTeam] = useState([]);
  const [tasks, setTasks] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [activeView, setActiveView] = useState('dashboard');
  const [currentUser, setCurrentUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [chatMessages, setChatMessages] = useState([
    {
      id: 'msg-init-1',
      sender: 'bot',
      text: 'Hey! I\'m Atlas, your project manager. How\'s the team doing today?',
      timestamp: new Date(Date.now() - 30 * 60 * 1000),
    },
  ]);
  const [isTyping, setIsTyping] = useState(false);

  // Fetch users and tasks from backend API
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        
        // Fetch users
        const usersRes = await fetch(`${API_BASE_URL}/users`);
        const usersData = await usersRes.json();
        const users = usersData.data || [];
        
        // Add status and avatar if not present
        const teamWithStatus = users.map((user, idx) => ({
          ...user,
          status: idx < 3 ? 'online' : 'away',
          avatar: `https://api.dicebear.com/9.x/avataaars/svg?seed=${user._id}&scale=80`,
        }));
        
        setTeam(teamWithStatus);
        if (teamWithStatus.length > 0) {
          setCurrentUser(teamWithStatus[0]);
        }

        // Fetch tasks
        const tasksRes = await fetch(`${API_BASE_URL}/tasks`);
        const tasksData = await tasksRes.json();
        const fetchedTasks = tasksData.data || [];
        
        // Transform tasks to match UI format
        const transformedTasks = fetchedTasks.map((task) => ({
          id: task._id,
          title: task.title,
          description: task.description,
          status: task.status || 'To Do',
          priority: task.priority || 'Medium',
          progress: task.progress || 0,
          updatedAt: new Date(task.updatedAt),
          blocker: task.blocker || null,
          assignee: teamWithStatus.find(u => u._id === task.assignedTo) || teamWithStatus[0],
        }));
        
        setTasks(transformedTasks);
        setLoading(false);
      } catch (error) {
        console.error('Error fetching data:', error);
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const handleSimulateUpdate = () => {
    const newMessage = {
      id: `msg-${Date.now()}-1`,
      sender: 'user',
      text: 'Hey, I\'m stuck — waiting on the design assets from marketing before I can finish the onboarding flow. This is blocking me pretty hard right now.',
      timestamp: new Date(),
    };

    setChatMessages((prev) => [...prev, newMessage]);
    setIsTyping(true);

    setTimeout(() => {
      setIsTyping(false);
      const botReply = {
        id: `msg-${Date.now()}-2`,
        sender: 'bot',
        text: 'Thanks for the update! I can see that task is now flagged as blocked. Design assets are critical for the onboarding flow. Have you reached out to the team directly? Sometimes a quick sync can help move things forward. I\'m here to support you either way.',
        timestamp: new Date(),
      };
      setChatMessages((prev) => [...prev, botReply]);
    }, 2000);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen bg-[#EEF1F4]">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-[#2F6F66] mx-auto mb-4"></div>
          <p className="text-[#1B2430] font-inter">Loading Atlas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen bg-[#EEF1F4]">
      {/* Sidebar */}
      <Sidebar
        team={team}
        currentUser={currentUser}
        activeView={activeView}
        setActiveView={setActiveView}
        onOpen={() => setSidebarOpen(true)}
        onClose={() => setSidebarOpen(false)}
        isOpen={sidebarOpen}
      />

      {/* Main content */}
      <main className="flex-1 flex flex-col overflow-hidden">
        {activeView === 'dashboard' ? (
          <Dashboard
            tasks={tasks}
            setTasks={setTasks}
            team={team}
            onSimulate={handleSimulateUpdate}
          />
        ) : (
          <ChatInterface
            messages={chatMessages}
            setMessages={setChatMessages}
            isTyping={isTyping}
            setIsTyping={setIsTyping}
            currentUser={currentUser}
            team={team}
            tasks={tasks}
          />
        )}
      </main>
    </div>
  );
}

export default App;
