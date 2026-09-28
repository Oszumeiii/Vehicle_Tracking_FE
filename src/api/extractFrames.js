const endpoint = import.meta.env.VITE_EXTRACT_FRAMES_URL || '/api/extract-frames'

function normalizeFrame(frame, index) {
  if (typeof frame === 'string') return { id: `frame-${index + 1}`, src: frame }

  const base64Image = frame.base64 || frame.imageBase64
  return {
    ...frame,
    id: frame.id || frame.frameId || `frame-${index + 1}`,
    src: frame.frameUrl || frame.imageUrl || frame.image || frame.url || frame.src || (base64Image ? `data:${frame.mimeType || 'image/jpeg'};base64,${base64Image}` : ''),
    timestamp: frame.timestamp || frame.time || frame.timecode || '',
    confidence: frame.confidence ?? frame.score ?? null,
  }
}

export async function extractFrames(videoFile, licensePlate) {
  const formData = new FormData()
  formData.append('video', videoFile)
  formData.append('licensePlate', licensePlate)

  const response = await fetch(endpoint, { method: 'POST', body: formData })
  const payload = await response.json().catch(() => ({}))

  if (!response.ok) {
    throw new Error(payload.message || payload.error || `API trả về lỗi ${response.status}.`)
  }

  const frames = Array.isArray(payload)
    ? payload
    : payload.frames || payload.data?.frames || payload.results || payload.data?.results

  if (!Array.isArray(frames)) {
    throw new TypeError('Phản hồi API không đúng định dạng. Cần có mảng frames.')
  }

  return frames.map((frame, index) => normalizeFrame(frame, index))
}