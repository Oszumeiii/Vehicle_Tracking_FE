import { useCallback, useEffect, useState } from 'react'
import { currentUser, login, logout, setUnauthorizedHandler } from './api/client.js'
import { ALL_VIDEOS, extractFrames, listProcessedVideos, searchAllVideos, searchJob } from './api/extractFrames.js'
import DashboardContent from './components/DashboardContent.jsx'
import Sidebar from './components/Sidebar.jsx'
import './App.css'

function App() {
  const [user, setUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [licensePlate, setLicensePlate] = useState('')
  // 'upload': send a new video; 'processed': search results already stored in the database.
  const [mode, setMode] = useState('upload')
  const [videoFile, setVideoFile] = useState(null)
  const [videos, setVideos] = useState([])
  const [selectedSource, setSelectedSource] = useState(ALL_VIDEOS)
  const [frames, setFrames] = useState([])
  const [summary, setSummary] = useState(null)
  const [requestState, setRequestState] = useState('idle')
  const [stage, setStage] = useState('')
  const [error, setError] = useState('')

  const refreshVideos = useCallback(async () => {
    try {
      setVideos(await listProcessedVideos())
    } catch {
      setVideos([])
    }
  }, [])

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    currentUser()
      .then((restored) => {
        setUser(restored)
        if (restored) refreshVideos()
      })
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true))
  }, [refreshVideos])

  // Frames are object URLs created from authenticated downloads.
  useEffect(() => () => frames.forEach((frame) => URL.revokeObjectURL(frame.src)), [frames])

  const resetResults = () => {
    setFrames([])
    setSummary(null)
    setError('')
    setStage('')
    setRequestState('idle')
  }

  const handleVideoChange = (file) => {
    setVideoFile(file)
    resetResults()
  }

  const handleModeChange = (next) => {
    setMode(next)
    resetResults()
    if (next === 'processed') refreshVideos()
  }

  // Same name and size as an already processed upload: offer its stored results instead.
  const reusable = videoFile
    ? videos.find((v) => v.name === videoFile.name && v.sizeBytes === videoFile.size)
    : null

  const useStoredResults = (video) => {
    setMode('processed')
    setSelectedSource(video.jobId)
    resetResults()
  }

  const handleExtract = async (event) => {
    event.preventDefault()
    if (!user || !licensePlate.trim()) return
    if (mode === 'upload' && !videoFile) return

    resetResults()
    setRequestState('loading')

    try {
      let result
      if (mode === 'upload') {
        result = await extractFrames(videoFile, licensePlate.trim(), setStage)
        refreshVideos()
      } else {
        setStage('matching')
        result =
          selectedSource === ALL_VIDEOS
            ? await searchAllVideos(licensePlate.trim(), videos)
            : await searchJob(selectedSource, licensePlate.trim())
      }
      setFrames(result.frames)
      setSummary(result)
      setRequestState('success')
    } catch (requestError) {
      setError(requestError.message || 'Không thể trích xuất frame. Vui lòng thử lại.')
      setRequestState('error')
    }
  }

  const handleLogin = async (email, password) => {
    setUser(await login(email, password))
    refreshVideos()
  }

  const handleLogout = async () => {
    await logout().catch(() => {})
    setUser(null)
    setVideos([])
  }

  return (
    <div className="app-shell">
      <Sidebar
        authChecked={authChecked}
        licensePlate={licensePlate}
        onLicensePlateChange={setLicensePlate}
        onLogin={handleLogin}
        onLogout={handleLogout}
        user={user}
      />
      <main className="main-content" id="workspace">
        <DashboardContent
          error={error}
          frames={frames}
          isAdmin={user?.role === 'admin'}
          isLoading={requestState === 'loading'}
          licensePlate={licensePlate}
          loggedIn={Boolean(user)}
          mode={mode}
          onExtract={handleExtract}
          onModeChange={handleModeChange}
          onSourceChange={setSelectedSource}
          onUseStored={useStoredResults}
          onVideoChange={handleVideoChange}
          requestState={requestState}
          reusable={reusable}
          selectedSource={selectedSource}
          stage={stage}
          summary={summary}
          videoFile={videoFile}
          videos={videos}
        />
      </main>
    </div>
  )
}

export default App
