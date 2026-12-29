import { Platform } from 'react-native'
import * as SecureStore from 'expo-secure-store'
import { createClient } from '@supabase/supabase-js'
import { roll, type Snapshot } from './domain'
const url = process.env.EXPO_PUBLIC_SUPABASE_URL
const key = process.env.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY
export const demo = !key
if (!demo && (!url?.startsWith('https://') || !key?.startsWith('sb_publishable_')))
  throw Error('Configure the Supabase URL and publishable key together.')
const storage =
  Platform.OS === 'web'
    ? typeof window !== 'undefined'
      ? window.sessionStorage
      : undefined
    : {
        getItem: SecureStore.getItemAsync,
        setItem: SecureStore.setItemAsync,
        removeItem: SecureStore.deleteItemAsync,
      }
export const cloud = demo
  ? null
  : createClient(url!, key!, { auth: { storage, detectSessionInUrl: false } })
let session = ''
const localKey = 'rushless-local-session'
function saveSession(value: string) {
  session = value
  if (Platform.OS === 'web') sessionStorage.setItem(localKey, value)
}
async function local(action: string, body: object) {
  const test = Platform.OS === 'web' && window.location.origin === 'http://127.0.0.1:4181'
  const res = await fetch(test ? '/api' : 'http://127.0.0.1:4180/api', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + session },
    body: JSON.stringify({ action, body }),
  })
  const result = await res.json()
  if (!res.ok) throw Error(result.error ?? 'Demo server unavailable')
  return result
}
export async function resume() {
  if (cloud) return !!(await cloud.auth.getSession()).data.session
  if (Platform.OS === 'web') session = sessionStorage.getItem(localKey) ?? ''
  return !!session
}
export async function login(account: string, password: string, register: boolean, mode?: string) {
  const code = roll(account)
  if (!mode) {
    if (!code && (register || !/^\S+@\S+\.\S+$/.test(account)))
      throw Error('Enter a VIIT roll number or staff email.')
    if (password.length < 8 || password.length > 128)
      throw Error('Use 8 to 128 characters for your password.')
  }
  if (!cloud) {
    saveSession((await local('login', { account, password, register, mode })).key)
    return
  }
  if (register) {
    const { error } = await cloud.functions.invoke('rush-register', {
      body: { roll: code, password },
    })
    if (error) {
      throw Error('Registration unavailable. Check your details or sign in if already registered.')
    }
  }
  const email = code ? code.toLowerCase() + '@students.rushless.invalid' : account.trim()
  const result = await cloud.auth.signInWithPassword({ email, password })
  if (result.error || !result.data.session) throw Error('Check your login and password.')
}
export async function logout() {
  if (cloud) {
    const { error } = await cloud.auth.signOut({ scope: 'local' })
    if (error) throw error
  } else {
    try {
      await local('logout', {})
    } finally {
      saveSession('')
    }
  }
}
export async function rpc(action = 'read', body: object = {}): Promise<Snapshot> {
  if (!cloud) return local(action, body)
  const { data, error } = await cloud.rpc('rush', { action, body })
  if (error)
    throw Error(
      error.code === 'P0001' ? error.message : 'Could not confirm the update. Refresh before retrying.',
    )
  return data
}
export type Run = (action: string, body: object, after?: () => void) => Promise<void>
