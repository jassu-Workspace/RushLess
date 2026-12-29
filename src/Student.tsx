import { useRef, useState } from 'react'
import { Pressable, ScrollView, View, useWindowDimensions } from 'react-native'
import { ArrowRight, ArrowLeft, ChevronDown, MapPin, ShoppingBag, Check } from 'lucide-react-native'
import QRCode from 'react-native-qrcode-svg'
import { randomUUID } from 'expo-crypto'
import {
  Btn,
  Label,
  Photo,
  Reveal,
  Step,
  T,
  row,
  card,
  between,
  green,
  ink,
  paper,
  gold,
  muted,
  rule,
  red,
  styles,
} from './ui'
import {
  money,
  summary,
  time,
  token,
  type Dish,
  type Line,
  type Snapshot,
  type Order,
  type Receipt,
} from './domain'
import type { Run } from './api'
export const services = ['Tiffins', 'Lunch', 'Snacks']
const units = (l: Line) => l.qty * ([1, 3, 4, 7].includes(l.id) ? l.size : 1)
const info = (d: Dish, size: number) =>
  d.id === 8
    ? 'Rice, curry, fry, sambar, curd and a sweet'
    : size > 1
      ? size + ' pieces'
      : d.service === 'Tiffins'
        ? '1 dosa'
        : '1 serving'
