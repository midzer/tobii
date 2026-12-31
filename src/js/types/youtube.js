class YoutubeType {
  constructor () {
    this.playerId = 0
    this.PLAYER = []
    this.userSettings = null
  }

  init (el, container, userSettings) {
    this.userSettings = userSettings

    const IFRAME_PLACEHOLDER = document.createElement('div')

    // Add iframePlaceholder to container
    container.appendChild(IFRAME_PLACEHOLDER)

    const state = { ready: false, pending: false }
    this.PLAYER[this.playerId] = state
    state.player = new window.YT.Player(IFRAME_PLACEHOLDER, {
      host: 'https://www.youtube-nocookie.com',
      height: el.getAttribute('data-height') || '360',
      width: el.getAttribute('data-width') || '640',
      videoId: el.getAttribute('data-id'),
      playerVars: {
        controls: el.getAttribute('data-controls') || 1,
        rel: 0,
        playsinline: 1
      },
      events: {
        onReady: () => {
          state.ready = true
          if (state.pending) this.onLoad(container)
        }
      }
    })

    // Set player ID
    container.setAttribute('data-player', this.playerId)

    const start = el.getAttribute('data-start')
    if (/^\d+$/.test(start) && Number.isSafeInteger(Number(start))) {
      container.setAttribute('data-start', start)
    }

    // Register type
    container.setAttribute('data-type', 'youtube')
    container.classList.add('tobii-youtube')

    this.playerId++
  }

  onPreload (container) {
    // Nothing
  }

  onLoad (container) {
    const state = this.PLAYER[container.getAttribute('data-player')]
    state.pending = !state.ready
    if (!state.ready) return

    const player = state.player
    const start = container.getAttribute('data-start')
    if (start !== null) {
      player.seekTo(Number(start), true)
    }
    player.playVideo()
  }

  onLeave (container) {
    const state = this.PLAYER[container.getAttribute('data-player')]
    state.pending = false
    if (state.ready && state.player.getPlayerState() === 1) {
      state.player.pauseVideo()
    }
  }

  onCleanup (container) {
    this.onLeave(container)
  }

  onReset () {
    this.PLAYER.forEach(state => { state.pending = false })
    this.PLAYER.length = 0
    this.playerId = 0
  }
}

export default YoutubeType
