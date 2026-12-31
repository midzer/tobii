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

function setup (t) {
  const players = []
  class Player {
    constructor (placeholder, options) {
      this.calls = []
      this.onReady = options.events?.onReady
      players.push(this)
    }

    ready () {
      this.isReady = true
      this.onReady?.({ target: this })
    }

    seekTo (seconds, allowSeekAhead) {
      assert.ok(this.isReady, 'seekTo before ready')
      assert.equal(allowSeekAhead, true)
      this.calls.push(seconds)
    }

    playVideo () {
      assert.ok(this.isReady, 'playVideo before ready')
      this.calls.push('play')
      this.state = 1
    }

    pauseVideo () {
      assert.ok(this.isReady, 'pauseVideo before ready')
      this.calls.push('pause')
      this.state = 2
    }

    getPlayerState () {
      assert.ok(this.isReady, 'getPlayerState before ready')
      return this.state
    }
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
    return { container, player: players.at(-1) }
  }

  return { youtube, slide }
}

test('YouTube start times apply per slide on every open', t => {
  const { youtube, slide } = setup(t)
  function openAndClose ({ container, player }, expectedStart) {
    if (!player.isReady) player.ready()
    player.calls.length = 0
    youtube.onLoad(container)
    youtube.onLeave(container)
    youtube.onCleanup(container)
    const expected = ['play', 'pause']
    if (expectedStart !== undefined) expected.unshift(expectedStart)
    assert.deepEqual(player.calls, expected)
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

test('wait for the active player, even when switching twice before ready', t => {
  const { youtube, slide } = setup(t)
  const a = slide('0')
  const b = slide('15')
  youtube.onLoad(a.container)
  youtube.onLeave(a.container)
  youtube.onLoad(b.container)
  youtube.onCleanup(a.container)
  youtube.onLeave(b.container)
  youtube.onLoad(a.container)
  youtube.onCleanup(b.container)
  b.player.ready()
  assert.deepEqual(b.player.calls, [])
  assert.deepEqual(a.player.calls, [])
  a.player.ready()
  a.player.ready()
  assert.deepEqual(a.player.calls, [0, 'play'])
  youtube.onLeave(a.container)
  youtube.onLoad(b.container)
  assert.deepEqual(b.player.calls, [15, 'play'])
})

test('leaving before ready cancels playback even before cleanup', t => {
  const { youtube, slide } = setup(t)
  const { container, player } = slide('0')
  youtube.onLoad(container)
  youtube.onLeave(container)
  player.ready()
  assert.deepEqual(player.calls, [])
  youtube.onCleanup(container)
  youtube.onLoad(container)
  assert.deepEqual(player.calls, [0, 'play'])
})

test('cleaning up before ready cancels playback until reopened', t => {
  const { youtube, slide } = setup(t)
  for (const start of ['42', undefined]) {
    const { container, player } = slide(start)
    youtube.onLoad(container)
    youtube.onCleanup(container)
    player.ready()
    assert.deepEqual(player.calls, [])
    youtube.onLoad(container)
    assert.deepEqual(player.calls, start ? [42, 'play'] : ['play'])
    youtube.onLeave(container)
  }
})

test('a late ready event after reset cannot start a replacement slide', t => {
  const { youtube, slide } = setup(t)
  const old = slide('10')
  youtube.onLoad(old.container)
  youtube.onReset()
  const current = slide('20')
  youtube.onLoad(current.container)
  old.player.ready()
  assert.deepEqual(old.player.calls, [])
  assert.deepEqual(current.player.calls, [])
  current.player.ready()
  assert.deepEqual(current.player.calls, [20, 'play'])
})
