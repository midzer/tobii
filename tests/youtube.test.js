import assert from 'node:assert/strict'
import test from 'node:test'
import YoutubeType from '../src/js/types/youtube.js'

function element () {
  const attributes = new Map()
  return {
    setAttribute: (key, value) => attributes.set(key, String(value)),
    getAttribute: key => attributes.get(key) ?? null,
    appendChild () {},
    classList: { add () {} }
  }
}

test('YouTube start times apply per slide on every open', t => {
  const calls = []
  class Player {
    seekTo (seconds, allowSeekAhead) {
      assert.equal(allowSeekAhead, true)
      calls.push(seconds)
    }

    playVideo () {
      calls.push('play')
      this.state = 1
    }

    pauseVideo () {
      calls.push('pause')
      this.state = 2
    }

    getPlayerState () { return this.state }
  }

  globalThis.document = { createElement: element }
  globalThis.window = { YT: { Player } }
  t.after(() => {
    delete globalThis.document
    delete globalThis.window
  })

  const youtube = new YoutubeType()
  function slide (start) {
    const trigger = element()
    trigger.setAttribute('data-id', 'example')
    if (start !== undefined) trigger.setAttribute('data-start', start)
    const container = element()
    youtube.init(trigger, container, {})
    return container
  }

  function openAndClose (container, expectedStart) {
    calls.length = 0
    youtube.onLoad(container)
    youtube.onLeave(container)
    youtube.onCleanup(container)
    const expected = ['play', 'pause']
    if (expectedStart !== undefined) expected.unshift(expectedStart)
    assert.deepEqual(calls, expected)
  }

  const first = slide('15')
  const second = slide('120')
  openAndClose(first, 15)
  openAndClose(second, 120)
  openAndClose(first, 15)
  openAndClose(slide('0'), 0)

  for (const value of [undefined, '', ' ', '-1', '1.5', '15s', '1e2', '0x10', '9007199254740992']) {
    const container = slide(value)
    openAndClose(container)
    openAndClose(container)
  }
})
