import { useEffect, useState } from 'react'
import { currentUser, login, logout, setUnauthorizedHandler } from './api/client.js'
import { extractFrames } from './api/extractFrames.js'
import DashboardContent from './components/DashboardContent.jsx'
import Sidebar from './components/Sidebar.jsx'
import './App.css'

function App() {
  const [user, setUser] = useState(null)
  const [authChecked, setAuthChecked] = useState(false)
  const [licensePlate, setLicensePlate] = useState('')
  const [videoFile, setVideoFile] = useState(null)
  const [frames, setFrames] = useState([])
  const [summary, setSummary] = useState(null)
  const [requestState, setRequestState] = useState('idle')
  const [stage, setStage] = useState('')
  const [error, setError] = useState('')

  useEffect(() => {
    setUnauthorizedHandler(() => setUser(null))
    currentUser()
      .then(setUser)
      .catch(() => setUser(null))
      .finally(() => setAuthChecked(true))
  }, [])

  // Frames are object URLs created from authenticated downloads.
  useEffect(() => () => frames.forEach((frame) => URL.revokeObjectURL(frame.src)), [frames])

  const resetResults = () => {
    setFrames([])
    setSummary(null)
    setError('')
    setStage('')
  }

  const handleVideoChange = (file) => {
    setVideoFile(file)
    resetResults()
    setRequestState('idle')
  }

  const handleExtract = async (event) => {
    event.preventDefault()
    if (!user || !videoFile || !licensePlate.trim()) return

    setRequestState('loading')
    resetResults()

    try {
      const result = await extractFrames(videoFile, licensePlate.trim(), setStage)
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
  }

  const handleLogout = async () => {
    await logout().catch(() => {})
    setUser(null)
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
          isLoading={requestState === 'loading'}
          licensePlate={licensePlate}
          loggedIn={Boolean(user)}
          onExtract={handleExtract}
          onVideoChange={handleVideoChange}
          requestState={requestState}
          stage={stage}
          summary={summary}
          videoFile={videoFile}
        />
      </main>
    </div>
  )
}

export default App
