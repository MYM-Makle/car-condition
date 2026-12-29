import { onScopeDispose, shallowReactive } from 'vue'
import { ApiError } from './changan.ts'
import type { Query, Readings, ReadVehicle, Resource } from './readings.ts'

export function useReading<K extends Resource>(read: ReadVehicle, name: K) {
  let revision = 0
  onScopeDispose(() => { revision++ })
  const state = shallowReactive({
    value: undefined as Readings[K] | undefined, pending: false, error: '',
    async load(query?: Query) {
      const current = ++revision
      state.pending = true
      state.error = ''
      state.value = undefined
      try {
        const result = await read(name,query)
        if (revision === current) state.value = result
      } catch (error) {
        if (revision === current) state.error = error instanceof ApiError ? error.message : '读取失败，请重试'
      } finally {
        if (revision === current) state.pending = false
      }
    },
  })
  return state
}
