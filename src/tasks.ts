import type { Task, TaskList } from "@dockpost/sdk";

/** What the main pane shows: the tasks due by today, or one list. */
export type Selection = { kind: "today" } | { kind: "list"; account: string; id: string };

/** The tasks a selection shows; done ones only when asked for, after the open ones, and by due day and title. */
export function shown(tasks: Task[], selection: Selection, today: string, withDone: boolean): Task[] {
  const picked = tasks.filter((task) => {
    if (task.done && !withDone) return false;
    if (selection.kind === "today") return !task.done && task.due !== null && task.due <= today;
    return task.account === selection.account && task.list === selection.id;
  });
  // As the core sorts what it returns, so that a task just added keeps its place.
  const place = (t: Task) => `${Number(t.done)}${t.due ?? "~"}\n${t.title}`;
  return picked.sort((a, b) => (place(a) < place(b) ? -1 : place(a) > place(b) ? 1 : 0));
}

/** How a due day reads against today. */
export function dueState(task: Task, today: string): "overdue" | "today" | "later" | null {
  if (!task.due) return null;
  if (task.done) return "later";
  return task.due < today ? "overdue" : task.due === today ? "today" : "later";
}

/** Where a new task goes: the open list, or the first account's default list. */
export function targetList(selection: Selection, lists: TaskList[]): TaskList | undefined {
  if (selection.kind === "list") return lists.find((l) => l.account === selection.account && l.id === selection.id);
  return lists.find((l) => l.isDefault) ?? lists[0];
}
