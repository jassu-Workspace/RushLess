import { useCallback, useEffect, useRef, useState } from 'react'
import { ActivityIndicator, Platform, ScrollView, View, StatusBar, Alert, Vibration } from 'react-native'
import { SafeAreaView } from 'react-native-safe-area-context'
import { ChevronLeft, LogOut, RefreshCw, CircleUserRound } from 'lucide-react-native'
import { Welcome } from '../src/Welcome'
import { Student } from '../src/Student'
import { Staff } from '../src/Staff'
import { cloud, demo, login, logout, resume, rpc, type Run } from '../src/api'
import { time, newlyReady, type Snapshot } from '../src/domain'
import {
  Btn,
  Brand,
  T,
  Label,
  Input,
  Reveal,
  row,
  between,
  green,
  muted,
  paper,
  card,
  styles,
  red,
} from '../src/ui'
function message(e: unknown) {
  return e instanceof Error ? e.message : 'Connection interrupted. Please refresh.'
}
const roles = [
  ['student', 'Student'],
  ['guest', 'Second student'],
  ['ann-counter', 'Annapurna · Counter'],
  ['ann-kitchen', 'Annapurna · Kitchen'],
  ['bite-counter', 'Food Bite · Counter'],
  ['bite-kitchen', 'Food Bite · Kitchen'],
]
function Account({
  view,
  go,
  connect,
}: {
  view: string
  go: (v: string) => void
  connect: (s: Snapshot) => void
}) {
  const [account, setAccount] = useState(''),
    [pass, setPass] = useState(''),
    [error, fail] = useState(''),
    [busy, setBusy] = useState(false)
  const register = view === 'register'
  async function submit(mode?: string) {
    setBusy(true)
    fail('')
    try {
      await login(account, pass, register, mode)
      connect(await rpc())
    } catch (e) {
      fail(message(e))
    } finally {
      setBusy(false)
    }
  }
  return (
    <ScrollView keyboardShouldPersistTaps="handled">
      <Reveal style={{ ...styles.wrap, maxWidth: 520, paddingVertical: 30, gap: 26 }}>
        <View style={between}>
          <Brand />
          <Btn kind="plain" title="Back" onPress={() => go('home')}>
            <ChevronLeft color={green} size={19} />
          </Btn>
        </View>
        <View style={{ ...card, gap: 18, padding: 22 }}>
          <T h size={30}>
            {view === 'demo' ? 'Choose a demo role' : register ? 'Create your account' : 'Welcome back'}
          </T>
          {demo && (
            <T c={muted}>
              Local rehearsal with sample data. Use separate tabs for different roles. Only use test
              credentials.
            </T>
          )}
          {view === 'demo' ? (
            <>
              {roles.map(([id, name]) => (
                <Btn
                  key={id}
                  title={name}
                  disabled={busy}
                  kind={id === 'student' ? 'gold' : 'outline'}
                  onPress={() => submit(id)}
                />
              ))}
              <Btn title="Sign in with a password" kind="plain" onPress={() => go('login')} />
            </>
          ) : (
            <>
              <Input
                label={register ? 'VIIT roll number' : 'Roll number or staff email'}
                value={account}
                onChangeText={setAccount}
                placeholder="26L31A0123"
                autoCapitalize="characters"
                autoCorrect={false}
              />
              <Input
                label="Password"
                secureTextEntry
                value={pass}
                onChangeText={setPass}
                onSubmitEditing={() => !busy && submit()}
                placeholder="At least 8 characters"
                autoCapitalize="none"
              />
              <Btn title={register ? 'Register' : 'Sign in'} disabled={busy} onPress={() => submit()} />
              <Btn
                kind="plain"
                title={register ? 'Already registered? Sign in' : 'Register as a student'}
                onPress={() => go(register ? 'login' : 'register')}
              />
              {demo && <Btn kind="soft" title="Try a demo role" onPress={() => go('demo')} />}
            </>
          )}
          {!!error && (
            <T c={red} accessibilityRole="alert">
              {error}
            </T>
          )}
        </View>
      </Reveal>
    </ScrollView>
  )
}
export default function Index() {
  const [view, go] = useState('loading'),
    [data, set] = useState<Snapshot | null>(null),
    [tab, nav] = useState('Menu')
  const [error, fail] = useState(''),
    [busy, wait] = useState(false),
    [clock, showClock] = useState(false)
  const [account, showAccount] = useState(false)
  const priorOrders = useRef<Snapshot['orders'] | null>(null)
  useEffect(() => {
    if (view !== 'app' || data?.role !== 'student') { priorOrders.current = null; return }
    if (priorOrders.current) {
      const readyIds = newlyReady(priorOrders.current, data.orders)
      const order = data.orders.find((item) => readyIds.includes(item.id))
      if (order) { Vibration.vibrate(); Alert.alert('Your food is ready', `Token ${order.token} is ready for pickup.`) }
    }
    priorOrders.current = data.orders
  }, [data, view])
  const writing = useRef(false),
    seq = useRef(0)
  const ready = useCallback((s: Snapshot) => {
    set(s)
    nav(s.role === 'student' ? 'Menu' : s.role === 'counter' ? 'Counter' : 'Queue')
    go('app')
    fail('')
  }, [])
  useEffect(() => {
    let valid = true
    if (Platform.OS === 'web') document.title = 'RushLess · VIIT canteens'
    resume()
      .then(async (ok) => (ok ? rpc() : null))
      .then((s) => {
        if (valid) {
          if (s) ready(s)
          else go('home')
        }
      })
      .catch(() => {
        if (valid) go('home')
      })
    return () => {
      valid = false
    }
  }, [ready])
  const refresh = useCallback(async () => {
    if (writing.current) return
    const id = ++seq.current
    try {
      const d = await rpc()
      if (id === seq.current) {
        set(d)
        fail((prev) => (prev.startsWith('Offline') ? '' : prev))
      }
    } catch {
      if (id === seq.current) fail('Offline or session expired. Reconnect and refresh.')
    }
  }, [])
  useEffect(() => {
    if (view !== 'app') return
    const interval = setInterval(refresh, demo ? 2200 : 20000)
    let scheduled: ReturnType<typeof setTimeout> | undefined
    const schedule = () => {
      if (!scheduled)
        scheduled = setTimeout(() => {
          scheduled = undefined
          void refresh()
        }, 380)
    }
    const channel = cloud
      ?.channel('menu-updates')
      .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'rush_updates' }, schedule)
      .subscribe()
    return () => {
      clearInterval(interval)
      clearTimeout(scheduled)
      if (channel) void cloud?.removeChannel(channel)
    }
  }, [view, refresh])
  const run: Run = async (action, body, after) => {
    if (writing.current) return
    writing.current = true
    seq.current++
    wait(true)
    fail('')
    try {
      set(await rpc(action, body))
      after?.()
    } catch (e) {
      fail(message(e))
    } finally {
      writing.current = false
      wait(false)
    }
  }
  async function exit() {
    if (writing.current) return
    writing.current = true
    seq.current++
    try {
      await logout()
    } catch {
      if (!demo) {
        fail('Could not sign out. Reconnect and retry.')
        return
      }
    } finally {
      writing.current = false
    }
    go('home')
    set(null)
    fail('')
    showClock(false)
    showAccount(false)
  }
  const student = data?.role === 'student'
  const tabs = student
    ? ['Menu', 'Tickets', 'History']
    : data?.role === 'counter'
      ? ['Counter', 'Stock', 'Reports']
      : ['Queue']
  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: paper }}>
      <StatusBar barStyle="dark-content" />
      {view === 'loading' ? (
        <ActivityIndicator color={green} style={{ flex: 1 }} />
      ) : view === 'home' ? (
        <Welcome go={go} />
      ) : data ? (
        <>
          <View style={[styles.wrap, { gap: 6, paddingTop: 8 }]}>
            <View style={{ ...between, flexWrap: 'wrap' }}>
              <Brand compactMark />
              <View style={{ ...row, gap: 1 }}>
                {demo && (
                  <Btn
                    label="Demo clock"
                    kind="soft"
                    title={time(data.minute)}
                    onPress={() => {
                      showClock(!clock)
                      showAccount(false)
                    }}
                    style={{ paddingHorizontal: 8 }}
                  />
                )}
                <Btn
                  label="Refresh"
                  kind="plain"
                  style={{ paddingHorizontal: 2 }}
                  onPress={() => {
                    fail('')
                    void refresh()
                  }}
                >
                  {busy ? <ActivityIndicator color={green} /> : <RefreshCw color={green} size={18} />}
                </Btn>
                <Btn
                  label="Account"
                  kind="plain"
                  style={{ paddingHorizontal: 2 }}
                  onPress={() => {
                    showAccount(!account)
                    showClock(false)
                  }}
                >
                  <CircleUserRound size={22} color={green} />
                </Btn>
              </View>
            </View>
            {account && (
              <View style={{ ...card, alignSelf: 'center', width: '100%', maxWidth: 480 }}>
                <Label>
                  {demo ? 'Rehearsal · ' : ''}
                  {data.role} account
                </Label>
                {data.roll ? (
                  <>
                    <T h size={24}>
                      {data.roll}
                    </T>
                    <T>
                      20{data.roll.slice(0, 2)} · {data.roll[4] === '1' ? 'Regular' : 'Lateral entry'} ·
                      VIIT
                    </T>
                    <T>
                      Department {data.roll.slice(6, 8)} · Student {data.roll.slice(8)}
                    </T>
                  </>
                ) : (
                  <T h size={23}>
                    {data.outlet}
                  </T>
                )}
                <View style={row}>
                  <Btn kind="danger" title="Sign out" onPress={exit}>
                    <LogOut size={17} color={red} />
                  </Btn>
                  <Btn kind="plain" title="Close" onPress={() => showAccount(false)} />
                </View>
              </View>
            )}
            {clock && (
              <View style={card}>
                <Label>Shared demo time · IST</Label>
                <View style={{ ...row, flexWrap: 'wrap' }}>
                  {[510, 600, 616, 725, 735, 785, 870, 965].map((m) => (
                    <Btn
                      key={m}
                      kind="soft"
                      title={time(m)}
                      onPress={() => run('clock', { minute: m }, () => showClock(false))}
                    />
                  ))}
                </View>
                <Btn
                  kind="danger"
                  title="Close demo day at 10 PM"
                  onPress={() => {
                    const close = () => run('clock', { minute: 1320 }, () => showClock(false))
                    const text =
                      'Remove all demo tickets and today’s stock? Restart the server for fresh fixtures.'
                    if (Platform.OS === 'web') {
                      if (window.confirm(text)) void close()
                    } else
                      Alert.alert('Close demo day?', text, [
                        { text: 'Cancel' },
                        { text: 'Close', onPress: close },
                      ])
                  }}
                />
              </View>
            )}
            {tabs.length > 1 && (
              <View style={row}>
                {tabs.map((v) => (
                  <Btn
                    key={v}
                    kind={tab === v ? 'soft' : 'plain'}
                    style={{ flex: 1, paddingHorizontal: 2 }}
                    title={v}
                    onPress={() => nav(v)}
                  />
                ))}
              </View>
            )}
            {!!error && (
              <Btn
                title={error}
                kind="danger"
                onPress={() => {
                  fail('')
                  void refresh()
                }}
              />
            )}
          </View>
          {student ? (
            <Student
              data={data}
              tab={tab}
              nav={nav}
              run={run}
              busy={busy || error.startsWith('Offline')}
            />
          ) : (
            <Staff data={data} tab={tab} run={run} busy={busy || error.startsWith('Offline')} />
          )}
        </>
      ) : (
        <Account key={view} view={view} go={go} connect={ready} />
      )}
    </SafeAreaView>
  )
}
