"use client";

import { CheckSquare, Clock, AlertCircle } from "lucide-react";

const tasks = [
  { id: 1, title: "Edit TechNova Launch Video", editor: "Alex Mercer", deadline: "Today, 5:00 PM", priority: "High", status: "In Progress" },
  { id: 2, title: "Color correct FitLife reel", editor: "Sarah Chen", deadline: "Tomorrow", priority: "Medium", status: "Pending" },
  { id: 3, title: "Review drafts for Wanderlust", editor: "Marcus Johnson", deadline: "Aug 15", priority: "Low", status: "Done" },
];

export default function TasksPage() {
  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-3xl font-bold tracking-tight text-zinc-900">Tasks & Deadlines</h2>
          <p className="text-zinc-500 mt-1">Keep track of ongoing editing tasks and assign work to editors.</p>
        </div>
      </div>

      <div className="grid gap-4">
        {tasks.map((task) => (
          <div key={task.id} className="p-4 bg-white border border-zinc-200 shadow-sm rounded-xl flex items-center justify-between hover:border-zinc-300 transition">
            <div className="flex items-center gap-4">
              <div className={`p-2 rounded-lg ${task.status === 'Done' ? 'bg-emerald-50 text-emerald-600' : 'bg-zinc-100 text-zinc-500'}`}>
                <CheckSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className={`font-medium ${task.status === 'Done' ? 'text-zinc-400 line-through' : 'text-zinc-900'}`}>{task.title}</h3>
                <div className="flex items-center gap-3 mt-1 text-xs text-zinc-500">
                  <span>Assigned to: {task.editor}</span>
                  <span className="flex items-center"><Clock className="w-3 h-3 mr-1" /> {task.deadline}</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <span className={`px-2 py-1 text-xs rounded border ${
                task.priority === 'High' ? 'border-red-200 text-red-600 bg-red-50' :
                task.priority === 'Medium' ? 'border-orange-200 text-orange-600 bg-orange-50' :
                'border-zinc-200 text-zinc-600 bg-zinc-50'
              }`}>
                {task.priority} Priority
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
