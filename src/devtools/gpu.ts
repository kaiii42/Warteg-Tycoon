// Non-blocking WebGL2 timers. Discard samples after a GPU clock reset.
export function gpuTimer(gl: WebGL2RenderingContext) {
  const ext = gl.getExtension('EXT_disjoint_timer_query_webgl2')
  let query: WebGLQuery | null = null,
    active = false
  let ms: number | undefined
  return {
    get ms() {
      return ms
    },
    begin() {
      if (!ext || active) return
      if (query) {
        if (!gl.getQueryParameter(query, gl.QUERY_RESULT_AVAILABLE)) return
        ms = gl.getParameter(ext.GPU_DISJOINT_EXT)
          ? undefined
          : gl.getQueryParameter(query, gl.QUERY_RESULT) / 1e6
        gl.deleteQuery(query)
      }
      query = gl.createQuery()
      if (query) {
        gl.beginQuery(ext.TIME_ELAPSED_EXT, query)
        active = true
      }
    },
    end() {
      if (active) {
        gl.endQuery(ext.TIME_ELAPSED_EXT)
        active = false
      }
    },
  }
}
