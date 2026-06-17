import React from 'react';
import { LogOut, LayoutGrid, MessageCircle } from 'lucide-react';

export default function Sidebar({
  team,
  currentUser,
  activeView,
  setActiveView,
  isOpen,
  onClose,
}) {
  const onlineMembers = team.filter((m) => m.status === 'online');

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`fixed lg:relative top-0 left-0 h-screen w-64 bg-white border-r border-[#DCE1E6] flex flex-col p-6 z-40 transition-transform duration-300 ${
          isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        }`}
      >
        {/* Logo */}
        <div className="mb-8">
          <h1 className="text-2xl font-bold text-[#2F6F66]">Atlas</h1>
          <p className="text-xs text-[#5B6573] mt-1">Team Management Bot</p>
        </div>

        {/* Status indicator */}
        <div className="mb-8 flex items-center gap-2 px-3 py-2 rounded-full bg-[#E4EFEC] border border-[#2F6F66]">
          <div className="h-2 w-2 rounded-full bg-[#2F6F66] animate-pulse"></div>
          <span className="text-xs font-medium text-[#2F6F66]">Live updates connected</span>
        </div>

        {/* Navigation */}
        <nav className="mb-8 space-y-2 flex-1">
          <button
            onClick={() => {
              setActiveView('dashboard');
              onClose();
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeView === 'dashboard'
                ? 'bg-[#E4EFEC] text-[#2F6F66] font-medium'
                : 'text-[#5B6573] hover:bg-[#F5F6F7]'
            }`}
          >
            <LayoutGrid className="h-5 w-5" />
            <span>Dashboard</span>
          </button>
          <button
            onClick={() => {
              setActiveView('chat');
              onClose();
            }}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              activeView === 'chat'
                ? 'bg-[#E4EFEC] text-[#2F6F66] font-medium'
                : 'text-[#5B6573] hover:bg-[#F5F6F7]'
            }`}
          >
            <MessageCircle className="h-5 w-5" />
            <span>Check in with Atlas</span>
          </button>
        </nav>

        {/* Online now section */}
        <div className="mb-8">
          <p className="text-xs font-semibold uppercase text-[#5B6573] mb-3">Online now</p>
          <div className="flex -space-x-3">
            {onlineMembers.map((member) => (
              <div
                key={member._id}
                className="relative group"
                title={member.name}
              >
                <img
                  src={member.avatar}
                  alt={member.name}
                  className="h-9 w-9 rounded-full border-2 border-white shadow-sm"
                />
                <div className="absolute -bottom-1 -right-1 h-3 w-3 rounded-full bg-green-500 border border-white"></div>
                <div className="absolute bottom-full left-1/2 transform -translate-x-1/2 mb-2 px-2 py-1 bg-[#1B2430] text-white text-xs rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                  {member.name}
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Current user section */}
        <div className="border-t border-[#DCE1E6] pt-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src={currentUser.avatar}
                alt={currentUser.name}
                className="h-10 w-10 rounded-full"
              />
              <div>
                <p className="text-sm font-medium text-[#1B2430]">{currentUser.name}</p>
                <p className="text-xs text-[#5B6573]">{currentUser.role}</p>
              </div>
            </div>
            <button className="p-2 hover:bg-[#F5F6F7] rounded-lg transition-colors text-[#5B6573]">
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}