export function Lines({ order }: { order: Receipt }) {
  return (
    <>
      {order.lines.map((l, j) => (
        <View key={j} style={between}>
          <T style={{ flex: 1 }}>
            {l.qty} × {l.name}
            {l.size > 1 ? ' (' + l.size + ' pcs)' : ''}
          </T>
          <T b>{money(l.qty * l.price)}</T>
        </View>
      ))}
    </>
  )
}
function Ticket({ order: o, run }: { order: Order; run: Run }) {
  const [confirm, setConfirm] = useState(false)
  const closed = ['Cancelled', 'Expired', 'Completed'].includes(o.state)
  return (
    <View style={{ ...card, alignItems: 'center', gap: 12 }}>
      <View style={{ ...between, width: '100%' }}>
        <T h size={20}>
          {o.outlet}
        </T>
        <T c={green} b>
          {o.service}
        </T>
      </View>
      <T c={closed ? muted : green} b size={18} accessibilityLiveRegion="polite">
        {o.state === 'Called'
          ? 'Your turn! Collect now'
          : o.state === 'Placed' && o.paid
            ? 'Paid · In queue'
            : o.state}
      </T>
      <T h size={closed ? 34 : 79}>
        {token(o.token)}
      </T>
      <T b>{time(o.pickup)} pickup</T>
      {!closed && (
        <>
          <View style={{ padding: 12 }}>
            <QRCode value={o.id} size={150} color={ink} />
          </View>
          <T>Show this QR or say “{o.token}”</T>
        </>
      )}
      <View style={{ gap: 10, width: '100%' }}>
        <View style={rule} />
        <Lines order={o} />
        <View style={between}>
          <T b>{o.paid ? 'Paid by ' + o.method : closed ? 'Unpaid' : 'Due at counter'}</T>
          <T h size={22}>
            {money(o.total)}
          </T>
        </View>
      </View>
      {o.state === 'Completed' && o.lines.map((line) => (
        <View key={line.id} style={{gap: 8, width: '100%'}}>
          <T b>Food check · {line.name}</T>
          <View style={{...row, flexWrap: 'wrap'}}>{['Good', 'Cold', 'Stale', 'Too little'].map((rating) => (
            <Btn key={rating} title={rating} kind="outline" onPress={() => void run('feedback', {id: o.id, dish: line.id, rating})} />
          ))}</View>
        </View>
      ))}
      {!closed && !o.paid && (
        <>
          <T c={red} b>
            Pay by {time(Number(o.deadline.slice(11, 13)) * 60 + Number(o.deadline.slice(14, 16)))}
          </T>
          <View style={row}>
            <Btn
              kind="danger"
              title={confirm ? 'Yes, cancel' : 'Cancel order'}
              onPress={() => (confirm ? run('cancel', { id: o.id }) : setConfirm(true))}
            />
            {confirm && <Btn kind="plain" title="Keep" onPress={() => setConfirm(false)} />}
          </View>
        </>
      )}
    </View>
  )
}
function DishRow({
  dish: d,
  cart,
  edit,
  run,
}: {
  run: Run
  dish: Dish
  cart: Line[]
  edit: (l: Line, n: number) => void
}) {
  const [expanded, open] = useState(false)
  const entries = Object.entries(d.prices)
  const multi = entries.length > 1,
    narrow = useWindowDimensions().width < 375
  const room = d.left - cart.filter((l) => l.id === d.id).reduce((a, l) => a + units(l), 0)
  const current = cart.filter((l) => l.id === d.id)
  const unavailable = !d.active || (!current.length && room < (multi ? +entries[0][0] : 1))
  function step([s, price]: [string, number]) {
    const size = +s,
      qty = current.find((l) => l.size === size)?.qty ?? 0
    return (
      <Step
        qty={qty}
        name={d.name + (multi ? ' ' + s + ' pieces' : '')}
        limit={Math.min(20, qty + Math.floor(room / (multi ? size : 1)))}
        change={(n) => edit({ id: d.id, qty, size, price, name: d.name, outlet: d.outlet }, n)}
      />
    )
  }
  return (
    <View style={{ gap: 11, paddingVertical: 15, borderBottomWidth: 1, borderColor: '#DDE1D5' }}>
      <View style={row}>
        <Photo id={d.id} size={narrow ? 60 : 83} />
        <View style={{ flex: 1, gap: 3 }}>
          <T h size={18}>
            {d.name}
          </T>
          <T size={14} c={muted}>
            {multi ? entries.map(([s]) => s).join(', ') + ' pieces' : info(d, +entries[0][0])}
          </T>
          <T b c={green}>
            {multi ? 'From ' : ''}
            {money(Math.min(...Object.values(d.prices)))}
          </T>
          {d.active && d.left <= 10 && d.left > 0 && (
            <T size={12} b c={red}>
              {d.left} {multi ? 'pieces' : 'plates'} left
            </T>
          )}
        </View>
        {unavailable ? (
          d.active && d.left === 0 ? <Btn kind="outline" title="I wanted this" onPress={() => void run('wish', {dish: d.id})} /> : <T c={red}>Sold out</T>
        ) : multi ? (
          <Btn
            kind={current.length ? 'solid' : 'outline'}
            title={expanded ? 'Close' : current.length ? summary(current).count + ' added' : 'Add +'}
            label={'Choose ' + d.name + ' portion'}
            onPress={() => open(!expanded)}
          />
        ) : (
          step(entries[0])
        )}
      </View>
      {multi && !unavailable && expanded && (
        <Reveal style={{ gap: 9 }}>
          {entries.map((e) => (
            <View key={e[0]} style={between}>
              <T b>
                {e[0]} pcs · {money(e[1])}
              </T>
              {step(e)}
            </View>
          ))}
        </Reveal>
      )}
    </View>
  )
}
type Props = { data: Snapshot; run: Run; tab: string; nav: (s: string) => void; busy: boolean }
export function Student({ data, run, tab, nav, busy }: Props) {
  const { width } = useWindowDimensions(),
    wide = width >= 960
  const [service, choose] = useState(
    data.slots[0]?.service ?? (data.minute < 660 ? 'Tiffins' : data.minute < 845 ? 'Lunch' : 'Snacks'),
  )
  const options = data.slots
    .filter((s) => s.service === service)
    .sort((a, b) => (a.slot || 9999) - (b.slot || 9999))
  const [slot, pick] = useState<number | null>(null)
  const selected = slot === null ? options[0] : options.find((v) => v.slot === slot)
  const [show, setShow] = useState(false),
    [cart, setCart] = useState<Line[]>([]),
    [switchTo, setSwitch] = useState('')
  const pending = useRef<{ key: string; data: string } | null>(null)
  const { count, total, parts } = summary(cart)
  function edit(l: Line, n: number) {
    const others = cart.filter((x) => x.id !== l.id || x.size !== l.size)
    setCart(n ? [...others, { ...l, qty: n }] : others)
    if (n && slot === null && selected) pick(selected.slot)
  }
  function change(next: string) {
    if (next === service) return
    if (cart.length && switchTo !== next) {
      setSwitch(next)
      return
    }
    setSwitch('')
    choose(next)
    setCart([])
    pick(null)
    setShow(false)
  }
  const stale = cart.some((l) => {
    const d = data.menu.find((d) => d.id === l.id)
    return (
      !d?.active ||
      d.prices[l.size] !== l.price ||
      cart.filter((a) => a.id === l.id).reduce((a, b) => a + units(b), 0) > d.left
    )
  })
  const submit = () => {
    if (!selected || !count || stale || busy) return
    const payload = {
      slot: selected.slot,
      day: data.day,
      lines: cart.map(({ id, size, price, qty }) => ({ id, size, price, qty })),
    }
    const serialized = JSON.stringify(payload)
    if (pending.current?.data !== serialized) pending.current = { key: randomUUID(), data: serialized }
    void run('book', { ...payload, request: pending.current.key }, () => {
      setCart([])
      pick(null)
      pending.current = null
      nav('Tickets')
    })
  }
  const slots = (
    <View style={{ gap: 10 }}>
      {options.map((v) => (
        <Btn
          key={v.slot}
          kind={v.slot === selected?.slot ? 'solid' : 'outline'}
          onPress={() => {
            pick(v.slot)
            setShow(false)
          }}
          title={(v.slot === 0 ? 'As soon as ready' : time(v.slot)) + (data.rushCounts ? ' · ' + (data.rushCounts.find((c) => c.service === service && c.slot === v.slot)?.count ?? 0) + ' orders' + (options.length > 1 && (data.rushCounts.find((c) => c.service === service && c.slot === v.slot)?.count ?? 0) === Math.min(...options.map((o) => data.rushCounts?.find((c) => c.service === service && c.slot === o.slot)?.count ?? 0)) ? ' · Less busy' : '') : '')}
        >
          {selected?.slot === v.slot && <Check color="white" size={17} />}
        </Btn>
      ))}
      {!options.length && (
        <T b c={red}>
          Bookings closed.{' '}
          {
            ['Order from 7:30 to 10:40 AM.', 'Order from 11:40 AM to 2 PM.', 'Order from 2 to 5:10 PM.'][
              services.indexOf(service)
            ]
          }
        </T>
      )}
    </View>
  )
  const checkout = (
    <View style={{ gap: 18 }}>
      <T h size={28}>
        Your cart
      </T>
      {!count ? (
        <T c={muted}>Add a dish to reserve your pickup.</T>
      ) : (
        <>
          {Object.keys(parts).length > 1 && (
            <T b c={green}>
              Two counters, two payments. Each gets its own token.
            </T>
          )}
          {Object.entries(parts).map(([outlet, amount]) => (
            <View key={outlet} style={card}>
              <Label>{outlet}</Label>
              {cart
                .filter((l) => l.outlet === outlet)
                .map((l) => (
                  <View key={l.id + '-' + l.size} style={between}>
                    <View style={{ flex: 1 }}>
                      <T b>{l.name}</T>
                      <T size={14} c={muted}>
                        {l.size > 1 ? l.size + ' pcs · ' : ''}
                        {money(l.price)} each
                      </T>
                    </View>
                    <Step name={l.name} qty={l.qty} change={(n) => edit(l, n)} />
                  </View>
                ))}
              <View style={rule} />
              <View style={between}>
                <T b>Due at counter</T>
                <T h size={21}>
                  {money(amount)}
                </T>
              </View>
            </View>
          ))}
          <T h size={19}>
            Pick up today
          </T>
          {slots}
          {selected ? (
            <T>Pay by {time(selected.deadline)} with cash or UPI to keep your order.</T>
          ) : (
            <T c={red}>Choose an available pickup time.</T>
          )}
          {stale && (
            <T c={red}>Price or stock changed. Remove unavailable portions and add them again.</T>
          )}
          <Btn
            disabled={busy || stale || !selected}
            title={'Place order · ' + money(total)}
            style={{ minHeight: 57 }}
            onPress={submit}
          />
          <Btn
            kind="plain"
            title="Clear cart"
            onPress={() => {
              setCart([])
              nav('Menu')
            }}
          />
        </>
      )}
    </View>
  )
  const active = data.orders.filter((o) => !['Expired', 'Cancelled', 'Completed'].includes(o.state))
  const menu = (
    <View style={{ flex: 1, gap: 16 }}>
      <View style={{ ...row, gap: 6 }}>
        {services.map((s) => (
          <Btn
            key={s}
            title={s}
            kind={service === s ? 'solid' : 'plain'}
            style={{ flex: 1, paddingHorizontal: 3 }}
            onPress={() => change(s)}
          />
        ))}
      </View>
      {switchTo !== '' && (
        <View style={card}>
          <T>Clear this cart and switch to {switchTo}?</T>
          <View style={row}>
            <Btn style={{ flexShrink: 1 }} title="Clear and switch" onPress={() => change(switchTo)} />
            <Btn kind="plain" title="Keep" onPress={() => setSwitch('')} />
          </View>
        </View>
      )}
      {!!active.length && (
        <Btn
          kind="soft"
          title={'View active tickets (' + active.length + ')'}
          onPress={() => nav('Tickets')}
        />
      )}
      <View style={{ gap: 5 }}>
        <T h size={33}>
          {service === 'Tiffins' ? 'Morning tiffins' : service === 'Lunch' ? 'Lunch' : 'Evening snacks'}
        </T>
        <View style={{ ...row, gap: 4 }}>
          <MapPin size={16} color={muted} />
          <T size={15} style={{ flexShrink: 1 }} c={muted}>
            {service === 'Tiffins'
              ? 'Annapurna Canteen'
              : service === 'Lunch'
                ? 'Annapurna & Food Bite'
                : 'Food Bite'}{' '}
            · VIIT, Duvvada
          </T>
        </View>
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Choose pickup time"
        onPress={() => setShow(!show)}
        style={{ ...between, backgroundColor: gold, padding: 16, borderRadius: 24, overflow: 'hidden' }}
      >
        <View style={{ gap: 7, flex: 1 }}>
          <Label c={ink}>Pickup today</Label>
          <T h size={width < 380 ? 24 : 30}>
            {selected
              ? selected.slot
                ? time(selected.slot)
                : 'Immediate'
              : options.length
                ? 'Choose time'
                : 'Closed'}
          </T>
          <View style={{ ...row, gap: 3 }}>
            <T b size={14}>
              {selected?.slot === 600 ? 'Short break' : 'Pickup options'}
            </T>
            <ChevronDown size={18} color={ink} />
          </View>
          {!!selected?.slot && (
            <T size={14}>Book by {time(selected.slot - (service === 'Snacks' ? 1 : 5))}</T>
          )}
        </View>
        <Photo
          id={service === 'Tiffins' ? 0 : service === 'Lunch' ? 8 : 18}
          size={width < 375 ? 100 : 126}
          r={70}
        />
      </Pressable>
      {(show || !selected) && slots}
      <View style={{ gap: 22 }}>
        {[...new Set(data.menu.filter((d) => d.service === service).map((d) => d.outlet))].map(
          (shop) => {
            const dishes = data.menu.filter((d) => d.service === service && d.outlet === shop)
            return (
              <View key={shop}>
                <View style={between}>
                  <T h size={22}>
                    {service === 'Lunch'
                      ? shop
                      : service === 'Tiffins'
                        ? 'Breakfast menu'
                        : 'Snack menu'}
                  </T>
                  <T c={muted}>{dishes.length} items</T>
                </View>
                {dishes.map((d) => (
                  <DishRow key={d.id} dish={d} cart={cart} edit={edit} run={run} />
                ))}
              </View>
            )
          },
        )}
      </View>
      <T c={muted} size={13}>
        Food photos are illustrative. Check the listed portion sizes.
      </T>
    </View>
  )
  return (
    <View style={{ flex: 1 }}>
      <ScrollView
        key={tab}
        contentContainerStyle={{ paddingBottom: 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <Reveal
          duration={tab === 'Tickets' ? 200 : 160}
          style={{ ...styles.wrap, maxWidth: tab === 'Menu' && wide ? 1100 : 570, ...styles.page }}
        >
          {tab === 'Menu' ? (
            <View style={{ flexDirection: wide ? 'row' : 'column', gap: 48 }}>
              {menu}
              {wide && (
                <View nativeID="checkout" style={{ width: 370 }}>
                  {checkout}
                </View>
              )}
            </View>
          ) : tab === 'Cart' ? (
            <>
              <Btn
                kind="plain"
                style={{ alignSelf: 'flex-start' }}
                onPress={() => nav('Menu')}
                title="Back to menu"
              >
                <ArrowLeft size={19} color={green} />
              </Btn>
              {checkout}
            </>
          ) : tab === 'Tickets' ? (
            <>
              <T h size={30}>
                Pickup tickets
              </T>
              {!data.orders.length && <T>No tickets today. Reserve a dish from the menu.</T>}
              {[...active, ...data.orders.filter((o) => !active.includes(o))].map((o) => (
                <Ticket key={o.id} order={o} run={run} />
              ))}
            </>
          ) : (
            <>
              <T h size={30}>
                Purchase history
              </T>
              <T c={muted}>Only paid and collected orders appear here.</T>
              {data.history.map((h, i) => (
                <View style={card} key={i}>
                  <Label>
                    {h.day} · {h.outlet}
                  </Label>
                  <Lines order={h} />
                  <View style={rule} />
                  <T b>
                    {money(h.total)} · {h.method}
                  </T>
                </View>
              ))}
            </>
          )}
        </Reveal>
      </ScrollView>
      {tab === 'Menu' && !wide && count > 0 && (
        <Reveal
          duration={160}
          style={{ ...styles.wrap, paddingVertical: 10, backgroundColor: paper, maxWidth: 570 }}
        >
          <Btn label="View cart" style={{ ...between, minHeight: 58 }} onPress={() => nav('Cart')}>
            <ShoppingBag color="white" size={19} />
            <T b c="white">
              View cart
            </T>
            <T c="white" b>
              {count} {count === 1 ? 'plate' : 'plates'} · {money(total)}
            </T>
            <ArrowRight color="white" size={20} />
          </Btn>
        </Reveal>
      )}
    </View>
  )
}
