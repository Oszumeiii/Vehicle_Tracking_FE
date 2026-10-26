import { API_ORIGIN } from '../services/config.js'
import { getToken } from './client.js'

const baseUrl = API_ORIGIN

/**
 * Follow GET /api/v2/live-events/stream. EventSource cannot send the Bearer header,
 * so the stream is read with fetch. On a dropped connection it reconnects after the
 * server's `retry` delay with Last-Event-ID, so no durable event is missed.
 * Returns a function that closes the stream.
 */
export function followLiveEvents(query, { onEvent, onState = () => {} }) {
  const controller = new AbortController()
  let lastId = null
  let retry = 3000
  let closed = false

  const run = async () => {
    while (!closed) {
      onState('connecting')
      try {
        const headers = { Authorization: `Bearer ${getToken()}` }
        if (lastId) headers['Last-Event-ID'] = lastId
        const response = await fetch(`${baseUrl}/api/v2/live-events/stream?${new URLSearchParams(query)}`, {
          headers,
          signal: controller.signal,
        })
        if (!response.ok) {
          onState(response.status === 401 ? 'unauthorized' : 'error')
          if (response.status === 401 || response.status === 404) return
        } else {
          onState('open')
          const reader = response.body.pipeThrough(new TextDecoderStream()).getReader()
          let buffer = ''
          for (;;) {
            const { value, done } = await reader.read()
            if (done) break
            buffer += value
            let cut
            while ((cut = buffer.indexOf('\n\n')) >= 0) {
              const block = buffer.slice(0, cut)
              buffer = buffer.slice(cut + 2)
              const event = { type: 'message', data: null }
              for (const line of block.split('\n')) {
                if (line.startsWith(':')) continue // heartbeat
                const at = line.indexOf(': ')
                const field = at < 0 ? line : line.slice(0, at)
                const text = at < 0 ? '' : line.slice(at + 2)
                if (field === 'id') lastId = text
                else if (field === 'event') event.type = text
                else if (field === 'data') event.data = JSON.parse(text)
                else if (field === 'retry') retry = Number(text) || retry
              }
              if (event.data !== null) onEvent(event)
              if (event.type === 'end') {
                closed = true
                onState('ended')
                return
              }
            }
          }
        }
      } catch (error) {
        if (closed || error.name === 'AbortError') return
      }
      if (!closed) {
        onState('reconnecting')
        await new Promise((resolve) => setTimeout(resolve, retry))
      }
    }
  }
  run()
  return () => {
    closed = true
    controller.abort()
  }
}
