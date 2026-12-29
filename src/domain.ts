export function roll(input: string) {
  const id = input.trim().toUpperCase()
  return /^(24|25|26)L3[15]A([0-9]{4}|[A-Z]{4})$/.test(id) ? id : null
}
export type Line = { id: number; name: string; outlet: string; price: number; qty: number; size: number }
export function summary(lines: Pick<Line, 'qty' | 'price' | 'outlet'>[]) {
  const parts: Record<string, number> = {}
  let total = 0,
    count = 0
  for (const { outlet, qty, price } of lines) {
    parts[outlet] = (parts[outlet] ?? 0) + qty * price
    total += qty * price
    count += qty
  }
  return { parts, total, count }
}
export type Dish = {
  id: number
  name: string
  service: string
  outlet: string
  prices: Record<string, number>
  supply: number
  left: number
  rev: number
  active: boolean
}
export type Receipt = {
  outlet: string
  lines: Line[]
  total: number
  method: string
  day: string
  collected: string
}
export type Order = Receipt & {
  id: string
  token: number
  service: string
  state: string
  paid: string | null
  pickup: number
  deadline: string
  slot: number
}
export type Report = {
  day: string
  outlet: string
  revenue: number
  cash: number
  paid: number
  collected: number
  missed: number
  orders: number
  demand: Record<string, number>
}
export type Snapshot = {
  rushCounts?: {service: string; slot: number; count: number}[]
  wishes?: {dish: string; count: number}[]
  feedback?: {dish: string; rating: string; count: number}[]
  averageReadySeconds?: number | null
  day: string
  roll: string | null
  minute: number
  role: 'student' | 'counter' | 'kitchen'
  outlet: string | null
  menu: Dish[]
  orders: Order[]
  history: Receipt[]
  reports: Report[]
  slots: { service: string; slot: number; deadline: number }[]
}
export const money = (paise: number) => '₹' + (paise / 100).toLocaleString('en-IN')
export const time = (m: number) =>
  (Math.floor(m / 60) % 12 || 12) + ':' + String(m % 60).padStart(2, '0') + (m < 720 ? ' AM' : ' PM')
export const token = (n: number) => String(n).padStart(3, '0')
export function newlyReady(previous: Pick<Order, 'id' | 'state'>[], current: Pick<Order, 'id' | 'state'>[]) {
  const states = new Map(previous.map((order) => [order.id, order.state]))
  return current.filter((order) => order.state === 'Ready' && states.has(order.id) && states.get(order.id) !== 'Ready').map((order) => order.id)
}
