import './scanner'
import { useState } from 'react'
import { ScrollView, View, useWindowDimensions } from 'react-native'
import { CameraView, useCameraPermissions } from 'expo-camera'
import { ScanLine } from 'lucide-react-native'
import {
  Btn,
  T,
  Label,
  Input,
  Photo,
  Reveal,
  row,
  between,
  card,
  styles,
  green,
  ink,
  gold,
  muted,
  mint,
  rule,
  red,
} from './ui'
import { Lines, services } from './Student'
import { money, time, token, type Snapshot, type Dish, type Order } from './domain'
import type { Run } from './api'
type Props = { data: Snapshot; tab: string; run: Run; busy: boolean }
function Scan({ done }: { done: (s: string) => void }) {
  const [permission, ask] = useCameraPermissions()
  return (
    <View style={card}>
      {permission?.granted ? (
        <CameraView
          style={{ height: 240 }}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={(e) => done(e.data)}
          onMountError={() => done('')}
        />
      ) : (
        <>
          <T>Allow camera access or enter the token number instead.</T>
          <Btn title="Allow camera" onPress={() => void ask()} />
        </>
      )}
      <Btn title="Return to number entry" kind="outline" onPress={() => done('')} />
    </View>
  )
}
function Stock({ dish, run, busy }: { dish: Dish; run: Run; busy: boolean }) {
  const [edit, set] = useState(false)
  const [amount, change] = useState(String(dish.supply))
  const [active, activate] = useState(dish.active)
  const [prices, update] = useState<Record<string, string>>({})
  const pieces = [1, 3, 4, 7].includes(dish.id)
  const committed = dish.supply - dish.left
  const valid =
    /^\d{1,5}$/.test(amount) &&
    +amount >= committed &&
    +amount <= 50000 &&
    Object.values(prices).every((v) => /^[1-9]\d{0,3}$/.test(v))
  return (
    <View style={card}>
      <View style={row}>
        <Photo id={dish.id} size={54} r={14} />
        <View style={{ flex: 1, gap: 3 }}>
          <T b size={18}>
            {dish.name}
          </T>
          <T size={14} c={muted}>
            {dish.active
              ? dish.left + ' of ' + dish.supply + ' ' + (pieces ? 'pieces' : 'plates') + ' left'
              : 'Hidden from sale'}
          </T>
        </View>
        <Btn
          title={edit ? 'Close' : 'Edit'}
          kind="outline"
          onPress={() => {
            change(String(dish.supply))
            activate(dish.active)
            update(Object.fromEntries(Object.entries(dish.prices).map(([k, v]) => [k, String(v / 100)])))
            set(!edit)
          }}
        />
      </View>
      {edit && (
        <>
          <Input
            label={
              'Total ' + (pieces ? 'pieces' : 'plates') + ' today (' + committed + ' already allocated)'
            }
            value={amount}
            onChangeText={change}
            keyboardType="number-pad"
          />
          {Object.keys(prices).map((k) => (
            <Input
              key={k}
              label={'Price in ₹ · ' + (+k === 1 ? 'one serving' : k + ' pieces')}
              value={prices[k]}
              keyboardType="number-pad"
              onChangeText={(v) => update({ ...prices, [k]: v })}
            />
          ))}
          <Btn
            title={active ? 'Available · Tap to pause' : 'Paused · Tap to resume'}
            kind="soft"
            onPress={() => activate(!active)}
          />
          {!valid && (
            <T c={red}>
              Check quantities and whole rupee prices. Keep stock above existing commitments.
            </T>
          )}
          <Btn
            disabled={busy || !valid}
            title="Save changes"
            onPress={() =>
              run(
                'stock',
                {
                  id: dish.id,
                  supply: +amount,
                  active,
                  prices: Object.fromEntries(Object.entries(prices).map(([k, v]) => [k, +v * 100])),
                  rev: dish.rev,
                },
                () => set(false),
              )
            }
          />
        </>
      )}
    </View>
  )
}
function Reports({ data }: { data: Snapshot }) {
  const [week, set] = useState(false)
  const days = data.reports.slice(0, week ? 7 : 1),
    max = Math.max(1, ...days.map((r) => r.revenue))
  const sum = (k: 'revenue' | 'cash' | 'collected' | 'orders' | 'paid' | 'missed') =>
    days.reduce((s, r) => s + r[k], 0)
  const totals: Record<string, number> = {}
  for (const day of days)
    for (const [name, n] of Object.entries(day.demand)) totals[name] = (totals[name] ?? 0) + n
  return (
    <>
      <View style={row}>
        {['Today', '7 days'].map((title, i) => (
          <Btn
            key={title}
            title={title}
            kind={week === !!i ? 'solid' : 'outline'}
            onPress={() => set(!!i)}
          />
        ))}
      </View>
      <View style={card}>
        <T h size={20}>Today’s canteen insights</T>
        <T>Payment to ready: {data.averageReadySeconds == null ? 'No completed preparation yet' : Math.round(data.averageReadySeconds / 60) + ' minutes average'}</T>
        <T b>Sold-out demand</T>
        {(data.wishes ?? []).map((w) => <T key={w.dish}>{w.dish} · {w.count} students</T>)}
        <T b>Food checks</T>
        {(data.feedback ?? []).map((f) => <T key={f.dish + f.rating}>{f.dish} · {f.rating} · {f.count}</T>)}
      </View>
      <View style={{ ...card, backgroundColor: green }}>
        <Label c={gold}>Recorded sales</Label>
        <T h size={44} c="white">
          {money(sum('revenue'))}
        </T>
        <T c="white">
          Cash {money(sum('cash'))} UPI {money(sum('revenue') - sum('cash'))}
        </T>
      </View>
      <View style={card}>
        {(
          [
            ['orders', 'Orders placed'],
            ['paid', 'Payments'],
            ['collected', 'Collected'],
            ['missed', 'Paid, not collected'],
          ] as const
        ).map(([key, label]) => (
          <View key={key} style={between}>
            <T>{label}</T>
            <T b>{sum(key)}</T>
          </View>
        ))}
      </View>
      {week && (
        <View style={card}>
          <T h size={20}>
            Daily sales
          </T>
          {days.map((d) => (
            <View key={d.day} style={row}>
              <T size={14}>{d.day.slice(5)}</T>
              <View style={{ flex: 1, backgroundColor: mint, borderRadius: 8 }}>
                <View
                  style={{
                    height: 12,
                    width: ((100 * d.revenue) / max + '%') as `${number}%`,
                    backgroundColor: green,
                    borderRadius: 8,
                  }}
                />
              </View>
              <T b>{money(d.revenue)}</T>
            </View>
          ))}
        </View>
      )}
      <View style={card}>
        <T h size={20}>
          Plates sold
        </T>
        {!Object.keys(totals).length && <T>No payments yet.</T>}
        {Object.entries(totals)
          .sort((a, b) => b[1] - a[1])
          .map(([name, n]) => (
            <View key={name} style={between}>
              <T>{name}</T>
              <T b>{n}</T>
            </View>
          ))}
      </View>
    </>
  )
}
const steps: Record<string, [string, string]> = {
  Placed: ['Start preparing', 'Preparing'],
  Preparing: ['Mark ready', 'Ready'],
  Ready: ['Call token', 'Called'],
  Called: ['Confirm collection', 'Completed'],
}
function OrderPanel({
  order: o,
  run,
  kitchen,
  busy,
}: {
  order: Order
  run: Run
  kitchen: boolean
  busy: boolean
}) {
  const [method, setMethod] = useState('')
  const next = steps[o.state]
  return (
    <View style={card}>
      <View style={between}>
        <View>
          <Label>{o.service} token</Label>
          <T h size={49}>
            {token(o.token)}
          </T>
        </View>
        <View style={{ gap: 5, alignItems: 'flex-end' }}>
          <T c={green} b>
            {o.paid && o.state === 'Placed' ? 'In queue' : o.state}
          </T>
          <T b>{time(o.pickup)} pickup</T>
          <T size={14} c={muted}>
            {o.paid
              ? 'Paid ' + o.paid.slice(11, 16)
              : o.state === 'Placed'
                ? 'Pay by ' + o.deadline.slice(11, 16)
                : 'Unpaid'}
          </T>
        </View>
      </View>
      <View style={rule} />
      <Lines order={o} />
      <View style={rule} />
      <View style={between}>
        <T b>{o.method ?? 'Total'}</T>
        <T size={25} h>
          {money(o.total)}
        </T>
      </View>
      {kitchen && next && (
        <Btn
          kind={o.state === 'Ready' ? 'gold' : 'solid'}
          title={next[0] + ' · ' + token(o.token)}
          disabled={busy}
          onPress={() => run('advance', { id: o.id, step: next[1] })}
        />
      )}
      {!kitchen &&
        !o.paid &&
        o.state === 'Placed' &&
        (method ? (
          <>
            <T>
              Have you received {money(o.total)} by {method} for token {token(o.token)}?
            </T>
            <Btn
              disabled={busy}
              title={'Confirm ' + method}
              onPress={() => run('pay', { id: o.id, method }, () => setMethod(''))}
            />
            <Btn kind="plain" title="Go back" onPress={() => setMethod('')} />
          </>
        ) : (
          <>
            <T c={muted} size={14}>
              Record payment only after receiving the money.
            </T>
            <View style={row}>
              {['Cash', 'UPI'].map((m) => (
                <Btn
                  key={m}
                  style={{ flex: 1 }}
                  title={m}
                  kind={m === 'Cash' ? 'gold' : 'solid'}
                  onPress={() => setMethod(m)}
                />
              ))}
            </View>
          </>
        ))}
    </View>
  )
}
export function Staff({ data, tab, run, busy }: Props) {
  const kitchen = data.role === 'kitchen'
  const available = services.filter((s) => data.menu.some((d) => d.service === s))
  const [service, select] = useState(
    available.find((s) => data.slots.some((o) => o.service === s)) || available[0],
  )
  const [query, search] = useState(''),
    [scan, toggle] = useState(false)
  const wide = useWindowDimensions().width > 880
  const tickets = data.orders.filter(
    (o) =>
      o.service === service &&
      (!query || o.id === query || o.token === Number(query)) &&
      (!kitchen || o.state !== 'Completed'),
  )
  if (!kitchen)
    tickets.sort(
      (a, b) => Number(!!a.paid || a.state !== 'Placed') - Number(!!b.paid || b.state !== 'Placed'),
    )
  const stock = tab === 'Stock'
  return (
    <ScrollView
      key={tab}
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingBottom: 50 }}
    >
      <Reveal style={{ ...styles.wrap, maxWidth: tab === 'Reports' ? 630 : 1050, ...styles.page }}>
        <View style={{ gap: 4 }}>
          <Label>
            {data.outlet} · {kitchen ? 'Kitchen' : 'Admin'}
          </Label>
          <T h size={31}>
            {stock
              ? 'Stock and pricing'
              : tab === 'Reports'
                ? 'Sales reports'
                : kitchen
                  ? 'Pickup queue'
                  : 'Payment counter'}
          </T>
        </View>
        {tab === 'Reports' ? (
          <Reports data={data} />
        ) : (
          <>
            <View style={row}>
              {available.map((s) => (
                <Btn
                  key={s}
                  kind={s === service ? 'solid' : 'outline'}
                  title={s}
                  onPress={() => {
                    select(s)
                    search('')
                    toggle(false)
                  }}
                />
              ))}
            </View>
            {stock ? (
              <T c={muted}>
                Update today’s supply and menu prices. Stock opens at{' '}
                {service === 'Tiffins' ? '6:30 AM' : service === 'Lunch' ? '10:15 AM' : '12:30 PM'}.
              </T>
            ) : (
              <>
                <View style={{ ...row, alignItems: 'flex-end' }}>
                  <View style={{ flex: 1 }}>
                    <Input
                      label="Find a token"
                      placeholder="Enter token number"
                      value={query}
                      keyboardType="number-pad"
                      onChangeText={search}
                    />
                  </View>
                  {!!query && <Btn kind="plain" title="Clear" onPress={() => search('')} />}
                  <Btn label="Scan ticket" onPress={() => toggle(!scan)} style={{ minHeight: 50 }}>
                    <ScanLine color="white" />
                  </Btn>
                </View>
                {scan && (
                  <Scan
                    done={(v) => {
                      toggle(false)
                      search(v)
                      const o = data.orders.find((x) => x.id === v)
                      if (o) select(o.service)
                    }}
                  />
                )}
                <T b c={ink}>
                  {kitchen ? 'Paid orders by payment time' : 'Today’s tickets'} · {tickets.length}
                </T>
                {!tickets.length && (
                  <View style={card}>
                    <T>
                      {query
                        ? 'No matching ticket for this outlet and service.'
                        : kitchen
                          ? 'Paid orders will appear here.'
                          : 'Waiting for a reservation.'}
                    </T>
                  </View>
                )}
              </>
            )}
            <View style={{ ...row, flexWrap: 'wrap', alignItems: 'flex-start', gap: 16 }}>
              {stock
                ? data.menu
                    .filter((d) => d.service === service)
                    .map((d) => (
                      <View style={{ width: wide ? '48%' : '100%' }} key={d.id + '-' + d.rev}>
                        <Stock dish={d} run={run} busy={busy} />
                      </View>
                    ))
                : tickets.map((o) => (
                    <View style={{ width: wide ? '48%' : '100%' }} key={o.id}>
                      <OrderPanel order={o} kitchen={kitchen} run={run} busy={busy} />
                    </View>
                  ))}
            </View>
          </>
        )}
      </Reveal>
    </ScrollView>
  )
}
