import type { Message } from './types'

type TaskState = 'pending' | 'in_progress' | 'completed'

export interface TaskItem {
  id: string
  subject: string
  status: TaskState
}

const STATES: string[] = ['pending', 'in_progress', 'completed']

/**
 * Claude's to-do list as it stands after these messages, replayed from its task tools: TaskCreate adds a task (its id comes back
 * as "Task #3 created…"), TaskUpdate changes the status or subject, or removes it with status "deleted".
 */
export function taskList(messages: Message[]): TaskItem[] {
  const tasks = new Map<string, TaskItem>()
  for (const message of messages) {
    for (const block of message.blocks) {
      if (block.type !== 'tool' || !block.task || block.status !== 'done') continue
      if (block.name === 'TaskCreate') {
        const id = /#(\w+)/.exec(block.output ?? '')?.[1]
        if (id) tasks.set(id, { id, subject: block.task.subject ?? '', status: 'pending' })
      } else if (block.name === 'TaskUpdate' && block.task.id) {
        const task = tasks.get(block.task.id)
        if (!task) continue
        if (block.task.status === 'deleted') tasks.delete(task.id)
        else tasks.set(task.id, {
          ...task,
          subject: block.task.subject || task.subject,
          status: STATES.includes(block.task.status ?? '') ? (block.task.status as TaskState) : task.status
        })
      }
    }
  }
  return [...tasks.values()]
}
