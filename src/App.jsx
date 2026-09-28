import { useState } from 'react'
import { extractFrames } from './api/extractFrames.js'
import DashboardContent from './components/DashboardContent.jsx'
import Sidebar from './components/Sidebar.jsx'
import './App.css'

function App() {
  const [licensePlate, setLicensePlate] = useState('')
  const [videoFile, setVideoFile] = useState(null)
  const [frames, setFrames] = useState([])
  const [requestState, setRequestState] = useState('idle')
  const [error, setError] = useState('')

  const handleVideoChange = (file) => {
    setVideoFile(file)
    setFrames([])
    setError('')
    setRequestState('idle')
  }

  const handleExtract = async (event) => {
    event.preventDefault()
    if (!videoFile || !licensePlate.trim()) return

    setRequestState('loading')
    setError('')
    setFrames([])

    try {
      const extractedFrames = await extractFrames(videoFile, licensePlate.trim())
      setFrames(extractedFrames)
      setRequestState('success')
    } catch (requestError) {
      setError(requestError.message || 'Không thể trích xuất frame. Vui lòng thử lại.')
      setRequestState('error')
    }
  }

  return (
    <div className="app-shell">
      <Sidebar licensePlate={licensePlate} onLicensePlateChange={setLicensePlate} />
      <main className="main-content" id="workspace">
        <DashboardContent
          error={error}
          frames={frames}
          isLoading={requestState === 'loading'}
          licensePlate={licensePlate}
          onExtract={handleExtract}
          onVideoChange={handleVideoChange}
          requestState={requestState}
          videoFile={videoFile}
        />
      </main>
    </div>
  )
}

export default App