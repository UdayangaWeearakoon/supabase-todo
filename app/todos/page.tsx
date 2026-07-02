"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "../lib/supabase";

const supabase = createClient();

type Todo = {
  id: number;
  task: string;
  completed: boolean;
};

export default function TodosPage() {
  const router = useRouter();
  const [todos, setTodos] = useState<Todo[]>([]);
  const [task, setTask] = useState("");
  const [userEmail, setUserEmail] = useState("");

  // Redirect to login if no session, otherwise load todos
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (!session) {
        router.push("/login");
      } else {
        setUserEmail(session.user.email ?? "");
        fetchTodos();
      }
    });
  }, []);

  // Fetch all todos for the logged-in user (RLS handles filtering)
  async function fetchTodos() {
    const { data } = await supabase.from("todos").select("*");
    if (data) setTodos(data);
  }

  // Insert a new todo tied to the current user
  async function addTodo() {
    if (!task.trim()) return;
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (!user) return;

    await supabase.from("todos").insert({
      task: task.trim(),
      user_id: user.id,
    });

    setTask("");
    fetchTodos();
  }

  // Toggle completed status
  async function toggleTodo(id: number, completed: boolean) {
    await supabase.from("todos").update({ completed }).eq("id", id);
    fetchTodos();
  }

  // Delete a todo by id (RLS ensures only the owner can delete)
  async function deleteTodo(id: number) {
    await supabase.from("todos").delete().eq("id", id);
    fetchTodos();
  }

  // Sign out and go back to login
  async function handleLogout() {
    await supabase.auth.signOut();
    router.push("/login");
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col items-center p-8 relative">
      {userEmail && (
        <div className="fixed top-4 right-4 text-xs text-zinc-500">
          {userEmail}
        </div>
      )}
      <header className="w-full max-w-md flex items-center justify-between mb-8">
        <h1 className="text-2xl font-bold tracking-tight">Todos</h1>
        <button
          onClick={handleLogout}
          className="rounded-lg border border-zinc-800 bg-zinc-900 px-3 py-1.5 text-sm text-zinc-300 transition-colors duration-200 hover:bg-zinc-800"
        >
          Logout
        </button>
      </header>

      <div className="flex w-full max-w-md gap-2 mb-4">
        <input
          type="text"
          placeholder="Add a todo..."
          value={task}
          onChange={(e) => setTask(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && addTodo()}
          className="flex-1 rounded-lg border border-zinc-800 bg-zinc-900 px-4 py-2 text-zinc-100 placeholder-zinc-500 transition-all focus:outline-none focus:ring-2 focus:ring-white/20"
        />
        <button
          onClick={addTodo}
          className="rounded-lg bg-white px-4 py-2 font-medium text-zinc-950 transition-colors duration-200 hover:bg-zinc-200"
        >
          Add
        </button>
      </div>

      <div className="w-full max-w-md rounded-xl border border-zinc-800 bg-zinc-900 p-1 divide-y divide-zinc-800">
        {todos.length === 0 && (
          <p className="px-4 py-8 text-center text-sm text-zinc-500">
            No todos yet. Add one above!
          </p>
        )}
        {todos.map((todo) => (
          <div
            key={todo.id}
            className="group flex items-center justify-between px-4 py-3"
          >
            <div className="flex items-center gap-3">
              <input
                type="checkbox"
                checked={todo.completed}
                onChange={() => toggleTodo(todo.id, !todo.completed)}
                className="h-4 w-4 rounded border-zinc-700 bg-zinc-800 text-white focus:ring-0 focus:ring-offset-0"
              />
              <span
                className={`text-sm font-medium transition-colors duration-200 ${
                  todo.completed
                    ? "text-zinc-500 line-through"
                    : "text-zinc-200"
                }`}
              >
                {todo.task}
              </span>
            </div>
            <button
              onClick={() => deleteTodo(todo.id)}
              className="rounded p-1 text-zinc-500 transition-colors duration-200 hover:text-red-400"
              aria-label="Delete todo"
            >
              <svg
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
                strokeWidth={1.5}
                stroke="currentColor"
                className="h-4 w-4"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="m14.74 9-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 0 1-2.244 2.077H8.084a2.25 2.25 0 0 1-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 0 0-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 0 1 3.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 0 0-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 0 0-7.5 0"
                />
              </svg>
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
